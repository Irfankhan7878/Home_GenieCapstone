import React, { useState, useEffect } from 'react';
import { onboardingService } from '../../services/onboardingService';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import './UserDashboard.css';

export default function UserDashboard({ currentUser, onLogout, onNavigateHome }) {
  const { t, i18n } = useTranslation();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await onboardingService.getProfile();
        setProfileData(data);
      } catch (err) {
        console.warn('Could not load detailed profile, using session info:', err.message);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  const user = profileData?.user || currentUser;
  const address = profileData?.profile?.address;

  const quickServices = [
    { title: 'Electrical Repair', icon: '⚡', category: 'Electrician', available: '14 verified near you' },
    { title: 'Plumbing & Pipe Fix', icon: '🔧', category: 'Plumber', available: '8 verified near you' },
    { title: 'Deep Home Cleaning', icon: '✨', category: 'Housekeeping', available: '19 verified near you' },
    { title: 'Carpentry & Furniture', icon: '🪚', category: 'Carpenter', available: '6 verified near you' },
  ];

  return (
    <div className="user-dashboard-root">
      {/* Dashboard Top Header */}
      <header className="dashboard-topbar">
        <div className="dashboard-topbar-left">
          <div className="dashboard-logo-wrap" onClick={onNavigateHome} style={{ cursor: 'pointer' }}>
            <svg viewBox="0 0 42 42" width="28" height="28" fill="none">
              <polygon points="21,3 27,13 21,19 15,13" fill="#00A86B" />
              <polygon points="6,15 16,15 13,25 3,21" fill="#14B8A6" />
              <polygon points="26,15 36,15 39,21 29,25" fill="#14B8A6" />
              <polygon points="21,17 27,24 21,31 15,24" fill="#0D9488" />
              <polygon points="12,24 18,31 13,38 7,29" fill="#047857" />
              <polygon points="30,24 35,29 29,38 24,31" fill="#047857" />
            </svg>
            <span className="dashboard-brand-name">{t('brandName')}</span>
          </div>
          <span className="dashboard-portal-tag">{t('userPortal')}</span>
        </div>

        <div className="dashboard-topbar-right">
          <button 
            type="button" 
            className="dashboard-home-nav-btn"
            onClick={onNavigateHome}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            <span>{t('backToPublic')}</span>
          </button>
          
          <div className="language-selector-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', marginRight: '16px' }}>
            <Globe size={18} />
            <select 
              value={i18n.language} 
              onChange={(e) => i18n.changeLanguage(e.target.value)}
              style={{ padding: '4px', borderRadius: '4px', border: '1px solid #e2e8f0', background: 'white', color: '#334155', fontSize: '13px' }}
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="bn">বাংলা</option>
              <option value="te">తెలుగు</option>
            </select>
          </div>

          <div className="dashboard-user-badge">
            <span className="dashboard-user-avatar">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </span>
            <span className="dashboard-user-name">{user?.name ? user.name.split(' ')[0] : 'Customer'}</span>
          </div>

          <button 
            type="button" 
            className="dashboard-logout-btn"
            onClick={onLogout}
            title={t('logout')}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>{t('logout')}</span>
          </button>
        </div>
      </header>

      {/* Main Dashboard Container */}
      <main className="dashboard-main-container">
        
        {/* Welcome Hero Banner */}
        <section className="dashboard-hero-card">
          <div className="hero-text-col">
            <div className="hero-role-pill">
              <span className="dot" />
              <span>Customer Account Active</span>
            </div>
            <h1 className="hero-greeting">
              Welcome, {user?.name || 'Customer'}!
            </h1>
            <p className="hero-desc">
              Your customer profile has been verified. You can now request vetted skilled professionals directly to your registered location.
            </p>
          </div>

          <div className="hero-address-summary-card">
            <div className="address-header-row">
              <span className="pin-icon">📍</span>
              <strong>Registered Address</strong>
            </div>
            {address ? (
              <p className="address-text">
                {address.line1}{address.line2 ? `, ${address.line2}` : ''}<br />
                {address.city}, {address.state} - {address.postalCode}<br />
                {address.country}
              </p>
            ) : (
              <p className="address-text muted">
                {loading ? 'Loading address...' : 'Default location linked to profile.'}
              </p>
            )}
          </div>
        </section>

        {/* Overview Stat Cards */}
        <section className="dashboard-stats-grid">
          <div className="stat-card">
            <div className="stat-icon-wrap emerald">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
            <div className="stat-data">
              <span className="stat-number">0</span>
              <span className="stat-label">Active Bookings</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrap blue">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div className="stat-data">
              <span className="stat-number">48</span>
              <span className="stat-label">Workers in Area</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrap amber">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </div>
            <div className="stat-data">
              <span className="stat-number">100</span>
              <span className="stat-label">Karma Points</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrap purple">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <div className="stat-data">
              <span className="stat-number">100%</span>
              <span className="stat-label">Fair Wage Guarantee</span>
            </div>
          </div>
        </section>

        {/* Quick Service Request Section */}
        <section className="dashboard-section-block">
          <div className="section-title-row">
            <div>
              <h2 className="section-heading">Quick Service Request</h2>
              <p className="section-sub">Hire trusted professionals in under 60 seconds.</p>
            </div>
            <button 
              type="button" 
              className="view-directory-btn"
              onClick={onNavigateHome}
            >
              Browse All Services →
            </button>
          </div>

          <div className="services-action-grid">
            {quickServices.map((service, index) => (
              <div key={index} className="service-action-card">
                <div className="service-icon-box">{service.icon}</div>
                <h3 className="service-title">{service.title}</h3>
                <span className="service-category">{service.category}</span>
                <span className="service-available">{service.available}</span>
                <button 
                  type="button" 
                  className="book-now-btn"
                  onClick={() => alert(`Booking for ${service.title} will open in the next milestone.`)}
                >
                  Book Service
                </button>
              </div>
            ))}
          </div>
        </section>

      </main>
    </div>
  );
}
