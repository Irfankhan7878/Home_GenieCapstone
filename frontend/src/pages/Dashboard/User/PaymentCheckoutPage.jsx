import { useState, useEffect } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import { userService } from '../../../services/userService';
import './PaymentCheckoutPage.css';

const PAYMENT_METHODS = [
  {
    id: 'upi',
    label: 'UPI',
    icon: (
      <svg viewBox="0 0 40 40" fill="none" style={{ width: 32, height: 32 }}>
        <rect width="40" height="40" rx="8" fill="#7C3AED" />
        <text x="50%" y="56%" textAnchor="middle" dominantBaseline="middle" fill="white" fontSize="12" fontWeight="700">UPI</text>
      </svg>
    ),
    apps: ['Google Pay', 'PhonePe', 'Paytm', 'BHIM'],
  },
  {
    id: 'card',
    label: 'Credit / Debit Card',
    icon: (
      <svg viewBox="0 0 40 40" fill="none" style={{ width: 32, height: 32 }}>
        <rect width="40" height="40" rx="8" fill="#1b6b3a" />
        <rect x="6" y="13" width="28" height="14" rx="2" fill="white" fillOpacity="0.15" stroke="white" strokeWidth="1.5" />
        <rect x="6" y="19" width="28" height="4" fill="white" fillOpacity="0.3" />
        <rect x="8" y="23" width="8" height="2" rx="1" fill="white" fillOpacity="0.7" />
      </svg>
    ),
  },
  {
    id: 'netbanking',
    label: 'Net Banking',
    icon: (
      <svg viewBox="0 0 40 40" fill="none" style={{ width: 32, height: 32 }}>
        <rect width="40" height="40" rx="8" fill="#0369a1" />
        <path d="M8 28h24M20 12l12 8H8l12-8z" stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
        <rect x="11" y="20" width="3" height="8" rx="1" fill="white" />
        <rect x="18.5" y="20" width="3" height="8" rx="1" fill="white" />
        <rect x="26" y="20" width="3" height="8" rx="1" fill="white" />
      </svg>
    ),
  },
  {
    id: 'wallet',
    label: 'Wallet',
    icon: (
      <svg viewBox="0 0 40 40" fill="none" style={{ width: 32, height: 32 }}>
        <rect width="40" height="40" rx="8" fill="#d97706" />
        <rect x="6" y="13" width="28" height="16" rx="3" fill="white" fillOpacity="0.2" stroke="white" strokeWidth="1.5" />
        <circle cx="28" cy="21" r="3" fill="white" />
      </svg>
    ),
  },
];

const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Bank', 'Punjab National Bank', 'Bank of Baroda'];
const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm', 'BHIM'];
const WALLETS = ['Paytm Wallet', 'Amazon Pay', 'Mobikwik', 'Freecharge'];

