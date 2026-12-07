import { useState } from 'react';
import {
  X,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Building2,
  FileText,
  User,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  ExternalLink
} from 'lucide-react';
import { WORKER_REJECTION_REASONS } from '../../../data/policeMockData';

export default function WorkerVerificationModal({ request, onClose, onApprove, onReject }) {
  const [remarks, setRemarks] = useState(request.remarks || '');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [selectedReason, setSelectedReason] = useState(WORKER_REJECTION_REASONS[0]);
  const [customReason, setCustomReason] = useState('');

  if (!request) return null;

  const isPending = request.status === 'pending';

  const handleApprove = () => {
    onApprove(request.id, remarks);
    onClose();
  };

  const handleConfirmReject = () => {
    const finalReason = selectedReason === 'Other Station Jurisdiction Discrepancy' && customReason
      ? `${selectedReason} - ${customReason}`
      : selectedReason;
    onReject(request.id, finalReason, remarks);
    onClose();
  };

  return (
    <div className="police-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="police-modal-card" onClick={(e) => e.stopPropagation()}>
        
        {/* Modal Header */}
        <div className="police-modal-header">
          <div className="modal-header-left">
            <span className="table-id-tag">{request.id}</span>
            <div className="modal-title-wrap">
              <h3>{request.workerName}</h3>
              <p>Worker Background Verification Request • Submitted by {request.companyName}</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className={`badge badge-${request.status}`}>
              {request.status === 'approved' && <CheckCircle2 size={13} />}
              {request.status === 'rejected' && <ShieldAlert size={13} />}
              {request.status === 'pending' && <Clock size={13} />}
              {request.status.toUpperCase()}
            </span>
            <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="police-modal-body">
          
          {/* Previous Rejection / Approval Banner if applicable */}
          {request.status === 'rejected' && (
            <div className="rejection-box" style={{ margin: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#b91c1c', fontWeight: '700' }}>
                <ShieldAlert size={18} />
                <span>Verification Rejected on {request.verifiedAt || 'Recent'}</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#7f1d1d' }}>
                <strong>Reason:</strong> {request.rejectionReason}
              </p>
              {request.remarks && (
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#991b1b' }}>
                  <strong>Police Remarks:</strong> {request.remarks}
                </p>
              )}
            </div>
          )}

          {request.status === 'approved' && (
            <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '14px 16px', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#047857', fontWeight: '700' }}>
                <CheckCircle2 size={18} />
                <span>Background Cleared & Verified on {request.verifiedAt || 'Recent'}</span>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#065f46' }}>
                Official Clearance Report dispatched to employer {request.companyName}.
              </p>
            </div>
          )}

          {/* Worker Personal Details */}
          <div>
            <h4 className="modal-section-title">
              <User size={16} /> Worker Personal Details
            </h4>
            <div className="details-grid grid-3">
              <div className="detail-item">
                <span className="detail-label">Full Name</span>
                <span className="detail-value">{request.workerName}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Phone Number</span>
                <span className="detail-value">{request.phone}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Date of Birth</span>
                <span className="detail-value">{request.dob}</span>
              </div>
              <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                <span className="detail-label">Permanent Address</span>
                <span className="detail-value">{request.address}, {request.city}, {request.state}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">City / State</span>
                <span className="detail-value">{request.city} ({request.state})</span>
              </div>
            </div>
          </div>

          {/* Identity & Verification Details */}
          <div>
            <h4 className="modal-section-title">
              <ShieldCheck size={16} /> Identity & Verification Details
            </h4>
            <div className="details-grid">
              <div className="detail-item">
                <span className="detail-label">Identification Type</span>
                <span className="detail-value">{request.idType}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Masked ID Number</span>
                <span className="detail-value table-id-tag">{request.maskedIdNumber}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Jurisdictional Police Station</span>
                <span className="detail-value">{request.policeStation}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Police Sub-Division</span>
                <span className="detail-value">{request.stationDistrict}</span>
              </div>
            </div>
          </div>

          {/* Company Details */}
          <div>
            <h4 className="modal-section-title">
              <Building2 size={16} /> Company & Job Application Information
            </h4>
            <div className="details-grid grid-3">
              <div className="detail-item">
                <span className="detail-label">Hiring Company</span>
                <span className="detail-value">{request.companyName}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Role Applied For</span>
                <span className="detail-value">{request.jobRole}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Request Submission Date</span>
                <span className="detail-value">{request.requestDate}</span>
              </div>
            </div>
          </div>

          {/* Documents */}
          <div>
            <h4 className="modal-section-title">
              <FileText size={16} /> Attached Identity & Address Documents
            </h4>
            <div className="doc-cards-list">
              {request.documents?.map((doc) => (
                <div key={doc.id} className="doc-card-item">
                  <div className="doc-card-left">
                    <div className="doc-icon-box">
                      <FileCheck size={18} />
                    </div>
                    <div className="doc-info">
                      <span className="doc-title">{doc.title}</span>
                      <span className="doc-sub">
                        {doc.type} • {doc.filename} • Attached on {doc.date}
                      </span>
                    </div>
                  </div>
                  <span className="badge badge-type" style={{ fontSize: '0.74rem' }}>
                    Preview Document <ExternalLink size={11} style={{ marginLeft: '4px' }} />
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Police Remarks (Editable if pending) */}
          {isPending && !showRejectForm && (
            <div>
              <h4 className="modal-section-title">Police Verification Remarks</h4>
              <textarea
                className="remarks-textarea"
                placeholder="Enter verification remarks, beat officer inquiry notes, or record check summary..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
          )}

          {/* Rejection Form Box */}
          {isPending && showRejectForm && (
            <div className="rejection-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#991b1b', fontWeight: '700' }}>
                <AlertTriangle size={18} />
                <span>Specify Official Rejection Ground</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#7f1d1d' }}>
                Select the legal or evidentiary basis for rejecting this worker's background clearance. This decision will be transmitted to the requesting company.
              </p>
              
              <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#7f1d1d', textTransform: 'uppercase' }}>
                Primary Rejection Reason:
              </label>
              <select
                className="rejection-select"
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
              >
                {WORKER_REJECTION_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>

              {selectedReason === 'Other Station Jurisdiction Discrepancy' && (
                <input
                  type="text"
                  placeholder="Specify other reason..."
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #f87171',
                    fontSize: '0.86rem'
                  }}
                />
              )}

              <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#7f1d1d', textTransform: 'uppercase' }}>
                Detailed Inquiry Findings:
              </label>
              <textarea
                className="remarks-textarea"
                placeholder="Detail case diary number, adverse findings, or reasons for non-clearance..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={3}
              />
            </div>
          )}

        </div>

        {/* Modal Footer Actions */}
        <div className="police-modal-footer">
          <button type="button" className="btn-police-secondary" onClick={onClose}>
            {isPending ? 'Cancel' : 'Close'}
          </button>

          {isPending && !showRejectForm && (
            <>
              <button
                type="button"
                className="btn-police-danger"
                onClick={() => setShowRejectForm(true)}
              >
                <ShieldAlert size={15} />
                Reject Verification
              </button>
              <button
                type="button"
                className="btn-police-primary"
                onClick={handleApprove}
              >
                <CheckCircle2 size={15} />
                Approve & Clear Worker
              </button>
            </>
          )}

          {isPending && showRejectForm && (
            <>
              <button
                type="button"
                className="btn-police-secondary"
                onClick={() => setShowRejectForm(false)}
              >
                Back
              </button>
              <button
                type="button"
                className="btn-police-danger"
                onClick={handleConfirmReject}
              >
                Confirm Rejection
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  );
}
