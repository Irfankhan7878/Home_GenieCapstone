import { useState, useMemo } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import { usePolice } from '../../../context/PoliceContext';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import WorkerVerificationModal from './WorkerVerificationModal';
import {
  Users,
  Search,
  CheckCircle2,
  ShieldAlert,
  Clock,
  AlertCircle
} from 'lucide-react';
import './PolicePortal.css';

export default function WorkerVerificationPage() {
  const { user } = useDashboard();
  const { workerRequests, approveWorkerRequest, rejectWorkerRequest, toast } = usePolice();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Filtered requests
  const filteredRequests = useMemo(() => {
    return workerRequests.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.workerName.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        item.jobRole.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q);

      return matchesStatus && matchesSearch;
    });
  }, [workerRequests, searchQuery, statusFilter]);

  const countPending = workerRequests.filter((r) => r.status === 'pending').length;
  const countApproved = workerRequests.filter((r) => r.status === 'approved').length;
  const countRejected = workerRequests.filter((r) => r.status === 'rejected').length;

  return (
    <div className="police-portal-root">
      
      {/* ── HERO BANNER ── */}
      <div className="police-hero" style={{ backgroundImage: `url(${heroBg})` }}>
        <div className="police-hero-overlay" />

        <div className="police-topbar-right">
          <NotificationBell />
          <UserProfileChip user={user} />
        </div>

        <div className="police-hero-content">
          <div className="police-station-badge">
            <Users size={14} />
            <span>Worker Background Clearance Queue</span>
          </div>
          <h1 className="police-hero-title">Worker Verification</h1>
          <p className="police-hero-subtitle">
            Review background verification requests submitted by employers and cooperatives. Vetted candidates are cleared for employment allocation.
          </p>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="police-content-container">

        <div className="police-card">
          
          {/* Header & Filter Controls */}
          <div className="police-filter-bar">
            <div className="police-search-box">
              <Search size={18} className="police-search-icon" />
              <input
                type="text"
                className="police-search-input"
                placeholder="Search by worker name, company, ID (e.g. WR-1024), or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="police-status-tabs">
              <button
                type="button"
                className={`police-tab-btn ${statusFilter === 'all' ? 'active' : ''}`}
                onClick={() => setStatusFilter('all')}
              >
                <span>All Requests</span>
                <span className="police-tab-count">{workerRequests.length}</span>
              </button>
              <button
                type="button"
                className={`police-tab-btn ${statusFilter === 'pending' ? 'active' : ''}`}
                onClick={() => setStatusFilter('pending')}
              >
                <span>Pending</span>
                <span className="police-tab-count">{countPending}</span>
              </button>
              <button
                type="button"
                className={`police-tab-btn ${statusFilter === 'approved' ? 'active' : ''}`}
                onClick={() => setStatusFilter('approved')}
              >
                <span>Approved</span>
                <span className="police-tab-count">{countApproved}</span>
              </button>
              <button
                type="button"
                className={`police-tab-btn ${statusFilter === 'rejected' ? 'active' : ''}`}
                onClick={() => setStatusFilter('rejected')}
              >
                <span>Rejected</span>
                <span className="police-tab-count">{countRejected}</span>
              </button>
            </div>
          </div>

          {/* Table of Requests */}
          {filteredRequests.length === 0 ? (
            <div className="police-empty-state">
              <AlertCircle className="police-empty-icon" />
              <h3 className="police-empty-title">No verification requests found</h3>
              <p className="police-empty-desc">
                No worker requests match your search criteria or current status filter.
              </p>
            </div>
          ) : (
            <div className="police-table-responsive">
              <table className="police-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Worker Name</th>
                    <th>Requesting Company</th>
                    <th>Applied Job Role</th>
                    <th>Submission Date</th>
                    <th>Jurisdiction Station</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((req) => (
                    <tr key={req.id}>
                      <td>
                        <span className="table-id-tag">{req.id}</span>
                      </td>
                      <td>
                        <div className="table-worker-name">{req.workerName}</div>
                        <div className="table-sub-text">{req.phone} • {req.maskedIdNumber}</div>
                      </td>
                      <td>
                        <div className="table-company-name">{req.companyName}</div>
                        <div className="table-sub-text">{req.companyLocation}</div>
                      </td>
                      <td>
                        <div>{req.jobRole}</div>
                        <div className="table-sub-text">{req.jobType}</div>
                      </td>
                      <td>{req.requestDate}</td>
                      <td>
                        <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                          {req.policeStation}
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${req.status}`}>
                          {req.status === 'approved' && <CheckCircle2 size={12} />}
                          {req.status === 'rejected' && <ShieldAlert size={12} />}
                          {req.status === 'pending' && <Clock size={12} />}
                          {req.status.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-police-primary"
                          style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                          onClick={() => setSelectedRequest(req)}
                        >
                          Review Request
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </div>

      </div>

      {/* Review Modal */}
      {selectedRequest && (
        <WorkerVerificationModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onApprove={approveWorkerRequest}
          onReject={rejectWorkerRequest}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`police-toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <ShieldAlert size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      <img src={lowerLeafBg} alt="" className="police-lower-leaf" aria-hidden="true" />
    </div>
  );
}
