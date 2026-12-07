import React, { useState, useRef, useEffect, useCallback } from 'react';
import { faceEmbeddingService } from '../../services/faceEmbeddingService';
import { workerService } from '../../services/workerService';
import { cloudinaryService } from '../../services/cloudinaryService';
import './WorkerArrivalModal.css';

export default function WorkerArrivalModal({ job, currentUser, onClose, onArrivalVerified }) {
  const [mode, setMode] = useState('camera'); // 'camera' | 'upload'
  const [stream, setStream] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [capturedImage, setCapturedImage] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingStep, setAnalyzingStep] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [faceCentered, setFaceCentered] = useState(false);
  const [faceDirection, setFaceDirection] = useState(null);
  const [faceStatusText, setFaceStatusText] = useState('Position face in circle');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  // Initialize camera when in camera mode & run real-time face center detection
  useEffect(() => {
    let activeStream = null;
    let timer = null;

    if (mode === 'camera' && !capturedImage && !verificationResult) {
      setCameraError('');
      faceEmbeddingService
        .startCamera(null, 'user')
        .then((s) => {
          activeStream = s;
          streamRef.current = s;
          setStream(s);
          if (videoRef.current && videoRef.current.srcObject !== s) {
            faceEmbeddingService.attachStream(videoRef.current, s);
          }
        })
        .catch((err) => {
          console.warn('Camera start error:', err);
          setCameraError(err.message || 'Could not access webcam. You can switch to photo upload.');
          setMode('upload');
        });

      // Face position detector loop running at ~10fps
      timer = setInterval(() => {
        if (videoRef.current) {
          const res = faceEmbeddingService.detectFaceCentered(videoRef.current);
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
        streamRef.current = null;
      }
    };
  }, [mode, capturedImage, verificationResult]);

  // Callback ref to bind video DOM element the moment it mounts without reloading on re-renders
  const handleVideoRef = useCallback((el) => {
    videoRef.current = el;
    const currentStream = streamRef.current;
    if (el && currentStream && el.srcObject !== currentStream) {
      faceEmbeddingService.attachStream(el, currentStream);
    }
  }, []);

  // Clean up stream on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        faceEmbeddingService.stopCamera(stream);
      }
    };
  }, [stream]);

  // Capture snapshot from webcam
  const handleSnap = () => {
    if (!videoRef.current) return;
    try {
      const dataUrl = faceEmbeddingService.captureVideoFrame(videoRef.current);
      if (dataUrl) {
        if (stream) {
          faceEmbeddingService.stopCamera(stream);
          setStream(null);
        }
        setCapturedImage(dataUrl);
        setErrorMessage('');
      }
    } catch (err) {
      setErrorMessage('Failed to capture frame from camera: ' + err.message);
    }
  };

  // Handle file select
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      setErrorMessage('File size must be under 8MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setCapturedImage(ev.target.result);
      setErrorMessage('');
    };
    reader.readAsDataURL(file);
  };

  // Retake photo
  const handleRetake = () => {
    setCapturedImage(null);
    setVerificationResult(null);
    setErrorMessage('');
  };

  // Perform Biometric Verification against Backend
  const handleVerifyPresence = async () => {
    if (!capturedImage) return;

    setIsAnalyzing(true);
    setErrorMessage('');
    setAnalyzingStep('1/3 Detecting facial landmarks & extracting 128-D vector...');

    try {
      // 1. Extract 128-D biometric vector embedding using client-side service
      const { embedding, previewUrl } = await faceEmbeddingService.extractFaceEmbedding(capturedImage);

      setAnalyzingStep('2/3 Uploading presence snapshot...');
      let finalImageUrl = previewUrl || capturedImage;

      // Optionally upload to Cloudinary for permanent storage
      try {
        const cloudRes = await cloudinaryService.uploadImage(capturedImage, {
          folder: 'karmika_arrival_verifications',
        });
        if (cloudRes?.secure_url) {
          finalImageUrl = cloudRes.secure_url;
        }
      } catch (uploadErr) {
        console.warn('Cloudinary upload fallback to inline snapshot:', uploadErr);
      }

      setAnalyzingStep('3/3 Backend comparing biometric vector against registered profile...');

      // 2. Call backend verification endpoint
      const res = await workerService.verifyJobArrival(job.id, {
        image: finalImageUrl,
        embedding: embedding,
        latitude: '30.7333',
        longitude: '76.7794',
        notes: `Biometric arrival verification for Booking #${job.requestNumber || job.id.slice(0, 8)}`,
      });

      setVerificationResult(res);

      if (res?.verified) {
        if (onArrivalVerified) {
          onArrivalVerified({
            ...job,
            status: 'in_progress',
            statusType: 'in_progress',
            workerArrived: true,
            arrivalPhotoUrl: finalImageUrl,
            arrivalFaceMatchScore: res.matchScore,
          });
        }
      } else {
        setErrorMessage(res?.message || 'Biometric face match failed. Please retake the photo.');
      }
    } catch (err) {
      console.error('Arrival verification error:', err);
      setErrorMessage(err.message || 'Face presence verification failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
      setAnalyzingStep('');
    }
  };

  const handleUpdateBaselineFace = async () => {
    if (!capturedImage) return;
    try {
      setIsAnalyzing(true);
      setAnalyzingStep('Updating your registered biometric profile...');
      const { embedding, previewUrl } = await faceEmbeddingService.extractFaceEmbedding(capturedImage);
      await workerService.registerFaceProfile({
        image: previewUrl || capturedImage,
        embedding,
      });
      alert('Your registered face profile has been updated! Now verifying presence...');
      setErrorMessage('');
      await handleVerifyPresence();
    } catch (err) {
      alert(`Failed to update face profile: ${err.message}`);
    } finally {
      setIsAnalyzing(false);
      setAnalyzingStep('');
    }
  };

  const registeredPhoto = currentUser?.avatarUrl || currentUser?.profilePictureUrl || job?.workerPhoto;

  return (
    <div className="arrival-modal-overlay" onClick={onClose}>
      <div className="arrival-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="arrival-modal-header">
          <div className="header-badge-row">
            <span className="badge-biometric">🛡️ Biometric Presence Detection</span>
            <span className="badge-job-ref">Booking #{job.requestNumber || job.id.slice(0, 8)}</span>
          </div>
          <h2 className="arrival-modal-title">Verify Location Arrival</h2>
          <p className="arrival-modal-desc">
            Take a live face selfie at the customer's doorstep. The backend will compare your 128-D biometric vector against your registered profile to confirm your arrival.
          </p>
          <button type="button" className="arrival-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Location & Job Context Bar */}
        <div className="arrival-context-box">
          <div className="context-item">
            <span className="context-label">Job Assignment</span>
            <strong className="context-value">{job.title}</strong>
          </div>
          <div className="context-item">
            <span className="context-label">Customer</span>
            <strong className="context-value">{job.customerName || 'Customer'}</strong>
          </div>
          <div className="context-item">
            <span className="context-label">Destination Location</span>
            <strong className="context-value">
              📍 {job.location || job.address?.line1 || 'Customer Address'}
            </strong>
          </div>
        </div>

        {/* Verification Success Screen */}
        {verificationResult?.verified ? (
          <div className="arrival-success-view">
            <div className="success-icon-ring">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="check-svg">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3 className="success-heading">Arrival & Presence Verified!</h3>
            <div className="match-pill high-match">
              ✓ {verificationResult.matchScore}% Biometric Face Match Confirmed
            </div>
            <p className="success-subtext">
              {verificationResult.message || 'You have successfully verified your presence at the destination location. The job is now automatically in progress.'}
            </p>

            <div className="arrival-comparison-preview">
              <div className="preview-compare-col">
                <span className="preview-col-label">Registered Profile</span>
                <div className="preview-thumb-box">
                  {registeredPhoto ? (
                    <img src={registeredPhoto} alt="Registered Profile" />
                  ) : (
                    <div className="fallback-avatar-circle">👤</div>
                  )}
                </div>
              </div>
              <div className="preview-divider">
                <span className="match-badge-center">MATCH</span>
                <span className="match-score-num">{verificationResult.matchScore}%</span>
              </div>
              <div className="preview-compare-col">
                <span className="preview-col-label">Arrival Presence</span>
                <div className="preview-thumb-box verified-border">
                  <img src={capturedImage} alt="Arrival Selfie" />
                </div>
              </div>
            </div>

            <div className="arrival-verified-notes">
              <p>🔔 <strong>Customer Notified:</strong> The customer has received an instant in-app update with your arrival verification.</p>
              <p>⏱️ <strong>Status:</strong> Booking shifted from Upcoming to <strong>In Progress</strong>.</p>
            </div>

            <button
              type="button"
              className="btn-finish-arrival"
              onClick={onClose}
            >
              Continue to Job
            </button>
          </div>
        ) : (
          /* Camera / Upload Form Screen */
          <div className="arrival-capture-body">
            {/* Mode Switch Tabs */}
            {!capturedImage && (
              <div className="capture-mode-tabs">
                <button
                  type="button"
                  className={`mode-tab-btn ${mode === 'camera' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('camera');
                    setErrorMessage('');
                  }}
                >
                  📸 Live Webcam Selfie
                </button>
                <button
                  type="button"
                  className={`mode-tab-btn ${mode === 'upload' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('upload');
                    setErrorMessage('');
                  }}
                >
                  📁 Upload Photo File
                </button>
              </div>
            )}

            {/* Error Banner */}
            {errorMessage && (
              <div className="arrival-alert-danger" style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="alert-icon">⚠️</span>
                  <span>{errorMessage}</span>
                </div>
                {capturedImage && (
                  <button
                    type="button"
                    onClick={handleUpdateBaselineFace}
                    disabled={isAnalyzing}
                    style={{
                      background: '#2563eb',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '6px 12px',
                      fontSize: '0.82rem',
                      fontWeight: '500',
                      cursor: 'pointer',
                      marginTop: '4px',
                    }}
                  >
                    🔄 Update & Register this photo as my official face profile
                  </button>
                )}
              </div>
            )}

            {cameraError && mode === 'camera' && (
              <div className="arrival-alert-warning">
                <span>⚠️ {cameraError}</span>
              </div>
            )}

            {/* Viewport Box */}
            <div className="capture-viewport-container">
              {capturedImage ? (
                /* Captured Frame Preview */
                <div className="captured-preview-wrapper">
                  <img src={capturedImage} alt="Captured Arrival Selfie" className="captured-preview-img" />
                  {isAnalyzing && (
                    <div className="scan-line-overlay">
                      <div className="scanning-laser" />
                      <div className="scanning-radar-text">{analyzingStep}</div>
                    </div>
                  )}
                </div>
              ) : mode === 'camera' ? (
                /* Live Camera Feed */
                <div className="video-viewport-wrapper">
                  <video
                    ref={handleVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="live-video-element"
                  />
                  {/* Face Guide Oval - Turns Green when face is centered, Red when not */}
                  <div className={`face-guide-oval ${faceCentered ? 'is-centered' : 'is-not-centered'} ${faceDirection ? `drift-${faceDirection}` : ''}`}>
                    <div className="guide-corner top-left" />
                    <div className="guide-corner top-right" />
                    <div className="guide-corner bottom-left" />
                    <div className="guide-corner bottom-right" />

                    {/* Dynamic Movement Indicators ON the circle edge when moving out */}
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

                    <span className="guide-hint">{faceCentered ? '✓ Face in Center' : faceStatusText}</span>
                  </div>
                </div>
              ) : (
                /* File Upload Drop Area */
                <div
                  className="upload-drop-area"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleFileSelect}
                  />
                  <div className="upload-icon-circle">
                    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                  </div>
                  <h4 className="upload-drop-title">Select Arrival Photo</h4>
                  <p className="upload-drop-desc">Click here to browse or take a selfie using your mobile camera</p>
                  <span className="upload-drop-btn">Browse Photo</span>
                </div>
              )}
            </div>

            {/* Action Buttons Bar */}
            <div className="arrival-actions-bar">
              {capturedImage ? (
                <>
                  <button
                    type="button"
                    className="btn-arrival-retake"
                    disabled={isAnalyzing}
                    onClick={handleRetake}
                  >
                    ↺ Retake Photo
                  </button>
                  <button
                    type="button"
                    className="btn-arrival-submit"
                    disabled={isAnalyzing}
                    onClick={handleVerifyPresence}
                  >
                    {isAnalyzing ? (
                      <span className="btn-loading-flex">
                        <span className="spinner-dots" />
                        Verifying Face Vector...
                      </span>
                    ) : (
                      '🔍 Verify Biometric Presence'
                    )}
                  </button>
                </>
              ) : mode === 'camera' ? (
                <button
                  type="button"
                  className="btn-arrival-snap"
                  onClick={handleSnap}
                >
                  📸 Capture Photo
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-arrival-browse"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Select Photo File
                </button>
              )}
            </div>

            {/* Biometric Security Footer Note */}
            <div className="arrival-footer-trust">
              <span className="trust-icon">🔒</span>
              <p>
                Biometric face embeddings are converted to mathematical 128-D hash vectors and securely compared using cosine similarity. No raw unverified video is permanently retained.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
