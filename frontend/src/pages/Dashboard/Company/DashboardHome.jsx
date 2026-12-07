import { 
  Plus, 
  AlertTriangle, 
  FileText, 
  Clock, 
  Wrench, 
  CheckCircle, 
  Users, 
  MapPin, 
  MoreHorizontal,
  Zap,
  Droplet,
  Star,
  DollarSign
} from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { companyService } from '../../../services/companyService';
import dashboardBanner from '../../../assets/dashboard_banner.jpg';

const DashboardHome = ({ onNavigate, currentUser }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filtering states
  const [reqFilter, setReqFilter] = useState('All');
  const [workerFilter, setWorkerFilter] = useState('Available');

  const [loadingRequestId, setLoadingRequestId] = useState(null);
  const [actionAlert, setActionAlert] = useState(null);

  const fetchData = async (forceRefresh = false) => {
    try {
      if (!data) setLoading(true);
      const res = await companyService.getDashboard({ forceRefresh });
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSendRequest = async (requestId) => {
    try {
      setLoadingRequestId(requestId);
      await companyService.sendOpportunityRequest(requestId);
      setActionAlert('Automated job request sent to the fairest calculated worker! Status is now offered.');
      setTimeout(() => setActionAlert(null), 4000);
      await fetchData(true);
    } catch (err) {
      alert(err.message || 'Failed to send opportunity request');
    } finally {
      setLoadingRequestId(null);
    }
  };

  const handleReRoute = async (requestId) => {
    try {
      setLoadingRequestId(requestId);
      await companyService.reRouteRequest(requestId);
      setActionAlert('Job re-routed automatically to the next available worker.');
      setTimeout(() => setActionAlert(null), 4000);
      await fetchData(true);
    } catch (err) {
      alert(err.message || 'Failed to re-route opportunity');
    } finally {
      setLoadingRequestId(null);
    }
  };

  if (loading && !data) return <div className="p-8 text-center text-gray-500" style={{ padding: '48px', textAlign: 'center', color: '#64748b' }}>Loading cooperative dashboard...</div>;
  if (error && !data) return <div className="p-8 text-center text-red-500" style={{ padding: '48px', textAlign: 'center', color: '#ef4444' }}>Error loading dashboard: {error}</div>;
  if (!data) return null;

  const renderUrgencyBadge = (urgency) => {
    const isEmergency = urgency === 'Emergency' || urgency === 'Immediate' || urgency === 'Urgent';
    return (
      <span className={`urgency-badge ${isEmergency ? 'urgency-red' : 'urgency-green'}`}>
        {urgency}
      </span>
    );
  };

  const renderStatusBadge = (status) => {
    const s = (status || 'pending').toLowerCase();
    return (
      <span className={`status-badge status-${s}`}>
        {status || 'Pending'}
      </span>
    );
  };

  const renderEmergencyIcon = (iconName) => {
    if (iconName === 'zap') return <Zap size={16} className="emergency-icon-svg text-orange" />;
    if (iconName === 'droplet') return <Droplet size={16} className="emergency-icon-svg text-blue" />;
    return <AlertTriangle size={16} className="emergency-icon-svg text-red" />;
  };

  // Filter service requests
  const filteredRequests = (data.newServiceRequests || []).filter(req => {
    if (reqFilter === 'New') return req.status === 'pending';
    if (reqFilter === 'Emergency') return req.urgency?.toLowerCase() === 'emergency';
    if (reqFilter === 'Assigned') return req.status === 'assigned';
    return true;
  });

  const allReqsCount = (data.newServiceRequests || []).length;
  const newReqsCount = (data.newServiceRequests || []).filter(r => r.status === 'pending').length;
  const emergencyReqsCount = (data.newServiceRequests || []).filter(r => r.urgency?.toLowerCase() === 'emergency').length;
  const assignedReqsCount = (data.newServiceRequests || []).filter(r => r.status === 'assigned').length;

  // Filter workers
  const filteredWorkers = (data.workerAvailability || []).filter(w => {
    if (workerFilter === 'Available') return w.isAvailable === true;
    if (workerFilter === 'Busy') return w.isAvailable === false;
    if (workerFilter === 'Offline') return false; // Or based on real status if available
    return true;
  });

  const allWorkersCount = (data.workerAvailability || []).length;
  const availableWorkersCount = (data.workerAvailability || []).filter(w => w.isAvailable).length;
  const busyWorkersCount = (data.workerAvailability || []).filter(w => !w.isAvailable).length;
  const offlineWorkersCount = 0; // Update if offline status is tracked

  return (
    <div className="dashboard-scrollable-area">
      {/* Welcome Banner */}
      <section className="welcome-banner">
        <div className="welcome-content">
          <h1>Good Morning, {currentUser?.name || 'Company Name'} 👋</h1>
          <p>Manage incoming service requests and assign the right workers.</p>
          <div className="welcome-actions">
            <button className="btn-primary" onClick={() => onNavigate && onNavigate('serviceRequests', { filter: 'New' })}>
              <Plus size={18} />
              <span>View New Requests</span>
            </button>
            <button className="btn-danger-outline" onClick={() => onNavigate && onNavigate('serviceRequests', { filter: 'Emergency' })}>
              <AlertTriangle size={18} />
              <span>Emergency Requests</span>
            </button>
          </div>
        </div>
        <div className="welcome-image">
          <img src={dashboardBanner} alt="Workers Illustration" />
        </div>
      </section>

      {/* Stats Row */}
      <section className="stats-row">
        <div className="stat-card green-light">
          <div className="stat-icon-wrapper">
            <FileText size={20} className="text-green" />
          </div>
          <div className="stat-info">
            <span className="stat-label">New Requests</span>
            <div className="stat-value-row">
              <span className="stat-value">{data.stats.newRequests}</span>
            </div>
            <span className="stat-trend trend-green">Action Required</span>
          </div>
        </div>

        <div className="stat-card orange-light">
          <div className="stat-icon-wrapper">
            <Clock size={20} className="text-orange" />
          </div>
          <div className="stat-info">
            <span className="stat-label">Pending Assignment</span>
            <div className="stat-value-row">
              <span className="stat-value">{data.stats.pendingAssignment}</span>
            </div>
            <span className="stat-trend trend-orange">Needs attention</span>
          </div>
        </div>

        <div className="stat-card blue-light">
          <div className="stat-icon-wrapper">
            <Wrench size={20} className="text-blue" />
          </div>
          <div className="stat-info">
            <span className="stat-label">Active Services</span>
            <div className="stat-value-row">
              <span className="stat-value">{data.stats.activeServices}</span>
            </div>
            <span className="stat-trend trend-gray">In progress</span>
          </div>
        </div>

        <div className="stat-card green-light">
          <div className="stat-icon-wrapper">
            <CheckCircle size={20} className="text-green" />
          </div>
          <div className="stat-info">
            <span className="stat-label">Completed Services</span>
            <div className="stat-value-row">
              <span className="stat-value">{data.stats.completedServices}</span>
            </div>
            <span className="stat-trend trend-green">Overall</span>
          </div>
        </div>

        <div className="stat-card gray-light">
          <div className="stat-icon-wrapper">
            <Users size={20} className="text-blue" />
          </div>
          <div className="stat-info">
            <span className="stat-label">Available Workers</span>
            <div className="stat-value-row">
              <span className="stat-value">{data.stats.availableWorkers}</span>
            </div>
            <span className="stat-trend trend-gray">Ready for dispatch</span>
          </div>
        </div>
      </section>

      {actionAlert && (
        <div style={{ backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', fontWeight: '500' }}>
          ✓ {actionAlert}
        </div>
      )}

      <div className="dashboard-grid">
        <div className="grid-left-col">
          {/* New Service Requests */}
          <section className="card-panel">
            <div className="panel-header">
              <h2>New Service Requests</h2>
              <a href="#" className="view-all-link" onClick={(e) => { e.preventDefault(); onNavigate && onNavigate('serviceRequests'); }}>View All &rarr;</a>
            </div>
            
            <div className="table-filters">
              <button className={`filter-btn ${reqFilter === 'All' ? 'active' : ''}`} onClick={() => setReqFilter('All')}>All ({allReqsCount})</button>
              <button className={`filter-btn ${reqFilter === 'New' ? 'active' : ''}`} onClick={() => setReqFilter('New')}>New ({newReqsCount})</button>
              <button className={`filter-btn ${reqFilter === 'Emergency' ? 'active' : ''}`} onClick={() => setReqFilter('Emergency')}>Emergency ({emergencyReqsCount})</button>
              <button className={`filter-btn ${reqFilter === 'Assigned' ? 'active' : ''}`} onClick={() => setReqFilter('Assigned')}>Assigned ({assignedReqsCount})</button>
              
              <div className="filter-selects">
                <select className="table-select">
                  <option>All Services</option>
                </select>
                <select className="table-select">
                  <option>Today</option>
                </select>
              </div>
            </div>

            <div className="table-container">
              <table className="requests-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Service</th>
                    <th>Customer</th>
                    <th>Location</th>
                    <th>Requested</th>
                    <th>Urgency</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.length > 0 ? (
                    filteredRequests.map((req, idx) => (
                      <tr key={idx}>
                        <td className="col-id">{idx + 1} &nbsp;&nbsp;<span className="req-id">{req.requestNumber || req.id}</span></td>
                        <td>
                          <div className="service-cell">
                            {req.serviceCategory === 'plumbing' && <Droplet size={16} className="text-blue" />}
                            {req.serviceCategory === 'electrical' && <Zap size={16} className="text-orange" />}
                            {req.serviceCategory === 'cleaning' && <CheckCircle size={16} className="text-green" />}
                            {req.serviceCategory === 'carpentry' && <Wrench size={16} className="text-amber" />}
                            <span>{req.serviceTitle}</span>
                          </div>
                        </td>
                        <td className="col-customer">{req.customerName}</td>
                        <td>
                          <div className="location-cell">
                            <MapPin size={14} className="text-green" />
                            <div>
                              <span>{req.addressLabel || (req.address?.line1 ? `${req.address.line1}, ${req.address.city}` : 'Address not provided')}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="time-cell">
                            <span>{new Date(req.bookingDate).toLocaleDateString()}</span>
                            <span className="time">{req.timeSlot}</span>
                          </div>
                        </td>
                        <td>{renderUrgencyBadge(req.urgency)}</td>
                        <td>{renderStatusBadge(req.status)}</td>
                        <td>
                          <div className="action-buttons">
                            {req.status === 'pending' ? (
                              <button 
                                className="btn-primary-small" 
                                onClick={() => handleSendRequest(req.id)}
                                disabled={loadingRequestId === req.id}
                                title="Send automated request to the fairest calculated worker from backend"
                              >
                                {loadingRequestId === req.id ? 'Sending...' : '⚡ Send Automated Request'}
                              </button>
                            ) : req.status === 'offered' ? (
                              <button 
                                className="btn-outline-small" 
                                style={{ borderColor: '#6366f1', color: '#6366f1' }} 
                                onClick={() => handleReRoute(req.id)}
                                disabled={loadingRequestId === req.id}
                                title="Re-route to next fair worker"
                              >
                                {loadingRequestId === req.id ? '...' : 'Re-route'}
                              </button>
                            ) : (
                              <button className="btn-outline-small" onClick={(e) => { e.preventDefault(); onNavigate && onNavigate('serviceRequests'); }}>View</button>
                            )}
                            <button className="btn-icon" onClick={(e) => { e.preventDefault(); onNavigate && onNavigate('serviceRequests'); }}><MoreHorizontal size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '36px 16px', color: '#64748b' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '28px' }}>📋</span>
                          <strong style={{ color: '#334155', fontSize: '0.95rem' }}>No Service Requests Yet</strong>
                          <span style={{ fontSize: '0.82rem', maxWidth: '360px' }}>
                            When users book your company for services, their requests will appear here live in real-time.
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Worker Availability */}
          <section className="card-panel">
            <div className="panel-header">
              <h2>Worker Availability</h2>
              <a href="#" className="view-all-link" onClick={(e) => { e.preventDefault(); onNavigate && onNavigate('myWorkers'); }}>View All Workers &rarr;</a>
            </div>
            
            <div className="table-filters">
              <button className={`filter-btn ${workerFilter === 'All' ? 'active' : ''}`} onClick={() => setWorkerFilter('All')}>All ({allWorkersCount})</button>
              <button className={`filter-btn ${workerFilter === 'Available' ? 'active' : ''}`} onClick={() => setWorkerFilter('Available')}>Available ({availableWorkersCount})</button>
              <button className={`filter-btn ${workerFilter === 'Busy' ? 'active' : ''}`} onClick={() => setWorkerFilter('Busy')}>Busy ({busyWorkersCount})</button>
              <button className={`filter-btn ${workerFilter === 'Offline' ? 'active' : ''}`} onClick={() => setWorkerFilter('Offline')}>Offline ({offlineWorkersCount})</button>
            </div>

            <div className="workers-grid">
              {filteredWorkers.length > 0 ? (
                filteredWorkers.map((worker, idx) => (
                  <div key={idx} className="worker-card">
                    <div className="worker-header">
                      <div className="worker-avatar-placeholder" style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: '#64748b' }}>
                        {worker.name.charAt(0)}
                      </div>
                      <div className="worker-info">
                        <h4>{worker.name}</h4>
                        <p>{worker.profession}</p>
                        <div className="worker-rating">
                          {worker.rating > 0 ? (
                            <>
                              <Star size={12} fill="#f59e0b" color="#f59e0b" />
                              <span>{worker.rating}</span>
                            </>
                          ) : (
                            <span style={{ fontSize: '0.72rem', color: '#64748b', background: '#f1f5f9', padding: '1px 5px', borderRadius: '3px' }}>New</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className={`worker-status-pill ${worker.isAvailable ? 'status-available' : 'status-busy'}`}>
                      <span className="status-dot"></span>
                      {worker.isAvailable ? 'Available' : 'Busy'}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-gray-500 w-full">No workers found</div>
              )}
            </div>
          </section>
        </div>

        <div className="grid-right-col">
          {/* Emergency Requests */}
          <section className="card-panel emergency-panel">
            <div className="panel-header">
              <div className="emergency-title">
                <AlertTriangle size={18} className="text-red" />
                <h2>Emergency Requests</h2>
              </div>
              <a href="#" className="view-all-link" onClick={(e) => { e.preventDefault(); onNavigate && onNavigate('serviceRequests', { filter: 'Emergency' }); }}>View All &rarr;</a>
            </div>
            <p className="emergency-subtitle">{emergencyReqsCount} urgent service requests require attention.</p>
            
            <div className="emergency-list">
              {data.emergencyRequests && data.emergencyRequests.length > 0 ? (
                data.emergencyRequests.map((req, idx) => (
                  <div key={idx} className="emergency-item">
                    <div className="emergency-item-header">
                      <div className="emergency-icon">
                        {renderEmergencyIcon(req.serviceCategory === 'electrical' ? 'zap' : req.serviceCategory === 'plumbing' ? 'droplet' : 'alert')}
                      </div>
                      <div className="emergency-details">
                        <h4>{req.serviceTitle}</h4>
                        <div className="location-row">
                          <MapPin size={12} className="text-red" />
                          <span>{req.addressLabel}</span>
                        </div>
                        <p className="requirement">Urgent assistance needed</p>
                      </div>
                      <span className="urgency-tag">
                        <MapPin size={10} className="text-red mr-1"/> {req.urgency}
                      </span>
                    </div>
                    <div className="emergency-actions">
                      <button className="btn-outline-small" onClick={(e) => { e.preventDefault(); onNavigate && onNavigate('serviceRequests'); }}>View</button>
                      <button className="btn-primary-small" onClick={() => handleAssign(req.id)}>Assign Now</button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-gray-500">No emergency requests at this time.</div>
              )}
            </div>
          </section>

          {/* Recent Activity */}
          <section className="card-panel activity-panel">
            <div className="panel-header">
              <h2>Recent Activity</h2>
              <a href="#" className="view-all-link">View All &rarr;</a>
            </div>
            
            <div className="activity-timeline">
              {data.recentActivity && data.recentActivity.length > 0 ? (
                data.recentActivity.map((activity, idx) => (
                  <div key={idx} className="timeline-item">
                    <div className="timeline-dot-wrapper">
                      {activity.actionType === 'assignment' && <div className="timeline-dot dot-green"></div>}
                      {activity.actionType === 'request' && <div className="timeline-icon-box bg-gray"><FileText size={12}/></div>}
                      {activity.actionType === 'start' && <div className="timeline-dot dot-green"></div>}
                      {activity.actionType === 'complete' && <div className="timeline-icon-box bg-green"><CheckCircle size={12} color="white"/></div>}
                      {activity.actionType === 'payment' && <div className="timeline-icon-box bg-orange"><DollarSign size={12} color="white"/></div>}
                      {idx !== data.recentActivity.length - 1 && <div className="timeline-line"></div>}
                    </div>
                    
                    <div className="timeline-content">
                      <p>
                        {activity.details}
                      </p>
                      <span className="timeline-time">{new Date(activity.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-gray-500">No recent activity.</div>
              )}
            </div>
          </section>

          {/* Our Impact */}
          <section className="card-panel impact-panel">
            <div className="impact-header">
              <div className="impact-logo-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5z" fill="#059669" />
                </svg>
              </div>
              <div>
                <h2>Our Impact</h2>
                <p>Skilled Workers. Stronger Communities.</p>
              </div>
            </div>
            <div className="impact-stats">
              <div className="impact-stat">
                <h3>{data.stats?.availableWorkers || 0}</h3>
                <span>Workers</span>
              </div>
              <div className="impact-stat">
                <h3>{data.stats?.completedServices || 0}</h3>
                <span>Services Completed</span>
              </div>
              <div className="impact-stat">
                <h3>4.8</h3>
                <span>Average Rating</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;
