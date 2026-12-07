import React, { useState, useEffect } from 'react';
import './WorkerPerformance.css';
import { workerService } from '../../services/workerService';

/* ─── Circular Gauge ─────────────────────────────────── */
function CircleGauge({ value, max = 100, color, size = 110 }) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(100, Math.max(0, value));
  const offset = circumference - (pct / max) * circumference;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="wp-gauge-svg">
      {/* Track */}
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#f1f5f9" strokeWidth="10" />
      {/* Fill */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 1s ease' }}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fill="#0f172a" fontSize="18" fontWeight="800">
        {pct}%
      </text>
    </svg>
  );
}

/* ─── Mini Bar Chart ─────────────────────────────────── */
function EarningsBarChart({ trend }) {
  if (!trend || trend.length === 0) {
    return <div className="wp-chart-empty">No earnings data yet</div>;
  }

  const sorted = [...trend].sort((a, b) => a.month.localeCompare(b.month)).slice(-6);
  const maxVal = Math.max(1, ...sorted.map((t) => t.earnings));

  const formatMonth = (ym) => {
    const [y, m] = ym.split('-');
    const d = new Date(parseInt(y), parseInt(m) - 1);
    return d.toLocaleString('en-IN', { month: 'short' });
  };

  return (
    <div className="wp-bar-chart">
      {sorted.map((t, i) => {
        const pct = (t.earnings / maxVal) * 100;
        return (
          <div key={t.month} className="wp-bar-col">
            <div className="wp-bar-tooltip">₹{t.earnings.toLocaleString('en-IN')}</div>
            <div className="wp-bar-outer">
              <div
                className="wp-bar-inner"
                style={{
                  height: `${pct}%`,
                  animationDelay: `${i * 0.08}s`,
                  background: `linear-gradient(to top, #059669, #34d399)`,
                }}
              />
            </div>
            <span className="wp-bar-label">{formatMonth(t.month)}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Main Page ──────────────────────────────────────── */
export default function WorkerPerformance({ currentUser, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reviewData, setReviewData] = useState(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [perf, rev] = await Promise.allSettled([
          workerService.getPerformance(),
          workerService.getReviews(),
        ]);
        if (mounted) {
          if (perf.status === 'fulfilled') setData(perf.value);
          if (rev.status === 'fulfilled') setReviewData(rev.value);
        }
      } catch (err) {
        console.warn('Failed to load performance:', err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  /* ─── helpers ─── */
  const d = data || {};
  const jobsCompleted   = d.jobsCompleted   ?? 0;
  const totalAssigned   = d.totalJobsAssigned ?? 0;
  const acceptanceRate  = d.acceptanceRate  ?? 100;
  const completionRate  = d.completionRate  ?? 100;
  const avgRating       = d.averageRating   ?? 0;
  const onTime          = d.onTimePerformance ?? 100;
  const satisfaction    = d.customerSatisfaction ?? 0;
  const trend           = d.earningsTrend   ?? [];

  const totalReviews    = reviewData?.totalReviews ?? 0;
  const breakdown       = reviewData?.breakdown    ?? {};
  const recentReviews   = (reviewData?.reviews ?? []).slice(0, 4);

  const ratingColor = (r) =>
    r >= 4.5 ? '#059669' : r >= 3.5 ? '#f59e0b' : '#ef4444';

  const gaugeColor = (v) =>
    v >= 90 ? '#059669' : v >= 70 ? '#f59e0b' : '#ef4444';

  const levelLabel = (v) =>
    v >= 95 ? 'Excellent' : v >= 80 ? 'Good' : v >= 60 ? 'Average' : 'Needs Work';

  return (
    <div className="wp-page">
      {/* Header */}
      <div className="wp-page-header">
        <div className="wp-header-left">
          <div className="wp-header-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6"  y1="20" x2="6"  y2="14" />
            </svg>
          </div>
          <div>
            <h1 className="wp-page-title">Performance Analytics</h1>
            <p className="wp-page-sub">Track your work metrics and continuous improvement</p>
          </div>
        </div>
        <button className="wp-back-btn" onClick={() => onNavigate('/worker/dashboard')}>
          ← Dashboard
        </button>
      </div>

      {loading ? (
        <div className="wp-loading">
          <div className="wp-spinner" />
          <p>Loading performance data…</p>
        </div>
      ) : (
        <>
          {/* ── Row 1: Top KPI cards ── */}
          <div className="wp-kpi-row">
            {[
              { label: 'Jobs Completed', value: jobsCompleted, icon: '✅', sub: `of ${totalAssigned} assigned`, color: '#059669' },
              { label: 'Avg Rating', value: `${avgRating.toFixed(1)} ★`, icon: '⭐', sub: `${totalReviews} reviews`, color: ratingColor(avgRating) },
              { label: 'Acceptance Rate', value: `${acceptanceRate}%`, icon: '📋', sub: levelLabel(acceptanceRate), color: gaugeColor(acceptanceRate) },
              { label: 'Completion Rate', value: `${completionRate}%`, icon: '🏁', sub: levelLabel(completionRate), color: gaugeColor(completionRate) },
              { label: 'On-Time Rate', value: `${onTime}%`, icon: '⏱️', sub: levelLabel(onTime), color: gaugeColor(onTime) },
              { label: 'Satisfaction', value: `${satisfaction}%`, icon: '😊', sub: levelLabel(satisfaction), color: gaugeColor(satisfaction) },
            ].map((kpi) => (
              <div key={kpi.label} className="wp-kpi-card">
                <div className="wp-kpi-icon">{kpi.icon}</div>
                <div className="wp-kpi-value" style={{ color: kpi.color }}>{kpi.value}</div>
                <div className="wp-kpi-label">{kpi.label}</div>
                <div className="wp-kpi-sub">{kpi.sub}</div>
              </div>
            ))}
          </div>

          {/* ── Row 2: Gauges + Earnings chart ── */}
          <div className="wp-mid-row">
            {/* Gauges card */}
            <div className="wp-card wp-gauges-card">
              <div className="wp-card-header">
                <h3 className="wp-card-title">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  Performance Gauges
                </h3>
                <span className="wp-card-badge">Live</span>
              </div>
              <div className="wp-gauges-grid">
                {[
                  { label: 'Acceptance', value: acceptanceRate, color: gaugeColor(acceptanceRate) },
                  { label: 'Completion', value: completionRate, color: gaugeColor(completionRate) },
                  { label: 'On-Time', value: onTime, color: gaugeColor(onTime) },
                  { label: 'Satisfaction', value: satisfaction, color: gaugeColor(satisfaction) },
                ].map((g) => (
                  <div key={g.label} className="wp-gauge-item">
                    <CircleGauge value={g.value} color={g.color} />
                    <span className="wp-gauge-label">{g.label}</span>
                    <span className="wp-gauge-level" style={{ color: g.color }}>{levelLabel(g.value)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Earnings trend card */}
            <div className="wp-card wp-earnings-card">
              <div className="wp-card-header">
                <h3 className="wp-card-title">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                    <polyline points="17 6 23 6 23 12" />
                  </svg>
                  Monthly Earnings Trend
                </h3>
                <span className="wp-card-badge">Last 6 months</span>
              </div>
              <EarningsBarChart trend={trend} />
            </div>
          </div>

          {/* ── Row 3: Rating breakdown + Recent reviews ── */}
          <div className="wp-bottom-row">
            {/* Rating distribution */}
            <div className="wp-card wp-rating-card">
              <div className="wp-card-header">
                <h3 className="wp-card-title">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                  Rating Distribution
                </h3>
                <button className="wp-link-btn" onClick={() => onNavigate('/worker/reviews')}>
                  All Reviews →
                </button>
              </div>

              <div className="wp-rating-big">
                <span className="wp-rating-num">{avgRating.toFixed(1)}</span>
                <div>
                  <div className="wp-stars-row">
                    {[1,2,3,4,5].map((s) => (
                      <svg key={s} width="18" height="18" viewBox="0 0 24 24"
                        fill={s <= Math.round(avgRating) ? '#f59e0b' : '#e2e8f0'}
                        stroke={s <= Math.round(avgRating) ? '#f59e0b' : '#e2e8f0'}
                        strokeWidth="1">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                    ))}
                  </div>
                  <span className="wp-rating-count">{totalReviews} reviews</span>
                </div>
              </div>

              <div className="wp-rating-bars">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = breakdown[star] || 0;
                  const pct = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
                  return (
                    <div key={star} className="wp-rbar-row">
                      <span className="wp-rbar-star">{star} ★</span>
                      <div className="wp-rbar-track">
                        <div
                          className="wp-rbar-fill"
                          style={{
                            width: `${pct}%`,
                            background: star >= 4 ? '#059669' : star === 3 ? '#f59e0b' : '#ef4444',
                          }}
                        />
                      </div>
                      <span className="wp-rbar-count">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent reviews */}
            <div className="wp-card wp-recent-reviews-card">
              <div className="wp-card-header">
                <h3 className="wp-card-title">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  Recent Feedback
                </h3>
                <button className="wp-link-btn" onClick={() => onNavigate('/worker/reviews')}>
                  View All →
                </button>
              </div>

              {recentReviews.length === 0 ? (
                <div className="wp-reviews-empty">
                  <p>No reviews yet — complete more jobs!</p>
                </div>
              ) : (
                <div className="wp-recent-list">
                  {recentReviews.map((r) => (
                    <div key={r.id} className="wp-recent-item">
                      <div className="wp-recent-avatar">
                        {(r.customerName || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2)}
                      </div>
                      <div className="wp-recent-body">
                        <div className="wp-recent-top">
                          <span className="wp-recent-name">{r.customerName || 'Anonymous'}</span>
                          <div className="wp-recent-stars">
                            {[1,2,3,4,5].map((s) => (
                              <svg key={s} width="12" height="12" viewBox="0 0 24 24"
                                fill={s <= r.rating ? '#f59e0b' : '#e2e8f0'}
                                stroke={s <= r.rating ? '#f59e0b' : '#e2e8f0'}
                                strokeWidth="1">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                              </svg>
                            ))}
                          </div>
                        </div>
                        {r.comment && <p className="wp-recent-comment">"{r.comment}"</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Job summary */}
            <div className="wp-card wp-jobs-summary-card">
              <div className="wp-card-header">
                <h3 className="wp-card-title">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="7" width="20" height="14" rx="2" />
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                  </svg>
                  Job Summary
                </h3>
              </div>
              <div className="wp-job-stats">
                {[
                  { label: 'Total Assigned', value: totalAssigned, color: '#6366f1' },
                  { label: 'Completed', value: jobsCompleted, color: '#059669' },
                  { label: 'Cancelled', value: totalAssigned - jobsCompleted - Math.max(0, totalAssigned - jobsCompleted), color: '#ef4444' },
                  { label: 'In Progress', value: Math.max(0, totalAssigned - jobsCompleted - (totalAssigned - jobsCompleted)), color: '#f59e0b' },
                ].map((s) => (
                  <div key={s.label} className="wp-job-stat-row">
                    <div className="wp-job-stat-dot" style={{ background: s.color }} />
                    <span className="wp-job-stat-label">{s.label}</span>
                    <span className="wp-job-stat-val" style={{ color: s.color }}>{s.value}</span>
                  </div>
                ))}

                {/* Progress bar */}
                <div className="wp-jobs-progress-wrap">
                  <div className="wp-jobs-progress-bar">
                    <div
                      className="wp-jobs-progress-fill"
                      style={{ width: `${totalAssigned > 0 ? (jobsCompleted / totalAssigned) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="wp-jobs-progress-label">
                    {totalAssigned > 0 ? Math.round((jobsCompleted / totalAssigned) * 100) : 0}% completion rate
                  </span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
