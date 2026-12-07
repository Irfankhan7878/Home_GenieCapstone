import { useState, useEffect } from 'react';
import { workerService } from '../../services/workerService';
import './WorkerHelpSupport.css';

const STORAGE_KEY_TICKETS = 'karmika_worker_tickets_v2';

const INITIAL_FAQS = [
  {
    id: 'faq_1',
    category: 'payments',
    question: 'How do daily payouts and UPI bank settlements work?',
    answer: 'Once a customer marks a job complete and completes payment, your earnings immediately reflect in your Available Balance. If Daily Auto-Settlement is turned on in Settings, funds are transferred directly to your linked UPI ID or bank account every night at 11:30 PM. You can also request instant manual withdrawals anytime from the Earnings tab.'
  },
  {
    id: 'faq_2',
    category: 'verification',
    question: 'How long does Police & Aadhaar verification clearance take?',
    answer: 'Aadhaar and PAN verification typically completes within 2 to 4 hours. Police Verification Certificate (PVC) clearance from your local jurisdictional police station usually takes 24 to 48 hours. Once verified, the Green Pro Shield and Gold PVC badge appear on your profile, unlocking priority dispatch.'
  },
  {
    id: 'faq_3',
    category: 'jobs',
    question: 'What should I do if a customer cancels or is unresponsive upon arrival?',
    answer: 'If a customer cancels after you have already traveled or does not open the door within 15 minutes of your arrival, click "Report Issue" on the job card in My Jobs. Karmika will verify GPS proximity and automatically credit a ₹150 Convenience & Travel compensation fee to your wallet.'
  },
  {
    id: 'faq_4',
    category: 'safety',
    question: 'What is covered under the Karmika ₹5,00,000 On-Job Insurance?',
    answer: 'Every active, verified Karmika professional is automatically insured while traveling to and executing confirmed jobs. The policy covers accidental medical expenses up to ₹1,00,000 and total disability / accidental death coverage up to ₹5,00,000 with cashless emergency hospital admission.'
  },
  {
    id: 'faq_5',
    category: 'technical',
    question: 'Why am I not receiving new nearby job broadcast alerts?',
    answer: 'Ensure that: 1) Your availability toggle is switched ON in the top header, 2) Your location operational radius is set to at least 15km, 3) GPS location permissions are enabled in your browser, and 4) You do not have overdue pending jobs.'
  }
];

const INITIAL_TICKETS = [
  {
    id: 'TK-2024-8901',
    subject: 'UPI Settlement inquiry for Job #JOB-8821',
    category: 'payments',
    priority: 'high',
    status: 'resolved',
    description: 'Job completed on 12 Sep, earnings settled via UPI reference UPI/4910284729.',
    adminReply: 'Verified by Karmika Accounts: Payment of ₹1,400 successfully credited to ramesh.kumar@okhdfcbank on 12 Sep at 11:32 PM.',
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    id: 'TK-2024-9142',
    subject: 'Police Clearance Certificate Re-upload Inspection',
    category: 'verification',
    priority: 'normal',
    status: 'in_progress',
    description: 'Uploaded latest PVC certificate issued by Mohali Phase 8 Police Station.',
    adminReply: 'Beat Verification Officer inquiry initiated with Mohali jurisdictional station. Clearance expected within 24 hours.',
    createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
  }
];

