import React, { useState, useRef, useEffect, useCallback } from 'react';
import { workerService } from '../../services/workerService';
import videoCallService from '../../services/videoCallService';
import lowerLeafBg from '../../assets/lowerLeaf.png';
import './WorkerMessages.css';

/* ─── helpers ─────────────────────────────────────────── */
function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

/* ── Initial Conversations Mock Data (Worker Perspective) ── */
const INITIAL_WORKER_CONVERSATIONS = [
  {
    id: 'c1',
    otherUserId: 'c1',
    name: 'Anjali Sharma',
    role: 'Customer • Sector 22, Chandigarh',
    category: 'Jobs',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    rating: 4.9,
    reviewsCount: 18,
    verified: true,
    booking: {
      id: 'BK-20250912-001',
      service: 'Plumbing & Pipe Leak Fix',
      date: '12 Sep 2025',
      time: '10:00 AM',
      status: 'In Progress',
      address: 'House No. 221, Sector 22, Chandigarh, 160022'
    },
    sharedFiles: [
      {
        name: 'kitchen-sink-leak.jpg',
        size: '2.4 MB',
        url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=120&auto=format&fit=crop&q=80'
      }
    ],
    unread: 1,
    lastTime: '10:24 AM',
    messages: [
      {
        id: 'm1',
        sender: 'other',
        text: 'Hi! I booked the plumbing inspection for tomorrow morning. Could you bring extra seal tape?',
        time: '10:15 AM'
      },
      {
        id: 'm2',
        sender: 'me',
        text: 'Hello Anjali! Yes, I carry all standard plumbing sealants, washers, and brass pipe fittings.',
        time: '10:18 AM'
      },
      {
        id: 'm3',
        sender: 'other',
        text: 'Great! The main gate security has your name on the visitor list.',
        time: '10:24 AM'
      }
    ]
  },
  {
    id: 'c2',
    otherUserId: 'c2',
    name: 'Vikram Malhotra',
    role: 'Customer • Model Town, Ludhiana',
    category: 'Jobs',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
    rating: 4.8,
    reviewsCount: 24,
    verified: true,
    booking: {
      id: 'BK-20250910-044',
      service: 'Electrical Wiring & MCB Fix',
      date: '10 Sep 2025',
      time: '02:30 PM',
      status: 'Confirmed',
      address: 'Villa 12, Model Town, Ludhiana'
    },
    sharedFiles: [
      {
        name: 'mcb-panel.png',
        size: '1.8 MB',
        url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=120&auto=format&fit=crop&q=80'
      }
    ],
    unread: 0,
    lastTime: 'Yesterday',
    messages: [
      {
        id: 'm20',
        sender: 'other',
        text: 'Hi, the geyser circuit trips as soon as it heats up in the master bathroom.',
        time: 'Yesterday 3:15 PM'
      },
      {
        id: 'm21',
        sender: 'me',
        text: 'Understood. I will check the load capacity and test the breaker switch tomorrow.',
        time: 'Yesterday 3:40 PM'
      }
    ]
  },
  {
    id: 'c3',
    otherUserId: 'c3',
    name: 'Priya Patel',
    role: 'Customer • Sector 15, Panchkula',
    category: 'Jobs',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    rating: 5.0,
    reviewsCount: 32,
    verified: true,
    booking: {
      id: 'BK-20250903-019',
      service: 'Deep Home Cleaning',
      date: '03 Sep 2025',
      time: '11:00 AM',
      status: 'Completed',
      address: 'Sector 15, Panchkula'
    },
    sharedFiles: [],
    unread: 0,
    lastTime: '3 Sep',
    messages: [
      {
        id: 'm30',
        sender: 'other',
        text: 'Thank you for the quick and clean work! Left a 5-star review for you.',
        time: '3 Sep 1:20 PM'
      },
      {
        id: 'm31',
        sender: 'me',
        text: 'Thank you Priya! It was a pleasure assisting you.',
        time: '3 Sep 1:25 PM'
      }
    ]
  },
  {
    id: 'c4',
    otherUserId: 'c4',
    name: 'Karmika Worker Support',
    role: 'Worker Operations & Escrow',
    category: 'All',
    isSupport: true,
    avatar: null,
    rating: 5.0,
    reviewsCount: 4200,
    verified: true,
    booking: {
      id: 'SUP-20250901-008',
      service: 'Worker Support & Dispute Resolution',
      date: '24x7 Priority',
      time: 'Instant Response',
      status: 'Active'
    },
    sharedFiles: [],
    unread: 0,
    lastTime: 'Active',
    messages: [
      {
        id: 'm40',
        sender: 'other',
        text: 'Welcome to Karmika Worker Support! We are here to help you with job dispatches, instant payouts, or client questions. How can we assist today?',
        time: 'Today 9:00 AM'
      }
    ]
  }
];

