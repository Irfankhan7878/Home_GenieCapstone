import React, { useState, useEffect } from 'react';
import './CompanyDashboard.css';
import DashboardSidebar from '../../../components/DashboardSidebar/DashboardSidebar';
import DashboardHome from './DashboardHome';
import MyWorkers from './MyWorkers';
import ServiceRequests from './ServiceRequests';
import WorkerPerformance from './WorkerPerformance';
import CompanyProfile from './CompanyProfile';
import Settings from './Settings';
import Assignments from './Assignments';
import Earnings from './Earnings';
import { 
  Search, 
  Bell, 
  ChevronDown, 
  Menu
} from 'lucide-react';
const CompanyDashboard = ({ currentUser, onLogout, onNavigateHome }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [tabContext, setTabContext] = useState(null);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.profile-dropdown-container')) {
        setIsProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavigate = (tab, context = null) => {
    setActiveTab(tab);
    setTabContext(context);
    setIsSidebarOpen(false); // Close sidebar on mobile after navigation
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardHome onNavigate={handleNavigate} currentUser={currentUser} />;
      case 'myWorkers':
        return <MyWorkers />;
      case 'serviceRequests':
        return <ServiceRequests defaultFilter={tabContext?.filter || 'All'} />;
      case 'workerPerformance':
        return <WorkerPerformance />;
      case 'companyProfile':
        return <CompanyProfile onNavigate={handleNavigate} />;
      case 'settings':
        return <Settings />;
      case 'earnings':
        return <Earnings />;
      case 'assignments':
        return <Assignments onNavigate={handleNavigate} initialTab={tabContext?.filter || 'All'} />;
      default:
        return <DashboardHome currentUser={currentUser} />;
    }
  };

  return (
    <div className={`company-dashboard-layout ${isSidebarOpen ? 'sidebar-open' : ''}`}>
      <DashboardSidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        activeTab={activeTab}
        tabContext={tabContext}
        onNavigate={handleNavigate}
        onLogout={onLogout}
        currentUser={currentUser}
      />
      
      {isSidebarOpen && <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)}></div>}
      
      <main className="dashboard-main-content">
        {/* Top Header */}
        <header className="dashboard-header">
          <div className="mobile-menu-btn" onClick={() => setIsSidebarOpen(true)}>
            <Menu size={24} />
          </div>
          <div className="search-container">
            <Search size={18} className="search-icon" />
            <input type="text" placeholder="Search requests, workers, or services..." className="search-input" />
          </div>
          <div className="header-actions">
            <button className="notification-btn">
              <Bell size={20} />
              <span className="notification-dot"></span>
            </button>
            <div className="profile-dropdown-container" style={{ position: 'relative' }}>
              <div 
                className="profile-dropdown" 
                onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
              >
                {currentUser?.companyLogoUrl ? (
                  <img src={currentUser.companyLogoUrl} alt="Company Logo" className="header-avatar" />
                ) : (
                  <div className="header-avatar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#059669', color: '#ffffff', fontWeight: 'bold', fontSize: '1rem', borderRadius: '50%', width: '36px', height: '36px' }}>
                    {(currentUser?.name || 'Company').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="profile-text">
                  <span className="profile-name">{currentUser?.name || 'Company Name'}</span>
                  <span className="profile-role">Company Account</span>
                </div>
                <ChevronDown size={16} className={`dropdown-icon ${isProfileDropdownOpen ? 'open' : ''}`} />
              </div>
              
              {isProfileDropdownOpen && (
                <div className="header-dropdown-menu">
                  <div className="dropdown-item" onClick={() => { handleNavigate('companyProfile'); setIsProfileDropdownOpen(false); }}>
                    Company Profile
                  </div>
                  <div className="dropdown-item" onClick={() => { handleNavigate('settings'); setIsProfileDropdownOpen(false); }}>
                    Settings
                  </div>
                  <div className="dropdown-divider"></div>
                  <div className="dropdown-item text-red" onClick={() => { if(onLogout) onLogout(); setIsProfileDropdownOpen(false); }}>
                    Logout
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {renderContent()}
      </main>
    </div>
  );
};

export default CompanyDashboard;
