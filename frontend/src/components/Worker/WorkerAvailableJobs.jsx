import React, { useState, useEffect, useMemo } from 'react';
import './WorkerAvailableJobs.css';
import { Building2, MapPin, Send, Search, X, Filter, CheckCircle, Briefcase, Sparkles, SlidersHorizontal } from 'lucide-react';
import { workerService } from '../../services/workerService';

export default function WorkerAvailableJobs({ onNavigate, currentUser }) {
  const [companies, setCompanies] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'applied' | 'not_applied'
  const [selectedCity, setSelectedCity] = useState('All');

  // Modal State
  const [modalCompany, setModalCompany] = useState(null);
  const [coverNote, setCoverNote] = useState('');
  const [jobRole, setJobRole] = useState('General Technician');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        const [comps, apps] = await Promise.all([
          workerService.getCompanies(),
          workerService.getMyApplications()
        ]);
        if (isMounted) {
          setCompanies(Array.isArray(comps) ? comps : []);
          setMyApplications(Array.isArray(apps) ? apps : []);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          console.warn('Failed to load companies:', err);
          setLoading(false);
        }
      }
    };
    loadData();
    return () => { isMounted = false; };
  }, []);

  const appliedMap = useMemo(() => {
    const map = {};
    myApplications.forEach(app => {
      map[app.companyUserId] = app;
    });
    return map;
  }, [myApplications]);

  // Distinct cities & types for filters
  const citiesList = useMemo(() => {
    const set = new Set();
    companies.forEach(c => {
      if (c.city) set.add(c.city);
    });
    return ['All', ...Array.from(set)];
  }, [companies]);

  const typesList = useMemo(() => {
    const set = new Set();
    companies.forEach(c => {
      if (c.organizationType) set.add(c.organizationType);
    });
    return ['All', ...Array.from(set)];
  }, [companies]);

  // Filtered companies based on search query, type, city, and application status
  const filteredCompanies = useMemo(() => {
    return companies.filter(comp => {
      // Text Search Query Match
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = comp.organizationName?.toLowerCase().includes(q);
        const matchesType = comp.organizationType?.toLowerCase().includes(q);
        const matchesCity = comp.city?.toLowerCase().includes(q);
        const matchesState = comp.state?.toLowerCase().includes(q);
        const matchesDesc = comp.companyDescription?.toLowerCase().includes(q);
        if (!matchesName && !matchesType && !matchesCity && !matchesState && !matchesDesc) {
          return false;
        }
      }

      // Type Filter
      if (selectedType !== 'All' && comp.organizationType !== selectedType) {
        return false;
      }

      // City Filter
      if (selectedCity !== 'All' && comp.city !== selectedCity) {
        return false;
      }

      // Status Filter
      const isApplied = !!appliedMap[comp.id];
      if (statusFilter === 'applied' && !isApplied) return false;
      if (statusFilter === 'not_applied' && isApplied) return false;

      return true;
    });
  }, [companies, searchQuery, selectedType, selectedCity, statusFilter, appliedMap]);

  const handleOpenApplyModal = (comp) => {
    setModalCompany(comp);
    setCoverNote('');
    setJobRole(currentUser?.profession || 'General Technician');
  };

  const handleCloseApplyModal = () => {
    setModalCompany(null);
    setCoverNote('');
    setJobRole('General Technician');
  };

  const handleSubmitApplication = async () => {
    if (!modalCompany) return;
    try {
      const res = await workerService.applyToCompany({
        companyUserId: modalCompany.id,
        jobRole,
        coverNote
      });
      if (res.success || res.application) {
        showToast(`Successfully submitted application to ${modalCompany.organizationName}!`);
        const newApp = res.application || {
          id: `temp-${Date.now()}`,
          companyUserId: modalCompany.id,
          status: 'pending',
          jobRole,
          createdAt: new Date().toISOString()
        };
        setMyApplications(prev => [newApp, ...prev]);
        handleCloseApplyModal();
      }
    } catch (err) {
      showToast(err.message || 'Failed to submit application');
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedType('All');
    setSelectedCity('All');
    setStatusFilter('all');
  };

  return (
    <div className="avjobs-page-wrap">
      {/* ── TOAST MESSAGE ── */}
      {toastMessage && (
        <div className="avjobs-toast">
          <span className="toast-check">✓</span>
          {toastMessage}
        </div>
      )}

      {/* ── BANNER / HEADER ── */}
      <div className="avjobs-header-banner">
        <div className="avjobs-header-content">
          <div className="avjobs-badge">
            <Sparkles size={15} />
            <span>Workforce Cooperative Enrollment</span>
          </div>
          <h1 className="avjobs-title">Available Cooperatives & Agencies</h1>
          <p className="avjobs-subtitle">
            Search and connect with licensed cooperatives and commercial agencies. 
            Enroll once to receive verified job requests, insurance coverage, and scheduled daily dispatches.
          </p>
        </div>
        <div className="avjobs-header-graphic">
          <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
          </svg>
        </div>
      </div>

      {/* ── SEARCH & FILTER CONTROLS ── */}
      <div className="avjobs-search-section">
        <div className="avjobs-search-bar-row">
          <div className="avjobs-search-input-wrapper">
            <Search className="avjobs-search-icon" size={20} />
            <input
              type="text"
              className="avjobs-search-input"
              placeholder="Search companies by name, trade, skills, city, or keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button className="avjobs-clear-search-btn" onClick={() => setSearchQuery('')} title="Clear search">
                <X size={18} />
              </button>
            )}
          </div>

          {/* Quick Status Filter Tabs */}
          <div className="avjobs-status-tabs">
            <button
              type="button"
              className={`avjobs-status-tab ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              All Organizations ({companies.length})
            </button>
            <button
              type="button"
              className={`avjobs-status-tab ${statusFilter === 'not_applied' ? 'active' : ''}`}
              onClick={() => setStatusFilter('not_applied')}
            >
              Available to Apply ({companies.filter(c => !appliedMap[c.id]).length})
            </button>
            <button
              type="button"
              className={`avjobs-status-tab ${statusFilter === 'applied' ? 'active' : ''}`}
              onClick={() => setStatusFilter('applied')}
            >
              Applied / Enrolled ({myApplications.length})
            </button>
          </div>
        </div>

        {/* Secondary Filter Chips Row */}
        <div className="avjobs-filter-chips-row">
          <div className="avjobs-chips-group">
            <span className="avjobs-filter-label">
              <SlidersHorizontal size={14} />
              Type:
            </span>
            {typesList.map((type) => (
              <button
                key={type}
                type="button"
                className={`avjobs-chip ${selectedType === type ? 'active' : ''}`}
                onClick={() => setSelectedType(type)}
              >
                {type}
              </button>
            ))}
          </div>

          {citiesList.length > 2 && (
            <div className="avjobs-chips-group">
              <span className="avjobs-filter-label">
                <MapPin size={14} />
                City:
              </span>
              {citiesList.map((city) => (
                <button
                  key={city}
                  type="button"
                  className={`avjobs-chip ${selectedCity === city ? 'active' : ''}`}
                  onClick={() => setSelectedCity(city)}
                >
                  {city}
                </button>
              ))}
            </div>
          )}

          {(searchQuery || selectedType !== 'All' || selectedCity !== 'All' || statusFilter !== 'all') && (
            <button type="button" className="avjobs-reset-filters-btn" onClick={clearFilters}>
              Reset Filters
            </button>
          )}
        </div>

        {/* Result summary banner */}
        <div className="avjobs-results-count-bar">
          <span>Showing <strong>{filteredCompanies.length}</strong> of {companies.length} cooperatives</span>
          {searchQuery && <span className="avjobs-query-tag">Matching: "{searchQuery}"</span>}
        </div>
      </div>

      {/* ── COMPANIES CARDS GRID ── */}
      <div className="avjobs-layout">
        {loading ? (
          <div className="avjobs-loading-state">
            <div className="avjobs-spinner" />
            <p>Loading available cooperatives & agencies...</p>
          </div>
        ) : filteredCompanies.length === 0 ? (
          <div className="avjobs-empty-state">
            <Building2 size={54} className="avjobs-empty-icon" />
            <h3>No matching organizations found</h3>
            <p>Try searching for a different company name, trade specialty, or clear your active filters.</p>
            <button className="avjobs-browse-all-btn" onClick={clearFilters}>
              View All Registered Organizations
            </button>
          </div>
        ) : (
          <div className="avjobs-cards-grid">
            {filteredCompanies.map((comp) => {
              const existingApp = appliedMap[comp.id];
              const isHired = existingApp?.status === 'hired';

              return (
                <div key={comp.id} className="avjobs-card">
                  <div className="avjobs-card-top">
                    <div className="avjobs-card-header">
                      <div className="avjobs-avatar-box">
                        <Building2 size={24} />
                      </div>
                      <div className="avjobs-comp-title-block">
                        <h3 className="avjobs-comp-name">{comp.organizationName}</h3>
                        <span className="avjobs-comp-badge">{comp.organizationType || 'Cooperative'}</span>
                      </div>
                    </div>

                    <p className="avjobs-comp-desc">
                      {comp.companyDescription || 'Licensed workforce cooperative providing facility maintenance, commercial services, and technical workforce dispatch.'}
                    </p>

                    <div className="avjobs-meta-row">
                      <div className="avjobs-meta-item">
                        <MapPin size={15} />
                        <span>{comp.city || 'Chandigarh'}, {comp.state || 'Punjab'}</span>
                      </div>
                      {comp.workforceCount && (
                        <div className="avjobs-meta-item">
                          <Briefcase size={15} />
                          <span>{comp.workforceCount} Workers Enrolled</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="avjobs-card-footer">
                    {existingApp ? (
                      <div className={`avjobs-status-pill-btn ${isHired ? 'hired' : 'pending'}`}>
                        <CheckCircle size={17} />
                        <span>{isHired ? 'Officially Hired & Active' : 'Application Under Review'}</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenApplyModal(comp)}
                        className="avjobs-apply-btn"
                      >
                        <Send size={16} />
                        <span>Apply to Cooperative</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── APPLY MODAL ── */}
      {modalCompany && (
        <div className="avjobs-modal-backdrop">
          <div className="avjobs-modal-card">
            <div className="avjobs-modal-header">
              <div className="avjobs-modal-title-box">
                <Building2 size={22} className="avjobs-modal-icon" />
                <h3>Apply to {modalCompany.organizationName}</h3>
              </div>
              <button onClick={handleCloseApplyModal} className="avjobs-modal-close-btn">&times;</button>
            </div>
            
            <p className="avjobs-modal-desc">
              Submit your trade profile for cooperative enrollment. Once reviewed and cleared, you will receive scheduled work dispatches directly through this organization.
            </p>

            <div className="avjobs-form-group">
              <label className="avjobs-form-label">
                Preferred Job Role / Trade Specialty
              </label>
              <select 
                className="avjobs-form-select"
                value={jobRole}
                onChange={(e) => setJobRole(e.target.value)}
              >
                <option value="General Technician">General Technician</option>
                <option value="Electrician">Electrician (Residential & Commercial)</option>
                <option value="Plumber">Plumber & Pipe Fitter</option>
                <option value="Carpenter">Carpenter & Woodworker</option>
                <option value="Painter">Painter & Finisher</option>
                <option value="Cleaner">Facility & Deep Cleaning Staff</option>
                <option value="Driver">Commercial Driver</option>
                <option value="Gardener">Gardener & Landscaper</option>
              </select>
            </div>

            <div className="avjobs-form-group">
              <label className="avjobs-form-label">
                Cover Note / Experience Summary (Optional)
              </label>
              <textarea 
                className="avjobs-form-textarea"
                rows={3}
                placeholder="Briefly describe your years of experience, key tools you own, and availability..."
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
              />
            </div>

            <div className="avjobs-modal-actions">
              <button 
                type="button"
                onClick={handleCloseApplyModal}
                className="avjobs-btn-cancel"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={handleSubmitApplication}
                className="avjobs-btn-submit"
              >
                Submit Application
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
