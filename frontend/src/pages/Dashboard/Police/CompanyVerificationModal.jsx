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
import { COMPANY_REJECTION_REASONS } from '../../../data/policeMockData';

export default function CompanyVerificationModal({ request, onClose, onApprove, onReject }) {
  const [remarks, setRemarks] = useState(request?.remarks || '');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [selectedReason, setSelectedReason] = useState(COMPANY_REJECTION_REASONS[0]);
  const [customReason, setCustomReason] = useState('');

  if (!request) return null;

  const isPending = request.status === 'pending';

  const authName = typeof request.authorizedPerson === 'object' && request.authorizedPerson
    ? request.authorizedPerson.name
    : typeof request.authorizedPerson === 'string'
      ? request.authorizedPerson
      : 'Representative';

  const authDesignation = typeof request.authorizedPerson === 'object' && request.authorizedPerson
    ? request.authorizedPerson.designation
    : 'Authorized Signatory';

  const authPhone = typeof request.authorizedPerson === 'object' && request.authorizedPerson
    ? request.authorizedPerson.phone || request.contactPhone
    : request.contactPhone || 'N/A';

  const docsList = Array.isArray(request.documents) ? request.documents : [];

  const handleApprove = () => {
    onApprove(request.id, remarks);
    onClose();
  };

  const handleConfirmReject = () => {
    const finalReason = selectedReason === 'Other Regulatory Non-Compliance' && customReason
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
              <h3>{request.companyName}</h3>
              <p>Employer / Cooperative Verification Request • CIN: {request.cin}</p>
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
          
          {/* Status Banner */}
          {request.status === 'rejected' && (
            <div className="rejection-box" style={{ margin: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#b91c1c', fontWeight: '700' }}>
                <ShieldAlert size={18} />
                <span>Verification Rejected on {request.verifiedAt || 'Recent'}</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#7f1d1d' }}>
                <strong>Grounds for Rejection:</strong> {request.rejectionReason}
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
                <span>Company Background & Registration Cleared on {request.verifiedAt || 'Recent'}</span>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#065f46' }}>
                Cooperative / Employer is authorized to post jobs and employ verified tradespeople on Karmika.
              </p>
            </div>
          )}

          {/* Company Details */}
          <div>
            <h4 className="modal-section-title">
              <Building2 size={16} /> Commercial & Statutory Information
            </h4>
            <div className="details-grid grid-3">
              <div className="detail-item">
                <span className="detail-label">Legal Name</span>
                <span className="detail-value">{request.companyName}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">CIN / Registration No.</span>
                <span className="detail-value table-id-tag">{request.cin}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Organization Structure</span>
                <span className="detail-value">{request.companyType}</span>
              </div>
              <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                <span className="detail-label">Registered Office Address</span>
                <span className="detail-value">{request.address}, {request.city}, {request.state}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Official Contact</span>
                <span className="detail-value">{request.contactPhone}</span>
              </div>
            </div>
          </div>

          {/* Authorized Person */}
          <div>
            <h4 className="modal-section-title">
              <User size={16} /> Authorized Signatory / Nodal Representative
            </h4>
            <div className="details-grid grid-3">
              <div className="detail-item">
                <span className="detail-label">Representative Name</span>
                <span className="detail-value">{authName}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Designation</span>
                <span className="detail-value">{authDesignation}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Direct Contact</span>
                <span className="detail-value">{authPhone}</span>
              </div>
            </div>
          </div>

          {/* Verification Station Jurisdiction */}
          <div>
            <h4 className="modal-section-title">
              <ShieldCheck size={16} /> Police Station Jurisdiction
            </h4>
            <div className="details-grid">
              <div className="detail-item">
                <span className="detail-label">Reviewing Station</span>
                <span className="detail-value">{request.policeStation || 'Central Police Station, Chandigarh'}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Police Division</span>
                <span className="detail-value">{request.stationDistrict || 'Chandigarh Central Division'}</span>
              </div>
            </div>
          </div>

          {/* Documents */}
          <div>
            <h4 className="modal-section-title">
              <FileText size={16} /> Attached Statutory & Premises Documents
            </h4>
            <div className="doc-cards-list">
              {docsList.length > 0 ? (
                docsList.map((doc, idx) => (
                  <div key={doc.id || idx} className="doc-card-item">
                    <div className="doc-card-left">
                      <div className="doc-icon-box">
                        <FileCheck size={18} />
                      </div>
                      <div className="doc-info">
                        <span className="doc-title">{doc.title || 'Statutory Registration'}</span>
                        <span className="doc-sub">
                          {doc.type || 'Document'} • {doc.filename || 'attachment.pdf'} {doc.date ? `• Attached on ${doc.date}` : ''}
                        </span>
                      </div>
                    </div>
                    <span className="badge badge-type" style={{ fontSize: '0.74rem' }}>
                      Preview Document <ExternalLink size={11} style={{ marginLeft: '4px' }} />
                    </span>
                  </div>
                ))
              ) : (
                <div style={{ color: '#64748b', fontSize: '0.84rem', padding: '12px 0' }}>
                  Statutory proof documents attached with registration record.
                </div>
              )}
            </div>
          </div>

          {/* Police Remarks (Editable if pending) */}
          {isPending && !showRejectForm && (
            <div>
              <h4 className="modal-section-title">Station Inspection Remarks</h4>
              <textarea
                className="remarks-textarea"
                placeholder="Enter physical site inspection verification notes, statutory record checks..."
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
                <span>Select Company Verification Rejection Ground</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#7f1d1d' }}>
                Specify the regulatory, identity, or physical premises ground for rejecting this employer.
              </p>
              
              <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#7f1d1d', textTransform: 'uppercase' }}>
                Primary Rejection Reason:
              </label>
              <select
                className="rejection-select"
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
              >
                {COMPANY_REJECTION_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>

              {selectedReason === 'Other Regulatory Non-Compliance' && (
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
                Detailed Inspection & Grounds Summary:
              </label>
              <textarea
                className="remarks-textarea"
                placeholder="Document discrepancies, physical visit findings, missing approvals..."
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
                Reject Company
              </button>
              <button
                type="button"
                className="btn-police-primary"
                onClick={handleApprove}
              >
                <CheckCircle2 size={15} />
                Approve & Verify Company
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
