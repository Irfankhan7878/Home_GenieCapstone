import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Filter, MoreVertical, Calendar, 
  MapPin, Clock, X, Phone, MessageSquare, ChevronDown, 
  Droplet, Wrench, Zap, Star, CheckCircle, SearchX
} from 'lucide-react';
import './Assignments.css';
import { companyService } from '../../../services/companyService';

const Assignments = ({ onNavigate, initialTab = 'All' }) => {
  const [assignments, setAssignments] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [serviceType, setServiceType] = useState('All Services');
  const [sidebarTab, setSidebarTab] = useState('Details');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const fetchAssignments = async () => {
      try {
        setLoading(true);
        const res = await companyService.getAssignments();
        setAssignments(res || []);
        if (res?.length > 0) {
          setSelectedAssignment(res[0]);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAssignments();
  }, []);

  const getFilteredAssignments = () => {
    return assignments.filter(a => {
      // Tab filter
      if (activeTab !== 'All' && a.status.toLowerCase() !== activeTab.toLowerCase()) return false;
      
      // Search filter
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesSearch = 
          (a.requestNumber && a.requestNumber.toLowerCase().includes(q)) ||
          (a.id && String(a.id).toLowerCase().includes(q)) ||
          (a.customerName && a.customerName.toLowerCase().includes(q)) ||
          (a.workerName && a.workerName.toLowerCase().includes(q));
        if (!matchesSearch) return false;
      }
      
      // Service type filter
      if (serviceType !== 'All Services') {
        if (a.serviceCategory?.toLowerCase() !== serviceType.toLowerCase()) return false;
      }
      
      return true;
    });
  };

  const filteredAssignments = getFilteredAssignments();

  const tabs = [
    { name: 'All', count: assignments.length },
    { name: 'Pending', count: assignments.filter(a => a.status === 'pending').length },
    { name: 'Accepted', count: assignments.filter(a => a.status === 'accepted').length },
    { name: 'In Progress', count: assignments.filter(a => a.status === 'in-progress').length },
    { name: 'Completed', count: assignments.filter(a => a.status === 'completed').length },
    { name: 'Cancelled', count: assignments.filter(a => a.status === 'cancelled').length }
  ];

  const renderIcon = (iconName) => {
    switch(iconName) {
      case 'Droplet': return <Droplet size={18} />;
      case 'Zap': return <Zap size={18} />;
      case 'Wrench': return <Wrench size={18} />;
      default: return <Wrench size={18} />;
    }
  };

  const getStatusClass = (status) => {
    return status.toLowerCase().replace(' ', '-');
  };

  return (
    <div className="assignments-container">
      {/* Main Content Area */}
      <div className="assignments-main">
        {/* Header */}
        <div className="assignments-header">
          <div className="header-title">
            <h1>Assignments</h1>
            <p>View and manage all worker assignments</p>
          </div>
          <button className="btn-assign" onClick={() => onNavigate && onNavigate('serviceRequests')}>
            <Plus size={18} />
            Assign Worker
          </button>
        </div>

        {/* Stat Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon total">
              <Calendar size={24} />
            </div>
            <div className="stat-info">
              <h3>{assignments.length}</h3>
              <p>Total Assignments</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon pending">
              <Clock size={24} />
            </div>
            <div className="stat-info">
              <h3>{assignments.filter(a => a.status === 'pending').length}</h3>
              <p>Pending</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon progress">
              <Zap size={24} />
            </div>
            <div className="stat-info">
              <h3>{assignments.filter(a => a.status === 'in-progress').length}</h3>
              <p>In Progress</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon completed">
              <CheckCircle size={24} />
            </div>
            <div className="stat-info">
              <h3>{assignments.filter(a => a.status === 'completed').length}</h3>
              <p>Completed</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="assignments-tabs">
          {tabs.map(tab => (
            <button 
              key={tab.name}
              className={`tab-btn ${activeTab === tab.name ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.name)}
            >
              {tab.name} <span className="tab-count">{tab.count}</span>
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="filter-bar">
          <div className="filter-search">
            <Search size={18} color="#94a3b8" />
            <input 
              type="text" 
              placeholder="Search by ID, Customer, or Worker..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select className="filter-select" value={serviceType} onChange={(e) => setServiceType(e.target.value)}>
            <option>All Services</option>
            <option>Plumbing</option>
            <option>Electrical</option>
            <option>Cleaning</option>
            <option>Carpentry</option>
          </select>
          <select className="filter-select">
            <option>All Workers</option>
          </select>
          <select className="filter-select">
            <option>All Locations</option>
          </select>
          <div className="filter-date">
            <Calendar size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'text-bottom' }} />
            Date Range
          </div>
          <button className="btn-filters">
            <Filter size={16} /> Filters
          </button>
        </div>

        {/* Table */}
        <div className="table-container">
          <table className="assignments-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Service</th>
                <th>Customer</th>
                <th>Assigned Worker</th>
                <th>Date & Time</th>
                <th>Location</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center" style={{ padding: '40px' }}>Loading assignments...</td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="8" className="text-center text-red-500" style={{ padding: '40px' }}>{error}</td>
                </tr>
              ) : filteredAssignments.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center" style={{ padding: '40px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#94a3b8' }}>
                      <SearchX size={32} style={{ marginBottom: '12px' }} />
                      <p>No assignments found</p>
                    </div>
                  </td>
                </tr>
              ) : filteredAssignments.map((assignment) => (
                <tr 
                  key={assignment.id} 
                  className={selectedAssignment?.id === assignment.id ? 'selected' : ''}
                  onClick={() => setSelectedAssignment(assignment)}
                >
                  <td>{assignment.requestNumber || assignment.id.slice(0, 8)}</td>
                  <td>
                    <div className="cell-service">
                      <div className="service-icon">
                        {renderIcon(assignment.serviceCategory === 'electrical' ? 'Zap' : assignment.serviceCategory === 'plumbing' ? 'Droplet' : 'Wrench')}
                      </div>
                      <span>{assignment.serviceTitle}</span>
                    </div>
                  </td>
                  <td>
                    <div className="cell-user">
                      <div className="user-info">
                        <span className="name">{assignment.customerName}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="cell-user">
                      <div className="user-info">
                        <span className="name">{assignment.workerName || 'Not Assigned'}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="cell-date">
                      <div>{assignment.bookingDate || new Date(assignment.createdAt).toLocaleDateString()}</div>
                      <div style={{ color: '#94a3b8', fontSize: '12px' }}>{assignment.timeSlot || 'Any time'}</div>
                    </div>
                  </td>
                  <td>
                    <div style={{ color: '#64748b', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin size={14} /> {assignment.addressLabel || 'Client Address'}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${getStatusClass(assignment.status)}`}>
                      {assignment.status}
                    </span>
                  </td>
                  <td>
                    <div className="cell-actions">
                      <button className="btn-view" onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAssignment(assignment);
                      }}>View</button>
                      <button className="btn-more"><MoreVertical size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="pagination">
            <div className="pagination-info">Showing {filteredAssignments.length} entries</div>
            <div className="pagination-controls">
              <button className="btn-page">Previous</button>
              <button className="btn-page active">1</button>
              <button className="btn-page">Next</button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar Details */}
      {selectedAssignment && (
        <div className="assignments-sidebar">
          <div className="sidebar-header">
            <div className="sidebar-title">
              <h2>{selectedAssignment.id}</h2>
              <span className={`badge ${getStatusClass(selectedAssignment.status)}`}>{selectedAssignment.status}</span>
            </div>
            <button className="btn-close" onClick={() => setSelectedAssignment(null)}>
              <X size={20} />
            </button>
          </div>

          <div className="sidebar-service-info">
            <div className="sidebar-service-icon">
              {renderIcon(selectedAssignment.serviceCategory === 'electrical' ? 'Zap' : selectedAssignment.serviceCategory === 'plumbing' ? 'Droplet' : 'Wrench')}
            </div>
            <div className="sidebar-service-text">
              <h3>{selectedAssignment.serviceTitle}</h3>
              <p>Request #{selectedAssignment.requestNumber || selectedAssignment.id.slice(0, 8)}</p>
            </div>
          </div>

          <div className="sidebar-tabs">
            {['Details', 'Timeline', 'Notes'].map(tab => (
              <button 
                key={tab}
                className={`sidebar-tab ${sidebarTab === tab ? 'active' : ''}`}
                onClick={() => setSidebarTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="sidebar-content">
            {sidebarTab === 'Details' && (
              <>
                {/* Customer Info */}
                <div className="detail-section">
                  <h4>Customer Information</h4>
                  <div className="sidebar-user-card">
                    <div className="sidebar-user-info">
                      <h5>{selectedAssignment.customerName}</h5>
                      <p>{selectedAssignment.customerPhone || 'Phone unavailable'}</p>
                    </div>
                    <div className="sidebar-user-actions">
                      <button className="btn-icon"><Phone size={16} /></button>
                      <button className="btn-icon"><MessageSquare size={16} /></button>
                    </div>
                  </div>
                </div>

                {/* Service Details */}
                <div className="detail-section">
                  <h4>Service Details</h4>
                  <div className="detail-row">
                    <div className="label">Service:</div>
                    <div className="value">{selectedAssignment.serviceTitle}</div>
                  </div>
                  <div className="detail-row">
                    <div className="label">Category:</div>
                    <div className="value" style={{ textTransform: 'capitalize' }}>{selectedAssignment.serviceCategory}</div>
                  </div>
                  <div className="detail-row">
                    <div className="label">Amount:</div>
                    <div className="value">₹{selectedAssignment.totalAmount}</div>
                  </div>
                  <div className="detail-row">
                    <div className="label">Date & Time:</div>
                    <div className="value">{selectedAssignment.bookingDate || new Date(selectedAssignment.createdAt).toLocaleDateString()}<br/>{selectedAssignment.timeSlot}</div>
                  </div>
                  <div className="detail-row">
                    <div className="label">Urgency:</div>
                    <div className="value"><span style={{ color: selectedAssignment.urgency === 'High' ? '#dc2626' : '#ea580c', fontWeight: '600' }}>{selectedAssignment.urgency || 'Normal'}</span></div>
                  </div>
                </div>

                {/* Location */}
                <div className="detail-section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h4 style={{ margin: 0 }}>Location</h4>
                    <a href="#" style={{ fontSize: '13px', color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}>View on Map</a>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '14px', color: '#334155' }}>
                    <MapPin size={18} color="#64748b" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{selectedAssignment.addressLabel || 'Client Address'}</span>
                  </div>
                  {/* Google Map Mock iframe or just a placeholder */}
                  <div className="map-placeholder">
                    <iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d27285.812513050245!2d75.66703467431643!3d31.25599200000002!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x391a5f5e9c489cf3%3A0x4049a5409d53c300!2sLovely%20Professional%20University!5e0!3m2!1sen!2sin!4v1788783454266!5m2!1sen!2sin" width="100%" height="100%" style={{border:0, borderRadius: '8px'}} allowFullScreen="" loading="lazy" referrerPolicy="strict-origin-when-cross-origin"></iframe>
                  </div>
                </div>

                {/* Worker Info */}
                <div className="detail-section">
                  <h4>Assigned Worker</h4>
                  <div className="sidebar-user-card" style={{ marginBottom: 0 }}>
                    <div className="sidebar-user-info">
                      <h5>{selectedAssignment.workerName || 'Not Assigned'}</h5>
                      <p>{selectedAssignment.workerPhone}</p>
                    </div>
                    {selectedAssignment.workerId && (
                      <div className="sidebar-user-actions">
                        <button className="btn-icon"><Phone size={16} /></button>
                        <button className="btn-icon"><MessageSquare size={16} /></button>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
            {sidebarTab === 'Timeline' && (
              <div style={{ padding: '20px', color: '#64748b', textAlign: 'center' }}>Timeline information will go here.</div>
            )}
            {sidebarTab === 'Notes' && (
              <div style={{ padding: '20px', color: '#64748b', textAlign: 'center' }}>Notes information will go here.</div>
            )}
          </div>

          <div className="sidebar-footer">
            <button className="btn-secondary" onClick={() => alert('Reassign functionality not implemented yet')}>Reassign Worker</button>
            <button className="btn-secondary" onClick={() => alert('Contacting customer not implemented yet')}>Contact Customer</button>
            <button className="btn-primary-dropdown" onClick={() => alert('Status updates not implemented yet')}>
              Update Status <ChevronDown size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Assignments;
