import React, { useEffect, useRef, useState } from 'react';
import './LoadingAnimation.css';

/**
 * LoadingAnimation
 * Renders the worker loading animation video with real-time background chroma removal
 * ensuring ZERO background (no checkered pattern, no grey/white box).
 * 
 * Props:
 * - size: 'small' (60px) | 'medium' (110px) | 'large' (170px) | 'xl' (220px)
 * - text: Optional loading message string (e.g. "Fetching details...")
 * - fullScreen: If true, centers over the entire viewport with a soft transparent backdrop
 * - overlay: If true, fills its parent container
 * - className: Additional CSS class
 */
export default function LoadingAnimation({
  size = 'medium',
  text = 'Loading...',
  fullScreen = false,
  overlay = false,
  className = '',
}) {
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const animFrameIdRef = useRef(null);
  const [videoLoaded, setVideoLoaded] = useState(false);

  // Determine dimension based on size prop
  const getDimensions = () => {
    switch (size) {
      case 'small':
        return { width: 90, height: 60 };
      case 'large':
        return { width: 240, height: 160 };
      case 'xl':
        return { width: 320, height: 213 };
      case 'medium':
      default:
        return { width: 160, height: 106 };
    }
  };

  const { width, height } = getDimensions();

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    let isCancelled = false;

    // Use willReadFrequently for high-performance 60fps canvas pixel operations
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const renderFrame = () => {
      if (isCancelled) return;

      if (video.readyState >= 2 && !video.paused && !video.ended) {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(video, 0, 0, width, height);

        try {
          const imgData = ctx.getImageData(0, 0, width, height);
          const data = imgData.data;
          const len = data.length;

          // Remove checkerboard transparency grid:
          // In the AI-generated video, the background is a neutral grey/white checkerboard.
          // Neutral means R, G, B are nearly identical (low saturation).
          // Bright means all values are > 175.
          for (let i = 0; i < len; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            const max = r > g ? (r > b ? r : b) : (g > b ? g : b);
            const min = r < g ? (r < b ? r : b) : (g < b ? g : b);
            const diff = max - min;

            // Background checkerboard pixel detection
            if (diff <= 16 && min >= 180) {
              data[i + 3] = 0; // 100% transparent
            } else if (diff <= 26 && min >= 170) {
              // Smooth anti-aliased edge feathering
              const edgeAlpha = Math.round(
                ((diff - 16) / 10) * 255 * (1 - (min - 170) / 85)
              );
              data[i + 3] = Math.max(0, Math.min(255, edgeAlpha));
            }
          }

          ctx.putImageData(imgData, 0, 0);
        } catch {
          // Cross-origin fallback (if any)
        }
      }

      animFrameIdRef.current = requestAnimationFrame(renderFrame);
    };

    const handleCanPlay = () => {
      setVideoLoaded(true);
      video.play().catch(() => {
        // Autoplay policy handled silently
      });
      if (!animFrameIdRef.current) {
        animFrameIdRef.current = requestAnimationFrame(renderFrame);
      }
    };

    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('loadeddata', handleCanPlay);

    if (video.readyState >= 2) {
      handleCanPlay();
    }

    return () => {
      isCancelled = true;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('loadeddata', handleCanPlay);
    };
  }, [width, height]);

  const containerClasses = [
    'karmika-loader-container',
    fullScreen ? 'loader-fullscreen' : '',
    overlay ? 'loader-overlay' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={containerClasses} role="status" aria-live="polite">
      {/* Hidden source video */}
      <video
        ref={videoRef}
        src="/loading-animation.mp4"
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        className="karmika-loader-hidden-video"
      />

      <div className="karmika-loader-visual">
        {/* Transparent canvas rendering */}
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="karmika-loader-canvas"
          style={{ width: `${width}px`, height: `${height}px` }}
        />

        {/* Fallback spinner while video buffers */}
        {!videoLoaded && (
          <div
            className="karmika-loader-fallback"
            style={{ width: `${Math.round(width * 0.6)}px`, height: `${Math.round(height * 0.6)}px` }}
          >
            <div className="fallback-pulse-ring" />
          </div>
        )}
      </div>

      {text && <p className="karmika-loader-text">{text}</p>}
    </div>
  );
}
