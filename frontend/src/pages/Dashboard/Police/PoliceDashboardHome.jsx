import { useState } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import { usePolice } from '../../../context/PoliceContext';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import WorkerVerificationModal from './WorkerVerificationModal';
import CompanyVerificationModal from './CompanyVerificationModal';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Building2,
  Users,
  CheckCircle2,
  FileText,
  ArrowRight,
  ChevronRight,
  CheckSquare,
  AlertTriangle,
  Globe
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import './PolicePortal.css';

export default function PoliceDashboardHome() {
  const { t, i18n } = useTranslation();
  const { user, setActivePage } = useDashboard();
  const {
    workerRequests,
    companyRequests,
    approveWorkerRequest,
    rejectWorkerRequest,
    approveCompanyRequest,
    rejectCompanyRequest,
    stats,
    toast
  } = usePolice();

  const [activeRecentTab, setActiveRecentTab] = useState('workers'); // 'workers' | 'companies'
  const [selectedWorkerReq, setSelectedWorkerReq] = useState(null);
  const [selectedCompanyReq, setSelectedCompanyReq] = useState(null);

  // Recent requests lists (top 4 of each)
  const recentWorkers = workerRequests.slice(0, 5);
  const recentCompanies = companyRequests.slice(0, 5);

  return (
    <div className="police-portal-root">
      
      {/* ── HERO BANNER ── */}
      <div className="police-hero" style={{ backgroundImage: `url(${heroBg})` }}>
        <div className="police-hero-overlay" />

        {/* Topbar action items */}
        <div className="police-topbar-right" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="language-selector-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fff' }}>
            <Globe size={18} />
            <select 
              value={i18n.language} 
              onChange={(e) => i18n.changeLanguage(e.target.value)}
              style={{ padding: '4px', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(0,0,0,0.5)', color: '#fff', fontSize: '13px' }}
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="bn">বাংলা</option>
              <option value="te">తెలుగు</option>
            </select>
          </div>
          <NotificationBell />
          <UserProfileChip user={user} />
        </div>

        <div className="police-hero-content">
          <div className="police-station-badge">
            <Shield size={14} />
            <span>Chandigarh Police Department • Background Clearance Division</span>
          </div>
          <h1 className="police-hero-title">Police Verification Portal</h1>
          <p className="police-hero-subtitle">
            Centralized portal for verifying worker background clearance requests submitted by cooperative employers, and vetting registered companies.
          </p>
        </div>
      </div>

      {/* ── MAIN CONTENT AREA ── */}
      <div className="police-content-container">

        {/* ── STATS SUMMARY CARDS (5 Core Metrics) ── */}
        <div className="police-stats-grid">
          
          {/* Card 1: Pending Worker Requests */}
          <div
            className="police-stat-card"
            onClick={() => setActivePage('worker-verification')}
            title="View all pending worker verification requests"
          >
            <div className="police-stat-top">
              <span className="police-stat-value">{stats.pendingWorkers}</span>
              <div className="police-stat-icon-wrap icon-amber">
                <Clock size={22} />
              </div>
            </div>
            <div>
              <div className="police-stat-label">Pending Worker Requests</div>
              <div className="police-stat-hint">Requires jurisdictional station inquiry</div>
            </div>
          </div>

          {/* Card 2: Pending Company Requests */}
          <div
            className="police-stat-card"
            onClick={() => setActivePage('company-verification')}
            title="View all pending company verification requests"
          >
            <div className="police-stat-top">
              <span className="police-stat-value">{stats.pendingCompanies}</span>
              <div className="police-stat-icon-wrap icon-blue">
                <Building2 size={22} />
              </div>
            </div>
            <div>
              <div className="police-stat-label">Pending Company Requests</div>
              <div className="police-stat-hint">Statutory & physical address vetting</div>
            </div>
          </div>

          {/* Card 3: Verified Workers */}
          <div
            className="police-stat-card"
            onClick={() => setActivePage('verified-workers')}
            title="View directory of cleared tradespeople"
          >
            <div className="police-stat-top">
              <span className="police-stat-value">{stats.verifiedWorkers}</span>
              <div className="police-stat-icon-wrap icon-emerald">
                <ShieldCheck size={22} />
              </div>
            </div>
            <div>
              <div className="police-stat-label">Verified Workers</div>
              <div className="police-stat-hint">Active clearances issued</div>
            </div>
          </div>

          {/* Card 4: Verified Companies */}
          <div
            className="police-stat-card"
            onClick={() => setActivePage('verified-companies')}
            title="View directory of vetted employers"
          >
            <div className="police-stat-top">
              <span className="police-stat-value">{stats.verifiedCompanies}</span>
              <div className="police-stat-icon-wrap icon-teal">
                <CheckSquare size={22} />
              </div>
            </div>
            <div>
              <div className="police-stat-label">Verified Companies</div>
              <div className="police-stat-hint">Authorized cooperative employers</div>
            </div>
          </div>

          {/* Card 5: Rejected Requests */}
          <div
            className="police-stat-card"
            onClick={() => setActivePage('rejected-requests')}
            title="View audit trail of rejected requests"
          >
            <div className="police-stat-top">
              <span className="police-stat-value">{stats.totalRejected}</span>
              <div className="police-stat-icon-wrap icon-rose">
                <ShieldAlert size={22} />
              </div>
            </div>
            <div>
              <div className="police-stat-label">Rejected Requests</div>
              <div className="police-stat-hint">Adverse reports & non-compliances</div>
            </div>
          </div>

        </div>

        {/* ── WORKFLOW BANNER ── */}
        <div style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          borderRadius: '16px',
          padding: '20px 24px',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <Shield size={18} style={{ color: '#38bdf8' }} />
              <span style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8' }}>
                Karmika Inter-Agency Clearance Pipeline
              </span>
            </div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '700' }}>
              Company-Initiated Verification & Hiring Safety Architecture
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#cbd5e1', maxWidth: '720px' }}>
              Workers apply to companies → Companies submit verification requests to Police → Police validates records & approves/rejects → Companies execute final hiring.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              className="btn-police-primary"
              onClick={() => setActivePage('worker-verification')}
            >
              Verify Workers <ChevronRight size={15} />
            </button>
            <button
              type="button"
              className="btn-police-secondary"
              onClick={() => setActivePage('company-verification')}
              style={{ background: 'rgba(255,255,255,0.1)', color: '#ffffff', borderColor: '#475569' }}
            >
              Verify Companies
            </button>
          </div>
        </div>

        {/* ── RECENT VERIFICATION REQUESTS SECTION ── */}
        <div className="police-card">
          <div className="police-card-header">
            <div className="police-card-title-group">
              <h2 className="police-card-title">
                <FileText size={20} />
                Recent Verification Requests
              </h2>
              <p className="police-card-desc">
                Review and process incoming background clearance requests from registered employers and cooperatives.
              </p>
            </div>

            {/* Tabs toggle between Worker Requests and Company Requests */}
            <div className="police-status-tabs">
              <button
                type="button"
                className={`police-tab-btn ${activeRecentTab === 'workers' ? 'active' : ''}`}
                onClick={() => setActiveRecentTab('workers')}
              >
                <Users size={15} />
                <span>Worker Requests</span>
                <span className="police-tab-count">{workerRequests.filter(r => r.status === 'pending').length}</span>
              </button>
              <button
                type="button"
                className={`police-tab-btn ${activeRecentTab === 'companies' ? 'active' : ''}`}
                onClick={() => setActiveRecentTab('companies')}
              >
                <Building2 size={15} />
                <span>Company Requests</span>
                <span className="police-tab-count">{companyRequests.filter(r => r.status === 'pending').length}</span>
              </button>
            </div>
          </div>

          {/* TABLE: WORKER REQUESTS */}
          {activeRecentTab === 'workers' && (
            <div className="police-table-responsive">
              <table className="police-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Worker Name</th>
                    <th>Submitting Company</th>
                    <th>Job Role</th>
                    <th>Application Date</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentWorkers.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span className="table-id-tag">{item.id}</span>
                      </td>
                      <td>
                        <div className="table-worker-name">{item.workerName}</div>
                        <div className="table-sub-text">{item.phone} • {item.idType}</div>
                      </td>
                      <td>
                        <div className="table-company-name">{item.companyName}</div>
                        <div className="table-sub-text">{item.companyLocation}</div>
                      </td>
                      <td>
                        <div>{item.jobRole}</div>
                        <div className="table-sub-text">{item.jobType}</div>
                      </td>
                      <td>{item.requestDate}</td>
                      <td>
                        <span className={`badge badge-${item.status}`}>
                          {item.status === 'approved' && <CheckCircle2 size={12} />}
                          {item.status === 'rejected' && <ShieldAlert size={12} />}
                          {item.status === 'pending' && <Clock size={12} />}
                          {item.status.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-review-sm"
                          onClick={() => setSelectedWorkerReq(item)}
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

          {/* TABLE: COMPANY REQUESTS */}
          {activeRecentTab === 'companies' && (
            <div className="police-table-responsive">
              <table className="police-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Company Name</th>
                    <th>CIN / Reg No.</th>
                    <th>Location</th>
                    <th>Request Date</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCompanies.map((comp) => (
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
                          className="btn-review-sm"
                          onClick={() => setSelectedCompanyReq(comp)}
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

          {/* View All Footer link */}
          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn-police-secondary"
              onClick={() => setActivePage(activeRecentTab === 'workers' ? 'worker-verification' : 'company-verification')}
            >
              View Full {activeRecentTab === 'workers' ? 'Worker' : 'Company'} Queue <ArrowRight size={14} />
            </button>
          </div>

        </div>

      </div>

      {/* ── MODALS ── */}
      {selectedWorkerReq && (
        <WorkerVerificationModal
          request={selectedWorkerReq}
          onClose={() => setSelectedWorkerReq(null)}
          onApprove={approveWorkerRequest}
          onReject={rejectWorkerRequest}
        />
      )}

      {selectedCompanyReq && (
        <CompanyVerificationModal
          request={selectedCompanyReq}
          onClose={() => setSelectedCompanyReq(null)}
          onApprove={approveCompanyRequest}
          onReject={rejectCompanyRequest}
        />
      )}

      {/* ── TOAST NOTIFICATION ── */}
      {toast && (
        <div className={`police-toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Bottom Leaf decoration */}
      <img src={lowerLeafBg} alt="" className="police-lower-leaf" aria-hidden="true" />
    </div>
  );
}
