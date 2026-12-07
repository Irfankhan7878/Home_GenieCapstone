import React, { useState, useRef, useEffect, useCallback } from 'react';
import { onboardingService } from '../../services/onboardingService';
import { cloudinaryService } from '../../services/cloudinaryService';
import { faceEmbeddingService } from '../../services/faceEmbeddingService';
import './OnboardingModal.css';

export default function OnboardingModal({ currentUser, onComplete, onDismiss }) {
  const [step, setStep] = useState(1); // 1: Role, 2: Profile, 3: Address
  const [selectedRole, setSelectedRole] = useState('user'); // 'user' | 'worker' | 'company'
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef(null);
  const webcamVideoRef = useRef(null);
  const webcamStreamRef = useRef(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState('');
  const [showWebcam, setShowWebcam] = useState(false);
  const [webcamStream, setWebcamStream] = useState(null);
  const [faceCentered, setFaceCentered] = useState(false);
  const [faceDirection, setFaceDirection] = useState(null);
  const [faceStatusText, setFaceStatusText] = useState('Position face in circle');

  // Form State
  const [profileData, setProfileData] = useState({
    profilePictureUrl: '',
    selectedAvatarIndex: 0,
    preferredLanguage: 'English',
    profession: '',
    dateOfBirth: '',
    gender: 'male',
    experience: '',
    serviceRadius: '10',
    profileBio: '',
    faceEmbedding: null,
    faceEmbeddingExtracted: false,
  });

  const [addressData, setAddressData] = useState({
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });

  const [companyData, setCompanyData] = useState({
    organizationName: '',
    organizationType: 'private_company',
    businessEmail: '',
    businessPhone: '',
    companyDescription: '',
    website: '',
    repName: '',
    repDesignation: '',
    repEmail: '',
    repPhone: ''
  });

  const avatarOptions = [
    { label: 'Green Emerald', bg: 'linear-gradient(135deg, #00875a, #14b8a6)', icon: '🌿' },
    { label: 'Ocean Blue', bg: 'linear-gradient(135deg, #2563eb, #38bdf8)', icon: '💧' },
    { label: 'Amber Sun', bg: 'linear-gradient(135deg, #d97706, #fbbf24)', icon: '⚡' },
    { label: 'Royal Violet', bg: 'linear-gradient(135deg, #7c3aed, #c084fc)', icon: '✨' },
  ];

  // Manage webcam stream & real-time face center detection
  useEffect(() => {
    let activeStream = null;
    let timer = null;

    if (showWebcam) {
      faceEmbeddingService
        .startCamera(null, 'user')
        .then((s) => {
          activeStream = s;
          webcamStreamRef.current = s;
          setWebcamStream(s);
          if (webcamVideoRef.current && webcamVideoRef.current.srcObject !== s) {
            faceEmbeddingService.attachStream(webcamVideoRef.current, s);
          }
        })
        .catch((err) => {
          console.warn('Camera start error:', err);
          setErrorMessage(err.message || 'Could not access webcam. Please upload an image file instead.');
          setShowWebcam(false);
        });

      // Face position detector loop running at ~10fps
      timer = setInterval(() => {
        if (webcamVideoRef.current) {
          const res = faceEmbeddingService.detectFaceCentered(webcamVideoRef.current);
          setFaceCentered(res.isCentered);
          setFaceStatusText(res.statusText);
          setFaceDirection(res.direction);
        }
      }, 100);
    } else {
      setFaceCentered(false);
      setFaceDirection(null);
      setFaceStatusText('Position face in circle');
    }

    return () => {
      if (timer) clearInterval(timer);
      if (activeStream) {
        faceEmbeddingService.stopCamera(activeStream);
        webcamStreamRef.current = null;
      }
    };
  }, [showWebcam]);

  // Callback ref to bind video DOM element the moment it mounts without reloading on re-renders
  const handleVideoRef = useCallback((el) => {
    webcamVideoRef.current = el;
    const currentStream = webcamStreamRef.current;
    if (el && currentStream && el.srcObject !== currentStream) {
      faceEmbeddingService.attachStream(el, currentStream);
    }
  }, []);

  const handleStartWebcam = () => {
    setErrorMessage('');
    setShowWebcam(true);
  };

  const handleStopWebcam = () => {
    const s = webcamStreamRef.current || webcamStream;
    if (s) {
      faceEmbeddingService.stopCamera(s);
      webcamStreamRef.current = null;
      setWebcamStream(null);
    }
    setShowWebcam(false);
  };

  const handleCaptureWebcam = async () => {
    if (!webcamVideoRef.current) return;
    try {
      const frameUrl = faceEmbeddingService.captureVideoFrame(webcamVideoRef.current);
      handleStopWebcam();

      if (frameUrl) {
        setUploadingImage(true);
        // Extract 128-D vector embedding
        const { embedding } = await faceEmbeddingService.extractFaceEmbedding(frameUrl);

        setProfileData((prev) => ({
          ...prev,
          profilePictureUrl: frameUrl,
          faceEmbedding: embedding,
          faceEmbeddingExtracted: true,
        }));
        setUploadSuccessMsg('Live selfie captured & 128-D biometric face vector registered!');

        // Background Cloudinary sync
        try {
          const res = await cloudinaryService.uploadImage(frameUrl, { folder: 'karmika_profiles' });
          if (res?.secure_url) {
            setProfileData((prev) => ({ ...prev, profilePictureUrl: res.secure_url }));
          }
        } catch (e) {
          console.warn('Cloudinary upload note:', e);
        }
      }
    } catch (err) {
      setErrorMessage('Failed to capture selfie: ' + err.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAvatarFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('File size must be under 5MB.');
      return;
    }

    setUploadingImage(true);
    setErrorMessage('');
    setUploadSuccessMsg('');

    try {
      // 1. Extract 128-D biometric vector embedding
      let vector = null;
      try {
        const { embedding } = await faceEmbeddingService.extractFaceEmbedding(file);
        vector = embedding;
      } catch (embErr) {
        console.warn('Face embedding note:', embErr);
      }

      // 2. Upload to Cloudinary
      const res = await cloudinaryService.uploadImage(file, { folder: 'karmika_profiles' });
      if (res?.secure_url) {
        setProfileData((prev) => ({
          ...prev,
          profilePictureUrl: res.secure_url,
          faceEmbedding: vector,
          faceEmbeddingExtracted: Boolean(vector && vector.length > 0),
        }));
        setUploadSuccessMsg(vector ? 'Uploaded & 128-D biometric face vector generated!' : 'Uploaded to Cloudinary!');
      }
    } catch (err) {
      console.warn('Cloudinary upload warning:', err);
      // Fallback local preview
      const reader = new FileReader();
      reader.onload = async (ev) => {
        let vector = null;
        try {
          const { embedding } = await faceEmbeddingService.extractFaceEmbedding(ev.target.result);
          vector = embedding;
        } catch (e) {
          console.warn('Vector note:', e);
        }
        setProfileData((prev) => ({
          ...prev,
          profilePictureUrl: ev.target.result,
          faceEmbedding: vector,
          faceEmbeddingExtracted: Boolean(vector && vector.length > 0),
        }));
        setUploadSuccessMsg(vector ? 'Image ready & 128-D biometric vector generated!' : 'Image ready (local preview)');
      };
      reader.readAsDataURL(file);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setAddressData((prev) => ({ ...prev, [name]: value }));
    setErrorMessage('');
  };

  const handleCompanyChange = (e) => {
    const { name, value } = e.target;
    setCompanyData((prev) => ({ ...prev, [name]: value }));
    setErrorMessage('');
  };

  const handleNext = () => {
    setErrorMessage('');
    if (step === 1) {
      if (!selectedRole) {
        setErrorMessage('Please select a role to continue.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (selectedRole === 'company') {
        if (!companyData.organizationName.trim()) {
          setErrorMessage('Organization Name is required.');
          return;
        }
        if (!companyData.businessEmail.trim()) {
          setErrorMessage('Business Email is required.');
          return;
        }
        if (!companyData.businessPhone.trim() || companyData.businessPhone.trim().length < 7) {
          setErrorMessage('Valid Business Phone is required.');
          return;
        }
        if (!companyData.repName.trim() || !companyData.repDesignation.trim()) {
          setErrorMessage('Representative Name and Designation are required.');
          return;
        }
      } else if (selectedRole === 'worker') {
        if (!profileData.profilePictureUrl) { setErrorMessage('Specialist face photo is mandatory for worker registration and biometric presence verification.'); return; }
        if (!profileData.profession.trim()) { setErrorMessage('Profession is required.'); return; }
        if (!profileData.dateOfBirth) { setErrorMessage('Date of Birth is required.'); return; }
        if (!profileData.gender) { setErrorMessage('Gender is required.'); return; }
        if (!profileData.experience) { setErrorMessage('Experience in years is required.'); return; }
        if (!profileData.serviceRadius) { setErrorMessage('Service Radius is required.'); return; }
        if (!profileData.profileBio.trim()) { setErrorMessage('Professional bio is required.'); return; }
      } else if (selectedRole === 'user') {
        if (!profileData.profilePictureUrl) {
          setErrorMessage('Profile picture is mandatory to complete user registration.');
          return;
        }
      }
      setStep(3);
    }
  };

  const handleBack = () => {
    setErrorMessage('');
    if (step > 1) {
      setStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // Validate Address fields
    if (!addressData.line1.trim() || addressData.line1.trim().length < 2) {
      setErrorMessage('Please enter a valid Street Address (at least 2 characters).');
      return;
    }
    if (!addressData.city.trim() || addressData.city.trim().length < 2) {
      setErrorMessage('Please enter your City (at least 2 characters).');
      return;
    }
    if (!addressData.state.trim() || addressData.state.trim().length < 2) {
      setErrorMessage('Please enter your State (at least 2 characters).');
      return;
    }
    if (!addressData.postalCode.trim() || addressData.postalCode.trim().length < 3) {
      setErrorMessage('Please enter a valid Postal Code (at least 3 characters).');
      return;
    }
    if (!addressData.country.trim() || addressData.country.trim().length < 2) {
      setErrorMessage('Please enter your Country.');
      return;
    }

    setLoading(true);

    try {
      let payload = {};

      const baseAddress = {
        line1: addressData.line1.trim(),
        line2: addressData.line2.trim() || undefined,
        city: addressData.city.trim(),
        state: addressData.state.trim(),
        postalCode: addressData.postalCode.trim(),
        country: addressData.country.trim(),
      };

      if (selectedRole === 'company') {
        payload = {
          role: 'company',
          organizationName: companyData.organizationName.trim(),
          organizationType: companyData.organizationType,
          businessEmail: companyData.businessEmail.trim(),
          businessPhone: companyData.businessPhone.trim(),
          companyDescription: companyData.companyDescription.trim() || undefined,
          website: companyData.website.trim() || undefined,
          locations: [
            {
              label: 'Head Office',
              address: baseAddress
            }
          ],
          representative: {
            name: companyData.repName.trim(),
            designation: companyData.repDesignation.trim(),
            email: companyData.repEmail.trim() || undefined,
            phone: companyData.repPhone.trim() || undefined
          }
        };
      } else if (selectedRole === 'worker') {
        payload = {
          role: 'worker',
          profession: profileData.profession.trim(),
          experience: Number(profileData.experience),
          serviceRadius: Number(profileData.serviceRadius),
          dateOfBirth: profileData.dateOfBirth,
          gender: profileData.gender,
          profile: profileData.profileBio.trim(),
          address: baseAddress,
          profilePictureUrl: profileData.profilePictureUrl.trim() || undefined,
          faceEmbedding: profileData.faceEmbedding || undefined,
          facePhotoUrl: profileData.profilePictureUrl.trim() || undefined,
        };
      } else {
        payload = {
          role: 'user',
          address: baseAddress,
          profilePictureUrl: profileData.profilePictureUrl.trim() || undefined,
        };
      }

      const result = await onboardingService.submitOnboarding(payload);

      if (onComplete) {
        const finalUser = {
          ...(result.user || currentUser),
          onboardingCompleted: true,
          role: selectedRole,
          avatarUrl: profileData.profilePictureUrl.trim() || result.user?.profilePictureUrl || currentUser?.avatarUrl,
          profilePictureUrl: profileData.profilePictureUrl.trim() || result.user?.profilePictureUrl,
        };
        try {
          const existing = JSON.parse(localStorage.getItem('karmika_user') || '{}');
          localStorage.setItem('karmika_user', JSON.stringify({ ...existing, ...finalUser }));
        } catch (e) {}
        onComplete(finalUser);
      }

    } catch (err) {
      setErrorMessage(err.message || 'Failed to submit onboarding details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="onboarding-modal-overlay">
      <div className="onboarding-modal-card" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
        
        {/* Header with Brand & Stepper */}
        <header className="onboarding-header">
          <div className="onboarding-brand-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div className="onboarding-logo-icon">
                <svg viewBox="0 0 42 42" width="28" height="28" fill="none">
                  <polygon points="21,3 27,13 21,19 15,13" fill="#00A86B" />
                  <polygon points="6,15 16,15 13,25 3,21" fill="#14B8A6" />
                  <polygon points="26,15 36,15 39,21 29,25" fill="#14B8A6" />
                  <polygon points="21,17 27,24 21,31 15,24" fill="#0D9488" />
                  <polygon points="12,24 18,31 13,38 7,29" fill="#047857" />
                  <polygon points="30,24 35,29 29,38 24,31" fill="#047857" />
                </svg>
              </div>
              <span className="onboarding-brand-title">Karmika Account Setup</span>
            </div>
            {onDismiss && (
              <button 
                type="button"
                onClick={onDismiss} 
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', color: '#64748b', padding: '4px 8px', borderRadius: '4px' }}
                title="Close"
              >
                ✕
              </button>
            )}
          </div>

          {/* Stepper Dots */}
          <div className="onboarding-stepper">
            <div className={`step-node ${step >= 1 ? 'active' : ''} ${step > 1 ? 'done' : ''}`}>
              <span className="step-circle">{step > 1 ? '✓' : '1'}</span>
              <span className="step-label">Select Role</span>
            </div>
            <div className={`step-connector ${step > 1 ? 'active' : ''}`} />
            <div className={`step-node ${step >= 2 ? 'active' : ''} ${step > 2 ? 'done' : ''}`}>
              <span className="step-circle">{step > 2 ? '✓' : '2'}</span>
              <span className="step-label">Profile</span>
            </div>
            <div className={`step-connector ${step > 2 ? 'active' : ''}`} />
            <div className={`step-node ${step >= 3 ? 'active' : ''}`}>
              <span className="step-circle">3</span>
              <span className="step-label">Address</span>
            </div>
          </div>
        </header>

        {/* Error Alert */}
        {errorMessage && (
          <div className="onboarding-error-banner" role="alert">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Step Content */}
        <div className="onboarding-body">

          {/* STEP 1: ROLE SELECTION */}
          {step === 1 && (
            <div className="onboarding-step-view">
              <div className="onboarding-title-wrap">
                <h2 id="onboarding-title" className="onboarding-heading">
                  How will you be using Karmika?
                </h2>
                <p className="onboarding-subtitle">
                  Choose the account type that best matches your goal. You can add worker or business credentials later.
                </p>
              </div>

              <div className="roles-grid">
                {/* 1. Register as a User */}
                <div 
                  className={`role-card ${selectedRole === 'user' ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedRole('user');
                    setErrorMessage('');
                  }}
                >
                  <div className="role-card-top">
                    <div className="role-icon-bubble green">
                      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                        <path d="M12 12c2.67 0 8 1.34 8 4v2H4v-2c0-2.66 5.33-4 8-4zm0-2a4 4 0 100-8 4 4 0 000 8z" />
                      </svg>
                    </div>
                    <span className="role-badge green">Instant Access</span>
                  </div>
                  <h3 className="role-title">Register as a User</h3>
                  <p className="role-desc">
                    Book trusted local home repairs, housekeeping, plumbing, and verified skilled services for your family or household.
                  </p>
                  <div className="role-select-indicator">
                    <span className="radio-circle" />
                    <span>Select User</span>
                  </div>
                </div>

                {/* 2. Register as a Worker */}
                <div 
                  className={`role-card ${selectedRole === 'worker' ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedRole('worker');
                    setErrorMessage('');
                  }}
                >
                  <div className="role-card-top">
                    <div className="role-icon-bubble amber">
                      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                      </svg>
                    </div>
                    <span className="role-badge amber">Skilled Trade</span>
                  </div>
                  <h3 className="role-title">Register as a Worker</h3>
                  <p className="role-desc">
                    Offer your skilled trade (plumbing, carpentry, electrical, gardening) and earn fair cooperative wages with dignity.
                  </p>
                  <div className="role-select-indicator">
                    <span className="radio-circle" />
                    <span>Worker Portal</span>
                  </div>
                </div>

                {/* 3. Register as a Company */}
                <div 
                  className={`role-card ${selectedRole === 'company' ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedRole('company');
                    setErrorMessage('');
                  }}
                >
                  <div className="role-card-top">
                    <div className="role-icon-bubble blue">
                      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 21h18M3 7v14M21 7v14M9 3h6v4H9zM9 10h2v2H9zM13 10h2v2h-2zM9 14h2v2H9zM13 14h2v2h-2zM9 18h2v3H9zM13 18h2v3h-2z" />
                      </svg>
                    </div>
                    <span className="role-badge blue">Enterprise</span>
                  </div>
                  <h3 className="role-title">Register as a Company</h3>
                  <p className="role-desc">
                    Contract verified workers for large facilities, projects, and cooperative workforce solutions.
                  </p>
                  <div className="role-select-indicator">
                    <span className="radio-circle" />
                    <span>Company Portal</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PROFILE DETAILS */}
          {step === 2 && (
            <div className="onboarding-step-view">
              <div className="onboarding-title-wrap">
                <h2 className="onboarding-heading">
                  {selectedRole === 'company' 
                    ? 'Company Details' 
                    : selectedRole === 'worker' 
                      ? 'Worker Profile Details' 
                      : 'Complete Your Profile'}
                </h2>
                <p className="onboarding-subtitle">
                  {selectedRole === 'company' 
                    ? 'Provide your organization details to create your enterprise account.'
                    : selectedRole === 'worker'
                    ? 'Provide your professional details to set up your worker account.'
                    : 'Confirm your personal details and customize your appearance.'}
                </p>
              </div>

              {selectedRole === 'user' || selectedRole === 'worker' ? (
                <div className="profile-details-grid">
                  {/* User Info Overview */}
                  <div className="profile-info-card">
                    <div className="user-initial-display" style={{ background: avatarOptions[profileData.selectedAvatarIndex].bg }}>
                      {profileData.profilePictureUrl ? (
                        <img
                          src={profileData.profilePictureUrl}
                          alt="Avatar"
                          style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                        />
                      ) : (
                        currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U'
                      )}
                    </div>
                    <div className="user-details-text">
                      <div className="name-verified-row">
                        <strong className="user-full-name">{currentUser?.name || 'Karmika Member'}</strong>
                        {currentUser?.isVerified || currentUser?.verified || currentUser?.verificationStatus === 'approved' ? (
          <span className="verified-badge-pill verified">✓ Verified</span>
        ) : (
          <span className="verified-badge-pill unverified">Pending Setup</span>
        )}
                      </div>
                      <span className="user-meta-item">📧 {currentUser?.email || 'user@example.com'}</span>
                      <span className="user-meta-item">📱 {currentUser?.phoneNumber || 'Not provided'}</span>
                    </div>
                  </div>

                  {/* Cloudinary & Biometric Face Verification Section */}
                  <div className="input-group">
                    <label className="section-field-label">
                      {selectedRole === 'worker' 
                        ? 'Specialist Face Photo (Mandatory for Biometric Verification) *' 
                        : 'Upload Profile Picture (Mandatory) *'}
                    </label>

                    {selectedRole === 'worker' && (
                      <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0 0 0.5rem' }}>
                        Your face photo will be converted into a secure 128-D mathematical vector embedding to verify your arrival at client locations.
                      </p>
                    )}

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleAvatarFileSelect}
                    />

                    {showWebcam ? (
                      <div className="onboarding-webcam-card">
                        <video
                          ref={handleVideoRef}
                          autoPlay
                          playsInline
                          muted
                          className="onboarding-webcam-video"
                        />
                        {/* Dynamic Face Circle: Green when centered, Red when not centered */}
                        <div className={`onboarding-face-oval-guide ${faceCentered ? 'face-centered' : 'face-not-centered'} ${faceDirection ? `drift-${faceDirection}` : ''}`}>
                          {/* Real-time Movement Indicators ON the circle edge when moving out */}
                          {!faceCentered && faceDirection === 'right' && (
                            <div className="circle-edge-indicator edge-left">
                              <span className="pulse-arrow">👉</span>
                              <span className="edge-text">Move Right</span>
                            </div>
                          )}
                          {!faceCentered && faceDirection === 'left' && (
                            <div className="circle-edge-indicator edge-right">
                              <span className="pulse-arrow">👈</span>
                              <span className="edge-text">Move Left</span>
                            </div>
                          )}
                          {!faceCentered && faceDirection === 'down' && (
                            <div className="circle-edge-indicator edge-top">
                              <span className="pulse-arrow">👇</span>
                              <span className="edge-text">Move Down</span>
                            </div>
                          )}
                          {!faceCentered && faceDirection === 'up' && (
                            <div className="circle-edge-indicator edge-bottom">
                              <span className="pulse-arrow">👆</span>
                              <span className="edge-text">Move Up</span>
                            </div>
                          )}

                          <div className="guide-status-chip">
                            {faceCentered ? '✓ Face in Center' : faceStatusText}
                          </div>
                        </div>

                        <div className="onboarding-webcam-controls">
                          <button
                            type="button"
                            className="onboarding-btn-snap"
                            onClick={handleCaptureWebcam}
                          >
                            📸 Snap Photo
                          </button>
                          <button
                            type="button"
                            className="onboarding-btn-cancel-cam"
                            onClick={handleStopWebcam}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="onboarding-upload-row" style={{ flexWrap: 'wrap', gap: '8px' }}>
                        <button
                          type="button"
                          className="onboarding-upload-file-btn"
                          disabled={uploadingImage}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="17 8 12 3 7 8" />
                            <line x1="12" y1="3" x2="12" y2="15" />
                          </svg>
                          <span>{uploadingImage ? 'Processing Image...' : 'Upload Photo File'}</span>
                        </button>

                        <button
                          type="button"
                          className="onboarding-upload-file-btn"
                          disabled={uploadingImage}
                          onClick={handleStartWebcam}
                          style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#059669', borderColor: '#10b981' }}
                        >
                          <span>📸 Take Live Selfie</span>
                        </button>

                        {profileData.profilePictureUrl && (
                          <button
                            type="button"
                            className="onboarding-remove-photo-btn"
                            onClick={() => {
                              setProfileData((prev) => ({ ...prev, profilePictureUrl: '', faceEmbedding: null, faceEmbeddingExtracted: false }));
                              setUploadSuccessMsg('');
                            }}
                          >
                            Remove Photo
                          </button>
                        )}
                      </div>
                    )}

                    {profileData.faceEmbeddingExtracted && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '0.4rem', color: '#059669', fontSize: '0.82rem', fontWeight: 600 }}>
                        <span>🛡️</span>
                        <span>Biometric 128-D vector embedding generated & ready for location verification.</span>
                      </div>
                    )}

                    {uploadSuccessMsg && (
                      <span className="input-helper" style={{ color: '#059669', fontWeight: 600 }}>
                        ✓ {uploadSuccessMsg}
                      </span>
                    )}
                    <span className="input-helper">Supports JPG, PNG, WEBP — facial vector extracted automatically on client and verified in backend.</span>
                  </div>

                  {/* Avatar Palette Chooser */}
                  <div className="avatar-picker-section">
                    <label className="section-field-label">Or Choose Color Theme</label>
                    <div className="avatar-palette-row">
                      {avatarOptions.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className={`avatar-swatch-btn ${profileData.selectedAvatarIndex === idx ? 'active' : ''}`}
                          style={{ background: opt.bg }}
                          onClick={() => setProfileData((prev) => ({ ...prev, selectedAvatarIndex: idx }))}
                          title={opt.label}
                        >
                          {opt.icon}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Optional Custom Picture URL */}
                  <div className="input-group">
                    <label className="section-field-label">Or Enter Image URL (Optional)</label>
                    <input
                      type="url"
                      placeholder="https://example.com/avatar.jpg"
                      value={profileData.profilePictureUrl}
                      onChange={(e) => setProfileData((prev) => ({ ...prev, profilePictureUrl: e.target.value }))}
                      className="onboarding-input"
                    />
                    <span className="input-helper">Leave empty to use your default colored avatar.</span>
                  </div>

                  {selectedRole === 'worker' && (
                    <>
                      <div className="input-group full-width" style={{ marginTop: '16px', borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '16px' }}>Professional Details</h3>
                      </div>
                      <div className="input-group">
                        <label className="section-field-label">Profession <span className="req">*</span></label>
                        <input
                          type="text"
                          placeholder="e.g. Electrician, Plumber"
                          value={profileData.profession}
                          onChange={(e) => { setProfileData(prev => ({ ...prev, profession: e.target.value })); setErrorMessage(''); }}
                          className="onboarding-input"
                        />
                      </div>
                      <div className="input-group">
                        <label className="section-field-label">Date of Birth <span className="req">*</span></label>
                        <input
                          type="date"
                          value={profileData.dateOfBirth}
                          onChange={(e) => { setProfileData(prev => ({ ...prev, dateOfBirth: e.target.value })); setErrorMessage(''); }}
                          className="onboarding-input"
                        />
                      </div>
                      <div className="input-group">
                        <label className="section-field-label">Gender <span className="req">*</span></label>
                        <select
                          value={profileData.gender}
                          onChange={(e) => { setProfileData(prev => ({ ...prev, gender: e.target.value })); setErrorMessage(''); }}
                          className="onboarding-input"
                          style={{ height: '42px', backgroundColor: '#f8fafc' }}
                        >
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                          <option value="prefer_not_to_say">Prefer not to say</option>
                        </select>
                      </div>
                      <div className="input-group">
                        <label className="section-field-label">Experience (Years) <span className="req">*</span></label>
                        <input
                          type="number"
                          min="0"
                          placeholder="e.g. 5"
                          value={profileData.experience}
                          onChange={(e) => { setProfileData(prev => ({ ...prev, experience: e.target.value })); setErrorMessage(''); }}
                          className="onboarding-input"
                        />
                      </div>
                      <div className="input-group">
                        <label className="section-field-label">Service Radius (km) <span className="req">*</span></label>
                        <input
                          type="number"
                          min="1"
                          placeholder="e.g. 10"
                          value={profileData.serviceRadius}
                          onChange={(e) => { setProfileData(prev => ({ ...prev, serviceRadius: e.target.value })); setErrorMessage(''); }}
                          className="onboarding-input"
                        />
                      </div>
                      <div className="input-group full-width">
                        <label className="section-field-label">Professional Bio <span className="req">*</span></label>
                        <textarea
                          placeholder="Tell us about your skills and experience..."
                          value={profileData.profileBio}
                          onChange={(e) => { setProfileData(prev => ({ ...prev, profileBio: e.target.value })); setErrorMessage(''); }}
                          className="onboarding-input"
                          style={{ minHeight: '80px', padding: '12px', resize: 'vertical' }}
                        />
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="address-form-grid" style={{ gap: '16px' }}>
                  <div className="input-group full-width">
                    <label className="section-field-label">Organization Name <span className="req">*</span></label>
                    <input type="text" name="organizationName" placeholder="e.g. Acme Services Co." value={companyData.organizationName} onChange={handleCompanyChange} required className="onboarding-input" />
                  </div>
                  <div className="input-group">
                    <label className="section-field-label">Business Email <span className="req">*</span></label>
                    <input type="email" name="businessEmail" placeholder="e.g. contact@acme.com" value={companyData.businessEmail} onChange={handleCompanyChange} required className="onboarding-input" />
                  </div>
                  <div className="input-group">
                    <label className="section-field-label">Business Phone <span className="req">*</span></label>
                    <input type="text" name="businessPhone" placeholder="e.g. +91 9876543210" value={companyData.businessPhone} onChange={handleCompanyChange} required className="onboarding-input" />
                  </div>
                  <div className="input-group full-width">
                    <label className="section-field-label">Organization Type</label>
                    <select name="organizationType" value={companyData.organizationType} onChange={handleCompanyChange} className="onboarding-input" style={{ width: '100%', height: '42px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                      <option value="private_company">Private Company</option>
                      <option value="cooperative">Cooperative</option>
                      <option value="ngo">NGO</option>
                      <option value="proprietorship">Sole Proprietorship</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="section-field-label">Representative Name <span className="req">*</span></label>
                    <input type="text" name="repName" placeholder="e.g. John Doe" value={companyData.repName} onChange={handleCompanyChange} required className="onboarding-input" />
                  </div>
                  <div className="input-group">
                    <label className="section-field-label">Representative Designation <span className="req">*</span></label>
                    <input type="text" name="repDesignation" placeholder="e.g. Manager" value={companyData.repDesignation} onChange={handleCompanyChange} required className="onboarding-input" />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: ADDRESS DETAILS */}
          {step === 3 && (
            <div className="onboarding-step-view">
              <div className="onboarding-title-wrap">
                <h2 className="onboarding-heading">Your Service Address</h2>
                <p className="onboarding-subtitle">
                  Where should our verified skilled workers provide service?
                </p>
              </div>

              <form onSubmit={handleSubmit} className="address-form-grid" noValidate>
                {/* Street Address Line 1 */}
                <div className="input-group full-width">
                  <label className="section-field-label">
                    Street Address / House No. <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    name="line1"
                    placeholder="e.g. House No. 42, Sector 17-A"
                    value={addressData.line1}
                    onChange={handleAddressChange}
                    required
                    className="onboarding-input"
                    autoFocus
                  />
                </div>

                {/* Apartment / Landmark Line 2 */}
                <div className="input-group full-width">
                  <label className="section-field-label">Apartment, Floor, Landmark (Optional)</label>
                  <input
                    type="text"
                    name="line2"
                    placeholder="e.g. Near City Garden, 2nd Floor"
                    value={addressData.line2}
                    onChange={handleAddressChange}
                    className="onboarding-input"
                  />
                </div>

                {/* City */}
                <div className="input-group">
                  <label className="section-field-label">
                    City <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    name="city"
                    placeholder="e.g. Chandigarh"
                    value={addressData.city}
                    onChange={handleAddressChange}
                    required
                    className="onboarding-input"
                  />
                </div>

                {/* State */}
                <div className="input-group">
                  <label className="section-field-label">
                    State / Region <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    name="state"
                    placeholder="e.g. Punjab"
                    value={addressData.state}
                    onChange={handleAddressChange}
                    required
                    className="onboarding-input"
                  />
                </div>

                {/* Postal Code */}
                <div className="input-group">
                  <label className="section-field-label">
                    Postal / PIN Code <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    name="postalCode"
                    placeholder="e.g. 160017"
                    value={addressData.postalCode}
                    onChange={handleAddressChange}
                    required
                    className="onboarding-input"
                  />
                </div>

                {/* Country */}
                <div className="input-group">
                  <label className="section-field-label">
                    Country <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    name="country"
                    placeholder="e.g. India"
                    value={addressData.country}
                    onChange={handleAddressChange}
                    required
                    className="onboarding-input"
                  />
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Footer Navigation Bar */}
        <footer className="onboarding-footer">
          {step > 1 ? (
            <button
              type="button"
              className="onboarding-back-btn"
              onClick={handleBack}
              disabled={loading}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span>Back</span>
            </button>
          ) : (
            <span />
          )}

          <div className="onboarding-footer-actions">
            {step < 3 ? (
              <button
                type="button"
                className="onboarding-next-btn"
                onClick={handleNext}
                disabled={!['user', 'worker', 'company'].includes(selectedRole)}
              >
                <span>Continue</span>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            ) : (
              <button
                type="button"
                className="onboarding-submit-btn"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="onboarding-spinner" />
                    <span>Saving Profile...</span>
                  </>
                ) : (
                  <>
                    <span>Complete Setup & Open Dashboard</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </button>
            )}
          </div>
        </footer>

      </div>
    </div>
  );
}
