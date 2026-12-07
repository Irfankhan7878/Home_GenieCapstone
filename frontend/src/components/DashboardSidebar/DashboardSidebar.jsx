import React from 'react';
import './DashboardSidebar.css';
import { useTranslation } from 'react-i18next';
import { 
  LayoutDashboard, 
  Users, 
  DollarSign, 
  Star, 
  Building, 
  Settings,
  X,
  CheckSquare,
  ClipboardList,
  Activity,
  LogOut,
  Globe
} from 'lucide-react';

const DashboardSidebar = ({ isOpen, onClose, activeTab, tabContext, onNavigate, onLogout, currentUser }) => {
  const { t, i18n } = useTranslation();

  const changeLanguage = (e) => {
    i18n.changeLanguage(e.target.value);
  };

  return (
    <aside className={`dashboard-sidebar ${isOpen ? 'mobile-open' : ''}`}>
      <div className="sidebar-header">
        <div className="logo-container">
          <svg className="logo-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 7l10 5 10-5-10-5z" fill="#059669" />
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <div className="logo-text">
            <h2>{t('brandName')}</h2>
            <span>{t('brandTagline')}</span>
          </div>
        </div>
        <button className="mobile-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="company-profile-card">
          {currentUser?.avatarUrl ? (
            <img src={currentUser.avatarUrl} alt="Company Logo" className="company-logo" />
          ) : (
            <div className="company-logo-placeholder">
              {currentUser?.name ? currentUser.name.charAt(0) : 'C'}
            </div>
          )}
          <div className="company-info">
            <h3>{currentUser?.name || t('companyName')}</h3>
            <span className="verified-badge">
              <CheckSquare size={12} className="verified-icon" /> {t('verified')}
            </span>
            <p className="location">{t('location')}</p>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <ul>
          <li className={activeTab === 'dashboard' ? 'active' : ''}>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('dashboard'); }}>
              <LayoutDashboard size={18} />
              <span>{t('dashboard')}</span>
            </a>
          </li>
          <li className={activeTab === 'serviceRequests' ? 'active' : ''}>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('serviceRequests'); }}>
              <ClipboardList size={18} />
              <span>{t('serviceRequests')}</span>
              <span className="badge green-badge">12</span>
            </a>
          </li>
          <li className={activeTab === 'myWorkers' ? 'active' : ''}>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('myWorkers'); }}>
              <Users size={18} />
              <span>{t('myWorkers')}</span>
            </a>
          </li>
          <li className={activeTab === 'assignments' && (!tabContext || tabContext.filter === 'All') ? 'active' : ''}>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('assignments', { filter: 'All' }); }}>
              <CheckSquare size={18} />
              <span>{t('assignments')}</span>
            </a>
          </li>
          <li className={activeTab === 'assignments' && tabContext?.filter === 'In Progress' ? 'active' : ''}>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('assignments', { filter: 'In Progress' }); }}>
              <Activity size={18} />
              <span>{t('activeServices')}</span>
              <span className="badge green-badge">8</span>
            </a>
          </li>
          <li className={activeTab === 'earnings' ? 'active' : ''}>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('earnings'); }}>
              <DollarSign size={18} />
              <span>{t('earnings')}</span>
            </a>
          </li>
          <li className={activeTab === 'workerPerformance' ? 'active' : ''}>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('workerPerformance'); }}>
              <Star size={18} />
              <span>{t('workerPerformance')}</span>
            </a>
          </li>
          <li className={activeTab === 'companyProfile' ? 'active' : ''}>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('companyProfile'); }}>
              <Building size={18} />
              <span>{t('companyProfile')}</span>
            </a>
          </li>
          <li className={activeTab === 'settings' ? 'active' : ''}>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('settings'); }}>
              <Settings size={18} />
              <span>{t('settings')}</span>
            </a>
          </li>
          <li className="language-selector-item" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '12px', color: '#64748b' }}>
            <Globe size={18} />
            <select 
              value={i18n.language} 
              onChange={changeLanguage}
              style={{ padding: '4px', borderRadius: '4px', border: '1px solid #e2e8f0', background: 'white', color: '#334155', fontSize: '13px', width: '100%' }}
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="bn">বাংলা</option>
              <option value="te">తెలుగు</option>
            </select>
          </li>
          <li className="logout-item">
            <a href="#" onClick={(e) => { e.preventDefault(); if(onLogout) onLogout(); }} style={{ color: '#ef4444' }}>
              <LogOut size={18} />
              <span>{t('logout')}</span>
            </a>
          </li>
        </ul>
      </nav>


    </aside>
  );
};

export default DashboardSidebar;