export default function PaymentCheckoutPage() {
  const { pendingBooking, setPendingBooking, setActivePage } = useDashboard();
  const [selectedMethod, setSelectedMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [selectedUpiApp, setSelectedUpiApp] = useState('Google Pay');
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [saveCard, setSaveCard] = useState(false);
  const [selectedBank, setSelectedBank] = useState(BANKS[0]);
  const [selectedWallet, setSelectedWallet] = useState(WALLETS[0]);
  const [step, setStep] = useState('method'); // 'method' | 'confirm' | 'processing' | 'success' | 'failed'
  const [errorMsg, setErrorMsg] = useState('');
  const [booking, setBooking] = useState(pendingBooking);

  useEffect(() => {
    if (pendingBooking) setBooking(pendingBooking);
  }, [pendingBooking]);

  const amount = booking?.totalAmount || booking?.amount || 0;
  const serviceName = booking?.serviceTitle || booking?.serviceName || 'Service Booking';
  const bookingId = booking?.id || booking?.bookingId;
  const providerName = booking?.assignedName || booking?.companyName || booking?.providerName || 'Service Provider';

  const formatCardNumber = (val) => {
    return val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiry = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handlePay = async () => {
    setErrorMsg('');
    if (selectedMethod === 'upi' && !upiId && selectedUpiApp === 'enter-id') {
      setErrorMsg('Please enter your UPI ID.');
      return;
    }
    if (selectedMethod === 'card') {
      if (cardNumber.replace(/\s/g, '').length < 16) { setErrorMsg('Enter a valid 16-digit card number.'); return; }
      if (!cardName.trim()) { setErrorMsg('Enter cardholder name.'); return; }
      if (cardExpiry.length < 5) { setErrorMsg('Enter valid expiry (MM/YY).'); return; }
      if (cardCvv.length < 3) { setErrorMsg('Enter valid CVV.'); return; }
    }

    setStep('processing');
    try {
      // Simulate processing delay for UX realism
      await new Promise(r => setTimeout(r, 2000));

      if (bookingId) {
        const validMethods = ['upi', 'card', 'netbanking', 'cash'];
        const method = validMethods.includes(selectedMethod) ? selectedMethod : 'upi';
        await userService.recordPayment({
          bookingId,
          paymentMethod: method,
        });
      }
      setStep('success');
    } catch (err) {
      console.error('Payment failed:', err);
      setStep('failed');
      setErrorMsg(err.message || 'Payment processing failed. Please try again.');
    }
  };

  if (step === 'processing') {
    return (
      <div className="pcp-overlay">
        <div className="pcp-processing">
          <div className="pcp-spinner" />
          <h2>Processing Payment</h2>
          <p>Securing your payment in escrow…</p>
          <p className="pcp-escrow-note">🔒 Your payment is protected by our escrow system</p>
        </div>
      </div>
    );
  }

  if (step === 'success') {
    return (
      <div className="pcp-overlay">
        <div className="pcp-result pcp-result--success">
          <div className="pcp-result-icon pcp-result-icon--success">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <h2>Payment Successful!</h2>
          <p className="pcp-result-amount">₹{Number(amount).toLocaleString('en-IN')}</p>
          <div className="pcp-escrow-banner">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 20, height: 20, flexShrink: 0 }}>
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <div>
              <strong>Held in Escrow</strong>
              <p>Your payment is securely held. Funds will be released to the provider only after both you and the worker confirm the job is complete.</p>
            </div>
          </div>
          <div className="pcp-result-actions">
            <button className="pcp-btn pcp-btn--primary" onClick={() => { setStep('method'); setPendingBooking(null); setActivePage('bookings'); }}>
              View My Bookings
            </button>
            <button className="pcp-btn pcp-btn--ghost" onClick={() => { setStep('method'); setPendingBooking(null); setActivePage('payments'); }}>
              View Payments
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'failed') {
    return (
      <div className="pcp-overlay">
        <div className="pcp-result pcp-result--failed">
          <div className="pcp-result-icon pcp-result-icon--failed">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
          <h2>Payment Failed</h2>
          <p>{errorMsg || 'Something went wrong. Please try again.'}</p>
          <div className="pcp-result-actions">
            <button className="pcp-btn pcp-btn--primary" onClick={() => setStep('method')}>Try Again</button>
            <button className="pcp-btn pcp-btn--ghost" onClick={() => { setPendingBooking(null); setActivePage('bookings'); }}>Go to Bookings</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pcp-root">
      {/* Header */}
      <div className="pcp-header">
        <button className="pcp-back-btn" onClick={() => { setPendingBooking(null); setActivePage('book-service'); }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 20, height: 20 }}>
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
          Back
        </button>
        <h1 className="pcp-title">Complete Payment</h1>
        <div className="pcp-secure-badge">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14 }}>
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          Secure
        </div>
      </div>

      <div className="pcp-body">
        {/* Order Summary */}
        <div className="pcp-summary-card">
          <div className="pcp-summary-header">Order Summary</div>
          <div className="pcp-summary-service">
            <div className="pcp-service-icon">🔧</div>
            <div className="pcp-service-info">
              <div className="pcp-service-name">{serviceName}</div>
              <div className="pcp-service-provider">Provider: {providerName}</div>
              {booking?.bookingDate && (
                <div className="pcp-service-date">📅 {new Date(booking.bookingDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
              )}
            </div>
          </div>
          <div className="pcp-price-breakdown">
            <div className="pcp-price-row">
              <span>Service Charge</span>
              <span>₹{Number(amount).toLocaleString('en-IN')}</span>
            </div>
            <div className="pcp-price-row">
              <span>Platform Fee</span>
              <span className="pcp-free">FREE</span>
            </div>
            <div className="pcp-price-row pcp-price-row--total">
              <span>Total Amount</span>
              <span>₹{Number(amount).toLocaleString('en-IN')}</span>
            </div>
          </div>
          <div className="pcp-escrow-info">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 16, height: 16, flexShrink: 0, color: '#1b6b3a' }}>
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span>Payment held in escrow until job completion is verified by both parties</span>
          </div>
        </div>

        {/* Payment Method Selector */}
        <div className="pcp-methods-card">
          <div className="pcp-methods-header">Select Payment Method</div>
          <div className="pcp-methods-list">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m.id}
                className={`pcp-method-btn ${selectedMethod === m.id ? 'pcp-method-btn--active' : ''}`}
                onClick={() => setSelectedMethod(m.id)}
              >
                <span className="pcp-method-icon">{m.icon}</span>
                <span className="pcp-method-label">{m.label}</span>
                {selectedMethod === m.id && (
                  <span className="pcp-method-check">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ width: 16, height: 16 }}>
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* UPI */}
          {selectedMethod === 'upi' && (
            <div className="pcp-method-form">
              <p className="pcp-form-label">Pay via UPI App</p>
              <div className="pcp-upi-apps">
                {UPI_APPS.map((app) => (
                  <button
                    key={app}
                    className={`pcp-upi-app ${selectedUpiApp === app ? 'pcp-upi-app--active' : ''}`}
                    onClick={() => setSelectedUpiApp(app)}
                  >
                    {app}
                  </button>
                ))}
                <button
                  className={`pcp-upi-app ${selectedUpiApp === 'enter-id' ? 'pcp-upi-app--active' : ''}`}
                  onClick={() => setSelectedUpiApp('enter-id')}
                >
                  Enter UPI ID
                </button>
              </div>
              {selectedUpiApp === 'enter-id' && (
                <input
                  type="text"
                  className="pcp-input"
                  placeholder="yourname@upi"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                />
              )}
              {selectedUpiApp !== 'enter-id' && (
                <p className="pcp-upi-redirect">You will be redirected to <strong>{selectedUpiApp}</strong> to complete the payment</p>
              )}
            </div>
          )}

          {/* Card */}
          {selectedMethod === 'card' && (
            <div className="pcp-method-form">
              <p className="pcp-form-label">Card Details</p>
              <div className="pcp-card-visual">
                <div className="pcp-card-chip" />
                <div className="pcp-card-number-display">
                  {cardNumber || '•••• •••• •••• ••••'}
                </div>
                <div className="pcp-card-bottom">
                  <div>
                    <div className="pcp-card-field-label">CARD HOLDER</div>
                    <div className="pcp-card-field-value">{cardName || 'YOUR NAME'}</div>
                  </div>
                  <div>
                    <div className="pcp-card-field-label">EXPIRY</div>
                    <div className="pcp-card-field-value">{cardExpiry || 'MM/YY'}</div>
                  </div>
                </div>
              </div>
              <div className="pcp-form-grid">
                <div className="pcp-form-group pcp-form-group--full">
                  <label className="pcp-label">Card Number</label>
                  <input
                    className="pcp-input"
                    placeholder="1234 5678 9012 3456"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    maxLength={19}
                  />
                </div>
                <div className="pcp-form-group pcp-form-group--full">
                  <label className="pcp-label">Cardholder Name</label>
                  <input
                    className="pcp-input"
                    placeholder="Name on card"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                  />
                </div>
                <div className="pcp-form-group">
                  <label className="pcp-label">Expiry Date</label>
                  <input
                    className="pcp-input"
                    placeholder="MM/YY"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                    maxLength={5}
                  />
                </div>
                <div className="pcp-form-group">
                  <label className="pcp-label">CVV</label>
                  <input
                    className="pcp-input"
                    type="password"
                    placeholder="•••"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    maxLength={4}
                  />
                </div>
              </div>
              <label className="pcp-checkbox-row">
                <input type="checkbox" checked={saveCard} onChange={(e) => setSaveCard(e.target.checked)} />
                <span>Save card for future payments</span>
              </label>
            </div>
          )}

          {/* Net Banking */}
          {selectedMethod === 'netbanking' && (
            <div className="pcp-method-form">
              <p className="pcp-form-label">Select Your Bank</p>
              <div className="pcp-bank-grid">
                {BANKS.map((bank) => (
                  <button
                    key={bank}
                    className={`pcp-bank-btn ${selectedBank === bank ? 'pcp-bank-btn--active' : ''}`}
                    onClick={() => setSelectedBank(bank)}
                  >
                    {bank}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Wallet */}
          {selectedMethod === 'wallet' && (
            <div className="pcp-method-form">
              <p className="pcp-form-label">Select Wallet</p>
              <div className="pcp-bank-grid">
                {WALLETS.map((w) => (
                  <button
                    key={w}
                    className={`pcp-bank-btn ${selectedWallet === w ? 'pcp-bank-btn--active' : ''}`}
                    onClick={() => setSelectedWallet(w)}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Error */}
        {errorMsg && step === 'method' && (
          <div className="pcp-error">{errorMsg}</div>
        )}

        {/* Pay Button */}
        <div className="pcp-pay-section">
          <div className="pcp-pay-guarantee">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 16, height: 16 }}>
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            100% Secure · Protected by Escrow · No hidden charges
          </div>
          <button className="pcp-pay-btn" onClick={handlePay}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: 20, height: 20 }}>
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
            Pay ₹{Number(amount).toLocaleString('en-IN')} Securely
          </button>
          <p className="pcp-pay-note">
            By paying, you agree to our escrow policy. Funds are released only after both you and the service provider confirm work completion.
          </p>
        </div>
      </div>
    </div>
  );
}
