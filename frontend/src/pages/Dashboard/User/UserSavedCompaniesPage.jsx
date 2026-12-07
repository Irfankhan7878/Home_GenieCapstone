import { useState, useEffect } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import { userService } from '../../../services/userService';
import './UserDashboardHome.css';
import './UserSavedCompaniesPage.css';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning,';
  if (h < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

export default function UserSavedCompaniesPage() {
  const { user, setActivePage } = useDashboard();
  const [city, setCity] = useState('Chandigarh');
  const [searchQuery, setSearchQuery] = useState('');
  const [savedCompaniesData, setSavedCompaniesData] = useState([]);
  const [saved, setSaved] = useState([]);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);

  useEffect(() => {
    async function loadSavedCompanies() {
      // 1. Load from localStorage (companies saved from My Bookings or elsewhere)
      let localList = [];
      try {
        const str = localStorage.getItem('karmika_saved_companies');
        if (str) localList = JSON.parse(str);
      } catch (e) {}
      if (!Array.isArray(localList)) localList = [];

      // 2. Load genuine saved companies from API
      let apiCompanies = [];
      try {
        const compRes = await userService.getSavedCompanies();
        const compData = Array.isArray(compRes?.data) ? compRes.data : (Array.isArray(compRes) ? compRes : []);
        apiCompanies = compData.map(c => ({
          id: c.companyProfileId || c.savedId || c.id,
          savedId: c.savedId,
          companyProfileId: c.companyProfileId,
          name: c.name || 'Verified Cooperative Partner',
          category: c.category || 'Home Services',
          rating: 4.8,
          reviews: 28,
          location: (typeof c.location === 'object' ? [c.location?.city, c.location?.state].filter(Boolean).join(', ') : c.location) || 'Chandigarh',
          price: 350,
          avatarBg: 'linear-gradient(135deg, #1b6b3a, #43a047)'
        }));
      } catch (err) {
        console.warn('getSavedCompanies note:', err.message);
      }

      // 3. Load genuine saved workers from API
      let apiWorkers = [];
      try {
        const workerRes = await userService.getSavedWorkers();
        const workerData = Array.isArray(workerRes?.data) ? workerRes.data : (Array.isArray(workerRes) ? workerRes : []);
        apiWorkers = workerData.map(w => ({
          id: w.savedId || w.workerProfileId || w.id,
          savedId: w.savedId,
          name: w.name || 'Cooperative Specialist',
          category: w.profession || w.serviceTitle || 'Professional Services',
          rating: w.rating || 4.8,
          reviews: w.totalReviews || 24,
          location: (typeof w.city === 'object' ? w.city?.city : w.city) || 'Chandigarh',
          price: 350,
          avatarBg: 'linear-gradient(135deg, #0284c7, #38bdf8)'
        }));
      } catch (err) {
        console.warn('getSavedWorkers note:', err.message);
      }

      // Combine authentic records
      const combined = [...apiCompanies, ...apiWorkers, ...localList];
      const seen = new Set();
      const uniqueCombined = [];
      for (const item of combined) {
        if (!seen.has(item.id) && !seen.has(item.name)) {
          seen.add(item.id);
          seen.add(item.name);
          uniqueCombined.push(item);
        }
      }

      setSavedCompaniesData(uniqueCombined);
      setSaved(uniqueCombined.map(m => m.id));
    }

    loadSavedCompanies();

    // Listen for window focus to refresh saved companies if updated in bookings
    window.addEventListener('focus', loadSavedCompanies);
    return () => window.removeEventListener('focus', loadSavedCompanies);
  }, []);

  const openBookingModal = (company) => {
    setSelectedCompany(company);
    setBookingModalOpen(true);
  };

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  const displayedCompanies = savedCompaniesData.filter(company => saved.includes(company.id)).filter(company => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      company.name.toLowerCase().includes(q) ||
      company.category.toLowerCase().includes(q) ||
      company.location.toLowerCase().includes(q)
    );
  });

  const toggleSave = async (id) => {
    const isCurrentlySaved = saved.includes(id);
    const next = isCurrentlySaved ? saved.filter(x => x !== id) : [...saved, id];
    setSaved(next);

    // Update localStorage
    try {
      const str = localStorage.getItem('karmika_saved_companies');
      let list = str ? JSON.parse(str) : [];
      if (Array.isArray(list)) {
        if (isCurrentlySaved) {
          list = list.filter(c => c.id !== id);
        } else {
          const found = savedCompaniesData.find(c => c.id === id);
          if (found && !list.some(c => c.id === id)) list.unshift(found);
        }
        localStorage.setItem('karmika_saved_companies', JSON.stringify(list));
      }
    } catch (e) {}

    // Persist to backend database
    try {
      if (isCurrentlySaved) {
        await Promise.all([
          userService.removeSavedCompany(id).catch(() => {}),
          userService.removeSavedWorker(id).catch(() => {})
        ]);
      } else {
        await userService.saveCompany(id).catch(() => {});
      }
    } catch (err) {
      console.warn('toggleSave backend note:', err.message);
    }
  };

  return (
    <div className="udh-root usp-root">

      {/* HERO HEADER BANNER */}
      <section className="udh-hero" style={{ backgroundImage: `url(${heroBg})` }}>
        <div className="udh-hero-overlay" />

        <div className="udh-topbar-right">
          <NotificationBell id="usp-notif-btn" />
          <UserProfileChip id="usp-profile-chip" />
        </div>

        <div className="udh-hero-content">
          <div className="udh-hero-left">
            <p className="udh-greeting-label">{getGreeting()}</p>
            <h1 className="udh-greeting-name">{firstName} <span className="udh-wave">👋</span></h1>
            <p className="udh-greeting-sub">Your trusted Companies, saved and ready to book anytime.</p>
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
                id="usp-search-input"
                type="text"
                className="udh-search-input"
                placeholder="Search saved Companies..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                aria-label="Search saved Companies"
              />
            </div>
            <div className="udh-search-divider" />
            <div className="udh-city-select-wrap">
              <svg className="udh-pin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <select
                id="usp-city-select"
                className="udh-city-select"
                value={city}
                onChange={e => setCity(e.target.value)}
                aria-label="Select city"
              >
                {['Chandigarh','Delhi','Mumbai','Bangalore','Hyderabad','Chennai','Kolkata','Pune','Ahmedabad','Jaipur'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <svg className="udh-select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
            <button id="usp-search-btn" className="udh-search-btn">Search</button>
          </div>
        </div>
      </section>

      {/* BELOW HERO */}
      <div className="udh-below-hero usp-below-hero">

        {/* LEFT: Companies Grid */}
        <div className="udh-main-col">

          <div className="usp-section-header">
            <div className="usp-section-title-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18,flexShrink:0}}>
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
              <h2 className="usp-section-title">Saved Companies</h2>
              <span className="usp-count-badge">{saved.length}</span>
            </div>
            <button id="usp-manage-btn" className="usp-manage-btn">Manage List</button>
          </div>

          {displayedCompanies.length === 0 ? (
            <div className="usp-empty-state">
              <div className="usp-empty-icon">💼</div>
              <h3 className="usp-empty-title">No saved Companies yet</h3>
              <p className="usp-empty-sub">Browse Companies and tap the heart icon to save them here for quick access.</p>
            </div>
          ) : (
            <div className="usp-pros-grid">
              {displayedCompanies.map(company => (
                <div key={company.id} className="usp-pro-card" id={`usp-pro-${company.id}`}>

                  {/* Heart button */}
                  <button
                    id={`usp-heart-${company.id}`}
                    className={`usp-heart-btn ${saved.includes(company.id) ? 'usp-heart-btn--saved' : ''}`}
                    onClick={() => toggleSave(company.id)}
                    title="Toggle saved"
                    aria-label="Toggle save"
                  >
                    <svg viewBox="0 0 24 24" fill={saved.includes(company.id) ? '#e91e63' : 'none'} stroke={saved.includes(company.id) ? '#e91e63' : '#cbd5e1'} strokeWidth="2" style={{width:16,height:16}}>
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                    </svg>
                  </button>

                  {/* Photo area */}
                  <div className="usp-pro-photo-wrap">
                    <div className="usp-pro-photo" style={{ background: company.avatarBg }}>
                      <span className="usp-pro-initials">{getInitials(company.name)}</span>
                    </div>
                    <div className="usp-verified-badge">
                      <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{width:10,height:10}}>
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      <span>Verified</span>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="usp-pro-info">
                    <h3 className="usp-pro-name">{company.name}</h3>
                    <p className="usp-pro-profession">{company.category}</p>

                    <div className="usp-pro-rating">
                      <span className="usp-star">★</span>
                      <span className="usp-rating-val">{company.rating}</span>
                      <span className="usp-rating-count">({company.reviews} reviews)</span>
                    </div>

                    <div className="usp-pro-location">
                      <svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" style={{width:12,height:12}}>
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                      </svg>
                      <span>{company.location}</span>
                    </div>

                    <div className="usp-pro-price">₹{company.price} <span className="usp-per-hour">/ hour</span></div>
                  </div>

                  {/* Actions */}
                  <div className="usp-pro-actions">
                    <button className="usp-msg-btn" id={`usp-msg-${company.id}`}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:13,height:13}}>
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                      </svg>
                      Message
                    </button>
                    <button className="usp-book-btn" id={`usp-book-${company.id}`} onClick={() => openBookingModal(company)}>
                      Book Now
                    </button>
                  </div>

                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN */}
        <div className="usp-right-col">

          {/* 1. Your Saved List Card */}
          <div className="usp-saved-list-card" id="usp-saved-list-card">
            <div className="usp-saved-list-header">
              <div className="usp-saved-list-header-left">
                <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                  <path d="M5 3a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2H5z"/>
                </svg>
                <span className="usp-saved-list-title">Your Saved List</span>
              </div>
              <svg viewBox="0 0 24 24" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1.5" style={{width:32,height:32,opacity:0.6}}>
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </div>
            <div className="usp-saved-count-row">
              <span className="usp-saved-count">{saved.length}</span>
              <span className="usp-saved-label">Saved Companies</span>
            </div>
            <p className="usp-saved-desc">Keep your trusted Companies here for quick access anytime.</p>
          </div>

          {/* 2. Quick Actions Card */}
          <div className="usp-quick-actions-card" id="usp-quick-actions-card">
            <h3 className="usp-qa-title">Quick Actions</h3>
            <div className="usp-qa-list">

              <button className="usp-qa-row" id="usp-qa-book-service" onClick={() => setActivePage('book-service')}>
                <div className="usp-qa-icon" style={{background:'#e8f5e9'}}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:14,height:14}}>
                    <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                </div>
                <span className="usp-qa-label">Book a New Service</span>
              </button>

              <button className="usp-qa-row" id="usp-qa-compare">
                <div className="usp-qa-icon" style={{background:'#e8f5e9'}}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:14,height:14}}>
                    <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
                  </svg>
                </div>
                <span className="usp-qa-label">Compare Companies</span>
              </button>

              <button className="usp-qa-row" id="usp-qa-remove-all">
                <div className="usp-qa-icon" style={{background:'#fef2f2'}}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:14,height:14}}>
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
                  </svg>
                </div>
                <span className="usp-qa-label usp-qa-danger">Remove from Saved</span>
              </button>

            </div>
          </div>

          {/* 3. Safe Homes. Stronger Communities. */}
          <div className="udh-banner-card udh-safe-homes-banner" style={{ backgroundImage: `url(${lowerLeafBg})`, flexDirection: 'column', alignItems: 'flex-start', gap: 14 }}>
            <div className="udh-banner-content">
              <div className="udh-banner-icon">
                <svg viewBox="0 0 24 24" fill="none" style={{ width: 36, height: 36, flexShrink: 0 }}>
                  <path d="M12 22V10" stroke="#1b6b3a" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M12 14C8 10 3 11 3 16C3 20 8 20 12 16" fill="#22c55e" opacity="0.9" />
                  <path d="M12 11C16 7 21 8 21 13C21 17 16 17 12 13" fill="#1b6b3a" opacity="0.9" />
                </svg>
              </div>
              <div className="udh-banner-text">
                <h3 className="udh-banner-title">Safe Homes.<br />Stronger Communities.</h3>
                <p className="udh-banner-sub">By choosing cooperative workers, you support fair livelihoods and a brighter tomorrow.</p>
              </div>
            </div>
            <button className="udh-banner-btn" id="usp-safe-homes-learn-more">Learn More &rarr;</button>
          </div>

        </div>
      </div>

      {/* ═══ BOOKING MODAL ═══ */}
      {bookingModalOpen && selectedCompany && (
        <div className="urp-modal-overlay" onClick={() => setBookingModalOpen(false)}>
          <div className="urp-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Book Company">
            <div className="urp-modal-header">
              <h2 className="urp-modal-title">Book {selectedCompany.name}</h2>
              <button className="urp-modal-close" onClick={() => setBookingModalOpen(false)} aria-label="Close">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{width:18,height:18}}>
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            
            <div className="urp-modal-section">
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                <div className="usp-pro-photo" style={{ background: selectedCompany.avatarBg, width: 60, height: 60, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', fontSize: '20px' }}>
                  {getInitials(selectedCompany.name)}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', color: '#1e293b' }}>{selectedCompany.name}</h3>
                  <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '14px' }}>{selectedCompany.category}</p>
                  <p style={{ margin: '4px 0 0 0', color: '#1b6b3a', fontWeight: 'bold', fontSize: '15px' }}>₹{selectedCompany.price} / hour</p>
                </div>
              </div>
              
              <label className="urp-modal-label" style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#334155' }}>Select Date & Time *</label>
              <input type="datetime-local" className="udh-search-input" style={{ width: '100%', marginBottom: '16px', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }} />
              
              <label className="urp-modal-label" style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#334155' }}>Service Details *</label>
              <textarea
                className="urp-modal-textarea"
                rows={3}
                placeholder="Describe what you need help with..."
                style={{ width: '100%', marginBottom: '16px', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', resize: 'vertical' }}
              />
              
              <label className="urp-modal-label" style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#334155' }}>Address *</label>
              <input type="text" className="udh-search-input" style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }} defaultValue="Sector 22, Chandigarh" />
            </div>

            <div className="urp-modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
              <button className="urp-modal-cancel" onClick={() => setBookingModalOpen(false)} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', background: 'transparent', color: '#64748b', fontWeight: '500', cursor: 'pointer' }}>Cancel</button>
              <button className="urp-modal-submit" onClick={() => {
                alert(`Booking request sent to ${selectedCompany.name}!`);
                setBookingModalOpen(false);
              }} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: '#1b6b3a', color: 'white', fontWeight: '500', cursor: 'pointer' }}>
                Confirm Booking
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

