import React, { useEffect, useState, useRef } from 'react';
import videoCallService from '../../services/videoCallService';
import './VideoCallModal.css';

export default function VideoCallModal() {
  const [callState, setCallState] = useState(videoCallService.getSnapshot());
  const [callDuration, setCallDuration] = useState(0);
  const [isPipSwapped, setIsPipSwapped] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const modalRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    const unsubscribe = videoCallService.subscribe((snapshot) => {
      setCallState({ ...snapshot });
    });
    return () => unsubscribe();
  }, []);

  // Bind local & remote media streams to HTML5 <video> elements
  useEffect(() => {
    if (localVideoRef.current && callState.localStream) {
      localVideoRef.current.srcObject = callState.localStream;
    }
  }, [callState.localStream, callState.state, isPipSwapped]);

  useEffect(() => {
    if (remoteVideoRef.current && callState.remoteStream) {
      remoteVideoRef.current.srcObject = callState.remoteStream;
    }
  }, [callState.remoteStream, callState.state, isPipSwapped]);

  // Active call duration timer
  useEffect(() => {
    if (callState.state === 'CONNECTED') {
      setCallDuration(0);
      timerRef.current = setInterval(() => {
        setCallDuration((d) => d + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setCallDuration(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callState.state]);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      modalRef.current?.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  if (callState.state === 'IDLE') {
    return null;
  }

  const { callData, isMuted, isVideoOff, isScreenSharing } = callState;
  const peerName = callData?.peerName || 'Contact';
  const peerRole = callData?.peerRole || 'User';
  const peerAvatar = callData?.peerAvatar;

  // ═══════════════════════════════════════════════════════════
  // 1. INCOMING CALL NOTIFICATION MODAL
  // ═══════════════════════════════════════════════════════════
  if (callState.state === 'INCOMING') {
    return (
      <div className="vcm-backdrop">
        <div className="vcm-incoming-card">
          <div className="vcm-incoming-top">
            <span className="vcm-incoming-badge">
              <span className="vcm-badge-pulse" />
              Incoming Video Call
            </span>
          </div>

          <div className="vcm-avatar-ripple-wrap">
            <div className="vcm-ripple r1" />
            <div className="vcm-ripple r2" />
            <div className="vcm-ripple r3" />
            {peerAvatar ? (
              <img src={peerAvatar} alt={peerName} className="vcm-incoming-avatar" />
            ) : (
              <div className="vcm-incoming-avatar fallback">
                {peerName.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <h3 className="vcm-incoming-name">{peerName}</h3>
          <p className="vcm-incoming-sub">{peerRole} is requesting video consultation</p>

          <div className="vcm-incoming-actions">
            <button
              type="button"
              className="vcm-btn vcm-decline-btn"
              onClick={() => videoCallService.rejectCall()}
              title="Decline Call"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91" />
                <line x1="23" y1="1" x2="1" y2="23" />
              </svg>
              <span>Decline</span>
            </button>

            <button
              type="button"
              className="vcm-btn vcm-accept-btn"
              onClick={() => videoCallService.acceptCall()}
              title="Accept Video Call"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </svg>
              <span>Accept Video</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════
  // 2. OUTGOING / CALLING STATE MODAL
  // ═══════════════════════════════════════════════════════════
  if (callState.state === 'CALLING') {
    return (
      <div className="vcm-backdrop">
        <div className="vcm-calling-card">
          {/* Local preview background */}
          <div className="vcm-calling-preview-bg">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="vcm-calling-video-bg"
            />
            <div className="vcm-calling-overlay" />
          </div>

          <div className="vcm-calling-content">
            <div className="vcm-avatar-ripple-wrap">
              <div className="vcm-ripple r1" />
              <div className="vcm-ripple r2" />
              {peerAvatar ? (
                <img src={peerAvatar} alt={peerName} className="vcm-incoming-avatar" />
              ) : (
                <div className="vcm-incoming-avatar fallback">
                  {peerName.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            <h3 className="vcm-calling-name">Calling {peerName}...</h3>
            <p className="vcm-calling-status">
              <span className="vcm-calling-dot" />
              Connecting secure video relay...
            </p>

            <div className="vcm-calling-actions">
              {/* Quick simulation button for instant demonstration */}
              <button
                type="button"
                className="vcm-btn vcm-demo-answer-btn"
                onClick={() => videoCallService.simulateAnswer()}
                title="Simulate Answer for instant preview"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                <span>Simulate Answer (Demo)</span>
              </button>

              <button
                type="button"
                className="vcm-btn vcm-end-btn"
                onClick={() => videoCallService.endCall()}
                title="Cancel Call"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
                <span>Cancel</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════
  // 3. ACTIVE / CONNECTED VIDEO CALL CONSOLE
  // ═══════════════════════════════════════════════════════════
  return (
    <div className={`vcm-backdrop ${isFullscreen ? 'is-fullscreen' : ''}`}>
      <div className="vcm-active-console" ref={modalRef}>
        
        {/* ── Top Header Overlay ── */}
        <div className="vcm-console-header">
          <div className="vcm-user-info">
            {peerAvatar ? (
              <img src={peerAvatar} alt={peerName} className="vcm-header-avatar" />
            ) : (
              <div className="vcm-header-avatar fallback">
                {peerName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="vcm-header-text">
              <h4 className="vcm-header-name">{peerName}</h4>
              <div className="vcm-header-meta">
                <span className="vcm-live-dot" />
                <span>LIVE</span>
                <span className="vcm-sep">•</span>
                <span className="vcm-timer">{formatTimer(callDuration)}</span>
                <span className="vcm-sep">•</span>
                <span className="vcm-quality-tag">HD Encrypted</span>
              </div>
            </div>
          </div>

          <div className="vcm-header-actions">
            <button
              type="button"
              className="vcm-header-icon-btn"
              onClick={() => setIsPipSwapped(!isPipSwapped)}
              title="Switch Main & PiP Video"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
              </svg>
            </button>
            <button
              type="button"
              className="vcm-header-icon-btn"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
              </svg>
            </button>
          </div>
        </div>

        {/* ── Video Streams Area ── */}
        <div className="vcm-video-stage">
          {/* Main Display Video */}
          <div className="vcm-main-video-wrap">
            <video
              ref={isPipSwapped ? localVideoRef : remoteVideoRef}
              autoPlay
              playsInline
              muted={isPipSwapped}
              className="vcm-main-video"
            />
          </div>

          {/* Picture-in-Picture Floating Window */}
          <div
            className="vcm-pip-video-wrap"
            onClick={() => setIsPipSwapped(!isPipSwapped)}
            title="Click to swap feeds"
          >
            <video
              ref={isPipSwapped ? remoteVideoRef : localVideoRef}
              autoPlay
              playsInline
              muted={!isPipSwapped}
              className="vcm-pip-video"
            />
            <div className="vcm-pip-tag">
              {isPipSwapped ? peerName : 'You'}
              {!isPipSwapped && isMuted && <span className="vcm-pip-mute-icon">🔇</span>}
            </div>
          </div>
        </div>

        {/* ── Bottom Floating Controls Bar ── */}
        <div className="vcm-console-dock">
          {/* Audio Mute Toggle */}
          <button
            type="button"
            className={`vcm-dock-btn ${isMuted ? 'is-danger' : 'is-default'}`}
            onClick={() => videoCallService.toggleMute()}
            title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
          >
            {isMuted ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <line x1="1" y1="1" x2="23" y2="23" />
                <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
                <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            )}
            <span className="vcm-dock-label">{isMuted ? 'Unmute' : 'Mute'}</span>
          </button>

          {/* Video Toggle */}
          <button
            type="button"
            className={`vcm-dock-btn ${isVideoOff ? 'is-danger' : 'is-default'}`}
            onClick={() => videoCallService.toggleVideo()}
            title={isVideoOff ? 'Turn Video On' : 'Turn Video Off'}
          >
            {isVideoOff ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h1m5 0h6a2 2 0 0 1 2 2v3m5-3l-5 4m0 4l5 4" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </svg>
            )}
            <span className="vcm-dock-label">{isVideoOff ? 'Start Cam' : 'Stop Cam'}</span>
          </button>

          {/* Screen Share Toggle */}
          <button
            type="button"
            className={`vcm-dock-btn ${isScreenSharing ? 'is-active' : 'is-default'}`}
            onClick={() => videoCallService.toggleScreenShare()}
            title={isScreenSharing ? 'Stop Screen Share' : 'Share Screen'}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
            <span className="vcm-dock-label">{isScreenSharing ? 'Sharing' : 'Share'}</span>
          </button>

          {/* End Call Button */}
          <button
            type="button"
            className="vcm-dock-btn is-end"
            onClick={() => videoCallService.endCall()}
            title="End Video Call"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91" />
              <line x1="23" y1="1" x2="1" y2="23" />
            </svg>
            <span className="vcm-dock-label">End Call</span>
          </button>
        </div>

      </div>
    </div>
  );
}
