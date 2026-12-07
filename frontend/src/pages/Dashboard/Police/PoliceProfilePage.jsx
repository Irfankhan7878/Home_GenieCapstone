import { useDashboard } from '../../../context/DashboardContext';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import UserProfileChip from '../../../components/UserProfileChip/UserProfileChip';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import {
  Shield,
  Building,
  User,
  Lock,
  FileCheck,
  CheckCircle2,
  Calendar
} from 'lucide-react';
import './PolicePortal.css';

export default function PoliceProfilePage() {
  const { user } = useDashboard();

  return (
    <div className="police-portal-root">
      
      {/* ── HERO BANNER ── */}
      <div className="police-hero" style={{ backgroundImage: `url(${heroBg})` }}>
        <div className="police-hero-overlay" />

        <div className="police-topbar-right">
          <NotificationBell />
          <UserProfileChip user={user} />
        </div>

        <div className="police-hero-content">
          <div className="police-station-badge">
            <Shield size={14} />
            <span>Station Administrative Profile</span>
          </div>
          <h1 className="police-hero-title">Police Department & Station Profile</h1>
          <p className="police-hero-subtitle">
            Jurisdictional station credentials, nodal verification officer designation, and inter-agency data sharing protocol information.
          </p>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="police-content-container">

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          
          {/* Station Details Card */}
          <div className="police-card">
            <div className="police-card-header">
              <div className="police-card-title-group">
                <h3 className="police-card-title">
                  <Building size={18} /> Jurisdictional Police Station
                </h3>
                <p className="police-card-desc">Designated background inquiry and criminal vetting authority</p>
              </div>
            </div>

            <div className="details-grid">
              <div className="detail-item">
                <span className="detail-label">Police Unit Name</span>
                <span className="detail-value">Central Police Station, Sector 22</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">District / Division</span>
                <span className="detail-value">Central Sub-Division, Chandigarh Police</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">State / UT Jurisdiction</span>
                <span className="detail-value">Chandigarh Union Territory</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">CCTNS Station Code</span>
                <span className="detail-value table-id-tag">CCTNS-UT-CHD-0412</span>
              </div>
              <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                <span className="detail-label">Official Headquarters Address</span>
                <span className="detail-value">Police Station Complex, Himalaya Marg, Sector 22-A, Chandigarh, 160022</span>
              </div>
            </div>
          </div>

          {/* Nodal Officer Card */}
          <div className="police-card">
            <div className="police-card-header">
              <div className="police-card-title-group">
                <h3 className="police-card-title">
                  <User size={18} /> Nodal Verification Officer
                </h3>
                <p className="police-card-desc">Officer authorized to approve and certify background reports</p>
              </div>
            </div>

            <div className="details-grid">
              <div className="detail-item">
                <span className="detail-label">Officer In-Charge</span>
                <span className="detail-value">Inspector R. S. Rathore</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Official Rank</span>
                <span className="detail-value">Station House Officer (SHO)</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Desk Telephone</span>
                <span className="detail-value">+91 172 270 0412</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Secure Police Email</span>
                <span className="detail-value">sho.sector22@chandigarhpolice.gov.in</span>
              </div>
              <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                <span className="detail-label">Supervising Authority</span>
                <span className="detail-value">Deputy Superintendent of Police (DSP - Central Division)</span>
              </div>
            </div>
          </div>

        </div>

        {/* Security and Governance Info */}
        <div className="police-card">
          <div className="police-card-header">
            <div className="police-card-title-group">
              <h3 className="police-card-title">
                <Lock size={18} /> Data Protection & Regulatory Protocols
              </h3>
              <p className="police-card-desc">Security standards governing candidate identity privacy and judicial records handling</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#059669', fontWeight: '700', marginBottom: '6px' }}>
                <CheckCircle2 size={16} />
                <span>Masked Identity Protection</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b', lineHeight: 1.45 }}>
                Candidate personal Aadhaar and government identification numbers are stored with 256-bit hashing and masked on all employer screens.
              </p>
            </div>

            <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2563eb', fontWeight: '700', marginBottom: '6px' }}>
                <FileCheck size={16} />
                <span>State Police Inter-Agency Protocol</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b', lineHeight: 1.45 }}>
                Clearance certificates generated via Karmika conform to Model Cooperative Labor Safety regulations approved by state administration.
              </p>
            </div>

            <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#7c3aed', fontWeight: '700', marginBottom: '6px' }}>
                <Calendar size={16} />
                <span>Audit & Record Retention</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b', lineHeight: 1.45 }}>
                All verification logs, officer remarks, and rejection grounds are immutably timestamped for inspection by labor welfare commissioners.
              </p>
            </div>
          </div>
        </div>

      </div>

      <img src={lowerLeafBg} alt="" className="police-lower-leaf" aria-hidden="true" />
    </div>
  );
}
