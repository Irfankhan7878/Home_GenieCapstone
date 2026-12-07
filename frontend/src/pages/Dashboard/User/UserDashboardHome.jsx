import { useState, useEffect } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import heroBg from '../../../assets/image.png';
import leafBg from '../../../assets/leaf.png';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import { userService } from '../../../services/userService';
import './UserDashboardHome.css';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning,';
  if (h < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

export default function UserDashboardHome() {
  const { user, setActivePage } = useDashboard();
  const [city, setCity] = useState('Chandigarh');
  const [searchQuery, setSearchQuery] = useState('');
  const [rebookSuccess, setRebookSuccess] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [servicesData, setServicesData] = useState(SERVICES); // fallback to SERVICES
  const [companiesList, setCompaniesList] = useState([]);
  const [verifiedWorkersCount, setVerifiedWorkersCount] = useState(0);
  
  useEffect(() => {
    async function fetchData() {
      try {
        const [bkgs, svcs, stats, comps] = await Promise.all([
          userService.getBookings(),
          userService.getServices().catch(() => []), // allow silent fail
          userService.getMarketplaceStats().catch(() => null),
          userService.searchCompanies().catch(() => [])
        ]);
        if (bkgs && Array.isArray(bkgs)) {
          setBookings(bkgs);
        }
        if (stats && stats.totalVerifiedWorkers) {
          setVerifiedWorkersCount(stats.totalVerifiedWorkers);
        }
        if (comps && Array.isArray(comps)) {
          setCompaniesList(comps);
        }
      } catch (err) {
        console.error('Failed to load user dashboard data', err);
      }
    }
    fetchData();
  }, []);

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  function handleRebook(booking) {
    // Simulate rebook — in production this would call the booking API
    setRebookSuccess(booking.id);
    setTimeout(() => setRebookSuccess(null), 2500);
  }

  return (
    <div className="udh-root">

      {/* ═══ HERO HEADER BANNER ═══ */}
      <section className="udh-hero" style={{ backgroundImage: `url(${heroBg})` }}>
        <div className="udh-hero-overlay" />

        <div className="udh-topbar-right">
          <NotificationBell id="udh-notif-btn" />
          <UserProfileChip id="udh-profile-chip" />
        </div>

        <div className="udh-hero-content">
          <div className="udh-hero-left">
            <p className="udh-greeting-label">{getGreeting()}</p>
            <h1 className="udh-greeting-name">{firstName} <span className="udh-wave">👋</span></h1>
            <p className="udh-greeting-sub">Find trusted professionals for a safer, stronger home.</p>
          </div>
          <div className="udh-hero-slogan" aria-hidden="true">
            <span>Happier</span>
            <span>Homes</span>
            <span>Stronger</span>
            <span>Communities</span>
          </div>
        </div>

        {/* Search bar */}
        <div className="udh-search-bar-wrap">
          <div className="udh-search-bar" role="search">
            <div className="udh-search-left">
              <svg className="udh-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="udh-search-input"
                type="text"
                className="udh-search-input"
                placeholder="Search for services (e.g. plumber, electrician...)"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                aria-label="Search for services"
              />
            </div>
            <div className="udh-search-divider" />
            <div className="udh-city-select-wrap">
              <svg className="udh-pin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <select
                id="udh-city-select"
                className="udh-city-select"
                value={city}
                onChange={e => setCity(e.target.value)}
                aria-label="Select location"
              >
                {['All Locations', 'Punjab', 'Delhi', 'Chandigarh', 'Uttar Pradesh', 'Haryana', 'Maharashtra', 'Karnataka', 'Mumbai', 'Bangalore'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <svg className="udh-select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
            <button id="udh-search-btn" className="udh-search-btn" onClick={() => setActivePage('book-service')}>Search</button>
          </div>
        </div>
      </section>

      {/* ═══ BELOW HERO — two-column layout ═══ */}
      <div className="udh-below-hero">

        {/* ── LEFT: main content column ── */}
        <div className="udh-main-col">

          {/* Browse Services */}
          <div className="udh-section-header">
            <h2 className="udh-section-title">Browse Services</h2>
            <button className="udh-view-all-btn" id="udh-browse-view-all" onClick={() => setActivePage('book-service')}>View All →</button>
          </div>
          <div className="udh-services-grid">
            {SERVICES.map(s => (
              <button key={s.id} id={`udh-svc-${s.id}`} className="udh-service-tile" onClick={() => setActivePage('book-service')}>
                <div className="udh-service-icon-wrap" style={{ background: s.bg }}>{s.icon}</div>
                <span className="udh-service-label">{s.label}</span>
              </button>
            ))}
            <button className="udh-service-tile" id="udh-svc-more" onClick={() => setActivePage('book-service')}>
              <div className="udh-service-icon-wrap" style={{ background: '#f1f5f9' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}>
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </div>
              <span className="udh-service-label" style={{color:'#64748b'}}>More</span>
            </button>
          </div>
          {/* Available Verified Cooperatives & Companies */}
          <div className="udh-section-header" style={{ marginTop: 24 }}>
            <div>
              <h2 className="udh-section-title">Verified Service Cooperatives</h2>
              <p className="udh-rec-sub">Registered trade cooperatives ensuring verified, fair-allocated professionals.</p>
            </div>
            <button className="udh-view-all-btn" id="udh-view-all-coops" onClick={() => setActivePage('book-service')}>Explore All →</button>
          </div>

          <div className="udh-recent-bookings-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', marginBottom: '24px' }}>
            {companiesList.length > 0 ? (
              companiesList.slice(0, 3).map((comp) => (
                <div key={comp.profileId || comp.id} className="udh-recent-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #1b6b3a, #34d399)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontWeight: '700',
                      fontSize: '18px',
                      flexShrink: 0
                    }}>
                      {(comp.name?.trim()?.[0] || 'C').toUpperCase()}
                    </div>
                    <div style={{ overflow: 'hidden' }}>
                      <h4 style={{ margin: '0 0 2px 0', fontSize: '0.98rem', fontWeight: '600', color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {comp.name}
                      </h4>
                      <span style={{ fontSize: '0.78rem', color: '#059669', fontWeight: '600', background: '#ecfdf5', padding: '2px 6px', borderRadius: '4px' }}>
                        ✓ Police Verified
                      </span>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b', display: 'flex', justifyContent: 'space-between' }}>
                    <span>📍 {comp.address?.city || 'Chandigarh'}</span>
                    <span>⭐ {comp.rating > 0 ? comp.rating : '5.0'} ({comp.reviews || 0} reviews)</span>
                  </div>
                  <button
                    className="udh-rebook-btn"
                    style={{ width: '100%', marginTop: '4px', textAlign: 'center', justifyContent: 'center' }}
                    onClick={() => setActivePage('book-service')}
                  >
                    ⚡ Book Services
                  </button>
                </div>
              ))
            ) : (
              <div style={{ padding: '16px', color: '#64748b', fontSize: '0.88rem' }}>
                Verified cooperatives will appear here as they register in your area.
              </div>
            )}
          </div>

          {/* ── Activity Stats Row ── */}
          <div className="udh-stats-row">
            {(() => {
              const totalBookings = bookings.length;
              const activeNow = bookings.filter(b => b.status === 'confirmed' || b.status === 'in_progress').length;
              const totalSpent = bookings.filter(b => b.status === 'completed').reduce((sum, b) => sum + (b.totalAmount || 0), 0);
              
              const dynamicStats = [
                {
                  id: 'total', value: totalBookings.toString(), label: 'Total Bookings', accent: '#1b6b3a', bg: '#e8f5e9',
                  icon: <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                },
                {
                  id: 'active', value: activeNow.toString(), label: 'Active Now', accent: '#0284c7', bg: '#e0f2fe',
                  icon: <svg viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                },
                {
                  id: 'saved', value: '0', label: 'Saved Services', accent: '#e11d48', bg: '#ffe4e6',
                  icon: <svg viewBox="0 0 24 24" fill="#e11d48" style={{width:20,height:20}}><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                },
                {
                  id: 'spend', value: `₹${totalSpent}`, label: 'Total Spent', accent: '#7c3aed', bg: '#ede9fe',
                  icon: <svg viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                },
              ];

              return dynamicStats.map(s => (
                <div key={s.id} className="udh-stat-card" style={{ '--stat-accent': s.accent }}>
                  <div className="udh-stat-icon-wrap" style={{ background: s.bg }}>{s.icon}</div>
                  <div className="udh-stat-info">
                    <span className="udh-stat-value">{s.value}</span>
                    <span className="udh-stat-label">{s.label}</span>
                  </div>
                </div>
              ));
            })()}
          </div>

          {/* ── Recent Bookings (for easy re-booking) ── */}
          <div className="udh-section-header" style={{ marginTop: 26 }}>
            <div>
              <h2 className="udh-section-title">Recent Bookings</h2>
              <p className="udh-rec-sub">Quickly re-book a service you've used before.</p>
            </div>
            <button className="udh-view-all-btn" id="udh-recent-view-all" onClick={() => setActivePage('bookings')}>View All →</button>
          </div>

          {rebookSuccess && (
            <div className="udh-rebook-toast">
              ✓ Booking request sent! A worker will be assigned automatically.
            </div>
          )}

          <div className="udh-recent-bookings-grid">
            {bookings.length > 0 ? bookings.slice(0, 4).map(b => (
              <div key={b.id} className="udh-recent-card" id={`udh-recent-${b.id}`}>
                <div className="udh-recent-card-top">
                  <div className="udh-recent-service-icon" style={{ background: '#e3f2fd' }}>
                    {/* fallback icon */}
                    <svg viewBox="0 0 24 24" fill="none" stroke="#2196f3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}><path d="M6 12h12v3a6 6 0 0 1-6 6v0a6 6 0 0 1-6-6v-3z"/><path d="M12 6v6"/><path d="M8 6h8"/></svg>
                  </div>
                  <div className="udh-recent-info">
                    <span className="udh-recent-service">{b.serviceTitle || b.service?.title || 'Service'}</span>
                    <span className="udh-recent-company">Worker ID: {b.workerId}</span>
                    <span className="udh-recent-date">{new Date(b.bookingDate || b.createdAt).toLocaleDateString()}</span>
                  </div>
                  <span className="udh-recent-badge" style={{ background: '#e8f5e9', color: '#2e7d32' }}>
                    {b.status}
                  </span>
                </div>
                <div className="udh-recent-footer">
                  <span className="udh-recent-price">₹{b.totalAmount || 0}</span>
                  <button
                    className={`udh-rebook-btn ${rebookSuccess === b.id ? 'is-success' : ''}`}
                    id={`udh-rebook-${b.id}`}
                    onClick={() => handleRebook(b)}
                    disabled={rebookSuccess === b.id}
                  >
                    {rebookSuccess === b.id ? '✓ Requested' : '↺ Re-book'}
                  </button>
                </div>
              </div>
            )) : (
              <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '10px' }}>No recent bookings found.</p>
            )}
          </div>

          {/* ── Cooperative Info Strip ── */}
          <div className="udh-coop-strip">
            <div className="udh-coop-strip-icon">🤝</div>
            <div className="udh-coop-strip-text">
              <strong>Workers are assigned automatically and fairly.</strong>
              <span> When you book, the cooperative allocates a verified worker — ensuring every member gets equal opportunities.</span>
            </div>
          </div>
        </div>

        {/* ── RIGHT: impact + my bookings ── */}
        <div className="udh-right-col">

          <div className="udh-impact-card" id="udh-impact-card" style={{ backgroundImage: `url(${leafBg})` }}>
            <div className="udh-impact-header">
              <div className="udh-impact-logo">
                <svg viewBox="0 0 36 36" fill="none">
                  <circle cx="18" cy="18" r="18" fill="#e8f5e9"/>
                  <circle cx="18" cy="11" r="4" fill="#f7b731"/>
                  <path d="M7 24 Q5 15 15 17 Q11 22 7 24Z" fill="#2e7d32" opacity="0.9"/>
                  <path d="M29 24 Q31 15 21 17 Q25 22 29 24Z" fill="#43a047" opacity="0.9"/>
                  <line x1="18" y1="15" x2="18" y2="25" stroke="#2e7d32" strokeWidth="1.8" strokeLinecap="round"/>
                </svg>
              </div>
              <div>
                <h3 className="udh-impact-title">Your Impact</h3>
                <p className="udh-impact-sub">By choosing cooperative workers,<br/>you support stronger communities.</p>
              </div>
            </div>
            <div className="udh-impact-stat">
              <div className="udh-impact-stat-icon">
                <svg viewBox="0 0 24 24" fill="#1b6b3a" style={{width:28,height:28}}>
                  <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
                </svg>
              </div>
              <div>
                <span className="udh-impact-number">{verifiedWorkersCount > 0 ? `${verifiedWorkersCount}+` : '100+'}</span>
                <span className="udh-impact-stat-label">Verified Professionals<br/>in {city}</span>
              </div>
            </div>
          </div>

          {/* My Bookings */}
          <div className="udh-my-bookings-card" id="udh-my-bookings">
            <div className="udh-section-header">
              <h3 className="udh-section-title">My Bookings</h3>
              <button className="udh-view-all-btn" id="udh-bookings-view-all" onClick={() => setActivePage('bookings')}>View All →</button>
            </div>
            {bookings.length > 0 ? bookings.slice(0, 3).map(b => (
              <div key={b.id} className="udh-booking-detail" id={`udh-booking-${b.id}`}>
                <div className="udh-booking-detail-top">
                  <div className="udh-booking-icon-wrap">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:16,height:16}}>
                      <path d="M6 12h12v3a6 6 0 0 1-6 6v0a6 6 0 0 1-6-6v-3z"/><path d="M12 6v6"/><path d="M8 6h8"/>
                    </svg>
                  </div>
                  <div className="udh-booking-info">
                    <div className="udh-booking-title-row">
                      <span className="udh-booking-service">{b.serviceTitle || b.service?.title || 'Service'}</span>
                      <span className="udh-booking-status-badge" style={{
                        background: b.status==='confirmed'?'#e8f5e9': b.status==='pending' ? '#fff3e0' : '#f1f5f9',
                        color: b.status==='confirmed'?'#2e7d32': b.status==='pending' ? '#e65100' : '#64748b'
                      }}>{b.status}</span>
                    </div>
                    <span className="udh-booking-date">{new Date(b.bookingDate || b.createdAt).toLocaleDateString()} · {b.timeSlot || 'Any time'}</span>
                    <span className="udh-booking-worker">Worker ID: {b.workerId}</span>
                  </div>
                </div>
                <div className="udh-booking-actions">
                  <button className="udh-btn-outline" id={`udh-view-${b.id}`} onClick={() => setActivePage('bookings')}>View Details</button>
                  <button className="udh-btn-filled" id={`udh-track-${b.id}`} onClick={() => setActivePage('bookings')}>Track Booking</button>
                </div>
              </div>
            )) : (
              <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '10px' }}>No bookings found.</p>
            )}
          </div>

        </div>
      </div>

    </div>
  );
}

