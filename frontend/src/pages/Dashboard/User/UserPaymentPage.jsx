import { useState, useEffect, useRef } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import { userService } from '../../../services/userService';
import './UserDashboardHome.css';
import './UserPaymentPage.css';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning,';
  if (h < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const TABS = [
  { id: 'transactions', label: 'Transaction History' },
  { id: 'invoices',     label: 'Invoices' },
  { id: 'methods',      label: 'Payment Methods' },
  { id: 'refunds',      label: 'Refunds' },
];

const TX_FILTER_TYPES = ['All Transactions', 'Bookings', 'Refunds', 'Wallet Top-ups'];
const TX_FILTER_DATES = ['Last 3 Months', 'Last 6 Months', 'Last 1 Year', 'All Time'];

export default function UserPaymentPage() {
  const { user } = useDashboard();
  const [city, setCity] = useState('Chandigarh');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('transactions');
  const [txType, setTxType] = useState('All Transactions');
  const [txDate, setTxDate] = useState('Last 3 Months');
  const [isTypeOpen, setIsTypeOpen] = useState(false);
  const [isDateOpen, setIsDateOpen] = useState(false);
  const dropdownRef = useRef(null);

  const [transactionsData, setTransactionsData] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleViewInvoice = (tx) => {
    setSelectedInvoice(tx);
    setIsInvoiceModalOpen(true);
    setActiveMenuId(null);
  };

  const handleDownloadInvoice = (tx) => {
    setSelectedInvoice(tx);
    setIsInvoiceModalOpen(true);
    setActiveMenuId(null);
    showToast(`Preparing print receipt for ${tx.bookingId || 'invoice'}...`);
    setTimeout(() => {
      window.print();
    }, 450);
  };

  useEffect(() => {
    async function fetchPayments() {
      try {
        const data = await userService.getPayments();
        if (data && Array.isArray(data) && data.length > 0) {
          // Deduplicate payments by ID/bookingId to ensure strictly one entry per payment
          const seen = new Set();
          const uniqueList = data.filter(t => {
            const key = t.id || t.bookingId;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });

          setTransactionsData(uniqueList.map(t => {
            const isEscrowHeld = t.escrowStatus === 'held' || t.status === 'escrow_held';
            const isRefunded = t.status === 'refunded' || t.bookingStatus === 'cancelled';
            const isReleased = t.status === 'released' || t.escrowStatus === 'released' || t.status === 'completed' || t.bookingStatus === 'completed';

            const finalStatus = isEscrowHeld ? 'escrow_held' : isRefunded ? 'refunded' : isReleased ? 'paid' : 'paid';

            return {
              id: t.id,
              bookingId: t.requestNumber || t.bookingId || `BK-${t.id.slice(0, 8)}`,
              service: t.serviceTitle || 'Home Service',
              worker: t.assignedName || (t.companyName ? t.companyName : (t.workerId ? `Worker ID: ${t.workerId.slice(0, 8)}` : 'Verified Karmika Specialist')),
              workerRole: t.companyName || 'Verified Cooperative Partner',
              date: new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
              time: new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              bookingDate: t.bookingDate || new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
              timeSlot: t.timeSlot || '10:00 AM - 12:00 PM',
              amount: t.amount || t.totalAmount || 0,
              status: finalStatus,
              escrowStatus: t.escrowStatus || (isEscrowHeld ? 'held' : 'released'),
              workerCompleted: t.workerCompleted,
              userCompleted: t.userCompleted,
              paymentMethod: t.paymentMethod ? (t.paymentMethod.length <= 4 ? t.paymentMethod.toUpperCase() : t.paymentMethod.charAt(0).toUpperCase() + t.paymentMethod.slice(1)) : 'UPI (Escrow Protected)',
              transactionId: t.transactionId || `TXN_${t.id.slice(0, 10).toUpperCase()}`,
              addressLabel: t.addressLabel || (t.address ? `${t.address.city || ''}, ${t.address.state || ''}` : 'Customer Address'),
              thumbBg: isEscrowHeld ? '#0284c7' : '#1e88e5',
              icon: <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:24,height:24}}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
            };
          }));
        } else {
          setTransactionsData([]);
        }
      } catch (err) {
        console.warn('Payments load note:', err.message);
        setTransactionsData([]);
      }
    }
    fetchPayments();
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsTypeOpen(false);
        setIsDateOpen(false);
      }
      if (!e.target.closest('.upp-dots-menu-wrap')) {
        setActiveMenuId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  const filteredTx = transactionsData.filter(t => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchService = t.service?.toLowerCase().includes(q);
      const matchWorker = t.worker?.toLowerCase().includes(q);
      const matchBooking = t.bookingId?.toLowerCase().includes(q);
      if (!matchService && !matchWorker && !matchBooking) return false;
    }
    if (txType === 'Refunds') return t.status === 'refunded';
    if (txType === 'Bookings') return t.status === 'paid';
    return true;
  });

  return (
    <div className="udh-root upp-root">

      {/* Toast Notification */}
      {toastMessage && (
        <div className="upp-toast-banner">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ═══ HERO ═══ */}
      <section className="udh-hero" style={{ backgroundImage: `url(${heroBg})` }}>
        <div className="udh-hero-overlay" />

        <div className="udh-topbar-right">
          <NotificationBell id="upp-notif-btn" />
          <UserProfileChip id="upp-profile-chip" />
        </div>

        <div className="udh-hero-content">
          <div className="udh-hero-left">
            <p className="udh-greeting-label">{getGreeting()}</p>
            <h1 className="udh-greeting-name">{firstName} <span className="udh-wave">👋</span></h1>
            <p className="udh-greeting-sub">View your payments, invoices, and manage your wallet.</p>
          </div>
          <div className="udh-hero-slogan" aria-hidden="true">
            <span>Happier</span>
            <span>Homes</span>
            <span>Stronger</span>
            <span>Communities</span>
          </div>
        </div>

        <div className="udh-search-bar-wrap">
          <div className="udh-search-bar" role="search">
            <div className="udh-search-left">
              <svg className="udh-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="upp-search-input"
                type="text"
                className="udh-search-input"
                placeholder="Search transactions or booking ID..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                aria-label="Search transactions"
              />
            </div>
            <div className="udh-search-divider" />
            <div className="udh-city-select-wrap">
              <svg className="udh-pin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <select id="upp-city-select" className="udh-city-select" value={city} onChange={e => setCity(e.target.value)}>
                {['Chandigarh','Delhi','Mumbai','Bangalore','Hyderabad','Chennai','Kolkata','Pune','Ahmedabad','Jaipur'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <svg className="udh-select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
            <button id="upp-search-btn" className="udh-search-btn">Search</button>
          </div>
        </div>
      </section>

      {/* ═══ BELOW HERO ═══ */}
      <div className="udh-below-hero upp-below-hero">

        {/* ── LEFT: Tabs + Content ── */}
        <div className="udh-main-col">

          {/* Tab bar */}
          <div className="upp-tab-bar">
            {TABS.map(tab => (
              <button
                key={tab.id}
                id={`upp-tab-${tab.id}`}
                className={`upp-tab-btn ${activeTab === tab.id ? 'upp-tab-btn--active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── Transaction History Tab ── */}
          {activeTab === 'transactions' && (
            <div className="upp-tx-section">
              {/* Section header + filters */}
              <div className="upp-tx-header">
                <div>
                  <h2 className="upp-tx-title">Transaction History</h2>
                  <p className="upp-tx-sub">View all your payments, bookings and refunds.</p>
                </div>
                <div className="upp-tx-filters" ref={dropdownRef}>
                  {/* Custom Filter: Type */}
                  <div className="upp-custom-dropdown-wrap">
                    <button
                      type="button"
                      id="upp-filter-type"
                      className={`upp-dropdown-trigger ${isTypeOpen ? 'is-open' : ''}`}
                      onClick={() => { setIsTypeOpen(prev => !prev); setIsDateOpen(false); }}
                    >
                      <span>{txType}</span>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={`upp-dropdown-chevron ${isTypeOpen ? 'rotate' : ''}`}>
                        <polyline points="6 9 12 15 18 9"/>
                      </svg>
                    </button>
                    {isTypeOpen && (
                      <div className="upp-dropdown-menu">
                        {TX_FILTER_TYPES.map(f => (
                          <div
                            key={f}
                            className={`upp-dropdown-option ${txType === f ? 'is-selected' : ''}`}
                            onClick={() => { setTxType(f); setIsTypeOpen(false); }}
                          >
                            <span>{f}</span>
                            {txType === f && <span className="upp-check">✓</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Custom Filter: Date */}
                  <div className="upp-custom-dropdown-wrap">
                    <button
                      type="button"
                      id="upp-filter-date"
                      className={`upp-dropdown-trigger ${isDateOpen ? 'is-open' : ''}`}
                      onClick={() => { setIsDateOpen(prev => !prev); setIsTypeOpen(false); }}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14,flexShrink:0,marginRight:2}}>
                        <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                      </svg>
                      <span>{txDate}</span>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={`upp-dropdown-chevron ${isDateOpen ? 'rotate' : ''}`}>
                        <polyline points="6 9 12 15 18 9"/>
                      </svg>
                    </button>
                    {isDateOpen && (
                      <div className="upp-dropdown-menu">
                        {TX_FILTER_DATES.map(f => (
                          <div
                            key={f}
                            className={`upp-dropdown-option ${txDate === f ? 'is-selected' : ''}`}
                            onClick={() => { setTxDate(f); setIsDateOpen(false); }}
                          >
                            <span>{f}</span>
                            {txDate === f && <span className="upp-check">✓</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Transaction rows */}
              <div className="upp-tx-list">
                {filteredTx.length === 0 ? (
                  <div className="upp-empty-tx-box">
                    <p className="upp-empty-tx-title">No transactions found</p>
                    <p className="upp-empty-tx-sub">Try changing your filters or booking a new service.</p>
                  </div>
                ) : (
                  filteredTx.map(tx => (
                    <div key={tx.id} className="upp-tx-row" id={`upp-tx-${tx.id}`}>

                      {/* Thumbnail */}
                      <div className="upp-tx-thumb" style={{ background: tx.thumbBg }}>
                        <div className="upp-tx-thumb-overlay" />
                        <div className="upp-tx-thumb-icon">{tx.icon}</div>
                      </div>

                      {/* Middle info */}
                      <div className="upp-tx-info">
                        <h3 className="upp-tx-service">{tx.service}</h3>
                        <p className="upp-tx-worker">{tx.worker}</p>
                        <p className="upp-tx-booking-id">Booking ID: {tx.bookingId}</p>
                      </div>

                      {/* Date + Time */}
                      <div className="upp-tx-datetime">
                        <div className="upp-tx-datetime-row">
                          <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:13,height:13}}>
                            <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                          </svg>
                          <span>{tx.date}</span>
                        </div>
                        <div className="upp-tx-datetime-row">
                          <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{width:13,height:13}}>
                            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                          </svg>
                          <span>{tx.time}</span>
                        </div>
                      </div>

                      {/* Amount */}
                      <div className="upp-tx-amount">₹{tx.amount}</div>

                      {/* Status badge */}
                      {tx.status === 'paid' ? (
                        <div className="upp-status-badge upp-status-paid">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:11,height:11}}>
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                          Paid
                        </div>
                      ) : tx.status === 'refunded' ? (
                        <div className="upp-status-badge upp-status-refunded">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:11,height:11}}>
                            <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.1"/>
                          </svg>
                          Refunded
                        </div>
                      ) : (
                        <div className="upp-status-badge upp-status-pending">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:11,height:11}}>
                            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                          </svg>
                          Processing
                        </div>
                      )}

                      {/* View Invoice button */}
                      <button 
                        type="button"
                        className="upp-invoice-btn" 
                        id={`upp-invoice-${tx.id}`}
                        onClick={() => handleViewInvoice(tx)}
                        title="View Official Tax Invoice"
                      >
                        View Invoice
                      </button>

                      {/* Dots menu */}
                      <div className="upp-dots-menu-wrap">
                        <button 
                          type="button"
                          className="upp-dots-btn" 
                          title="Options"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuId(prev => prev === tx.id ? null : tx.id);
                          }}
                        >
                          ⋮
                        </button>
                        {activeMenuId === tx.id && (
                          <div className="upp-dots-dropdown" onClick={e => e.stopPropagation()}>
                            <button 
                              type="button" 
                              className="upp-dots-opt"
                              onClick={() => handleViewInvoice(tx)}
                            >
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}>
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
                              </svg>
                              View Tax Invoice
                            </button>
                            <button 
                              type="button" 
                              className="upp-dots-opt"
                              onClick={() => handleDownloadInvoice(tx)}
                            >
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}>
                                <polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>
                              </svg>
                              Print / Save PDF
                            </button>
                            <button 
                              type="button" 
                              className="upp-dots-opt"
                              onClick={() => {
                                setActiveMenuId(null);
                                showToast("Connecting with billing support...");
                              }}
                            >
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}>
                                <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                              </svg>
                              Payment Support
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ── Invoices Tab ── */}
          {activeTab === 'invoices' && (
            <div className="upp-invoices-section">
              <div className="upp-invoices-header">
                <div>
                  <h2 className="upp-tx-title">Tax Invoices & Receipts</h2>
                  <p className="upp-tx-sub">Official GST-compliant receipts and service invoices for your booked services.</p>
                </div>
                <button 
                  type="button" 
                  className="upp-download-all-btn"
                  onClick={() => showToast("Exporting all fiscal year invoices as ZIP...")}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}>
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                  </svg>
                  Export All (ZIP)
                </button>
              </div>

              <div className="upp-invoices-list">
                {filteredTx.filter(t => t.status === 'paid').length === 0 ? (
                  <div className="upp-placeholder">
                    <div className="upp-placeholder-icon">🧾</div>
                    <h3 className="upp-placeholder-title">No Invoices Available</h3>
                    <p className="upp-placeholder-sub">Once you complete paid bookings, your official invoices will appear here for instant download.</p>
                  </div>
                ) : (
                  filteredTx.filter(t => t.status === 'paid').map(tx => (
                    <div key={tx.id} className="upp-invoice-card" id={`upp-inv-card-${tx.id}`}>
                      <div className="upp-inv-card-left">
                        <div className="upp-inv-icon-badge">
                          <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2" style={{width:22,height:22}}>
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                            <polyline points="14 2 14 8 20 8"/>
                            <line x1="16" y1="13" x2="8" y2="13"/>
                            <line x1="16" y1="17" x2="8" y2="17"/>
                            <polyline points="10 9 9 9 8 9"/>
                          </svg>
                        </div>
                        <div className="upp-inv-card-info">
                          <div className="upp-inv-num-row">
                            <span className="upp-inv-number">INV-{tx.bookingId}</span>
                            <span className="upp-inv-gst-tag">GST Tax Invoice</span>
                          </div>
                          <h3 className="upp-inv-service-title">{tx.service}</h3>
                          <div className="upp-inv-meta-row">
                            <span>By {tx.worker}</span>
                            <span>•</span>
                            <span>{tx.date}</span>
                            <span>•</span>
                            <span className="upp-inv-paymethod">{tx.paymentMethod || 'UPI (Escrow)'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="upp-inv-card-right">
                        <div className="upp-inv-amount-col">
                          <span className="upp-inv-amount-label">Total Paid</span>
                          <span className="upp-inv-amount-val">₹{tx.amount}</span>
                        </div>
                        <div className="upp-inv-actions-row">
                          <button 
                            type="button"
                            className="upp-inv-view-btn" 
                            id={`upp-invoices-tab-view-${tx.id}`}
                            onClick={() => handleViewInvoice(tx)}
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}>
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                            </svg>
                            View Invoice
                          </button>
                          <button 
                            type="button"
                            className="upp-inv-print-btn" 
                            id={`upp-invoices-tab-print-${tx.id}`}
                            onClick={() => handleDownloadInvoice(tx)}
                            title="Print / Save PDF"
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}>
                              <polyline points="6 9 6 2 18 2 18 9"/>
                              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
                              <rect x="6" y="14" width="12" height="8"/>
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ── Payment Methods Tab ── */}
          {activeTab === 'methods' && (
            <div className="upp-placeholder">
              <div className="upp-placeholder-icon">💳</div>
              <h3 className="upp-placeholder-title">Payment Methods</h3>
              <p className="upp-placeholder-sub">Manage your saved cards, UPI and wallets here.</p>
            </div>
          )}

          {/* ── Refunds Tab ── */}
          {activeTab === 'refunds' && (
            <div className="upp-placeholder">
              <div className="upp-placeholder-icon">🔄</div>
              <h3 className="upp-placeholder-title">Refunds</h3>
              <p className="upp-placeholder-sub">All refunded transactions will appear here.</p>
            </div>
          )}

        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="upp-right-col">

          {/* 1. Your Wallet */}
          <div className="upp-wallet-card" id="upp-wallet-card">
            <div className="upp-wallet-header">
              <div className="upp-wallet-header-left">
                <div className="upp-wallet-icon-wrap">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                    <path d="M16 3H8a2 2 0 0 0-2 2v2h12V5a2 2 0 0 0-2-2z"/>
                    <line x1="16" y1="14" x2="16" y2="14" strokeWidth="3" strokeLinecap="round"/>
                  </svg>
                </div>
                <span className="upp-wallet-label">Your Wallet</span>
              </div>
              {/* Rupee coin */}
              <div className="upp-wallet-coin">
                <svg viewBox="0 0 40 40" style={{width:36,height:36}}>
                  <circle cx="20" cy="20" r="20" fill="#f59e0b"/>
                  <circle cx="20" cy="20" r="17" fill="#fbbf24"/>
                  <text x="50%" y="55%" textAnchor="middle" dominantBaseline="middle" fontSize="18" fontWeight="900" fill="#7c3a00" fontFamily="serif">₹</text>
                </svg>
              </div>
            </div>
            <p className="upp-wallet-balance-label">Available Balance</p>
            <div className="upp-wallet-balance">₹0.00</div>
            <button className="upp-add-money-btn" id="upp-add-money-btn">Add Money</button>
          </div>

          {/* 2. Payment Methods */}
          <div className="upp-methods-card" id="upp-methods-card">
            <div className="upp-methods-header">
              <h3 className="upp-methods-title">Payment Methods</h3>
              <button id="upp-manage-methods-btn" className="upp-manage-link">Manage</button>
            </div>

            <div className="upp-methods-list">

              {/* UPI */}
              <div className="upp-method-row">
                <div className="upp-method-icon upp-method-icon--upi">
                  <svg viewBox="0 0 40 40" style={{width:26,height:26}}>
                    <rect width="40" height="40" rx="8" fill="#6366f1"/>
                    <text x="50%" y="55%" textAnchor="middle" dominantBaseline="middle" fontSize="10" fontWeight="900" fill="white" fontFamily="sans-serif">UPI</text>
                  </svg>
                </div>
                <div className="upp-method-info">
                  <span className="upp-method-name">UPI</span>
                  <span className="upp-method-detail">pranay@okaxis</span>
                </div>
                <button className="upp-method-dots" title="Options">⋮</button>
              </div>

              {/* VISA */}
              <div className="upp-method-row">
                <div className="upp-method-icon">
                  <svg viewBox="0 0 40 26" style={{width:36,height:24}}>
                    <rect width="40" height="26" rx="4" fill="#1a1f71"/>
                    <text x="50%" y="60%" textAnchor="middle" dominantBaseline="middle" fontSize="11" fontWeight="900" fill="white" fontFamily="serif" letterSpacing="1">VISA</text>
                  </svg>
                </div>
                <div className="upp-method-info">
                  <span className="upp-method-name">VISA **** 4582</span>
                  <span className="upp-method-detail">Expires 11/27</span>
                </div>
                <button className="upp-method-dots" title="Options">⋮</button>
              </div>

              {/* Mastercard */}
              <div className="upp-method-row">
                <div className="upp-method-icon">
                  <div className="upp-mastercard-icon">
                    <div className="upp-mc-left" />
                    <div className="upp-mc-right" />
                  </div>
                </div>
                <div className="upp-method-info">
                  <span className="upp-method-name">Mastercard **** 1123</span>
                  <span className="upp-method-detail">Expires 08/26</span>
                </div>
                <button className="upp-method-dots" title="Options">⋮</button>
              </div>

              {/* Add Payment Method */}
              <button className="upp-add-method-btn" id="upp-add-method-btn">
                <div className="upp-add-method-circle">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.5" strokeLinecap="round" style={{width:14,height:14}}>
                    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                </div>
                <span>Add Payment Method</span>
              </button>

            </div>
          </div>

          {/* 3. Need Help? */}
          <div className="upp-help-card" id="upp-help-card">
            <div className="upp-help-content">
              <div className="upp-help-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:32,height:32}}>
                  <path d="M3 14h3a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H3v7z"/>
                  <path d="M18 14h3a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3v7z"/>
                  <path d="M3 14v1a5 5 0 0 0 5 5h1"/>
                  <path d="M18 14v1a5 5 0 0 1-5 5"/>
                  <path d="M12 2a9 9 0 0 0-9 9v3"/>
                  <path d="M21 11a9 9 0 0 0-9-9"/>
                </svg>
              </div>
              <div>
                <h3 className="upp-help-title">Need Help?</h3>
                <p className="upp-help-sub">Have questions about a payment or refund? We're here to help.</p>
              </div>
            </div>
            <button className="upp-contact-btn" id="upp-contact-support-btn">
              Contact Support →
            </button>
          </div>
        </div>
      </div>

      {/* ═══ INVOICE MODAL ═══ */}
      {isInvoiceModalOpen && selectedInvoice && (
        <div className="upp-invoice-modal-overlay" onClick={() => setIsInvoiceModalOpen(false)}>
          <div className="upp-invoice-modal-dialog" onClick={e => e.stopPropagation()} id="upp-printable-invoice">
            {/* Modal Top Actions (Hidden on Print) */}
            <div className="upp-inv-modal-top-actions no-print">
              <div className="upp-inv-badge-live">
                <span className="upp-inv-live-dot" />
                <span>GST Compliant Digital Tax Invoice</span>
              </div>
              <div className="upp-inv-btn-cluster">
                <button 
                  type="button" 
                  className="upp-inv-print-action-btn"
                  onClick={() => window.print()}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:15,height:15}}>
                    <polyline points="6 9 6 2 18 2 18 9"/>
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
                    <rect x="6" y="14" width="12" height="8"/>
                  </svg>
                  Print / Save PDF
                </button>
                <button 
                  type="button" 
                  className="upp-inv-close-btn"
                  onClick={() => setIsInvoiceModalOpen(false)}
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Printable Invoice Document */}
            <div className="upp-invoice-sheet">
              {/* Brand & Invoice Header */}
              <div className="upp-sheet-header">
                <div className="upp-sheet-brand">
                  <div className="upp-sheet-logo-badge">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.4" style={{width:22,height:22}}>
                      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                    </svg>
                  </div>
                  <div>
                    <h2 className="upp-sheet-brand-name">KARMIKA</h2>
                    <p className="upp-sheet-brand-tagline">Verified Urban Service Cooperative Network</p>
                  </div>
                </div>
                <div className="upp-sheet-title-col">
                  <h1 className="upp-sheet-invoice-title">TAX INVOICE</h1>
                  <p className="upp-sheet-invoice-num">#INV-{selectedInvoice.bookingId}</p>
                  <span className={`upp-sheet-status-pill upp-sheet-status-${selectedInvoice.status}`}>
                    {selectedInvoice.status === 'paid' ? '● PAID & SETTLED' : selectedInvoice.status === 'refunded' ? '● REFUND PROCESSED' : '● PAYMENT PENDING'}
                  </span>
                </div>
              </div>

              <div className="upp-sheet-divider" />

              {/* Meta Bar */}
              <div className="upp-sheet-meta-grid">
                <div className="upp-meta-block">
                  <span className="upp-meta-k">Invoice Date</span>
                  <span className="upp-meta-v">{selectedInvoice.date}</span>
                </div>
                <div className="upp-meta-block">
                  <span className="upp-meta-k">Booking Reference</span>
                  <span className="upp-meta-v">{selectedInvoice.bookingId}</span>
                </div>
                <div className="upp-meta-block">
                  <span className="upp-meta-k">Transaction ID</span>
                  <span className="upp-meta-v">{selectedInvoice.transactionId || 'TXN-984210398'}</span>
                </div>
                <div className="upp-meta-block">
                  <span className="upp-meta-k">Payment Mode</span>
                  <span className="upp-meta-v">{selectedInvoice.paymentMethod || 'UPI (Escrow)'}</span>
                </div>
              </div>

              {/* Addresses 2-Col */}
              <div className="upp-sheet-parties-grid">
                {/* Billed To */}
                <div className="upp-party-card">
                  <div className="upp-party-header">
                    <span className="upp-party-type">BILLED TO (CUSTOMER)</span>
                  </div>
                  <h4 className="upp-party-name">{user?.name || 'Customer'}</h4>
                  <p className="upp-party-line">{user?.email || 'customer@karmika.in'}</p>
                  <p className="upp-party-line">{user?.phoneNumber || '+91 98765 43210'}</p>
                  <p className="upp-party-addr">
                    <strong>Service Location:</strong> {selectedInvoice.addressLabel || 'Sector 22, Chandigarh, 160022'}
                  </p>
                </div>

                {/* Service Provider */}
                <div className="upp-party-card">
                  <div className="upp-party-header">
                    <span className="upp-party-type">SERVICE PROVIDER</span>
                    <span className="upp-verified-tag">✓ Cooperative Verified</span>
                  </div>
                  <h4 className="upp-party-name">{selectedInvoice.worker || 'Certified Specialist'}</h4>
                  <p className="upp-party-line">{selectedInvoice.workerRole || 'Licensed Service Technician'}</p>
                  <p className="upp-party-line">Karmika Urban Cooperative Platform Ltd.</p>
                  <p className="upp-party-addr">
                    <strong>GSTIN:</strong> 04AAECK9123F1Z8 • SAC: 9987
                  </p>
                </div>
              </div>

              {/* Services Table */}
              <div className="upp-sheet-table-wrap">
                <table className="upp-sheet-table">
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', width: '45%' }}>Service Description</th>
                      <th style={{ textAlign: 'left' }}>Scheduled Slot</th>
                      <th style={{ textAlign: 'right' }}>Base Fare</th>
                      <th style={{ textAlign: 'right' }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <div className="upp-table-item-title">{selectedInvoice.service}</div>
                        <div className="upp-table-item-sub">Includes professional inspection, certified tools & guaranteed workmanship</div>
                      </td>
                      <td className="upp-table-slot-col">
                        <div>{selectedInvoice.bookingDate || selectedInvoice.date}</div>
                        <small style={{ color: '#64748b' }}>{selectedInvoice.timeSlot || selectedInvoice.time}</small>
                      </td>
                      <td style={{ textAlign: 'right' }}>₹{Math.max(0, (selectedInvoice.amount || 350) - 50)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>₹{Math.max(0, (selectedInvoice.amount || 350) - 50)}</td>
                    </tr>
                    <tr>
                      <td>
                        <div className="upp-table-item-title">Karmika Safety & Escrow Protection</div>
                        <div className="upp-table-item-sub">100% money-back guarantee, worker insurance & safety compliance</div>
                      </td>
                      <td className="upp-table-slot-col">Standard</td>
                      <td style={{ textAlign: 'right' }}>₹50</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>₹50</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Calculation Summary */}
              <div className="upp-sheet-calc-wrapper">
                <div className="upp-sheet-escrow-badge">
                  <div className="upp-escrow-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2.2" style={{width:24,height:24}}>
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                      <polyline points="9 12 11 14 15 10"/>
                    </svg>
                  </div>
                  <div>
                    <h5 className="upp-escrow-title">Escrow Protected Payment</h5>
                    <p className="upp-escrow-text">Funds are held securely and only settled upon verified completion of services.</p>
                  </div>
                </div>

                <div className="upp-sheet-summary-box">
                  <div className="upp-calc-row">
                    <span>Subtotal:</span>
                    <span>₹{selectedInvoice.amount || 350}</span>
                  </div>
                  <div className="upp-calc-row">
                    <span>Applicable Taxes (18% GST incl.):</span>
                    <span>₹{Math.round(((selectedInvoice.amount || 350) * 18) / 118)}</span>
                  </div>
                  <div className="upp-calc-row upp-calc-total">
                    <span>Total Amount Paid:</span>
                    <span className="upp-total-sum">₹{selectedInvoice.amount || 350}</span>
                  </div>
                </div>
              </div>

              {/* Footer Note */}
              <div className="upp-sheet-footer">
                <p>This is a computer-generated tax invoice issued by Karmika Services under cooperative platform rules. No physical signature is required.</p>
                <p>Questions? Contact 24/7 billing support at support@karmika.in or call 1800-KARMIKA.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
