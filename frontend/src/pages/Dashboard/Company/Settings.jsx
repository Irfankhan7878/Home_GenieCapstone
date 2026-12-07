import React, { useState, useEffect } from 'react';
import './Settings.css';
import { 
  Building2, 
  MapPin, 
  Image as ImageIcon, 
  Bell, 
  Shield, 
  Database, 
  AlertTriangle, 
  Search, 
  Trash2, 
  Upload, 
  ChevronRight, 
  Lock, 
  Smartphone, 
  Monitor, 
  Download, 
  Users, 
  MoreHorizontal, 
  Power, 
  Trash,
  ChevronDown,
  Clock
} from 'lucide-react';
import { companyService } from '../../../services/companyService';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('General');
  const tabs = ['General', 'Notifications', 'Security', 'Team Access', 'Preferences', 'Integrations'];
  
  const [settings, setSettings] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [settingsRes, profileRes] = await Promise.all([
          companyService.getSettings(),
          companyService.getProfile()
        ]);
        setSettings(settingsRes);
        setProfileData(profileRes);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading settings...</div>;
  if (error) return <div className="p-8 text-center text-red-500">Error loading settings: {error}</div>;

  const { user, profile } = profileData || {};

  const renderGeneral = () => (
    <div className="st-grid">
      <div className="st-col">
        <div className="st-card">
          <div className="st-card-header">
            <div className="st-icon-square green-light"><Building2 size={16} className="text-green" /></div>
            <div>
              <h4>Company Settings</h4>
              <span className="st-card-subtitle">Update your basic information and preferences.</span>
            </div>
          </div>
          <div className="st-card-body">
            <div className="st-form-group-full">
              <label>Company Name</label>
              <input type="text" defaultValue={profile?.companyName || user?.name || ''} className="st-input" />
            </div>
            <div className="st-form-row">
              <div className="st-form-group">
                <label>Email Address</label>
                <input type="email" defaultValue={user?.email || ''} className="st-input" />
              </div>
              <div className="st-form-group">
                <label>Phone Number</label>
                <input type="text" defaultValue={user?.phoneNumber || ''} className="st-input" />
              </div>
            </div>
            <div className="st-form-group-full">
              <label>Website</label>
              <input type="text" defaultValue={profile?.websiteUrl || ''} className="st-input" />
            </div>
            <div className="st-form-row">
              <div className="st-form-group">
                <label>Organization Type</label>
                <select className="st-select" defaultValue={profile?.companyType || 'Cooperative Society'}>
                  <option value="Cooperative Society">Cooperative Society</option>
                  <option value="Private Limited">Private Limited</option>
                  <option value="Proprietorship">Proprietorship</option>
                </select>
              </div>
              <div className="st-form-group">
                <label>Service Radius (km)</label>
                <input type="number" defaultValue="15" className="st-input" />
              </div>
            </div>
            <div className="st-card-footer-right">
              <button className="st-btn-save">Save Changes</button>
            </div>
          </div>
        </div>
      </div>
      
      <div className="st-col">
        <div className="st-card">
          <div className="st-card-header">
            <div className="st-icon-square green-light"><MapPin size={16} className="text-green" /></div>
            <div>
              <h4>Service Areas</h4>
              <span className="st-card-subtitle">Manage the areas where your cooperative operates.</span>
            </div>
          </div>
          <div className="st-card-body">
            <div className="st-search-box">
              <Search size={14} className="text-gray" />
              <input type="text" placeholder="Search location..." className="st-search-input" />
            </div>
            
            <ul className="st-list st-area-list">
              <li>
                <div className="st-list-left">
                  <MapPin size={14} className="text-green" />
                  <span>Chandigarh</span>
                  <span className="st-badge-primary">Primary</span>
                </div>
                <button className="st-btn-icon"><Trash2 size={14} className="text-gray" /></button>
              </li>
              <li>
                <div className="st-list-left">
                  <MapPin size={14} className="text-green" />
                  <span>Mohali</span>
                </div>
                <button className="st-btn-icon"><Trash2 size={14} className="text-gray" /></button>
              </li>
              <li>
                <div className="st-list-left">
                  <MapPin size={14} className="text-green" />
                  <span>Panchkula</span>
                </div>
                <button className="st-btn-icon"><Trash2 size={14} className="text-gray" /></button>
              </li>
              <li>
                <div className="st-list-left">
                  <MapPin size={14} className="text-green" />
                  <span>Zirakpur</span>
                </div>
                <button className="st-btn-icon"><Trash2 size={14} className="text-gray" /></button>
              </li>
              <li>
                <div className="st-list-left">
                  <MapPin size={14} className="text-green" />
                  <span>Kharar</span>
                </div>
                <button className="st-btn-icon"><Trash2 size={14} className="text-gray" /></button>
              </li>
            </ul>
            <button className="st-btn-outline-green mt-3">+ Add Service Area</button>
          </div>
        </div>
      </div>
      
      <div className="st-col">
        <div className="st-card">
          <div className="st-card-header">
            <div className="st-icon-square green-light"><ImageIcon size={16} className="text-green" /></div>
            <div>
              <h4>Profile Photo & Branding</h4>
              <span className="st-card-subtitle">Update your logo and branding details.</span>
            </div>
          </div>
          <div className="st-card-body">
            <div className="st-branding-top">
              {profile?.companyLogoUrl ? (
                <img src={profile.companyLogoUrl} alt="Logo" className="st-brand-logo" />
              ) : (
                <div className="st-brand-logo" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#059669', color: '#ffffff', fontWeight: 'bold', fontSize: '1.8rem', borderRadius: '12px', width: '80px', height: '80px' }}>
                  {(profile?.organizationName || 'C').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="st-brand-upload-info">
                <button className="st-btn-outline-green-small"><Upload size={12} /> Change Logo</button>
                <p className="st-text-tiny">Recommended size: 512 x 512<br/>PNG, JPG up to 2MB</p>
              </div>
            </div>
            
            <div className="st-form-group-full mt-2-5">
              <label>Tagline / Motto</label>
              <textarea 
                rows={3}
                defaultValue={profile?.description || "Empowering Local Talent, Building Stronger Communities"} 
                className="st-input st-textarea"
              />
            </div>
            <div className="st-card-footer-right">
              <button className="st-btn-save">Save</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderNotifications = () => (
    <div className="st-grid">
      <div className="st-col">
        <div className="st-card">
          <div className="st-card-header">
            <div className="st-icon-square green-light"><Bell size={16} className="text-green" /></div>
            <div>
              <h4>Notification Settings</h4>
              <span className="st-card-subtitle">Choose what notifications you want to receive.</span>
            </div>
          </div>
          <div className="st-card-body">
            <ul className="st-list st-toggle-list">
              <li>
                <div className="st-list-left-icon">
                  <Bell size={16} className="text-gray" />
                  <div className="st-list-text">
                    <strong>New Service Requests</strong>
                    <span>Get notified when a new request is assigned</span>
                  </div>
                </div>
                <div className={`st-toggle ${settings?.notifyNewRequests !== false ? 'on' : 'off'}`}></div>
              </li>
              <li>
                <div className="st-list-left-icon">
                  <Users size={16} className="text-gray" />
                  <div className="st-list-text">
                    <strong>Assignment Updates</strong>
                    <span>Worker accepts/rejects assignments</span>
                  </div>
                </div>
                <div className={`st-toggle ${settings?.notifyAssignmentUpdates !== false ? 'on' : 'off'}`}></div>
              </li>
              <li>
                <div className="st-list-left-icon">
                  <Clock size={16} className="text-gray" />
                  <div className="st-list-text">
                    <strong>Service Status Updates</strong>
                    <span>Service started or completed alerts</span>
                  </div>
                </div>
                <div className={`st-toggle ${settings?.notifyServiceStatus !== false ? 'on' : 'off'}`}></div>
              </li>
              <li>
                <div className="st-list-left-icon">
                  <AlertTriangle size={16} className="text-gray" />
                  <div className="st-list-text">
                    <strong>Emergency Requests</strong>
                    <span>Instant alerts for emergency requests</span>
                  </div>
                </div>
                <div className={`st-toggle ${settings?.notifyEmergencyRequests !== false ? 'on' : 'off'}`}></div>
              </li>
              <li>
                <div className="st-list-left-icon">
                  <Clock size={16} className="text-gray" />
                  <div className="st-list-text">
                    <strong>Payment Notifications</strong>
                    <span>Updates about payments and earnings</span>
                  </div>
                </div>
                <div className={`st-toggle ${settings?.notifyPayments !== false ? 'on' : 'off'}`}></div>
              </li>
              <li>
                <div className="st-list-left-icon">
                  <Shield size={16} className="text-gray" />
                  <div className="st-list-text">
                    <strong>System Announcements</strong>
                    <span>Important updates from Karmika</span>
                  </div>
                </div>
                <div className={`st-toggle ${settings?.notifySystemAnnouncements ? 'on' : 'off'}`}></div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );

  const renderSecurity = () => (
    <div className="st-grid">
      <div className="st-col">
        <div className="st-card">
          <div className="st-card-header">
            <div className="st-icon-square green-light"><Shield size={16} className="text-green" /></div>
            <div>
              <h4>Security Settings</h4>
              <span className="st-card-subtitle">Manage your account security.</span>
            </div>
          </div>
          <div className="st-card-body">
            <ul className="st-list st-link-list">
              <li className="cursor-pointer">
                <div className="st-list-left-icon">
                  <Lock size={16} className="text-gray" />
                  <div className="st-list-text">
                    <strong>Change Password</strong>
                    <span>Update your account password</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-gray-light" />
              </li>
              <li className="cursor-pointer">
                <div className="st-list-left-icon">
                  <Smartphone size={16} className="text-gray" />
                  <div className="st-list-text">
                    <strong>Two-Factor Authentication</strong>
                    <span>Add an extra layer of security</span>
                  </div>
                </div>
                <div className="st-right-action">
                  <span className="st-badge-red-light">Not Enabled</span>
                  <ChevronRight size={16} className="text-gray-light" />
                </div>
              </li>
              <li className="cursor-pointer">
                <div className="st-list-left-icon">
                  <Monitor size={16} className="text-gray" />
                  <div className="st-list-text">
                    <strong>Active Sessions</strong>
                    <span>Manage your logged-in devices</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-gray-light" />
              </li>
            </ul>
          </div>
        </div>
      </div>
      
      <div className="st-col">
        <div className="st-card">
          <div className="st-card-header">
            <div className="st-icon-square green-light"><Database size={16} className="text-green" /></div>
            <div>
              <h4>Data & Privacy</h4>
              <span className="st-card-subtitle">Manage your data and privacy preferences.</span>
            </div>
          </div>
          <div className="st-card-body">
            <ul className="st-list st-link-list">
              <li className="cursor-pointer">
                <div className="st-list-left-icon">
                  <Download size={16} className="text-gray" />
                  <div className="st-list-text">
                    <strong>Download My Data</strong>
                    <span>Get a copy of your company data</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-gray-light" />
              </li>
            </ul>
          </div>
        </div>
      </div>
      
      <div className="st-col">
        <div className="st-card border-red">
          <div className="st-card-header">
            <div className="st-icon-square bg-red-lightest"><AlertTriangle size={16} className="text-red" /></div>
            <div>
              <h4 className="text-red">Danger Zone</h4>
              <span className="st-card-subtitle">Irreversible account actions.</span>
            </div>
          </div>
          <div className="st-card-body">
            <div className="st-danger-action">
              <div className="st-list-left-icon">
                <Power size={16} className="text-red" />
                <div className="st-list-text">
                  <strong className="text-red">Deactivate Account</strong>
                  <span>Temporarily disable your account</span>
                </div>
              </div>
              <ChevronRight size={16} className="text-red" />
            </div>
            
            <div className="st-danger-action mt-2.5 bg-red-lightest">
              <div className="st-list-left-icon">
                <Trash size={16} className="text-red" />
                <div className="st-list-text">
                  <strong className="text-red">Delete Account</strong>
                  <span>Permanently delete your account</span>
                </div>
              </div>
              <ChevronRight size={16} className="text-red" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderTeamAccess = () => (
    <div className="st-grid">
      <div className="st-col">
        <div className="st-card">
          <div className="st-card-header">
            <div className="st-icon-square green-light"><Users size={16} className="text-green" /></div>
            <div>
              <h4>Team Access</h4>
              <span className="st-card-subtitle">Manage who can access this account.</span>
            </div>
          </div>
          <div className="st-card-body">
            <ul className="st-list st-team-list">
              <li>
                <div className="st-list-left-icon">
                  <div className="st-avatar-text bg-blue-light text-blue">RS</div>
                  <div className="st-list-text">
                    <div className="st-team-name"><strong>Rakesh Sharma</strong> <span className="st-role-badge bg-green-light text-green">Admin</span></div>
                    <span>rakesh@abccooperative.in</span>
                  </div>
                </div>
                <button className="st-btn-icon"><MoreHorizontal size={16} className="text-gray" /></button>
              </li>
              <li>
                <div className="st-list-left-icon">
                  <div className="st-avatar-text bg-purple-light text-purple">PM</div>
                  <div className="st-list-text">
                    <div className="st-team-name"><strong>Priya Mehta</strong> <span className="st-role-badge bg-teal-light text-teal">Manager</span></div>
                    <span>priya@abccooperative.in</span>
                  </div>
                </div>
                <button className="st-btn-icon"><MoreHorizontal size={16} className="text-gray" /></button>
              </li>
              <li>
                <div className="st-list-left-icon">
                  <div className="st-avatar-text bg-orange-light text-orange">VS</div>
                  <div className="st-list-text">
                    <div className="st-team-name"><strong>Vikram Singh</strong> <span className="st-role-badge bg-orange-light text-orange">Operator</span></div>
                    <span>vikram@abccooperative.in</span>
                  </div>
                </div>
                <button className="st-btn-icon"><MoreHorizontal size={16} className="text-gray" /></button>
              </li>
            </ul>
            <button className="st-btn-outline-green mt-3 w-100 justify-center">+ Add Team Member</button>
          </div>
        </div>
      </div>
    </div>
  );
  
  const renderTabContent = () => {
    switch (activeTab) {
      case 'General': return renderGeneral();
      case 'Notifications': return renderNotifications();
      case 'Security': return renderSecurity();
      case 'Team Access': return renderTeamAccess();
      default: return (
        <div className="p-8 text-center text-gray-500 mt-4">
          <div className="st-card" style={{ padding: '2rem' }}>
            <h4>{activeTab} Settings</h4>
            <p className="mt-2 text-gray" style={{ fontSize: '0.875rem' }}>This section is currently under development.</p>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="settings-container">
      
      {/* Top Header */}
      <div className="st-header-area">
        <div className="st-header-title">
          <h2>Settings</h2>
          <p>Manage your preferences, security, notifications and other configurations.</p>
        </div>
        
        {/* Settings Navigation Tabs */}
        <div className="st-tabs">
          {tabs.map((tab) => (
            <button 
              key={tab} 
              className={`st-tab-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab} {tab === 'Integrations' && <ChevronDown size={14} className="ml-1" />}
            </button>
          ))}
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="mt-4">
        {renderTabContent()}
      </div>

    </div>
  );
};

export default Settings;