export default function WorkerMessages({ currentUser, onNavigate }) {
  const [conversations, setConversations] = useState(INITIAL_WORKER_CONVERSATIONS);
  const [activeConvId, setActiveConvId] = useState('c1');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [inputText, setInputText] = useState('');
  const [myJobsList, setMyJobsList] = useState([]);
  const [showCustomerProfile, setShowCustomerProfile] = useState(false);

  const messagesBodyRef = useRef(null);
  const myId = currentUser?.id || currentUser?._id || '';

  // ─── Fetch real conversations & jobs from backend ──────────
  const syncConversations = useCallback(async () => {
    try {
      const [convRes, jobsRes] = await Promise.all([
        workerService.getConversations().catch(() => []),
        workerService.getMyJobs().catch(() => [])
      ]);

      const rawConvs = Array.isArray(convRes) ? convRes : (convRes?.conversations || []);
      const jobs = Array.isArray(jobsRes) ? jobsRes : [];
      setMyJobsList(jobs);

      if (rawConvs.length > 0) {
        const mapped = await Promise.all(
          rawConvs.map(async (c) => {
            const otherUser = c.otherUser || {};
            const otherId = otherUser.id || c.userId || c.otherUserId;
            const lastMsg = c.lastMessage || {};

            // Fetch real thread messages
            let threadMsgs = [];
            try {
              const msgsRes = await workerService.getMessages(otherId);
              const msgList = Array.isArray(msgsRes) ? msgsRes : (msgsRes?.messages || []);
              if (msgList.length > 0) {
                threadMsgs = msgList.map((m) => ({
                  id: m.id,
                  sender: (m.senderId === myId || m.senderId === 'me') ? 'me' : 'other',
                  text: m.content,
                  time: m.createdAt
                    ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : 'Now'
                }));
              }
            } catch {
              threadMsgs = [];
            }

            // Associate any job
            const matchedJob = jobs.find(
              (j) => j.customerId === otherId || j.userId === otherId || (j.customerName && j.customerName === otherUser.name)
            );

            return {
              id: otherId,
              otherUserId: otherId,
              name: otherUser.name || (matchedJob ? matchedJob.customerName : 'Client'),
              role: otherUser.role === 'user' ? 'Customer' : 'Direct Client',
              category: 'Jobs',
              avatar: otherUser.profilePictureUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
              rating: 4.9,
              reviewsCount: 15,
              verified: true,
              unread: c.unreadCount || 0,
              lastTime: lastMsg.createdAt
                ? new Date(lastMsg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : 'Recently',
              booking: matchedJob ? {
                id: matchedJob.id,
                service: matchedJob.serviceTitle || matchedJob.title || matchedJob.serviceName || 'Service Order',
                date: matchedJob.bookingDate || 'Scheduled',
                time: matchedJob.timeSlot || 'Standard Slot',
                status: (matchedJob.status || 'Confirmed').replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
                address: typeof matchedJob.address === 'string' ? matchedJob.address : 'Address on file'
              } : null,
              messages: threadMsgs.length > 0 ? threadMsgs : [
                {
                  id: 'm_' + (lastMsg.id || Date.now()),
                  sender: lastMsg.senderId === myId ? 'me' : 'other',
                  text: lastMsg.content || 'Hello! Thank you for getting in touch.',
                  time: lastMsg.createdAt
                    ? new Date(lastMsg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : 'Now'
                }
              ],
              sharedFiles: []
            };
          })
        );

        setConversations(prev => {
          const nonApiItems = prev.filter(p => !mapped.some(m => m.id === p.id));
          return [...mapped, ...nonApiItems];
        });

        setActiveConvId(prev => (mapped.some(m => m.id === prev) ? prev : (prev || mapped[0]?.id)));
      }
    } catch (err) {
      console.warn('Worker syncConversations notice:', err.message);
    }
  }, [myId]);

  useEffect(() => {
    syncConversations();
  }, [syncConversations]);

  // ─── Listen for openWorkerChat event & read sessionStorage ───
  useEffect(() => {
    const handleJobSelect = (job) => {
      if (!job) return;
      const customerId = job.customerId || job.userId || `cust_${Date.now()}`;
      const customerName = job.customerName || job.user?.name || 'Customer';

      setConversations(prev => {
        const existingIdx = prev.findIndex(c => c.otherUserId === customerId || c.id === customerId || c.name === customerName);
        if (existingIdx >= 0) {
          const updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            booking: {
              id: job.id,
              service: job.serviceTitle || job.title || job.serviceName || updated[existingIdx].booking?.service || 'Service Booking',
              date: job.bookingDate || updated[existingIdx].booking?.date || 'Scheduled',
              time: job.timeSlot || updated[existingIdx].booking?.time || '10:00 AM',
              status: (job.status || 'Confirmed').replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
              address: typeof job.address === 'string' ? job.address : (updated[existingIdx].booking?.address || 'Address on file')
            }
          };
          return updated;
        }

        const newConv = {
          id: customerId,
          otherUserId: customerId,
          name: customerName,
          role: 'Customer • Active Booking',
          category: 'Jobs',
          avatar: job.customerAvatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
          rating: 4.9,
          reviewsCount: 12,
          verified: true,
          booking: {
            id: job.id,
            service: job.serviceTitle || job.title || job.serviceName || 'Service Booking',
            date: job.bookingDate || 'Scheduled',
            time: job.timeSlot || '10:00 AM',
            status: (job.status || 'Confirmed').replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
            address: typeof job.address === 'string' ? job.address : 'Address on file'
          },
          sharedFiles: [],
          unread: 0,
          lastTime: 'Now',
          messages: [
            {
              id: 'init_' + Date.now(),
              sender: 'me',
              text: `Hello ${customerName}! I have been assigned to your booking (${job.id}). Let me know if you have any questions before arrival.`,
              time: 'Just now'
            }
          ]
        };

        return [newConv, ...prev];
      });

      setActiveConvId(customerId);
    };

    // Check sessionStorage
    try {
      const stored = sessionStorage.getItem('workerChatJob');
      if (stored) {
        sessionStorage.removeItem('workerChatJob');
        const job = JSON.parse(stored);
        handleJobSelect(job);
      }
    } catch (e) {
      console.warn('workerChatJob parse note:', e);
    }

    const onOpenWorkerChat = (e) => {
      if (e.detail?.job) {
        handleJobSelect(e.detail.job);
      }
    };

    window.addEventListener('openWorkerChat', onOpenWorkerChat);
    return () => window.removeEventListener('openWorkerChat', onOpenWorkerChat);
  }, []);

  // ─── Auto-scroll messages body internally without jumping page ─
  useEffect(() => {
    if (messagesBodyRef.current) {
      messagesBodyRef.current.scrollTop = messagesBodyRef.current.scrollHeight;
    }
  }, [activeConvId, conversations]);

  // ─── Active Conversation Object ─────────────────────────────
  const activeConv = conversations.find(c => c.id === activeConvId) || conversations[0] || null;

  // ─── Filter conversations ───────────────────────────────────
  const filteredConversations = conversations.filter(c => {
    if (activeFilter === 'Unread') {
      if (!c.unread || c.unread === 0) return false;
    } else if (activeFilter === 'Jobs') {
      if (c.category !== 'Jobs') return false;
    } else if (activeFilter === 'Archived') {
      if (c.category !== 'Archived') return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (c.name || '').toLowerCase().includes(q) ||
      (c.role || '').toLowerCase().includes(q) ||
      (c.booking?.service || '').toLowerCase().includes(q) ||
      (c.booking?.id || '').toLowerCase().includes(q)
    );
  });

  // ─── Select conversation ────────────────────────────────────
  const handleSelectConversation = (convId) => {
    setActiveConvId(convId);
    setConversations(prev =>
      prev.map(c => (c.id === convId ? { ...c, unread: 0 } : c))
    );
  };

  // ─── Send message ───────────────────────────────────────────
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConv) return;

    const content = inputText.trim();
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newMsg = {
      id: 'm_' + Date.now(),
      sender: 'me',
      text: content,
      time: timeStr
    };

    const targetUserId = activeConv.otherUserId || activeConv.id;

    // Optimistically update thread
    setConversations(prev =>
      prev.map(c => {
        if (c.id === activeConvId) {
          return {
            ...c,
            lastTime: timeStr,
            messages: [...(c.messages || []), newMsg]
          };
        }
        return c;
      })
    );

    setInputText('');

    // Send to backend if real UUID user ID
    if (targetUserId && !String(targetUserId).startsWith('c') && !String(targetUserId).startsWith('cust_')) {
      try {
        await workerService.sendMessage({
          receiverId: targetUserId,
          content
        });
      } catch (err) {
        console.warn('Worker sendMessage note:', err.message);
      }
    }
  };

  return (
    <div className="wm-messages-root">
      {/* ═══ 3-COLUMN CHAT CONSOLE ═══ */}
      <div className="wm-console-container">
        <div className="wm-chat-box">

          {/* ──────────────────────────────────────────
              COLUMN 1: CONVERSATIONS LIST
          ────────────────────────────────────────── */}
          <div className="wm-conv-col">
            {/* Search Input */}
            <div className="wm-search-wrap">
              <svg className="wm-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="wm-search-input"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Filter Tabs */}
            <div className="wm-filter-tabs">
              {['All', 'Unread', 'Jobs', 'Archived'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`wm-filter-btn ${activeFilter === tab ? 'is-active' : ''}`}
                  onClick={() => setActiveFilter(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Conversations List */}
            <div className="wm-conv-list">
              {filteredConversations.length === 0 ? (
                <div style={{ padding: '28px 16px', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
                  No conversations found.
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isActive = conv.id === activeConvId;
                  const lastMsg = (conv.messages && conv.messages.length > 0)
                    ? conv.messages[conv.messages.length - 1]
                    : null;

                  return (
                    <div
                      key={conv.id}
                      className={`wm-conv-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => handleSelectConversation(conv.id)}
                      role="button"
                      tabIndex={0}
                    >
                      {/* Avatar */}
                      <div className="wm-conv-avatar-wrap">
                        {conv.isSupport ? (
                          <div className="wm-support-avatar">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                              <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                            </svg>
                          </div>
                        ) : conv.avatar ? (
                          <img src={conv.avatar} alt={conv.name} className="wm-conv-avatar" />
                        ) : (
                          <div className="wm-avatar-initials-badge">
                            {getInitials(conv.name)}
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="wm-conv-info">
                        <div className="wm-conv-top-line">
                          <span className="wm-conv-name">{conv.name}</span>
                          <span className="wm-conv-time">{conv.lastTime}</span>
                        </div>
                        <div className="wm-conv-role">{conv.role}</div>
                        <div className="wm-conv-bottom-line">
                          <span className="wm-conv-preview">
                            {lastMsg ? lastMsg.text : 'Start conversation...'}
                          </span>
                          {conv.unread > 0 && (
                            <span className="wm-conv-badge">{conv.unread}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ──────────────────────────────────────────
              COLUMN 2: CHAT CONVERSATION AREA
          ────────────────────────────────────────── */}
          {!activeConv ? (
            <div className="wm-chat-col" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#64748b' }}>
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <p style={{ fontSize: '1.1rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>No conversation selected</p>
                <p style={{ fontSize: '0.9rem', color: '#94a3b8' }}>Select a customer from the left list to view messages.</p>
              </div>
            </div>
          ) : (
            <div className="wm-chat-col">
              {/* Chat Header */}
              <div className="wm-chat-header">
                <div className="wm-chat-header-user">
                  {activeConv.isSupport ? (
                    <div className="wm-support-avatar header-avatar">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                      </svg>
                    </div>
                  ) : activeConv.avatar ? (
                    <img src={activeConv.avatar} alt={activeConv.name} className="wm-chat-header-avatar" />
                  ) : (
                    <div className="wm-avatar-initials-badge header-avatar">
                      {getInitials(activeConv.name)}
                    </div>
                  )}

                  <div className="wm-chat-header-details">
                    <h3 className="wm-chat-header-name">{activeConv.name}</h3>
                    <p className="wm-chat-header-sub">
                      {activeConv.role || 'Customer'} {activeConv.booking?.id ? `• Booking ID: ${activeConv.booking.id}` : ''}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="wm-chat-actions">
                  <button
                    type="button"
                    className="wm-icon-btn"
                    title="Video Call"
                    onClick={() => {
                      if (!activeConv) return;
                      videoCallService.startCall({
                        peerId: activeConv.otherUserId || activeConv.id,
                        peerName: activeConv.name,
                        peerAvatar: activeConv.avatar,
                        peerRole: activeConv.role || 'Customer'
                      });
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="23 7 16 12 23 17 23 7" />
                      <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                    </svg>
                  </button>
                  <button type="button" className="wm-icon-btn" title="More Options">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="1" />
                      <circle cx="12" cy="5" r="1" />
                      <circle cx="12" cy="19" r="1" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Messages Body */}
              <div className="wm-messages-body" ref={messagesBodyRef}>
                <div className="wm-date-separator">
                  <span>Today</span>
                </div>

                {(activeConv.messages || []).map((msg) => {
                  const isMe = msg.sender === 'me';

                  return (
                    <div key={msg.id} className={`wm-msg-row ${isMe ? 'is-me' : 'is-other'}`}>
                      <div className="wm-msg-bubble">
                        <div className="wm-msg-text">{msg.text}</div>
                        <div className="wm-msg-meta">
                          <span className="wm-msg-time">{msg.time}</span>
                          {isMe && (
                            <span className="wm-double-check">✓✓</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Input Bar */}
              <form onSubmit={handleSendMessage} className="wm-input-bar">
                <button
                  type="button"
                  className="wm-bar-btn"
                  title="Attach file or site photo"
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.onchange = () => alert('Attachment uploaded successfully.');
                    input.click();
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                  </svg>
                </button>

                <input
                  type="text"
                  className="wm-text-input"
                  placeholder="Type a message..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                />

                <button
                  type="button"
                  className="wm-bar-btn"
                  title="Emoji"
                  onClick={() => setInputText((prev) => prev + ' 👍')}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                    <line x1="9" y1="9" x2="9.01" y2="9" />
                    <line x1="15" y1="9" x2="15.01" y2="9" />
                  </svg>
                </button>

                <button type="submit" className="wm-send-btn" title="Send message">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>
              </form>
            </div>
          )}

          {/* ──────────────────────────────────────────
              COLUMN 3: CUSTOMER & BOOKING DETAILS SIDEBAR
          ────────────────────────────────────────── */}
          {activeConv ? (
            <div className="wm-details-col">

              {/* Profile Card */}
              <div className="wm-detail-profile-card">
                <div className="wm-detail-avatar-wrap">
                  {activeConv.isSupport ? (
                    <div className="wm-support-avatar large-avatar">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                      </svg>
                    </div>
                  ) : activeConv.avatar ? (
                    <img src={activeConv.avatar} alt={activeConv.name} className="wm-detail-avatar" />
                  ) : (
                    <div className="wm-avatar-initials-badge large-avatar">
                      {getInitials(activeConv.name)}
                    </div>
                  )}
                </div>

                <h3 className="wm-detail-name">{activeConv.name}</h3>

                <div className="wm-detail-rating">
                  <span className="wm-star">★</span>
                  <span className="wm-rating-val">{activeConv.rating || '4.9'}</span>
                  <span className="wm-rating-count">({activeConv.reviewsCount || 12} reviews)</span>
                </div>

                <div className="wm-detail-badge-pill">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                  <span>Verified Customer</span>
                </div>

                <div className="wm-detail-service-tag">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                  </svg>
                  <span>{activeConv.booking?.service || activeConv.role || 'Service Request'}</span>
                </div>

                <div className="wm-detail-btn-row">
                  <button
                    type="button"
                    className="wm-detail-outline-btn"
                    onClick={() => setShowCustomerProfile(true)}
                  >
                    View Customer
                  </button>
                  <button
                    type="button"
                    className="wm-detail-primary-btn"
                    onClick={() => onNavigate && onNavigate('/worker/my-jobs')}
                  >
                    View Job
                  </button>
                </div>
              </div>

              {/* Booking Details Card */}
              {activeConv.booking && (
                <div className="wm-detail-booking-card">
                  <div className="wm-detail-section-head">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <h4>Booking Details</h4>
                  </div>

                  <div className="wm-booking-rows">
                    <div className="wm-booking-row">
                      <span className="wm-b-label">Booking ID</span>
                      <span className="wm-b-val">{activeConv.booking.id || 'N/A'}</span>
                    </div>
                    <div className="wm-booking-row">
                      <span className="wm-b-label">Service</span>
                      <span className="wm-b-val">{activeConv.booking.service || 'Assigned Service'}</span>
                    </div>
                    {activeConv.booking.date && (
                      <div className="wm-booking-row">
                        <span className="wm-b-label">Date</span>
                        <span className="wm-b-val">{activeConv.booking.date}</span>
                      </div>
                    )}
                    {activeConv.booking.time && (
                      <div className="wm-booking-row">
                        <span className="wm-b-label">Time</span>
                        <span className="wm-b-val">{activeConv.booking.time}</span>
                      </div>
                    )}
                    {activeConv.booking.address && (
                      <div className="wm-booking-row">
                        <span className="wm-b-label">Location</span>
                        <span className="wm-b-val" style={{ maxWidth: '140px' }}>
                          {typeof activeConv.booking.address === 'object' 
                            ? [activeConv.booking.address.line1, activeConv.booking.address.city].filter(Boolean).join(', ') 
                            : activeConv.booking.address}
                        </span>
                      </div>
                    )}
                    {activeConv.booking.status && (
                      <div className="wm-booking-row">
                        <span className="wm-b-label">Status</span>
                        <span className="wm-b-status-pill">{activeConv.booking.status}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Shared Files Card */}
              <div className="wm-detail-files-card">
                <div className="wm-detail-section-head">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                  </svg>
                  <h4>Shared Files</h4>
                </div>

                {activeConv.sharedFiles && activeConv.sharedFiles.length > 0 ? (
                  <div className="wm-files-list">
                    {activeConv.sharedFiles.map((file, idx) => (
                      <div key={idx} className="wm-file-item">
                        <img src={file.url} alt={file.name} className="wm-file-thumb" />
                        <div className="wm-file-info">
                          <span className="wm-file-name">{file.name}</span>
                          <span className="wm-file-size">{file.size}</span>
                        </div>
                        <button
                          type="button"
                          className="wm-file-dl-btn"
                          title="Download file"
                          onClick={() => window.open(file.url, '_blank')}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="wm-no-files">No files shared yet</p>
                )}
              </div>

              {/* Bottom Action Buttons */}
              <div className="wm-detail-actions-row">
                <button
                  type="button"
                  className="wm-action-block-btn"
                  onClick={() => {
                    if (confirm(`Block ${activeConv.name}? You will no longer receive direct messages.`)) {
                      alert('Client has been blocked.');
                    }
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                  </svg>
                  <span>Block Contact</span>
                </button>

                <button
                  type="button"
                  className="wm-action-report-btn"
                  onClick={() => alert(`Support ticket opened for ${activeConv.name}. Our dispatch team will contact you.`)}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                    <line x1="4" y1="22" x2="4" y2="15" />
                  </svg>
                  <span>Report Issue</span>
                </button>
              </div>

            </div>
          ) : null}

        </div>
      </div>

      {/* Decorative leaf at bottom corner */}
      <img src={lowerLeafBg} alt="" className="wm-lower-leaf" aria-hidden="true" />

      {/* ── Customer Profile Modal ── */}
      {showCustomerProfile && activeConv && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          backdropFilter: 'blur(3px)',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '480px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '26px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            position: 'relative'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: '#e6f4ea',
                  color: '#00875a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ width: 20, height: 20 }}>
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a', fontWeight: 800 }}>
                  Customer Profile
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomerProfile(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  fontSize: '1.3rem',
                  color: '#64748b',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                ✕
              </button>
            </div>

            {/* Profile Hero */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              padding: '16px 12px 20px',
              background: '#f8fafc',
              borderRadius: '16px',
              border: '1px solid #eef2f6',
              marginBottom: '18px'
            }}>
              <div style={{ marginBottom: '12px', position: 'relative' }}>
                {activeConv.isSupport ? (
                  <div className="wm-support-avatar large-avatar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ width: 36, height: 36 }}>
                      <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                      <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                    </svg>
                  </div>
                ) : activeConv.avatar ? (
                  <img
                    src={activeConv.avatar}
                    alt={activeConv.name}
                    style={{
                      width: '80px',
                      height: '80px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '3.5px solid #dcfce7',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
                    }}
                  />
                ) : (
                  <div className="wm-avatar-initials-badge large-avatar">
                    {getInitials(activeConv.name)}
                  </div>
                )}
              </div>

              <h4 style={{ margin: '0 0 6px 0', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                {activeConv.name}
              </h4>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <span style={{ color: '#f59e0b', fontSize: '0.95rem' }}>★</span>
                <span style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.9rem' }}>{activeConv.rating || '4.9'}</span>
                <span style={{ color: '#64748b', fontSize: '0.8rem' }}>({activeConv.reviewsCount || 18} reviews on Karmika)</span>
              </div>

              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: '#dcfce7',
                color: '#166534',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '0.78rem',
                fontWeight: 700
              }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 14, height: 14 }}>
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Verified Customer & Resident</span>
              </div>
            </div>

            {/* Quick Metrics Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '10px',
              marginBottom: '18px'
            }}>
              <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '12px', border: '1px solid #eef2f6' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' }}>Member Since</div>
                <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>Jan 2024</div>
              </div>
              <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '12px', border: '1px solid #eef2f6' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' }}>Completed Jobs</div>
                <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#00875a' }}>12 Bookings</div>
              </div>
            </div>

            {/* Contact & Service Location Info */}
            <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '14px', border: '1px solid #eef2f6', marginBottom: '18px' }}>
              <h5 style={{ margin: '0 0 10px 0', fontSize: '0.88rem', fontWeight: 700, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#00875a" strokeWidth="2" style={{ width: 16, height: 16 }}>
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                Service Location & Contact
              </h5>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ color: '#64748b' }}>Service Address:</span>
                  <span style={{ fontWeight: 600, color: '#0f172a', textAlign: 'right', maxWidth: '240px' }}>
                    {activeConv.booking?.address || 'House No. 221, Sector 22, Chandigarh, 160022'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ color: '#64748b' }}>Phone (Masked):</span>
                  <span style={{ fontWeight: 600, color: '#00875a' }}>+91 98765-XXXXX (Relay Protected)</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ color: '#64748b' }}>Payment Rating:</span>
                  <span style={{ fontWeight: 600, color: '#059669' }}>★★★★★ Instant Escrow Release</span>
                </div>
              </div>
            </div>

            {/* Active Booking Card */}
            {activeConv.booking && (
              <div style={{ background: '#f0fdf4', padding: '14px 16px', borderRadius: '14px', border: '1px solid #bbf7d0', marginBottom: '18px' }}>
                <h5 style={{ margin: '0 0 8px 0', fontSize: '0.88rem', fontWeight: 700, color: '#166534', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2" style={{ width: 16, height: 16 }}>
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  Active Booking with You
                </h5>
                <div style={{ fontSize: '0.82rem', color: '#14532d', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div><strong>Service:</strong> {activeConv.booking.service}</div>
                  <div><strong>Booking ID:</strong> {activeConv.booking.id}</div>
                  <div><strong>Scheduled:</strong> {activeConv.booking.date} at {activeConv.booking.time}</div>
                  <div><strong>Status:</strong> <span style={{ background: '#dcfce7', padding: '2px 8px', borderRadius: '6px', fontWeight: 700, color: '#166534' }}>{activeConv.booking.status}</span></div>
                </div>
              </div>
            )}

            {/* Special Instructions Note */}
            <div style={{
              background: '#f8fafc',
              padding: '12px 14px',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              fontSize: '0.8rem',
              color: '#475569',
              marginBottom: '20px'
            }}>
              💡 <strong>Customer Notes:</strong> Prefers communication via Karmika in-app messaging. Visitor entry pre-cleared with society security.
            </div>

            {/* Modal Actions */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => {
                  setShowCustomerProfile(false);
                  videoCallService.startCall({
                    peerId: activeConv.otherUserId || activeConv.id,
                    peerName: activeConv.name,
                    peerAvatar: activeConv.avatar,
                    peerRole: activeConv.role || 'Customer'
                  });
                }}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #00875a',
                  background: '#ffffff',
                  color: '#00875a',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 16, height: 16 }}>
                  <polygon points="23 7 16 12 23 17 23 7" />
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                </svg>
                <span>Video Call Client</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCustomerProfile(false)}
                style={{
                  flex: 1,
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#00875a',
                  color: '#ffffff',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(0, 135, 90, 0.25)'
                }}
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
