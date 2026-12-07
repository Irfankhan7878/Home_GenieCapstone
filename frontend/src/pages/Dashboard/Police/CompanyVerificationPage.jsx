import { useState, useMemo } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import { usePolice } from '../../../context/PoliceContext';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import CompanyVerificationModal from './CompanyVerificationModal';
import {
  Building2,
  Search,
  CheckCircle2,
  ShieldAlert,
  Clock,
  AlertCircle
} from 'lucide-react';
import './PolicePortal.css';

export default function CompanyVerificationPage() {
  const { user } = useDashboard();
  const { companyRequests, approveCompanyRequest, rejectCompanyRequest, toast } = usePolice();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [selectedRequest, setSelectedRequest] = useState(null);

  const filteredRequests = useMemo(() => {
    return companyRequests.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.companyName.toLowerCase().includes(q) ||
        item.cin.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.companyType.toLowerCase().includes(q);

      return matchesStatus && matchesSearch;
    });
  }, [companyRequests, searchQuery, statusFilter]);

  const countPending = companyRequests.filter((r) => r.status === 'pending').length;
  const countApproved = companyRequests.filter((r) => r.status === 'approved').length;
  const countRejected = companyRequests.filter((r) => r.status === 'rejected').length;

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
            <Building2 size={14} />
            <span>Enterprise & Cooperative Statutory Vetting</span>
          </div>
          <h1 className="police-hero-title">Company Verification</h1>
          <p className="police-hero-subtitle">
            Statutory registration, economic offences clearance, and commercial office address vetting for hiring companies on Karmika.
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
                placeholder="Search by company name, CIN (e.g. CR-2041), location, or type..."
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
                <span>All Companies</span>
                <span className="police-tab-count">{companyRequests.length}</span>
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

          {/* Table of Company Requests */}
          {filteredRequests.length === 0 ? (
            <div className="police-empty-state">
              <AlertCircle className="police-empty-icon" />
              <h3 className="police-empty-title">No company requests found</h3>
              <p className="police-empty-desc">
                No company verification requests match your search criteria or filter.
              </p>
            </div>
          ) : (
            <div className="police-table-responsive">
              <table className="police-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Company Legal Name</th>
                    <th>CIN / Registration No.</th>
                    <th>Location</th>
                    <th>Registration Date</th>
                    <th>Reviewing Police Station</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((comp) => (
                    <tr key={comp.id}>
                      <td>
                        <span className="table-id-tag">{comp.id}</span>
                      </td>
                      <td>
                        <div className="table-company-name">{comp.companyName}</div>
                        <div className="table-sub-text">{comp.companyType}</div>
                      </td>
                      <td>
                        <span className="table-id-tag" style={{ background: '#f8fafc' }}>{comp.cin}</span>
                      </td>
                      <td>
                        <div>{comp.city}, {comp.state}</div>
                        <div className="table-sub-text">{comp.address}</div>
                      </td>
                      <td>{comp.requestDate}</td>
                      <td>
                        <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                          {comp.policeStation}
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${comp.status}`}>
                          {comp.status === 'approved' && <CheckCircle2 size={12} />}
                          {comp.status === 'rejected' && <ShieldAlert size={12} />}
                          {comp.status === 'pending' && <Clock size={12} />}
                          {comp.status.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-police-primary"
                          style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                          onClick={() => setSelectedRequest(comp)}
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
        <CompanyVerificationModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onApprove={approveCompanyRequest}
          onReject={rejectCompanyRequest}
        />
      )}

      {/* Toast */}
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
