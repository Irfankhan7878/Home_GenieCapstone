import { useState, useRef } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import { cloudinaryService } from '../../../services/cloudinaryService';
import { userService } from '../../../services/userService';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import './UserDashboardHome.css';
import './UserSettingsPage.css';

/* ─── helpers ─────────────────────────────────────────── */
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning,';
  if (h < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const SETTINGS_TABS = [
  {
    id: 'account',
    label: 'Account Settings',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
  {
    id: 'security',
    label: 'Privacy & Security',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
  {
    id: 'appearance',
    label: 'Appearance',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="5" />
        <line x1="12" y1="1" x2="12" y2="3" />
        <line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" />
        <line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </svg>
    ),
  },
  {
    id: 'language',
    label: 'Language',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
  },
];

export default function UserSettingsPage() {
  const { user, setActivePage, updateUser } = useDashboard();
  const [activeTab, setActiveTab] = useState('account');
  const fileInputRef = useRef(null);

  /* ── Profile settings state ── */
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    fullName: user?.name ?? 'Pranay Sharma',
    email: user?.email ?? 'pranay.sharma@example.com',
    phone: '+91 98765 43210',
    location: 'Chandigarh, India',
    avatar: user?.avatarUrl || user?.profilePictureUrl || null,
  });
  const [profileDraft, setProfileDraft] = useState({ ...profileData });

  /* ── Avatar modal ── */
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarTab, setAvatarTab] = useState('upload'); // 'upload'|'url'|'pick'
  const [avatarUrlInput, setAvatarUrlInput] = useState('');
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  /* Preset avatars */
  const PRESET_AVATARS = [
    { bg: 'linear-gradient(135deg,#00A86B,#14B8A6)', label: 'Teal' },
    { bg: 'linear-gradient(135deg,#3B82F6,#6366F1)', label: 'Blue' },
    { bg: 'linear-gradient(135deg,#F59E0B,#EF4444)', label: 'Amber' },
    { bg: 'linear-gradient(135deg,#8B5CF6,#EC4899)', label: 'Purple' },
    { bg: 'linear-gradient(135deg,#10B981,#059669)', label: 'Green' },
    { bg: 'linear-gradient(135deg,#F97316,#EAB308)', label: 'Orange' },
  ];

  /* ── Preferences state ── */
  const [isEditingPrefs, setIsEditingPrefs] = useState(false);
  const [prefsData, setPrefsData] = useState({
    defaultLocation: 'Chandigarh',
    category: 'All Categories',
    radius: '10 km',
    language: 'English',
  });
  const [prefsDraft, setPrefsDraft] = useState({ ...prefsData });

  /* ── Appearance state ── */
  const [theme, setTheme] = useState('light');
  const [accentColor, setAccentColor] = useState('#00A86B');
  const [fontSize, setFontSize] = useState('standard');

  /* ── Privacy state ── */
  const [twoFactor, setTwoFactor] = useState(false);
  const [profileVisible, setProfileVisible] = useState(true);

  /* ── Language state ── */
  const [language, setLanguage] = useState('English');
  const [region, setRegion] = useState('India');
  const [dateFormat, setDateFormat] = useState('DD/MM/YYYY');

  /* ── App notifications toggles ── */
  const [appSettings, setAppSettings] = useState({
    emailNotifs: true,
    smsNotifs: true,
    pushBookings: true,
    pushArrival: true,
    pushMarketing: false,
    weeklyDigest: false,
    inAppSounds: true,
  });
  /* ── Modal states for quick actions ── */
  const [modalAction, setModalAction] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const firstName = profileData.fullName.split(' ')[0] || 'Pranay';

  function showToast(msg) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2500);
  }

  function handleSaveProfile() {
    setProfileData({ ...profileDraft });
    updateUser({ avatarUrl: profileDraft.avatar });
    setIsEditingProfile(false);
    showToast('Profile updated successfully!');
  }

  function handleCancelProfile() {
    setProfileDraft({ ...profileData });
    setIsEditingProfile(false);
  }

  function handleSavePrefs() {
    setPrefsData({ ...prefsDraft });
    setIsEditingPrefs(false);
    showToast('Preferences saved successfully!');
  }

  function handleCancelPrefs() {
    setPrefsDraft({ ...prefsData });
    setIsEditingPrefs(false);
  }

  function toggleAppSetting(key) {
    setAppSettings(prev => ({ ...prev, [key]: !prev[key] }));
    showToast('Setting updated.');
  }

  /* ── Avatar upload helpers with Cloudinary ── */
  function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setAvatarPreview(ev.target.result);
    reader.readAsDataURL(file);
  }

  async function applyAvatarPreview() {
    if (!avatarPreview && !avatarFile) return;
    setIsUploadingAvatar(true);
    let finalUrl = avatarPreview;
    try {
      if (avatarFile) {
        showToast('Uploading photo to Cloudinary...');
        const res = await cloudinaryService.uploadImage(avatarFile, { folder: 'karmika_profiles' });
        if (res?.secure_url) {
          finalUrl = res.secure_url;
        }
      }

      setProfileData(prev => ({ ...prev, avatar: finalUrl }));
      setProfileDraft(prev => ({ ...prev, avatar: finalUrl }));
      updateUser({ avatarUrl: finalUrl, profilePictureUrl: finalUrl });

      // Save to localStorage
      try {
        const saved = JSON.parse(localStorage.getItem('karmika_user') || '{}');
        localStorage.setItem('karmika_user', JSON.stringify({ ...saved, avatarUrl: finalUrl, profilePictureUrl: finalUrl }));
      } catch (err) {}

      // Persist to backend API
      try {
        await userService.updateProfile({ profilePictureUrl: finalUrl });
      } catch (err) {
        console.error('Failed to sync profile picture to backend:', err);
      }

      setAvatarModalOpen(false);
      setAvatarPreview(null);
      setAvatarFile(null);
      showToast('Profile picture saved to Cloudinary!');
    } catch (err) {
      console.warn('Cloudinary upload warning:', err);
      // Fallback: apply preview locally so user is not stuck
      setProfileData(prev => ({ ...prev, avatar: avatarPreview }));
      setProfileDraft(prev => ({ ...prev, avatar: avatarPreview }));
      updateUser({ avatarUrl: avatarPreview });
      setAvatarModalOpen(false);
      setAvatarPreview(null);
      setAvatarFile(null);
      showToast(`Applied locally (Cloudinary: ${err.message})`);
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  function applyAvatarUrl() {
    if (!avatarUrlInput.trim()) return;
    setProfileData(prev => ({ ...prev, avatar: avatarUrlInput }));
    setProfileDraft(prev => ({ ...prev, avatar: avatarUrlInput }));
    updateUser({ avatarUrl: avatarUrlInput });
    setAvatarModalOpen(false);
    setAvatarUrlInput('');
    showToast('Avatar updated!');
  }

  function applyPresetAvatar(bg) {
    // Store the gradient string as a special avatar marker
    const marker = `__gradient__${bg}`;
    setProfileData(prev => ({ ...prev, avatar: marker }));
    setProfileDraft(prev => ({ ...prev, avatar: marker }));
    updateUser({ avatarUrl: marker });
    setAvatarModalOpen(false);
    showToast('Avatar updated!');
  }

  return (
    <div className="udh-root usp-settings-root">

      {/* ═══ HERO HEADER ═══ */}
      <section className="udh-hero" style={{ backgroundImage: `url(${heroBg})` }}>
        <div className="udh-hero-overlay" />

        <div className="udh-topbar-right">
          <NotificationBell id="set-notif-btn" />
          <UserProfileChip id="set-profile-chip" />
        </div>

        <div className="udh-hero-content">
          <div className="udh-hero-left">
            <p className="udh-greeting-label">{getGreeting()}</p>
            <h1 className="udh-greeting-name">{firstName} <span className="udh-wave">👋</span></h1>
            <p className="udh-greeting-sub">Manage your account credentials, preferences, and privacy controls.</p>
          </div>
          <div className="udh-hero-slogan" aria-hidden="true">
            <span>Happier</span>
            <span>Homes</span>
            <span>Stronger</span>
            <span>Communities</span>
          </div>
        </div>
      </section>

      {/* ═══ SETTINGS CONTAINER ═══ */}
      <div className="usp-settings-container">

        {/* ── TOP TAB NAVIGATION BAR ── */}
        <div className="usp-settings-tabs-bar">
          {SETTINGS_TABS.map(tab => (
            <button
              key={tab.id}
              type="button"
              className={`usp-tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="usp-tab-icon">{tab.icon}</span>
              <span className="usp-tab-label">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="usp-settings-toast">
            <span>✓</span> {toastMessage}
          </div>
        )}

        {/* ── MAIN 2-COLUMN LAYOUT — only for 'account' tab ── */}
        {activeTab === 'account' && (
        <div className="usp-settings-grid">

          {/* LEFT COLUMN: MAIN SECTIONS */}
          <div className="usp-settings-main-col">

            {/* CARD 1: Profile Settings */}
            <div className="usp-card usp-profile-card">
              <div className="usp-card-header">
                <div className="usp-card-title-group">
                  <div className="usp-header-icon-box usp-icon-user">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="usp-card-title">Profile Settings</h2>
                    <p className="usp-card-sub">Update your personal information.</p>
                  </div>
                </div>

                {isEditingProfile ? (
                  <div className="usp-edit-actions">
                    <button type="button" className="usp-cancel-link" onClick={handleCancelProfile}>
                      Cancel
                    </button>
                    <button type="button" className="usp-save-btn" onClick={handleSaveProfile}>
                      Save
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="usp-edit-btn"
                    onClick={() => { setProfileDraft({ ...profileData }); setIsEditingProfile(true); }}
                  >
                    Edit
                  </button>
                )}
              </div>

              <div className="usp-profile-body">
                {/* Avatar with Camera badge */}
                <div className="usp-avatar-wrapper">
                  {/* Avatar display */}
                  {profileData.avatar && !profileData.avatar.startsWith('__gradient__') ? (
                    <img src={profileData.avatar} alt={profileData.fullName} className="usp-avatar-img" />
                  ) : (
                    <div
                      className="usp-avatar-img usp-avatar-gradient"
                      style={{
                        background: profileData.avatar?.startsWith('__gradient__')
                          ? profileData.avatar.replace('__gradient__', '')
                          : 'linear-gradient(135deg,#00A86B,#14B8A6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '2rem', fontWeight: 700, color: '#fff',
                      }}
                    >
                      {getInitials(profileData.fullName)}
                    </div>
                  )}
                  <button
                    type="button"
                    className="usp-avatar-cam-btn"
                    title="Change Photo"
                    onClick={() => setAvatarModalOpen(true)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
                  </button>
                </div>

                {/* 2x2 Field Grid */}
                <div className="usp-fields-grid">
                  {/* Full Name */}
                  <div className="usp-field-item">
                    <label className="usp-field-label">Full Name</label>
                    {isEditingProfile ? (
                      <input
                        type="text"
                        className="usp-field-input"
                        value={profileDraft.fullName}
                        onChange={e => setProfileDraft({ ...profileDraft, fullName: e.target.value })}
                      />
                    ) : (
                      <div className="usp-field-value-box">{profileData.fullName}</div>
                    )}
                  </div>

                  {/* Email Address */}
                  <div className="usp-field-item">
                    <label className="usp-field-label">Email Address</label>
                    {isEditingProfile ? (
                      <input
                        type="email"
                        className="usp-field-input"
                        value={profileDraft.email}
                        onChange={e => setProfileDraft({ ...profileDraft, email: e.target.value })}
                      />
                    ) : (
                      <div className="usp-field-value-box">{profileData.email}</div>
                    )}
                  </div>

                  {/* Phone Number */}
                  <div className="usp-field-item">
                    <label className="usp-field-label">Phone Number</label>
                    {isEditingProfile ? (
                      <input
                        type="tel"
                        className="usp-field-input"
                        value={profileDraft.phone}
                        onChange={e => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                      />
                    ) : (
                      <div className="usp-field-value-box">{profileData.phone}</div>
                    )}
                  </div>

                  {/* Location */}
                  <div className="usp-field-item">
                    <label className="usp-field-label">Location</label>
                    {isEditingProfile ? (
                      <div className="usp-field-input-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        <input
                          type="text"
                          className="usp-field-input inside-icon"
                          value={profileDraft.location}
                          onChange={e => setProfileDraft({ ...profileDraft, location: e.target.value })}
                        />
                      </div>
                    ) : (
                      <div className="usp-field-value-box has-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        <span>{profileData.location}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* CARD 2: Preferences */}
            <div className="usp-card usp-prefs-card">
              <div className="usp-card-header">
                <div className="usp-card-title-group">
                  <div className="usp-header-icon-box usp-icon-gear">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="usp-card-title">Preferences</h2>
                    <p className="usp-card-sub">Set your service and app preferences.</p>
                  </div>
                </div>

                {isEditingPrefs ? (
                  <div className="usp-edit-actions">
                    <button type="button" className="usp-cancel-link" onClick={handleCancelPrefs}>
                      Cancel
                    </button>
                    <button type="button" className="usp-save-btn" onClick={handleSavePrefs}>
                      Save
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="usp-edit-btn"
                    onClick={() => { setPrefsDraft({ ...prefsData }); setIsEditingPrefs(true); }}
                  >
                    Edit
                  </button>
                )}
              </div>

              <div className="usp-prefs-grid">
                {/* Default Location */}
                <div className="usp-pref-field">
                  <label className="usp-field-label">Default Location</label>
                  {isEditingPrefs ? (
                    <select
                      className="usp-select-box"
                      value={prefsDraft.defaultLocation}
                      onChange={e => setPrefsDraft({ ...prefsDraft, defaultLocation: e.target.value })}
                    >
                      <option value="Chandigarh">Chandigarh</option>
                      <option value="Mohali">Mohali</option>
                      <option value="Panchkula">Panchkula</option>
                      <option value="Delhi NCR">Delhi NCR</option>
                      <option value="Bangalore">Bangalore</option>
                    </select>
                  ) : (
                    <div className="usp-select-display has-icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      <span>{prefsData.defaultLocation}</span>
                    </div>
                  )}
                </div>

                {/* Preferred Service Categories */}
                <div className="usp-pref-field">
                  <label className="usp-field-label">Preferred Service Categories</label>
                  {isEditingPrefs ? (
                    <select
                      className="usp-select-box"
                      value={prefsDraft.category}
                      onChange={e => setPrefsDraft({ ...prefsDraft, category: e.target.value })}
                    >
                      <option value="All Categories">All Categories</option>
                      <option value="Plumbing">Plumbing</option>
                      <option value="Cleaning">Home Cleaning</option>
                      <option value="Electrical">Electrical</option>
                      <option value="Painting">Painting</option>
                      <option value="Gardening">Gardening</option>
                    </select>
                  ) : (
                    <div className="usp-select-display with-arrow">
                      <span>{prefsData.category}</span>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Distance Radius */}
                <div className="usp-pref-field">
                  <label className="usp-field-label">Distance Radius</label>
                  {isEditingPrefs ? (
                    <select
                      className="usp-select-box"
                      value={prefsDraft.radius}
                      onChange={e => setPrefsDraft({ ...prefsDraft, radius: e.target.value })}
                    >
                      <option value="5 km">5 km</option>
                      <option value="10 km">10 km</option>
                      <option value="15 km">15 km</option>
                      <option value="25 km">25 km</option>
                      <option value="50 km">50 km</option>
                    </select>
                  ) : (
                    <div className="usp-select-display with-arrow">
                      <span>{prefsData.radius}</span>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Preferred Language */}
                <div className="usp-pref-field">
                  <label className="usp-field-label">Preferred Language</label>
                  {isEditingPrefs ? (
                    <select
                      className="usp-select-box"
                      value={prefsDraft.language}
                      onChange={e => setPrefsDraft({ ...prefsDraft, language: e.target.value })}
                    >
                      <option value="English">English</option>
                      <option value="Hindi">हिन्दी (Hindi)</option>
                      <option value="Punjabi">ਪੰਜਾਬੀ (Punjabi)</option>
                    </select>
                  ) : (
                    <div className="usp-select-display with-arrow">
                      <span>{prefsData.language}</span>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* CARD 3: Account Status */}
            <div className="usp-card usp-status-card-main">
              <div className="usp-card-header">
                <div className="usp-card-title-group">
                  <div className="usp-header-icon-box usp-icon-shield">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="usp-card-title">Account Status</h2>
                    <p className="usp-card-sub">Your account is verified and active.</p>
                  </div>
                </div>
              </div>

              {/* Tinted inner status badge card */}
              <div className="usp-verified-badge-card">
                <div className="usp-verified-left">
                  <div className="usp-verified-shield-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      <polyline points="9 12 11 14 15 10" />
                    </svg>
                  </div>
                  <div className="usp-verified-text">
                    <h4 className="usp-verified-title">Verified User</h4>
                    <p className="usp-verified-desc">
                      Your identity has been verified. You can book services and connect with professionals.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="usp-view-details-btn"
                  onClick={() => setModalAction('details')}
                >
                  View Details
                </button>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: SECURITY, ACTIONS & TOGGLES */}
          <div className="usp-settings-sidebar-col">

            {/* CARD 1: Keep Your Account Secure */}
            <div className="usp-card usp-side-secure-card">
              <div className="usp-secure-header">
                <div className="usp-secure-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                </div>
                <div>
                  <h3 className="usp-secure-title">Keep Your Account Secure</h3>
                  <p className="usp-secure-sub">Enable security features to keep your information safe.</p>
                </div>
              </div>
              <button
                type="button"
                className="usp-manage-sec-btn"
                onClick={() => setModalAction('password')}
              >
                Manage Security →
              </button>
            </div>

            {/* CARD 2: Quick Actions */}
            <div className="usp-card usp-quick-actions-card">
              <div className="usp-quick-head">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                </svg>
                <h3 className="usp-quick-title">Quick Actions</h3>
              </div>

              <div className="usp-actions-list">
                <button type="button" className="usp-action-item" onClick={() => setModalAction('password')}>
                  <div className="usp-action-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </div>
                  <span>Change Password</span>
                </button>

                <button type="button" className="usp-action-item" onClick={() => setModalAction('email')}>
                  <div className="usp-action-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </div>
                  <span>Update Email</span>
                </button>

                <button type="button" className="usp-action-item" onClick={() => setModalAction('phone')}>
                  <div className="usp-action-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </div>
                  <span>Update Phone Number</span>
                </button>

                <button type="button" className="usp-action-item" onClick={() => setModalAction('address')}>
                  <div className="usp-action-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <span>Manage Addresses</span>
                </button>

                <button type="button" className="usp-action-item is-delete" onClick={() => setModalAction('delete')}>
                  <div className="usp-action-icon delete-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                  </div>
                  <span className="delete-text">Delete Account</span>
                </button>
              </div>
            </div>

            {/* CARD 3: App Settings (Toggles) */}
            <div className="usp-card usp-app-settings-card">
              <div className="usp-app-head">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                <h3 className="usp-app-title">App Settings</h3>
              </div>

              <div className="usp-toggles-list">
                {/* Email Notifications */}
                <div className="usp-toggle-row">
                  <div className="usp-toggle-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <polyline points="10 9 9 9 8 9" />
                    </svg>
                  </div>
                  <div className="usp-toggle-info">
                    <span className="usp-toggle-name">Email Notifications</span>
                    <span className="usp-toggle-sub">Booking updates, offers and more</span>
                  </div>
                  <label className="usp-switch">
                    <input
                      type="checkbox"
                      checked={appSettings.emailNotifs}
                      onChange={() => toggleAppSetting('emailNotifs')}
                    />
                    <span className="usp-slider" />
                  </label>
                </div>

                {/* SMS Notifications */}
                <div className="usp-toggle-row">
                  <div className="usp-toggle-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                  </div>
                  <div className="usp-toggle-info">
                    <span className="usp-toggle-name">SMS Notifications</span>
                    <span className="usp-toggle-sub">Important alerts via SMS</span>
                  </div>
                  <label className="usp-switch">
                    <input
                      type="checkbox"
                      checked={appSettings.smsNotifs}
                      onChange={() => toggleAppSetting('smsNotifs')}
                    />
                    <span className="usp-slider" />
                  </label>
                </div>

                {/* Marketing Updates */}
                <div className="usp-toggle-row">
                  <div className="usp-toggle-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </div>
                  <div className="usp-toggle-info">
                    <span className="usp-toggle-name">Marketing Updates</span>
                    <span className="usp-toggle-sub">Tips, offers and new features</span>
                  </div>
                  <label className="usp-switch">
                    <input
                      type="checkbox"
                      checked={appSettings.marketingUpdates}
                      onChange={() => toggleAppSetting('marketingUpdates')}
                    />
                    <span className="usp-slider" />
                  </label>
                </div>
              </div>
            </div>

            {/* CARD 4: Need Help? */}
            <div className="usp-card usp-side-help-card">
              <div className="usp-side-help-head">
                <div className="usp-side-headset-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                    <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                  </svg>
                </div>
                <div>
                  <h3 className="usp-side-help-title">Need Help?</h3>
                  <p className="usp-side-help-sub">Having trouble with settings? We're here to help.</p>
                </div>
              </div>
              <button
                type="button"
                className="usp-contact-outline-btn"
                onClick={() => setActivePage && setActivePage('support')}
              >
                Contact Support →
              </button>
            </div>

          </div>

        </div>
        )} {/* end account tab */}


        {/* ─── NOTIFICATIONS TAB ─── */}
        {activeTab === 'notifications' && (
          <div className="usp-tab-panel">
            <div className="usp-card">
              <div className="usp-card-header">
                <div className="usp-card-title-group">
                  <div className="usp-header-icon-box usp-icon-user">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                  </div>
                  <div><h2 className="usp-card-title">Notification Preferences</h2><p className="usp-card-sub">Choose how and when you receive notifications.</p></div>
                </div>
              </div>
              <div className="usp-toggles-list">
                {[
                  { key: 'emailNotifs', icon: '📧', name: 'Email Notifications', sub: 'Booking updates, receipts and offers' },
                  { key: 'smsNotifs', icon: '💬', name: 'SMS Notifications', sub: 'Important alerts via text message' },
                  { key: 'pushBookings', icon: '📅', name: 'Booking Confirmations', sub: 'Push alerts for booking status changes' },
                  { key: 'pushArrival', icon: '🏃', name: 'Worker Arrival Alerts', sub: 'Know when your professional is nearby' },
                  { key: 'weeklyDigest', icon: '📊', name: 'Weekly Digest', sub: 'Summary of your bookings and activity' },
                  { key: 'inAppSounds', icon: '🔔', name: 'In-App Sounds', sub: 'Sound effects for messages and alerts' },
                  { key: 'pushMarketing', icon: '🎉', name: 'Promotions & Offers', sub: 'Special deals and new service announcements' },
                ].map(({ key, icon, name, sub }) => (
                  <div key={key} className="usp-toggle-row">
                    <div className="usp-toggle-icon" style={{ fontSize: '1.2rem' }}>{icon}</div>
                    <div className="usp-toggle-info">
                      <span className="usp-toggle-name">{name}</span>
                      <span className="usp-toggle-sub">{sub}</span>
                    </div>
                    <label className="usp-switch">
                      <input type="checkbox" checked={appSettings[key]} onChange={() => toggleAppSetting(key)} />
                      <span className="usp-slider" />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}



        {/* ─── PRIVACY & SECURITY TAB ─── */}
        {activeTab === 'security' && (
          <div className="usp-tab-panel">
            <div className="usp-card">
              <div className="usp-card-header">
                <div className="usp-card-title-group">
                  <div className="usp-header-icon-box usp-icon-shield">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                  </div>
                  <div><h2 className="usp-card-title">Privacy &amp; Security</h2><p className="usp-card-sub">Protect your account and control your data.</p></div>
                </div>
              </div>
              <div className="usp-toggles-list">

                <div className="usp-toggle-row">
                  <div className="usp-toggle-icon" style={{ fontSize: '1.2rem' }}>👁️</div>
                  <div className="usp-toggle-info">
                    <span className="usp-toggle-name">Profile Visibility</span>
                    <span className="usp-toggle-sub">Let professionals view your profile details</span>
                  </div>
                  <label className="usp-switch">
                    <input type="checkbox" checked={profileVisible} onChange={() => { setProfileVisible(p => !p); showToast('Visibility updated'); }} />
                    <span className="usp-slider" />
                  </label>
                </div>
              </div>
              <div className="usp-appear-section" style={{ marginTop: '20px' }}>
                <p className="usp-field-label" style={{ marginBottom: '12px' }}>Active Sessions</p>
                <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '12px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '1.4rem' }}>💻</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#1e293b' }}>Current Device — Chrome on Windows</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Active now · Chandigarh, India</div>
                  </div>
                  <span style={{ marginLeft: 'auto', fontSize: '0.75rem', background: '#dcfce7', color: '#15803d', padding: '3px 10px', borderRadius: '20px', fontWeight: 600 }}>Current</span>
                </div>
              </div>
              <div className="usp-appear-section" style={{ marginTop: '20px' }}>
                <p className="usp-field-label" style={{ marginBottom: '12px' }}>Data &amp; Privacy</p>
                <button type="button" className="usp-manage-sec-btn" onClick={() => showToast('Data export initiated. You will receive an email shortly.')}>
                  📥 Download My Data
                </button>
              </div>
            </div>
          </div>
        )}



      </div>

      {/* ═══ AVATAR UPLOAD MODAL ═══ */}
      {avatarModalOpen && (
        <div className="usp-modal-overlay" onClick={() => setAvatarModalOpen(false)}>
          <div className="usp-modal-box usp-avatar-modal" onClick={e => e.stopPropagation()}>
            <div className="usp-modal-header">
              <h3 className="usp-modal-title">Change Profile Photo</h3>
              <button type="button" className="usp-modal-close" onClick={() => setAvatarModalOpen(false)}>✕</button>
            </div>

            {/* Avatar tab switcher */}
            <div className="usp-avatar-tab-bar">
              {[['upload','📁 Upload File'], ['url','🔗 Image URL'], ['pick','🎨 Choose Avatar']].map(([t, label]) => (
                <button key={t} type="button"
                  className={`usp-avatar-tab-btn ${avatarTab === t ? 'active' : ''}`}
                  onClick={() => { setAvatarTab(t); setAvatarPreview(null); }}
                >{label}</button>
              ))}
            </div>

            {/* Upload file */}
            {avatarTab === 'upload' && (
              <div className="usp-avatar-tab-content">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleFileSelect}
                />
                {avatarPreview ? (
                  <div className="usp-avatar-preview-wrap">
                    <img src={avatarPreview} alt="Preview" className="usp-avatar-preview-img" />
                    <p className="usp-avatar-preview-label">Looking good! Click Apply to save.</p>
                  </div>
                ) : (
                  <div className="usp-avatar-drop-zone" onClick={() => fileInputRef.current?.click()}>
                    <span style={{ fontSize: '2.5rem' }}>📸</span>
                    <p>Click to browse your device</p>
                    <span>Supports JPG, PNG, WEBP — max 5MB</span>
                  </div>
                )}
                <div className="usp-modal-actions">
                  <button type="button" className="usp-modal-cancel-btn" onClick={() => setAvatarModalOpen(false)} disabled={isUploadingAvatar}>Cancel</button>
                  <button
                    type="button"
                    className="usp-modal-submit-btn"
                    disabled={isUploadingAvatar}
                    onClick={avatarPreview ? applyAvatarPreview : () => fileInputRef.current?.click()}
                  >
                    {isUploadingAvatar ? 'Uploading to Cloudinary...' : (avatarPreview ? 'Upload to Cloudinary' : 'Browse File')}
                  </button>
                </div>
              </div>
            )}

            {/* URL input */}
            {avatarTab === 'url' && (
              <div className="usp-avatar-tab-content">
                <div className="usp-form-group">
                  <label>Image URL</label>
                  <input
                    type="url"
                    placeholder="https://example.com/photo.jpg"
                    value={avatarUrlInput}
                    onChange={e => setAvatarUrlInput(e.target.value)}
                  />
                </div>
                {avatarUrlInput && (
                  <div className="usp-avatar-preview-wrap">
                    <img src={avatarUrlInput} alt="URL preview" className="usp-avatar-preview-img"
                      onError={e => { e.target.style.display='none'; }}
                    />
                  </div>
                )}
                <div className="usp-modal-actions">
                  <button type="button" className="usp-modal-cancel-btn" onClick={() => setAvatarModalOpen(false)}>Cancel</button>
                  <button type="button" className="usp-modal-submit-btn" onClick={applyAvatarUrl} disabled={!avatarUrlInput.trim()}>Apply URL</button>
                </div>
              </div>
            )}

            {/* Preset picker */}
            {avatarTab === 'pick' && (
              <div className="usp-avatar-tab-content">
                <p style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '16px' }}>Pick a color avatar that matches your style.</p>
                <div className="usp-preset-avatar-grid">
                  {PRESET_AVATARS.map(({ bg, label }) => (
                    <button key={label} type="button" className="usp-preset-avatar-btn"
                      style={{ background: bg }}
                      onClick={() => applyPresetAvatar(bg)}
                    >
                      <span>{getInitials(profileData.fullName)}</span>
                      <span className="usp-preset-label">{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {modalAction && (
        <div className="usp-modal-overlay" onClick={() => setModalAction(null)}>
          <div className="usp-modal-box" onClick={e => e.stopPropagation()}>
            <div className="usp-modal-header">
              <h3 className="usp-modal-title">
                {modalAction === 'password' && 'Change Password'}
                {modalAction === 'email' && 'Update Email Address'}
                {modalAction === 'phone' && 'Update Phone Number'}
                {modalAction === 'address' && 'Manage Saved Addresses'}
                {modalAction === 'delete' && 'Delete Account'}
                {modalAction === 'details' && 'Identity Verification Details'}
              </h3>
              <button type="button" className="usp-modal-close" onClick={() => setModalAction(null)}>✕</button>
            </div>

            {modalAction === 'password' && (
              <form onSubmit={e => { e.preventDefault(); showToast('Password changed successfully.'); setModalAction(null); }} className="usp-ticket-form">
                <div className="usp-form-group">
                  <label>Current Password</label>
                  <input type="password" required placeholder="Enter current password" />
                </div>
                <div className="usp-form-group">
                  <label>New Password</label>
                  <input type="password" required placeholder="Enter at least 8 characters" />
                </div>
                <div className="usp-modal-actions">
                  <button type="button" className="usp-modal-cancel-btn" onClick={() => setModalAction(null)}>Cancel</button>
                  <button type="submit" className="usp-modal-submit-btn">Update Password</button>
                </div>
              </form>
            )}

            {modalAction === 'delete' && (
              <div>
                <p style={{ color: '#ef4444', fontSize: '0.92rem', lineHeight: 1.5 }}>
                  Warning: Deleting your account will remove your booking history, saved companies, and wallet credits permanently.
                </p>
                <div className="usp-modal-actions" style={{ marginTop: '20px' }}>
                  <button type="button" className="usp-modal-cancel-btn" onClick={() => setModalAction(null)}>Keep Account</button>
                  <button
                    type="button"
                    style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
                    onClick={() => { alert('Account deletion request initiated.'); setModalAction(null); }}
                  >
                    Confirm Deletion
                  </button>
                </div>
              </div>
            )}

            {modalAction === 'details' && (
              <div>
                <p style={{ fontSize: '0.9rem', color: '#475569', lineHeight: 1.6 }}>
                  Identity verified via Aadhaar OTP on 14 Jan 2024. Your account has complete access to booking certified pros and Karmika Escrow guarantee.
                </p>
                <div className="usp-modal-actions" style={{ marginTop: '16px' }}>
                  <button type="button" className="usp-modal-submit-btn" onClick={() => setModalAction(null)}>Close</button>
                </div>
              </div>
            )}

            {(modalAction === 'email' || modalAction === 'phone' || modalAction === 'address') && (
              <div>
                <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                  An OTP has been dispatched to verify your new contact details.
                </p>
                <div className="usp-modal-actions" style={{ marginTop: '16px' }}>
                  <button type="button" className="usp-modal-submit-btn" onClick={() => { showToast('Updated successfully'); setModalAction(null); }}>
                    Proceed
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Leaf decoration at bottom ── */}
      <img src={lowerLeafBg} alt="" className="usp-lower-leaf" aria-hidden="true" />
    </div>
  );
}
