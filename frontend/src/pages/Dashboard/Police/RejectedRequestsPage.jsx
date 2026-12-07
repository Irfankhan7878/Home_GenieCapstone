import { useState, useMemo } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import { usePolice } from '../../../context/PoliceContext';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import WorkerVerificationModal from './WorkerVerificationModal';
import CompanyVerificationModal from './CompanyVerificationModal';
import {
  ShieldAlert,
  Search,
  Users,
  Building2,
  Calendar,
  AlertTriangle,
  Eye,
  AlertCircle
} from 'lucide-react';
import './PolicePortal.css';

export default function RejectedRequestsPage() {
  const { user } = useDashboard();
  const { workerRequests, companyRequests, approveWorkerRequest, rejectWorkerRequest, approveCompanyRequest, rejectCompanyRequest } = usePolice();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'worker' | 'company'
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [selectedCompany, setSelectedCompany] = useState(null);

  // Combine rejected items into a unified list
  const rejectedItems = useMemo(() => {
    const rejectedWorkers = workerRequests
      .filter((r) => r.status === 'rejected')
      .map((r) => ({
        ...r,
        itemType: 'Worker',
        entityName: r.workerName,
        associatedOrg: r.companyName,
        reason: r.rejectionReason,
        date: r.verifiedAt || r.requestDate
      }));

    const rejectedCompanies = companyRequests
      .filter((r) => r.status === 'rejected')
      .map((r) => ({
        ...r,
        itemType: 'Company',
        entityName: r.companyName,
        associatedOrg: r.cin,
        reason: r.rejectionReason,
        date: r.verifiedAt || r.requestDate
      }));

    let list = [...rejectedWorkers, ...rejectedCompanies];

    if (typeFilter === 'worker') {
      list = list.filter((i) => i.itemType === 'Worker');
    } else if (typeFilter === 'company') {
      list = list.filter((i) => i.itemType === 'Company');
    }

    const q = searchQuery.toLowerCase().trim();
    if (q) {
      list = list.filter(
        (i) =>
          i.entityName.toLowerCase().includes(q) ||
          i.id.toLowerCase().includes(q) ||
          i.associatedOrg.toLowerCase().includes(q) ||
          i.reason.toLowerCase().includes(q)
      );
    }

    return list;
  }, [workerRequests, companyRequests, typeFilter, searchQuery]);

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
            <ShieldAlert size={14} style={{ color: '#dc2626' }} />
            <span>Adverse & Non-Cleared Verification Register</span>
          </div>
          <h1 className="police-hero-title">Rejected Requests</h1>
          <p className="police-hero-subtitle">
            Comprehensive audit log of candidate and enterprise verification requests that were rejected due to criminal antecedents, address untraceability, or regulatory discrepancies.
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
                placeholder="Search rejected name, ID, ground for rejection..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="police-status-tabs">
              <button
                type="button"
                className={`police-tab-btn ${typeFilter === 'all' ? 'active' : ''}`}
                onClick={() => setTypeFilter('all')}
              >
                <span>All Rejected</span>
                <span className="police-tab-count">{rejectedItems.length}</span>
              </button>
              <button
                type="button"
                className={`police-tab-btn ${typeFilter === 'worker' ? 'active' : ''}`}
                onClick={() => setTypeFilter('worker')}
              >
                <Users size={14} />
                <span>Worker Requests</span>
              </button>
              <button
                type="button"
                className={`police-tab-btn ${typeFilter === 'company' ? 'active' : ''}`}
                onClick={() => setTypeFilter('company')}
              >
                <Building2 size={14} />
                <span>Company Requests</span>
              </button>
            </div>
          </div>

          {rejectedItems.length === 0 ? (
            <div className="police-empty-state">
              <AlertCircle className="police-empty-icon" />
              <h3 className="police-empty-title">No rejected requests found</h3>
              <p className="police-empty-desc">
                No adverse verification records match your selected filter or search query.
              </p>
            </div>
          ) : (
            <div className="police-table-responsive">
              <table className="police-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Record Type</th>
                    <th>Candidate / Entity Name</th>
                    <th>Affiliated Organization / CIN</th>
                    <th>Date Rejected</th>
                    <th>Specific Rejection Reason</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rejectedItems.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span className="table-id-tag">{item.id}</span>
                      </td>
                      <td>
                        <span className="badge badge-type">
                          {item.itemType === 'Worker' ? <Users size={12} /> : <Building2 size={12} />}
                          {item.itemType}
                        </span>
                      </td>
                      <td>
                        <div className="table-worker-name">{item.entityName}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.84rem', color: '#475569' }}>
                          {item.associatedOrg}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <Calendar size={13} style={{ color: '#dc2626' }} />
                          <span>{item.date}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#b91c1c', fontWeight: '600' }}>
                          <AlertTriangle size={14} />
                          <span>{item.reason || 'Adverse Inquiry Finding'}</span>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-rejected">
                          <ShieldAlert size={12} /> REJECTED
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-review-sm"
                          onClick={() => {
                            if (item.itemType === 'Worker') {
                              setSelectedWorker(item);
                            } else {
                              setSelectedCompany(item);
                            }
                          }}
                        >
                          <Eye size={13} /> View File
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

      {/* Reusable Modals in read-only / history review mode */}
      {selectedWorker && (
        <WorkerVerificationModal
          request={selectedWorker}
          onClose={() => setSelectedWorker(null)}
          onApprove={approveWorkerRequest}
          onReject={rejectWorkerRequest}
        />
      )}

      {selectedCompany && (
        <CompanyVerificationModal
          request={selectedCompany}
          onClose={() => setSelectedCompany(null)}
          onApprove={approveCompanyRequest}
          onReject={rejectCompanyRequest}
        />
      )}

      <img src={lowerLeafBg} alt="" className="police-lower-leaf" aria-hidden="true" />
    </div>
  );
}
