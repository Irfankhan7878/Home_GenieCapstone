import React, { useState, useEffect } from 'react';
import './MyWorkers.css';
import {
  Search,
  Plus,
  Star,
  MoreVertical,
  ChevronDown,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Send,
  UserCheck,
  Clock,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { companyService } from '../../../services/companyService';

const MyWorkers = () => {
  const [activeTab, setActiveTab] = useState('enrolled'); // 'enrolled' | 'applicants'
  const [activeFilter, setActiveFilter] = useState('All');
  const [workers, setWorkers] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [policeStatus, setPoliceStatus] = useState(null);
  const [selectedApplicants, setSelectedApplicants] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [submittingPolice, setSubmittingPolice] = useState(false);
  const [hiringId, setHiringId] = useState(null);
  const [error, setError] = useState(null);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [workersRes, policeRes, applicantsRes] = await Promise.all([
        companyService.getWorkers().catch(() => []),
        companyService.getPoliceStatus().catch(() => null),
        companyService.getApplicants().catch(() => []),
      ]);

      setWorkers(workersRes || []);
      setPoliceStatus(policeRes || { isVerified: true, status: 'approved' });
      setApplicants(applicantsRes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const counts = {
    All: workers.length,
    Available: workers.filter((w) => w.status === 'available').length,
    Busy: workers.filter((w) => w.status === 'busy').length,
    Offline: workers.filter((w) => w.status === 'offline').length,
  };

  const filteredWorkers =
    activeFilter === 'All'
      ? workers
      : workers.filter((w) => w.status === activeFilter.toLowerCase());

  // Toggle single applicant selection
  const toggleSelectApplicant = (id) => {
    setSelectedApplicants((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Select all selectable applicants (only those not yet in verification or hired)
  const toggleSelectAll = () => {
    const eligible = applicants.filter(
      (a) => a.status === 'applied' || a.policeStatus === 'not_submitted'
    );
    if (selectedApplicants.size === eligible.length && eligible.length > 0) {
      setSelectedApplicants(new Set());
    } else {
      setSelectedApplicants(new Set(eligible.map((a) => a.id)));
    }
  };

  // Dispatch selected workers to police
  const handleSendSelectedToPolice = async () => {
    if (selectedApplicants.size === 0) return;
    try {
      setSubmittingPolice(true);
      setError(null);
      const res = await companyService.sendWorkersToPolice({
        applicationIds: Array.from(selectedApplicants),
      });
      setSelectedApplicants(new Set());
      setFeedbackMsg({
        type: 'success',
        text: res.message || `Successfully sent to Police under Order ${res.batchOrderId}`,
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingPolice(false);
    }
  };

  // Hire cleared worker
  const handleHireApplicant = async (applicationId) => {
    try {
      setHiringId(applicationId);
      setError(null);
      const res = await companyService.hireWorker(applicationId);
      setFeedbackMsg({
        type: 'success',
        text: res.message || 'Worker hired successfully into cooperative workforce!',
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setHiringId(null);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading workforce & verification records...</div>;

  return (
    <div className="my-workers-page">
      {/* ── COMPANY POLICE VERIFICATION STATUS BANNER ── */}
      {policeStatus && (
        <div className={`company-police-banner ${policeStatus.isVerified ? 'verified' : 'pending'}`}>
          <div className="police-banner-icon">
            {policeStatus.isVerified ? (
              <ShieldCheck size={24} className="text-green" />
            ) : (
              <ShieldAlert size={24} className="text-amber" />
            )}
          </div>
          <div className="police-banner-content">
            <div className="police-banner-title">
              {policeStatus.isVerified ? (
                <>
                  <span>Police Verified Organization</span>
                  <span className="police-badge-status-approved">Cleared</span>
                </>
              ) : (
                <>
                  <span>Company Police Verification Pending (Ref: {policeStatus.referenceNumber || 'CR-2041'})</span>
                  <span className="police-badge-status-pending">Under Vetting</span>
                </>
              )}
            </div>
            <p className="police-banner-desc">
              {policeStatus.isVerified
                ? `Cleared by ${policeStatus.policeStation || 'Jurisdictional Police Station'}. Full hiring privileges and police batch dispatch features are active.`
                : `Your enterprise registration is awaiting verification by ${policeStatus.policeStation || 'Central Police Station'}. You cannot hire workers or dispatch until your company is verified by the Police Authority.`}
            </p>
          </div>
        </div>
      )}

      {/* ── FEEDBACK / ERROR ALERTS ── */}
      {feedbackMsg && (
        <div className={`notification-alert alert-${feedbackMsg.type}`}>
          <CheckCircle2 size={18} />
          <span>{feedbackMsg.text}</span>
          <button className="alert-close-btn" onClick={() => setFeedbackMsg(null)}>✕</button>
        </div>
      )}

      {error && (
        <div className="notification-alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button className="alert-close-btn" onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* ── TOP SECTION HEADER & TAB CONTROLS ── */}
      <div className="page-header">
        <div className="header-text">
          <h2>Workforce & Verification Management</h2>
          <p>Review active enrolled workers, process new applicant submissions, and manage police clearance batches.</p>
        </div>

        {/* View Switcher: Enrolled vs Applicants */}
        <div className="view-switcher-tabs">
          <button
            type="button"
            className={`view-switch-btn ${activeTab === 'enrolled' ? 'active' : ''}`}
            onClick={() => setActiveTab('enrolled')}
          >
            <span>Enrolled Workers</span>
            <span className="tab-pill-badge">{workers.length}</span>
          </button>
          <button
            type="button"
            className={`view-switch-btn ${activeTab === 'applicants' ? 'active' : ''}`}
            onClick={() => setActiveTab('applicants')}
          >
            <span>Applicants & Police Queue</span>
            <span className="tab-pill-badge">{applicants.length}</span>
          </button>
        </div>
      </div>

      {/* ── TAB 1: ENROLLED WORKERS ── */}
      {activeTab === 'enrolled' && (
        <>
          <div className="workers-filter-bar">
            <div className="status-filters">
              {['All', 'Available', 'Busy', 'Offline'].map((filter) => (
                <button
                  key={filter}
                  className={`status-pill ${activeFilter === filter ? 'active' : ''}`}
                  onClick={() => setActiveFilter(filter)}
                >
                  {filter} ({counts[filter]})
                </button>
              ))}
            </div>

            <div className="search-and-selects">
              <div className="search-input-wrapper">
                <Search size={16} className="search-icon" />
                <input type="text" placeholder="Search workers by name or skill..." />
              </div>
            </div>
          </div>

          <div className="table-container">
            <table className="workers-table">
              <thead>
                <tr>
                  <th>Worker</th>
                  <th>Skill(s)</th>
                  <th>Rating</th>
                  <th>Experience</th>
                  <th>Status</th>
                  <th>Current Assignment</th>
                  <th>Clearance</th>
                </tr>
              </thead>
              <tbody>
                {filteredWorkers.length > 0 ? (
                  filteredWorkers.map((worker) => (
                    <tr key={worker.id}>
                      <td>
                        <div className="worker-cell">
                          <div
                            className="worker-avatar-placeholder"
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: '#059669',
                              color: 'white',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 'bold',
                            }}
                          >
                            {worker.name.charAt(0)}
                          </div>
                          <span className="worker-name-bold" style={{ marginLeft: '12px' }}>
                            {worker.name}
                          </span>
                        </div>
                      </td>
                      <td className="text-gray">{worker.profession}</td>
                      <td>
                        <div className="rating-cell">
                          {worker.rating > 0 ? (
                            <>
                              <Star size={14} fill="#f59e0b" color="#f59e0b" />
                              <span>{worker.rating}</span>
                              {worker.totalReviews > 0 && <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '4px' }}>({worker.totalReviews})</span>}
                            </>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: '#475569', background: '#f1f5f9', padding: '2px 8px', borderRadius: '4px', fontWeight: 500 }}>
                              New (Unrated)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-gray">{worker.experience} yrs</td>
                      <td>
                        <span className={`worker-status-badge status-${worker.status}`}>
                          {worker.status.charAt(0).toUpperCase() + worker.status.slice(1)}
                        </span>
                      </td>
                      <td className="text-gray">
                        {worker.currentAssignment
                          ? `${worker.currentAssignment.serviceTitle} (${worker.currentAssignment.requestNumber})`
                          : 'None'}
                      </td>
                      <td>
                        <span className="police-verified-tag">
                          <ShieldCheck size={14} />
                          <span>Cleared</span>
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="text-center p-8 text-gray-500">
                      No active workers found in this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ── TAB 2: APPLICANTS & POLICE VERIFICATION QUEUE ── */}
      {activeTab === 'applicants' && (
        <div className="applicants-verification-view">
          {/* Action Header for Batch Sending */}
          <div className="batch-action-bar">
            <div className="batch-info-col">
              <span className="batch-selected-count">
                <strong>{selectedApplicants.size}</strong> candidate(s) selected
              </span>
              <span className="batch-hint">
                Select candidate workers to generate an official batch order and submit directly to the jurisdictional police station for verification.
              </span>
            </div>

            <button
              type="button"
              className="btn-send-police"
              disabled={selectedApplicants.size === 0 || submittingPolice}
              onClick={handleSendSelectedToPolice}
            >
              <Send size={16} />
              <span>{submittingPolice ? 'Dispatching...' : 'Send Selected to Police Verification'}</span>
            </button>
          </div>

          <div className="table-container">
            <table className="workers-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>
                    <input
                      type="checkbox"
                      checked={
                        selectedApplicants.size > 0 &&
                        selectedApplicants.size ===
                          applicants.filter(
                            (a) => a.status === 'applied' || a.policeStatus === 'not_submitted'
                          ).length
                      }
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th>Applicant Name</th>
                  <th>Applied Role</th>
                  <th>Experience & City</th>
                  <th>Police Verification Status</th>
                  <th>Order / Ref #</th>
                  <th>Hiring Action</th>
                </tr>
              </thead>
              <tbody>
                {applicants.length > 0 ? (
                  applicants.map((app) => {
                    const isSelectable =
                      app.status === 'applied' || app.policeStatus === 'not_submitted';
                    const isPoliceEnforced = localStorage.getItem("police_verification_required") !== "false";
                    const isCleared =
                      !isPoliceEnforced ||
                      app.canHire ||
                      app.policeStatus === 'approved' ||
                      app.status === 'police_verified';
                    const isHired = app.status === 'hired';

                    return (
                      <tr key={app.id} className={selectedApplicants.has(app.id) ? 'selected-row' : ''}>
                        <td>
                          {isSelectable ? (
                            <input
                              type="checkbox"
                              checked={selectedApplicants.has(app.id)}
                              onChange={() => toggleSelectApplicant(app.id)}
                            />
                          ) : (
                            <span className="dash-muted">-</span>
                          )}
                        </td>
                        <td>
                          <div className="worker-cell">
                            <div
                              className="worker-avatar-placeholder"
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                backgroundColor: '#6366f1',
                                color: 'white',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 'bold',
                              }}
                            >
                              {app.workerName ? app.workerName.charAt(0) : 'W'}
                            </div>
                            <div style={{ marginLeft: '12px' }}>
                              <span className="worker-name-bold">{app.workerName}</span>
                              <div className="text-subtle" style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                {app.phone}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="text-gray">{app.jobRole || app.profession}</td>
                        <td className="text-gray">
                          {app.experience || 2} yrs • {app.city || 'Chandigarh'}
                        </td>
                        <td>
                          {isHired ? (
                            <span className="police-status-pill hired">
                              <UserCheck size={13} />
                              <span>Hired in Workforce</span>
                            </span>
                          ) : isCleared ? (
                            <span className="police-status-pill approved">
                              <ShieldCheck size={13} />
                              <span>Cleared by Police</span>
                            </span>
                          ) : app.policeStatus === 'rejected' || app.status === 'police_rejected' ? (
                            <span className="police-status-pill rejected" title={app.policeRemarks}>
                              <ShieldAlert size={13} />
                              <span>Rejected by Police</span>
                            </span>
                          ) : app.status === 'under_police_verification' || app.policeStatus === 'pending' ? (
                            <span className="police-status-pill pending">
                              <Clock size={13} />
                              <span>In Police Clearance</span>
                            </span>
                          ) : (
                            <span className="police-status-pill not-sent">
                              <span>Awaiting Police Batch</span>
                            </span>
                          )}
                        </td>
                        <td className="text-gray" style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>
                          {app.batchOrderId ? (
                            <div>
                              <div>{app.batchOrderId}</div>
                              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                                {app.policeRequestId || ''}
                              </span>
                            </div>
                          ) : (
                            <span style={{ color: '#cbd5e1' }}>—</span>
                          )}
                        </td>
                        <td>
                          {isHired ? (
                            <span className="text-green" style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                              ✓ Active Worker
                            </span>
                          ) : isCleared ? (
                            <button
                              type="button"
                              className="btn-hire-action"
                              disabled={hiringId === app.id}
                              onClick={() => handleHireApplicant(app.id)}
                            >
                              {hiringId === app.id ? 'Hiring...' : 'Hire Worker'}
                            </button>
                          ) : (
                            <button type="button" className="btn-hire-disabled" disabled>
                              Police Clearance Required
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="7" className="text-center p-8 text-gray-500">
                      No applicant requests yet. Workers can browse your cooperative and apply from their portal.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyWorkers;
