import React, { useState, useEffect } from 'react';
import './WorkerReviews.css';
import { workerService } from '../../services/workerService';

// Star rendering helper
function StarRow({ rating, size = 16 }) {
  return (
    <div className="wr-stars-row" style={{ gap: size * 0.2 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill={s <= rating ? '#f59e0b' : '#e2e8f0'}
          stroke={s <= rating ? '#f59e0b' : '#e2e8f0'}
          strokeWidth="1"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  );
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function WorkerReviews({ currentUser, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterRating, setFilterRating] = useState(0); // 0 = all
  const [sortBy, setSortBy] = useState('newest'); // newest | highest | lowest

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const result = await workerService.getReviews();
        if (mounted) setData(result);
      } catch (err) {
        console.warn('Failed to load reviews:', err.message);
        // Fallback empty state
        if (mounted) setData({ averageRating: 0, totalReviews: 0, breakdown: {}, reviews: [] });
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const averageRating = data?.averageRating || 0;
  const totalReviews = data?.totalReviews || 0;
  const breakdown = data?.breakdown || {};
  const allReviews = data?.reviews || [];

  // Filter & sort
  let displayReviews = filterRating > 0
    ? allReviews.filter((r) => r.rating === filterRating)
    : [...allReviews];

  if (sortBy === 'newest') displayReviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  else if (sortBy === 'highest') displayReviews.sort((a, b) => b.rating - a.rating);
  else if (sortBy === 'lowest') displayReviews.sort((a, b) => a.rating - b.rating);

  // Breakdown bar width
  const maxBreakdown = Math.max(1, ...Object.values(breakdown));

  return (
    <div className="wr-page">
      {/* Page header */}
      <div className="wr-page-header">
        <div className="wr-header-left">
          <div className="wr-header-icon-wrap">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </div>
          <div>
            <h1 className="wr-page-title">My Reviews</h1>
            <p className="wr-page-sub">See what customers say about your work</p>
          </div>
        </div>
        <button className="wr-back-btn" onClick={() => onNavigate('/worker/dashboard')}>
          ← Back to Dashboard
        </button>
      </div>

      {loading ? (
        <div className="wr-loading">
          <div className="wr-spinner" />
          <p>Loading reviews...</p>
        </div>
      ) : (
        <>
          {/* Summary row */}
          <div className="wr-summary-row">
            {/* Big rating card */}
            <div className="wr-summary-card wr-rating-hero">
              <div className="wr-hero-score">{averageRating.toFixed(1)}</div>
              <StarRow rating={Math.round(averageRating)} size={24} />
              <p className="wr-hero-count">
                Based on <strong>{totalReviews}</strong> {totalReviews === 1 ? 'review' : 'reviews'}
              </p>
            </div>

            {/* Breakdown bars */}
            <div className="wr-summary-card wr-breakdown-card">
              <h3 className="wr-breakdown-title">Rating Breakdown</h3>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = breakdown[star] || 0;
                const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                const barWidth = totalReviews > 0 ? (count / maxBreakdown) * 100 : 0;
                return (
                  <div
                    key={star}
                    className={`wr-bar-row ${filterRating === star ? 'wr-bar-active' : ''}`}
                    onClick={() => setFilterRating(filterRating === star ? 0 : star)}
                    title={`Filter by ${star} stars`}
                  >
                    <span className="wr-bar-label">{star} ★</span>
                    <div className="wr-bar-track">
                      <div
                        className="wr-bar-fill"
                        style={{
                          width: `${barWidth}%`,
                          backgroundColor: star >= 4 ? '#059669' : star === 3 ? '#f59e0b' : '#ef4444',
                        }}
                      />
                    </div>
                    <span className="wr-bar-pct">{pct}%</span>
                    <span className="wr-bar-count">({count})</span>
                  </div>
                );
              })}
            </div>

            {/* Quick stats */}
            <div className="wr-stats-column">
              <div className="wr-mini-stat-card">
                <span className="wr-mini-stat-icon">⭐</span>
                <span className="wr-mini-stat-value">{averageRating.toFixed(1)}</span>
                <span className="wr-mini-stat-label">Avg Rating</span>
              </div>
              <div className="wr-mini-stat-card">
                <span className="wr-mini-stat-icon">💬</span>
                <span className="wr-mini-stat-value">{totalReviews}</span>
                <span className="wr-mini-stat-label">Total Reviews</span>
              </div>
              <div className="wr-mini-stat-card">
                <span className="wr-mini-stat-icon">🏆</span>
                <span className="wr-mini-stat-value">{breakdown[5] || 0}</span>
                <span className="wr-mini-stat-label">5-Star Reviews</span>
              </div>
              <div className="wr-mini-stat-card">
                <span className="wr-mini-stat-icon">📈</span>
                <span className="wr-mini-stat-value">
                  {totalReviews > 0 ? Math.round(((breakdown[5] || 0) + (breakdown[4] || 0)) / totalReviews * 100) : 0}%
                </span>
                <span className="wr-mini-stat-label">Positive Rate</span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="wr-controls-bar">
            <div className="wr-filter-chips">
              <button
                className={`wr-chip ${filterRating === 0 ? 'wr-chip-active' : ''}`}
                onClick={() => setFilterRating(0)}
              >
                All ({allReviews.length})
              </button>
              {[5, 4, 3, 2, 1].map((s) => (
                <button
                  key={s}
                  className={`wr-chip ${filterRating === s ? 'wr-chip-active' : ''}`}
                  onClick={() => setFilterRating(filterRating === s ? 0 : s)}
                >
                  {s} ★ ({breakdown[s] || 0})
                </button>
              ))}
            </div>
            <select
              className="wr-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
            </select>
          </div>

          {/* Reviews list */}
          {displayReviews.length === 0 ? (
            <div className="wr-empty">
              <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <h3 className="wr-empty-title">
                {filterRating > 0 ? `No ${filterRating}-star reviews` : 'No reviews yet'}
              </h3>
              <p className="wr-empty-sub">
                {filterRating > 0
                  ? 'Try a different filter'
                  : 'Complete jobs to start receiving reviews from customers'}
              </p>
              {filterRating > 0 && (
                <button className="wr-clear-filter-btn" onClick={() => setFilterRating(0)}>
                  Clear Filter
                </button>
              )}
            </div>
          ) : (
            <div className="wr-reviews-list">
              {displayReviews.map((review) => (
                <div key={review.id} className="wr-review-card">
                  <div className="wr-review-header">
                    <div className="wr-reviewer-avatar">
                      {getInitials(review.customerName)}
                    </div>
                    <div className="wr-reviewer-info">
                      <span className="wr-reviewer-name">{review.customerName || 'Anonymous'}</span>
                      <span className="wr-review-date">{formatDate(review.createdAt)}</span>
                    </div>
                    <div className="wr-review-rating-badge" data-rating={review.rating}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                      {review.rating}.0
                    </div>
                  </div>
                  <StarRow rating={review.rating} size={15} />
                  {review.comment ? (
                    <p className="wr-review-comment">"{review.comment}"</p>
                  ) : (
                    <p className="wr-review-no-comment">No written comment</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
