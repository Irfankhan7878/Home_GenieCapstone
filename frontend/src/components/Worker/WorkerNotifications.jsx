import React, { useState, useEffect } from 'react';
import './WorkerNotifications.css';
import { workerService } from '../../services/workerService';

/* ─────────────────────────────────
   Notification type icon helper
───────────────────────────────── */
function NotifIcon({ type }) {
  const icons = {
    job: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      </svg>
    ),
    payment: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
    verification: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <polyline points="9 12 11 14 15 10" />
      </svg>
    ),
    review: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    ),
    system: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
    ),
    schedule: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  };
  return icons[type] || icons.system;
}

const INITIAL_NOTIFICATIONS = [];

const FILTER_TABS = ['All', 'Jobs', 'Payments', 'Reviews', 'Account', 'System'];

const TYPE_COLOR_MAP = {
  job: 'green',
  payment: 'purple',
  verification: 'blue',
  review: 'amber',
  system: 'slate',
  schedule: 'teal',
};

/* ─────────────────────────────────
   Main Component
───────────────────────────────── */
export default function WorkerNotifications({ onNavigate, currentUser }) {
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [activeFilter, setActiveFilter] = useState('All');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [toast, setToast] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const mapCategory = (type = '') => {
    const t = type.toLowerCase();
    if (t === 'job' || t === 'booking' || t === 'worker_assigned' || t === 'worker_hired' || t === 'schedule' || t === 'auto_dispatched') {
      return 'Jobs';
    }
    if (t === 'verification' || t === 'police_verification' || t === 'document' || t === 'account') {
      return 'Account';
    }
    if (t === 'payment' || t === 'payout' || t === 'withdrawal') {
      return 'Payments';
    }
    if (t === 'review' || t === 'rating') {
      return 'Reviews';
    }
    return 'System';
  };

  const mapIconType = (type = '') => {
    const t = type.toLowerCase();
    if (t === 'job' || t === 'booking' || t === 'worker_assigned' || t === 'worker_hired') return 'job';
    if (t === 'verification' || t === 'police_verification') return 'verification';
    if (t === 'payment' || t === 'payout' || t === 'withdrawal') return 'payment';
    if (t === 'review' || t === 'rating') return 'review';
    if (t === 'schedule') return 'schedule';
    return 'system';
  };

  const getRelativeDateLabel = (dateStr) => {
    if (!dateStr) return 'Today';
    try {
      const d = new Date(dateStr);
      const now = new Date();
      const diffMs = now - d;
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays <= 0) return 'Today';
      if (diffDays === 1) return 'Yesterday';
      return 'Earlier';
    } catch {
      return 'Today';
    }
  };

  useEffect(() => {
    let isMounted = true;
    const fetchNotifications = async () => {
      try {
        const data = await workerService.getNotifications();
        if (isMounted && Array.isArray(data)) {
          const mapped = data.map((n) => {
            const category = mapCategory(n.type);
            const iconType = mapIconType(n.type);
            const dateLabel = getRelativeDateLabel(n.createdAt);
            
            let action = null;
            if (category === 'Jobs') {
              action = { label: 'View in My Jobs', path: '/worker/my-jobs' };
            } else if (category === 'Account') {
              action = { label: 'View Verification Status', path: '/worker/verification' };
            } else if (category === 'Payments') {
              action = { label: 'View Earnings & Payouts', path: '/worker/earnings' };
            }

            return {
              id: n.id,
              type: iconType,
              category,
              title: n.title,
              message: n.message,
              time: n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
              date: dateLabel,
              isRead: !!n.isRead,
              isNew: !n.isRead,
              action,
              priority: n.type === 'verification' || n.type === 'booking' ? 'high' : 'normal',
            };
          });
          setNotifications(mapped);
        }
      } catch (err) {
        console.warn('Notifications fetch note:', err.message);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [currentUser]);

  /* ── Computed values ── */
  const unreadCount = notifications.filter(n => !n.isRead).length;

  const filtered = notifications.filter(n => {
    const matchesTab = activeFilter === 'All' || n.category === activeFilter;
    const matchesUnread = !showUnreadOnly || !n.isRead;
    return matchesTab && matchesUnread;
  });

  /* Group by date */
  const grouped = filtered.reduce((acc, notif) => {
    const key = notif.date;
    if (!acc[key]) acc[key] = [];
    acc[key].push(notif);
    return acc;
  }, {});

  const groupOrder = ['Today', 'Yesterday', 'Earlier'];

  /* ── Actions ── */
  const markAsRead = async (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    if (workerService.getToken()) {
      try {
        await workerService.markNotificationRead(id);
      } catch (err) {
        console.warn('Mark read note:', err.message);
      }
    }
  };

  const markAllRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    showToast('All notifications marked as read.');
    if (workerService.getToken()) {
      try {
        await workerService.markAllNotificationsRead();
      } catch (err) {
        console.warn('Mark all read note:', err.message);
      }
    }
  };

  const deleteNotif = (id) => {
    setDeletingId(id);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
      setDeletingId(null);
      showToast('Notification removed.');
    }, 280);
  };

  const clearAll = () => {
    setNotifications([]);
    showToast('All notifications cleared.');
  };

  const handleNotifClick = (notif) => {
    markAsRead(notif.id);
    if (notif.action && onNavigate) {
      onNavigate(notif.action.path);
    }
  };

  const tabCounts = FILTER_TABS.reduce((acc, tab) => {
    acc[tab] = tab === 'All'
      ? notifications.filter(n => !n.isRead).length
      : notifications.filter(n => n.category === tab && !n.isRead).length;
    return acc;
  }, {});

  return (
    <div className="notif-page-wrap">

      {/* ── TOAST ── */}
      {toast && (
        <div className={`notif-toast ${toast.type}`}>
          <span className="notif-toast-icon">✓</span>
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ══════════════════════════════
          HEADER BANNER
      ══════════════════════════════ */}
      <div className="notif-banner-card">
        <div className="notif-banner-left">
          <div className="notif-banner-icon">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {unreadCount > 0 && (
              <span className="notif-banner-badge">{unreadCount}</span>
            )}
          </div>
          <div>
            <h1 className="notif-banner-title">Notifications</h1>
            <p className="notif-banner-sub">
              {unreadCount > 0
                ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
                : 'You are all caught up! No new notifications.'}
            </p>
          </div>
        </div>

        <div className="notif-banner-actions">
          {unreadCount > 0 && (
            <button type="button" className="notif-mark-all-btn" onClick={markAllRead}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Mark all as read
            </button>
          )}
          {notifications.length > 0 && (
            <button type="button" className="notif-clear-btn" onClick={clearAll}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14H6L5 6" />
                <path d="M10 11v6M14 11v6" />
                <path d="M9 6V4h6v2" />
              </svg>
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* ══════════════════════════════
          TWO-COLUMN LAYOUT
      ══════════════════════════════ */}
      <div className="notif-main-grid">

        {/* ── LEFT: FILTER + LIST ── */}
        <div className="notif-left-col">

          {/* Filter Tabs */}
          <div className="notif-filter-bar">
            <div className="notif-tabs-row">
              {FILTER_TABS.map(tab => (
                <button
                  key={tab}
                  type="button"
                  className={`notif-tab-btn ${activeFilter === tab ? 'active' : ''}`}
                  onClick={() => setActiveFilter(tab)}
                >
                  {tab}
                  {tabCounts[tab] > 0 && (
                    <span className="notif-tab-badge">{tabCounts[tab]}</span>
                  )}
                </button>
              ))}
            </div>

            <label className="notif-unread-toggle">
              <span className="unread-toggle-label">Unread only</span>
              <div
                className={`toggle-pill ${showUnreadOnly ? 'on' : 'off'}`}
                onClick={() => setShowUnreadOnly(!showUnreadOnly)}
                role="checkbox"
                aria-checked={showUnreadOnly}
                tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && setShowUnreadOnly(!showUnreadOnly)}
              >
                <div className="toggle-pill-thumb"></div>
              </div>
            </label>
          </div>

          {/* Notification Groups */}
          {filtered.length === 0 ? (
            <div className="notif-empty-state">
              <div className="notif-empty-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </div>
              <h3 className="notif-empty-title">No notifications</h3>
              <p className="notif-empty-sub">
                {showUnreadOnly
                  ? 'No unread notifications in this category.'
                  : 'You\'re all caught up! Check back later.'}
              </p>
              {showUnreadOnly && (
                <button
                  type="button"
                  className="notif-show-all-btn"
                  onClick={() => setShowUnreadOnly(false)}
                >
                  Show all notifications
                </button>
              )}
            </div>
          ) : (
            <div className="notif-groups-wrap">
              {groupOrder.map(groupKey => {
                const items = grouped[groupKey];
                if (!items || items.length === 0) return null;
                return (
                  <div key={groupKey} className="notif-group">
                    <div className="notif-group-label">
                      <span>{groupKey}</span>
                      <div className="notif-group-divider"></div>
                    </div>

                    <div className="notif-items-list">
                      {items.map(notif => (
                        <div
                          key={notif.id}
                          className={`notif-item-card
                            ${!notif.isRead ? 'unread' : ''}
                            ${notif.priority === 'high' ? 'priority-high' : ''}
                            ${deletingId === notif.id ? 'deleting' : ''}
                          `}
                        >
                          {/* Unread indicator dot */}
                          {!notif.isRead && <div className="notif-unread-dot"></div>}

                          {/* Icon */}
                          <div className={`notif-type-icon-box ${TYPE_COLOR_MAP[notif.type]}`}>
                            <NotifIcon type={notif.type} />
                          </div>

                          {/* Content */}
                          <div
                            className="notif-item-body"
                            onClick={() => handleNotifClick(notif)}
                            style={{ cursor: notif.action ? 'pointer' : 'default' }}
                          >
                            <div className="notif-item-header-row">
                              <h4 className="notif-item-title">{notif.title}</h4>
                              <div className="notif-item-meta-right">
                                {notif.priority === 'high' && (
                                  <span className="notif-priority-chip">Urgent</span>
                                )}
                                <span className="notif-item-time">{notif.time}</span>
                              </div>
                            </div>

                            <p className="notif-item-msg">{notif.message}</p>

                            {notif.action && (
                              <button
                                type="button"
                                className="notif-action-link"
                                onClick={(e) => { e.stopPropagation(); handleNotifClick(notif); }}
                              >
                                {notif.action.label}
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                  <path d="M5 12h14M12 5l7 7-7 7" />
                                </svg>
                              </button>
                            )}
                          </div>

                          {/* Item Actions */}
                          <div className="notif-item-actions">
                            {!notif.isRead && (
                              <button
                                type="button"
                                className="notif-dot-btn read-btn"
                                title="Mark as read"
                                onClick={() => markAsRead(notif.id)}
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              </button>
                            )}
                            <button
                              type="button"
                              className="notif-dot-btn delete-btn"
                              title="Remove notification"
                              onClick={() => deleteNotif(notif.id)}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── RIGHT: SIDEBAR WIDGETS ── */}
        <div className="notif-right-col">

          {/* Summary Card */}
          <div className="notif-widget-card">
            <h3 className="notif-widget-title">Summary</h3>
            <div className="notif-summary-grid">
              <div className="notif-summary-stat">
                <span className="summary-stat-val">{notifications.length}</span>
                <span className="summary-stat-lbl">Total</span>
              </div>
              <div className="notif-summary-stat unread">
                <span className="summary-stat-val">{unreadCount}</span>
                <span className="summary-stat-lbl">Unread</span>
              </div>
              <div className="notif-summary-stat read">
                <span className="summary-stat-val">{notifications.filter(n => n.isRead).length}</span>
                <span className="summary-stat-lbl">Read</span>
              </div>
              <div className="notif-summary-stat urgent">
                <span className="summary-stat-val">{notifications.filter(n => n.priority === 'high' && !n.isRead).length}</span>
                <span className="summary-stat-lbl">Urgent</span>
              </div>
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="notif-widget-card">
            <h3 className="notif-widget-title">By Category</h3>
            <div className="notif-category-list">
              {[
                { key: 'Jobs', color: 'green', icon: '💼' },
                { key: 'Payments', color: 'purple', icon: '💰' },
                { key: 'Reviews', color: 'amber', icon: '⭐' },
                { key: 'Account', color: 'blue', icon: '🛡️' },
                { key: 'System', color: 'slate', icon: 'ℹ️' },
              ].map(cat => {
                const total = notifications.filter(n => n.category === cat.key).length;
                const unread = notifications.filter(n => n.category === cat.key && !n.isRead).length;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    className={`notif-cat-item ${activeFilter === cat.key ? 'active' : ''}`}
                    onClick={() => setActiveFilter(cat.key)}
                  >
                    <span className="cat-item-emoji">{cat.icon}</span>
                    <span className="cat-item-label">{cat.key}</span>
                    <div className="cat-item-right">
                      {unread > 0 && <span className="cat-unread-badge">{unread}</span>}
                      <span className="cat-total-count">{total}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notification Settings */}
          <div className="notif-widget-card">
            <h3 className="notif-widget-title">Preferences</h3>
            <div className="notif-pref-list">
              {[
                { label: 'Job Assignments', sub: 'New job notifications', enabled: true },
                { label: 'Payment Alerts', sub: 'Credits & withdrawals', enabled: true },
                { label: 'Review Alerts', sub: 'New ratings received', enabled: true },
                { label: 'System Updates', sub: 'App & policy updates', enabled: false },
              ].map((pref, i) => (
                <div key={i} className="notif-pref-item">
                  <div className="pref-text">
                    <span className="pref-label">{pref.label}</span>
                    <span className="pref-sub">{pref.sub}</span>
                  </div>
                  <div className={`mini-toggle ${pref.enabled ? 'on' : 'off'}`}>
                    <div className="mini-toggle-thumb"></div>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="notif-settings-link-btn"
              onClick={() => onNavigate('/worker/settings')}
            >
              Manage all notification settings →
            </button>
          </div>

          {/* Quick Links */}
          <div className="notif-widget-card">
            <h3 className="notif-widget-title">Quick Links</h3>
            <div className="notif-quick-links">
              {[
                { label: 'View Available Jobs', path: '/worker/jobs', color: 'green' },
                { label: 'Check My Earnings', path: '/worker/earnings', color: 'purple' },
                { label: 'See My Reviews', path: '/worker/reviews', color: 'amber' },
              ].map((link, i) => (
                <button
                  key={i}
                  type="button"
                  className={`notif-quick-link-btn ${link.color}`}
                  onClick={() => onNavigate(link.path)}
                >
                  {link.label}
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
