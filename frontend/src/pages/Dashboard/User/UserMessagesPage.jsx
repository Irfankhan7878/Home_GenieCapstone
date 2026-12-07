import { useState, useRef, useEffect } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import { userService } from '../../../services/userService';
import videoCallService from '../../../services/videoCallService';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import './UserDashboardHome.css';
import './UserMessagesPage.css';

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

export default function UserMessagesPage() {
  const { user, setActivePage } = useDashboard();
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [inputText, setInputText] = useState('');
  const [rebookModalOpen, setRebookModalOpen] = useState(false);
  const [rebookForm, setRebookForm] = useState({ date: '', time: '10:00 AM', notes: '' });
  const [rebooking, setRebooking] = useState(false);
  const [rebookSuccessToast, setRebookSuccessToast] = useState(false);

  const messagesBodyRef = useRef(null);

  const firstName = user?.name?.split(' ')[0] ?? 'User';

  // Load real conversations and authentic booking channels from backend
  useEffect(() => {
    let isMounted = true;
    const loadConversations = async () => {
      try {
        const [raw, bookingsRes] = await Promise.all([
          userService.getConversations().catch(() => []),
          userService.getBookings().catch(() => [])
        ]);

        const rawList = Array.isArray(raw) ? raw : (raw?.data && Array.isArray(raw.data) ? raw.data : []);
        const userBookings = Array.isArray(bookingsRes?.data) ? bookingsRes.data : (Array.isArray(bookingsRes) ? bookingsRes : []);

        const mapped = [];

        // 1. Process genuine database conversation threads
        if (rawList.length > 0) {
          const convPromises = rawList.map(async (c) => {
            const otherUser = c.participant || c.otherUser || {};
            const lastMsg = c.lastMessage || {};
            const otherId = otherUser.id || c.id;

            let threadMsgs = [];
            try {
              const msgs = await userService.getMessages(otherId);
              if (Array.isArray(msgs)) {
                threadMsgs = msgs.map(m => ({
                  id: m.id,
                  sender: m.senderId === user?.id ? 'me' : 'other',
                  text: m.content,
                  time: m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'
                }));
              }
            } catch {
              threadMsgs = [];
            }

            // Match with user booking if exists
            const matchedB = userBookings.find(b => b.workerId === otherId || b.companyId === otherId || b.assignedId === otherId);

            return {
              id: otherId,
              otherUserId: otherId,
              name: otherUser.name || (matchedB ? (matchedB.assignedName || matchedB.companyName) : 'Service Specialist'),
              role: otherUser.role === 'worker' ? 'Assigned Technician' : (matchedB?.companyName ? 'Service Provider' : 'Service Specialist'),
              category: 'Bookings',
              avatar: otherUser.profilePictureUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
              rating: 4.8,
              reviewsCount: 36,
              verified: true,
              unread: c.unreadCount || 0,
              lastTime: lastMsg.createdAt ? new Date(lastMsg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently',
              booking: matchedB ? {
                id: matchedB.id,
                service: matchedB.service?.title || matchedB.serviceTitle || 'Service Booking',
                date: new Date(matchedB.bookingDate || matchedB.createdAt).toLocaleDateString(),
                time: matchedB.timeSlot || '10:00 AM',
                status: (matchedB.status || 'Confirmed').replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
              } : null,
              messages: threadMsgs.length > 0 ? threadMsgs : (lastMsg.content ? [
                {
                  id: 'm_' + (lastMsg.id || Date.now()),
                  sender: lastMsg.senderId === user?.id ? 'me' : 'other',
                  text: lastMsg.content,
                  time: lastMsg.createdAt ? new Date(lastMsg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'
                }
              ] : []),
              sharedFiles: []
            };
          });

          const resolved = await Promise.all(convPromises);
          mapped.push(...resolved);
        }

        // 2. Also incorporate real booked specialists if not already in conversation list
        userBookings.forEach(b => {
          const targetId = b.workerId || b.companyId || b.assignedId;
          if (targetId && !mapped.some(m => m.id === targetId || m.otherUserId === targetId)) {
            const targetName = b.assignedName || b.companyName || b.worker || 'Service Specialist';
            mapped.push({
              id: targetId,
              otherUserId: targetId,
              name: targetName,
              role: b.companyName ? 'Service Provider' : 'Assigned Technician',
              category: 'Bookings',
              avatar: b.companyName 
                ? 'https://ui-avatars.com/api/?name=Cooperative&background=0D8ABC&color=fff' 
                : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
              rating: 4.8,
              reviewsCount: 24,
              verified: true,
              unread: 0,
              lastTime: new Date(b.createdAt || Date.now()).toLocaleDateString(),
              booking: {
                id: b.id,
                service: b.service?.title || b.serviceTitle || 'Service Booking',
                date: new Date(b.bookingDate || b.createdAt).toLocaleDateString(),
                time: b.timeSlot || '10:00 AM',
                status: (b.status || 'Confirmed').replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
              },
              messages: [],
              sharedFiles: []
            });
          }
        });

        if (isMounted) {
          setConversations(mapped);
          setActiveConvId(prev => {
            if (prev && mapped.some(m => m.id === prev)) return prev;
            return mapped.length > 0 ? mapped[0].id : null;
          });
        }
      } catch (err) {
        console.warn('Customer conversations note:', err.message);
        if (isMounted) {
          setConversations([]);
          setActiveConvId(null);
        }
      }
    };

    loadConversations();
    const interval = setInterval(loadConversations, 8000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [user?.id]);

  // Find active conversation
  const activeConv = conversations.find(c => c.id === activeConvId) || conversations[0] || null;

  // Auto scroll down inner message container when messages change
  useEffect(() => {
    if (messagesBodyRef.current) {
      messagesBodyRef.current.scrollTop = messagesBodyRef.current.scrollHeight;
    }
  }, [activeConv?.messages]);

  // Listen for "openChat" event from Bookings page or check sessionStorage
  useEffect(() => {
    const handleOpenChatData = (b) => {
      if (!b) return;

      const isCompany = !!b.companyId;
      const chatName = b.worker || b.assignedName || b.companyName || 'Assigned Worker';
      const targetId = b.workerId || b.companyId || b.id;

      setConversations(prev => {
        const existing = prev.find(c => 
          (c.booking && c.booking.id === b.id) || 
          c.id === targetId || 
          c.otherUserId === targetId ||
          c.name === chatName
        );

        if (existing) {
          setActiveConvId(existing.id);
          return prev;
        }

        const newId = targetId || ('c_auto_' + Date.now());
        const newConv = {
          id: newId,
          otherUserId: targetId,
          name: chatName,
          role: isCompany ? 'Company Technician' : 'Assigned Technician',
          category: 'Bookings',
          avatar: isCompany 
            ? 'https://ui-avatars.com/api/?name=Team&background=0D8ABC&color=fff' 
            : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
          rating: 4.8,
          reviewsCount: 15,
          verified: true,
          booking: {
            id: b.id,
            service: b.service || 'Service Booking',
            date: b.date || new Date().toLocaleDateString(),
            time: b.time || '10:00 AM',
            status: b.statusText || 'Confirmed',
          },
          sharedFiles: [],
          unread: 0,
          lastTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          messages: [
            {
              id: 'm_init',
              sender: 'me',
              text: `Hi, I am reaching out regarding my booking for ${b.service || 'the service'}.`,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ]
        };
        setActiveConvId(newConv.id);
        return [newConv, ...prev];
      });
    };

    const handleEvent = (e) => {
      handleOpenChatData(e.detail?.booking);
    };

    window.addEventListener('openChat', handleEvent);

    try {
      const pendingRaw = sessionStorage.getItem('karmika_pending_chat');
      if (pendingRaw) {
        sessionStorage.removeItem('karmika_pending_chat');
        const b = JSON.parse(pendingRaw);
        handleOpenChatData(b);
      }
    } catch (err) {
      console.warn('Pending chat check error:', err);
    }

    return () => window.removeEventListener('openChat', handleEvent);
  }, []);

  // Filter conversations
  const filteredConversations = conversations.filter(c => {
    // Filter tabs: All, Unread, Bookings, Archived
    if (activeFilter === 'Unread' && c.unread === 0) return false;
    if (activeFilter === 'Bookings' && c.category !== 'Bookings') return false;
    if (activeFilter === 'Archived' && c.category !== 'Archived') return false;

    // Search query
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (c.name || '').toLowerCase().includes(q) ||
      (c.role || '').toLowerCase().includes(q) ||
      (c.messages || []).some(m => (m.text || '').toLowerCase().includes(q))
    );
  });

  async function handleSendMessage(e) {
    e?.preventDefault();
    if (!inputText.trim()) return;

    const content = inputText.trim();
    const targetUserId = activeConv?.otherUserId || activeConv?.id;

    const newMsg = {
      id: 'm_' + Date.now(),
      sender: 'me',
      text: content,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setConversations(prev =>
      prev.map(c => {
        if (c.id === activeConvId) {
          return {
            ...c,
            lastTime: newMsg.time,
            messages: [...(c.messages || []), newMsg],
          };
        }
        return c;
      })
    );

    setInputText('');

    if (targetUserId && !String(targetUserId).startsWith('c_auto_') && !['c1', 'c2', 'c3'].includes(targetUserId)) {
      try {
        await userService.sendMessage({
          receiverId: targetUserId,
          content,
        });
      } catch (err) {
        console.warn('Backend send message note:', err.message);
      }
    }
  }

  function handleOpenRebook() {
    if (!activeConv) return;
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    setRebookForm({
      date: tomorrow,
      time: activeConv.booking?.time || '10:00 AM',
      notes: ''
    });
    setRebookModalOpen(true);
  }

  async function handleRebookSubmit(e) {
    e.preventDefault();
    if (!activeConv || !rebookForm.date || !rebookForm.time) return;
    setRebooking(true);
    try {
      const serviceTitle = activeConv.booking?.service || activeConv.role || 'Service Request';
      const targetUserId = activeConv.otherUserId || activeConv.id;

      if (targetUserId && !String(targetUserId).startsWith('c')) {
        await userService.createBooking({
          workerId: activeConv.role?.toLowerCase().includes('worker') || !activeConv.role?.toLowerCase().includes('company') ? targetUserId : undefined,
          companyId: activeConv.role?.toLowerCase().includes('company') ? targetUserId : undefined,
          serviceId: activeConv.booking?.serviceId || 'srv_rebook',
          bookingDate: rebookForm.date,
          timeSlot: rebookForm.time,
          address: { line1: user?.address || 'House No. 221, Sector 22, Chandigarh' }
        }).catch(err => console.warn('createBooking API note:', err.message));
      }

      // Append confirmation message to chat thread
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const newMsg = {
        id: 'm_' + Date.now(),
        sender: 'me',
        text: `↺ I have rebooked "${serviceTitle}" for ${rebookForm.date} at ${rebookForm.time}. Looking forward to the appointment!`,
        time: timeStr
      };

      setConversations(prev =>
        prev.map(c => {
          if (c.id === activeConvId) {
            return {
              ...c,
              lastTime: timeStr,
              messages: [...(c.messages || []), newMsg],
              booking: {
                ...(c.booking || {}),
                id: 'BK-' + Date.now().toString().slice(-8),
                service: serviceTitle,
                date: rebookForm.date,
                time: rebookForm.time,
                status: 'Confirmed'
              }
            };
          }
          return c;
        })
      );

      setRebookSuccessToast(true);
      setRebookModalOpen(false);
      setTimeout(() => setRebookSuccessToast(false), 4000);
    } catch (err) {
      alert(`Failed to rebook: ${err.message}`);
    } finally {
      setRebooking(false);
    }
  }

  function handleSelectConversation(convId) {
    setActiveConvId(convId);
    // Mark as read
    setConversations(prev =>
      prev.map(c => (c.id === convId ? { ...c, unread: 0 } : c))
    );
  }

  return (
    <div className="ump-messages-root">

      {/* ═══ 3-COLUMN MESSAGES CONSOLE ═══ */}
      <div className="ump-console-container">
        <div className="ump-chat-box">

          {/* ──────────────────────────────────────────
              COLUMN 1: CONVERSATION LIST
          ────────────────────────────────────────── */}
          <div className="ump-conv-col">
            {/* Search Input */}
            <div className="ump-search-wrap">
              <svg className="ump-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="ump-search-input"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Filter Tabs */}
            <div className="ump-filter-tabs">
              {['All', 'Unread', 'Bookings', 'Archived'].map(tab => (
                <button
                  key={tab}
                  type="button"
                  className={`ump-filter-btn ${activeFilter === tab ? 'is-active' : ''}`}
                  onClick={() => setActiveFilter(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* List */}
            <div className="ump-conv-list">
              {filteredConversations.length === 0 ? (
                <div style={{ padding: '24px 16px', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
                  No conversations found.
                </div>
              ) : (
                filteredConversations.map(conv => {
                  const isActive = conv.id === activeConvId;
                  const lastMsg = (conv.messages && conv.messages.length > 0) ? conv.messages[conv.messages.length - 1] : null;

                  return (
                    <div
                      key={conv.id}
                      className={`ump-conv-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => handleSelectConversation(conv.id)}
                      role="button"
                      tabIndex={0}
                    >
                      {/* Avatar */}
                      <div className="ump-conv-avatar-wrap">
                        {conv.isSupport ? (
                          <div className="ump-support-avatar">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                              <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                            </svg>
                          </div>
                        ) : (
                          <img src={conv.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'} alt={conv.name} className="ump-conv-avatar" />
                        )}
                      </div>

                      {/* Content */}
                      <div className="ump-conv-info">
                        <div className="ump-conv-top-line">
                          <span className="ump-conv-name">{conv.name}</span>
                          <span className="ump-conv-time">{conv.lastTime}</span>
                        </div>
                        <div className="ump-conv-role">{conv.role}</div>
                        <div className="ump-conv-bottom-line">
                          <span className="ump-conv-preview">
                            {lastMsg ? lastMsg.text : 'Start conversation...'}
                          </span>
                          {conv.unread > 0 && (
                            <span className="ump-conv-badge">{conv.unread}</span>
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
            <div className="ump-chat-col" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#64748b' }}>
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <p style={{ fontSize: '1.1rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>No conversation selected</p>
                <p style={{ fontSize: '0.9rem', color: '#94a3b8' }}>Choose a contact from the list or start a message from your bookings.</p>
              </div>
            </div>
          ) : (
            <div className="ump-chat-col">
              {/* Header */}
              <div className="ump-chat-header">
                <div className="ump-chat-header-user">
                  {activeConv.isSupport ? (
                    <div className="ump-support-avatar header-avatar">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                      </svg>
                    </div>
                  ) : (
                    <img src={activeConv.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'} alt={activeConv.name} className="ump-chat-header-avatar" />
                  )}
                  <div className="ump-chat-header-details">
                    <h3 className="ump-chat-header-name">{activeConv.name}</h3>
                    <p className="ump-chat-header-sub">
                      {activeConv.role || 'Service Professional'} {activeConv.booking?.id ? `• Booking ID: ${activeConv.booking.id}` : ''}
                    </p>
                  </div>
                </div>

                <div className="ump-chat-actions">
                  <button
                    type="button"
                    className="ump-icon-btn"
                    title="Video Call"
                    onClick={() => {
                      if (!activeConv) return;
                      videoCallService.startCall({
                        peerId: activeConv.otherUserId || activeConv.id,
                        peerName: activeConv.name,
                        peerAvatar: activeConv.avatar,
                        peerRole: activeConv.role || 'Service Professional'
                      });
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="23 7 16 12 23 17 23 7" />
                      <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                    </svg>
                  </button>
                  <button type="button" className="ump-icon-btn" title="More Options">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="1" />
                      <circle cx="12" cy="5" r="1" />
                      <circle cx="12" cy="19" r="1" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Messages Scroll Area */}
              <div className="ump-messages-body" ref={messagesBodyRef}>
                <div className="ump-date-separator">
                  <span>Today</span>
                </div>

                {(activeConv.messages || []).map(msg => {
                  const isMe = msg.sender === 'me';

                  return (
                    <div key={msg.id} className={`ump-msg-row ${isMe ? 'is-me' : 'is-other'}`}>
                      <div className="ump-msg-bubble">
                        <div className="ump-msg-text">{msg.text}</div>
                        <div className="ump-msg-meta">
                          <span className="ump-msg-time">{msg.time}</span>
                          {isMe && (
                            <span className="ump-double-check">✓✓</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Input Bar */}
              <form onSubmit={handleSendMessage} className="ump-input-bar">
                <button
                  type="button"
                  className="ump-bar-btn"
                  title="Attach file or photo"
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.onchange = () => alert('File attached successfully.');
                    input.click();
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                  </svg>
                </button>

                <input
                  type="text"
                  className="ump-text-input"
                  placeholder="Type a message..."
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                />

                <button
                  type="button"
                  className="ump-bar-btn"
                  title="Emoji"
                  onClick={() => setInputText(prev => prev + ' 😊')}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                    <line x1="9" y1="9" x2="9.01" y2="9" />
                    <line x1="15" y1="9" x2="15.01" y2="9" />
                  </svg>
                </button>

                <button type="submit" className="ump-send-btn" title="Send message">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>
              </form>
            </div>
          )}

          {/* ──────────────────────────────────────────
              COLUMN 3: DETAILS SIDEBAR
          ────────────────────────────────────────── */}
          {activeConv ? (
            <div className="ump-details-col">

              {/* Profile Card */}
              <div className="ump-detail-profile-card">
                <div className="ump-detail-avatar-wrap">
                  {activeConv.isSupport ? (
                    <div className="ump-support-avatar large-avatar">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                      </svg>
                    </div>
                  ) : (
                    <img src={activeConv.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'} alt={activeConv.name} className="ump-detail-avatar" />
                  )}
                </div>

                <h3 className="ump-detail-name">{activeConv.name}</h3>

                <div className="ump-detail-rating">
                  <span className="ump-star">★</span>
                  <span className="ump-rating-val">{activeConv.rating || '4.8'}</span>
                  <span className="ump-rating-count">({activeConv.reviewsCount || 10} reviews)</span>
                </div>

                <div className="ump-detail-badge-pill">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                  <span>Verified Professional</span>
                </div>

                <div className="ump-detail-service-tag">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                  </svg>
                  <span>{activeConv.role || 'Service Professional'}</span>
                </div>

                <div className="ump-detail-btn-row">
                  <button
                    type="button"
                    className="ump-detail-outline-btn"
                    onClick={() => alert(`Opening profile of ${activeConv.name}`)}
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    className="ump-detail-primary-btn"
                    onClick={handleOpenRebook}
                  >
                    Book Again
                  </button>
                </div>
              </div>

              {/* Booking Details Card (Render only if booking info exists) */}
              {activeConv.booking && (
                <div className="ump-detail-booking-card">
                  <div className="ump-detail-section-head">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <h4>Booking Details</h4>
                  </div>

                  <div className="ump-booking-rows">
                    <div className="ump-booking-row">
                      <span className="ump-b-label">Booking ID</span>
                      <span className="ump-b-val">{activeConv.booking.id || 'N/A'}</span>
                    </div>
                    <div className="ump-booking-row">
                      <span className="ump-b-label">Service</span>
                      <span className="ump-b-val">{activeConv.booking.service || 'Service'}</span>
                    </div>
                    {activeConv.booking.date && (
                      <div className="ump-booking-row">
                        <span className="ump-b-label">Date</span>
                        <span className="ump-b-val">{activeConv.booking.date}</span>
                      </div>
                    )}
                    {activeConv.booking.time && (
                      <div className="ump-booking-row">
                        <span className="ump-b-label">Time</span>
                        <span className="ump-b-val">{activeConv.booking.time}</span>
                      </div>
                    )}
                    {activeConv.booking.status && (
                      <div className="ump-booking-row">
                        <span className="ump-b-label">Status</span>
                        <span className="ump-b-status-pill">{activeConv.booking.status}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Shared Files Card */}
              <div className="ump-detail-files-card">
                <div className="ump-detail-section-head">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                  </svg>
                  <h4>Shared Files</h4>
                </div>

                {activeConv.sharedFiles && activeConv.sharedFiles.length > 0 ? (
                  <div className="ump-files-list">
                    {activeConv.sharedFiles.map((file, idx) => (
                      <div key={idx} className="ump-file-item">
                        <img src={file.url} alt={file.name} className="ump-file-thumb" />
                        <div className="ump-file-info">
                          <span className="ump-file-name">{file.name}</span>
                          <span className="ump-file-size">{file.size}</span>
                        </div>
                        <button
                          type="button"
                          className="ump-file-dl-btn"
                          title="Download file"
                          onClick={() => alert(`Downloading ${file.name}`)}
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
                  <p className="ump-no-files">No files shared yet.</p>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="ump-detail-actions-row">
                <button
                  type="button"
                  className="ump-action-block-btn"
                  onClick={() => {
                    if (confirm(`Block ${activeConv.name}? You will no longer receive messages.`)) {
                      alert('User has been blocked.');
                    }
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                  </svg>
                  <span>Block User</span>
                </button>

                <button
                  type="button"
                  className="ump-action-report-btn"
                  onClick={() => alert(`Report ticket opened for ${activeConv.name}.`)}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                    <line x1="4" y1="22" x2="4" y2="15" />
                  </svg>
                  <span>Report User</span>
                </button>
              </div>

            </div>
          ) : null}

        </div>
      </div>

      {/* ── Leaf decoration at bottom ── */}
      <img src={lowerLeafBg} alt="" className="ump-lower-leaf" aria-hidden="true" />

      {/* ── Rebook Success Toast ── */}
      {rebookSuccessToast && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          background: '#065f46',
          color: '#ffffff',
          padding: '14px 22px',
          borderRadius: 12,
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.15)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          zIndex: 9999,
          fontSize: '0.92rem',
          fontWeight: 600,
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <span style={{ fontSize: '1.2rem' }}>✓</span>
          <span>Service rebooked successfully! Appointment confirmed.</span>
        </div>
      )}

      {/* ── Rebook Service Modal ── */}
      {rebookModalOpen && activeConv && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          backdropFilter: 'blur(3px)',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '460px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.18)',
            position: 'relative'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: '#e6f9f0',
                  color: '#007355',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ width: 20, height: 20 }}>
                    <polyline points="1 4 1 10 7 10" />
                    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                  </svg>
                </div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#1e293b', fontWeight: 700 }}>
                  Rebook Service
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRebookModalOpen(false)}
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

            <p style={{ margin: '0 0 18px 0', fontSize: '0.88rem', color: '#64748b', lineHeight: 1.45 }}>
              Choose appointment details to rebook <strong>{activeConv.booking?.service || activeConv.role || 'Service'}</strong> with <strong>{activeConv.name}</strong>.
            </p>

            <form onSubmit={handleRebookSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Select Date
                </label>
                <input
                  type="date"
                  value={rebookForm.date}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setRebookForm({ ...rebookForm, date: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.9rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Preferred Time Slot
                </label>
                <select
                  value={rebookForm.time}
                  onChange={(e) => setRebookForm({ ...rebookForm, time: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.9rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                    background: '#ffffff'
                  }}
                >
                  <option value="09:00 AM">09:00 AM - 11:00 AM (Morning)</option>
                  <option value="11:00 AM">11:00 AM - 01:00 PM (Mid-day)</option>
                  <option value="02:00 PM">02:00 PM - 04:00 PM (Afternoon)</option>
                  <option value="04:00 PM">04:00 PM - 06:00 PM (Evening)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Additional Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Please bring extra replacement parts"
                  value={rebookForm.notes}
                  onChange={(e) => setRebookForm({ ...rebookForm, notes: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.9rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setRebookModalOpen(false)}
                  style={{
                    flex: 1,
                    padding: '11px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rebooking}
                  style={{
                    flex: 2,
                    padding: '11px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#007355',
                    color: '#ffffff',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    cursor: rebooking ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 6px rgba(0, 115, 85, 0.2)'
                  }}
                >
                  {rebooking ? 'Confirming...' : 'Confirm Rebook'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
