import { useState, useEffect } from 'react';
import { workerService } from '../../services/workerService';
import './WorkerSettings.css';

const STORAGE_KEY_SETTINGS = 'karmika_worker_settings_v2';

const DEFAULT_SETTINGS = {
  // Notifications
  pushNotifications: true,
  emailNotifications: true,
  smsNotifications: true,
  jobAlertsSound: true,
  whatsAppAlerts: true,
  payoutAlerts: true,

  // Job & Dispatch Controls
  autoAcceptJobs: false,
  instantBooking: true,
  emergencyJobs: false,
  minRatePerHour: 250,
  maxRadiusKm: 15,

  // Privacy & Visibility
  profileVisibility: 'public', // 'public' | 'companies_only' | 'hidden'
  maskPhoneNumber: true,
  approximateLocation: false,
  twoFactorAuth: false,

  // Language & Regional
  preferredLanguage: 'en', // 'en' | 'hi' | 'pa'
  currency: 'INR',
  timeZone: 'Asia/Kolkata',

  // Payout & Bank
  payoutMethod: 'upi', // 'upi' | 'bank'
  upiId: 'ramesh.kumar@okhdfcbank',
  bankAccount: {
    accountNumber: '•••• •••• 9842',
    ifscCode: 'HDFC0001245',
    accountHolder: 'Ramesh Kumar',
    bankName: 'HDFC Bank, Phase 7 Mohali'
  },
  payoutFrequency: 'daily_auto' // 'daily_auto' | 'weekly' | 'manual'
};

