import React, { useState, useEffect } from 'react';
import './UserDashboard.css';
import {
  Building2,
  Send,
  ShieldCheck,
  ShieldAlert,
  Clock,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  MapPin,
  FileText,
  Globe
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { workerService } from '../../services/workerService';

export default function WorkerDashboard({ currentUser, onLogout, onNavigateHome }) {
  const { t, i18n } = useTranslation();
  const [companies, setCompanies] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyingCompanyId, setApplyingCompanyId] = useState(null);
  const [coverNote, setCoverNote] = useState('');
  const [roleInput, setRoleInput] = useState('');
  const [modalCompany, setModalCompany] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);

  const loadWorkerData = async () => {
    try {
      setLoading(true);
      const [comps, apps] = await Promise.all([
        workerService.getCompanies().catch(() => []),
        workerService.getMyApplications().catch(() => []),
      ]);
      setCompanies(comps || []);
      setApplications(apps || []);
    } catch (err) {
      console.warn('Worker dashboard fetch warning:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkerData();
  }, []);

  const handleOpenApplyModal = (company) => {
    setModalCompany(company);
    setRoleInput(currentUser?.profession || 'Senior Technician');
    setCoverNote('');
    setError(null);
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    if (!modalCompany) return;

    try {
      setApplyingCompanyId(modalCompany.id);
      setError(null);
      const res = await workerService.applyToCompany({
        companyUserId: modalCompany.id,
        jobRole: roleInput,
        coverNote: coverNote,
      });

      setFeedback({
        type: 'success',
        text: res.message || `Successfully applied to ${modalCompany.organizationName}`,
      });
      setModalCompany(null);
      await loadWorkerData();
    } catch (err) {
      setError(err.message);
    } finally {
      setApplyingCompanyId(null);
    }
  };

  // Map companyId to application if already applied
  const appliedMap = applications.reduce((acc, app) => {
    acc[app.companyUserId] = app;
    return acc;
  }, {});

  return (
    <div className="user-dashboard-root">
      <header className="dashboard-topbar">
        <div className="dashboard-topbar-left">
          <div className="dashboard-logo-wrap" onClick={onNavigateHome} style={{ cursor: 'pointer' }}>
            <span className="dashboard-brand-name">{t('brandName')}</span>
          </div>
          <span className="dashboard-portal-tag" style={{ background: '#fef3c7', color: '#b45309' }}>
            {t('workerPortal')}
          </span>
        </div>

        <div className="dashboard-topbar-right">
          <button type="button" className="dashboard-home-nav-btn" onClick={onNavigateHome}>
            {t('backToPublic')}
          </button>
          
          <div className="language-selector-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', marginRight: '16px' }}>
            <Globe size={18} />
            <select 
              value={i18n.language} 
              onChange={(e) => i18n.changeLanguage(e.target.value)}
              style={{ padding: '4px', borderRadius: '4px', border: '1px solid #e2e8f0', background: 'white', color: '#334155', fontSize: '13px' }}
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="bn">বাংলা</option>
              <option value="te">తెలుగు</option>
            </select>
          </div>

          <div className="dashboard-user-badge">
            <span className="dashboard-user-avatar" style={{ background: '#d97706' }}>
              {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'W'}
            </span>
            <span className="dashboard-user-name">{currentUser?.name || 'Worker'}</span>
          </div>
          <button type="button" className="dashboard-logout-btn" onClick={onLogout}>
            {t('logout')}
          </button>
        </div>
      </header>

      <main className="dashboard-main-container">
        {/* HERO GREETING */}
        <div className="dashboard-hero-card">
          <div className="hero-text-col">
            <div className="hero-role-pill" style={{ color: '#fbbf24', borderColor: '#f59e0b' }}>
              <span className="dot" style={{ background: '#fbbf24' }} />
              <span>Skilled Worker Portal</span>
            </div>
            <h1 className="hero-greeting">Welcome, {currentUser?.name || 'Worker'}!</h1>
            <p className="hero-desc">
              Connect with registered labour cooperatives and facility enterprises. Once you apply, the cooperative submits your credentials for police background clearance before hiring you into their active workforce.
            </p>
          </div>
        </div>

        {/* FEEDBACK & ERROR ALERTS */}
        {feedback && (
          <div style={{ background: '#dcfce7', color: '#166534', border: '1px solid #86efac', padding: '14px 18px', borderRadius: '10px', marginTop: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <CheckCircle2 size={18} />
            <span>{feedback.text}</span>
            <button onClick={() => setFeedback(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>✕</button>
          </div>
        )}

        {error && (
          <div style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '14px 18px', borderRadius: '10px', marginTop: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertCircle size={18} />
            <span>{error}</span>
            <button onClick={() => setError(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>✕</button>
          </div>
        )}

        {/* ── SECTION 1: MY APPLICATIONS & POLICE CLEARANCE PROGRESS ── */}
        <div style={{ marginTop: '28px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>
                My Applications & Police Clearance
              </h2>
              <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '4px 0 0 0' }}>
                Track the status of your applications sent to cooperatives and police verification stations.
              </p>
            </div>
          </div>

          {applications.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
              {applications.map((app) => {
                const isHired = app.status === 'hired';
                const isCleared = app.status === 'police_verified';
                const isPending = app.status === 'under_police_verification';
                const isRejected = app.status === 'police_rejected';

                return (
                  <div key={app.id} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                          {app.organizationName}
                        </span>
                        <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>
                          Role: <strong>{app.jobRole}</strong>
                        </div>
                      </div>

                      {isHired ? (
                        <span style={{ background: '#e0e7ff', color: '#3730a3', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <UserCheck size={13} />
                          Hired
                        </span>
                      ) : isCleared ? (
                        <span style={{ background: '#dcfce7', color: '#166534', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <ShieldCheck size={13} />
                          Police Cleared
                        </span>
                      ) : isRejected ? (
                        <span style={{ background: '#fee2e2', color: '#b91c1c', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <ShieldAlert size={13} />
                          Rejected
                        </span>
                      ) : isPending ? (
                        <span style={{ background: '#fef3c7', color: '#b45309', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={13} />
                          In Police Verification
                        </span>
                      ) : (
                        <span style={{ background: '#f1f5f9', color: '#475569', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 }}>
                          Application Received
                        </span>
                      )}
                    </div>

                    <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', fontSize: '0.8rem', color: '#475569' }}>
                      {app.batchOrderId ? (
                        <div>
                          <span>Batch Order: <strong>{app.batchOrderId}</strong></span>
                          {app.policeRequestId && <span style={{ marginLeft: '10px' }}>(Ref: {app.policeRequestId})</span>}
                        </div>
                      ) : (
                        <div>Awaiting cooperative to include in police clearance batch.</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ background: 'white', border: '1px dashed #cbd5e1', borderRadius: '12px', padding: '24px', textAlign: 'center', color: '#64748b' }}>
              You haven't applied to any cooperatives yet. Browse registered cooperatives below to apply.
            </div>
          )}
        </div>

        {/* ── SECTION 2: BROWSE & APPLY TO COOPERATIVES ── */}
        <div style={{ marginTop: '36px' }}>
          <div style={{ marginBottom: '16px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>
              Registered Labour Cooperatives & Hiring Organizations
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '4px 0 0 0' }}>
              Select an organization to apply for workforce enrollment.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
            {companies.map((comp) => {
              const existingApp = appliedMap[comp.id];

              return (
                <div key={comp.id} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                      <div style={{ width: '42px', height: '42px', borderRadius: '8px', background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                        <Building2 size={22} />
                      </div>
                      <div>
                        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                          {comp.organizationName}
                        </h3>
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{comp.organizationType}</span>
                      </div>
                    </div>

                    <p style={{ fontSize: '0.82rem', color: '#475569', margin: '0 0 12px 0', lineHeight: 1.4 }}>
                      {comp.companyDescription || 'Licensed workforce cooperative providing commercial maintenance, construction, and facility services.'}
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: '#64748b', marginBottom: '16px' }}>
                      <MapPin size={14} />
                      <span>{comp.city || 'Chandigarh'}, {comp.state || 'Chandigarh (UT)'}</span>
                    </div>
                  </div>

                  <div>
                    {existingApp ? (
                      <button
                        type="button"
                        disabled
                        style={{ width: '100%', background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0', padding: '10px', borderRadius: '8px', fontWeight: 600, fontSize: '0.85rem', cursor: 'not-allowed' }}
                      >
                        ✓ Applied ({existingApp.status === 'hired' ? 'Hired' : 'Under Review'})
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenApplyModal(comp)}
                        style={{ width: '100%', background: '#059669', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                      >
                        <Send size={15} />
                        <span>Apply to Organization</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* APPLY MODAL */}
        {modalCompany && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 1000 }}>
            <div style={{ background: 'white', borderRadius: '14px', maxWidth: '480px', width: '100%', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>
                  Apply to {modalCompany.organizationName}
                </h3>
                <button onClick={() => setModalCompany(null)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#64748b' }}>✕</button>
              </div>

              <form onSubmit={handleSubmitApplication} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                    Job Role / Trade Skill
                  </label>
                  <input
                    type="text"
                    required
                    value={roleInput}
                    onChange={(e) => setRoleInput(e.target.value)}
                    placeholder="e.g. Electrical Maintenance Specialist"
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.875rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                    Cover Note / Experience Summary
                  </label>
                  <textarea
                    rows={3}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Briefly state your trade experience, certifications, and availability..."
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.875rem', fontFamily: 'inherit' }}
                  />
                </div>

                <div style={{ background: '#eff6ff', padding: '12px', borderRadius: '8px', fontSize: '0.78rem', color: '#1e40af', lineHeight: 1.4 }}>
                  ℹ️ Once submitted, the cooperative will review your profile and submit your credentials to the police station for background clearance before onboarding.
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setModalCompany(null)}
                    style={{ flex: 1, padding: '10px', background: '#f1f5f9', border: 'none', borderRadius: '8px', fontWeight: 600, color: '#475569', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={applyingCompanyId === modalCompany.id}
                    style={{ flex: 2, padding: '10px', background: '#059669', border: 'none', borderRadius: '8px', fontWeight: 600, color: 'white', cursor: 'pointer' }}
                  >
                    {applyingCompanyId === modalCompany.id ? 'Submitting...' : 'Confirm Application'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
