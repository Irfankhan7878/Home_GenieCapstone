import { useState, useRef, useEffect } from 'react';
import { useDashboard } from '../../context/DashboardContext';
import './NotificationBell.css';

const MOCK_NOTIFICATIONS = [
  {
    id: 'n1',
    type: 'booking',
    icon: '📦',
    title: 'Booking Confirmed',
    message: 'Plumbing Service with Singh Labour Cooperative is scheduled for tomorrow at 10:00 AM.',
    time: '2m ago',
    unread: true,
    targetPage: 'bookings',
  },
  {
    id: 'n2',
    type: 'message',
    icon: '💬',
    title: 'New Message from Sandeep Singh',
    message: '"Sure, I can come tomorrow at 10 AM. Please confirm your address."',
    time: '15m ago',
    unread: true,
    targetPage: 'messages',
  },
  {
    id: 'n3',
    type: 'worker',
    icon: '⚡',
    title: 'Worker Allocated Fairly',
    message: 'Karmika Electricals Coop has allocated Rajesh Yadav for your electrical repair booking.',
    time: '2h ago',
    unread: true,
    targetPage: 'bookings',
  },
  {
    id: 'n4',
    type: 'promo',
    icon: '🎁',
    title: 'Community Discount',
    message: 'Flat ₹150 OFF on your next Home Cleaning service with code COOP150.',
    time: '1d ago',
    unread: false,
    targetPage: 'book-service',
  },
];

export default function NotificationBell({ id = 'notif-bell-btn' }) {
  const { setActivePage } = useDashboard();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);
  const bellRef = useRef(null);

  const unreadCount = notifications.filter(n => n.unread).length;

  useEffect(() => {
    function handleClickOutside(e) {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  function handleMarkAllAsRead(e) {
    e.stopPropagation();
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
  }

  function handleItemClick(notif) {
    setNotifications(prev =>
      prev.map(n => (n.id === notif.id ? { ...n, unread: false } : n))
    );
    setOpen(false);
    if (setActivePage && notif.targetPage) {
      setActivePage(notif.targetPage);
    }
  }

  return (
    <div className="notif-bell-wrap" ref={bellRef}>
      <button
        id={id}
        type="button"
        className={`udh-notif-btn ${open ? 'is-active' : ''}`}
        title="Notifications"
        onClick={() => setOpen(prev => !prev)}
        aria-label="Notifications"
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && <span className="udh-notif-badge" aria-label={`${unreadCount} unread`} />}
      </button>

      {open && (
        <div className="notif-dropdown-card">
          <div className="notif-header">
            <div className="notif-header-left">
              <h3 className="notif-title">Notifications</h3>
              {unreadCount > 0 ? (
                <span className="notif-unread-pill">{unreadCount} New</span>
              ) : (
                <span className="notif-read-pill">All caught up</span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notif-mark-read-btn"
                onClick={handleMarkAllAsRead}
              >
                Mark all as read
              </button>
            )}
          </div>

          <div className="notif-list">
            {notifications.map(n => (
              <div
                key={n.id}
                className={`notif-item ${n.unread ? 'is-unread' : ''}`}
                onClick={() => handleItemClick(n)}
              >
                <div className="notif-icon-circle">{n.icon}</div>
                <div className="notif-info">
                  <div className="notif-info-top">
                    <span className="notif-item-title">{n.title}</span>
                    <span className="notif-item-time">{n.time}</span>
                  </div>
                  <p className="notif-item-msg">{n.message}</p>
                </div>
                {n.unread && <span className="notif-unread-dot" />}
              </div>
            ))}
          </div>

          <div className="notif-footer">
            <button
              type="button"
              className="notif-view-all-btn"
              onClick={() => {
                setOpen(false);
                if (setActivePage) setActivePage('messages');
              }}
            >
              View All Messages →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
