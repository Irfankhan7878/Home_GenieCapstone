import React, { useState, useEffect } from 'react';
import './WorkerLayout.css';
import { workerService } from '../../services/workerService';

export default function WorkerLayout({ 
  currentPath = '/worker/dashboard', 
  onNavigate, 
  children,
  onLogout,
  workerData,
  currentUser
}) {
  const [isAvailable, setIsAvailable] = useState(true);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  // Dynamic worker profile details with fallback
  const [worker, setWorker] = useState(() => ({
    name: currentUser?.name || workerData?.name || "Worker",
    role: currentUser?.profession || workerData?.role || "Professional",
    location: workerData?.location || "Local Area",
    rating: workerData?.rating || 4.8,
    reviewCount: workerData?.reviewCount || 127,
    isVerified: currentUser?.isVerified ?? workerData?.isVerified ?? false,
    avatar: currentUser?.profilePictureUrl || currentUser?.avatarUrl || workerData?.avatar || null
  }));

  useEffect(() => {
    let isMounted = true;
    const loadWorkerData = async () => {
      const token = workerService.getToken();
      if (!token) return;

      try {
        const [profileRes, availRes, notifsRes] = await Promise.allSettled([
          workerService.getProfile(),
          workerService.getAvailability(),
          workerService.getNotifications()
        ]);

        if (isMounted && profileRes.status === 'fulfilled' && profileRes.value) {
          const p = profileRes.value;
          setWorker(prev => ({
            ...prev,
            name: p.user?.name || currentUser?.name || prev.name,
            role: p.profile?.profession || prev.role,
            location: p.address?.city ? `${p.address.city}, ${p.address.state || ''}` : prev.location,
            avatar: p.profile?.profilePictureUrl || prev.avatar,
            isVerified: p.verificationStatus === 'approved' || p.verification?.status === 'approved' || false,
            rating: p.profile?.rating || prev.rating
          }));
        }

        if (isMounted && availRes.status === 'fulfilled' && availRes.value) {
          setIsAvailable(availRes.value.isAvailableManual ?? true);
        }

        if (isMounted && notifsRes.status === 'fulfilled' && Array.isArray(notifsRes.value)) {
          const unread = notifsRes.value.filter(n => !n.isRead).length;
          setUnreadCount(unread);
        }
      } catch (err) {
        console.warn('WorkerLayout data sync note:', err.message);
      }
    };

    loadWorkerData();
    return () => { isMounted = false; };
  }, [currentUser]);

  const handleToggleAvailability = async (checked) => {
    setIsAvailable(checked);
    try {
      if (workerService.getToken()) {
        await workerService.updateAvailability({ isAvailableManual: checked });
      }
    } catch (err) {
      console.warn('Failed to update availability on server:', err.message);
    }
  };

  const navItemsMain = [
    {
      id: '/worker/dashboard',
      label: 'Dashboard',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <rect x="3" y="3" width="7" height="9" rx="1" />
          <rect x="14" y="3" width="7" height="5" rx="1" />
          <rect x="14" y="12" width="7" height="9" rx="1" />
          <rect x="3" y="16" width="7" height="5" rx="1" />
        </svg>
      )
    },
    {
      id: '/worker/profile',
      label: 'Profile',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      )
    },
    {
      id: '/worker/services',
      label: 'Services',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      )
    },
    {
      id: '/worker/jobs',
      label: 'Available Jobs',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      )
    },
    {
      id: '/worker/my-jobs',
      label: 'My Jobs',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      )
    },
    {
      id: '/worker/schedule',
      label: 'Schedule',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      )
    },
    {
      id: '/worker/earnings',
      label: 'Earnings',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <line x1="12" y1="1" x2="12" y2="23" />
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      )
    },
    {
      id: '/worker/messages',
      label: 'Messages',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      )
    },
    {
      id: '/worker/notifications',
      label: 'Notifications',
      badge: unreadCount > 0 ? unreadCount : null,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      )
    },
    {
      id: '/worker/reviews',
      label: 'Reviews',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      )
    },
    {
      id: '/worker/performance',
      label: 'Performance',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      )
    }
  ];

  const navItemsAccount = [
    {
      id: '/worker/verification',
      label: 'Verification',
      badge: worker.isVerified ? '✓ Verified' : null,
      badgeClass: 'badge-verified-green',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <polyline points="9 12 11 14 15 10" />
        </svg>
      )
    },
    {
      id: '/worker/documents',
      label: 'Documents',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      )
    },
    {
      id: '/worker/settings',
      label: 'Settings',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      )
    },
    {
      id: '/worker/help-support',
      label: 'Help & Support',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-item-icon">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      )
    }
  ];

  const handleNavClick = (path) => {
    if (onNavigate) {
      onNavigate(path);
    }
  };

  return (
    <div className="worker-app-shell">
      {/* Top Header Navbar */}
      <header className="worker-header">
        <div className="worker-header-left">
          <div className="worker-brand" onClick={() => handleNavClick('/worker/dashboard')}>
            <div className="worker-brand-logo-icon">
              {/* Karmika Diamond Logo */}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L4 7v10l8 5 8-5V7l-8-5zm0 2.8L18 8v8l-6 3.75L6 16V8l6-3.2s0 0 0 0z" />
                <path d="M12 6L7 9.5v5l5 3 5-3v-5L12 6z" opacity="0.8" />
              </svg>
            </div>
            <div className="worker-brand-text">
              <span className="worker-brand-title">Karmika</span>
              <span className="worker-brand-tagline">Skilled People. Stronger Communities.</span>
            </div>
          </div>

          {/* Search bar */}
          <div className="worker-header-search">
            <svg className="worker-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input 
              type="text" 
              className="worker-search-input" 
              placeholder="Search jobs, services, or anything..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Right header actions */}
        <div className="worker-header-right">
          {/* Notifications Button */}
          <button 
            type="button" 
            className="header-icon-btn" 
            title="Notifications"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {unreadCount > 0 && <span className="header-badge">{unreadCount}</span>}
          </button>

          {/* Messages Button */}
          <button 
            type="button" 
            className="header-icon-btn" 
            title="Messages"
            onClick={() => handleNavClick('/worker/messages')}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </button>

          {/* Worker Profile Pill */}
          <div 
            className="worker-profile-pill" 
            onClick={() => setShowProfileMenu(!showProfileMenu)}
          >
            {worker.avatar && !worker.avatar.includes('testimonial-user2') ? (
              <img 
                src={worker.avatar} 
                alt={worker.name} 
                className="worker-avatar-img"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            ) : (
              <div className="worker-avatar-initials">
                {(worker.name?.trim()?.[0] || 'W').toUpperCase()}
              </div>
            )}
            <div className="worker-profile-info">
              <span className="worker-name-text">{worker.name}</span>
              <span className="worker-role-subtitle">{worker.role}</span>
            </div>
            <svg className="worker-chevron-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="6 9 12 15 18 9" />
            </svg>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <div className="profile-dropdown-menu">
                <button type="button" className="dropdown-item" onClick={() => handleNavClick('/worker/profile')}>
                  👤 View Profile
                </button>
                <button type="button" className="dropdown-item" onClick={() => handleNavClick('/worker/profile/edit')}>
                  ✏️ Edit Profile
                </button>
                <button type="button" className="dropdown-item" onClick={() => handleNavClick('/worker/settings')}>
                  ⚙️ Settings
                </button>
                <div className="dropdown-divider" />
                <button type="button" className="dropdown-item" style={{ color: '#ef4444' }} onClick={onLogout}>
                  🚪 Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="worker-main-container">
        {/* Left Sidebar */}
        <aside className="worker-sidebar">
          <div className="sidebar-nav-scrollable">
            <nav className="sidebar-nav-group">
              {navItemsMain.map((item) => {
                const isActive = currentPath === item.id;
                return (
                  <a
                    key={item.id}
                    className={`sidebar-link-item ${isActive ? 'active' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(item.id);
                    }}
                    href={item.id}
                  >
                    <div className="sidebar-link-left">
                      {item.icon}
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="sidebar-badge-count">{item.badge}</span>
                    )}
                  </a>
                );
              })}
            </nav>

            <div className="sidebar-section-label">ACCOUNT</div>

            <nav className="sidebar-nav-group">
              {navItemsAccount.map((item) => {
                const isActive = currentPath === item.id;
                return (
                  <a
                    key={item.id}
                    className={`sidebar-link-item ${isActive ? 'active' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(item.id);
                    }}
                    href={item.id}
                  >
                    <div className="sidebar-link-left">
                      {item.icon}
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`sidebar-badge-count ${item.badgeClass || ''}`}>{item.badge}</span>
                    )}
                  </a>
                );
              })}
            </nav>
          </div>

          {/* Availability Toggle Switch Card */}
          <div className="sidebar-availability-card">
            <div className="availability-header">
              <div className="availability-label-row">
                <span className={isAvailable ? "availability-dot-green" : "availability-dot-gray"} />
                <span>Available for Work</span>
              </div>
              <label className="toggle-switch">
                <input 
                  type="checkbox" 
                  checked={isAvailable}
                  onChange={(e) => handleToggleAvailability(e.target.checked)}
                />
                <span className="toggle-slider" />
              </label>
            </div>
            <p className="availability-subtext">
              {isAvailable 
                ? "You are receiving job assignments" 
                : "You are offline. Toggle ON to receive new jobs."}
            </p>
          </div>
        </aside>

        {/* Viewport Content Area */}
        <main className={`worker-viewport ${currentPath === '/worker/messages' || currentPath.startsWith('/worker/messages') ? 'worker-viewport-fixed' : ''}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
