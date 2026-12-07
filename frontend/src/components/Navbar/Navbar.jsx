import React, { useState, useEffect, useRef } from 'react';
import './Navbar.css';

export default function Navbar({ 
  activePage = 'Home', 
  onNavigate, 
  onLoginClick,
  currentUser = null,
  onLogout,
  onDashboardClick
}) {
  const [currentActive, setCurrentActive] = useState(activePage);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState('English');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const navItems = [
    { name: 'Home', href: '#home' },
    { name: 'About', href: '#about' },
    { name: 'Services', href: '#services' },
    { name: 'For Workers', href: '#workers' },
    { name: 'For Organizations', href: '#organizations' },
    { name: 'Impact', href: '#impact' },
    { name: 'Contact', href: '#contact' },
  ];

  const languages = [
    { code: 'en', label: 'English', native: 'English' },
    { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
    { code: 'mr', label: 'Marathi', native: 'मराठी' },
    { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
    { code: 'te', label: 'Telugu', native: 'తెలుగు' },
    { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
    { code: 'bn', label: 'Bengali', native: 'বাংলা' },
  ];

  // Close language dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setLangDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavClick = (itemName, e) => {
    e.preventDefault();
    setCurrentActive(itemName);
    setMobileMenuOpen(false);
    if (onNavigate) {
      onNavigate(itemName);
    }
  };

  const handleLanguageSelect = (lang) => {
    setSelectedLang(lang.label);
    setLangDropdownOpen(false);
  };

  return (
    <header className="karmika-navbar-header">
      <nav className="karmika-navbar" aria-label="Main Navigation">
        {/* Brand Logo & Title */}
        <a 
          href="#home" 
          className="karmika-brand" 
          onClick={(e) => handleNavClick('Home', e)}
        >
          <div className="brand-logo-wrapper">
            {/* Exact Karmika Emblem: Stylized geometric diamond/people motif */}
            <svg 
              className="karmika-logo-icon" 
              viewBox="0 0 42 42" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Top diamond */}
              <polygon points="21,3 27,13 21,19 15,13" fill="#00A86B" />
              {/* Left diamond */}
              <polygon points="6,15 16,15 13,25 3,21" fill="#14B8A6" />
              {/* Right diamond */}
              <polygon points="26,15 36,15 39,21 29,25" fill="#14B8A6" />
              {/* Center connector diamond */}
              <polygon points="21,17 27,24 21,31 15,24" fill="#0D9488" />
              {/* Bottom left wing diamond */}
              <polygon points="12,24 18,31 13,38 7,29" fill="#047857" />
              {/* Bottom right wing diamond */}
              <polygon points="30,24 35,29 29,38 24,31" fill="#047857" />
            </svg>
          </div>
          <div className="brand-text-container">
            <span className="brand-name">Karmika</span>
            <span className="brand-tagline">Skilled People. Stronger Communities.</span>
          </div>
        </a>

        {/* Navigation Links (Desktop) */}
        <ul className="nav-links">
          {navItems.map((item) => {
            const isActive = currentActive === item.name;
            return (
              <li key={item.name} className="nav-item">
                <a
                  href={item.href}
                  className={`nav-link ${isActive ? 'active' : ''}`}
                  onClick={(e) => handleNavClick(item.name, e)}
                >
                  {item.name}
                  {isActive && <span className="active-indicator" />}
                </a>
              </li>
            );
          })}
        </ul>

        {/* Right Section: Language Selector & Login */}
        <div className="nav-right-actions">
          {/* Language Selector */}
          <div className="language-selector-wrapper" ref={dropdownRef}>
            <button
              type="button"
              className={`lang-btn ${langDropdownOpen ? 'open' : ''}`}
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              aria-expanded={langDropdownOpen}
              aria-label="Select Language"
            >
              {/* Globe Icon */}
              <svg 
                className="globe-icon" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="1.8" 
                strokeLinecap="round" 
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span className="lang-text">{selectedLang}</span>
              {/* Chevron Down */}
              <svg 
                className={`chevron-icon ${langDropdownOpen ? 'rotated' : ''}`} 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2.2" 
                strokeLinecap="round" 
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {/* Language Dropdown Menu */}
            {langDropdownOpen && (
              <div className="language-dropdown-menu" role="menu">
                {languages.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    className={`lang-option ${selectedLang === lang.label ? 'selected' : ''}`}
                    onClick={() => handleLanguageSelect(lang)}
                    role="menuitem"
                  >
                    <span className="lang-label">{lang.label}</span>
                    <span className="lang-native">{lang.native}</span>
                    {selectedLang === lang.label && (
                      <svg className="check-icon" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Authentication State: User Profile or Login Button */}
          {currentUser ? (
            <div className="nav-user-profile-menu">
              {onDashboardClick && (
                <button
                  type="button"
                  className="nav-dashboard-link-btn"
                  onClick={onDashboardClick}
                  title="Go to Dashboard"
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="7" height="7" />
                    <rect x="14" y="3" width="7" height="7" />
                    <rect x="14" y="14" width="7" height="7" />
                    <rect x="3" y="14" width="7" height="7" />
                  </svg>
                  <span>Dashboard</span>
                </button>
              )}
              <div className="nav-user-badge" title={currentUser.email || currentUser.name}>
                <span className="nav-user-avatar">
                  {(currentUser.avatarUrl || currentUser.profilePictureUrl) ? (
                    <img src={currentUser.avatarUrl || currentUser.profilePictureUrl} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'
                  )}
                </span>
                <span className="nav-user-name">
                  {currentUser.name ? currentUser.name.split(' ')[0] : 'User'}
                </span>
              </div>
              <button
                type="button"
                className="nav-logout-btn nav-logout-btn--circle"
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            </div>
          ) : (
            <button 
              type="button" 
              className="login-btn"
              onClick={onLoginClick || (() => alert('Login modal triggered'))}
            >
              {/* User Avatar Icon */}
              <svg 
                className="user-icon" 
                viewBox="0 0 24 24" 
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 12c2.67 0 8 1.34 8 4v2H4v-2c0-2.66 5.33-4 8-4zm0-2a4 4 0 100-8 4 4 0 000 8z" />
              </svg>
              <span>Login</span>
            </button>
          )}

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            className="mobile-hamburger-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            <span className={`hamburger-bar ${mobileMenuOpen ? 'bar-1-open' : ''}`} />
            <span className={`hamburger-bar ${mobileMenuOpen ? 'bar-2-open' : ''}`} />
            <span className={`hamburger-bar ${mobileMenuOpen ? 'bar-3-open' : ''}`} />
          </button>
        </div>
      </nav>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="mobile-menu-drawer">
          <ul className="mobile-nav-links">
            {navItems.map((item) => {
              const isActive = currentActive === item.name;
              return (
                <li key={item.name}>
                  <a
                    href={item.href}
                    className={`mobile-nav-link ${isActive ? 'active' : ''}`}
                    onClick={(e) => handleNavClick(item.name, e)}
                  >
                    {item.name}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="mobile-menu-actions">
            {currentUser ? (
              <div className="mobile-user-profile-box">
                <div className="nav-user-badge">
                  <span className="nav-user-avatar">
                    {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                  </span>
                  <div className="mobile-user-info-text">
                    <span className="nav-user-name">{currentUser.name}</span>
                    <span className="mobile-user-email">{currentUser.email}</span>
                  </div>
                </div>
                {onDashboardClick && (
                  <button
                    type="button"
                    className="nav-dashboard-link-btn mobile-dashboard-btn"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onDashboardClick();
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="7" height="7" />
                      <rect x="14" y="3" width="7" height="7" />
                      <rect x="14" y="14" width="7" height="7" />
                      <rect x="3" y="14" width="7" height="7" />
                    </svg>
                    <span>Go to Dashboard</span>
                  </button>
                )}
                <button 
                  type="button" 
                  className="nav-logout-btn mobile-logout-btn"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (onLogout) onLogout();
                  }}
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <button 
                type="button" 
                className="login-btn mobile-login-btn"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (onLoginClick) onLoginClick();
                }}
              >
                <svg className="user-icon" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 12c2.67 0 8 1.34 8 4v2H4v-2c0-2.66 5.33-4 8-4zm0-2a4 4 0 100-8 4 4 0 000 8z" />
                </svg>
                <span>Login</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
