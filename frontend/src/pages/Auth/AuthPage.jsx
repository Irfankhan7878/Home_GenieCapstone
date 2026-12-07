import { useState } from 'react';
import { authService } from '../../services/authService';
import './AuthPage.css';

export default function AuthPage({ initialMode = 'login', onBackToHome, onAuthSuccess }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup' | 'forgot_password' | 'reset_password'
  const [resetToken, setResetToken] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState('English');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    otp: '',
    rememberMe: false,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        if (!formData.name.trim() || formData.name.trim().length < 2) {
          throw new Error('Please enter your full name (at least 2 characters)');
        }
        if (!formData.email.trim() || !formData.email.includes('@')) {
          throw new Error('Please enter a valid email address');
        }
        if (!formData.phone.trim() || formData.phone.trim().replace(/\D/g, '').length < 7) {
          throw new Error('Please enter a valid phone number (at least 7 digits)');
        }
        if (formData.password.length < 6) {
          throw new Error('Password must be at least 6 characters');
        }
        if (formData.password !== formData.confirmPassword) {
          throw new Error('Passwords do not match');
        }

        await authService.register({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          password: formData.password,
        });

        // Switch user to login mode instead of auto-logging in
        setMode('login');
        setFormData((prev) => ({
          ...prev,
          password: '',
          confirmPassword: '',
        }));
        setSuccessMessage('Account created successfully! Please sign in with your password.');
      } else if (mode === 'forgot_password') {
        if (!formData.email.trim() || !formData.email.includes('@')) {
          throw new Error('Please enter a valid email address');
        }
        const res = await authService.forgotPassword(formData.email.trim());
        setSuccessMessage('Reset code sent successfully. Please check your email.');
        
        // Auto-transition to reset_password (which asks for OTP + New Password)
        setTimeout(() => {
          setMode('reset_password');
          setSuccessMessage('');
          setErrorMessage('');
        }, 1500);
      } else if (mode === 'reset_password') {
        if (!formData.email.trim()) {
          throw new Error('Email is required');
        }
        if (formData.otp.length !== 6) {
          throw new Error('Please enter the 6-digit code sent to your email');
        }
        if (formData.password.length < 6) {
          throw new Error('Password must be at least 6 characters');
        }
        if (formData.password !== formData.confirmPassword) {
          throw new Error('Passwords do not match');
        }

        await authService.resetPassword(formData.email.trim(), formData.otp, formData.password);
        
        setSuccessMessage('Password reset successfully! Please sign in with your new password.');
        setMode('login');
        setFormData((prev) => ({
          ...prev,
          password: '',
          confirmPassword: '',
          otp: '',
        }));
      } else {
        if (!formData.email.trim()) {
          throw new Error('Please enter your email or username');
        }
        if (!formData.password) {
          throw new Error('Please enter your password');
        }

        const res = await authService.login({
          email: formData.email.trim(),
          password: formData.password,
          rememberMe: formData.rememberMe,
        });

        const displayName = res.user?.name ? res.user.name.split(' ')[0] : 'back';
        setSuccessMessage(`Welcome ${displayName}! Logging you in...`);
        setTimeout(() => {
          if (onAuthSuccess) onAuthSuccess(res.user);
          else if (onBackToHome) onBackToHome();
        }, 800);
      }
    } catch (err) {
      setErrorMessage(err.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const languages = ['English', 'हिन्दी', 'मराठी', 'தமிழ்', 'తెలుగు', 'ಕನ್ನಡ', 'বাংলা'];

  return (
    <div className="auth-page-root">
      {/* Main Split Container - Increased Size */}
      <div className="auth-card-container">
        
        {/* LEFT SECTION (Dark Emerald / Forest Slate Showcase) */}
        <div className="auth-showcase-panel">
          {/* Top Tagline */}
          <div className="auth-showcase-top">
            <p className="auth-showcase-tagline">
              Empowering local skills & fair livelihoods – trusted community services for everyone.
            </p>
          </div>

          {/* Heading */}
          <div className="auth-showcase-headline-wrap">
            <h1 className="auth-showcase-title">
              Manage your skills<br />
              & earnings
            </h1>
          </div>

          {/* Graphic Area: Concentric Rings + 3D Phone Mockup using public/login.png */}
          <div className="auth-showcase-visual">
            <div className="auth-concentric-rings">
              <div className="ring ring-outer" />
              <div className="ring ring-middle" />
              <div className="ring ring-inner" />
            </div>

            <div className="auth-phone-mockup-wrapper">
              <img 
                src="/login.png" 
                alt="Smartphone finance app preview" 
                className="auth-phone-mockup-img"
              />
            </div>
          </div>

          {/* Bottom Right Emblem Icon - Theme Emerald */}
          <div className="auth-showcase-bottom-badge" title="Universal Accessibility & Security">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="5" r="2" />
              <path d="M12 7v7" />
              <path d="M8 10l8 0" />
              <path d="M9 20l3-6 3 6" />
            </svg>
          </div>
        </div>

        {/* RIGHT SECTION (Clean White Form) */}
        <div className="auth-form-panel">
          
          {/* Header Row */}
          <header className="auth-form-header">
            {/* Logo matching Karmika brand with theme gradient */}
            <div className="auth-brand-logo-wrap">
              <div className="auth-brand-emblem">
                {/* Stylized Karmika Emblem Motif */}
                <svg 
                  className="auth-brand-svg-logo" 
                  viewBox="0 0 42 42" 
                  fill="none" 
                  xmlns="http://www.w3.org/2000/svg"
                  width="32" 
                  height="32"
                >
                  <polygon points="21,3 27,13 21,19 15,13" fill="#00A86B" />
                  <polygon points="6,15 16,15 13,25 3,21" fill="#14B8A6" />
                  <polygon points="26,15 36,15 39,21 29,25" fill="#14B8A6" />
                  <polygon points="21,17 27,24 21,31 15,24" fill="#0D9488" />
                  <polygon points="12,24 18,31 13,38 7,29" fill="#047857" />
                  <polygon points="30,24 35,29 29,38 24,31" fill="#047857" />
                </svg>
              </div>
              <span className="auth-brand-name-text">Karmika</span>
            </div>

            {/* Top-Right Toggle (Sign Up / Sign In) */}
            <button 
              type="button" 
              className="auth-top-switch-link"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setErrorMessage('');
                setSuccessMessage('');
              }}
            >
              <svg className="auth-user-outline-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4" />
                <path d="M6 21v-2a6 6 0 0 1 12 0v2" />
              </svg>
              <span>{mode === 'login' ? 'Sign Up' : 'Sign In'}</span>
            </button>
          </header>

          {/* Centered Form Body */}
          <div className="auth-form-body">
            <h2 className="auth-form-heading">
              {mode === 'login' && 'Sign In'}
              {mode === 'signup' && 'Sign Up'}
              {mode === 'forgot_password' && 'Reset Password'}
              {mode === 'reset_password' && 'Set New Password'}
            </h2>

            {/* Feedback Notifications */}
            {errorMessage && (
              <div className="auth-status-alert error" role="alert">
                <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="auth-status-alert success" role="alert">
                <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>{successMessage}</span>
              </div>
            )}

            <form className="auth-pill-form" onSubmit={handleSubmit} noValidate>
              
              {/* Extra Field for Sign Up: Full Name */}
              {mode === 'signup' && (
                <div className="auth-input-wrapper">
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Full Name"
                    className="auth-clean-pill-input"
                    required
                    autoComplete="name"
                  />
                </div>
              )}

              {/* Email / Username */}
              {(mode === 'signup' || mode === 'login' || mode === 'forgot_password' || mode === 'reset_password') && (
                <div className="auth-input-wrapper">
                  <input
                    type="text"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder={mode === 'signup' || mode === 'forgot_password' || mode === 'reset_password' ? 'Email Address' : 'Email or Username'}
                    className="auth-clean-pill-input"
                    required
                    autoComplete="username"
                    readOnly={mode === 'reset_password'}
                  />
                </div>
              )}

              {/* OTP Field for Reset Password */}
              {mode === 'reset_password' && (
                <div className="auth-input-wrapper">
                  <input
                    type="text"
                    name="otp"
                    value={formData.otp}
                    onChange={handleChange}
                    placeholder="6-Digit Reset Code"
                    className="auth-clean-pill-input"
                    required
                    maxLength="6"
                  />
                </div>
              )}

              {/* Extra Field for Sign Up: Phone Number */}
              {mode === 'signup' && (
                <div className="auth-input-wrapper">
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Phone Number (e.g. 9876543210)"
                    className="auth-clean-pill-input"
                    required
                    autoComplete="tel"
                  />
                </div>
              )}

              {/* Password */}
              {(mode === 'signup' || mode === 'login' || mode === 'reset_password') && (
                <div className="auth-input-wrapper password-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder={mode === 'reset_password' ? 'New Password' : 'Password'}
                    className="auth-clean-pill-input has-eye-btn"
                    required
                    autoComplete={mode === 'signup' || mode === 'reset_password' ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    className="auth-eye-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              )}

              {/* Confirm Password for Sign Up and Reset Password */}
              {(mode === 'signup' || mode === 'reset_password') && (
                <div className="auth-input-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm Password"
                    className="auth-clean-pill-input"
                    required
                    autoComplete="new-password"
                  />
                </div>
              )}

              {/* Remember Me and Forgot password link (Sign In mode) */}
              {mode === 'login' && (
                <div className="auth-options-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', padding: '0 4px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', color: '#64748b' }}>
                    <input 
                      type="checkbox" 
                      name="rememberMe" 
                      checked={formData.rememberMe} 
                      onChange={(e) => setFormData(prev => ({...prev, rememberMe: e.target.checked}))}
                      style={{ cursor: 'pointer', accentColor: '#059669' }}
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    className="auth-forgot-anchor"
                    onClick={() => {
                      setMode('forgot_password');
                      setErrorMessage('');
                      setSuccessMessage('');
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {/* Gradient Pill Submit Button - Matching Karmika Emerald Theme */}
              <button
                type="submit"
                className="auth-gradient-btn"
                disabled={loading}
              >
                {loading ? (
                  <span className="auth-spinner" />
                ) : (
                  <>
                    <svg 
                      className="auth-btn-icon" 
                      viewBox="0 0 24 24" 
                      width="20" 
                      height="20" 
                      fill="none" 
                      stroke="currentColor" 
                      strokeWidth="2.2" 
                      strokeLinecap="round" 
                      strokeLinejoin="round"
                    >
                      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                      <polyline points="10 17 15 12 10 7" />
                      <line x1="15" y1="12" x2="3" y2="12" />
                    </svg>
                    <span>
                      {mode === 'login' && 'Sign In'}
                      {mode === 'signup' && 'Sign Up'}
                      {mode === 'forgot_password' && 'Send Reset Link'}
                      {mode === 'reset_password' && 'Reset Password'}
                    </span>
                  </>
                )}
              </button>

              {/* Back to Login link for Forgot/Reset Password */}
              {(mode === 'forgot_password' || mode === 'reset_password') && (
                <div style={{ textAlign: 'center', marginTop: '16px' }}>
                  <button
                    type="button"
                    className="auth-forgot-anchor"
                    onClick={() => {
                      setMode('login');
                      setErrorMessage('');
                      setSuccessMessage('');
                    }}
                  >
                    Back to Sign In
                  </button>
                </div>
              )}

              {/* Back to Home Button Below Submit Button */}
              {onBackToHome && (
                <button
                  type="button"
                  className="auth-back-home-btn"
                  onClick={onBackToHome}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 12H5M12 19l-7-7 7-7" />
                  </svg>
                  <span>Back to Home</span>
                </button>
              )}
            </form>
          </div>

          {/* Footer Row */}
          <footer className="auth-form-footer">
            <div className="auth-footer-left">
              <span className="auth-copyright-text">© 2026 Karmika Inc.</span>
            </div>

            <div className="auth-footer-right">
              <a 
                href="#contact" 
                className="auth-footer-link"
                onClick={(e) => {
                  e.preventDefault();
                  if (onBackToHome) onBackToHome();
                }}
              >
                Contact Us
              </a>

              {/* Language Selector Dropdown */}
              <div className="auth-footer-lang-wrap">
                <button
                  type="button"
                  className="auth-footer-lang-btn"
                  onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                  aria-haspopup="true"
                  aria-expanded={langDropdownOpen}
                >
                  <span>{selectedLang}</span>
                  <svg 
                    className={`auth-chevron-icon ${langDropdownOpen ? 'rotated' : ''}`} 
                    viewBox="0 0 24 24" 
                    width="14" 
                    height="14" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="2.2" 
                    strokeLinecap="round" 
                    strokeLinejoin="round"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {langDropdownOpen && (
                  <div className="auth-footer-lang-dropdown">
                    {languages.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        className={`auth-lang-option ${selectedLang === lang ? 'active' : ''}`}
                        onClick={() => {
                          setSelectedLang(lang);
                          setLangDropdownOpen(false);
                        }}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </footer>

        </div>

      </div>
    </div>
  );
}
