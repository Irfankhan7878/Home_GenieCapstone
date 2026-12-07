import { useState, useMemo } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import { usePolice } from '../../../context/PoliceContext';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import WorkerVerificationModal from './WorkerVerificationModal';
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  Calendar,
  Eye,
  AlertCircle
} from 'lucide-react';
import './PolicePortal.css';

export default function VerifiedWorkersPage() {
  const { user } = useDashboard();
  const { workerRequests, approveWorkerRequest, rejectWorkerRequest } = usePolice();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Filter only approved workers
  const verifiedWorkers = useMemo(() => {
    return workerRequests
      .filter((r) => r.status === 'approved')
      .filter((item) => {
        const q = searchQuery.toLowerCase().trim();
        return (
          !q ||
          item.workerName.toLowerCase().includes(q) ||
          item.companyName.toLowerCase().includes(q) ||
          item.jobRole.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q)
        );
      });
  }, [workerRequests, searchQuery]);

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
            <ShieldCheck size={14} />
            <span>Official Register of Cleared Personnel</span>
          </div>
          <h1 className="police-hero-title">Verified Workers</h1>
          <p className="police-hero-subtitle">
            Permanent record of tradespeople whose character, antecedent, and identity verifications have been fully cleared and certified by jurisdictional police authorities.
          </p>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="police-content-container">

        <div className="police-card">
          
          <div className="police-filter-bar">
            <div className="police-search-box">
              <Search size={18} className="police-search-icon" />
              <input
                type="text"
                className="police-search-input"
                placeholder="Search verified worker name, employer, role, or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div>
              <span className="badge badge-approved" style={{ fontSize: '0.82rem', padding: '6px 14px' }}>
                <CheckCircle2 size={14} /> Total Verified: {verifiedWorkers.length} Active
              </span>
            </div>
          </div>

          {verifiedWorkers.length === 0 ? (
            <div className="police-empty-state">
              <AlertCircle className="police-empty-icon" />
              <h3 className="police-empty-title">No verified workers found</h3>
              <p className="police-empty-desc">
                No approved worker verification records match your search criteria.
              </p>
            </div>
          ) : (
            <div className="police-table-responsive">
              <table className="police-table">
                <thead>
                  <tr>
                    <th>Certificate ID</th>
                    <th>Worker Name</th>
                    <th>Requesting Company</th>
                    <th>Certified Trade Role</th>
                    <th>Verification Date</th>
                    <th>Police Station</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {verifiedWorkers.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span className="table-id-tag">CERT-{item.id}</span>
                      </td>
                      <td>
                        <div className="table-worker-name">{item.workerName}</div>
                        <div className="table-sub-text">{item.phone} • {item.maskedIdNumber}</div>
                      </td>
                      <td>
                        <div className="table-company-name">{item.companyName}</div>
                        <div className="table-sub-text">{item.companyLocation}</div>
                      </td>
                      <td>
                        <div>{item.jobRole}</div>
                        <div className="table-sub-text">{item.jobType}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <Calendar size={13} style={{ color: '#059669' }} />
                          <span>{item.verifiedAt || item.requestDate}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                          {item.policeStation}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-verified">
                          <CheckCircle2 size={12} /> Verified
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-review-sm"
                          onClick={() => setSelectedRequest(item)}
                        >
                          <Eye size={13} /> View Record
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

      {selectedRequest && (
        <WorkerVerificationModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onApprove={approveWorkerRequest}
          onReject={rejectWorkerRequest}
        />
      )}

      <img src={lowerLeafBg} alt="" className="police-lower-leaf" aria-hidden="true" />
    </div>
  );
}
