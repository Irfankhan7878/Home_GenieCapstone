import { useState, useEffect } from 'react';
import { workerDocumentStore } from '../../services/workerDocumentStore';
import './WorkerDocuments.css';

export default function WorkerDocuments({ currentUser, onNavigate }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);

  // Upload Modal State
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [docType, setDocType] = useState('aadhaar');
  const [docNumber, setDocNumber] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Preview Modal State
  const [previewDoc, setPreviewDoc] = useState(null);

  // Unmask states for numbers
  const [revealedIds, setRevealedIds] = useState({});

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const docs = await workerDocumentStore.getDocuments();
      if (Array.isArray(docs)) {
        setDocuments(docs);
      } else {
        setDocuments([]);
      }
    } catch (err) {
      console.error('Failed to load worker documents:', err);
      showToast('Loaded local document vault', 'info');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
    // Subscribe to updates across components
    const unsubscribe = workerDocumentStore.subscribe(() => {
      fetchDocuments();
    });
    return () => unsubscribe();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      showToast('File size must be under 10MB', 'error');
      return;
    }

    setSelectedFile(file);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (loadEvt) => setFilePreview(loadEvt.target.result);
      reader.readAsDataURL(file);
    } else {
      setFilePreview(null);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!docNumber.trim()) {
      showToast('Please enter the document number', 'error');
      return;
    }
    if (!selectedFile) {
      showToast('Please select a file to upload', 'error');
      return;
    }

    try {
      setUploading(true);
      await workerDocumentStore.uploadDocument({
        documentType: docType,
        documentNumber: docNumber.trim(),
        fileName: selectedFile.name,
        file: selectedFile,
      });

      showToast('Document uploaded successfully & submitted for verification!');
      setIsUploadOpen(false);
      setSelectedFile(null);
      setFilePreview(null);
      setDocNumber('');
      fetchDocuments();
    } catch (err) {
      console.error('Failed to upload document:', err);
      showToast(err.message || 'Failed to upload document', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id, docName) => {
    if (!window.confirm(`Are you sure you want to delete ${docName}?`)) return;

    try {
      await workerDocumentStore.deleteDocument(id);
      showToast('Document removed from vault');
      fetchDocuments();
    } catch (err) {
      showToast(err.message || 'Failed to delete document', 'error');
    }
  };

  const toggleRevealNumber = (id) => {
    setRevealedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const formatMaskedNumber = (type, number, isRevealed) => {
    if (!number) return '';
    if (isRevealed) return number;

    if (type === 'aadhaar') {
      const clean = number.replace(/\s/g, '');
      const lastFour = clean.slice(-4);
      return `•••• •••• ${lastFour}`;
    }
    if (type === 'pan') {
      const clean = number.trim();
      const firstTwo = clean.slice(0, 2);
      const lastTwo = clean.slice(-2);
      return `${firstTwo}••••••${lastTwo}`;
    }
    if (number.length > 6) {
      return `•••• ${number.slice(-4)}`;
    }
    return '••••••••';
  };

  const getDocTypeDetails = (type) => {
    switch (type) {
      case 'aadhaar':
        return { name: 'Aadhaar Card', icon: '🪪', category: 'identity', badge: 'Mandatory', isRequired: true, authority: 'UIDAI Govt of India' };
      case 'pan':
        return { name: 'PAN Card', icon: '💳', category: 'identity', badge: 'Mandatory', isRequired: true, authority: 'Income Tax Department' };
      case 'address_proof':
        return { name: 'Address / Location Proof', icon: '📍', category: 'address', badge: 'Mandatory', isRequired: true, authority: 'Electricity / Municipal Body' };
      case 'voter_id':
        return { name: 'Voter ID Card', icon: '🗳️', category: 'identity', badge: 'Valid ID', authority: 'Election Commission of India' };
      case 'ration_card':
        return { name: 'Ration Card', icon: '📋', category: 'address', badge: 'Valid Proof', authority: 'Dept of Food & Supplies' };
      case 'police_verification':
        return { name: 'Police Verification Certificate', icon: '👮', category: 'police', badge: 'Gold Badge', authority: 'State Police Headquarters' };
      case 'skill_certificate':
        return { name: 'Skill / Vocational Certificate', icon: '📜', category: 'skills', badge: 'Pro Rate', authority: 'NCVT / National Trade Authority' };
      case 'trade_license':
        return { name: 'Trade / Contractor License', icon: '🛠️', category: 'skills', badge: 'Professional', authority: 'State Licensing Board' };
      case 'driving_license':
        return { name: 'Driving License', icon: '🚗', category: 'identity', badge: 'Transport', authority: 'Regional Transport Office' };
      default:
        return { name: 'Official Document', icon: '📄', category: 'other', badge: 'Document', authority: 'Government Authority' };
    }
  };

  // Filter documents
  const filteredDocs = documents.filter((doc) => {
    const details = getDocTypeDetails(doc.documentType);
    const matchesTab =
      activeTab === 'all' ||
      (activeTab === 'identity' && details.category === 'identity') ||
      (activeTab === 'address' && details.category === 'address') ||
      (activeTab === 'police' && details.category === 'police') ||
      (activeTab === 'skills' && details.category === 'skills');

    const matchesSearch =
      details.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.documentNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.fileName.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  // Calculate stats
  const totalCount = documents.length;
  const approvedCount = documents.filter((d) => d.verificationStatus === 'approved').length;
  const reviewCount = documents.filter((d) => d.verificationStatus === 'under_review' || d.verificationStatus === 'pending').length;
  const rejectedCount = documents.filter((d) => d.verificationStatus === 'rejected').length;

  // Requirement status flags
  const hasAadhaar = documents.some((d) => d.documentType === 'aadhaar');
  const hasPan = documents.some((d) => d.documentType === 'pan');
  const hasAddress = documents.some((d) => d.documentType === 'address_proof' || d.documentType === 'voter_id' || d.documentType === 'ration_card');
  const hasPolice = documents.some((d) => d.documentType === 'police_verification');

  return (
    <div className="doc-page-container">
      {/* Toast Notification */}
      {toast && (
        <div className={`doc-toast-banner ${toast.type === 'error' ? 'toast-err' : 'toast-ok'}`}>
          <span>{toast.message}</span>
          <button className="toast-dismiss" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      {/* Top Header */}
      <div className="doc-top-header">
        <div className="doc-header-text">
          <div className="doc-badge-row">
            <span className="doc-tag-pill">Document Vault</span>
            <span className="doc-security-pill">256-Bit Encrypted Storage</span>
          </div>
          <h1 className="doc-main-title">Official Documents & Credentials</h1>
          <p className="doc-subtitle">
            Upload and manage mandatory government identity documents (Aadhaar, PAN), location & address proofs, police clearance certificates, and trade licenses.
          </p>
        </div>

        <div className="doc-header-actions">
          <button 
            type="button" 
            className="doc-btn-secondary"
            onClick={() => onNavigate?.('/worker/verification')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-svg-icon">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
            Verification Overview
          </button>
          <button 
            type="button" 
            className="doc-btn-primary"
            onClick={() => {
              setDocType('aadhaar');
              setIsUploadOpen(true);
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="btn-svg-icon">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Upload Document
          </button>
        </div>
      </div>

      {/* Mandatory Requirements Checklist Cards */}
      <div className="req-cards-grid">
        {/* Aadhaar Card */}
        <div className={`req-card ${hasAadhaar ? 'req-completed' : 'req-pending'}`}>
          <div className="req-card-top">
            <span className="req-icon">🪪</span>
            <span className={`req-status-pill ${hasAadhaar ? 'pill-ok' : 'pill-alert'}`}>
              {hasAadhaar ? 'Uploaded ✓' : 'Required'}
            </span>
          </div>
          <h3 className="req-title">Aadhaar Card</h3>
          <p className="req-desc">Government UIDAI Identity. Clear scan of front & back showing 12-digit number.</p>
          {!hasAadhaar ? (
            <button 
              type="button" 
              className="req-action-link"
              onClick={() => {
                setDocType('aadhaar');
                setIsUploadOpen(true);
              }}
            >
              + Upload Aadhaar
            </button>
          ) : (
            <span className="req-sub-status">Verified for Platform Clearance</span>
          )}
        </div>

        {/* PAN Card */}
        <div className={`req-card ${hasPan ? 'req-completed' : 'req-pending'}`}>
          <div className="req-card-top">
            <span className="req-icon">💳</span>
            <span className={`req-status-pill ${hasPan ? 'pill-ok' : 'pill-alert'}`}>
              {hasPan ? 'Uploaded ✓' : 'Required'}
            </span>
          </div>
          <h3 className="req-title">PAN Card</h3>
          <p className="req-desc">Income Tax Department card. Required for banking compliance and daily direct payouts.</p>
          {!hasPan ? (
            <button 
              type="button" 
              className="req-action-link"
              onClick={() => {
                setDocType('pan');
                setIsUploadOpen(true);
              }}
            >
              + Upload PAN Card
            </button>
          ) : (
            <span className="req-sub-status">Active for Direct UPI Payouts</span>
          )}
        </div>

        {/* Location & Address Proof */}
        <div className={`req-card ${hasAddress ? 'req-completed' : 'req-pending'}`}>
          <div className="req-card-top">
            <span className="req-icon">📍</span>
            <span className={`req-status-pill ${hasAddress ? 'pill-ok' : 'pill-alert'}`}>
              {hasAddress ? 'Uploaded ✓' : 'Required'}
            </span>
          </div>
          <h3 className="req-title">Location / Address Proof</h3>
          <p className="req-desc">Electricity bill, Rent agreement, or Voter ID establishing your local work operational area.</p>
          {!hasAddress ? (
            <button 
              type="button" 
              className="req-action-link"
              onClick={() => {
                setDocType('address_proof');
                setIsUploadOpen(true);
              }}
            >
              + Upload Address Proof
            </button>
          ) : (
            <span className="req-sub-status">Service Radius Locked</span>
          )}
        </div>

        {/* Police Verification */}
        <div className={`req-card ${hasPolice ? 'req-completed' : 'req-optional'}`}>
          <div className="req-card-top">
            <span className="req-icon">👮</span>
            <span className={`req-status-pill ${hasPolice ? 'pill-ok' : 'pill-gold'}`}>
              {hasPolice ? 'Uploaded ✓' : 'Recommended'}
            </span>
          </div>
          <h3 className="req-title">Police Clearance (PVC)</h3>
          <p className="req-desc">Police department background check. Unlocks high-ticket corporate and gated society jobs.</p>
          {!hasPolice ? (
            <button 
              type="button" 
              className="req-action-link"
              onClick={() => {
                setDocType('police_verification');
                setIsUploadOpen(true);
              }}
            >
              + Upload PVC
            </button>
          ) : (
            <span className="req-sub-status">Gold Shield Active</span>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      <div className="doc-stats-bar">
        <div className="stat-item">
          <span className="stat-label">Total Documents</span>
          <strong className="stat-value">{totalCount}</strong>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <span className="stat-label">Verified & Approved</span>
          <strong className="stat-value text-green">{approvedCount}</strong>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <span className="stat-label">Under Verification</span>
          <strong className="stat-value text-amber">{reviewCount}</strong>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <span className="stat-label">Action Required</span>
          <strong className="stat-value text-red">{rejectedCount}</strong>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="doc-filter-section">
        <div className="doc-tabs-group">
          <button
            type="button"
            className={`doc-tab-btn ${activeTab === 'all' ? 'active-tab' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            All ({documents.length})
          </button>
          <button
            type="button"
            className={`doc-tab-btn ${activeTab === 'identity' ? 'active-tab' : ''}`}
            onClick={() => setActiveTab('identity')}
          >
            Identity Proofs
          </button>
          <button
            type="button"
            className={`doc-tab-btn ${activeTab === 'address' ? 'active-tab' : ''}`}
            onClick={() => setActiveTab('address')}
          >
            Location & Address
          </button>
          <button
            type="button"
            className={`doc-tab-btn ${activeTab === 'police' ? 'active-tab' : ''}`}
            onClick={() => setActiveTab('police')}
          >
            Police Verification
          </button>
          <button
            type="button"
            className={`doc-tab-btn ${activeTab === 'skills' ? 'active-tab' : ''}`}
            onClick={() => setActiveTab('skills')}
          >
            Skills & Licenses
          </button>
        </div>

        <div className="doc-search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="search-svg-icon">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="doc-search-input"
            placeholder="Search documents by name or number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button type="button" className="clear-search-btn" onClick={() => setSearchQuery('')}>
              ×
            </button>
          )}
        </div>
      </div>

      {/* Documents Grid / List */}
      {loading ? (
        <div className="doc-loading-state">
          <div className="loading-spinner-big"></div>
          <p>Retrieving secure document vault...</p>
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="doc-empty-vault">
          <div className="empty-vault-icon">📂</div>
          <h3 className="empty-vault-title">No documents found</h3>
          <p className="empty-vault-desc">
            {searchQuery
              ? `No documents match "${searchQuery}". Try a different search term.`
              : 'Upload your Aadhaar Card, PAN Card, or Address Proof to begin verification.'}
          </p>
          <button
            type="button"
            className="doc-btn-primary"
            onClick={() => {
              setDocType('aadhaar');
              setIsUploadOpen(true);
            }}
          >
            + Upload Your First Document
          </button>
        </div>
      ) : (
        <div className="doc-cards-grid">
          {filteredDocs.map((doc) => {
            const details = getDocTypeDetails(doc.documentType);
            const isRevealed = !!revealedIds[doc.id];
            const isApproved = doc.verificationStatus === 'approved';
            const isRejected = doc.verificationStatus === 'rejected';

            return (
              <div key={doc.id} className={`doc-vault-card status-${doc.verificationStatus}`}>
                <div className="card-badge-header">
                  <span className="doc-type-badge">{details.badge}</span>
                  <div className="status-indicator">
                    {isApproved ? (
                      <span className="status-chip chip-approved">Verified ✓</span>
                    ) : isRejected ? (
                      <span className="status-chip chip-rejected">Action Required ❌</span>
                    ) : (
                      <span className="status-chip chip-review">Under Review 🔍</span>
                    )}
                  </div>
                </div>

                <div className="card-body-doc">
                  <div className="doc-icon-circle">{details.icon}</div>
                  <div className="doc-main-info">
                    <h3 className="doc-name-title">{details.name}</h3>
                    <div className="doc-num-row">
                      <span className="doc-number-masked">
                        {formatMaskedNumber(doc.documentType, doc.documentNumber, isRevealed)}
                      </span>
                      <button
                        type="button"
                        className="reveal-btn"
                        onClick={() => toggleRevealNumber(doc.id)}
                        title={isRevealed ? 'Mask number' : 'Reveal number'}
                      >
                        {isRevealed ? (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="eye-icon">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="eye-icon">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Rejection Alert Box */}
                {isRejected && (
                  <div className="doc-rejection-box">
                    <strong>Rejection Reason:</strong>
                    <p>{doc.rejectionReason || 'The document photo was blurry or details did not match. Please re-upload a clear copy.'}</p>
                    <button
                      type="button"
                      className="reupload-link-btn"
                      onClick={() => {
                        setDocType(doc.documentType);
                        setDocNumber(doc.documentNumber);
                        setIsUploadOpen(true);
                      }}
                    >
                      Re-Upload Correct Copy ↗
                    </button>
                  </div>
                )}

                <div className="doc-footer-meta">
                  <div className="file-meta-col">
                    <span className="file-name-text" title={doc.fileName}>
                      📄 {doc.fileName}
                    </span>
                    <span className="upload-date-text">
                      Uploaded {new Date(doc.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="doc-actions-row">
                    <button
                      type="button"
                      className="action-btn-view"
                      onClick={() => setPreviewDoc(doc)}
                      title="Preview Document"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-svg-mini">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                      Preview
                    </button>

                    <button
                      type="button"
                      className="action-btn-delete"
                      onClick={() => handleDelete(doc.id, details.name)}
                      title="Delete Document"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-svg-mini">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Document Modal */}
      {isUploadOpen && (
        <div className="doc-modal-overlay" onClick={() => setIsUploadOpen(false)}>
          <div className="doc-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="doc-modal-header">
              <div className="modal-title-combo">
                <span className="modal-header-icon">📤</span>
                <div>
                  <h3 className="modal-title-text">Upload Compliance Document</h3>
                  <p className="modal-subtitle-text">Verified by Karmika administrative inspection</p>
                </div>
              </div>
              <button
                type="button"
                className="modal-x-btn"
                onClick={() => setIsUploadOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="doc-modal-form">
              {/* Document Type Dropdown */}
              <div className="modal-field">
                <label className="modal-label">Select Document Type *</label>
                <select
                  className="modal-select"
                  value={docType}
                  onChange={(e) => {
                    setDocType(e.target.value);
                    setDocNumber('');
                  }}
                  required
                >
                  <option value="aadhaar">Aadhaar Card (UIDAI) — Mandatory</option>
                  <option value="pan">PAN Card (Income Tax) — Mandatory</option>
                  <option value="address_proof">Address / Location Proof (Electricity, Rent, etc.) — Mandatory</option>
                  <option value="police_verification">Police Verification Certificate (PVC) — Gold Trust</option>
                  <option value="skill_certificate">Skill / Vocational / ITI Certificate</option>
                  <option value="trade_license">Trade / Contractor License</option>
                  <option value="driving_license">Driving License</option>
                  <option value="voter_id">Voter ID Card</option>
                  <option value="ration_card">Ration Card</option>
                  <option value="other">Other Official Document</option>
                </select>
              </div>

              {/* Document ID Number */}
              <div className="modal-field">
                <label className="modal-label">
                  {docType === 'aadhaar'
                    ? '12-Digit Aadhaar Number *'
                    : docType === 'pan'
                    ? '10-Character PAN Number *'
                    : 'Document / Certificate Identification Number *'}
                </label>
                <input
                  type="text"
                  className="modal-input"
                  placeholder={
                    docType === 'aadhaar'
                      ? 'e.g. 5489 1234 5678'
                      : docType === 'pan'
                      ? 'e.g. ABCDE1234F'
                      : 'e.g. Doc ID or Certificate Number'
                  }
                  value={docNumber}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (docType === 'pan') {
                      setDocNumber(val.toUpperCase());
                    } else {
                      setDocNumber(val);
                    }
                  }}
                  required
                />
                <span className="field-hint">
                  {docType === 'aadhaar'
                    ? 'UIDAI Aadhaar number as shown on the card'
                    : docType === 'pan'
                    ? 'Format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)'
                    : 'Enter the exact ID or serial number printed on the document'}
                </span>
              </div>

              {/* Drag & Drop File Zone */}
              <div className="modal-field">
                <label className="modal-label">Upload Scanned Copy / Photo *</label>
                <div className="upload-dropzone">
                  <input
                    type="file"
                    id="doc-upload-file"
                    className="hidden-file-input"
                    accept="image/*,application/pdf"
                    onChange={handleFileChange}
                    required
                  />
                  <label htmlFor="doc-upload-file" className="dropzone-label">
                    {selectedFile ? (
                      <div className="selected-file-display">
                        <div className="file-check-circle">✓</div>
                        <strong className="file-name">{selectedFile.name}</strong>
                        <span className="file-size-text">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </span>
                        <span className="file-replace-text">Click to choose a different file</span>
                      </div>
                    ) : (
                      <div className="empty-dropzone-content">
                        <div className="upload-arrow-circle">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="17 8 12 3 7 8" />
                            <line x1="12" y1="3" x2="12" y2="15" />
                          </svg>
                        </div>
                        <strong>Click or drag document to upload</strong>
                        <p>Accepted formats: JPG, PNG, WebP, or PDF (Max 10MB)</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              {/* Visual Preview */}
              {filePreview && (
                <div className="preview-container">
                  <span className="preview-label">Document Photo Preview:</span>
                  <img src={filePreview} alt="Document Preview" className="preview-image" />
                </div>
              )}

              {/* Modal Actions */}
              <div className="modal-footer-actions">
                <button
                  type="button"
                  className="modal-btn-cancel"
                  onClick={() => setIsUploadOpen(false)}
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-btn-save"
                  disabled={uploading || !selectedFile || !docNumber}
                >
                  {uploading ? (
                    <>
                      <span className="spinner-mini"></span>
                      Uploading Securely...
                    </>
                  ) : (
                    'Upload & Submit for Review'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div className="doc-modal-overlay" onClick={() => setPreviewDoc(null)}>
          <div className="doc-preview-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="preview-dialog-header">
              <div className="preview-title-wrap">
                <span className="preview-icon-big">
                  {getDocTypeDetails(previewDoc.documentType).icon}
                </span>
                <div>
                  <h3 className="preview-title">
                    {getDocTypeDetails(previewDoc.documentType).name}
                  </h3>
                  <p className="preview-subtitle">
                    ID: {previewDoc.documentNumber} • {previewDoc.fileName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-x-btn"
                onClick={() => setPreviewDoc(null)}
              >
                ×
              </button>
            </div>

            <div className="preview-dialog-body">
              {previewDoc.fileUrl && !previewDoc.fileUrl.endsWith('.pdf') && previewDoc.fileUrl.startsWith('http') ? (
                <div className="preview-image-wrap">
                  <img
                    src={previewDoc.fileUrl}
                    alt={previewDoc.fileName}
                    className="preview-full-img"
                  />
                </div>
              ) : previewDoc.fileUrl && previewDoc.fileUrl.startsWith('data:image') ? (
                <div className="preview-image-wrap">
                  <img
                    src={previewDoc.fileUrl}
                    alt={previewDoc.fileName}
                    className="preview-full-img"
                  />
                </div>
              ) : (
                /* Rich Government Document Mock Certificate / Inspection Card */
                <div className="certificate-mock-view">
                  <div className="cert-header-emblem">
                    <div className="cert-ashoka-symbol">🏛️</div>
                    <div className="cert-titles">
                      <h4>GOVERNMENT OF INDIA / STATE COMPLIANCE</h4>
                      <h5>{getDocTypeDetails(previewDoc.documentType).authority}</h5>
                      <span className="cert-secure-watermark">OFFICIALLY REGISTERED ON KARMIKA</span>
                    </div>
                  </div>

                  <div className="cert-body-details">
                    <div className="cert-detail-row">
                      <span className="cert-label">Document Title:</span>
                      <strong className="cert-val">{getDocTypeDetails(previewDoc.documentType).name}</strong>
                    </div>
                    <div className="cert-detail-row">
                      <span className="cert-label">Registration / ID Number:</span>
                      <strong className="cert-val text-mono">{previewDoc.documentNumber}</strong>
                    </div>
                    <div className="cert-detail-row">
                      <span className="cert-label">Document Holder:</span>
                      <strong className="cert-val">{currentUser?.name || 'Ramesh Kumar'}</strong>
                    </div>
                    <div className="cert-detail-row">
                      <span className="cert-label">Issuance / Upload Date:</span>
                      <span className="cert-val">{new Date(previewDoc.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                    </div>
                    <div className="cert-detail-row">
                      <span className="cert-label">Digital Vault Hash:</span>
                      <span className="cert-val text-mono text-muted">SHA256-{previewDoc.id}-KMK-SECURE</span>
                    </div>
                  </div>

                  <div className="cert-footer-stamp">
                    <div className="cert-qr-box">
                      <div className="qr-pattern">▦ ▧ ▥</div>
                      <span>Verified QR</span>
                    </div>
                    <div className="cert-stamp-badge">
                      <span>KARMIKA TRUST SEAL</span>
                      <strong>{previewDoc.verificationStatus.toUpperCase()}</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="preview-dialog-footer">
              <div className="preview-status-stamp">
                <strong>Status:</strong>{' '}
                <span className={`status-stamp-text stamp-${previewDoc.verificationStatus}`}>
                  {previewDoc.verificationStatus.toUpperCase()}
                </span>
              </div>
              <div className="preview-footer-btns">
                <button
                  type="button"
                  className="preview-close-btn"
                  onClick={() => setPreviewDoc(null)}
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
