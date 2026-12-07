import React from 'react';

export default function WorkerPagePlaceholder({ path, title, description, onBackToDashboard }) {
  return (
    <div style={{
      maxWidth: '1000px',
      margin: '0 auto',
      backgroundColor: '#ffffff',
      borderRadius: '20px',
      border: '1px solid #e2e8f0',
      padding: '40px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: '700', color: '#00875a', letterSpacing: '0.5px' }}>
            WORKER PORTAL &bull; {path}
          </span>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', margin: '4px 0 0 0' }}>
            {title}
          </h1>
        </div>
        <button
          type="button"
          onClick={onBackToDashboard}
          style={{
            backgroundColor: '#e6f4ea',
            color: '#00875a',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '10px',
            fontWeight: '700',
            fontSize: '13px',
            cursor: 'pointer'
          }}
        >
          ← Back to Dashboard
        </button>
      </div>

      <p style={{ fontSize: '15px', color: '#64748b', marginBottom: '30px' }}>
        {description || `Manage your worker profile, options, and data for route ${path}.`}
      </p>

      {/* Feature Preview Card */}
      <div style={{
        backgroundColor: '#f8fafc',
        borderRadius: '14px',
        border: '1px solid #e2e8f0',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            backgroundColor: '#00875a',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: '800',
            fontSize: '18px'
          }}>
            ✓
          </div>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: 0 }}>
              {title} Page Operational
            </h3>
            <span style={{ fontSize: '13px', color: '#64748b' }}>
              Connected to Karmika Worker Navigation Shell ({path})
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