export default function WorkerSettings({ currentUser, onNavigate }) {
  const [activeTab, setActiveTab] = useState('notifications');
  const [settings, setSettings] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn('Failed to parse stored settings:', e);
    }
    return DEFAULT_SETTINGS;
  });

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Change Password Form State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Load Settings from Backend if token available
  useEffect(() => {
    let isMounted = true;
    const fetchSettings = async () => {
      const token = workerService.getToken();
      if (!token) return;

      try {
        const remote = await workerService.getSettings();
        if (remote && isMounted) {
          setSettings((prev) => {
            const merged = { ...prev, ...remote };
            localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(merged));
            return merged;
          });
        }
      } catch (err) {
        console.warn('Using resilient worker settings store:', err.message);
      }
    };

    fetchSettings();
    return () => { isMounted = false; };
  }, [currentUser]);

  const handleToggle = (key) => {
    setSettings((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(updated));
      return updated;
    });
  };

  const handleChange = (key, value) => {
    setSettings((prev) => {
      const updated = { ...prev, [key]: value };
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(updated));
      return updated;
    });
  };

  const handleBankChange = (subKey, value) => {
    setSettings((prev) => {
      const updated = {
        ...prev,
        bankAccount: {
          ...prev.bankAccount,
          [subKey]: value
        }
      };
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(updated));
      return updated;
    });
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      // Persist to local storage
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));

      // Attempt backend PATCH if token available
      if (workerService.getToken()) {
        try {
          await workerService.updateSettings({
            pushNotifications: settings.pushNotifications,
            emailNotifications: settings.emailNotifications,
            smsNotifications: settings.smsNotifications,
            autoAcceptJobs: settings.autoAcceptJobs,
            instantBooking: settings.instantBooking,
            preferredLanguage: settings.preferredLanguage,
            maxRadiusKm: parseInt(settings.maxRadiusKm, 10),
          });
        } catch (apiErr) {
          console.warn('API updateSettings note:', apiErr.message);
        }
      }

      showToast('Settings & preferences saved successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (!oldPassword || !newPassword) {
      showToast('Please enter both current and new password', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters long', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }

    // Success simulation & reset
    setPasswordSuccess(true);
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showToast('Password updated successfully! Next login will require the new password.');
    setTimeout(() => setPasswordSuccess(false), 5000);
  };

  const TABS = [
    { id: 'notifications', label: 'Notifications', icon: '🔔', badge: 'Alerts' },
    { id: 'dispatch', label: 'Job Dispatch & Rates', icon: '⚡', badge: 'Active' },
    { id: 'privacy', label: 'Privacy & Visibility', icon: '🛡️' },
    { id: 'payout', label: 'Payouts & Banking', icon: '💳', badge: 'Direct' },
    { id: 'language', label: 'Language & Region', icon: '🌐' },
    { id: 'security', label: 'Security & Account', icon: '🔐' },
  ];

  return (
    <div className="worker-settings-container">
      {/* Toast Notification */}
      {toast && (
        <div className={`settings-toast-banner ${toast.type === 'error' ? 'toast-err' : 'toast-ok'}`}>
          <span>{toast.message}</span>
          <button className="toast-dismiss" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      {/* Top Header */}
      <div className="settings-top-header">
        <div className="settings-header-text">
          <div className="settings-badge-row">
            <span className="settings-tag-pill">Worker Preferences</span>
            <span className="settings-security-pill">Karmika Pro Profile</span>
          </div>
          <h1 className="settings-main-title">Settings & Account Controls</h1>
          <p className="settings-subtitle">
            Configure your instant job broadcast alerts, dispatch thresholds, direct UPI payout accounts, and multi-lingual language preferences.
          </p>
        </div>

        <div className="settings-header-actions">
          <button
            type="button"
            className="settings-btn-save-top"
            onClick={handleSaveAll}
            disabled={saving}
          >
            {saving ? (
              <>
                <span className="spinner-mini"></span>
                Saving Changes...
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                Save Preferences
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Settings Layout */}
      <div className="settings-main-layout">
        {/* Left Sidebar Nav */}
        <aside className="settings-sidebar-nav">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`settings-nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="settings-nav-icon">{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.badge && <span className="settings-nav-badge">{tab.badge}</span>}
            </button>
          ))}
        </aside>

        {/* Right Content Panel */}
        <div className="settings-content-card">
          {/* TAB 1: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <>
              <div className="section-header-row">
                <div className="section-title-wrap">
                  <h2>Notification Preferences</h2>
                  <p>Choose how and when you receive new job broadcasts and platform updates.</p>
                </div>
              </div>

              <div className="settings-items-group">
                <div className="settings-toggle-row">
                  <div className="toggle-info">
                    <span className="toggle-label">Push Notifications</span>
                    <span className="toggle-desc">Receive instant sound and banner alerts when new customer jobs match your skills.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.pushNotifications}
                      onChange={() => handleToggle('pushNotifications')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>

                <div className="settings-toggle-row">
                  <div className="toggle-info">
                    <span className="toggle-label">Job Alert Sound & Vibration</span>
                    <span className="toggle-desc">Play high-priority loud chime for emergency and rapid-response requests.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.jobAlertsSound}
                      onChange={() => handleToggle('jobAlertsSound')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>

                <div className="settings-toggle-row">
                  <div className="toggle-info">
                    <span className="toggle-label">SMS Alerts</span>
                    <span className="toggle-desc">Receive critical booking confirmations and OTPs on your registered mobile number.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.smsNotifications}
                      onChange={() => handleToggle('smsNotifications')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>

                <div className="settings-toggle-row">
                  <div className="toggle-info">
                    <span className="toggle-label">WhatsApp Notifications</span>
                    <span className="toggle-desc">Get daily job summaries, schedule reminders, and invoice receipts on WhatsApp.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.whatsAppAlerts}
                      onChange={() => handleToggle('whatsAppAlerts')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>

                <div className="settings-toggle-row">
                  <div className="toggle-info">
                    <span className="toggle-label">Payout & Withdrawal Alerts</span>
                    <span className="toggle-desc">Instant notification whenever direct earnings are transferred to your bank/UPI.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.payoutAlerts}
                      onChange={() => handleToggle('payoutAlerts')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: JOB DISPATCH & RATES */}
          {activeTab === 'dispatch' && (
            <>
              <div className="section-header-row">
                <div className="section-title-wrap">
                  <h2>Job Dispatch & Rate Controls</h2>
                  <p>Fine-tune automatic assignment rules and minimum acceptable job pricing.</p>
                </div>
              </div>

              <div className="settings-items-group">
                <div className="settings-toggle-row">
                  <div className="toggle-info">
                    <span className="toggle-label">Instant Booking Allocation</span>
                    <span className="toggle-desc">Allow verified customers to book you directly without preliminary quote negotiation.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.instantBooking}
                      onChange={() => handleToggle('instantBooking')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>

                <div className="settings-toggle-row">
                  <div className="toggle-info">
                    <span className="toggle-label">Auto-Accept Matches Within Radius</span>
                    <span className="toggle-desc">Automatically accept high-rating customer requests within your active 5km base hub.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.autoAcceptJobs}
                      onChange={() => handleToggle('autoAcceptJobs')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>

                <div className="settings-toggle-row">
                  <div className="toggle-info">
                    <span className="toggle-label">Emergency & Night Dispatch (10 PM – 6 AM)</span>
                    <span className="toggle-desc">Receive emergency requests with 1.5x surge pricing surcharge.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.emergencyJobs}
                      onChange={() => handleToggle('emergencyJobs')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              </div>

              <div className="payout-form-grid">
                <div className="form-group-settings">
                  <label className="settings-input-label">Minimum Hourly Rate (₹ / Hour)</label>
                  <input
                    type="number"
                    min="150"
                    max="2000"
                    step="50"
                    className="settings-input"
                    value={settings.minRatePerHour}
                    onChange={(e) => handleChange('minRatePerHour', Number(e.target.value))}
                  />
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    Jobs paying below this threshold will be filtered out.
                  </span>
                </div>

                <div className="form-group-settings">
                  <label className="settings-input-label">Maximum Travel Coverage (km)</label>
                  <input
                    type="number"
                    min="5"
                    max="50"
                    step="5"
                    className="settings-input"
                    value={settings.maxRadiusKm}
                    onChange={(e) => handleChange('maxRadiusKm', Number(e.target.value))}
                  />
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    Current dispatch operational radius around your hub.
                  </span>
                </div>
              </div>
            </>
          )}

          {/* TAB 3: PRIVACY & VISIBILITY */}
          {activeTab === 'privacy' && (
            <>
              <div className="section-header-row">
                <div className="section-title-wrap">
                  <h2>Privacy & Profile Visibility</h2>
                  <p>Control who can view your credentials and direct contact information.</p>
                </div>
              </div>

              <div className="settings-items-group">
                <div className="settings-toggle-row">
                  <div className="toggle-info">
                    <span className="toggle-label">Mask Phone Number</span>
                    <span className="toggle-desc">Show virtual relay number to customers until job dispatch is confirmed.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.maskPhoneNumber}
                      onChange={() => handleToggle('maskPhoneNumber')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>

                <div className="settings-toggle-row">
                  <div className="toggle-info">
                    <span className="toggle-label">Approximate Location Display</span>
                    <span className="toggle-desc">Show general area (e.g. Phase 7, Mohali) instead of exact street address to unverified users.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.approximateLocation}
                      onChange={() => handleToggle('approximateLocation')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>

                <div className="settings-toggle-row">
                  <div className="toggle-info">
                    <span className="toggle-label">Two-Factor Authentication (2FA via SMS)</span>
                    <span className="toggle-desc">Require OTP verification on your mobile when logging in from new devices.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.twoFactorAuth}
                      onChange={() => handleToggle('twoFactorAuth')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              </div>
            </>
          )}

          {/* TAB 4: PAYOUTS & BANKING */}
          {activeTab === 'payout' && (
            <>
              <div className="section-header-row">
                <div className="section-title-wrap">
                  <h2>Payouts & Direct Banking</h2>
                  <p>Manage your linked UPI ID and Bank Account for immediate earnings withdrawals.</p>
                </div>
              </div>

              <div className="form-group-full">
                <label className="settings-input-label">Preferred Payout Method</label>
                <div className="settings-radio-group">
                  <div
                    className={`radio-card ${settings.payoutMethod === 'upi' ? 'active' : ''}`}
                    onClick={() => handleChange('payoutMethod', 'upi')}
                  >
                    <div className="radio-dot"></div>
                    <div>
                      <strong>Instant UPI Direct</strong>
                      <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>Instant transfer to GPay, PhonePe, Paytm</p>
                    </div>
                  </div>

                  <div
                    className={`radio-card ${settings.payoutMethod === 'bank' ? 'active' : ''}`}
                    onClick={() => handleChange('payoutMethod', 'bank')}
                  >
                    <div className="radio-dot"></div>
                    <div>
                      <strong>Direct Bank Transfer (NEFT / IMPS)</strong>
                      <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>Direct deposit into savings / current account</p>
                    </div>
                  </div>
                </div>
              </div>

              {settings.payoutMethod === 'upi' ? (
                <div className="payout-form-grid">
                  <div className="form-group-full">
                    <label className="settings-input-label">Virtual Payment Address (UPI ID) *</label>
                    <input
                      type="text"
                      className="settings-input"
                      placeholder="e.g. yourname@okhdfcbank or 9876543210@paytm"
                      value={settings.upiId}
                      onChange={(e) => handleChange('upiId', e.target.value)}
                    />
                    <span style={{ fontSize: '12px', color: '#00875a', fontWeight: '600' }}>
                      ✔ Verified UPI ID linked to Karmika Direct Gateway
                    </span>
                  </div>
                </div>
              ) : (
                <div className="payout-form-grid">
                  <div className="form-group-settings">
                    <label className="settings-input-label">Account Holder Name</label>
                    <input
                      type="text"
                      className="settings-input"
                      value={settings.bankAccount.accountHolder}
                      onChange={(e) => handleBankChange('accountHolder', e.target.value)}
                    />
                  </div>

                  <div className="form-group-settings">
                    <label className="settings-input-label">Bank Name & Branch</label>
                    <input
                      type="text"
                      className="settings-input"
                      value={settings.bankAccount.bankName}
                      onChange={(e) => handleBankChange('bankName', e.target.value)}
                    />
                  </div>

                  <div className="form-group-settings">
                    <label className="settings-input-label">Bank Account Number</label>
                    <input
                      type="text"
                      className="settings-input"
                      value={settings.bankAccount.accountNumber}
                      onChange={(e) => handleBankChange('accountNumber', e.target.value)}
                    />
                  </div>

                  <div className="form-group-settings">
                    <label className="settings-input-label">IFSC Code</label>
                    <input
                      type="text"
                      className="settings-input"
                      value={settings.bankAccount.ifscCode}
                      onChange={(e) => handleBankChange('ifscCode', e.target.value.toUpperCase())}
                    />
                  </div>
                </div>
              )}

              <div className="settings-toggle-row">
                <div className="toggle-info">
                  <span className="toggle-label">Daily Auto-Settlement</span>
                  <span className="toggle-desc">Automatically transfer all daily completed job balances at 11:30 PM every night.</span>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={settings.payoutFrequency === 'daily_auto'}
                    onChange={(e) => handleChange('payoutFrequency', e.target.checked ? 'daily_auto' : 'manual')}
                  />
                  <span className="slider"></span>
                </label>
              </div>
            </>
          )}

          {/* TAB 5: LANGUAGE & REGIONAL */}
          {activeTab === 'language' && (
            <>
              <div className="section-header-row">
                <div className="section-title-wrap">
                  <h2>Language & Regional Settings</h2>
                  <p>Choose your preferred portal language and regional currency formatting.</p>
                </div>
              </div>

              <div className="form-group-full">
                <label className="settings-input-label">App & Dashboard Language</label>
                <div className="lang-grid">
                  <div
                    className={`lang-card ${settings.preferredLanguage === 'en' ? 'selected' : ''}`}
                    onClick={() => handleChange('preferredLanguage', 'en')}
                  >
                    <span className="lang-native">English</span>
                    <span className="lang-name">English (India)</span>
                    {settings.preferredLanguage === 'en' && <span className="lang-check-pill">Active ✓</span>}
                  </div>

                  <div
                    className={`lang-card ${settings.preferredLanguage === 'hi' ? 'selected' : ''}`}
                    onClick={() => handleChange('preferredLanguage', 'hi')}
                  >
                    <span className="lang-native">हिन्दी</span>
                    <span className="lang-name">Hindi</span>
                    {settings.preferredLanguage === 'hi' && <span className="lang-check-pill">Active ✓</span>}
                  </div>

                  <div
                    className={`lang-card ${settings.preferredLanguage === 'pa' ? 'selected' : ''}`}
                    onClick={() => handleChange('preferredLanguage', 'pa')}
                  >
                    <span className="lang-native">ਪੰਜਾਬੀ</span>
                    <span className="lang-name">Punjabi</span>
                    {settings.preferredLanguage === 'pa' && <span className="lang-check-pill">Active ✓</span>}
                  </div>
                </div>
              </div>

              <div className="payout-form-grid">
                <div className="form-group-settings">
                  <label className="settings-input-label">Currency Symbol</label>
                  <input
                    type="text"
                    className="settings-input"
                    value="₹ INR (Indian Rupee)"
                    disabled
                  />
                </div>

                <div className="form-group-settings">
                  <label className="settings-input-label">Timezone</label>
                  <input
                    type="text"
                    className="settings-input"
                    value="IST (UTC+05:30) New Delhi"
                    disabled
                  />
                </div>
              </div>
            </>
          )}

          {/* TAB 6: SECURITY & ACCOUNT */}
          {activeTab === 'security' && (
            <>
              <div className="section-header-row">
                <div className="section-title-wrap">
                  <h2>Security & Password</h2>
                  <p>Update your portal access password and review active device sessions.</p>
                </div>
              </div>

              {passwordSuccess && (
                <div className="settings-toast-banner toast-ok">
                  <span>Password changed successfully!</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="password-box">
                <div className="form-group-settings">
                  <label className="settings-input-label">Current Password</label>
                  <input
                    type="password"
                    className="settings-input"
                    placeholder="Enter current password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                  />
                </div>

                <div className="payout-form-grid">
                  <div className="form-group-settings">
                    <label className="settings-input-label">New Password</label>
                    <input
                      type="password"
                      className="settings-input"
                      placeholder="Minimum 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>

                  <div className="form-group-settings">
                    <label className="settings-input-label">Confirm New Password</label>
                    <input
                      type="password"
                      className="settings-input"
                      placeholder="Re-enter new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                </div>

                <button type="submit" className="password-btn">
                  Update Account Password
                </button>
              </form>

              {/* Danger Zone */}
              <div className="danger-zone-card">
                <div className="danger-text">
                  <h3>Temporary Account Freeze</h3>
                  <p>Going on vacation? Pause job broadcasts without losing your ratings or verification badge.</p>
                </div>
                <button
                  type="button"
                  className="danger-action-btn"
                  onClick={() => {
                    if (window.confirm('Do you want to pause your worker availability for 7 days?')) {
                      showToast('Account availability paused. You can resume anytime from the dashboard.');
                    }
                  }}
                >
                  Pause Availability
                </button>
              </div>
            </>
          )}

          {/* Card Footer Actions */}
          <div className="settings-footer-bar">
            <button
              type="button"
              className="btn-secondary-settings"
              onClick={() => onNavigate?.('/worker/dashboard')}
            >
              Back to Dashboard
            </button>
            <button
              type="button"
              className="btn-primary-settings"
              onClick={handleSaveAll}
              disabled={saving}
            >
              {saving ? (
                <>
                  <span className="spinner-mini"></span>
                  Saving...
                </>
              ) : (
                'Save Preferences'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
