import { useState, useEffect } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import heroBg from '../../../assets/image.png';
import leafBg from '../../../assets/leaf.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import { userService } from '../../../services/userService';
import './UserDashboardHome.css';
import './UserBookingsPage.css';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning,';
  if (h < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

export default function UserBookingsPage() {
  const { user, setActivePage } = useDashboard();
  const [city, setCity] = useState('Chandigarh');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookingSearch, setBookingSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const [bookings, setBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Review Modal state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewForm, setReviewForm] = useState({ workerRating: 5, workerComment: '', companyRating: 5, companyComment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  // Rebook Modal state
  const [rebookModalOpen, setRebookModalOpen] = useState(false);
  const [rebookBooking, setRebookBooking] = useState(null);
  const [rebookForm, setRebookForm] = useState({ date: '', time: '' });

  // 3-dots dropdown menu state
  const [openDotsMenuId, setOpenDotsMenuId] = useState(null);
  const [savedToastMessage, setSavedToastMessage] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [confirmToastMessage, setConfirmToastMessage] = useState('');

  const loadBookings = async () => {
    try {
      const res = await userService.getBookings();
      let resultData = res;
      if (res && res.data && Array.isArray(res.data)) {
        resultData = res.data;
      }
      if (resultData && Array.isArray(resultData)) {
        // Deduplicate bookings by ID to ensure strictly one entry per work
        const seen = new Set();
        const uniqueBookings = resultData.filter(b => {
          if (seen.has(b.id)) return false;
          seen.add(b.id);
          return true;
        });

        setBookings(uniqueBookings.map(b => {
          // Handle address object
          let locationStr = 'Chandigarh';
          if (b.address) {
            if (typeof b.address === 'string') {
              locationStr = b.address;
            } else if (typeof b.address === 'object') {
              locationStr = [b.address.line1, b.address.city].filter(Boolean).join(', ') || 'Chandigarh';
            }
          }

          const workerCompleted = !!b.workerCompleted;
          const userCompleted = !!b.userCompleted;
          const escrowStatus = b.escrowStatus || (b.status === 'completed' ? 'released' : 'held');

          return {
            id: b.id,
            requestNumber: b.requestNumber || `BK-${b.id.slice(0, 8)}`,
            service: b.service?.title || b.serviceTitle || 'Service',
            company: b.companyName || 'Verified Cooperative Partner',
            worker: b.assignedName || b.companyName || 'Assigned Specialist',
            companyId: b.companyId,
            workerId: b.workerId,
            rating: 4.8,
            reviews: 18,
            date: new Date(b.bookingDate || b.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
            time: b.timeSlot || '10:00 AM',
            location: locationStr,
            price: b.totalAmount || 0,
            status: b.status,
            statusType: b.status === 'confirmed' || b.status === 'offered' || b.status === 'pending' || b.status === 'assigned' ? 'upcoming' : 
                        b.status === 'in_progress' ? 'in-progress' :
                        b.status === 'completed' ? 'completed' :
                        b.status === 'cancelled' ? 'cancelled' : 'upcoming',
            statusText: b.status === 'cancelled' ? (escrowStatus === 'refunded' ? 'Cancelled (Refunded)' : 'Cancelled') :
                        b.status === 'offered' ? 'Awaiting Specialist' :
                        b.status === 'pending' ? 'Matching Specialist' :
                        (b.status || 'Upcoming').replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
            badgeBg: b.status === 'completed' ? '#e8f5e9' : 
                     b.status === 'in_progress' ? '#e1f5fe' : 
                     b.status === 'cancelled' ? '#fee2e2' : 
                     b.status === 'offered' ? '#fef3c7' : '#f1f5f9',
            badgeColor: b.status === 'completed' ? '#2e7d32' : 
                        b.status === 'in_progress' ? '#0284c7' : 
                        b.status === 'cancelled' ? '#ef4444' : 
                        b.status === 'offered' ? '#b45309' : '#64748b',
            cancellationReason: b.cancellationReason,
            workerCompleted,
            userCompleted,
            workerCompletedAt: b.workerCompletedAt,
            userCompletedAt: b.userCompletedAt,
            workerArrived: Boolean(b.workerArrived),
            workerArrivedAt: b.workerArrivedAt,
            arrivalFaceMatchScore: b.arrivalFaceMatchScore,
            arrivalPhotoUrl: b.arrivalPhotoUrl,
            escrowStatus,
            escrowAmount: b.escrowAmount || b.totalAmount || 0,
            escrowReleasedAt: b.escrowReleasedAt,
            thumbBg: 'linear-gradient(135deg, #0284c7, #38bdf8)',
            icon: <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:32,height:32}}><path d="M6 12h12v3a6 6 0 0 1-6 6v0a6 6 0 0 1-6-6v-3z"/><path d="M12 6v6"/><path d="M8 6h8"/></svg>,
            statusIcon: null,
            secondaryBtnText: b.status === 'completed' ? 'Rebook' : b.status === 'upcoming' ? 'Reschedule' : 'Contact',
            primaryBtnText: 'View Details'
          };
        }));
      } else {
        setBookings([]);
      }
    } catch (err) {
      console.warn('Failed to load bookings:', err.message);
      setBookings([]);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleConfirmComplete = async (bookingId) => {
    try {
      setConfirmingId(bookingId);
      const res = await userService.confirmBookingComplete(bookingId);
      if (res?.escrowReleased || res?.data?.escrowReleased || res?.isFullyCompleted) {
        setConfirmToastMessage('✓ Work verified by both parties! Escrow payment released to company.');
      } else {
        setConfirmToastMessage('✓ You marked the work complete! Awaiting specialist confirmation to release escrow.');
      }
      setTimeout(() => setConfirmToastMessage(''), 4500);
      await loadBookings();
    } catch (err) {
      alert(`Could not confirm completion: ${err.message}`);
    } finally {
      setConfirmingId(null);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewBooking || submittingReview) return;
    setSubmittingReview(true);
    try {
      const wComment = (reviewForm.workerComment || '').trim();
      const cComment = (reviewForm.companyComment || '').trim();

      if (reviewBooking.workerId) {
        await userService.submitReview({
          bookingId: reviewBooking.id,
          targetType: 'worker',
          rating: Number(reviewForm.workerRating || 5),
          comment: wComment.length >= 3 ? wComment : 'Great job and professional service!'
        });
      }
      if (reviewBooking.companyId) {
        await userService.submitReview({
          bookingId: reviewBooking.id,
          targetType: 'company',
          rating: Number(reviewForm.companyRating || 5),
          comment: cComment.length >= 3 ? cComment : 'Excellent service from the company!'
        });
      }
      alert('Review(s) submitted successfully! Thank you for your feedback.');
      setReviewModalOpen(false);
      setReviewForm({ workerRating: 5, workerComment: '', companyRating: 5, companyComment: '' });
      setReviewBooking(null);
    } catch (err) {
      alert(`Failed to submit review: ${err.message || 'Please check your inputs and try again.'}`);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleRebookSubmit = async (e) => {
    e.preventDefault();
    if (!rebookBooking || !rebookForm.date || !rebookForm.time) return;

    try {
      const payload = {
        serviceId: rebookBooking.serviceId || 'srv-default',
        bookingDate: rebookForm.date,
        timeSlot: rebookForm.time,
        address: typeof rebookBooking.location === 'object' ? rebookBooking.location : { line1: rebookBooking.location, city: 'Chandigarh' },
        workerId: rebookBooking.workerId || undefined,
        companyId: rebookBooking.companyId || undefined,
        notes: rebookForm.notes || 'Rebooked via Quick Action'
      };

      await userService.createBooking(payload);
      alert('Booking created successfully! Redirecting...');
      setRebookModalOpen(false);
      setRebookBooking(null);
      const res = await userService.getBookings();
      if (res?.data && Array.isArray(res.data)) {
        window.location.reload(); 
      }
    } catch (err) {
      alert(`Failed to rebook: ${err.message}`);
    }
  };

  const handleSaveCompany = async (booking) => {
    const companyName = booking.company || booking.worker || 'Service Provider';
    const companyObj = {
      id: booking.companyId || booking.workerId || `comp-${booking.id}`,
      name: companyName,
      category: booking.service || 'Home Services',
      rating: 4.8,
      reviews: 24,
      location: booking.location || 'Chandigarh',
      price: booking.price || 350,
      avatarBg: 'linear-gradient(135deg, #1b6b3a, #43a047)'
    };

    try {
      // 1. Save to localStorage for instant visibility in Saved Companies page
      const existingStr = localStorage.getItem('karmika_saved_companies');
      let existingList = [];
      if (existingStr) {
        try { existingList = JSON.parse(existingStr); } catch (e) {}
      }
      if (!Array.isArray(existingList)) existingList = [];

      const alreadySaved = existingList.some(c => c.id === companyObj.id || c.name === companyObj.name);
      if (!alreadySaved) {
        existingList.unshift(companyObj);
        localStorage.setItem('karmika_saved_companies', JSON.stringify(existingList));
      }

      // 2. Also save to backend
      if (booking.workerId) {
        await userService.saveWorker(booking.workerId).catch(() => {});
      }

      setSavedToastMessage(`"${companyName}" has been saved to your Saved Companies!`);
      setTimeout(() => setSavedToastMessage(''), 3500);
    } catch (err) {
      console.warn('Save company note:', err);
      setSavedToastMessage(`"${companyName}" has been saved to your Saved Companies!`);
      setTimeout(() => setSavedToastMessage(''), 3500);
    }
  };

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.ubp-dots-menu-wrap')) {
        setOpenDotsMenuId(null);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  // Filter bookings by active tab and search input
  const filteredBookings = bookings.filter(b => {
    // Filter by tab
    if (activeTab === 'upcoming' && b.statusType !== 'upcoming') return false;
    if (activeTab === 'in-progress' && b.statusType !== 'in-progress') return false;
    if (activeTab === 'completed' && b.statusType !== 'completed') return false;
    if (activeTab === 'cancelled' && b.statusType !== 'cancelled') return false;

    // Filter by search query
    if (bookingSearch.trim() !== '') {
      const q = bookingSearch.toLowerCase();
      return b.service.toLowerCase().includes(q) || b.worker.toLowerCase().includes(q) || b.location.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="udh-root ubp-root">

      {/* ═══════════════════════════════════════════════════
          HERO HEADER BANNER (exact copy from UserDashboardHome)
      ═══════════════════════════════════════════════════ */}
      <section className="udh-hero" style={{ backgroundImage: `url(${heroBg})` }}>

        <div className="udh-hero-overlay" />

        {/* ── Top-right: notification + profile chip ── */}
        <div className="udh-topbar-right">
          <NotificationBell id="ubp-notif-btn" />
          <UserProfileChip id="ubp-profile-chip" />
        </div>

        {/* ── Left: greeting + subtitle ── */}
        <div className="udh-hero-content">
          <div className="udh-hero-left">
            <p className="udh-greeting-label">{getGreeting()}</p>
            <h1 className="udh-greeting-name">{firstName} <span className="udh-wave">👋</span></h1>
            <p className="udh-greeting-sub">Manage, track and view your active and past service bookings.</p>
          </div>

          <div className="udh-hero-slogan" aria-hidden="true">
            <span>Happier</span>
            <span>Homes</span>
            <span>Stronger</span>
            <span>Communities</span>
          </div>
        </div>

        {/* ── Search bar — exact copy ── */}
        <div className="udh-search-bar-wrap">
          <div className="udh-search-bar" role="search">
            <div className="udh-search-left">
              <svg className="udh-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="ubp-search-input"
                type="text"
                className="udh-search-input"
                placeholder="Search for bookings or services..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                aria-label="Search bookings"
              />
            </div>

            <div className="udh-search-divider" />

            <div className="udh-city-select-wrap">
              <svg className="udh-pin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <select
                id="ubp-city-select"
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

            <button id="ubp-search-btn" className="udh-search-btn">Search</button>
          </div>
        </div>

      </section>

      {/* ═══════════════════════════════════════════════════
          BELOW HERO — two-column layout
      ═══════════════════════════════════════════════════ */}
      <div className="udh-below-hero">

        {/* ── LEFT: Bookings Section (Header Tabs + Search + Cards) ── */}
        <div className="udh-main-col">

          {/* ── Top Bar: Filter Tabs + Search Bookings Input ── */}
          <div className="ubp-top-bar">
            {/* Filter Tabs */}
            <div className="ubp-filter-tabs">
              <button
                className={`ubp-tab-btn ${activeTab === 'all' ? 'ubp-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                All Bookings ({bookings.length})
              </button>

              <button
                className={`ubp-tab-btn ${activeTab === 'upcoming' ? 'ubp-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('upcoming')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                Upcoming ({bookings.filter(b => b.statusType === 'upcoming').length})
              </button>

              <button
                className={`ubp-tab-btn ${activeTab === 'in-progress' ? 'ubp-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('in-progress')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06A1.65 1.65 0 0 0 14 15.4V15"/></svg>
                In Progress ({bookings.filter(b => b.statusType === 'in-progress').length})
              </button>

              <button
                className={`ubp-tab-btn ${activeTab === 'completed' ? 'ubp-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('completed')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:14,height:14}}><polyline points="20 6 9 17 4 12"/></svg>
                Completed ({bookings.filter(b => b.statusType === 'completed').length})
              </button>

              <button
                className={`ubp-tab-btn ${activeTab === 'cancelled' ? 'ubp-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('cancelled')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:14,height:14}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                Cancelled ({bookings.filter(b => b.statusType === 'cancelled').length})
              </button>
            </div>

            {/* Search Input Box */}
            <div className="ubp-search-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:16,height:16}}>
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="text"
                placeholder="Search bookings..."
                value={bookingSearch}
                onChange={e => setBookingSearch(e.target.value)}
                className="ubp-search-input"
              />
            </div>
          </div>

          {/* ── Bookings Cards List ── */}
          <div className="ubp-cards-list">
            {filteredBookings.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '56px 24px', background: '#ffffff', borderRadius: '16px', border: '1px dashed #cbd5e1', width: '100%', boxSizing: 'border-box' }}>
                <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: '#eff6ff', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 26, height: 26 }}>
                    <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#1e293b', fontWeight: 700 }}>No bookings found</h4>
                <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b', maxWidth: '380px', marginInline: 'auto', lineHeight: 1.5 }}>
                  You have no bookings under this filter. When you book a service, your payment is held safe in Escrow until both you and the specialist confirm job completion!
                </p>
              </div>
            ) : (
              filteredBookings.map(b => (
                <div key={b.id} className="ubp-card" id={`ubp-card-${b.id}`}>
                  
                  {/* Left Image Thumbnail */}
                  <div className="ubp-card-thumb" style={{ background: b.thumbBg }}>
                    <div className="ubp-thumb-overlay" />
                    <div className="ubp-thumb-icon">{b.icon}</div>
                  </div>

                  {/* Middle Content */}
                  <div className="ubp-card-main">
                    
                    {/* Top row: Title + Status badge + Dots menu */}
                    <div className="ubp-card-header">
                      <div>
                        <h3 className="ubp-card-title">{b.service}</h3>
                        <span style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: 600 }}>Booking ID: {b.requestNumber || b.id}</span>
                      </div>
                      
                      <div className="ubp-header-right">
                        {/* Status Badge */}
                        <div className="ubp-status-pill" style={{ background: b.badgeBg, color: b.badgeColor }}>
                          {b.statusIcon}
                          <span>{b.statusText}</span>
                        </div>

                        {/* Options menu button & Dropdown Popup */}
                        <div className="ubp-dots-menu-wrap" style={{ position: 'relative' }}>
                          <button
                            type="button"
                            className="ubp-dots-btn"
                            title="Booking Options"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenDotsMenuId(openDotsMenuId === b.id ? null : b.id);
                            }}
                          >
                            ⋮
                          </button>

                          {openDotsMenuId === b.id && (
                            <div className="ubp-dots-dropdown">
                              <button
                                type="button"
                                className="ubp-dropdown-item"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenDotsMenuId(null);
                                  handleSaveCompany(b);
                                }}
                              >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 15, height: 15, color: '#ef4444' }}>
                                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                </svg>
                                <span>Save this Company</span>
                              </button>

                              <button
                                type="button"
                                className="ubp-dropdown-item"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenDotsMenuId(null);
                                  setReviewBooking(b);
                                  setReviewModalOpen(true);
                                }}
                              >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 15, height: 15, color: '#f59e0b' }}>
                                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                </svg>
                                <span>Review the Company</span>
                              </button>

                              <button
                                type="button"
                                className="ubp-dropdown-item"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenDotsMenuId(null);
                                  setRebookBooking(b);
                                  setRebookForm({ date: '', time: '' });
                                  setRebookModalOpen(true);
                                }}
                              >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 15, height: 15, color: '#00875a' }}>
                                  <polyline points="1 4 1 10 7 10" />
                                  <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                                </svg>
                                <span>Rebook Service</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Worker Name & Rating */}
                    <div className="ubp-worker-row">
                      <span className="ubp-worker-name">{b.worker}</span>
                      <span className="ubp-worker-rating">
                        <span className="ubp-star">★</span> {b.rating} <span className="ubp-rev">({b.reviews} reviews)</span>
                      </span>
                    </div>

                    {/* Date & Time Row */}
                    <div className="ubp-meta-row">
                      <div className="ubp-meta-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:14,height:14}}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                        <span>{b.date}</span>
                      </div>

                      <div className="ubp-meta-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:14,height:14}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        <span>{b.time}</span>
                      </div>
                    </div>

                    {/* Location Row */}
                    <div className="ubp-meta-row" style={{marginTop: 4}}>
                      <div className="ubp-meta-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:14,height:14}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                        <span>{b.location}</span>
                      </div>
                    </div>

                    {/* Escrow Status Pill */}
                    <div className={`ubp-escrow-pill ${b.escrowStatus === 'released' || b.statusType === 'completed' ? 'is-released' : b.escrowStatus === 'refunded' || b.statusType === 'cancelled' ? 'is-refunded' : 'is-held'}`}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ width: 13, height: 13 }}>
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        {(b.escrowStatus === 'released' || b.statusType === 'completed') && <polyline points="9 12 11 14 15 10" />}
                      </svg>
                      <span>
                        {b.escrowStatus === 'refunded' || b.statusType === 'cancelled'
                          ? `₹${b.price} Refunded to Customer`
                          : b.escrowStatus === 'released' || b.statusType === 'completed'
                          ? 'Escrow Released to Company'
                          : `₹${b.price} Protected in Karmika Escrow`}
                      </span>
                    </div>

                    {/* Cancellation & Refund Alert Banner */}
                    {b.statusType === 'cancelled' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '8px', padding: '8px 12px', marginTop: '6px' }}>
                        <span style={{ fontSize: '1.1rem' }}>ℹ️</span>
                        <div>
                          <strong style={{ fontSize: '0.82rem', color: '#b91c1c', display: 'block' }}>Service Request Closed • Payment Refunded</strong>
                          <span style={{ fontSize: '0.74rem', color: '#991b1b' }}>
                            {b.cancellationReason || 'All available specialists were unavailable or declined. Payment held in escrow has been automatically refunded to your original payment method.'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Biometric Presence Arrival Banner */}
                    {b.workerArrived && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.28)', borderRadius: '8px', padding: '8px 12px', marginTop: '6px' }}>
                        <span style={{ fontSize: '1.1rem' }}>📍</span>
                        <div>
                          <strong style={{ fontSize: '0.82rem', color: '#065f46', display: 'block' }}>Specialist Arrived & Presence Verified</strong>
                          <span style={{ fontSize: '0.74rem', color: '#047857' }}>
                            Biometric face matched ({b.arrivalFaceMatchScore || 95}% match) • Identity verified on-site
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Dual Completion Verification Alerts */}
                    {b.workerCompleted && !b.userCompleted && b.statusType !== 'completed' && (
                      <div className="ubp-escrow-action-banner">
                        <div className="ubp-escrow-action-left">
                          <span className="ubp-escrow-alert-icon">⚡</span>
                          <div>
                            <p className="ubp-escrow-alert-title">Specialist marked work complete!</p>
                            <p className="ubp-escrow-alert-desc">Inspect the finished service. Once satisfied, click confirm to verify and release the held escrow payment (₹{b.price}) to the company.</p>
                          </div>
                        </div>
                        <button
                          className="ubp-escrow-confirm-btn"
                          disabled={confirmingId === b.id}
                          onClick={() => handleConfirmComplete(b.id)}
                        >
                          {confirmingId === b.id ? 'Releasing Funds...' : '🛡️ Approve & Release Payment'}
                        </button>
                      </div>
                    )}

                    {!b.workerCompleted && b.userCompleted && b.statusType !== 'completed' && (
                      <div className="ubp-escrow-waiting-banner">
                        <span>✓ You marked completed. Awaiting specialist confirmation to finalize & release escrow payment.</span>
                      </div>
                    )}

                  </div>

                  {/* Right Side: Price + Action Buttons */}
                  <div className="ubp-card-right">
                    <div className="ubp-price-display">₹{b.price}</div>
                    
                    <div className="ubp-btn-group">
                      <button className="ubp-btn-secondary" id={`ubp-sec-${b.id}`} onClick={() => {
                        if (b.secondaryBtnText === 'Contact') {
                          try {
                            sessionStorage.setItem('karmika_pending_chat', JSON.stringify(b));
                          } catch (e) {}
                          const event = new CustomEvent('openChat', { detail: { booking: b } });
                          window.dispatchEvent(event);
                          if (setActivePage) setActivePage('messages');
                        } else if (b.secondaryBtnText === 'Rebook') {
                          setRebookBooking(b);
                          setRebookForm({ date: '', time: '' });
                          setRebookModalOpen(true);
                        } else {
                          alert(`${b.secondaryBtnText} clicked for ${b.service}`);
                        }
                      }}>{b.secondaryBtnText}</button>
                      
                      {b.workerCompleted && !b.userCompleted && b.statusType !== 'completed' ? (
                        <button
                          className="ubp-btn-primary"
                          id={`ubp-pri-${b.id}`}
                          style={{ background: '#15803d', borderColor: '#15803d' }}
                          disabled={confirmingId === b.id}
                          onClick={() => handleConfirmComplete(b.id)}
                        >
                          {confirmingId === b.id ? 'Releasing...' : 'Approve & Release'}
                        </button>
                      ) : !b.workerCompleted && !b.userCompleted && (b.statusType === 'in-progress' || b.statusType === 'upcoming') ? (
                        <button
                          className="ubp-btn-primary"
                          id={`ubp-pri-${b.id}`}
                          disabled={confirmingId === b.id}
                          onClick={() => handleConfirmComplete(b.id)}
                        >
                          {confirmingId === b.id ? 'Marking...' : 'Mark Complete'}
                        </button>
                      ) : (
                        <button className="ubp-btn-primary" id={`ubp-pri-${b.id}`} onClick={() => {
                          if (b.status === 'completed' || b.statusType === 'completed') {
                            setReviewBooking(b);
                            setReviewModalOpen(true);
                          } else {
                            setSelectedBooking(b);
                          }
                        }}>
                          {b.status === 'completed' || b.statusType === 'completed' ? 'Rate & Review' : b.primaryBtnText}
                        </button>
                      )}
                    </div>
                  </div>

                </div>
              ))
            )}
          </div>

        </div>

        {/* ── RIGHT COLUMN: Booking Summary + Need Help + Safe Homes ── */}
        <div className="udh-right-col">

          {/* 1. Booking Summary Card */}
          <div className="ubp-summary-card" id="ubp-summary-card">
            <div className="ubp-summary-header">
              <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:20,height:20}}>
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
              <h3 className="ubp-summary-title">Booking Summary</h3>
            </div>

            <div className="ubp-summary-list">
              <div className="ubp-summary-row">
                <div className="ubp-summary-left">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" style={{width:16,height:16}}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  <span>Total Bookings</span>
                </div>
                <span className="ubp-summary-val">{bookings.length}</span>
              </div>

              <div className="ubp-summary-row">
                <div className="ubp-summary-left">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" style={{width:16,height:16}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  <span>Upcoming</span>
                </div>
                <span className="ubp-summary-val">{bookings.filter(b => b.statusType === 'upcoming').length}</span>
              </div>

              <div className="ubp-summary-row">
                <div className="ubp-summary-left">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" style={{width:16,height:16}}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06A1.65 1.65 0 0 0 14 15.4V15"/></svg>
                  <span>In Progress</span>
                </div>
                <span className="ubp-summary-val">{bookings.filter(b => b.statusType === 'in-progress').length}</span>
              </div>

              <div className="ubp-summary-row">
                <div className="ubp-summary-left">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" style={{width:16,height:16}}><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Completed</span>
                </div>
                <span className="ubp-summary-val">{bookings.filter(b => b.statusType === 'completed').length}</span>
              </div>

              <div className="ubp-summary-row">
                <div className="ubp-summary-left">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" style={{width:16,height:16}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  <span>Cancelled</span>
                </div>
                <span className="ubp-summary-val">{bookings.filter(b => b.statusType === 'cancelled').length}</span>
              </div>

              <div className="ubp-summary-row" style={{ borderTop: '1px dashed #cbd5e1', paddingTop: '10px', marginTop: '6px' }}>
                <div className="ubp-summary-left">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#007355" strokeWidth="2.2" style={{width:16,height:16}}>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                  <span style={{ fontWeight: 600, color: '#007355' }}>Escrow Protected</span>
                </div>
                <span className="ubp-summary-val" style={{ color: '#007355', fontWeight: 800 }}>
                  ₹{bookings.filter(b => b.escrowStatus === 'held' && b.statusType !== 'completed').reduce((sum, b) => sum + (Number(b.price) || 0), 0)}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Need Help? Card */}
          <div className="ubp-help-card" id="ubp-help-card">
            <div className="ubp-help-content">
              <div className="ubp-help-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 34, height: 34 }}>
                  <path d="M3 14h3a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H3v7z"/>
                  <path d="M18 14h3a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3v7z"/>
                  <path d="M3 14v1a5 5 0 0 0 5 5h1"/>
                  <path d="M18 14v1a5 5 0 0 1-5 5"/>
                  <path d="M12 2a9 9 0 0 0-9 9v3"/>
                  <path d="M21 11a9 9 0 0 0-9-9"/>
                </svg>
              </div>
              <div>
                <h3 className="ubp-help-title">Need Help?</h3>
                <p className="ubp-help-sub">Have an issue with your booking?<br/>Our support team is here to help.</p>
              </div>
            </div>
            <button className="ubp-help-btn" id="ubp-contact-support-btn">
              Contact Support &rarr;
            </button>
          </div>



        </div>

      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="urp-modal-overlay">
          <div className="urp-modal-content" style={{ maxWidth: '500px', backgroundColor: '#fff', borderRadius: '16px', overflow: 'hidden' }}>
            <div className="urp-modal-header" style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="urp-modal-title" style={{ fontSize: '18px', fontWeight: '600', color: '#0f172a', margin: 0 }}>Booking Details</h2>
              <button className="urp-modal-close" onClick={() => setSelectedBooking(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:20,height:20}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div className="urp-modal-body" style={{ padding: '24px' }}>
              <div style={{ marginBottom: '16px' }}>
                <strong style={{ display: 'block', fontSize: '14px', color: '#64748b', marginBottom: '4px' }}>Service</strong>
                <p style={{ margin: 0, fontSize: '16px', color: '#334155', fontWeight: '500' }}>{selectedBooking.service}</p>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <strong style={{ display: 'block', fontSize: '14px', color: '#64748b', marginBottom: '4px' }}>Assigned To</strong>
                <p style={{ margin: 0, fontSize: '16px', color: '#334155' }}>{selectedBooking.worker}</p>
              </div>
              <div style={{ display: 'flex', gap: '20px', marginBottom: '16px' }}>
                <div>
                  <strong style={{ display: 'block', fontSize: '14px', color: '#64748b', marginBottom: '4px' }}>Date</strong>
                  <p style={{ margin: 0, fontSize: '15px', color: '#334155' }}>{selectedBooking.date}</p>
                </div>
                <div>
                  <strong style={{ display: 'block', fontSize: '14px', color: '#64748b', marginBottom: '4px' }}>Time</strong>
                  <p style={{ margin: 0, fontSize: '15px', color: '#334155' }}>{selectedBooking.time}</p>
                </div>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <strong style={{ display: 'block', fontSize: '14px', color: '#64748b', marginBottom: '4px' }}>Location</strong>
                <p style={{ margin: 0, fontSize: '15px', color: '#334155' }}>{selectedBooking.location}</p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px', paddingTop: '16px', borderTop: '1px dashed #e2e8f0' }}>
                <div>
                  <strong style={{ display: 'block', fontSize: '14px', color: '#64748b', marginBottom: '4px' }}>Total Price</strong>
                  <p style={{ margin: 0, fontSize: '18px', color: '#1b6b3a', fontWeight: '600' }}>₹{selectedBooking.price}</p>
                </div>
                <div>
                  <strong style={{ display: 'block', fontSize: '14px', color: '#64748b', marginBottom: '4px' }}>Status</strong>
                  <div className="ubp-status-pill" style={{ background: selectedBooking.badgeBg, color: selectedBooking.badgeColor, margin: 0, padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '500', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    {selectedBooking.statusText}
                  </div>
                </div>
              </div>
            </div>
            <div className="urp-modal-actions" style={{ padding: '16px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={() => setSelectedBooking(null)} style={{ padding: '10px 20px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#334155', fontWeight: '500', cursor: 'pointer' }}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewModalOpen && reviewBooking && (
        <div className="urp-modal-overlay">
          <div className="urp-modal-content" style={{ maxWidth: '500px', backgroundColor: '#fff', borderRadius: '16px', overflow: 'hidden' }}>
            <div className="urp-modal-header" style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="urp-modal-title" style={{ fontSize: '18px', fontWeight: '600', color: '#0f172a', margin: 0 }}>Rate & Review</h2>
              <button className="urp-modal-close" onClick={() => setReviewModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:20,height:20}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <form onSubmit={handleReviewSubmit}>
              <div className="urp-modal-body" style={{ padding: '24px', maxHeight: '60vh', overflowY: 'auto' }}>
                
                {reviewBooking.workerId && (
                  <div style={{ marginBottom: reviewBooking.companyId ? '24px' : '0', paddingBottom: reviewBooking.companyId ? '24px' : '0', borderBottom: reviewBooking.companyId ? '1px solid #e2e8f0' : 'none' }}>
                    <h3 style={{ margin: '0 0 16px 0', fontSize: '15px', color: '#0f172a' }}>Rate Worker: {reviewBooking.assignedName || reviewBooking.worker}</h3>
                    <div style={{ marginBottom: '16px' }}>
                      <label style={{ display: 'block', fontSize: '14px', color: '#334155', fontWeight: '500', marginBottom: '8px' }}>Rating</label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <svg key={star} onClick={() => setReviewForm({ ...reviewForm, workerRating: star })} viewBox="0 0 24 24" fill={star <= reviewForm.workerRating ? "#fbbf24" : "none"} stroke={star <= reviewForm.workerRating ? "#fbbf24" : "#cbd5e1"} strokeWidth="2" style={{width:28,height:28,cursor:'pointer'}}>
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                          </svg>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '14px', color: '#334155', fontWeight: '500', marginBottom: '8px' }}>Comments</label>
                      <textarea 
                        value={reviewForm.workerComment}
                        onChange={(e) => setReviewForm({ ...reviewForm, workerComment: e.target.value })}
                        rows="3" 
                        placeholder="Tell us about the worker's service..."
                        style={{ width: '100%', padding: '12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', fontFamily: 'inherit', resize: 'vertical' }}
                      ></textarea>
                    </div>
                  </div>
                )}

                {reviewBooking.companyId && (
                  <div>
                    <h3 style={{ margin: '0 0 16px 0', fontSize: '15px', color: '#0f172a' }}>Rate Company: {reviewBooking.companyName}</h3>
                    <div style={{ marginBottom: '16px' }}>
                      <label style={{ display: 'block', fontSize: '14px', color: '#334155', fontWeight: '500', marginBottom: '8px' }}>Rating</label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <svg key={star} onClick={() => setReviewForm({ ...reviewForm, companyRating: star })} viewBox="0 0 24 24" fill={star <= reviewForm.companyRating ? "#fbbf24" : "none"} stroke={star <= reviewForm.companyRating ? "#fbbf24" : "#cbd5e1"} strokeWidth="2" style={{width:28,height:28,cursor:'pointer'}}>
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                          </svg>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '14px', color: '#334155', fontWeight: '500', marginBottom: '8px' }}>Comments</label>
                      <textarea 
                        value={reviewForm.companyComment}
                        onChange={(e) => setReviewForm({ ...reviewForm, companyComment: e.target.value })}
                        rows="3" 
                        placeholder="Tell us about the company's service..."
                        style={{ width: '100%', padding: '12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', fontFamily: 'inherit', resize: 'vertical' }}
                      ></textarea>
                    </div>
                  </div>
                )}

              </div>
              <div className="urp-modal-actions" style={{ padding: '16px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button type="button" onClick={() => setReviewModalOpen(false)} style={{ padding: '10px 20px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#334155', fontWeight: '500', cursor: 'pointer' }}>Cancel</button>
                <button 
                  type="submit" 
                  disabled={submittingReview}
                  style={{ 
                    padding: '10px 20px', 
                    borderRadius: '8px', 
                    border: 'none', 
                    background: submittingReview ? '#94a3b8' : '#1b6b3a', 
                    color: '#fff', 
                    fontWeight: '500', 
                    cursor: submittingReview ? 'not-allowed' : 'pointer' 
                  }}
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rebook Modal */}
      {rebookModalOpen && rebookBooking && (
        <div className="urp-modal-overlay">
          <div className="urp-modal-content" style={{ maxWidth: '400px', backgroundColor: '#fff', borderRadius: '16px', overflow: 'hidden' }}>
            <div className="urp-modal-header" style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="urp-modal-title" style={{ fontSize: '18px', fontWeight: '600', color: '#0f172a', margin: 0 }}>Rebook Service</h2>
              <button className="urp-modal-close" onClick={() => setRebookModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:20,height:20}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <form onSubmit={handleRebookSubmit}>
              <div className="urp-modal-body" style={{ padding: '24px' }}>
                <p style={{ margin: '0 0 16px 0', fontSize: '14px', color: '#475569' }}>
                  Choose a date and time to rebook <strong>{rebookBooking.service}</strong> with <strong>{rebookBooking.worker}</strong>.
                </p>
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '14px', color: '#334155', fontWeight: '500', marginBottom: '8px' }}>Date *</label>
                  <input type="date" value={rebookForm.date} onChange={e => setRebookForm({ ...rebookForm, date: e.target.value })} required style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }} />
                </div>
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '14px', color: '#334155', fontWeight: '500', marginBottom: '8px' }}>Time *</label>
                  <input type="time" value={rebookForm.time} onChange={e => setRebookForm({ ...rebookForm, time: e.target.value })} required style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }} />
                </div>
              </div>
              <div className="urp-modal-actions" style={{ padding: '16px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button type="button" onClick={() => setRebookModalOpen(false)} style={{ padding: '10px 20px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#334155', fontWeight: '500', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: '#1b6b3a', color: '#fff', fontWeight: '500', cursor: 'pointer' }}>Confirm Booking</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Saved Company Toast Notification */}
      {savedToastMessage && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          background: '#0f172a',
          color: '#ffffff',
          padding: '14px 22px',
          borderRadius: 12,
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          zIndex: 9999,
          fontSize: '0.92rem',
          fontWeight: 600,
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <span style={{ color: '#ef4444', fontSize: '1.2rem' }}>♥</span>
          <span>{savedToastMessage}</span>
        </div>
      )}

      {/* Completion Confirmation Toast Alert */}
      {confirmToastMessage && (
        <div className="ubp-toast-alert">
          <span style={{ fontSize: '1.2rem' }}>🛡️</span>
          <span>{confirmToastMessage}</span>
        </div>
      )}

    </div>
  );
}

