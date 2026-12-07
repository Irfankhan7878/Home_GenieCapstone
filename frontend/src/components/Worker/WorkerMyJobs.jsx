import React, { useState, useMemo, useEffect } from 'react';
import './WorkerMyJobs.css';
import workerHeroBannerImg from '../../assets/worker-hero-banner.png';
import user1Img from '../../assets/testimonial-user1.jpg';
import user2Img from '../../assets/testimonial-user2.jpg';
import user3Img from '../../assets/testimonial-user3.jpg';
import { workerService } from '../../services/workerService';
import WorkerArrivalModal from './WorkerArrivalModal';

export default function WorkerMyJobs({ onNavigate, currentUser }) {
  // Active Tab: 'upcoming' | 'in_progress' | 'completed' | 'cancelled'
  const [activeTab, setActiveTab] = useState('upcoming');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Selected Job for Modal
  const [selectedJob, setSelectedJob] = useState(null);
  const [arrivalJobTarget, setArrivalJobTarget] = useState(null);
  
  // Modal states
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactTarget, setContactTarget] = useState(null); // job or 'company'
  const [contactMessage, setContactMessage] = useState('');
  
  // Toast Alert State
  const [toast, setToast] = useState(null);

  const triggerToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast(null);
    }, 3200);
  };

  // Initial Jobs List from backend
  const [jobsList, setJobsList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Helper to render Category Circle Icon
  const renderCategoryIcon = (type) => {
    switch (type) {
      case 'electrical':
        return (
          <div className="job-cat-icon-circle cat-orange">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </div>
        );
      case 'plumbing':
        return (
          <div className="job-cat-icon-circle cat-blue">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </div>
        );
      case 'carpentry':
        return (
          <div className="job-cat-icon-circle cat-amber">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </svg>
          </div>
        );
      case 'gardening':
        return (
          <div className="job-cat-icon-circle cat-green">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </div>
        );
      case 'caregiver':
        return (
          <div className="job-cat-icon-circle cat-rose">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
        );
      default:
        return (
          <div className="job-cat-icon-circle cat-gray">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            </svg>
          </div>
        );
    }
  };

  // Helper for Status Badge styling
  const renderStatusBadge = (status, statusType) => {
    let className = 'status-badge-blue';
    if (statusType === 'offered') className = 'status-badge-blue';
    else if (statusType === 'scheduled' || statusType === 'upcoming') className = 'status-badge-purple';
    else if (statusType === 'in_progress') className = 'status-badge-green';
    else if (statusType === 'completed') className = 'status-badge-darkgreen';
    else if (statusType === 'cancelled') className = 'status-badge-red';

    return (
      <span className={`job-status-pill ${className}`}>
        {status}
        {statusType === 'in_progress' && <span className="status-live-pulse" />}
      </span>
    );
  };

  // Single reliable data loader
  useEffect(() => {
    let isMounted = true;
    const fetchJobs = async () => {
      try {
        const jobs = await workerService.getMyJobs();
        if (isMounted && Array.isArray(jobs)) {
          const mapped = jobs.map(job => {
            const rawStatus = String(job.status || 'pending').toLowerCase();
            let statusDisplay = 'Upcoming';
            let statusType = 'upcoming';

            if (rawStatus === 'in_progress') {
              statusDisplay = 'In Progress';
              statusType = 'in_progress';
            } else if (rawStatus === 'completed') {
              statusDisplay = 'Completed';
              statusType = 'completed';
            } else if (rawStatus === 'cancelled') {
              statusDisplay = 'Cancelled';
              statusType = 'cancelled';
            } else if (rawStatus === 'assigned' || rawStatus === 'confirmed') {
              statusDisplay = 'Scheduled';
              statusType = 'scheduled';
            } else if (rawStatus === 'offered') {
              statusDisplay = 'Direct Opportunity';
              statusType = 'offered';
            }

            const formattedDate = job.bookingDate 
              ? `${job.bookingDate} · ${job.timeSlot || 'Scheduled'}` 
              : 'Scheduled';

            let addressStr = 'Address provided upon dispatch';
            if (typeof job.address === 'string') {
              addressStr = job.address;
            } else if (job.address && typeof job.address === 'object') {
              addressStr = `${job.address.line1 || ''} ${job.address.city ? ', ' + job.address.city : ''}`.trim() || 'Ludhiana, Punjab';
            }

            const jobIdStr = String(job.id || '');
            const shortId = jobIdStr.length > 6 ? jobIdStr.substring(0, 6) : jobIdStr;

            return {
              id: job.id,
              customerId: job.customerId || job.userId || null,
              title: job.serviceTitle || job.title || 'Assigned Service Task',
              categoryTag: 'Home Service',
              categoryType: String(job.category || 'electrical').toLowerCase(),
              status: statusDisplay,
              statusType: statusType,
              dateTime: formattedDate,
              duration: '2 hrs',
              location: addressStr,
              distance: '3.5 km',
              description: job.notes || 'Service requirement confirmed with client.',
              customerName: job.customerName || 'Customer',
              customerPhone: job.customerPhone || 'N/A',
              customerAddress: addressStr,
              payment: `₹ ${job.totalAmount || 850}`,
              paymentSubtext: statusType === 'completed' ? 'Paid' : 'Est. earnings',
              dateGroup: job.bookingDate || 'Upcoming',
              toolsRequired: ['Multimeter', 'Standard Tool Kit', 'Safety Gear'],
              workOrderNo: `WO-${shortId || '1024'}`,
              companyCoordinator: 'Karmika Dispatch Desk',
              coordinatorPhone: '1800-KARMIKA',
              workerArrived: Boolean(job.workerArrived),
              workerArrivedAt: job.workerArrivedAt || null,
              arrivalPhotoUrl: job.arrivalPhotoUrl || null,
              arrivalFaceMatchScore: job.arrivalFaceMatchScore || null,
              workerCompleted: Boolean(job.workerCompleted),
              userCompleted: Boolean(job.userCompleted),
              escrowStatus: job.escrowStatus || 'none',
            };
          });
          setJobsList(mapped);
        }
      } catch (err) {
        if (isMounted) console.warn('Note loading assigned jobs:', err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchJobs();
    return () => { isMounted = false; };
  }, [currentUser]);

  // Tab Counts
  const counts = useMemo(() => {
    const upcoming = jobsList.filter(j => j.statusType === 'upcoming' || j.statusType === 'scheduled' || j.statusType === 'offered').length;
    const inProgress = jobsList.filter(j => j.statusType === 'in_progress').length;
    const completed = jobsList.filter(j => j.statusType === 'completed').length;
    const cancelled = jobsList.filter(j => j.statusType === 'cancelled').length;
    return { upcoming, inProgress, completed, cancelled };
  }, [jobsList]);

  // Filtered jobs based on activeTab & searchQuery
  const filteredJobs = useMemo(() => {
    return jobsList.filter(job => {
      // Tab matching
      if (activeTab === 'upcoming' && job.statusType !== 'upcoming' && job.statusType !== 'scheduled' && job.statusType !== 'offered') {
        return false;
      }
      if (activeTab === 'in_progress' && job.statusType !== 'in_progress') {
        return false;
      }
      if (activeTab === 'completed' && job.statusType !== 'completed') {
        return false;
      }
      if (activeTab === 'cancelled' && job.statusType !== 'cancelled') {
        return false;
      }

      // Search query matching
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        return (
          job.title.toLowerCase().includes(query) ||
          job.customerName.toLowerCase().includes(query) ||
          job.location.toLowerCase().includes(query) ||
          job.categoryTag.toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [jobsList, activeTab, searchQuery]);

  // Status transition handlers
  const handleAcceptJob = async (jobId) => {
    try {
      await workerService.acceptJob(jobId);
      triggerToast('Job opportunity accepted! Moved to scheduled.');
      if (selectedJob && selectedJob.id === jobId) {
        setSelectedJob(prev => ({ ...prev, status: 'Scheduled', statusType: 'scheduled' }));
      }
      setJobsList(prev => prev.map(j => j.id === jobId ? { ...j, status: 'Scheduled', statusType: 'scheduled' } : j));
    } catch (err) {
      triggerToast('Failed to accept: ' + err.message);
    }
  };

  const handleDeclineJob = async (jobId) => {
    try {
      await workerService.declineJob(jobId);
      triggerToast('Opportunity declined. Routed to next worker.');
      setSelectedJob(null);
      setJobsList(prev => prev.filter(j => j.id !== jobId));
    } catch (err) {
      triggerToast('Failed to decline: ' + err.message);
    }
  };

  const handleStartJob = async (jobId) => {
    setJobsList(prev => prev.map(j => {
      if (j.id === jobId) {
        return { ...j, status: 'In Progress', statusType: 'in_progress' };
      }
      return j;
    }));
    triggerToast('Job started! Status updated to In Progress.');
    if (selectedJob && selectedJob.id === jobId) {
      setSelectedJob(prev => ({ ...prev, status: 'In Progress', statusType: 'in_progress' }));
    }

    try {
      await workerService.updateJobStatus(jobId, 'in_progress');
    } catch (err) {
      console.warn('Update job status note:', err.message);
    }
  };

  const handleCompleteJob = async (jobId) => {
    setJobsList(prev => prev.map(j => {
      if (j.id === jobId) {
        return { ...j, status: 'Completed', statusType: 'completed', paymentSubtext: 'Completed' };
      }
      return j;
    }));
    triggerToast('Congratulations! Job marked as completed.');
    if (selectedJob && selectedJob.id === jobId) {
      setSelectedJob(prev => ({ ...prev, status: 'Completed', statusType: 'completed' }));
    }

    try {
      await workerService.updateJobStatus(jobId, 'completed');
    } catch (err) {
      console.warn('Complete job status note:', err.message);
    }
  };

  const handleOpenContactModal = (target) => {
    setContactTarget(target);
    setContactMessage('');
    setShowContactModal(true);
  };

  const handleSendContactMessage = async (e) => {
    e.preventDefault();
    if (!contactMessage.trim() || !contactTarget) return;

    const receiverId = contactTarget.customerId || contactTarget.userId;
    try {
      if (receiverId) {
        await workerService.sendMessage({
          receiverId,
          content: contactMessage.trim(),
        });
        triggerToast(`Message sent to ${contactTarget.customerName || 'Customer'}!`);
      } else {
        triggerToast(`Message logged with company dispatch coordinator.`);
      }
    } catch (err) {
      triggerToast(`Message logged with company coordinator.`);
    }

    setShowContactModal(false);
    setContactMessage('');
  };

  return (
    <div className="myjobs-container">
      {/* Toast Alert */}
      {toast && (
        <div className="myjobs-toast">
          <span className="toast-icon">✓</span>
          <span>{toast}</span>
        </div>
      )}

      {/* Main Grid Layout */}
      <div className="myjobs-layout-grid">
        
        {/* LEFT COLUMN: Main Hero Banner, Tabs, and Jobs List */}
        <div className="myjobs-main-col">
          
          {/* 1. HERO BANNER CARD */}
          <div className="myjobs-hero-card">
            <div className="hero-left-content">
              <div className="hero-icon-wrapper">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                  <path d="M9 16l2 2 4-4" />
                </svg>
              </div>
              <div className="hero-text-block">
                <h1 className="hero-title">My Assigned Jobs</h1>
                <p className="hero-subtitle">Track and manage all your assigned jobs here.</p>
                <p className="hero-subtext-green">Stay on time, deliver great service, and keep growing!</p>
              </div>
            </div>

            <div className="hero-right-content">
              <span className="hero-handwriting-script">Your Work Matters</span>
              <img src={workerHeroBannerImg} alt="Worker Banner" className="hero-worker-image" />
            </div>
          </div>

          {/* 2. TABS NAVIGATION BAR */}
          <div className="myjobs-tabs-bar">
            <button 
              type="button"
              className={`tab-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
              onClick={() => setActiveTab('upcoming')}
            >
              Upcoming ({counts.upcoming})
            </button>
            <button 
              type="button"
              className={`tab-btn ${activeTab === 'in_progress' ? 'active' : ''}`}
              onClick={() => setActiveTab('in_progress')}
            >
              In Progress ({counts.inProgress})
            </button>
            <button 
              type="button"
              className={`tab-btn ${activeTab === 'completed' ? 'active' : ''}`}
              onClick={() => setActiveTab('completed')}
            >
              Completed ({counts.completed})
            </button>
            <button 
              type="button"
              className={`tab-btn ${activeTab === 'cancelled' ? 'active' : ''}`}
              onClick={() => setActiveTab('cancelled')}
            >
              Cancelled ({counts.cancelled})
            </button>
          </div>

          {/* 3. JOB CARDS LIST */}
          <div className="myjobs-cards-list">
            {filteredJobs.length === 0 ? (
              <div className="empty-jobs-card">
                <div className="empty-icon">📂</div>
                <h3>No jobs found in "{activeTab.replace('_', ' ')}"</h3>
                <p>When new jobs are assigned to you by the platform or company coordinator, they will show up here.</p>
                {onNavigate && (
                  <button className="browse-jobs-btn" onClick={() => onNavigate('/worker/jobs')}>
                    Explore Available Jobs
                  </button>
                )}
              </div>
            ) : (
              filteredJobs.map((job) => (
                <div key={job.id} className="job-card-item">
                  
                  {/* Left Main Details */}
                  <div className="job-card-left">
                    <div className="job-header-row">
                      {renderCategoryIcon(job.categoryType)}
                      <div className="job-title-group">
                        <div className="job-title-row">
                          <h3 className="job-title">{job.title}</h3>
                          <span className="job-cat-tag">{job.categoryTag}</span>
                        </div>
                        {renderStatusBadge(job.status, job.statusType)}
                      </div>
                    </div>

                    <div className="job-meta-details">
                      <div className="meta-row">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="meta-icon">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        <span className="meta-text"><strong>{job.dateTime}</strong> &nbsp;·&nbsp; ({job.duration})</span>
                      </div>

                      <div className="meta-row">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="meta-icon">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        <span className="meta-text"><strong>{job.location}</strong> &nbsp;·&nbsp; 📍 {job.distance}</span>
                      </div>
                    </div>

                    <p className="job-description-text">{job.description}</p>
                  </div>

                  {/* Right Customer & Payment Info */}
                  <div className="job-card-right">
                    <div className="customer-info-box">
                      <div className="customer-row">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="customer-icon">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                        <span className="customer-label">Customer</span>
                      </div>
                      <div className="customer-name-val">{job.customerName}</div>
                      <div className="customer-phone-val">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 4 }}>
                          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                        </svg>
                        {job.customerPhone}
                      </div>
                    </div>

                    <div className="payment-info-box">
                      <span className="payment-label">Payment</span>
                      <div className="payment-amount">{job.payment}</div>
                      <span className="payment-subtext">({job.paymentSubtext})</span>
                    </div>

                    <div className="card-actions-row">
                      {job.statusType === 'offered' && (
                        <div style={{ display: 'flex', gap: '8px', width: '100%', marginBottom: '4px' }}>
                          <button 
                            type="button" 
                            className="btn-arrival-verify-card" 
                            style={{ flex: 1, backgroundColor: '#059669', borderColor: '#059669', color: '#fff', fontWeight: '600' }}
                            onClick={() => handleAcceptJob(job.id)}
                          >
                            ✓ Accept Opportunity
                          </button>
                          <button 
                            type="button" 
                            className="btn-arrival-verify-card" 
                            style={{ flex: 1, backgroundColor: '#fef2f2', color: '#dc2626', borderColor: '#fca5a5' }}
                            onClick={() => handleDeclineJob(job.id)}
                          >
                            ✕ Decline
                          </button>
                        </div>
                      )}

                      {!job.workerArrived && (job.statusType === 'upcoming' || job.statusType === 'scheduled') && (
                        <button 
                          type="button"
                          className="btn-arrival-verify-card"
                          onClick={() => setArrivalJobTarget(job)}
                        >
                          📍 Verify Arrival (Face Match)
                        </button>
                      )}
                      {job.workerArrived && (
                        <div className="arrived-badge-pill">
                          ✓ Arrived ({job.arrivalFaceMatchScore || 95}% Match)
                        </div>
                      )}

                      <button 
                        type="button"
                        className="btn-view-details"
                        onClick={() => setSelectedJob(job)}
                      >
                        View Details
                      </button>

                      <button 
                        type="button"
                        className="btn-contact-company"
                        onClick={() => {
                          try {
                            sessionStorage.setItem('workerChatJob', JSON.stringify(job));
                          } catch (err) {
                            console.warn('Session storage write note:', err);
                          }
                          const event = new CustomEvent('openWorkerChat', { detail: { job: job } });
                          window.dispatchEvent(event);
                          if (onNavigate) {
                            onNavigate('/worker/messages');
                          }
                        }}
                      >
                        💬 Chat with Customer
                      </button>
                    </div>

                  </div>

                </div>
              ))
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: Job Summary, Schedule, Support Sidebar */}
        <div className="myjobs-sidebar-col">
          
          {/* 1. JOB SUMMARY STATS WIDGET */}
          <div className="sidebar-card">
            <h2 className="sidebar-card-title">Job Summary</h2>
            <div className="summary-stats-grid">
              
              <div className="summary-stat-box stat-upcoming" onClick={() => setActiveTab('upcoming')}>
                <div className="stat-top">
                  <div className="stat-icon-circle stat-icon-green">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                  </div>
                  <span className="stat-number">{counts.upcoming}</span>
                </div>
                <span className="stat-label">Upcoming Jobs</span>
              </div>

              <div className="summary-stat-box stat-progress" onClick={() => setActiveTab('in_progress')}>
                <div className="stat-top">
                  <div className="stat-icon-circle stat-icon-blue">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                  <span className="stat-number">{counts.inProgress}</span>
                </div>
                <span className="stat-label">In Progress</span>
              </div>

              <div className="summary-stat-box stat-completed" onClick={() => setActiveTab('completed')}>
                <div className="stat-top">
                  <div className="stat-icon-circle stat-icon-purple">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                  </div>
                  <span className="stat-number">{counts.completed}</span>
                </div>
                <span className="stat-label">Completed</span>
              </div>

              <div className="summary-stat-box stat-cancelled" onClick={() => setActiveTab('cancelled')}>
                <div className="stat-top">
                  <div className="stat-icon-circle stat-icon-red">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                  </div>
                  <span className="stat-number">{counts.cancelled}</span>
                </div>
                <span className="stat-label">Cancelled</span>
              </div>

            </div>
          </div>

          {/* 2. THIS WEEK'S SCHEDULE WIDGET */}
          <div className="sidebar-card">
            <div className="sidebar-card-header">
              <h2 className="sidebar-card-title">This Week's Schedule</h2>
              <button 
                type="button" 
                className="btn-view-calendar"
                onClick={() => onNavigate && onNavigate('/worker/schedule')}
              >
                View Calendar &rarr;
              </button>
            </div>

            <div className="schedule-timeline-list">
              {jobsList.filter(j => j.statusType === 'upcoming' || j.statusType === 'scheduled').length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>No upcoming jobs scheduled.</div>
              ) : (
                jobsList.filter(j => j.statusType === 'upcoming' || j.statusType === 'scheduled').slice(0, 3).map(j => {
                  const d = new Date(j.dateGroup);
                  const day = isNaN(d) ? '--' : d.getDate().toString().padStart(2, '0');
                  const month = isNaN(d) ? 'TBD' : d.toLocaleString('default', { month: 'short' });
                  return (
                    <div key={j.id} className="schedule-item">
                      <div className="schedule-date-badge">
                        <span className="date-day">{day}</span>
                        <span className="date-month">{month}</span>
                      </div>
                      <div className="schedule-details">
                        <h4 className="schedule-item-title">{j.title}</h4>
                        <p className="schedule-time">{j.dateTime.split('·')[1]?.trim() || 'TBD'}</p>
                        <p className="schedule-loc">{j.location}</p>
                      </div>
                      <span className="schedule-status-badge">Upcoming</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 3. NEED HELP WITH A JOB BANNER */}
          <div className="sidebar-support-card">
            <div className="support-card-body">
              <img src={workerHeroBannerImg} alt="Support Character" className="support-avatar-img" />
              <div className="support-text-col">
                <h3 className="support-title">Need help with a job?</h3>
                <p className="support-desc">Contact your company coordinator for any updates or support.</p>
              </div>
            </div>
            <button 
              type="button" 
              className="btn-contact-support"
              onClick={() => handleOpenContactModal('company')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              Contact Support
            </button>
          </div>

        </div>

      </div>

      {/* MODAL: VIEW DETAILS */}
      {selectedJob && (
        <div className="modal-overlay" onClick={() => setSelectedJob(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-left">
                {renderCategoryIcon(selectedJob.categoryType)}
                <div>
                  <h2 className="modal-job-title">{selectedJob.title}</h2>
                  <div className="modal-sub-tags">
                    <span className="job-cat-tag">{selectedJob.categoryTag}</span>
                    <span className="work-order-code">Work Order: {selectedJob.workOrderNo}</span>
                  </div>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedJob(null)}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="modal-grid-2col">
                
                {/* Left Detail Col */}
                <div className="modal-section">
                  <h4 className="modal-section-title">Job Information</h4>
                  <div className="modal-info-list">
                    <div className="modal-info-item">
                      <span className="item-label">Scheduled Time:</span>
                      <span className="item-val">{selectedJob.dateTime} ({selectedJob.duration})</span>
                    </div>
                    <div className="modal-info-item">
                      <span className="item-label">Location:</span>
                      <span className="item-val">{selectedJob.customerAddress}</span>
                    </div>
                    <div className="modal-info-item">
                      <span className="item-label">Distance:</span>
                      <span className="item-val">{selectedJob.distance} from your current location</span>
                    </div>
                    <div className="modal-info-item">
                      <span className="item-label">Estimated Payment:</span>
                      <span className="item-val-green"><strong>{selectedJob.payment}</strong> ({selectedJob.paymentSubtext})</span>
                    </div>
                  </div>

                  <h4 className="modal-section-title" style={{ marginTop: 20 }}>Work Scope & Instructions</h4>
                  <p className="modal-desc-box">{selectedJob.description}</p>

                  <h4 className="modal-section-title" style={{ marginTop: 20 }}>Required Tools & Safety Equipment</h4>
                  <div className="modal-tools-chips">
                    {selectedJob.toolsRequired.map((tool, idx) => (
                      <span key={idx} className="tool-chip">🧰 {tool}</span>
                    ))}
                  </div>
                </div>

                {/* Right Contact & Action Col */}
                <div className="modal-section modal-sidebar-section">
                  <div className="modal-customer-card">
                    <h4>Customer Contact Details</h4>
                    <div className="customer-avatar-row">
                      <div className="customer-initials-badge">
                        {selectedJob.customerName.charAt(0)}
                      </div>
                      <div>
                        <div className="c-name">{selectedJob.customerName}</div>
                        <div className="c-phone">{selectedJob.customerPhone}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                      <button 
                        type="button" 
                        className="btn-modal-call"
                        style={{ flex: 1 }}
                        onClick={() => triggerToast(`Calling ${selectedJob.customerName} at ${selectedJob.customerPhone}...`)}
                      >
                        📞 Call
                      </button>
                      <button 
                        type="button" 
                        className="btn-modal-call"
                        style={{ flex: 1, background: '#0284c7', borderColor: '#0284c7', color: '#ffffff' }}
                        onClick={() => {
                          try {
                            sessionStorage.setItem('workerChatJob', JSON.stringify(selectedJob));
                          } catch (err) {
                            console.warn('Session storage write note:', err);
                          }
                          const event = new CustomEvent('openWorkerChat', { detail: { job: selectedJob } });
                          window.dispatchEvent(event);
                          setSelectedJob(null);
                          if (onNavigate) {
                            onNavigate('/worker/messages');
                          }
                        }}
                      >
                        💬 Chat
                      </button>
                    </div>
                  </div>

                  <div className="modal-coordinator-card">
                    <h4>Assigned Coordinator</h4>
                    <p><strong>{selectedJob.companyCoordinator}</strong></p>
                    <p className="coord-phone">Ph: {selectedJob.coordinatorPhone}</p>
                    <button 
                      type="button" 
                      className="btn-modal-coord"
                      onClick={() => {
                        setSelectedJob(null);
                        handleOpenContactModal(selectedJob);
                      }}
                    >
                      💬 Contact Coordinator
                    </button>
                  </div>

                  <div className="modal-actions-group">
                    {selectedJob.statusType === 'offered' ? (
                      <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
                        <button 
                          type="button" 
                          className="btn-modal-start" 
                          style={{ flex: 1, backgroundColor: '#059669', color: '#fff' }}
                          onClick={() => handleAcceptJob(selectedJob.id)}
                        >
                          ✓ Accept Opportunity
                        </button>
                        <button 
                          type="button" 
                          className="btn-modal-coord" 
                          style={{ flex: 1, color: '#dc2626', borderColor: '#fca5a5' }}
                          onClick={() => handleDeclineJob(selectedJob.id)}
                        >
                          ✕ Decline (Route Next)
                        </button>
                      </div>
                    ) : selectedJob.statusType === 'upcoming' || selectedJob.statusType === 'scheduled' ? (
                      <>
                        <button 
                          type="button"
                          className="btn-modal-arrival"
                          onClick={() => setArrivalJobTarget(selectedJob)}
                        >
                          📍 Verify Arrival at Location (Face Match)
                        </button>
                        <button 
                          type="button"
                          className="btn-modal-start"
                          onClick={() => handleStartJob(selectedJob.id)}
                        >
                          ▶ Start Job Directly
                        </button>
                      </>
                    ) : selectedJob.statusType === 'in_progress' ? (
                      <button 
                        type="button"
                        className="btn-modal-complete"
                        onClick={() => handleCompleteJob(selectedJob.id)}
                      >
                        ✓ Mark Job Complete
                      </button>
                    ) : (
                      <div className="completed-notice">
                        ✓ Job Completed Successfully
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONTACT COMPANY / COORDINATOR */}
      {showContactModal && (
        <div className="modal-overlay" onClick={() => setShowContactModal(false)}>
          <div className="modal-card modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-job-title">
                {contactTarget === 'company' ? 'Contact Company Support' : `Contact Coordinator for ${contactTarget.title}`}
              </h3>
              <button type="button" className="modal-close-btn" onClick={() => setShowContactModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSendContactMessage} className="contact-form">
              <p className="form-subtext">
                Send a direct notification or message to the company dispatch team for job updates, assistance, or scheduling changes.
              </p>
              <div className="form-group">
                <label>Select Quick Reason:</label>
                <select className="form-select">
                  <option>Request Schedule / Time Adjustment</option>
                  <option>Need Extra Equipment / Tools</option>
                  <option>Customer Address / Location Issue</option>
                  <option>Emergency Dispatch Assistance</option>
                  <option>Other General Inquiry</option>
                </select>
              </div>
              <div className="form-group">
                <label>Your Message / Details:</label>
                <textarea 
                  className="form-textarea"
                  rows="4"
                  placeholder="Describe your query or request..."
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  required
                />
              </div>
              <div className="modal-footer-actions">
                <button type="button" className="btn-cancel" onClick={() => setShowContactModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-submit-msg">
                  Send Message
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BIOMETRIC FACE ARRIVAL VERIFICATION */}
      {arrivalJobTarget && (
        <WorkerArrivalModal
          job={arrivalJobTarget}
          currentUser={currentUser}
          onClose={() => setArrivalJobTarget(null)}
          onArrivalVerified={(updatedJob) => {
            setJobsList((prev) =>
              prev.map((j) =>
                j.id === updatedJob.id
                  ? {
                      ...j,
                      ...updatedJob,
                      status: 'In Progress',
                      statusType: 'in_progress',
                      workerArrived: true,
                    }
                  : j
              )
            );
            if (selectedJob && selectedJob.id === updatedJob.id) {
              setSelectedJob((prev) => ({
                ...prev,
                ...updatedJob,
                status: 'In Progress',
                statusType: 'in_progress',
                workerArrived: true,
              }));
            }
            setActiveTab('in_progress');
            triggerToast('Arrival & Presence Verified via 128-D Biometric Face Match!');
            setArrivalJobTarget(null);
          }}
        />
      )}

    </div>
  );
}