export default function WorkerHelpSupport({ currentUser, onNavigate }) {
  const [faqs, setFaqs] = useState(INITIAL_FAQS);
  const [tickets, setTickets] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_TICKETS);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn('Could not parse stored tickets:', e);
    }
    return INITIAL_TICKETS;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFaqCategory, setActiveFaqCategory] = useState('all');
  const [expandedFaqId, setExpandedFaqId] = useState('faq_1');
  const [toast, setToast] = useState(null);

  // New Ticket Modal State
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('payments');
  const [ticketPriority, setTicketPriority] = useState('normal');
  const [ticketDesc, setTicketDesc] = useState('');
  const [jobId, setJobId] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Sync tickets with backend
  useEffect(() => {
    let isMounted = true;
    const fetchSupportData = async () => {
      const token = workerService.getToken();
      if (!token) return;

      try {
        const remoteTickets = await workerService.getTickets();
        if (Array.isArray(remoteTickets) && remoteTickets.length > 0 && isMounted) {
          setTickets(remoteTickets);
          localStorage.setItem(STORAGE_KEY_TICKETS, JSON.stringify(remoteTickets));
        }
      } catch (err) {
        console.warn('Help & support sync note (using local store):', err.message);
      }
    };

    fetchSupportData();
    return () => { isMounted = false; };
  }, [currentUser]);

  const handleCreateTicketSubmit = async (e) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketDesc.trim()) {
      showToast('Please fill out the ticket subject and description', 'error');
      return;
    }

    try {
      setSubmittingTicket(true);
      const newTicketPayload = {
        subject: ticketSubject.trim(),
        category: ticketCategory,
        priority: ticketPriority,
        description: ticketDesc.trim() + (jobId ? ` (Related Job ID: ${jobId.trim()})` : ''),
      };

      let remoteTicket = null;
      if (workerService.getToken()) {
        try {
          remoteTicket = await workerService.createTicket(newTicketPayload);
        } catch (apiErr) {
          console.warn('API createTicket note (saved to local store):', apiErr.message);
        }
      }

      const createdTicket = remoteTicket || {
        id: `TK-2024-${Math.floor(1000 + Math.random() * 9000)}`,
        subject: newTicketPayload.subject,
        category: newTicketPayload.category,
        priority: newTicketPayload.priority,
        status: 'open',
        description: newTicketPayload.description,
        adminReply: 'Your ticket has been received by Karmika Worker Helpdesk. An agent will respond shortly.',
        createdAt: new Date().toISOString(),
      };

      const updatedTickets = [createdTicket, ...tickets];
      setTickets(updatedTickets);
      localStorage.setItem(STORAGE_KEY_TICKETS, JSON.stringify(updatedTickets));

      showToast(`Support Ticket #${createdTicket.id} created successfully!`);
      setTicketModalOpen(false);
      setTicketSubject('');
      setTicketDesc('');
      setJobId('');
    } catch (err) {
      showToast(err.message || 'Failed to submit support ticket', 'error');
    } finally {
      setSubmittingTicket(false);
    }
  };

  const filteredFaqs = faqs.filter((faq) => {
    const matchesCat = activeFaqCategory === 'all' || faq.category === activeFaqCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      faq.question.toLowerCase().includes(q) ||
      faq.answer.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="worker-help-container">
      {/* Toast Notification */}
      {toast && (
        <div className={`help-toast-banner ${toast.type === 'error' ? 'toast-err' : 'toast-ok'}`}>
          <span>{toast.message}</span>
          <button className="toast-dismiss" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      {/* Top Header */}
      <div className="help-top-header">
        <div className="help-header-text">
          <div className="help-badge-row">
            <span className="help-tag-pill">Worker Support Hub</span>
            <span className="help-status-pill">24/7 Priority Desk Active</span>
          </div>
          <h1 className="help-main-title">Help, Safety & Support Center</h1>
          <p className="help-subtitle">
            Get immediate assistance with payment inquiries, job disputes, police verification clearances, and 24/7 on-field emergency dispatch.
          </p>
        </div>

        <div className="help-header-actions">
          <button
            type="button"
            className="help-btn-ticket"
            onClick={() => setTicketModalOpen(true)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Raise Support Ticket
          </button>
        </div>
      </div>

      {/* Contact Channels Grid */}
      <div className="contact-channels-grid">
        {/* 1. Toll Free Helpline */}
        <div className="channel-card">
          <div className="channel-card-top">
            <span className="channel-icon">📞</span>
            <span className="channel-badge badge-247">Toll-Free 24/7</span>
          </div>
          <h3 className="channel-title">Worker Helpline</h3>
          <p className="channel-value">1800-527-6452</p>
          <p className="channel-desc">Toll-free phone support in Hindi, Punjabi, and English.</p>
          <a href="tel:18005276452" className="channel-action-btn">
            Call Helpline Now ↗
          </a>
        </div>

        {/* 2. WhatsApp Support */}
        <div className="channel-card">
          <div className="channel-card-top">
            <span className="channel-icon">💬</span>
            <span className="channel-badge badge-whatsapp">Instant Chat</span>
          </div>
          <h3 className="channel-title">WhatsApp Support</h3>
          <p className="channel-value">+91 98765-43210</p>
          <p className="channel-desc">Chat with Karmika automated assistant & live agents.</p>
          <a
            href="https://wa.me/919876543210?text=Hello%20Karmika%20Support%2C%20I%20need%20assistance%20with%20my%20worker%20account."
            target="_blank"
            rel="noopener noreferrer"
            className="channel-action-btn"
          >
            Chat on WhatsApp ↗
          </a>
        </div>

        {/* 3. Official Email Desk */}
        <div className="channel-card">
          <div className="channel-card-top">
            <span className="channel-icon">✉️</span>
            <span className="channel-badge badge-email">Official Desk</span>
          </div>
          <h3 className="channel-title">Email Grievance</h3>
          <p className="channel-value">support@karmika.gov.in</p>
          <p className="channel-desc">Written formal support for documentation & audit appeals.</p>
          <a href="mailto:support@karmika.gov.in" className="channel-action-btn">
            Send Official Email ↗
          </a>
        </div>

        {/* 4. Emergency Police SOS */}
        <div className="channel-card emergency">
          <div className="channel-card-top">
            <span className="channel-icon">🚨</span>
            <span className="channel-badge badge-sos">Emergency SOS</span>
          </div>
          <h3 className="channel-title">Police Emergency Desk</h3>
          <p className="channel-value">112 / SOS Dispatch</p>
          <p className="channel-desc">Immediate on-field safety or harassment incident hotline.</p>
          <a href="tel:112" className="channel-action-btn sos-btn">
            Emergency Call 112 ↗
          </a>
        </div>
      </div>

      {/* Safety & Insurance Banner */}
      <div className="safety-insurance-banner">
        <div className="safety-content">
          <h3>🛡️ Karmika Pro Protection Shield & ₹5,00,000 Insurance</h3>
          <p>
            You are protected on every active job with zero deductible emergency hospitalization, accident coverage, and dedicated legal representation against unfair customer disputes.
          </p>
          <div className="safety-badges-row">
            <span className="safety-pill-item">₹5 Lakh Accident Cover</span>
            <span className="safety-pill-item">₹1 Lakh Cashless Medical</span>
            <span className="safety-pill-item">24/7 Rapid Police Liaison</span>
          </div>
        </div>
      </div>

      {/* Main Two Column Grid: FAQ Knowledge Base + Active Support Tickets */}
      <div className="help-main-grid">
        {/* Left Column: Frequently Asked Questions */}
        <div className="help-card-panel">
          <div className="panel-header-row">
            <div className="panel-title-wrap">
              <h2>Frequently Asked Questions</h2>
              <p>Instant answers to common worker questions</p>
            </div>
          </div>

          {/* Search Box */}
          <div className="faq-search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" className="faq-search-icon">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="faq-search-input"
              placeholder="Search FAQs (e.g. payout, police, cancellation)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Category Pills */}
          <div className="faq-category-pills">
            <button
              type="button"
              className={`faq-pill ${activeFaqCategory === 'all' ? 'active' : ''}`}
              onClick={() => setActiveFaqCategory('all')}
            >
              All Topics
            </button>
            <button
              type="button"
              className={`faq-pill ${activeFaqCategory === 'payments' ? 'active' : ''}`}
              onClick={() => setActiveFaqCategory('payments')}
            >
              Payments & UPI
            </button>
            <button
              type="button"
              className={`faq-pill ${activeFaqCategory === 'verification' ? 'active' : ''}`}
              onClick={() => setActiveFaqCategory('verification')}
            >
              Verification & PVC
            </button>
            <button
              type="button"
              className={`faq-pill ${activeFaqCategory === 'jobs' ? 'active' : ''}`}
              onClick={() => setActiveFaqCategory('jobs')}
            >
              Job Rules
            </button>
            <button
              type="button"
              className={`faq-pill ${activeFaqCategory === 'safety' ? 'active' : ''}`}
              onClick={() => setActiveFaqCategory('safety')}
            >
              Safety
            </button>
          </div>

          {/* Accordion List */}
          <div className="faq-accordion-list">
            {filteredFaqs.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#64748b', fontSize: '13px', padding: '20px 0' }}>
                No FAQs match your search. Try raising a support ticket below.
              </p>
            ) : (
              filteredFaqs.map((faq) => {
                const isExpanded = expandedFaqId === faq.id;
                return (
                  <div key={faq.id} className={`faq-item ${isExpanded ? 'expanded' : ''}`}>
                    <button
                      type="button"
                      className="faq-question-btn"
                      onClick={() => setExpandedFaqId(isExpanded ? null : faq.id)}
                    >
                      <span>{faq.question}</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="faq-chevron">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>
                    {isExpanded && (
                      <div className="faq-answer">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Support Tickets Register */}
        <div className="help-card-panel">
          <div className="panel-header-row">
            <div className="panel-title-wrap">
              <h2>My Support Tickets ({tickets.length})</h2>
              <p>Track your submitted inquiries and officer resolutions</p>
            </div>
            <button
              type="button"
              style={{
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#00875a',
                fontSize: '12px',
                fontWeight: '700',
                padding: '6px 12px',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
              onClick={() => setTicketModalOpen(true)}
            >
              + New Ticket
            </button>
          </div>

          <div className="tickets-list">
            {tickets.map((t) => (
              <div key={t.id} className="ticket-item-card">
                <div className="ticket-card-top">
                  <span className="ticket-id-tag">{t.id}</span>
                  <span className={`ticket-status-pill status-${t.status}`}>
                    {t.status === 'resolved' ? 'Resolved ✓' : t.status === 'in_progress' ? 'In Progress 🔍' : 'Open Ticket ⏳'}
                  </span>
                </div>

                <h3 className="ticket-subject">{t.subject}</h3>
                <p className="ticket-desc">{t.description}</p>

                {t.adminReply && (
                  <div className="ticket-reply-box">
                    <div className="ticket-reply-header">
                      <span>🏛️ Karmika Helpdesk Response:</span>
                    </div>
                    <div>{t.adminReply}</div>
                  </div>
                )}

                <div className="ticket-meta-row">
                  <span>Category: <strong>{t.category?.toUpperCase() || 'GENERAL'}</strong></span>
                  <span>Created: {new Date(t.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* New Ticket Modal */}
      {ticketModalOpen && (
        <div className="modal-backdrop-help" onClick={() => setTicketModalOpen(false)}>
          <div className="modal-dialog-help" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-help">
              <div className="modal-title-wrap">
                <span style={{ fontSize: '24px' }}>🎫</span>
                <div>
                  <h3 className="modal-heading">Raise Support Inquiry Ticket</h3>
                  <p className="modal-subheading">Karmika officer will review and respond within 24 hours</p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setTicketModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateTicketSubmit} className="modal-form-help">
              <div className="form-group-help">
                <label className="input-label-help">Inquiry Subject *</label>
                <input
                  type="text"
                  className="input-help"
                  placeholder="e.g. Delay in UPI Daily Settlement for Job #4829"
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group-help">
                  <label className="input-label-help">Category</label>
                  <select
                    className="input-help"
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                  >
                    <option value="payments">Payments & Payouts</option>
                    <option value="verification">Verification & Documents</option>
                    <option value="disputes">Customer Dispute</option>
                    <option value="safety">Safety & Insurance</option>
                    <option value="technical">App Technical Issue</option>
                    <option value="other">Other Inquiry</option>
                  </select>
                </div>

                <div className="form-group-help">
                  <label className="input-label-help">Priority</label>
                  <select
                    className="input-help"
                    value={ticketPriority}
                    onChange={(e) => setTicketPriority(e.target.value)}
                  >
                    <option value="normal">Normal</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="form-group-help">
                <label className="input-label-help">Related Job / Booking ID (Optional)</label>
                <input
                  type="text"
                  className="input-help"
                  placeholder="e.g. JOB-8821 or leave blank"
                  value={jobId}
                  onChange={(e) => setJobId(e.target.value)}
                />
              </div>

              <div className="form-group-help">
                <label className="input-label-help">Detailed Description *</label>
                <textarea
                  className="input-help"
                  rows={3}
                  placeholder="Please describe the issue with specific dates, customer details, or transaction numbers..."
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  required
                />
              </div>

              <div className="modal-actions-help">
                <button
                  type="button"
                  className="btn-cancel-help"
                  onClick={() => setTicketModalOpen(false)}
                  disabled={submittingTicket}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-submit-help"
                  disabled={submittingTicket || !ticketSubject || !ticketDesc}
                >
                  {submittingTicket ? (
                    <>
                      <span className="spinner-mini"></span>
                      Submitting...
                    </>
                  ) : (
                    'Submit Ticket'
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
