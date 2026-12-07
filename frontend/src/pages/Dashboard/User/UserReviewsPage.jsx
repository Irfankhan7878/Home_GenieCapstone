import { useState, useEffect } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import { userService } from '../../../services/userService';
import './UserDashboardHome.css';
import './UserReviewsPage.css';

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
function StarRating({ value, onChange, size = 22 }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="urp-star-row" role="group" aria-label="Rating">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          className="urp-star-btn"
          style={{ fontSize: size }}
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(n)}
          aria-label={`Rate ${n} stars`}
        >
          <span style={{ color: n <= (hovered || value) ? '#f59e0b' : '#e2e8f0' }}>★</span>
        </button>
      ))}
    </div>
  );
}

/* ─── page tabs ───────────────────────────────────────── */
const TABS = [
  { id: 'write',    label: 'Write a Review' },
  { id: 'mine',     label: 'My Reviews (5)' },
  { id: 'received', label: 'Reviews Received (12)' },
];

/* ─── component ───────────────────────────────────────── */
export default function UserReviewsPage() {
  const { user } = useDashboard();
  const [city, setCity]           = useState('Chandigarh');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('write');

  /* Write-a-Review modal state */
  const [modalOpen, setModalOpen]     = useState(false);
  const [modalBooking, setModalBooking] = useState(null);
  const [rating, setRating]           = useState(0);
  const [reviewText, setReviewText]   = useState('');
  const [submitted, setSubmitted]     = useState({}); // bookingId → true

  const [completedBookings, setCompletedBookings] = useState([]);
  const [myReviews, setMyReviews] = useState([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [bookings, reviews] = await Promise.all([
          userService.getBookings(),
          userService.getUserReviews().catch(() => [])
        ]);

        if (bookings && Array.isArray(bookings)) {
          setCompletedBookings(bookings.filter(b => b.status === 'completed' || b.status === 'paid').map(b => {
            let locStr = 'Chandigarh';
            if (typeof b.address === 'string') {
              locStr = b.address;
            } else if (b.address && typeof b.address === 'object') {
              locStr = [b.address.line1, b.address.city, b.address.state].filter(Boolean).join(', ') || 'Chandigarh';
            }
            return {
              id: b.id,
              workerId: b.workerId,
              companyId: b.companyId,
              service: b.serviceTitle || b.service?.title || 'Service',
              company: b.companyName || b.assignedName || (b.workerId ? `Worker ID: ${b.workerId}` : 'Verified Cooperative Partner'),
              date: new Date(b.bookingDate || b.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
              location: locStr,
              thumbBg: 'linear-gradient(135deg, #0284c7, #38bdf8)',
              icon: <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:26,height:26}}><path d="M6 12h12v3a6 6 0 0 1-6 6v0a6 6 0 0 1-6-6v-3z"/><path d="M12 6v6"/><path d="M8 6h8"/></svg>
            };
          }));
        }

        if (reviews && Array.isArray(reviews)) {
          setMyReviews(reviews.map(r => ({
            id: r.id,
            service: r.serviceTitle || 'Service',
            company: r.workerName || (r.targetType === 'company' ? 'Service Cooperative' : (r.workerId ? `Worker ID: ${r.workerId}` : 'Specialist')),
            date: new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
            rating: r.rating || 5,
            text: r.comment || 'Good service.',
            thumbBg: 'linear-gradient(135deg, #0284c7, #38bdf8)',
            icon: <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:26,height:26}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
            companyInitial: (r.workerName || 'WK').substring(0, 2).toUpperCase(),
            avatarBg: '#43a047'
          })));
        }
      } catch (err) {
        console.error('Failed to load reviews data', err);
      }
    }
    loadData();
  }, []);

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  function openModal(booking) {
    setModalBooking(booking);
    setRating(0);
    setReviewText('');
    setModalOpen(true);
  }
  async function submitReview() {
    if (!rating || !reviewText.trim() || !modalBooking) return;
    try {
      await userService.submitReview({
        bookingId: modalBooking.id,
        targetType: modalBooking.companyId ? 'company' : 'worker',
        rating: Number(rating),
        comment: reviewText.trim()
      });
      setSubmitted(prev => ({ ...prev, [modalBooking.id]: true }));
      setModalOpen(false);
      // Reload reviews
      const reviews = await userService.getUserReviews().catch(() => []);
      if (reviews && Array.isArray(reviews)) {
        setMyReviews(reviews.map(r => ({
          id: r.id,
          service: r.serviceTitle || 'Service',
          company: r.workerName || (r.targetType === 'company' ? 'Service Cooperative' : (r.workerId ? `Worker ID: ${r.workerId}` : 'Specialist')),
          date: new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
          rating: r.rating || 5,
          text: r.comment || 'Good service.',
          thumbBg: 'linear-gradient(135deg, #0284c7, #38bdf8)',
          icon: <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:26,height:26}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
          companyInitial: (r.workerName || 'WK').substring(0, 2).toUpperCase(),
          avatarBg: '#43a047'
        })));
      }
    } catch (err) {
      alert(`Failed to submit review: ${err.message}`);
    }
  }

  return (
    <div className="udh-root urp-root">

      {/* ═══ HERO — identical template ═══ */}
      <section className="udh-hero" style={{ backgroundImage: `url(${heroBg})` }}>
        <div className="udh-hero-overlay" />

        <div className="udh-topbar-right">
          <NotificationBell id="urp-notif-btn" />
          <UserProfileChip id="urp-profile-chip" />
        </div>

        <div className="udh-hero-content">
          <div className="udh-hero-left">
            <p className="udh-greeting-label">{getGreeting()}</p>
            <h1 className="udh-greeting-name">{firstName} <span className="udh-wave">👋</span></h1>
            <p className="udh-greeting-sub">Share your experience and help others find the best Companies.</p>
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
                id="urp-search-input" type="text" className="udh-search-input"
                placeholder="Search reviews..." value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)} aria-label="Search reviews"
              />
            </div>
            <div className="udh-search-divider" />
            <div className="udh-city-select-wrap">
              <svg className="udh-pin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
              </svg>
              <select id="urp-city-select" className="udh-city-select" value={city} onChange={e => setCity(e.target.value)}>
                {['Chandigarh','Delhi','Mumbai','Bangalore','Hyderabad','Chennai','Kolkata','Pune','Ahmedabad','Jaipur'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <svg className="udh-select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
            <button id="urp-search-btn" className="udh-search-btn">Search</button>
          </div>
        </div>
      </section>

      {/* ═══ BELOW HERO ═══ */}
      <div className="udh-below-hero urp-below-hero">

        {/* ── LEFT: Tabs + Content ── */}
        <div className="udh-main-col">

          {/* Tab bar */}
          <div className="urp-tab-bar">
            {TABS.map(tab => (
              <button
                key={tab.id}
                id={`urp-tab-${tab.id}`}
                className={`urp-tab-btn ${activeTab === tab.id ? 'urp-tab-btn--active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* ══ WRITE A REVIEW TAB ══ */}
          {activeTab === 'write' && (
            <div className="urp-write-section">

              {/* Share Your Experience banner */}
              <div className="urp-share-banner">
                <div className="urp-share-banner-left">
                  <div className="urp-share-icon-wrap">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:32,height:32}}>
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className="urp-share-title">Share Your Experience</h3>
                    <p className="urp-share-sub">Help others by reviewing the Companies you've worked with.</p>
                  </div>
                </div>
                <button id="urp-rate-pro-btn" className="urp-rate-btn">
                  <svg viewBox="0 0 24 24" fill="#fff" stroke="none" style={{width:14,height:14}}>
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                  </svg>
                  Rate a Company
                </button>
              </div>

              {/* Completed Bookings header */}
              <div className="urp-bookings-header">
                <h2 className="urp-bookings-title">Completed Bookings</h2>
                <p className="urp-bookings-sub">Leave a review for your completed services.</p>
              </div>

              {/* Booking rows */}
              <div className="urp-booking-list">
                {completedBookings.length === 0 ? <p style={{ color: '#64748b' }}>No completed bookings available to review.</p> : completedBookings.map(b => (
                  <div key={b.id} className="urp-booking-row" id={`urp-booking-${b.id}`}>

                    {/* Thumbnail */}
                    <div className="urp-booking-thumb" style={{ background: b.thumbBg }}>
                      <div className="urp-booking-thumb-overlay" />
                      <div className="urp-booking-thumb-icon">{b.icon}</div>
                    </div>

                    {/* Info */}
                    <div className="urp-booking-info">
                      <h3 className="urp-booking-service">{b.service}</h3>
                      <p className="urp-booking-company">{b.company}</p>
                      <p className="urp-booking-company urp-booking-company2">{b.company}</p>
                    </div>

                    {/* Date + Location */}
                    <div className="urp-booking-meta">
                      <div className="urp-meta-row">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:13,height:13,flexShrink:0}}>
                          <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                        </svg>
                        <span>{b.date}</span>
                      </div>
                      <div className="urp-meta-row">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:13,height:13,flexShrink:0}}>
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                        </svg>
                        <span>{typeof b.location === 'object' ? ([b.location?.line1, b.location?.city].filter(Boolean).join(', ') || 'Chandigarh') : (b.location || 'Chandigarh')}</span>
                      </div>
                    </div>

                    {/* Write a Review button */}
                    {submitted[b.id] ? (
                      <div className="urp-reviewed-badge">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:13,height:13}}>
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                        Reviewed
                      </div>
                    ) : (
                      <button
                        id={`urp-write-btn-${b.id}`}
                        className="urp-write-btn"
                        onClick={() => openModal(b)}
                      >
                        <svg viewBox="0 0 24 24" fill="#1b6b3a" stroke="none" style={{width:13,height:13,flexShrink:0}}>
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                        </svg>
                        Write a Review
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══ MY REVIEWS TAB ══ */}
          {activeTab === 'mine' && (
            <div className="urp-reviews-list">
              {myReviews.length === 0 ? <p style={{ color: '#64748b' }}>You haven't written any reviews yet.</p> : myReviews.map(r => (
                <div key={r.id} className="urp-review-card" id={`urp-my-review-${r.id}`}>
                  <div className="urp-review-card-header">
                    <div className="urp-review-thumb" style={{ background: r.thumbBg }}>
                      <div className="urp-review-thumb-overlay" />
                      <div className="urp-review-thumb-icon">{r.icon}</div>
                    </div>
                    <div className="urp-review-card-info">
                      <h3 className="urp-review-service">{r.service}</h3>
                      <p className="urp-review-company">{r.company}</p>
                      <div className="urp-review-stars">
                        {[1,2,3,4,5].map(n => (
                          <span key={n} style={{ color: n <= r.rating ? '#f59e0b' : '#e2e8f0', fontSize: '1rem' }}>★</span>
                        ))}
                        <span className="urp-review-date-label">{r.date}</span>
                      </div>
                    </div>
                    <div className="urp-review-badge-col">
                      <div className="urp-status-badge urp-status-published">Published</div>
                    </div>
                  </div>
                  <p className="urp-review-text">"{r.text}"</p>
                </div>
              ))}
            </div>
          )}

          {/* ══ REVIEWS RECEIVED TAB ══ */}
          {activeTab === 'received' && (
            <div className="urp-placeholder">
              <div className="urp-placeholder-icon">⭐</div>
              <h3 className="urp-placeholder-title">Reviews Received</h3>
              <p className="urp-placeholder-sub">Reviews from Companies and clients about your service experience will appear here.</p>
            </div>
          )}

        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="urp-right-col">

          {/* 1. Your Reviews Impact */}
          <div className="urp-impact-card" id="urp-impact-card">
            <div className="urp-impact-header">
              <div className="urp-impact-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" style={{width:28,height:28}}>
                  <path d="M12 22V10" stroke="#1b6b3a" strokeWidth="2.5" strokeLinecap="round"/>
                  <path d="M12 14C8 10 3 11 3 16C3 20 8 20 12 16" fill="#22c55e" opacity="0.9"/>
                  <path d="M12 11C16 7 21 8 21 13C21 17 16 17 12 13" fill="#1b6b3a" opacity="0.9"/>
                </svg>
              </div>
              <div>
                <h3 className="urp-impact-title">Your Reviews Impact</h3>
                <p className="urp-impact-sub">Your honest feedback helps maintain quality and trust in the community.</p>
              </div>
            </div>

            <div className="urp-impact-stats">
              <div className="urp-impact-stat-row">
                <div className="urp-stat-icon-wrap urp-stat-icon--yellow">
                  <svg viewBox="0 0 24 24" fill="#f59e0b" stroke="none" style={{width:18,height:18}}>
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                  </svg>
                </div>
                <div className="urp-stat-text">
                  <span className="urp-stat-number">5</span>
                  <span className="urp-stat-label">Reviews Given</span>
                </div>
              </div>

              <div className="urp-impact-stat-row">
                <div className="urp-stat-icon-wrap urp-stat-icon--green">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                  </svg>
                </div>
                <div className="urp-stat-text">
                  <span className="urp-stat-number">12</span>
                  <span className="urp-stat-label">Companies Helped</span>
                </div>
              </div>

              <div className="urp-impact-stat-row">
                <div className="urp-stat-icon-wrap urp-stat-icon--red">
                  <svg viewBox="0 0 24 24" fill="#e91e63" stroke="none" style={{width:18,height:18}}>
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                  </svg>
                </div>
                <div className="urp-stat-text">
                  <span className="urp-stat-number">4.8</span>
                  <span className="urp-stat-label">Average Rating Given</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Review Tips */}
          <div className="urp-tips-card" id="urp-tips-card">
            <div className="urp-tips-header">
              <div className="urp-tips-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}>
                  <line x1="12" y1="2" x2="12" y2="3"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="2" y1="12" x2="3" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="12" y1="21" x2="12" y2="22"/>
                  <line x1="19.78" y1="19.78" x2="18.36" y2="18.36"/><line x1="21" y1="12" x2="22" y2="12"/>
                  <line x1="19.78" y1="4.22" x2="18.36" y2="5.64"/>
                  <path d="M12 6a6 6 0 0 1 0 12 6 6 0 0 1 0-12z"/>
                </svg>
              </div>
              <h3 className="urp-tips-title">Review Tips</h3>
            </div>
            <ul className="urp-tips-list">
              {['Be honest and respectful', 'Share details about your experience', 'Mention what you liked', 'Help others with useful feedback'].map(tip => (
                <li key={tip} className="urp-tip-item">
                  <div className="urp-tip-check">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" style={{width:11,height:11}}>
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  </div>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Need Help? */}
          <div className="urp-help-card" id="urp-help-card">
            <div className="urp-help-content">
              <div className="urp-help-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:30,height:30}}>
                  <path d="M3 14h3a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H3v7z"/><path d="M18 14h3a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3v7z"/>
                  <path d="M3 14v1a5 5 0 0 0 5 5h1"/><path d="M18 14v1a5 5 0 0 1-5 5"/>
                  <path d="M12 2a9 9 0 0 0-9 9v3"/><path d="M21 11a9 9 0 0 0-9-9"/>
                </svg>
              </div>
              <div>
                <h3 className="urp-help-title">Need Help?</h3>
                <p className="urp-help-sub">Have questions about reviews? We're here to help.</p>
              </div>
            </div>
            <button className="urp-contact-btn" id="urp-contact-support-btn">Contact Support →</button>
          </div>

        </div>
      </div>

      {/* ═══ WRITE-A-REVIEW MODAL ═══ */}
      {modalOpen && modalBooking && (
        <div className="urp-modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="urp-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Write a Review">

            <div className="urp-modal-header">
              <h2 className="urp-modal-title">Write a Review</h2>
              <button className="urp-modal-close" onClick={() => setModalOpen(false)} aria-label="Close">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{width:18,height:18}}>
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            {/* Service info */}
            <div className="urp-modal-service-row">
              <div className="urp-modal-thumb" style={{ background: modalBooking.thumbBg }}>
                {modalBooking.icon}
              </div>
              <div>
                <p className="urp-modal-service-name">{modalBooking.service}</p>
                <p className="urp-modal-company">{modalBooking.company} · {modalBooking.date}</p>
              </div>
            </div>

            {/* Star rating */}
            <div className="urp-modal-section">
              <label className="urp-modal-label">Your Rating *</label>
              <StarRating value={rating} onChange={setRating} size={30} />
              {rating > 0 && (
                <span className="urp-rating-desc">
                  {['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][rating]}
                </span>
              )}
            </div>

            {/* Review text */}
            <div className="urp-modal-section">
              <label className="urp-modal-label" htmlFor="urp-review-textarea">Your Review *</label>
              <textarea
                id="urp-review-textarea"
                className="urp-modal-textarea"
                rows={4}
                placeholder="Describe your experience with this Company..."
                value={reviewText}
                onChange={e => setReviewText(e.target.value)}
                maxLength={500}
              />
              <span className="urp-char-count">{reviewText.length}/500</span>
            </div>

            {/* Actions */}
            <div className="urp-modal-actions">
              <button className="urp-modal-cancel" onClick={() => setModalOpen(false)}>Cancel</button>
              <button
                className="urp-modal-submit"
                id="urp-submit-review-btn"
                disabled={!rating || !reviewText.trim()}
                onClick={submitReview}
              >
                Submit Review
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

/* ─── Mock Data ───────────────────────────────────────── */
const COMPLETED_BOOKINGS = [
  {
    id: 'cb1', service: 'Plumbing Service', company: 'Singh Labour Cooperative',
    date: '12 Sep 2025', location: 'Sector 22, Chandigarh',
    thumbBg: 'linear-gradient(135deg, #0284c7, #38bdf8)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" style={{width:26,height:26}}>
        <path d="M6 12h12v3a6 6 0 0 1-6 6v0a6 6 0 0 1-6-6v-3z"/><path d="M12 6v6"/><path d="M8 6h8"/>
      </svg>
    ),
  },
  {
    id: 'cb2', service: 'Home Cleaning', company: 'Clean India Workers Coop',
    date: '28 Aug 2025', location: 'Manimajra, Chandigarh',
    thumbBg: 'linear-gradient(135deg, #7e22ce, #c084fc)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" style={{width:26,height:26}}>
        <path d="M3 22l18-8-8 1-1-8L3 22z"/>
      </svg>
    ),
  },
  {
    id: 'cb3', service: 'Electrical Repair', company: 'Karmika Electricals Coop',
    date: '15 Aug 2025', location: 'Sector 35, Chandigarh',
    thumbBg: 'linear-gradient(135deg, #d97706, #fbbf24)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" style={{width:26,height:26}}>
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
      </svg>
    ),
  },
  {
    id: 'cb4', service: 'Painting Service', company: 'Punjab Artisans Cooperative',
    date: '1 Aug 2025', location: 'Sector 21, Chandigarh',
    thumbBg: 'linear-gradient(135deg, #059669, #34d399)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" style={{width:26,height:26}}>
        <rect x="4" y="3" width="16" height="7" rx="2"/>
        <path d="M20 7h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-9v6a2 2 0 0 1-2 2h0a2 2 0 0 1-2-2v-3"/>
      </svg>
    ),
  },
];

const MY_REVIEWS = [
  {
    id: 'mr1', service: 'Plumbing Service', company: 'Singh Labour Cooperative',
    rating: 5, date: '13 Sep 2025',
    text: 'The company was very professional and fixed the issue quickly. Highly recommend!',
    thumbBg: 'linear-gradient(135deg, #0284c7, #38bdf8)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" style={{width:22,height:22}}>
        <path d="M6 12h12v3a6 6 0 0 1-6 6v0a6 6 0 0 1-6-6v-3z"/><path d="M12 6v6"/>
      </svg>
    ),
  },
  {
    id: 'mr2', service: 'Home Cleaning', company: 'Clean India Workers Coop',
    rating: 4, date: '29 Aug 2025',
    text: 'Great cleaning service. Left the house spotless. Would book again.',
    thumbBg: 'linear-gradient(135deg, #7e22ce, #c084fc)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" style={{width:22,height:22}}>
        <path d="M3 22l18-8-8 1-1-8L3 22z"/>
      </svg>
    ),
  },
];