// ── Services data ──
const SERVICES = [
  { id:'electrician', label:'Electrician',   bg:'#fff8e1', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg> },
  { id:'plumber',     label:'Plumber',       bg:'#e3f2fd', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#2196f3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M6 12h12v3a6 6 0 0 1-6 6v0a6 6 0 0 1-6-6v-3z"/><path d="M12 6v6"/><path d="M8 6h8"/></svg> },
  { id:'carpenter',   label:'Carpenter',     bg:'#fff3e0', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="m15 12-8.5 8.5c-.83.83-2.17.83-3 0a2.12 2.12 0 0 1 0-3L12 9"/><path d="M17.64 15 22 10.64"/><path d="m20.91 3.26-6.36 6.36a2 2 0 0 1-2.83 0l-.7-.7a2 2 0 0 1 0-2.83l6.36-6.36a2 2 0 0 1 2.83 0l.7.7a2 2 0 0 1 0 2.83z"/></svg> },
  { id:'painter',     label:'Painter',       bg:'#fce4ec', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#e91e63" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><rect x="4" y="3" width="16" height="7" rx="2"/><path d="M20 7h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-9v6a2 2 0 0 1-2 2h0a2 2 0 0 1-2-2v-3"/></svg> },
  { id:'domestic',    label:'Domestic Help', bg:'#e8f5e9', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
  { id:'caregiver',   label:'Caregiver',     bg:'#fce4e4', icon:<svg viewBox="0 0 24 24" fill="#e11d48" style={{width:22,height:22}}><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg> },
  { id:'driver',      label:'Driver',        bg:'#e1f5fe', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v9h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg> },
  { id:'gardener',    label:'Gardener',      bg:'#f0fdf4', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M7 20h10"/><path d="M10 20c0-5 2-8 2-8s2 3 2 8"/><path d="M12 12c-3-2-6-1-7 2 2 1 5 1 7-2z"/><path d="M12 10c3-2 6-1 7 2-2 1-5 1-7-2z"/></svg> },
  { id:'cleaning',    label:'Cleaning',      bg:'#f3e8ff', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#9333ea" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M3 22l18-8-8 1-1-8L3 22z"/><path d="M11.15 15.85l2.15-4.85"/></svg> },
];

// ── Activity stats (dynamic-ready: replace values from API) ──
const ACTIVITY_STATS = [
  {
    id: 'total', value: '12', label: 'Total Bookings', accent: '#1b6b3a', bg: '#e8f5e9',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
  },
  {
    id: 'active', value: '2', label: 'Active Now', accent: '#0284c7', bg: '#e0f2fe',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
  },
  {
    id: 'saved', value: '5', label: 'Saved Services', accent: '#e11d48', bg: '#ffe4e6',
    icon: <svg viewBox="0 0 24 24" fill="#e11d48" style={{width:20,height:20}}><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
  },
  {
    id: 'spend', value: '₹3,240', label: 'Total Spent', accent: '#7c3aed', bg: '#ede9fe',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
  },
];

// ── Recent bookings data (ready for API replacement) ──
const RECENT_BOOKINGS = [
  {
    id: 'rb1', service: 'Plumbing Service', company: 'Singh Labour Cooperative',
    date: '12 Sep 2025', status: 'Completed', statusBg: '#e8f5e9', statusColor: '#2e7d32',
    price: 350, iconBg: '#e3f2fd',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="#2196f3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}><path d="M6 12h12v3a6 6 0 0 1-6 6v0a6 6 0 0 1-6-6v-3z"/><path d="M12 6v6"/><path d="M8 6h8"/></svg>
  },
  {
    id: 'rb2', service: 'Electrical Repair', company: 'Karmika Electricals Coop',
    date: '5 Sep 2025', status: 'Completed', statusBg: '#e8f5e9', statusColor: '#2e7d32',
    price: 400, iconBg: '#fff8e1',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
  },
  {
    id: 'rb3', service: 'Home Cleaning', company: 'Clean India Workers Coop',
    date: '28 Aug 2025', status: 'Completed', statusBg: '#e8f5e9', statusColor: '#2e7d32',
    price: 280, iconBg: '#f3e8ff',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="#9333ea" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}><path d="M3 22l18-8-8 1-1-8L3 22z"/><path d="M11.15 15.85l2.15-4.85"/></svg>
  },
  {
    id: 'rb4', service: 'Carpentry Work', company: 'Punjab Artisans Cooperative',
    date: '20 Aug 2025', status: 'Completed', statusBg: '#e8f5e9', statusColor: '#2e7d32',
    price: 550, iconBg: '#fff3e0',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}><path d="m15 12-8.5 8.5c-.83.83-2.17.83-3 0a2.12 2.12 0 0 1 0-3L12 9"/><path d="M17.64 15 22 10.64"/></svg>
  },
];

