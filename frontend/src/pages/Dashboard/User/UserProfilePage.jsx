import { useState, useRef } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import { cloudinaryService } from '../../../services/cloudinaryService';
import { userService } from '../../../services/userService';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import './UserDashboardHome.css';
import './UserProfilePage.css';

/* ─── helpers ─────────────────────────────────────────── */
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning,';
  if (h < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}
function getInitials(name) {
  if (!name || typeof name !== 'string') return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  return parts.map((w) => w[0]).join('').toUpperCase().slice(0, 2);
}

const TABS = [
  { id: 'personal',      label: 'Personal Information' },
  { id: 'preferences',   label: 'Preferences' },
  { id: 'security',      label: 'Security' },
  { id: 'notifications', label: 'Notifications' },
];

const CITIES = ['Chandigarh','Delhi','Mumbai','Bangalore','Hyderabad','Chennai','Kolkata','Pune','Ahmedabad','Jaipur'];

export default function UserProfilePage() {
  const { user, setActivePage, logout, updateUser } = useDashboard();
  const [city, setCity]             = useState('Chandigarh');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab]   = useState('personal');

  /* ── Personal info editable state ── */
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [personalData, setPersonalData] = useState({
    fullName:  user?.name ?? 'Pranay Sharma',
    email:     user?.email ?? 'pranay.sharma@example.com',
    phone:     '+91 98765 43210',
    location:  'Chandigarh, India',
    dob:       '12 March 2002',
    gender:    'Female',
  });
  const [personalDraft, setPersonalDraft] = useState({ ...personalData });

  /* ── Address editable state ── */
  const [editingAddress, setEditingAddress] = useState(false);

  /* ── Modals & Sub-tab States ── */
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [notifPreferences, setNotifPreferences] = useState({
    bookings: true,
    promotions: false,
    security: true,
    whatsapp: true,
  });

  const firstName = user?.name?.split(' ')[0] ?? 'Pranay';
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);

  async function handleAvatarUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const res = await cloudinaryService.uploadImage(file, { folder: 'karmika_profiles' });
      const url = res.secure_url;
      updateUser({ avatarUrl: url, profilePictureUrl: url });

      // Save in localStorage
      try {
        const saved = JSON.parse(localStorage.getItem('karmika_user') || '{}');
        localStorage.setItem('karmika_user', JSON.stringify({ ...saved, avatarUrl: url, profilePictureUrl: url }));
      } catch (err) {}

      // Persist to backend
      try {
        await userService.updateProfile({ profilePictureUrl: url });
      } catch (err) {
        console.error('Failed to sync profile picture to backend:', err);
      }
    } catch (err) {
      console.warn('Cloudinary upload warning:', err);
      // Fallback local preview
      const reader = new FileReader();
      reader.onload = (ev) => {
        updateUser({ avatarUrl: ev.target.result });
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploading(false);
    }
  }

  function savePersonal() {
    setPersonalData({ ...personalDraft });
    setEditingPersonal(false);
  }
  function cancelPersonal() {
    setPersonalDraft({ ...personalData });
    setEditingPersonal(false);
  }

  function handlePasswordSubmit(e) {
    e.preventDefault();
    if (!passwords.current) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (passwords.new.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }
    if (passwords.new !== passwords.confirm) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setPasswordError('');
    setPasswordSuccess(true);
    setTimeout(() => {
      setPasswordModalOpen(false);
      setPasswordSuccess(false);
      setPasswords({ current: '', new: '', confirm: '' });
    }, 1500);
  }

  return (
    <div className="udh-root upp2-root">

      {/* ═══ HERO — template identical ═══ */}
      <section className="udh-hero" style={{ backgroundImage: `url(${heroBg})` }}>
        <div className="udh-hero-overlay" />

        <div className="udh-topbar-right">
          <NotificationBell id="upp2-notif-btn" />
          <UserProfileChip id="upp2-profile-chip" />
        </div>

        <div className="udh-hero-content">
          <div className="udh-hero-left">
            <p className="udh-greeting-label">{getGreeting()}</p>
            <h1 className="udh-greeting-name">{firstName} <span className="udh-wave">👋</span></h1>
            <p className="udh-greeting-sub">Manage your profile, preferences and account settings.</p>
          </div>
          <div className="udh-hero-slogan" aria-hidden="true">
            <span>Happier</span>
            <span>Homes</span>
            <span>Stronger</span>
            <span>Communities</span>
          </div>
        </div>

        <div className="udh-search-bar-wrap">
          <div className="udh-search-bar" role="search">
            <div className="udh-search-left">
              <svg className="udh-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="upp2-search-input" type="text" className="udh-search-input"
                placeholder="Search settings..." value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)} aria-label="Search settings"
              />
            </div>
            <div className="udh-search-divider" />
            <div className="udh-city-select-wrap">
              <svg className="udh-pin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
              </svg>
              <select id="upp2-city-select" className="udh-city-select" value={city} onChange={e => setCity(e.target.value)}>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <svg className="udh-select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
            <button id="upp2-search-btn" className="udh-search-btn">Search</button>
          </div>
        </div>
      </section>

      {/* ═══ BELOW HERO ═══ */}
      <div className="udh-below-hero upp2-below-hero">

        {/* ── LEFT: Profile Header + Tabs + Content ── */}
        <div className="udh-main-col">

          {/* ── Profile Header Card ── */}
          <div className="upp2-profile-header-card">
            {/* Avatar */}
            <div className="upp2-avatar-wrap">
              <div className="upp2-avatar">
                {(user?.avatarUrl || user?.profilePictureUrl)
                  ? <img src={user.avatarUrl || user.profilePictureUrl} alt={user?.name || 'User'} />
                  : <span>{getInitials(user?.name ?? 'Pranay Sharma')}</span>}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarUpload}
              />
              <button
                className="upp2-avatar-camera"
                id="upp2-change-avatar-btn"
                title={isUploading ? 'Uploading to Cloudinary...' : 'Change photo'}
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {isUploading ? (
                  <span style={{ fontSize: 10, fontWeight: 700 }}>...</span>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:14,height:14}}>
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                    <circle cx="12" cy="13" r="4"/>
                  </svg>
                )}
              </button>
            </div>

            {/* Name + contact info */}
            <div className="upp2-profile-identity">
              <h2 className="upp2-profile-name">{personalData.fullName}</h2>
              <div className="upp2-contact-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:14,height:14,flexShrink:0}}>
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                </svg>
                <span>{personalData.email}</span>
              </div>
              <div className="upp2-contact-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:14,height:14,flexShrink:0}}>
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.77 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 6 6l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
                <span>{personalData.phone}</span>
              </div>
              <div className="upp2-contact-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:14,height:14,flexShrink:0}}>
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
                <span>{personalData.location}</span>
              </div>
            </div>

            {/* Edit Profile + Verified badges */}
            <div className="upp2-profile-header-actions">
              <button className="upp2-edit-profile-btn" id="upp2-edit-profile-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:14,height:14}}>
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
                Edit Profile
              </button>
              <div className="upp2-verified-badge">
                <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{width:13,height:13}}>
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Verified User
              </div>
            </div>
          </div>

          {/* ── Tab Bar ── */}
          <div className="upp2-tab-bar">
            {TABS.map(tab => (
              <button
                key={tab.id}
                id={`upp2-tab-${tab.id}`}
                className={`upp2-tab-btn ${activeTab === tab.id ? 'upp2-tab-btn--active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* ══ PERSONAL INFORMATION TAB ══ */}
          {activeTab === 'personal' && (
            <div className="upp2-tab-content">

              {/* Personal Information Section */}
              <div className="upp2-section-card">
                <div className="upp2-section-header">
                  <div className="upp2-section-header-left">
                    <div className="upp2-section-icon-wrap">
                      <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                        <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 3H8a2 2 0 0 0-2 2v2h12V5a2 2 0 0 0-2-2z"/>
                      </svg>
                    </div>
                    <div>
                      <h3 className="upp2-section-title">Personal Information</h3>
                      <p className="upp2-section-sub">Keep your information up to date for a better experience.</p>
                    </div>
                  </div>
                  {!editingPersonal ? (
                    <button className="upp2-edit-btn" id="upp2-edit-personal-btn" onClick={() => setEditingPersonal(true)}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:13,height:13}}>
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                      </svg>
                      Edit
                    </button>
                  ) : (
                    <div className="upp2-edit-actions">
                      <button className="upp2-cancel-btn" onClick={cancelPersonal}>Cancel</button>
                      <button className="upp2-save-btn" id="upp2-save-personal-btn" onClick={savePersonal}>Save</button>
                    </div>
                  )}
                </div>

                {/* Fields grid */}
                <div className="upp2-fields-grid">
                  {/* Full Name */}
                  <div className="upp2-field-group">
                    <label className="upp2-field-label">Full Name</label>
                    <input
                      id="upp2-field-fullname"
                      className={`upp2-field-input ${editingPersonal ? 'upp2-field-input--editable' : ''}`}
                      readOnly={!editingPersonal}
                      value={editingPersonal ? personalDraft.fullName : personalData.fullName}
                      onChange={e => setPersonalDraft(d => ({ ...d, fullName: e.target.value }))}
                    />
                  </div>

                  {/* Email */}
                  <div className="upp2-field-group">
                    <label className="upp2-field-label">Email Address</label>
                    <input
                      id="upp2-field-email"
                      type="email"
                      className={`upp2-field-input ${editingPersonal ? 'upp2-field-input--editable' : ''}`}
                      readOnly={!editingPersonal}
                      value={editingPersonal ? personalDraft.email : personalData.email}
                      onChange={e => setPersonalDraft(d => ({ ...d, email: e.target.value }))}
                    />
                  </div>

                  {/* Phone */}
                  <div className="upp2-field-group">
                    <label className="upp2-field-label">Phone Number</label>
                    <input
                      id="upp2-field-phone"
                      type="tel"
                      className={`upp2-field-input ${editingPersonal ? 'upp2-field-input--editable' : ''}`}
                      readOnly={!editingPersonal}
                      value={editingPersonal ? personalDraft.phone : personalData.phone}
                      onChange={e => setPersonalDraft(d => ({ ...d, phone: e.target.value }))}
                    />
                  </div>

                  {/* Location */}
                  <div className="upp2-field-group">
                    <label className="upp2-field-label">Location</label>
                    <input
                      id="upp2-field-location"
                      className={`upp2-field-input ${editingPersonal ? 'upp2-field-input--editable' : ''}`}
                      readOnly={!editingPersonal}
                      value={editingPersonal ? personalDraft.location : personalData.location}
                      onChange={e => setPersonalDraft(d => ({ ...d, location: e.target.value }))}
                    />
                  </div>

                  {/* Date of Birth */}
                  <div className="upp2-field-group">
                    <label className="upp2-field-label">Date of Birth</label>
                    <div className={`upp2-field-input upp2-field-input--dob ${editingPersonal ? 'upp2-field-input--editable' : ''}`}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:14,height:14,flexShrink:0}}>
                        <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                      </svg>
                      {editingPersonal
                        ? <input type="date" className="upp2-dob-input" defaultValue="2002-03-12"
                            onChange={e => setPersonalDraft(d => ({ ...d, dob: e.target.value }))} />
                        : <span>{personalData.dob}</span>
                      }
                    </div>
                  </div>

                  {/* Gender */}
                  <div className="upp2-field-group">
                    <label className="upp2-field-label">Gender</label>
                    {editingPersonal ? (
                      <div className="upp2-field-input upp2-field-input--editable upp2-field-input--select">
                        <select
                          id="upp2-field-gender"
                          className="upp2-select"
                          value={personalDraft.gender}
                          onChange={e => setPersonalDraft(d => ({ ...d, gender: e.target.value }))}
                        >
                          {['Male','Female','Non-binary','Prefer not to say'].map(g => (
                            <option key={g} value={g}>{g}</option>
                          ))}
                        </select>
                        <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2.5" style={{width:13,height:13,flexShrink:0,pointerEvents:'none'}}>
                          <polyline points="6 9 12 15 18 9"/>
                        </svg>
                      </div>
                    ) : (
                      <div className="upp2-field-input upp2-field-input--select">
                        <span style={{flex:1}}>{personalData.gender}</span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2.5" style={{width:13,height:13,flexShrink:0}}>
                          <polyline points="6 9 12 15 18 9"/>
                        </svg>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Address Information Section */}
              <div className="upp2-section-card" id="upp2-address-section">
                <div className="upp2-section-header">
                  <div className="upp2-section-header-left">
                    <div className="upp2-section-icon-wrap">
                      <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                      </svg>
                    </div>
                    <div>
                      <h3 className="upp2-section-title">Address Information</h3>
                      <p className="upp2-section-sub">This helps professionals reach your location.</p>
                    </div>
                  </div>
                  <button className="upp2-edit-btn" id="upp2-edit-address-btn" onClick={() => setEditingAddress(v => !v)}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:13,height:13}}>
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                    {editingAddress ? 'Done' : 'Edit'}
                  </button>
                </div>

                {/* Address card */}
                <div className="upp2-address-card">
                  <div className="upp2-address-pin">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                    </svg>
                  </div>
                  <div className="upp2-address-text">
                    <span>House No. 221, Sector 22</span>
                    <span>Chandigarh, 160022</span>
                    <span>India</span>
                  </div>
                  <div className="upp2-default-badge">Default Address</div>
                </div>

                {editingAddress && (
                  <button
                    className="upp2-add-address-btn"
                    id="upp2-add-address-btn"
                    onClick={() => alert('Add new address modal / form will open here.')}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{width:14,height:14}}>
                      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                    Add New Address
                  </button>
                )}
              </div>

              {/* Better Services. Brighter Communities. Banner */}
              <div className="upp2-services-banner" style={{ backgroundImage: `url(${lowerLeafBg})` }}>
                <div className="upp2-services-banner-left">
                  <div className="upp2-services-leaf">
                    <svg viewBox="0 0 24 24" fill="none" style={{width:32,height:32}}>
                      <path d="M12 22V10" stroke="#1b6b3a" strokeWidth="2.5" strokeLinecap="round"/>
                      <path d="M12 14C8 10 3 11 3 16C3 20 8 20 12 16" fill="#22c55e" opacity="0.9"/>
                      <path d="M12 11C16 7 21 8 21 13C21 17 16 17 12 13" fill="#1b6b3a" opacity="0.9"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className="upp2-services-title">Better Services.<br />Brighter Communities.</h3>
                    <p className="upp2-services-sub">Keep your profile updated to get personalized recommendations and a smoother experience.</p>
                  </div>
                </div>
                <button
                  className="upp2-services-btn"
                  id="upp2-explore-services-btn"
                  onClick={() => setActivePage && setActivePage('dashboard')}
                >
                  Explore Services →
                </button>
              </div>

            </div>
          )}

          {/* ══ PREFERENCES TAB ══ */}
          {activeTab === 'preferences' && (
            <div className="upp2-section-card">
              <div className="upp2-section-header">
                <div className="upp2-section-header-left">
                  <div className="upp2-section-icon-wrap">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className="upp2-section-title">App Preferences</h3>
                    <p className="upp2-section-sub">Customize your language and display preferences.</p>
                  </div>
                </div>
              </div>

              <div className="upp2-settings-list">
                <div className="upp2-pref-row">
                  <div>
                    <h4 className="upp2-pref-title">Language</h4>
                    <p className="upp2-pref-desc">Choose your preferred language for the interface.</p>
                  </div>
                  <span className="upp2-badge-pill">English (India)</span>
                </div>
                <div className="upp2-pref-row">
                  <div>
                    <h4 className="upp2-pref-title">Currency</h4>
                    <p className="upp2-pref-desc">Default transaction currency across all bookings.</p>
                  </div>
                  <span className="upp2-badge-pill">INR (₹)</span>
                </div>
                <div className="upp2-pref-row">
                  <div>
                    <h4 className="upp2-pref-title">Theme</h4>
                    <p className="upp2-pref-desc">Light cooperative theme optimized for readability.</p>
                  </div>
                  <span className="upp2-badge-pill">Emerald Light</span>
                </div>
              </div>
            </div>
          )}

          {/* ══ SECURITY TAB ══ */}
          {activeTab === 'security' && (
            <div className="upp2-section-card">
              <div className="upp2-section-header">
                <div className="upp2-section-header-left">
                  <div className="upp2-section-icon-wrap">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className="upp2-section-title">Security & Credentials</h3>
                    <p className="upp2-section-sub">Manage your password, two-factor authentication, and sessions.</p>
                  </div>
                </div>
              </div>

              <div className="upp2-settings-list">
                <div className="upp2-pref-row">
                  <div>
                    <h4 className="upp2-pref-title">Account Password</h4>
                    <p className="upp2-pref-desc">Keep your password strong and update regularly.</p>
                  </div>
                  <button
                    className="upp2-edit-btn"
                    onClick={() => {
                      setPasswordModalOpen(true);
                      setPasswordSuccess(false);
                      setPasswordError('');
                      setPasswords({ current: '', new: '', confirm: '' });
                    }}
                  >
                    Change Password
                  </button>
                </div>
                <div className="upp2-pref-row">
                  <div>
                    <h4 className="upp2-pref-title">Two-Factor Authentication</h4>
                    <p className="upp2-pref-desc">Protect your account with SMS verification upon login.</p>
                  </div>
                  <span className="upp2-verified-pill" style={{margin:0}}>Active</span>
                </div>
              </div>
            </div>
          )}

          {/* ══ NOTIFICATIONS TAB ══ */}
          {activeTab === 'notifications' && (
            <div className="upp2-section-card">
              <div className="upp2-section-header">
                <div className="upp2-section-header-left">
                  <div className="upp2-section-icon-wrap">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className="upp2-section-title">Notification Settings</h3>
                    <p className="upp2-section-sub">Choose how you want to be notified about bookings and updates.</p>
                  </div>
                </div>
                <button className="upp2-edit-btn" onClick={() => setActivePage && setActivePage('settings')}>
                  All Settings →
                </button>
              </div>

              <div className="upp2-settings-list">
                {[
                  { key: 'bookings', title: 'Booking Status & Reminders', desc: 'Get updates on your active bookings and arrival notifications.' },
                  { key: 'promotions', title: 'Special Offers & Discounts', desc: 'Receive community discount codes and seasonal promotional emails.' },
                  { key: 'security', title: 'Security & Account Alerts', desc: 'Critical alerts about logins and password modifications.' },
                  { key: 'whatsapp', title: 'WhatsApp Notifications', desc: 'Direct WhatsApp confirmations for your scheduled services.' },
                ].map(item => (
                  <div key={item.key} className="upp2-pref-row">
                    <div style={{maxWidth: '78%'}}>
                      <h4 className="upp2-pref-title">{item.title}</h4>
                      <p className="upp2-pref-desc">{item.desc}</p>
                    </div>
                    <label className="upp2-switch">
                      <input
                        type="checkbox"
                        checked={notifPreferences[item.key]}
                        onChange={() => setNotifPreferences(p => ({ ...p, [item.key]: !p[item.key] }))}
                      />
                      <span className="upp2-slider round" />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="upp2-right-col">

          {/* 1. Account Status */}
          <div className="upp2-status-card" id="upp2-status-card">
            <div className="upp2-status-header">
              <div className="upp2-status-shield">
                <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}>
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  <polyline points="9 12 11 14 15 10"/>
                </svg>
              </div>
              <div>
                <h3 className="upp2-status-title">Account Status</h3>
                <div className="upp2-verified-pill">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.5" style={{width:12,height:12}}>
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  Verified User
                </div>
                <p className="upp2-status-sub">Your account is verified and active.</p>
              </div>
            </div>
          </div>

          {/* 2. Quick Stats */}
          <div className="upp2-stats-card" id="upp2-stats-card">
            <div className="upp2-stats-header">
              <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
              <h3 className="upp2-stats-title">Quick Stats</h3>
            </div>
            <div className="upp2-stats-list">

              <div className="upp2-stat-row">
                <div className="upp2-stat-left">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" style={{width:14,height:14}}>
                    <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                  <span>Total Bookings</span>
                </div>
                <span className="upp2-stat-val">12</span>
              </div>

              <div className="upp2-stat-row">
                <div className="upp2-stat-left">
                  <svg viewBox="0 0 24 24" fill="#e91e63" stroke="none" style={{width:14,height:14}}>
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                  </svg>
                  <span>Saved Companies</span>
                </div>
                <span className="upp2-stat-val">6</span>
              </div>

              <div className="upp2-stat-row">
                <div className="upp2-stat-left">
                  <svg viewBox="0 0 24 24" fill="#f59e0b" stroke="none" style={{width:14,height:14}}>
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                  </svg>
                  <span>Reviews Given</span>
                </div>
                <span className="upp2-stat-val">5</span>
              </div>

              <div className="upp2-stat-row">
                <div className="upp2-stat-left">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" style={{width:14,height:14}}>
                    <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                  <span>Member Since</span>
                </div>
                <span className="upp2-stat-val upp2-stat-val--date">Aug 2024</span>
              </div>

            </div>
          </div>

          {/* 3. Manage Account */}
          <div className="upp2-manage-card" id="upp2-manage-card">
            <h3 className="upp2-manage-title">Manage Account</h3>
            <div className="upp2-manage-list">

              {[
                {
                  id: 'change-password', label: 'Change Password',
                  icon: <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:15,height:15}}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
                  onClick: () => {
                    setPasswordModalOpen(true);
                    setPasswordSuccess(false);
                    setPasswordError('');
                    setPasswords({ current: '', new: '', confirm: '' });
                  }
                },
                {
                  id: 'manage-addresses', label: 'Manage Addresses',
                  icon: <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:15,height:15}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
                  onClick: () => {
                    setActiveTab('personal');
                    setEditingAddress(true);
                    setTimeout(() => {
                      document.getElementById('upp2-address-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 100);
                  }
                },
                {
                  id: 'payment-methods', label: 'Payment Methods',
                  icon: <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:15,height:15}}><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
                  onClick: () => setActivePage && setActivePage('payments')
                },
                {
                  id: 'notification-settings', label: 'Notification Settings',
                  icon: <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:15,height:15}}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
                  onClick: () => setActiveTab('notifications')
                },
              ].map(item => (
                <button
                  key={item.id}
                  id={`upp2-manage-${item.id}`}
                  className="upp2-manage-row"
                  onClick={item.onClick}
                >
                  <div className="upp2-manage-icon">{item.icon}</div>
                  <span className="upp2-manage-label">{item.label}</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" style={{width:14,height:14,flexShrink:0}}>
                    <polyline points="9 18 15 12 9 6"/>
                  </svg>
                </button>
              ))}

              {/* Delete Account — red */}
              <button
                id="upp2-manage-delete-account"
                className="upp2-manage-row upp2-manage-row--danger"
                onClick={() => setDeleteModalOpen(true)}
              >
                <div className="upp2-manage-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:15,height:15}}>
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                    <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
                  </svg>
                </div>
                <span className="upp2-manage-label upp2-manage-label--danger">Delete Account</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="#fca5a5" strokeWidth="2.5" strokeLinecap="round" style={{width:14,height:14,flexShrink:0}}>
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </button>

            </div>
          </div>

          {/* 4. Need Help? */}
          <div className="upp2-help-card" id="upp2-help-card">
            <div className="upp2-help-content">
              <div className="upp2-help-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:30,height:30}}>
                  <path d="M3 14h3a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H3v7z"/><path d="M18 14h3a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3v7z"/>
                  <path d="M3 14v1a5 5 0 0 0 5 5h1"/><path d="M18 14v1a5 5 0 0 1-5 5"/>
                  <path d="M12 2a9 9 0 0 0-9 9v3"/><path d="M21 11a9 9 0 0 0-9-9"/>
                </svg>
              </div>
              <div>
                <h3 className="upp2-help-title">Need Help?</h3>
                <p className="upp2-help-sub">Have questions about your account? We're here to help.</p>
              </div>
            </div>
            <button
              className="upp2-contact-btn"
              id="upp2-contact-support-btn"
              onClick={() => setActivePage && setActivePage('support')}
            >
              Contact Support →
            </button>
          </div>

        </div>
      </div>

      {/* ═══ CHANGE PASSWORD MODAL ═══ */}
      {passwordModalOpen && (
        <div className="upp2-modal-overlay" onClick={() => setPasswordModalOpen(false)}>
          <div className="upp2-modal-card" onClick={e => e.stopPropagation()}>
            <div className="upp2-modal-header">
              <div className="upp2-modal-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}>
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </div>
              <div style={{flex:1}}>
                <h3 className="upp2-modal-title">Change Password</h3>
                <p className="upp2-modal-sub">Ensure your account stays secure with a strong password.</p>
              </div>
              <button className="upp2-modal-close" onClick={() => setPasswordModalOpen(false)}>×</button>
            </div>

            {passwordSuccess ? (
              <div className="upp2-modal-success">
                <svg viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" style={{width:32,height:32}}>
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <p>Password updated successfully!</p>
              </div>
            ) : (
              <form onSubmit={handlePasswordSubmit} className="upp2-modal-form">
                {passwordError && <div className="upp2-modal-error">{passwordError}</div>}
                <div className="upp2-modal-input-group">
                  <label>Current Password</label>
                  <input
                    type="password"
                    placeholder="Enter current password"
                    value={passwords.current}
                    onChange={e => setPasswords({ ...passwords, current: e.target.value })}
                    required
                  />
                </div>
                <div className="upp2-modal-input-group">
                  <label>New Password</label>
                  <input
                    type="password"
                    placeholder="At least 6 characters"
                    value={passwords.new}
                    onChange={e => setPasswords({ ...passwords, new: e.target.value })}
                    required
                  />
                </div>
                <div className="upp2-modal-input-group">
                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    placeholder="Confirm your new password"
                    value={passwords.confirm}
                    onChange={e => setPasswords({ ...passwords, confirm: e.target.value })}
                    required
                  />
                </div>
                <div className="upp2-modal-actions">
                  <button type="button" className="upp2-modal-cancel" onClick={() => setPasswordModalOpen(false)}>Cancel</button>
                  <button type="submit" className="upp2-modal-submit">Update Password</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ═══ DELETE ACCOUNT MODAL ═══ */}
      {deleteModalOpen && (
        <div className="upp2-modal-overlay" onClick={() => setDeleteModalOpen(false)}>
          <div className="upp2-modal-card upp2-modal-card--danger" onClick={e => e.stopPropagation()}>
            <div className="upp2-modal-header">
              <div className="upp2-modal-icon-wrap upp2-modal-icon-wrap--danger">
                <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}>
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                  <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
                </svg>
              </div>
              <div style={{flex:1}}>
                <h3 className="upp2-modal-title" style={{color: '#b91c1c'}}>Delete Account</h3>
                <p className="upp2-modal-sub">This action is permanent and cannot be undone.</p>
              </div>
              <button className="upp2-modal-close" onClick={() => setDeleteModalOpen(false)}>×</button>
            </div>

            <div className="upp2-modal-body">
              <p style={{fontSize: '0.84rem', color: '#475569', lineHeight: 1.5, margin: '14px 0'}}>
                Deleting your account will permanently remove your personal profile, active bookings, payment history, and preferences from Karmika.
              </p>
            </div>

            <div className="upp2-modal-actions">
              <button type="button" className="upp2-modal-cancel" onClick={() => setDeleteModalOpen(false)}>Keep Account</button>
              <button
                type="button"
                className="upp2-modal-submit upp2-modal-submit--danger"
                onClick={() => {
                  alert('Your account has been marked for deletion.');
                  setDeleteModalOpen(false);
                  if (logout) logout();
                }}
              >
                Yes, Delete Account
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
