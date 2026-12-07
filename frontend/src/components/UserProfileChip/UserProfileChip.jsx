import { useState, useRef, useEffect } from 'react';
import { useDashboard } from '../../context/DashboardContext';
import './UserProfileChip.css';

function getInitials(name) {
  if (!name || typeof name !== 'string') return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  return parts.map((w) => w[0]).join('').toUpperCase().slice(0, 2);
}

/**
 * UserProfileChip
 * ─────────────────────────────────────────────────────────
 * Reusable profile chip shown in the top-right of every user
 * dashboard page. Shows avatar (image or initials), user name,
 * and a chevron that opens a dropdown with navigation options.
 *
 * Props:
 *  - id (string): unique id for the button element (for a11y / testing)
 */
export default function UserProfileChip({ id = 'udh-profile-chip' }) {
  const { user, setActivePage, logout } = useDashboard();
  const [open, setOpen] = useState(false);
  const chipRef = useRef(null);

  const firstName = user?.name?.split(' ')[0] ?? 'User';

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (chipRef.current && !chipRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  function navigate(page) {
    setOpen(false);
    setActivePage(page);
  }

  return (
    <div className="upc-wrapper" ref={chipRef}>
      <button
        id={id}
        className={`udh-profile-chip ${open ? 'is-open' : ''}`}
        title="Profile menu"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <div className="udh-chip-avatar">
          {(user?.avatarUrl || user?.profilePictureUrl) ? (
            <img src={user.avatarUrl || user.profilePictureUrl} alt={user?.name ?? 'User'} />
          ) : (
            <span>{getInitials(user?.name)}</span>
          )}
        </div>
        <span className="udh-chip-name">{firstName}</span>
        <svg
          className={`udh-chip-chevron ${open ? 'rotated' : ''}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className="upc-dropdown" role="menu">
          {/* User info header */}
          <div className="upc-dropdown-header">
            <div className="upc-dropdown-avatar">
              {(user?.avatarUrl || user?.profilePictureUrl) ? (
                <img src={user.avatarUrl || user.profilePictureUrl} alt={user?.name ?? 'User'} />
              ) : (
                <span>{getInitials(user?.name)}</span>
              )}
            </div>
            <div className="upc-dropdown-userinfo">
              <span className="upc-dropdown-name">{user?.name ?? 'User'}</span>
              <span className="upc-dropdown-email">{user?.email ?? ''}</span>
            </div>
          </div>

          <div className="upc-dropdown-divider" />

          {/* Navigation items */}
          <button
            className="upc-dropdown-item"
            role="menuitem"
            onClick={() => navigate('profile')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            View Profile
          </button>

          <button
            className="upc-dropdown-item"
            role="menuitem"
            onClick={() => navigate('settings')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            Settings
          </button>

          <button
            className="upc-dropdown-item"
            role="menuitem"
            onClick={() => navigate('bookings')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            My Bookings
          </button>

          <div className="upc-dropdown-divider" />

          <button
            className="upc-dropdown-item upc-dropdown-item--logout"
            role="menuitem"
            onClick={() => { setOpen(false); logout(); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Log Out
          </button>
        </div>
      )}
    </div>
  );
}
