import React, { useState, useEffect } from 'react';
import './WorkerDashboard.css';
import { workerService } from '../../services/workerService';

export default function WorkerDashboard({ onNavigate, currentUser }) {
  const [earningsFilter, setEarningsFilter] = useState('This Month');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionFeedback, setActionFeedback] = useState(null);

  const [jobRequests, setJobRequests] = useState([]);

  const [notificationsList, setNotificationsList] = useState([]);

  useEffect(() => {
    let isMounted = true;
    const fetchDashboard = async () => {
      const token = workerService.getToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const [dashRes, jobsRes, notifsRes, revRes, myJobsRes] = await Promise.allSettled([
          workerService.getDashboard(),
          workerService.getAvailableJobs(),
          workerService.getNotifications(),
          workerService.getReviews(),
          workerService.getMyJobs()
        ]);

        if (isMounted && dashRes.status === 'fulfilled' && dashRes.value) {
          setDashboardData(dashRes.value);
        }

        if (isMounted && jobsRes.status === 'fulfilled' && Array.isArray(jobsRes.value)) {
          const mappedJobs = jobsRes.value.map((job) => ({
            id: job.id,
            title: job.serviceTitle || job.title || 'Service Request',
            category: (job.category || 'electrical').toLowerCase(),
            location: job.address?.city ? `${job.address.line1 || ''}, ${job.address.city}` : (job.addressLabel || 'Local Area'),
            time: job.bookingDate ? `${job.bookingDate} · ${job.timeSlot || ''}` : 'Scheduled',
            price: `₹${job.totalAmount || 500}`,
            status: 'pending',
            isDirectOffer: Boolean(job.isDirectOffer),
          }));
          setJobRequests(mappedJobs);
        }

        if (isMounted && notifsRes.status === 'fulfilled' && Array.isArray(notifsRes.value)) {
          setNotificationsList(notifsRes.value);
        }

        if (isMounted) {
          const newDashboardData = dashRes.status === 'fulfilled' ? dashRes.value : {};
          if (revRes.status === 'fulfilled' && revRes.value) {
            newDashboardData.reviews = revRes.value;
          }
          if (myJobsRes.status === 'fulfilled' && Array.isArray(myJobsRes.value)) {
            newDashboardData.myJobsList = myJobsRes.value;
          }
          setDashboardData(newDashboardData);
        }
      } catch (err) {
        console.warn('Worker dashboard load note:', err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDashboard();
    return () => { isMounted = false; };
  }, [currentUser]);

  const handleJobAction = async (id, action) => {
    setJobRequests(prev =>
      prev.map(req => req.id === id ? { ...req, status: action } : req)
    );

    if (action === 'accepted') {
      try {
        if (workerService.getToken()) {
          await workerService.acceptJob(id);
          setActionFeedback('Job accepted! Moved to My Jobs.');
          setTimeout(() => setActionFeedback(null), 3000);
        }
      } catch (err) {
        console.warn('Accept job note:', err.message);
      }
    } else if (action === 'rejected') {
      try {
        if (workerService.getToken()) {
          await workerService.declineJob(id);
          setActionFeedback('Job opportunity declined. Routed automatically to next cooperative worker.');
          setTimeout(() => setActionFeedback(null), 4000);
        }
      } catch (err) {
        console.warn('Decline job note:', err.message);
      }
    }
  };

  const pendingCount = jobRequests.filter(r => r.status === 'pending').length;

  const weeklyEarnings = dashboardData?.earnings?.chartData || [
    { day: 'Mon', amount: '₹0', val: 0 },
    { day: 'Tue', amount: '₹0', val: 0 },
    { day: 'Wed', amount: '₹0', val: 0 },
    { day: 'Thu', amount: '₹0', val: 0 },
    { day: 'Fri', amount: '₹0', val: 0 },
    { day: 'Sat', amount: '₹0', val: 0 },
    { day: 'Sun', amount: '₹0', val: 0 }
  ];

  const workerInfo = {
    name: dashboardData?.worker?.name || currentUser?.name || "Worker",
    avatar: dashboardData?.worker?.profilePictureUrl || currentUser?.profilePictureUrl || currentUser?.avatarUrl || null,
    profession: dashboardData?.worker?.profession || currentUser?.profession || "Professional",
    location: dashboardData?.worker?.location || "Local Area",
    rating: dashboardData?.reviews?.averageRating?.toFixed(1) || 0.0,
    reviews: dashboardData?.reviews?.totalReviews || 0,
    isVerified: dashboardData?.worker?.verificationStatus === 'approved' || currentUser?.isVerified,
  };

  return (
    <div className="dashboard-container">
      {/* Action feedback alert */}
      {actionFeedback && (
        <div style={{ backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', fontWeight: '500' }}>
          ✓ {actionFeedback}
        </div>
      )}

      {/* SECTION 1: Welcome Banner Card */}
      <div className="dash-banner-card">
        <div className="dash-banner-left">
          {workerInfo.avatar && !workerInfo.avatar.includes('testimonial-user2') ? (
            <img 
              src={workerInfo.avatar} 
              alt={workerInfo.name} 
              className="dash-banner-avatar" 
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          ) : (
            <div className="dash-banner-avatar-initials">
              {(workerInfo.name?.trim()?.[0] || 'W').toUpperCase()}
            </div>
          )}
          <div className="dash-banner-details">
            <h1 className="dash-greeting-title">
              Good Morning, {workerInfo.name} 👋
            </h1>
            <p className="dash-greeting-sub">{workerInfo.profession} &bull;</p>
            <div className="dash-banner-meta-row">
              <span className="meta-badge-item">
                📍 {workerInfo.location}
              </span>
              <span className="meta-badge-item">
                ⭐ {workerInfo.rating} ({workerInfo.reviews} reviews)
              </span>
              <span className={`meta-badge-item ${workerInfo.isVerified ? 'verified' : ''}`}>
                🛡️ {workerInfo.isVerified ? 'Verified Worker' : 'Pending Verification'}
              </span>
            </div>
          </div>
        </div>

        {/* Quote Card on Right */}
        <div className="dash-quote-card">
          <span className="quote-mark">“</span>
          <p className="quote-text">Small steps every day lead to big success.</p>
          <div className="quote-sprout-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 20h10" />
              <path d="M10 20c0-5 2-8 2-8s2 3 2 8" />
              <path d="M12 12c-3-2-6-1-7 2 2 1 5 1 7-2z" />
              <path d="M12 10c3-2 6-1 7 2-2 1-5 1-7-2z" />
            </svg>
          </div>
        </div>
      </div>

      {/* SECTION 2: 4 Key Metric Cards Row */}
      <div className="dash-metrics-grid">
        {/* Card 1: Assigned Jobs */}
        <div className="metric-card" onClick={() => onNavigate('/worker/my-jobs')}>
          <div className="metric-left">
            <div className="metric-icon-box blue">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
              </svg>
            </div>
            <div className="metric-content">
              <span className="metric-title">Assigned Jobs</span>
              <span className="metric-value">{dashboardData?.stats?.assignedJobs || 0}</span>
              <span className="metric-sub">{dashboardData?.stats?.inProgressJobs ? `${dashboardData.stats.inProgressJobs} in progress` : '0 pending • 0 ongoing'}</span>
            </div>
          </div>
          <svg className="metric-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </div>

        {/* Card 2: Upcoming Jobs */}
        <div className="metric-card" onClick={() => onNavigate('/worker/schedule')}>
          <div className="metric-left">
            <div className="metric-icon-box green">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
            <div className="metric-content">
              <span className="metric-title">Available Jobs</span>
              <span className="metric-value">{jobRequests.length}</span>
              <span className="metric-sub">Open opportunities</span>
            </div>
          </div>
          <svg className="metric-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </div>

        {/* Card 3: This Month Earnings */}
        <div className="metric-card" onClick={() => onNavigate('/worker/earnings')}>
          <div className="metric-left">
            <div className="metric-icon-box purple">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
            <div className="metric-content">
              <span className="metric-title">Available to Withdraw</span>
              <span className="metric-value">{dashboardData?.earnings?.availableBalance != null ? `₹ ${dashboardData.earnings.availableBalance.toLocaleString()}` : '₹ 0'}</span>
              <span className="metric-sub metric-trend">Earned This Month: ₹ {dashboardData?.earnings?.thisMonthEarnings?.toLocaleString() || '0'}</span>
            </div>
          </div>
          <svg className="metric-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </div>

        {/* Card 4: Average Rating */}
        <div className="metric-card" onClick={() => onNavigate('/worker/reviews')}>
          <div className="metric-left">
            <div className="metric-icon-box amber">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </div>
            <div className="metric-content">
              <span className="metric-title">Average Rating</span>
              <span className="metric-value">{workerInfo.rating}</span>
              <span className="metric-sub">Based on {workerInfo.reviews} reviews</span>
            </div>
          </div>
          <svg className="metric-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </div>
      </div>

      {/* SECTION 3: Middle Grid (New Job Requests & Today's Schedule) */}
      <div className="dash-middle-grid">
        {/* Left Card: New Job Requests */}
        <div className="dash-card">
          <div className="card-header-flex">
            <div className="card-title-group">
              <span className="card-title-text">New Job Requests</span>
              {pendingCount > 0 && (
                <span className="badge-green-pill">{pendingCount} new</span>
              )}
            </div>
            <button type="button" className="link-btn-text" onClick={() => onNavigate('/worker/jobs')}>
              View All
            </button>
          </div>

          <div className="requests-list">
            {jobRequests.length > 0 ? (
              jobRequests.map(req => (
                <div key={req.id} className="job-request-item">
                  <div className="job-req-left">
                    <div className={`job-req-icon-circle ${req.category === 'electrical' ? 'wrench' : req.category === 'plumbing' ? 'faucet' : 'paint'}`}>
                      {req.category === 'electrical' && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                        </svg>
                      )}
                      {req.category === 'plumbing' && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M6 12h12v3a6 6 0 0 1-6 6v0a6 6 0 0 1-6-6v-3z" />
                          <path d="M12 6v6" />
                        </svg>
                      )}
                      {req.category === 'painting' && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="4" y="3" width="16" height="7" rx="2" />
                          <path d="M20 7h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-9v6a2 2 0 0 1-2 2h0a2 2 0 0 1-2-2v-3" />
                        </svg>
                      )}
                    </div>
                    <div className="job-req-info">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span className="job-req-title">{req.title}</span>
                        {req.isDirectOffer && (
                          <span style={{ fontSize: '0.72rem', background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>
                            ⚡ Direct Opportunity
                          </span>
                        )}
                      </div>
                      <span className="job-req-location">📍 {req.location}</span>
                      <span className="job-req-time-price">📅 {req.time} • <strong>{req.price}</strong></span>
                    </div>
                  </div>

                  <div className="job-req-actions">
                    {req.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          className="btn-accept"
                          onClick={() => handleJobAction(req.id, 'accepted')}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="btn-reject"
                          onClick={() => handleJobAction(req.id, 'rejected')}
                        >
                          Reject
                        </button>
                      </>
                    ) : req.status === 'accepted' ? (
                      <span className="req-status-tag accepted">✓ Accepted</span>
                    ) : (
                      <span className="req-status-tag rejected">✕ Declined</span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ textAlign: 'center', padding: '36px 16px', color: '#64748b' }}>
                <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>📬</span>
                <strong style={{ display: 'block', color: '#334155', fontSize: '0.95rem', marginBottom: '4px' }}>No Pending Job Requests</strong>
                <span style={{ fontSize: '0.82rem' }}>When companies dispatch opportunities to you, they will appear here live.</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Card: Today's Schedule */}
        <div className="dash-card">
          <div className="card-header-flex">
            <div className="card-title-group">
              <svg className="card-title-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
              </svg>
              <span className="card-title-text">Today's Schedule</span>
            </div>
            <button type="button" className="link-btn-text" onClick={() => onNavigate('/worker/schedule')}>
              View Calendar
            </button>
          </div>

          <div className="schedule-timeline">
            {(!dashboardData?.myJobsList || dashboardData.myJobsList.filter(j => j.statusType === 'scheduled' || j.statusType === 'upcoming').length === 0) ? (
              <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>No jobs scheduled for today.</div>
            ) : (
              dashboardData.myJobsList.filter(j => j.statusType === 'scheduled' || j.statusType === 'upcoming').slice(0, 3).map((job, idx) => (
                <div key={job.id || idx} className="schedule-item">
                  <div className={`schedule-icon-bullet ${idx === 0 ? 'green' : idx === 1 ? 'blue' : 'orange'}`}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                  </div>
                  <div className="schedule-content">
                    <div className="schedule-details">
                      <span className="schedule-time">{job.dateTime || 'TBD'}</span>
                      <span className="schedule-job-title">{job.title}</span>
                      <span className="schedule-location">📍 {job.location}</span>
                    </div>
                    <span className={`badge-${job.statusType === 'scheduled' ? 'scheduled-gray' : 'upcoming-' + (idx === 0 ? 'green' : 'blue')}`}>
                      {job.statusType === 'scheduled' ? 'Scheduled' : 'Upcoming'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* SECTION 4: Bottom Grid (3 Columns) */}
      <div className="dash-bottom-grid">
        {/* Column 1: Earnings Overview */}
        <div className="dash-card">
          <div className="card-header-flex">
            <div className="card-title-group">
              <svg className="card-title-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
              <span className="card-title-text">Earnings Overview</span>
            </div>
            <select
              value={earningsFilter}
              onChange={(e) => setEarningsFilter(e.target.value)}
              style={{ fontSize: '12px', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '2px 6px', outline: 'none' }}
            >
              <option>This Month</option>
              <option>Last Month</option>
              <option>This Year</option>
            </select>
          </div>

          <div className="chart-metric-header">
            <span className="chart-big-price">
              {dashboardData?.earnings?.availableBalance != null 
                ? `₹ ${dashboardData.earnings.availableBalance.toLocaleString()}` 
                : '₹ 0'}
            </span>
            <span className="chart-trend-tag">Withdrawable Balance</span>
          </div>

          {/* Interactive SVG Bar Chart */}
          <div className="bars-container">
            {weeklyEarnings.map((item, idx) => (
              <div key={idx} className="bar-col">
                <span className="bar-tooltip">{item.amount}</span>
                <div className="bar-fill-wrap">
                  <div className="bar-fill" style={{ height: `${item.val}%` }} />
                </div>
                <span className="bar-day-label">{item.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Column 2: Quick Actions */}
        <div className="dash-card">
          <div className="card-header-flex">
            <div className="card-title-group">
              <svg className="card-title-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              <span className="card-title-text">Quick Actions</span>
            </div>
          </div>

          <div className="quick-actions-grid">
            {/* Action 1 */}
            <div className="quick-action-btn" onClick={() => onNavigate('/worker/my-jobs')}>
              <div className="action-btn-left">
                <div className="action-icon-box green">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="7" width="20" height="14" rx="2" />
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                  </svg>
                </div>
                <span className="action-btn-title">View My Jobs</span>
              </div>
              <svg className="action-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>

            {/* Action 2 */}
            <div className="quick-action-btn" onClick={() => onNavigate('/worker/availability')}>
              <div className="action-btn-left">
                <div className="action-icon-box purple">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                  </svg>
                </div>
                <span className="action-btn-title">Update Availability</span>
              </div>
              <svg className="action-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>

            {/* Action 3 */}
            <div className="quick-action-btn" onClick={() => onNavigate('/worker/earnings')}>
              <div className="action-btn-left">
                <div className="action-icon-box pink">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="1" x2="12" y2="23" />
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </div>
                <span className="action-btn-title">Check Earnings</span>
              </div>
              <svg className="action-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>

            {/* Action 4 */}
            <div className="quick-action-btn" onClick={() => onNavigate('/worker/profile')}>
              <div className="action-btn-left">
                <div className="action-icon-box orange">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <span className="action-btn-title">View Profile</span>
              </div>
              <svg className="action-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>
          </div>
        </div>

        {/* Column 3: Recent Notifications */}
        <div className="dash-card">
          <div className="card-header-flex">
            <div className="card-title-group">
              <svg className="card-title-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span className="card-title-text">Recent Notifications</span>
            </div>
            <button type="button" className="link-btn-text" onClick={() => onNavigate('/worker/notifications')}>
              View All
            </button>
          </div>

          <div className="notifs-list">
            {notificationsList.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>No recent notifications.</div>
            ) : (
              notificationsList.slice(0, 4).map((notif, idx) => (
                <div key={notif.id || idx} className="notif-item">
                  <div className="notif-left">
                    <div className={`notif-icon-circle ${notif.type === 'job_completed' ? 'green' : notif.type === 'payment' ? 'blue' : notif.type === 'review' ? 'amber' : 'purple'}`}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                    </div>
                    <div className="notif-text-col">
                      <span className="notif-title">{notif.title}</span>
                      <span className="notif-desc">{notif.message}</span>
                    </div>
                  </div>
                  <span className="notif-time">{notif.timeAgo || 'Just now'}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="dash-footer">
        <div>
          <span className="footer-brand">Karmika</span> &bull; Empowering Local Talent &bull; Building Stronger Communities
        </div>
        <a className="footer-support-link" onClick={() => onNavigate('/worker/help-support')}>
          🎧 Need help? Contact Support
        </a>
      </footer>
    </div>
  );
}
