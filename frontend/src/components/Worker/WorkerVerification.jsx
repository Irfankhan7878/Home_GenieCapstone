import { useState, useEffect } from 'react';
import { workerDocumentStore } from '../../services/workerDocumentStore';
import './WorkerVerification.css';

export default function WorkerVerification({ currentUser, onNavigate }) {
  const [verification, setVerification] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  
  // Location & Address State
  const [address, setAddress] = useState({
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India'
  });
  const [serviceRadius, setServiceRadius] = useState(15);
  const [savingLocation, setSavingLocation] = useState(false);

  // Quick Upload Modal State
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadDocType, setUploadDocType] = useState('aadhaar');
  const [uploadDocNumber, setUploadDocNumber] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadFilePreview, setUploadFilePreview] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [verifData, docsData, locData] = await Promise.all([
        workerDocumentStore.getVerification(),
        workerDocumentStore.getDocuments(),
        Promise.resolve(workerDocumentStore.getStoredLocation())
      ]);

      if (verifData) setVerification(verifData);
      if (Array.isArray(docsData)) setDocuments(docsData);
      if (locData?.address) setAddress(locData.address);
      if (locData?.serviceRadius) setServiceRadius(locData.serviceRadius);
    } catch (err) {
      console.error('Error loading verification data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsubscribe = workerDocumentStore.subscribe(() => {
      loadData();
    });
    return () => unsubscribe();
  }, []);

  // Filter existing docs
  const aadhaarDoc = documents.find((d) => d.documentType === 'aadhaar');
  const panDoc = documents.find((d) => d.documentType === 'pan');
  const addressDoc = documents.find(
    (d) => d.documentType === 'address_proof' || d.documentType === 'voter_id' || d.documentType === 'ration_card'
  );
  const policeDoc = documents.find((d) => d.documentType === 'police_verification');
  const skillDoc = documents.find(
    (d) => d.documentType === 'skill_certificate' || d.documentType === 'trade_license'
  );

  // Compute progress percentage dynamically based strictly on verified inputs
  const hasAadhaar = !!aadhaarDoc && !!aadhaarDoc.documentNumber;
  const hasPan = !!panDoc && !!panDoc.documentNumber;
  const hasAddress = !!address.line1 && !!address.city && !!address.postalCode;
  const isApproved = verification?.status === 'approved';
  const isUnderReview = verification?.status === 'under_review';

  let progressCount = 0;
  if (hasAddress) progressCount += 25;
  if (hasAadhaar) progressCount += 25;
  if (hasPan) progressCount += 25;
  if (isApproved) progressCount += 25;
  else if (isUnderReview) progressCount += 10;

  // Save location & radius
  const handleSaveLocation = async (e) => {
    e.preventDefault();
    try {
      setSavingLocation(true);
      await workerDocumentStore.saveLocation({
        address,
        serviceRadius,
      });
      showToast('Operating address and coverage radius updated successfully!');
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to update location', 'error');
    } finally {
      setSavingLocation(false);
    }
  };

  // Quick document upload handler
  const handleQuickUpload = (type) => {
    setUploadDocType(type);
    const existing = documents.find((d) => d.documentType === type);
    setUploadDocNumber(existing?.documentNumber || '');
    setUploadFile(null);
    setUploadFilePreview(null);
    setUploadModalOpen(true);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFile(file);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (loadEvt) => {
        setUploadFilePreview(loadEvt.target.result);
      };
      reader.readAsDataURL(file);
    } else {
      setUploadFilePreview(null);
    }
  };

  const handleSubmitUploadDoc = async (e) => {
    e.preventDefault();
    if (!uploadDocNumber.trim()) {
      showToast('Please enter the document number', 'error');
      return;
    }
    if (!uploadFile && !uploadDocNumber) {
      showToast('Please select a file to upload', 'error');
      return;
    }

    try {
      setUploadingDoc(true);
      await workerDocumentStore.uploadDocument({
        documentType: uploadDocType,
        documentNumber: uploadDocNumber.trim(),
        fileName: uploadFile?.name || `${uploadDocType}_scanned_copy.pdf`,
        file: uploadFile,
      });

      showToast('Document uploaded successfully for verification!');
      setUploadModalOpen(false);
      loadData();
    } catch (err) {
      console.error('Document upload failed:', err);
      showToast(err.message || 'Failed to upload document', 'error');
    } finally {
      setUploadingDoc(false);
    }
  };

  // Final verification submission
  const handleSubmitVerification = async () => {
    if (!hasAadhaar) {
      showToast('Please upload your Aadhaar Card first', 'error');
      return;
    }
    if (!hasPan) {
      showToast('Please upload your PAN Card first', 'error');
      return;
    }
    if (!hasAddress) {
      showToast('Please provide your complete work location & address', 'error');
      return;
    }

    try {
      setSubmitting(true);
      await workerDocumentStore.submitVerification({
        notes: reviewNotes.trim() || 'Worker submitted verification documents (Aadhaar, PAN, Location).',
      });
      showToast('Verification request submitted successfully! Under admin review.');
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to submit for verification', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approved':
        return <span className="verif-status-badge badge-approved">Approved ✅</span>;
      case 'under_review':
        return <span className="verif-status-badge badge-review">Under Review 🔍</span>;
      case 'rejected':
        return <span className="verif-status-badge badge-rejected">Action Required ❌</span>;
      default:
        return <span className="verif-status-badge badge-pending">Pending ⚠️</span>;
    }
  };

  return (
    <div className="verif-page-container">
      {/* Toast Notification */}
      {toast && (
        <div className={`verif-toast-banner ${toast.type === 'error' ? 'toast-err' : 'toast-ok'}`}>
          <span>{toast.message}</span>
          <button className="toast-dismiss" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      {/* Top Header */}
      <div className="verif-top-header">
        <div className="verif-header-text">
          <div className="verif-badge-row">
            <span className="verif-tag-pill">Account Security & Trust</span>
            <span className="verif-mandatory-pill">Mandatory for High-Value Jobs</span>
          </div>
          <h1 className="verif-main-title">Worker Verification & Trust Center</h1>
          <p className="verif-subtitle">
            Complete your multi-tier verification with government-issued IDs and service location to become a trusted, certified Karmika Professional.
          </p>
        </div>
        <div className="verif-header-actions">
          <button 
            type="button" 
            className="verif-btn-secondary"
            onClick={() => onNavigate?.('/worker/documents')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-svg-icon">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            Manage Document Vault
          </button>
        </div>
      </div>

      {/* Verification Status Hero Card */}
      <div className={`verif-hero-card card-${verification?.status || 'pending'}`}>
        <div className="hero-status-left">
          <div className="hero-status-icon-box">
            {isApproved ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="hero-icon-svg icon-success">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <polyline points="9 12 11 14 15 10" />
              </svg>
            ) : isUnderReview ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="hero-icon-svg icon-review">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            ) : verification?.status === 'rejected' ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="hero-icon-svg icon-rejected">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="hero-icon-svg icon-pending">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            )}
          </div>
          <div className="hero-status-content">
            <div className="hero-status-title-row">
              <h2 className="hero-status-headline">
                {isApproved
                  ? 'Karmika Certified Professional ✅'
                  : isUnderReview
                  ? 'Verification In Progress'
                  : verification?.status === 'rejected'
                  ? 'Verification Action Required'
                  : 'Account Verification Pending'}
              </h2>
              {getStatusBadge(verification?.status || 'pending')}
            </div>
            <p className="hero-status-desc">
              {isApproved
                ? 'Your documents and background credentials have been verified. You enjoy 100% job acceptance access, priority dispatch, and guaranteed direct payouts.'
                : isUnderReview
                ? 'Your Aadhaar, PAN, and address proof are currently being reviewed by Karmika administrative verification desk. Review typically completes within 24 to 48 hours.'
                : verification?.status === 'rejected'
                ? `Submission requires revision: ${verification.notes || 'Please re-upload clear copies of your documents.'}`
                : 'Upload your Aadhaar Card, PAN Card, and verify your service location to unlock full platform features and direct customer bookings.'}
            </p>
            {verification?.submittedAt && (
              <div className="hero-meta-row">
                <span><strong>Submitted:</strong> {new Date(verification.submittedAt).toLocaleDateString()}</span>
                {verification.reviewedAt && (
                  <span><strong>Reviewed:</strong> {new Date(verification.reviewedAt).toLocaleDateString()}</span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Verification Progress Bar */}
        <div className="hero-progress-right">
          <div className="progress-num-group">
            <span className="progress-num-big">{progressCount}%</span>
            <span className="progress-num-label">Verified</span>
          </div>
          <div className="progress-track-bar">
            <div className="progress-fill-bar" style={{ width: `${progressCount}%` }}></div>
          </div>
          <p className="progress-sub-hint">
            {progressCount === 100
              ? 'All requirements satisfied!'
              : `${Math.ceil((100 - progressCount) / 25)} steps remaining for 100% score`}
          </p>
        </div>
      </div>

      {/* Stepper Grid with Scoped Classes */}
      <div className="verif-steps-grid">
        <div className={`verif-step-card ${hasAddress ? 'verif-step-done' : 'verif-step-active'}`}>
          <div className="verif-step-num">1</div>
          <div className="verif-step-info">
            <h3 className="verif-step-title">Location & Coverage</h3>
            <p className="verif-step-desc">Operating address & radius</p>
            <span className="verif-step-tag">{hasAddress ? 'Completed ✓' : 'Required'}</span>
          </div>
        </div>

        <div className={`verif-step-card ${hasAadhaar ? 'verif-step-done' : 'verif-step-active'}`}>
          <div className="verif-step-num">2</div>
          <div className="verif-step-info">
            <h3 className="verif-step-title">Aadhaar Card</h3>
            <p className="verif-step-desc">UIDAI Identity & Photo</p>
            <span className="verif-step-tag">{hasAadhaar ? 'Uploaded ✓' : 'Mandatory'}</span>
          </div>
        </div>

        <div className={`verif-step-card ${hasPan ? 'verif-step-done' : 'verif-step-active'}`}>
          <div className="verif-step-num">3</div>
          <div className="verif-step-info">
            <h3 className="verif-step-title">PAN Card</h3>
            <p className="verif-step-desc">Tax & Bank Compliance</p>
            <span className="verif-step-tag">{hasPan ? 'Uploaded ✓' : 'Mandatory'}</span>
          </div>
        </div>

        <div className={`verif-step-card ${isApproved || isUnderReview ? 'verif-step-done' : ''}`}>
          <div className="verif-step-num">4</div>
          <div className="verif-step-info">
            <h3 className="verif-step-title">Admin Approval</h3>
            <p className="verif-step-desc">Karmika Pro Badge</p>
            <span className="verif-step-tag">
              {isApproved ? 'Verified ✓' : isUnderReview ? 'Under Review' : 'Final Step'}
            </span>
          </div>
        </div>
      </div>

      {/* Two Column Section: Location Module + Document Checklist */}
      <div className="verif-main-grid">
        {/* Left Column: Location & Service Hub Verification */}
        <div className="verif-column">
          <div className="verif-card location-verification-card">
            <div className="card-top-row">
              <div className="card-title-combo">
                <div className="card-icon-round icon-location">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </div>
                <div>
                  <h3 className="card-heading">Service Hub & Operating Address</h3>
                  <p className="card-caption">Where you work and accept customer requests</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveLocation} className="location-form">
              <div className="form-group-full">
                <label className="input-label">Operating / Base Address (Street, Building, Colony)</label>
                <input
                  type="text"
                  className="text-input"
                  placeholder="e.g. Shop 14, Main Market, Phase 7"
                  value={address.line1}
                  onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                  required
                />
              </div>

              <div className="form-row-three">
                <div>
                  <label className="input-label">City</label>
                  <input
                    type="text"
                    className="text-input"
                    placeholder="e.g. Mohali"
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="input-label">State</label>
                  <input
                    type="text"
                    className="text-input"
                    placeholder="e.g. Punjab"
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="input-label">PIN Code</label>
                  <input
                    type="text"
                    className="text-input"
                    placeholder="e.g. 160062"
                    maxLength={6}
                    value={address.postalCode}
                    onChange={(e) => setAddress({ ...address, postalCode: e.target.value.replace(/\D/g, '') })}
                    required
                  />
                </div>
              </div>

              {/* Service Radius Slider */}
              <div className="radius-slider-group">
                <div className="radius-label-row">
                  <span className="input-label">Service Operational Radius</span>
                  <span className="radius-value-badge">{serviceRadius} km coverage</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="50"
                  step="5"
                  className="range-slider"
                  value={serviceRadius}
                  onChange={(e) => setServiceRadius(e.target.value)}
                />
                <div className="radius-marks">
                  <span>5 km (Local)</span>
                  <span>25 km (Standard)</span>
                  <span>50 km (Wide Metro)</span>
                </div>
              </div>

              <div className="location-form-actions">
                <button type="submit" className="save-location-btn" disabled={savingLocation}>
                  {savingLocation ? 'Saving Address...' : 'Save Location & Coverage'}
                </button>
              </div>
            </form>
          </div>

          {/* Verification Benefits Card */}
          <div className="verif-card benefits-card">
            <h3 className="benefits-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="star-icon">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              Why Verification Matters on Karmika
            </h3>
            <ul className="benefits-list">
              <li>
                <div className="benefit-check">✓</div>
                <div>
                  <strong>Official Verified Pro Shield</strong>
                  <p>Displayed beside your name to customers and corporate hiring partners.</p>
                </div>
              </li>
              <li>
                <div className="benefit-check">✓</div>
                <div>
                  <strong>Priority Job Dispatch Algorithm</strong>
                  <p>Verified workers receive new job broadcasts 30 seconds ahead of unverified workers.</p>
                </div>
              </li>
              <li>
                <div className="benefit-check">✓</div>
                <div>
                  <strong>Higher Earning Potential (Up to 35% more)</strong>
                  <p>Customers pay premium rates for verified plumbers, electricians, and technicians.</p>
                </div>
              </li>
              <li>
                <div className="benefit-check">✓</div>
                <div>
                  <strong>Direct Bank & UPI Payouts</strong>
                  <p>Immediate daily withdrawals without administrative holding periods.</p>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Column: Required Documents Checklist */}
        <div className="verif-column">
          <div className="verif-card docs-checklist-card">
            <div className="card-top-row">
              <div className="card-title-combo">
                <div className="card-icon-round icon-id">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="3" width="20" height="14" rx="2" />
                    <line x1="8" y1="21" x2="16" y2="21" />
                    <line x1="12" y1="17" x2="12" y2="21" />
                  </svg>
                </div>
                <div>
                  <h3 className="card-heading">Required Documents Checklist</h3>
                  <p className="card-caption">All documents are encrypted and stored in Karmika compliance vault</p>
                </div>
              </div>
            </div>

            <div className="docs-items-list">
              {/* 1. Aadhaar Card */}
              <div className={`doc-item-row ${aadhaarDoc ? 'item-verified' : 'item-missing'}`}>
                <div className="doc-item-left">
                  <div className="doc-type-icon">🪪</div>
                  <div className="doc-item-details">
                    <div className="doc-item-header">
                      <h4 className="doc-item-name">Aadhaar Card (UIDAI)</h4>
                      <span className="badge-req">Mandatory</span>
                    </div>
                    <p className="doc-item-desc">Proof of identity, date of birth and Indian citizenship.</p>
                    {aadhaarDoc ? (
                      <div className="doc-existing-meta">
                        <span className="doc-number-pill">Number: {aadhaarDoc.documentNumber}</span>
                        {getStatusBadge(aadhaarDoc.verificationStatus)}
                      </div>
                    ) : (
                      <span className="text-missing">Not uploaded yet</span>
                    )}
                  </div>
                </div>
                <div className="doc-item-action">
                  <button 
                    type="button" 
                    className={aadhaarDoc ? 'btn-replace-doc' : 'btn-upload-action'}
                    onClick={() => handleQuickUpload('aadhaar')}
                  >
                    {aadhaarDoc ? 'Update / Replace' : 'Upload Aadhaar'}
                  </button>
                </div>
              </div>

              {/* 2. PAN Card */}
              <div className={`doc-item-row ${panDoc ? 'item-verified' : 'item-missing'}`}>
                <div className="doc-item-left">
                  <div className="doc-type-icon">💳</div>
                  <div className="doc-item-details">
                    <div className="doc-item-header">
                      <h4 className="doc-item-name">PAN Card (Income Tax)</h4>
                      <span className="badge-req">Mandatory</span>
                    </div>
                    <p className="doc-item-desc">Required for tax verification and direct payouts to your bank/UPI.</p>
                    {panDoc ? (
                      <div className="doc-existing-meta">
                        <span className="doc-number-pill">Number: {panDoc.documentNumber}</span>
                        {getStatusBadge(panDoc.verificationStatus)}
                      </div>
                    ) : (
                      <span className="text-missing">Not uploaded yet</span>
                    )}
                  </div>
                </div>
                <div className="doc-item-action">
                  <button 
                    type="button" 
                    className={panDoc ? 'btn-replace-doc' : 'btn-upload-action'}
                    onClick={() => handleQuickUpload('pan')}
                  >
                    {panDoc ? 'Update / Replace' : 'Upload PAN'}
                  </button>
                </div>
              </div>

              {/* 3. Address Proof */}
              <div className={`doc-item-row ${addressDoc ? 'item-verified' : 'item-optional'}`}>
                <div className="doc-item-left">
                  <div className="doc-type-icon">📍</div>
                  <div className="doc-item-details">
                    <div className="doc-item-header">
                      <h4 className="doc-item-name">Address / Location Proof</h4>
                      <span className="badge-rec">Recommended</span>
                    </div>
                    <p className="doc-item-desc">Electricity bill, Rent agreement, or Voter ID matching your service hub.</p>
                    {addressDoc ? (
                      <div className="doc-existing-meta">
                        <span className="doc-number-pill">{addressDoc.documentNumber}</span>
                        {getStatusBadge(addressDoc.verificationStatus)}
                      </div>
                    ) : (
                      <span className="text-missing">Optional or use Aadhaar address</span>
                    )}
                  </div>
                </div>
                <div className="doc-item-action">
                  <button 
                    type="button" 
                    className="btn-replace-doc"
                    onClick={() => handleQuickUpload('address_proof')}
                  >
                    {addressDoc ? 'Update' : 'Upload Proof'}
                  </button>
                </div>
              </div>

              {/* 4. Police Clearance Certificate (PVC) */}
              <div className={`doc-item-row ${policeDoc ? 'item-verified' : 'item-optional'}`}>
                <div className="doc-item-left">
                  <div className="doc-type-icon">👮</div>
                  <div className="doc-item-details">
                    <div className="doc-item-header">
                      <h4 className="doc-item-name">Police Verification Certificate</h4>
                      <span className="badge-vip">Gold Badge</span>
                    </div>
                    <p className="doc-item-desc">Character certificate issued by state police department. Unlocks enterprise bookings.</p>
                    {policeDoc ? (
                      <div className="doc-existing-meta">
                        <span className="doc-number-pill">{policeDoc.documentNumber}</span>
                        {getStatusBadge(policeDoc.verificationStatus)}
                      </div>
                    ) : (
                      <span className="text-missing">Recommended for maximum trust</span>
                    )}
                  </div>
                </div>
                <div className="doc-item-action">
                  <button 
                    type="button" 
                    className="btn-replace-doc"
                    onClick={() => handleQuickUpload('police_verification')}
                  >
                    {policeDoc ? 'Update' : 'Upload PVC'}
                  </button>
                </div>
              </div>

              {/* 5. Skill / Trade License Certificate */}
              <div className={`doc-item-row ${skillDoc ? 'item-verified' : 'item-optional'}`}>
                <div className="doc-item-left">
                  <div className="doc-type-icon">📜</div>
                  <div className="doc-item-details">
                    <div className="doc-item-header">
                      <h4 className="doc-item-name">Skill / ITI Certificate</h4>
                      <span className="badge-optional">Optional</span>
                    </div>
                    <p className="doc-item-desc">Vocational training, ITI diploma, or government trade license.</p>
                    {skillDoc ? (
                      <div className="doc-existing-meta">
                        <span className="doc-number-pill">{skillDoc.documentNumber}</span>
                        {getStatusBadge(skillDoc.verificationStatus)}
                      </div>
                    ) : (
                      <span className="text-missing">Add to boost hourly rate</span>
                    )}
                  </div>
                </div>
                <div className="doc-item-action">
                  <button 
                    type="button" 
                    className="btn-replace-doc"
                    onClick={() => handleQuickUpload('skill_certificate')}
                  >
                    {skillDoc ? 'Update' : 'Upload Skill Cert'}
                  </button>
                </div>
              </div>
            </div>

            {/* Submission Form Section */}
            <div className="submission-box">
              <div className="submission-box-header">
                <h4>Submit Verification Application</h4>
                <p>Ensure your Aadhaar, PAN, and address are accurate before submitting.</p>
              </div>

              <div className="submission-input-group">
                <label className="input-label">Notes for Karmika Verification Officer (Optional)</label>
                <textarea
                  className="submission-textarea"
                  rows={2}
                  placeholder="e.g. 'Uploaded updated Aadhaar with new address. Available for inspection.'"
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                />
              </div>

              <div className="submission-action-bar">
                <button
                  type="button"
                  className="submit-verif-btn"
                  onClick={handleSubmitVerification}
                  disabled={submitting || !hasAadhaar || !hasPan || !hasAddress}
                >
                  {submitting ? (
                    <>
                      <span className="spinner-mini"></span>
                      Submitting for Review...
                    </>
                  ) : isUnderReview ? (
                    'Re-submit Verification Request'
                  ) : (
                    'Submit Account for Full Verification →'
                  )}
                </button>
              </div>

              {!hasAadhaar || !hasPan || !hasAddress ? (
                <p className="submission-warning">
                  ⚠️ Please upload both <strong>Aadhaar Card</strong>, <strong>PAN Card</strong>, and fill your <strong>Base Address</strong> to activate submission.
                </p>
              ) : (
                <p className="submission-ready">
                  ✅ All mandatory credentials ready. Click submit to initiate verification review.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Upload Modal */}
      {uploadModalOpen && (
        <div className="modal-backdrop-verif" onClick={() => setUploadModalOpen(false)}>
          <div className="modal-dialog-verif" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-verif">
              <div className="modal-title-wrap">
                <span className="modal-type-emoji">
                  {uploadDocType === 'aadhaar' ? '🪪' : uploadDocType === 'pan' ? '💳' : uploadDocType === 'police_verification' ? '👮' : '📍'}
                </span>
                <div>
                  <h3 className="modal-heading">
                    Upload {uploadDocType === 'aadhaar' ? 'Aadhaar Card' : uploadDocType === 'pan' ? 'PAN Card' : uploadDocType === 'police_verification' ? 'Police Clearance Certificate' : 'Location / Address Proof'}
                  </h3>
                  <p className="modal-subheading">Scanned copy, photo, or PDF (Max 10MB)</p>
                </div>
              </div>
              <button 
                type="button" 
                className="modal-close-btn" 
                onClick={() => setUploadModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmitUploadDoc} className="modal-form-verif">
              <div className="form-group">
                <label className="input-label">Document Identification Number</label>
                <input
                  type="text"
                  className="text-input"
                  placeholder={
                    uploadDocType === 'aadhaar'
                      ? 'e.g. 5489 1234 5678 (12 digits)'
                      : uploadDocType === 'pan'
                      ? 'e.g. ABCDE1234F (10 characters)'
                      : 'e.g. Document / Certificate Number'
                  }
                  value={uploadDocNumber}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (uploadDocType === 'pan') {
                      setUploadDocNumber(val.toUpperCase());
                    } else {
                      setUploadDocNumber(val);
                    }
                  }}
                  required
                />
              </div>

              <div className="form-group">
                <label className="input-label">Upload Scanned Document / Photo</label>
                <div className="file-drop-area">
                  <input
                    type="file"
                    id="verif-file-input"
                    className="file-hidden-input"
                    accept="image/*,application/pdf"
                    onChange={handleFileSelect}
                  />
                  <label htmlFor="verif-file-input" className="file-drop-label">
                    {uploadFile ? (
                      <div className="file-selected-info">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="file-ok-icon">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <strong>{uploadFile.name}</strong>
                        <span>({(uploadFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                        <span className="file-change-hint">Click to change file</span>
                      </div>
                    ) : (
                      <div className="file-empty-info">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="file-upload-icon">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="17 8 12 3 7 8" />
                          <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                        <strong>Click or drag file to upload</strong>
                        <p>Supports JPG, PNG, PDF or WebP up to 10MB</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              {/* Image Preview if available */}
              {uploadFilePreview && (
                <div className="file-preview-wrap">
                  <span className="preview-label">Document Visual Preview:</span>
                  <img src={uploadFilePreview} alt="Document Preview" className="file-preview-img" />
                </div>
              )}

              <div className="modal-actions-verif">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setUploadModalOpen(false)}
                  disabled={uploadingDoc}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-submit-btn"
                  disabled={uploadingDoc || !uploadDocNumber}
                >
                  {uploadingDoc ? (
                    <>
                      <span className="spinner-mini"></span>
                      Uploading & Encrypting...
                    </>
                  ) : (
                    'Confirm & Save Document'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
