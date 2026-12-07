import React from 'react';
import './BlockedPage.css';

export default function BlockedPage({ user, onLogout }) {
  const isTemporary = Boolean(user?.blockedUntil);
  
  const formatDate = (dateStr) => {
    if (!dateStr) return 'Permanent';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="blocked-page-container">
      <div className="blocked-card-wrapper">
        <div className="blocked-icon-badge">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="36" height="36">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
        </div>

        <span className="blocked-status-pill">Account Suspended</span>

        <h1 className="blocked-heading">
          {isTemporary ? 'Your account is temporarily blocked.' : 'Your account is permanently blocked.'}
        </h1>

        <div className="blocked-details-box">
          <div className="blocked-detail-row">
            <span className="detail-label">User:</span>
            <span className="detail-value highlight">{user?.name || user?.email || 'Valued User'}</span>
          </div>

          <div className="blocked-detail-row">
            <span className="detail-label">Reason:</span>
            <span className="detail-value reason-text">
              {user?.blockReason || user?.reason || 'Violation of platform community guidelines.'}
            </span>
          </div>

          <div className="blocked-detail-row">
            <span className="detail-label">Blocked Until:</span>
            <span className="detail-value date-text">
              {isTemporary ? formatDate(user.blockedUntil) : 'Permanent Restriction'}
            </span>
          </div>
        </div>

        <p className="blocked-support-message">
          Please contact Karmika Support if you believe this action was taken incorrectly or if you require assistance.
        </p>

        <div className="blocked-actions-row">
          <button className="blocked-logout-btn" onClick={onLogout}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Logout
          </button>
          
          <a href="mailto:support@karmika.org" className="blocked-contact-btn">
            Contact Support
          </a>
        </div>
      </div>
    </div>
  );
}
