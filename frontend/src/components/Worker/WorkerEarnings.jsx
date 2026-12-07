import React, { useState, useEffect } from 'react';
import './WorkerEarnings.css';
import { workerService } from '../../services/workerService';

/* ─────────────────────────────────────────────────────────
   Tiny SVG Line-Chart — pure CSS / SVG, no library needed
   ───────────────────────────────────────────────────────── */
function EarningsLineChart({ data, filter }) {
  const W = 560, H = 180, PAD = 36;
  const vals = data.map(d => d.val);
  const maxVal = Math.max(...vals);
  const minVal = 0;
  const range = maxVal - minVal || 1;

  const toX = (i) => PAD + (i / (vals.length - 1)) * (W - PAD * 2);
  const toY = (v) => PAD + (1 - (v - minVal) / range) * (H - PAD * 2);

  const points = vals.map((v, i) => `${toX(i)},${toY(v)}`).join(' ');
  const areaClose = `${toX(vals.length - 1)},${H - PAD} ${toX(0)},${H - PAD}`;

  // Y-axis labels
  const yTicks = [0, Math.round(maxVal * 0.5), maxVal];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="earnings-svg-chart" preserveAspectRatio="none">
      <defs>
        <linearGradient id="earnGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#00875a" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#00875a" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {/* Grid lines */}
      {yTicks.map((t, i) => {
        const y = toY(t);
        return (
          <g key={i}>
            <line x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="#e2e8f0" strokeWidth="1" strokeDasharray="4 4" />
            <text x={PAD - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
              ₹{t >= 1000 ? `${(t / 1000).toFixed(0)}k` : t}
            </text>
          </g>
        );
      })}

      {/* X-axis date labels */}
      {data.map((d, i) => (
        (i % Math.ceil(data.length / 6) === 0 || i === data.length - 1) && (
          <text key={i} x={toX(i)} y={H - 4} textAnchor="middle" fontSize="10" fill="#94a3b8">
            {d.label}
          </text>
        )
      ))}

      {/* Area fill */}
      <polygon
        points={`${points} ${areaClose}`}
        fill="url(#earnGrad)"
      />

      {/* Line */}
      <polyline
        points={points}
        fill="none"
        stroke="#00875a"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Data points */}
      {vals.map((v, i) => (
        <circle
          key={i}
          cx={toX(i)}
          cy={toY(v)}
          r="4"
          fill="#00875a"
          stroke="#ffffff"
          strokeWidth="2"
          className="chart-dot"
        />
      ))}
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────
   Donut Chart — pure SVG
   ───────────────────────────────────────────────────────── */
function DonutChart({ segments }) {
  const R = 52, CX = 70, CY = 70, STROKE = 20;
  const circ = 2 * Math.PI * R;
  let cumPct = 0;

  return (
    <svg viewBox="0 0 140 140" className="donut-svg">
      {segments.map((seg, i) => {
        const dash = (seg.pct / 100) * circ;
        const gap = circ - dash;
        const offset = circ * (1 - cumPct / 100);
        cumPct += seg.pct;
        return (
          <circle
            key={i}
            cx={CX} cy={CY} r={R}
            fill="none"
            stroke={seg.color}
            strokeWidth={STROKE}
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={offset}
            strokeLinecap="butt"
            style={{ transform: 'rotate(-90deg)', transformOrigin: `${CX}px ${CY}px`, transition: 'stroke-dasharray 0.6s ease' }}
          />
        );
      })}
      {/* Center label */}
      <text x={CX} y={CY - 6} textAnchor="middle" fontSize="14" fontWeight="800" fill="#0f172a">₹ {segments.reduce((sum, seg) => sum + (seg.val || 0), 0).toLocaleString()}</text>
      <text x={CX} y={CY + 10} textAnchor="middle" fontSize="9" fill="#64748b">Total</text>
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────
   Main Component
   ───────────────────────────────────────────────────────── */
export default function WorkerEarnings({ onNavigate, currentUser }) {
  const [chartFilter, setChartFilter] = useState('This Month');
  const [filterOpen, setFilterOpen] = useState(false);
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [withdrawAmt, setWithdrawAmt] = useState('');
  const [toast, setToast] = useState(null);
  const [liveEarnings, setLiveEarnings] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const [completedJobsList, setCompletedJobsList] = useState([]);

  useEffect(() => {
    let isMounted = true;
    const fetchEarningsData = async () => {
      const token = workerService.getToken();
      if (!token) return;

      try {
        const [earnRes, withdrawRes, histRes] = await Promise.allSettled([
          workerService.getEarnings(),
          workerService.getWithdrawals(),
          workerService.getPaymentHistory(),
        ]);

        if (isMounted && earnRes.status === 'fulfilled' && earnRes.value) {
          setLiveEarnings(earnRes.value);
        }
        if (isMounted && histRes.status === 'fulfilled' && histRes.value?.jobEarnings) {
          setCompletedJobsList(histRes.value.jobEarnings);
        }
      } catch (err) {
        console.warn('Earnings sync note:', err.message);
      }
    };

    fetchEarningsData();
    return () => { isMounted = false; };
  }, [currentUser]);

  /* ── Dynamic Chart datasets from live completed bookings ── */
  const chartData = React.useMemo(() => {
    const now = new Date();
    const currYear = now.getFullYear();
    const currMonth = now.getMonth();

    // 1. This Week (Mon - Sun of current week)
    const weekLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const thisWeek = weekLabels.map((dayName, idx) => {
      const d = new Date(now);
      const currentDay = d.getDay();
      const distance = (idx + 1) - (currentDay === 0 ? 7 : currentDay);
      d.setDate(d.getDate() + distance);
      const dateStr = d.toISOString().split('T')[0];
      const sum = completedJobsList
        .filter(j => j.date === dateStr || (j.bookingDate && j.bookingDate === dateStr))
        .reduce((acc, j) => acc + (j.amount || j.totalAmount || 0), 0);
      return { label: dayName, val: sum };
    });

    // 2. This Month (Sampled progression of current month)
    const daysInMonth = new Date(currYear, currMonth + 1, 0).getDate();
    const monthShort = now.toLocaleString('en-GB', { month: 'short' });
    const sampleDays = [1, 5, 10, 15, 20, 25, daysInMonth];
    const thisMonth = sampleDays.map(dayNum => {
      const dateStr = `${currYear}-${String(currMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const sum = completedJobsList
        .filter(j => {
          const jd = j.date || j.bookingDate;
          return jd && jd === dateStr;
        })
        .reduce((acc, j) => acc + (j.amount || j.totalAmount || 0), 0);
      return { label: `${dayNum} ${monthShort}`, val: sum };
    });

    // 3. Last Month
    const prevMonthDate = new Date(currYear, currMonth - 1, 1);
    const prevYear = prevMonthDate.getFullYear();
    const prevMonth = prevMonthDate.getMonth();
    const prevDaysInMonth = new Date(prevYear, prevMonth + 1, 0).getDate();
    const prevMonthShort = prevMonthDate.toLocaleString('en-GB', { month: 'short' });
    const lastMonth = sampleDays.map(dayNum => {
      const validDay = Math.min(dayNum, prevDaysInMonth);
      const dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(validDay).padStart(2, '0')}`;
      const sum = completedJobsList
        .filter(j => {
          const jd = j.date || j.bookingDate;
          return jd && jd === dateStr;
        })
        .reduce((acc, j) => acc + (j.amount || j.totalAmount || 0), 0);
      return { label: `${validDay} ${prevMonthShort}`, val: sum };
    });

    // 4. This Year
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const thisYear = monthNames.map((mName, mIdx) => {
      const prefix = `${currYear}-${String(mIdx + 1).padStart(2, '0')}`;
      const sum = completedJobsList
        .filter(j => {
          const jd = j.date || j.bookingDate;
          return jd && jd.startsWith(prefix);
        })
        .reduce((acc, j) => acc + (j.amount || j.totalAmount || 0), 0);
      return { label: mName, val: sum };
    });

    return {
      'This Month': thisMonth,
      'Last Month': lastMonth,
      'This Week': thisWeek,
      'This Year': thisYear,
    };
  }, [completedJobsList]);

  /* ── Stat cards ── */
  const statCards = [
    {
      id: 'total',
      label: 'Total Earnings',
      value: liveEarnings?.currentEarnings != null ? `₹ ${liveEarnings.currentEarnings.toLocaleString()}` : '₹ 0',
      sub: 'All time',
      trend: liveEarnings?.monthlyEarnings != null ? `₹ ${liveEarnings.monthlyEarnings.toLocaleString()}` : '₹ 0',
      trendUp: true,
      trendSub: 'earned this month',
      color: 'green',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      ),
    },
    {
      id: 'pending',
      label: 'Pending Amount',
      value: liveEarnings?.pendingAmount != null ? `₹ ${liveEarnings.pendingAmount.toLocaleString()}` : '₹ 0',
      sub: 'From active/assigned jobs',
      trend: null,
      color: 'orange',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
    {
      id: 'jobs',
      label: 'Completed Jobs',
      value: liveEarnings?.completedJobsCount ?? '0',
      sub: 'All time',
      trend: null,
      color: 'blue',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      ),
    },
    {
      id: 'withdrawn',
      label: 'Withdrawn',
      value: liveEarnings?.totalWithdrawn != null ? `₹ ${liveEarnings.totalWithdrawn.toLocaleString()}` : '₹ 0',
      sub: 'Total payouts',
      trend: liveEarnings?.pendingWithdrawalAmount ? `₹ ${liveEarnings.pendingWithdrawalAmount.toLocaleString()}` : null,
      trendUp: true,
      trendSub: liveEarnings?.pendingWithdrawalAmount ? 'pending payout' : '',
      color: 'purple',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="1" x2="12" y2="23" />
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      ),
    },
  ];

  /* ── Transactions ── */
  const transactions = liveEarnings?.recentEarnings?.map((job) => ({
    id: job.id,
    date: new Date(job.bookingDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: '',
    type: 'Job Payment',
    desc: job.serviceTitle,
    amount: `+₹ ${job.totalAmount?.toLocaleString() || '0'}`,
    status: 'Completed',
    typeColor: 'green'
  })) || [];

  /* ── Donut segments ── */
  const currentTotal = liveEarnings?.currentEarnings || 1;
  const donutSegments = [
    { label: 'Monthly Earnings', pct: liveEarnings ? (liveEarnings.monthlyEarnings / currentTotal) * 100 : 70, color: '#0ea5e9', val: liveEarnings?.monthlyEarnings || 0, amount: `₹ ${liveEarnings?.monthlyEarnings?.toLocaleString() || '0'}` },
    { label: 'Total Withdrawn', pct: liveEarnings ? (liveEarnings.totalWithdrawn / currentTotal) * 100 : 20, color: '#8b5cf6', val: liveEarnings?.totalWithdrawn || 0, amount: `₹ ${liveEarnings?.totalWithdrawn?.toLocaleString() || '0'}` },
    { label: 'Pending Amount', pct: liveEarnings ? (liveEarnings.pendingAmount / currentTotal) * 100 : 10, color: '#f59e0b', val: liveEarnings?.pendingAmount || 0, amount: `₹ ${liveEarnings?.pendingAmount?.toLocaleString() || '0'}` },
  ];

  /* ── Quick Actions ── */
  const quickActions = [
    {
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00875a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="1" x2="12" y2="23" />
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      ),
      title: 'Withdraw Earnings',
      sub: 'Transfer your available balance',
      action: () => setWithdrawModal(true),
    },
    {
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      ),
      title: 'View Payment History',
      sub: 'Check all past transactions',
      action: () => onNavigate('/worker/payment-history'),
    },
    {
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      ),
      title: 'Earnings Report',
      sub: 'Download monthly report',
      action: () => showToast('Downloading earnings report PDF…', 'info'),
    },
  ];

  const filterOptions = ['This Month', 'Last Month', 'This Week', 'This Year'];

  const handleWithdraw = async (e) => {
    e.preventDefault();
    const amount = Number(withdrawAmt);
    const maxBalance = liveEarnings?.availableBalance ?? 0;

    if (!withdrawAmt || isNaN(amount) || amount <= 0) {
      showToast('Please enter a valid amount.', 'error');
      return;
    }
    if (amount > maxBalance) {
      showToast(`Amount exceeds available balance of ₹ ${maxBalance.toLocaleString()}.`, 'error');
      return;
    }
    setWithdrawModal(false);
    setWithdrawAmt('');

    if (workerService.getToken()) {
      try {
        await workerService.requestWithdrawal({
          amount,
          payoutMethod: 'upi',
          payoutDetails: { upiId: 'worker@okaxis' },
        });
        showToast(`₹ ${amount.toLocaleString('en-IN')} withdrawal requested! Transferred to payout queue.`);
        setLiveEarnings(prev => prev ? ({ ...prev, availableBalance: Math.max(0, prev.availableBalance - amount) }) : prev);
      } catch (err) {
        showToast(err.message || 'Withdrawal request failed.', 'error');
      }
    } else {
      showToast(`₹ ${amount.toLocaleString('en-IN')} withdrawal initiated successfully!`);
    }
  };

  return (
    <div className="earnings-page-wrap">

      {/* ── TOAST ── */}
      {toast && (
        <div className={`earnings-toast ${toast.type}`}>
          {toast.type === 'success' && <span className="toast-check">✓</span>}
          {toast.type === 'error' && <span className="toast-check err">✕</span>}
          {toast.type === 'info' && <span className="toast-check inf">↓</span>}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ══════════════════════════════════════
          LEFT + RIGHT TWO-COLUMN GRID
      ══════════════════════════════════════ */}
      <div className="earnings-main-grid">

        {/* ── LEFT COLUMN ── */}
        <div className="earnings-left-col">

          {/* ── 1. BANNER CARD ── */}
          <div className="earn-banner-card">
            <div className="earn-banner-icon-box">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
            <div className="earn-banner-text">
              <h1 className="earn-banner-title">Earnings</h1>
              <p className="earn-banner-sub">Track your earnings, view payment history and manage your funds.</p>
            </div>
            <div className="earn-banner-tagline">
              <span className="earn-tagline-script">Your Hard Work</span>
              <span className="earn-tagline-bold">Pays Off!</span>
            </div>
            <div className="earn-banner-worker-img">
              {currentUser?.profilePictureUrl || currentUser?.avatarUrl ? (
                <img 
                  src={currentUser.profilePictureUrl || currentUser.avatarUrl} 
                  alt={currentUser?.name || "Worker"} 
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <div className="earn-worker-avatar-initials">
                  {(currentUser?.name?.trim()?.[0] || 'W').toUpperCase()}
                </div>
              )}
            </div>
          </div>

          {/* ── 2. FOUR STAT CARDS ── */}
          <div className="earn-stats-row">
            {statCards.map((card) => (
              <div key={card.id} className="earn-stat-card">
                <div className="earn-stat-top">
                  <div className={`earn-stat-icon ${card.color}`}>{card.icon}</div>
                  <span className="earn-stat-label">{card.label}</span>
                </div>
                <div className="earn-stat-value">{card.value}</div>
                <div className="earn-stat-bottom">
                  <span className="earn-stat-sub">{card.sub}</span>
                  {card.trend && (
                    <span className={`earn-stat-trend ${card.trendUp ? 'up' : 'down'}`}>
                      {card.trendUp ? '↑' : '↓'} {card.trend}
                    </span>
                  )}
                </div>
                {card.trendSub && <span className="earn-stat-trend-sub">{card.trendSub}</span>}
              </div>
            ))}
          </div>

          {/* ── 3. CHART + WITHDRAW WIDGET ROW ── */}
          <div className="earn-chart-row">
            {/* Chart Card */}
            <div className="earn-chart-card">
              <div className="earn-chart-header">
                <h3 className="earn-section-title">Earnings Overview</h3>
                <div className="earn-filter-dropdown-wrap">
                  <button
                    type="button"
                    className="earn-filter-btn"
                    onClick={() => setFilterOpen(!filterOpen)}
                  >
                    {chartFilter}
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                  {filterOpen && (
                    <div className="earn-filter-menu">
                      {filterOptions.map(opt => (
                        <button
                          key={opt}
                          type="button"
                          className={`earn-filter-option ${chartFilter === opt ? 'active' : ''}`}
                          onClick={() => { setChartFilter(opt); setFilterOpen(false); }}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="earn-chart-body">
                <EarningsLineChart data={chartData[chartFilter]} filter={chartFilter} />
              </div>
            </div>

            {/* Withdraw CTA Widget */}
            <div className="earn-withdraw-widget">
              <div className="withdraw-icon-circle">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#00875a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
                <span className="withdraw-sparkle">✦</span>
              </div>
              <h3 className="withdraw-ready-title">Ready to Withdraw?</h3>
              <p className="withdraw-ready-sub">
                You have <strong>₹ {(liveEarnings?.availableBalance ?? 0).toLocaleString('en-IN')}</strong> available for withdrawal.
              </p>
              <button
                type="button"
                className="withdraw-cta-btn"
                onClick={() => setWithdrawModal(true)}
                disabled={(liveEarnings?.availableBalance ?? 0) <= 0}
                style={{
                  opacity: (liveEarnings?.availableBalance ?? 0) <= 0 ? 0.6 : 1,
                  cursor: (liveEarnings?.availableBalance ?? 0) <= 0 ? 'not-allowed' : 'pointer'
                }}
              >
                Withdraw Earnings
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
              <button
                type="button"
                className="withdraw-history-link"
                onClick={() => onNavigate('/worker/payment-history')}
              >
                View Withdrawal History
              </button>
            </div>
          </div>

          {/* ── 4. RECENT TRANSACTIONS TABLE ── */}
          <div className="earn-transactions-card">
            <div className="earn-table-header">
              <h3 className="earn-section-title">Recent Transactions</h3>
              <button
                type="button"
                className="earn-view-all-btn"
                onClick={() => onNavigate('/worker/payment-history')}
              >
                View All →
              </button>
            </div>

            <div className="earn-table-wrap">
              <table className="earn-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="earn-table-row">
                      <td className="tx-date-cell">
                        <span className="tx-date">{tx.date}</span>
                        <span className="tx-time">{tx.time}</span>
                      </td>
                      <td>
                        <div className="tx-type-badge-wrap">
                          <span className={`tx-type-dot ${tx.typeColor}`}></span>
                          <span className="tx-type-label">{tx.type}</span>
                        </div>
                      </td>
                      <td className="tx-desc">{tx.desc}</td>
                      <td className={`tx-amount ${tx.amount.startsWith('+') ? 'positive' : 'negative'}`}>
                        {tx.amount}
                      </td>
                      <td>
                        <span className={`tx-status-pill ${tx.status.toLowerCase()}`}>
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="earnings-right-col">

          {/* ── WIDGET 1: EARNINGS BREAKDOWN (DONUT) ── */}
          <div className="earn-widget-card">
            <h3 className="earn-widget-title">Earnings Breakdown</h3>
            <div className="earn-donut-section">
              <DonutChart segments={donutSegments} />
              <div className="donut-legend">
                {donutSegments.map((seg, i) => (
                  <div key={i} className="donut-legend-item">
                    <div className="legend-left">
                      <span className="legend-dot" style={{ backgroundColor: seg.color }}></span>
                      <span className="legend-label">{seg.label}</span>
                    </div>
                    <div className="legend-right">
                      <span className="legend-pct">{seg.pct}%</span>
                      <span className="legend-amt">{seg.amount}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── WIDGET 2: QUICK ACTIONS ── */}
          <div className="earn-widget-card">
            <h3 className="earn-widget-title">Quick Actions</h3>
            <div className="quick-actions-list">
              {quickActions.map((qa, i) => (
                <button key={i} type="button" className="qa-item-btn" onClick={qa.action}>
                  <div className="qa-icon-box">{qa.icon}</div>
                  <div className="qa-text-col">
                    <span className="qa-title">{qa.title}</span>
                    <span className="qa-sub">{qa.sub}</span>
                  </div>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.5">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          {/* ── WIDGET 3: MOTIVATION BANNER ── */}
          <div className="earn-motivation-card">
            <div className="motivation-icon">🌱</div>
            <div className="motivation-text">
              <h4>More Jobs = More Earnings</h4>
              <p>Keep up the great work! Your skills create value.</p>
            </div>
          </div>

          {/* ── WIDGET 4: PAYMENT METHODS ── */}
          <div className="earn-widget-card">
            <h3 className="earn-widget-title">Payment Methods</h3>
            <div className="payment-method-item">
              <div className="pm-icon-box blue">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
              </div>
              <div className="pm-info">
                <span className="pm-name">Bank Transfer</span>
                <span className="pm-sub">HDFC Bank • **** 4321</span>
              </div>
              <span className="pm-primary-badge">Primary</span>
            </div>
            <button
              type="button"
              className="manage-pm-btn"
              onClick={() => onNavigate('/worker/settings')}
            >
              Manage Payment Methods →
            </button>
          </div>

        </div>
      </div>

      {/* ── WITHDRAW MODAL ── */}
      {withdrawModal && (
        <div className="earnings-modal-overlay" onClick={() => setWithdrawModal(false)}>
          <div className="earnings-modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Withdraw Earnings</h3>
              <button type="button" className="modal-close-x" onClick={() => setWithdrawModal(false)}>✕</button>
            </div>

            <div className="modal-balance-banner">
              <span className="mb-label">Available Balance</span>
              <span className="mb-value">₹ {(liveEarnings?.availableBalance ?? 0).toLocaleString('en-IN')}</span>
            </div>

            <form onSubmit={handleWithdraw} className="modal-form">
              <div className="modal-field">
                <label className="modal-label">Amount to Withdraw (₹)</label>
                <div className="modal-input-wrap">
                  <span className="modal-rupee">₹</span>
                  <input
                    type="number"
                    placeholder="Enter amount"
                    value={withdrawAmt}
                    onChange={e => setWithdrawAmt(e.target.value)}
                    className="modal-input"
                    min="1"
                    max={liveEarnings?.availableBalance ?? 0}
                  />
                </div>
                <span className="modal-hint">
                  {(liveEarnings?.availableBalance ?? 0) > 0 
                    ? `Available to withdraw: ₹ ${(liveEarnings?.availableBalance ?? 0).toLocaleString('en-IN')}` 
                    : 'No earned balance available to withdraw yet.'}
                </span>
              </div>

              <div className="modal-field">
                <label className="modal-label">Transfer To</label>
                <div className="modal-bank-row">
                  <div className="pm-icon-box blue sm">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                    </svg>
                  </div>
                  <div>
                    <span className="modal-bank-name">Linked Bank Account</span>
                    <span className="modal-bank-acc"> • UPI / Direct Transfer</span>
                  </div>
                  <span className="pm-primary-badge sm">Primary</span>
                </div>
              </div>

              {((liveEarnings?.availableBalance ?? 0) > 0) && (
                <div className="modal-quick-amounts">
                  {[0.25, 0.5, 0.75, 1.0].map(pct => {
                    const amt = Math.floor((liveEarnings?.availableBalance ?? 0) * pct);
                    return amt > 0 ? (
                      <button
                        key={pct}
                        type="button"
                        className={`quick-amt-chip ${withdrawAmt === String(amt) ? 'active' : ''}`}
                        onClick={() => setWithdrawAmt(String(amt))}
                      >
                        {pct === 1.0 ? 'All ' : ''}₹ {amt.toLocaleString('en-IN')}
                      </button>
                    ) : null;
                  })}
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="modal-cancel" onClick={() => setWithdrawModal(false)}>Cancel</button>
                <button type="submit" className="modal-confirm">Confirm Withdrawal</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
