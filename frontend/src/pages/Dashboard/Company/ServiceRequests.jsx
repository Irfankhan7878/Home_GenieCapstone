import React, { useState, useEffect } from 'react';
import './ServiceRequests.css';
import { 
  Search, 
  Plus, 
  MoreVertical, 
  ChevronDown,
  MapPin,
  Droplet,
  Zap,
  CheckCircle,
  Wrench,
  X
} from 'lucide-react';
import { companyService } from '../../../services/companyService';

const ServiceRequests = ({ defaultFilter = 'All' }) => {
  const [activeFilter, setActiveFilter] = useState(defaultFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [serviceType, setServiceType] = useState('All Services');
  const [dateFilter, setDateFilter] = useState('All Time');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [loadingRequestId, setLoadingRequestId] = useState(null);
  
  // Assign Worker Modal states
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignModalRequestId, setAssignModalRequestId] = useState(null);
  const [assignCandidates, setAssignCandidates] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [assignModalBookingInfo, setAssignModalBookingInfo] = useState(null);

  // Handle incoming defaultFilter changes (e.g. from Dashboard Home buttons)
  useEffect(() => {
    if (defaultFilter) {
      setActiveFilter(defaultFilter);
    }
  }, [defaultFilter]);

  // Reset to first page when any filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter, searchQuery, serviceType, dateFilter]);

  const [actionFeedback, setActionFeedback] = useState(null);

  const fetchRequests = async (forceRefresh = false) => {
    try {
      if (requests.length === 0) setLoading(true);
      const res = await companyService.getRequests({ forceRefresh });
      setRequests(res || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleAssignClick = async (requestId) => {
    try {
      setAssignModalRequestId(requestId);
      setAssignModalOpen(true);
      setLoadingCandidates(true);
      const data = await companyService.getRequestDetails(requestId, { forceRefresh: true });
      setAssignCandidates(data.recommendedWorkers || []);
      setAssignModalBookingInfo(data.booking || null);
    } catch (err) {
      alert(err.message || 'Failed to fetch workers');
    } finally {
      setLoadingCandidates(false);
    }
  };

  const executeManualAssign = async (workerId) => {
    try {
      await companyService.manualAssignWorker(assignModalRequestId, { workerId });
      setAssignModalOpen(false);
      setAssignModalRequestId(null);
      await fetchRequests(true);
    } catch (err) {
      alert(err.message || 'Failed to assign worker');
    }
  };

  const handleSendRequest = async (requestId) => {
    try {
      setLoadingRequestId(requestId);
      const res = await companyService.sendOpportunityRequest(requestId);
      setActionFeedback(res.message || 'Automated opportunity request sent to top eligible worker.');
      setTimeout(() => setActionFeedback(null), 4000);
      await fetchRequests(true);    } catch (err) {
      alert(err.message || 'Failed to send opportunity request');
    } finally {
      setLoadingRequestId(null);
    }
  };

  const handleReRoute = async (requestId) => {
    try {
      setLoadingRequestId(requestId);
      const res = await companyService.reRouteRequest(requestId);
      setActionFeedback(res.message || 'Opportunity re-routed to next worker in queue.');
      setTimeout(() => setActionFeedback(null), 4000);
      await fetchRequests(true);
    } catch (err) {
      alert(err.message || 'Failed to re-route opportunity');
    } finally {
      setLoadingRequestId(null);
    }
  };

  const handleViewDetails = async (requestId) => {
    try {
      setLoadingRequestId(requestId);
      const data = await companyService.getRequestDetails(requestId, { forceRefresh: true });
      setSelectedRequest(data);
    } catch (err) {
      alert(err.message || 'Failed to fetch request details');
    } finally {
      setLoadingRequestId(null);
    }
  };

  const counts = {
    All: requests.length,
    New: requests.filter(r => !r.workerId).length,
    Offered: requests.filter(r => r.status === 'offered').length,
    Assigned: requests.filter(r => Boolean(r.workerId)).length,
    Emergency: requests.filter(r => r.urgency === 'emergency').length,
  };

  const filteredRequests = requests.filter(r => {
    // Status Filter
    if (activeFilter === 'New' && r.workerId) return false;
    if (activeFilter === 'Offered' && r.status !== 'offered') return false;
    if (activeFilter === 'Assigned' && !r.workerId) return false;
    if (activeFilter === 'Emergency' && r.urgency !== 'emergency') return false;

    // Search Query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchesSearch = 
        (r.requestNumber && r.requestNumber.toLowerCase().includes(q)) ||
        (r.id && String(r.id).toLowerCase().includes(q)) ||
        (r.customerName && r.customerName.toLowerCase().includes(q)) ||
        (r.serviceTitle && r.serviceTitle.toLowerCase().includes(q));
      if (!matchesSearch) return false;
    }

    // Service Type
    if (serviceType !== 'All Services') {
      if (r.serviceCategory?.toLowerCase() !== serviceType.toLowerCase()) return false;
    }

    // Date Filter
    if (dateFilter !== 'All Time' && r.bookingDate) {
      const bookingDate = new Date(r.bookingDate);
      const today = new Date();
      if (dateFilter === 'Today') {
        if (bookingDate.toDateString() !== today.toDateString()) return false;
      } else if (dateFilter === 'This Week') {
        const diffTime = Math.abs(today - bookingDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
        if (diffDays > 7) return false;
      }
    }

    return true;
  });

  const totalPages = Math.ceil(filteredRequests.length / itemsPerPage);
  const currentRequests = filteredRequests.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (loading && requests.length === 0) return <div className="p-8 text-center text-gray-500" style={{ padding: '48px', textAlign: 'center', color: '#64748b' }}>Loading service requests...</div>;
  if (error && requests.length === 0) return <div className="p-8 text-center text-red-500" style={{ padding: '48px', textAlign: 'center', color: '#ef4444' }}>Error loading service requests: {error}</div>;

  const renderUrgencyBadge = (urgency) => {
    const isEmergency = urgency === 'emergency';
    return (
      <span className={`req-urgency-badge ${isEmergency ? 'urgency-red' : 'urgency-green'}`}>
        {urgency ? urgency.charAt(0).toUpperCase() + urgency.slice(1) : ''}
      </span>
    );
  };

  const renderStatusBadge = (status) => {
    const s = (status || 'pending').toLowerCase();
    let text = status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Pending';
    if (s === 'pending') text = 'Pending Dispatch';
    if (s === 'offered') text = 'Offered (Awaiting Worker)';
    if (s === 'assigned') text = 'Assigned';
    if (s === 'in_progress') text = 'In Progress';
    return (
      <span className={`req-status-badge req-status-${s}`}>
        {text}
      </span>
    );
  };

  const getServiceIcon = (category) => {
    if (category === 'plumbing') return <Droplet size={16} className="text-blue" />;
    if (category === 'electrical') return <Zap size={16} className="text-orange" />;
    if (category === 'cleaning') return <CheckCircle size={16} className="text-green" />;
    if (category === 'carpentry') return <Wrench size={16} className="text-amber" />;
    return <Wrench size={16} className="text-gray" />;
  };

  return (
    <div className="service-requests-page">
      {actionFeedback && (
        <div style={{
          backgroundColor: '#eff6ff',
          color: '#1d4ed8',
          border: '1px solid #bfdbfe',
          padding: '12px 18px',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '0.9rem',
          fontWeight: '500'
        }}>
          <span>⚡</span>
          <span>{actionFeedback}</span>
        </div>
      )}

      <div className="page-header">
        <div className="header-text">
          <h2>Service Requests</h2>
          <p>Automated fair opportunity distribution dispatch for cooperative workers.</p>
        </div>
      </div>

      <div className="requests-filter-bar">
        <div className="status-filters">
          {['All', 'New', 'Offered', 'Assigned', 'Emergency'].map(filter => (
            <button 
              key={filter}
              className={`status-pill ${activeFilter === filter ? 'active' : ''}`}
              onClick={() => setActiveFilter(filter)}
            >
              {filter} ({counts[filter] || 0})
            </button>
          ))}
        </div>

        <div className="search-and-selects">
          <div className="search-input-wrapper">
            <Search size={16} className="search-icon" />
            <input 
              type="text" 
              placeholder="Search requests by ID, customer..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="filter-dropdowns">
            <div className="dropdown-wrapper">
              <label>Service Type</label>
              <div className="select-container">
                <select value={serviceType} onChange={(e) => setServiceType(e.target.value)}>
                  <option>All Services</option>
                  <option>Plumbing</option>
                  <option>Electrical</option>
                  <option>Cleaning</option>
                  <option>Carpentry</option>
                </select>
                <ChevronDown size={14} className="select-icon" />
              </div>
            </div>
            
            <div className="dropdown-wrapper">
              <label>Date</label>
              <div className="select-container">
                <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}>
                  <option>All Time</option>
                  <option>Today</option>
                  <option>This Week</option>
                </select>
                <ChevronDown size={14} className="select-icon" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="table-container">
        <table className="full-requests-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Service</th>
              <th>Customer</th>
              <th>Location</th>
              <th>Requested Date</th>
              <th>Urgency</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentRequests.length > 0 ? (
              currentRequests.map((req, idx) => (
                <tr key={req.id || idx}>
                  <td className="col-id"><span className="req-id">{req.requestNumber || req.id}</span></td>
                  <td>
                    <div className="service-cell">
                      {getServiceIcon(req.serviceCategory)}
                      <span className="font-medium">{req.serviceTitle}</span>
                    </div>
                  </td>
                  <td className="col-customer">
                    <div className="customer-name">{req.customerName}</div>
                  </td>
                  <td>
                    <div className="location-cell">
                      <MapPin size={14} className="text-gray-light" />
                      <div className="location-text">
                        <span className="loc-name">{req.addressLabel || (req.address?.line1 ? `${req.address.line1}, ${req.address.city}` : 'Address not provided')}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="time-cell">
                      <span className="font-medium">{new Date(req.bookingDate).toLocaleDateString()}</span>
                      <span className="time">{req.timeSlot}</span>
                    </div>
                  </td>
                  <td>{renderUrgencyBadge(req.urgency)}</td>
                  <td>{renderStatusBadge(req.status)}</td>
                  <td>
                    <div className="action-buttons-cell" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      {req.workerId && (
                         <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '4px', textAlign: 'center' }}>
                           Assigned: {req.assignedWorker?.name || 'Worker Assigned'}
                         </div>
                      )}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                        {!req.workerId && (
                          <>
                            <button className="btn-primary-small" onClick={() => handleAssignClick(req.id)}>Assign Worker</button>
                            <button 
                              className="btn-send-req" 
                              onClick={() => handleSendRequest(req.id)}
                              disabled={loadingRequestId === req.id}
                              title="Send automated request to the fairest calculated worker from backend"
                            >
                              {loadingRequestId === req.id ? 'Sending...' : '⚡ Auto Request'}
                            </button>
                          </>
                        )}
                        {req.status === 'offered' && (
                          <>
                            <button 
                              className="btn-reroute-req" 
                              onClick={() => handleReRoute(req.id)}
                              disabled={loadingRequestId === req.id}
                              title="Worker has not responded or declined. Cascade to next fair candidate."
                            >
                              {loadingRequestId === req.id ? '...' : '🔄 Re-route'}
                            </button>
                            <button className="btn-outline-small text-gray border-gray" onClick={() => handleViewDetails(req.id)}>
                              Details
                            </button>
                          </>
                        )}
                        {req.workerId && req.status !== 'offered' && (
                          <>
                            <button className="btn-primary-small" style={{ backgroundColor: '#2563eb' }} onClick={() => handleAssignClick(req.id)}>
                              Re-assign
                            </button>
                            <button className="btn-outline-small text-gray border-gray" onClick={() => handleViewDetails(req.id)}>
                              {loadingRequestId === req.id ? 'Loading...' : 'View Details'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '48px 16px', color: '#64748b' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '32px' }}>📋</span>
                    <strong style={{ color: '#334155', fontSize: '1.05rem' }}>No Service Requests Found</strong>
                    <span style={{ fontSize: '0.85rem', maxWidth: '400px' }}>
                      There are currently no service requests booked for your company. New bookings from customers will appear here automatically.
                    </span>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="pagination-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '16px' }}>
          <button 
            disabled={currentPage === 1} 
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            style={{ padding: '6px 12px', border: '1px solid #cbd5e1', borderRadius: '4px', backgroundColor: currentPage === 1 ? '#f1f5f9' : 'white', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', color: '#334155' }}
          >
            Previous
          </button>
          
          <div className="page-numbers" style={{ display: 'flex', gap: '4px' }}>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                style={{ 
                  width: '32px', 
                  height: '32px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  border: page === currentPage ? 'none' : '1px solid #cbd5e1',
                  borderRadius: '4px',
                  backgroundColor: page === currentPage ? '#059669' : 'white',
                  color: page === currentPage ? 'white' : '#334155',
                  cursor: 'pointer',
                  fontWeight: page === currentPage ? '600' : '400'
                }}
              >
                {page}
              </button>
            ))}
          </div>

          <button 
            disabled={currentPage === totalPages} 
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            style={{ padding: '6px 12px', border: '1px solid #cbd5e1', borderRadius: '4px', backgroundColor: currentPage === totalPages ? '#f1f5f9' : 'white', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', color: '#334155' }}
          >
            Next
          </button>
        </div>
      )}

      {/* View Details Modal */}
      {selectedRequest && (
        <div className="modal-overlay" onClick={() => setSelectedRequest(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Request Details</h3>
              <button className="close-btn" onClick={() => setSelectedRequest(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-row">
                <span className="detail-label">Request ID</span>
                <span className="detail-value">{selectedRequest.booking?.requestNumber || selectedRequest.booking?.id}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Service</span>
                <span className="detail-value">{selectedRequest.booking?.serviceTitle}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Customer</span>
                <span className="detail-value">{selectedRequest.booking?.customerName}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Phone</span>
                <span className="detail-value">{selectedRequest.booking?.customerPhone || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Address</span>
                <span className="detail-value">{selectedRequest.booking?.addressLabel || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Date & Time</span>
                <span className="detail-value">
                  {selectedRequest.booking?.bookingDate ? new Date(selectedRequest.booking.bookingDate).toLocaleDateString() : 'N/A'} 
                  {' - '} 
                  {selectedRequest.booking?.timeSlot || 'Any time'}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Status</span>
                <span className="detail-value">{selectedRequest.booking?.status}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Assigned Worker</span>
                <span className="detail-value">{selectedRequest.assignedWorker?.name || 'Unassigned'}</span>
              </div>
              <div className="detail-row" style={{ borderBottom: 'none' }}>
                <span className="detail-label">Total Amount</span>
                <span className="detail-value" style={{ fontWeight: 600 }}>₹{selectedRequest.booking?.totalAmount || '0'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {assignModalOpen && (
        <div className="modal-overlay" onClick={() => setAssignModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Assign Worker</h3>
              <button className="close-btn" onClick={() => setAssignModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body" style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {loadingCandidates ? (
                <div className="text-center p-4 text-gray-500">Loading available workers...</div>
              ) : assignCandidates.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {assignCandidates.map(candidate => (
                    <div key={candidate.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                      <div>
                        <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center' }}>
                          {candidate.name}
                          {candidate.id === assignModalBookingInfo?.workerId && (
                             <span style={{ marginLeft: '8px', padding: '2px 6px', fontSize: '0.75rem', backgroundColor: '#dbeafe', color: '#1d4ed8', borderRadius: '4px' }}>Requested</span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>
                           Rank: #{candidate.fairnessRank || '-'} • Jobs: {candidate.totalJobsAssigned || 0}
                        </div>
                      </div>
                      <button 
                        className="btn-primary-small" 
                        onClick={() => executeManualAssign(candidate.id)}
                      >
                        Assign
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center p-4 text-gray-500">No recommended workers found.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServiceRequests;
