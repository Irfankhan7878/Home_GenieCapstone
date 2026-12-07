import { useState, useMemo } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import { usePolice } from '../../../context/PoliceContext';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import CompanyVerificationModal from './CompanyVerificationModal';
import {
  CheckSquare,
  Search,
  CheckCircle2,
  Calendar,
  Eye,
  AlertCircle
} from 'lucide-react';
import './PolicePortal.css';

export default function VerifiedCompaniesPage() {
  const { user } = useDashboard();
  const { companyRequests, approveCompanyRequest, rejectCompanyRequest } = usePolice();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);

  const verifiedCompanies = useMemo(() => {
    return companyRequests
      .filter((r) => r.status === 'approved')
      .filter((item) => {
        const q = searchQuery.toLowerCase().trim();
        return (
          !q ||
          item.companyName.toLowerCase().includes(q) ||
          item.cin.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q)
        );
      });
  }, [companyRequests, searchQuery]);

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
            <CheckSquare size={14} />
            <span>Authorized Cooperative & Enterprise Directory</span>
          </div>
          <h1 className="police-hero-title">Verified Companies</h1>
          <p className="police-hero-subtitle">
            Employers, societies, and service providers that have cleared statutory registration, commercial site inspection, and regulatory compliance verification.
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
                placeholder="Search verified company name, CIN, location, or registration..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div>
              <span className="badge badge-approved" style={{ fontSize: '0.82rem', padding: '6px 14px' }}>
                <CheckCircle2 size={14} /> Total Verified: {verifiedCompanies.length} Organizations
              </span>
            </div>
          </div>

          {verifiedCompanies.length === 0 ? (
            <div className="police-empty-state">
              <AlertCircle className="police-empty-icon" />
              <h3 className="police-empty-title">No verified companies found</h3>
              <p className="police-empty-desc">
                No approved company records match your search criteria.
              </p>
            </div>
          ) : (
            <div className="police-table-responsive">
              <table className="police-table">
                <thead>
                  <tr>
                    <th>Registration No.</th>
                    <th>Company Legal Name</th>
                    <th>CIN Number</th>
                    <th>Registered Location</th>
                    <th>Verification Date</th>
                    <th>Nodal Representative</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {verifiedCompanies.map((comp) => (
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
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <Calendar size={13} style={{ color: '#059669' }} />
                          <span>{comp.verifiedAt || comp.requestDate}</span>
                        </div>
                      </td>
                      <td>
                        <div>{comp.authorizedPerson?.name}</div>
                        <div className="table-sub-text">{comp.authorizedPerson?.designation}</div>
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
                          onClick={() => setSelectedRequest(comp)}
                        >
                          <Eye size={13} /> View Dossier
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
        <CompanyVerificationModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onApprove={approveCompanyRequest}
          onReject={rejectCompanyRequest}
        />
      )}

      <img src={lowerLeafBg} alt="" className="police-lower-leaf" aria-hidden="true" />
    </div>
  );
}
