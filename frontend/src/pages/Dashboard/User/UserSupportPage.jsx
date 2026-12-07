import { useState } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import './UserDashboardHome.css';
import './UserSupportPage.css';

/* ─── helpers ─────────────────────────────────────────── */
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning,';
  if (h < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const CATEGORIES = [
  {
    id: 'bookings',
    title: 'Bookings',
    desc: 'Issues with booking, rescheduling or cancellation',
    theme: 'blue',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  },
  {
    id: 'payments',
    title: 'Payments',
    desc: 'Payment methods, refunds and invoices',
    theme: 'teal',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <line x1="2" y1="10" x2="22" y2="10" />
      </svg>
    ),
  },
  {
    id: 'professionals',
    title: 'Professionals',
    desc: 'Finding, saving or reporting professionals',
    theme: 'orange',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    id: 'messages',
    title: 'Messages',
    desc: 'Chat and communication support',
    theme: 'purple',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    id: 'account',
    title: 'Account & Profile',
    desc: 'Login, account settings and personal details',
    theme: 'rose',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
  {
    id: 'safety',
    title: 'Safety & Trust',
    desc: 'Safety, verification and reporting issues',
    theme: 'mint',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
];

const INITIAL_FAQS = [
  {
    id: 'f1',
    category: 'bookings',
    question: 'How do I book a service?',
    answer:
      'To book a service, navigate to "Book a Service" from the left sidebar or home dashboard. Choose your preferred service category, select a verified professional based on reviews and hourly rates, pick a convenient date & time slot, and confirm your booking request.',
  },
  {
    id: 'f2',
    category: 'payments',
    question: 'How do I make a payment?',
    answer:
      'Karmika supports multiple secure payment methods including UPI (Google Pay, PhonePe, Paytm), Credit/Debit Cards, Net Banking, and Karmika Wallet. You can complete payments upon service completion or pre-authorize via escrow for guaranteed satisfaction.',
  },
  {
    id: 'f3',
    category: 'bookings',
    question: 'Can I cancel or reschedule a booking?',
    answer:
      'Yes, you can cancel or reschedule any booking up to 2 hours before the scheduled time slot without any penalty. Simply go to "My Bookings", select the booking, and tap "Reschedule" or "Cancel Booking".',
  },
  {
    id: 'f4',
    category: 'professionals',
    question: 'How do I save a professional?',
    answer:
      'Whenever you view a verified company profile or after a service is finished, click the heart icon (Save Company). They will automatically appear in your "Saved Companies" tab for 1-click rebooking anytime.',
  },
  {
    id: 'f5',
    category: 'safety',
    question: "What if I'm not satisfied with the service?",
    answer:
      'Every booking is protected by the Karmika Happiness Guarantee. If a service does not meet your expectations, notify our support within 48 hours. We will arrange a free re-visit or issue an instant refund to your original payment method.',
  },
  {
    id: 'f6',
    category: 'payments',
    question: 'How do I get a refund?',
    answer:
      'Refunds are processed automatically for eligible cancellations within 3-5 business days back to your original source of payment, or instantly to your Karmika Wallet. You can track status under the Payments dashboard.',
  },
  {
    id: 'f7',
    category: 'messages',
    question: 'How do I contact my assigned professional?',
    answer:
      'Once a booking is confirmed, open the "Messages" tab from your dashboard. You can chat in real-time, share images or job details, and place direct video calls safely through our masked communication network.',
  },
  {
    id: 'f8',
    category: 'account',
    question: 'How do I update my profile details or phone number?',
    answer:
      'Go to the "Settings" tab in your dashboard, click "Edit" on the Profile Settings card, update your name, email, phone number or address, and click "Save Changes".',
  },
];

export default function UserSupportPage() {
  const { user, setActivePage } = useDashboard();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [openFaq, setOpenFaq] = useState('f1');
  const [showAllFaqs, setShowAllFaqs] = useState(false);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'bookings', message: '' });
  const [ticketSuccess, setTicketSuccess] = useState(false);

  const firstName = user?.name?.split(' ')[0] ?? 'Pranay';

  // Filter FAQs based on search and category
  const filteredFaqs = INITIAL_FAQS.filter(faq => {
    const matchesCat = !selectedCategory || faq.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || faq.question.toLowerCase().includes(q) || faq.answer.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const displayFaqs = showAllFaqs ? filteredFaqs : filteredFaqs.slice(0, 6);

  function handleTicketSubmit(e) {
    e.preventDefault();
    setTicketSuccess(true);
    setTimeout(() => {
      setTicketSuccess(false);
      setTicketModalOpen(false);
      setTicketForm({ subject: '', category: 'bookings', message: '' });
    }, 2000);
  }

  return (
    <div className="udh-root usp-support-root">

      {/* ═══ HERO HEADER ═══ */}
      <section className="udh-hero" style={{ backgroundImage: `url(${heroBg})` }}>
        <div className="udh-hero-overlay" />

        <div className="udh-topbar-right">
          <NotificationBell id="usp-notif-btn" />
          <UserProfileChip id="usp-support-profile-chip" />
        </div>

        <div className="udh-hero-content">
          <div className="udh-hero-left">
            <p className="udh-greeting-label">{getGreeting()}</p>
            <h1 className="udh-greeting-name">{firstName} <span className="udh-wave">👋</span></h1>
            <p className="udh-greeting-sub">We're here to help you get the best experience from Karmika.</p>
          </div>
          <div className="udh-hero-slogan" aria-hidden="true">
            <span>Happier</span>
            <span>Homes</span>
            <span>Stronger</span>
            <span>Communities</span>
          </div>
        </div>
      </section>

      {/* ═══ MAIN CONTENT ═══ */}
      <div className="usp-support-container">

        {/* ── SECTION: HOW CAN WE HELP YOU? ── */}
        <section className="usp-help-section">
          <div className="usp-section-header">
            <h2 className="usp-help-title">How can we help you?</h2>
            <p className="usp-help-subtitle">Choose a category to find relevant help topics.</p>
          </div>

          <div className="usp-category-grid">
            {CATEGORIES.map(cat => {
              const isActive = selectedCategory === cat.id;
              return (
                <div
                  key={cat.id}
                  className={`usp-category-card theme-${cat.theme} ${isActive ? 'is-active' : ''}`}
                  onClick={() => setSelectedCategory(isActive ? null : cat.id)}
                  role="button"
                  tabIndex={0}
                >
                  <div className="usp-cat-icon-box">
                    {cat.icon}
                  </div>
                  <h3 className="usp-cat-name">{cat.title}</h3>
                  <p className="usp-cat-desc">{cat.desc}</p>
                  <span className="usp-cat-arrow" aria-hidden="true">→</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── TWO-COLUMN SECTION (FAQs + SUPPORT SIDEBAR) ── */}
        <div className="usp-support-layout">

          {/* LEFT: FAQs ACCORDION */}
          <div className="usp-faqs-col">
            <div className="usp-faqs-header">
              <div>
                <h2 className="usp-faqs-title">Frequently Asked Questions</h2>
                <p className="usp-faqs-subtitle">Find quick answers to common questions.</p>
              </div>
              <button
                type="button"
                className="usp-view-all-btn"
                onClick={() => setShowAllFaqs(!showAllFaqs)}
              >
                {showAllFaqs ? 'Show Less ←' : 'View All FAQs →'}
              </button>
            </div>

            {/* Live search input for FAQs */}
            <div className="usp-faq-search-wrap">
              <svg className="usp-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="usp-faq-search-input"
                placeholder="Search help articles or questions..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="usp-clear-search"
                  onClick={() => setSearchQuery('')}
                >
                  ✕
                </button>
              )}
            </div>

            {selectedCategory && (
              <div className="usp-filter-badge-row">
                <span>Filtering by: <strong>{CATEGORIES.find(c => c.id === selectedCategory)?.title}</strong></span>
                <button
                  type="button"
                  className="usp-clear-badge-btn"
                  onClick={() => setSelectedCategory(null)}
                >
                  Clear filter ✕
                </button>
              </div>
            )}

            <div className="usp-accordion-list">
              {displayFaqs.length === 0 ? (
                <div className="usp-no-faqs">
                  <p>No matching questions found for "{searchQuery}".</p>
                  <button
                    type="button"
                    className="usp-reset-btn"
                    onClick={() => { setSearchQuery(''); setSelectedCategory(null); }}
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                displayFaqs.map(item => {
                  const isOpen = openFaq === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`usp-accordion-item ${isOpen ? 'is-open' : ''}`}
                    >
                      <button
                        type="button"
                        className="usp-accordion-trigger"
                        onClick={() => setOpenFaq(isOpen ? null : item.id)}
                        aria-expanded={isOpen}
                      >
                        <span className="usp-faq-question">{item.question}</span>
                        <svg
                          className={`usp-faq-chevron ${isOpen ? 'rotate' : ''}`}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </button>
                      {isOpen && (
                        <div className="usp-accordion-body">
                          <p>{item.answer}</p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT: SUPPORT CONTACT & STATUS CARDS */}
          <div className="usp-sidebar-col">

            {/* CARD 1: Still Need Help? */}
            <div className="usp-support-card usp-help-card">
              <div className="usp-help-card-header">
                <div className="usp-headset-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                    <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                  </svg>
                </div>
                <div>
                  <h3 className="usp-help-card-title">Still Need Help?</h3>
                  <p className="usp-help-card-sub">Our support team is ready to assist you.</p>
                </div>
              </div>

              <button
                type="button"
                className="usp-contact-support-btn"
                onClick={() => setTicketModalOpen(true)}
              >
                Contact Support →
              </button>

              <div className="usp-contact-links-list">
                {/* Live Chat */}
                <div
                  className="usp-contact-item"
                  onClick={() => setActivePage && setActivePage('messages')}
                  role="button"
                  tabIndex={0}
                >
                  <div className="usp-contact-item-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                  </div>
                  <div className="usp-contact-item-info">
                    <span className="usp-contact-name">Live Chat</span>
                    <span className="usp-contact-detail">Chat with our support team</span>
                  </div>
                </div>

                {/* Email Us */}
                <a href="mailto:support@karmika.com" className="usp-contact-item">
                  <div className="usp-contact-item-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </div>
                  <div className="usp-contact-item-info">
                    <span className="usp-contact-name">Email Us</span>
                    <span className="usp-contact-detail">support@karmika.com</span>
                  </div>
                </a>

                {/* Call Us */}
                <a href="tel:+919876543210" className="usp-contact-item">
                  <div className="usp-contact-item-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </div>
                  <div className="usp-contact-item-info">
                    <span className="usp-contact-name">Call Us</span>
                    <span className="usp-contact-detail">+91 98765 43210</span>
                    <span className="usp-contact-time">Mon – Sat, 9:00 AM – 6:00 PM</span>
                  </div>
                </a>

                {/* Raise a Ticket */}
                <div
                  className="usp-contact-item"
                  onClick={() => setTicketModalOpen(true)}
                  role="button"
                  tabIndex={0}
                >
                  <div className="usp-contact-item-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                      <polyline points="10 9 9 9 8 9" />
                    </svg>
                  </div>
                  <div className="usp-contact-item-info">
                    <span className="usp-contact-name">Raise a Ticket</span>
                    <span className="usp-contact-detail">Submit a support request</span>
                  </div>
                </div>
              </div>
            </div>

            {/* CARD 2: Support Status */}
            <div className="usp-support-card usp-status-card">
              <div className="usp-status-badge-row">
                <span className="usp-status-pulse-dot" />
                <span className="usp-status-label">Support Status</span>
              </div>
              <div className="usp-status-headline-row">
                <span className="usp-status-dot-solid" />
                <span className="usp-status-headline">All Systems Operational</span>
              </div>
              <p className="usp-status-sub">Our services are running smoothly.</p>
              <button
                type="button"
                className="usp-status-link"
                onClick={() => alert('All systems operational: Chat, Booking Engine, and Payments 100% active.')}
              >
                View System Status →
              </button>
            </div>


          </div>
        </div>
      </div>

      {/* ═══ RAISE A TICKET MODAL ═══ */}
      {ticketModalOpen && (
        <div className="usp-modal-overlay" onClick={() => setTicketModalOpen(false)}>
          <div className="usp-modal-box" onClick={e => e.stopPropagation()}>
            <div className="usp-modal-header">
              <div>
                <h3 className="usp-modal-title">Submit Support Ticket</h3>
                <p className="usp-modal-desc">Tell us about the issue and our team will get back to you shortly.</p>
              </div>
              <button type="button" className="usp-modal-close" onClick={() => setTicketModalOpen(false)}>✕</button>
            </div>

            {ticketSuccess ? (
              <div className="usp-modal-success">
                <div className="usp-success-check">✓</div>
                <h4>Ticket Submitted Successfully!</h4>
                <p>Ticket ID: <strong>#TK-{Math.floor(100000 + Math.random() * 900000)}</strong>. Our team will respond within 2 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleTicketSubmit} className="usp-ticket-form">
                <div className="usp-form-group">
                  <label>Category</label>
                  <select
                    value={ticketForm.category}
                    onChange={e => setTicketForm({ ...ticketForm, category: e.target.value })}
                  >
                    <option value="bookings">Bookings & Scheduling</option>
                    <option value="payments">Payments & Refunds</option>
                    <option value="professionals">Professionals & Conduct</option>
                    <option value="messages">Chat & Messaging</option>
                    <option value="account">Account & Profile</option>
                    <option value="safety">Trust & Safety</option>
                  </select>
                </div>

                <div className="usp-form-group">
                  <label>Subject</label>
                  <input
                    type="text"
                    required
                    placeholder="Brief description of the issue"
                    value={ticketForm.subject}
                    onChange={e => setTicketForm({ ...ticketForm, subject: e.target.value })}
                  />
                </div>

                <div className="usp-form-group">
                  <label>Message</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Provide full details about what happened..."
                    value={ticketForm.message}
                    onChange={e => setTicketForm({ ...ticketForm, message: e.target.value })}
                  />
                </div>

                <div className="usp-modal-actions">
                  <button type="button" className="usp-modal-cancel-btn" onClick={() => setTicketModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="usp-modal-submit-btn">
                    Submit Ticket
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── Leaf decoration at bottom ── */}
      <img src={lowerLeafBg} alt="" className="usp-lower-leaf" aria-hidden="true" />
    </div>
  );
}
