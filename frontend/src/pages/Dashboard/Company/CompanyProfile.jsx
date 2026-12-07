import React, { useState, useEffect } from 'react';
import './CompanyProfile.css';
import { 
  Building2, MapPin, Phone, Mail, Globe, Pencil,
  CheckCircle2, Calendar, Users, Briefcase, Camera,
  FileText, Clock, Landmark, CreditCard, Building,
  Smartphone, Zap, Wrench, ChevronRight, Plus,
  ShieldCheck, Leaf, Star, MoreHorizontal, LayoutGrid,
  Image as ImageIcon, FileCheck, Truck, Paintbrush, Flower2,
  TrendingUp, ArrowRight, Upload, BadgeCheck, Droplet
} from 'lucide-react';
import { companyService } from '../../../services/companyService';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const LocationMarker = ({ position, setPosition, setAddress }) => {
  useMapEvents({
    click: async (e) => {
      const { lat, lng } = e.latlng;
      setPosition({ lat, lng });
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
        const data = await res.json();
        setAddress(data.display_name || "Unknown Address");
      } catch (err) {
        console.error("Failed to fetch address", err);
      }
    },
  });

  return position === null ? null : (
    <Marker position={position}></Marker>
  );
};

const RecenterMap = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.flyTo(position, map.getZoom());
    }
  }, [position, map]);
  return null;
};

const CompanyProfile = ({ onNavigate }) => {
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  // Location detection state
  const [detectedLocation, setDetectedLocation] = useState(null);
  const [detectedAddress, setDetectedAddress] = useState(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await companyService.getProfile();
        setProfileData(res);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleDetectLocation = async () => {
    setIsDetectingLocation(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser. Please click on the map to set your location.");
      setIsDetectingLocation(false);
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude: lat, longitude: lng } = position.coords;
        setDetectedLocation({ lat, lng });
        
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
          const data = await res.json();
          setDetectedAddress(data.display_name || "Unknown Address");
        } catch (err) {
          console.error("Failed to fetch address", err);
        }
        
        setIsDetectingLocation(false);
      },
      (err) => {
        console.error("Geolocation error:", err);
        setLocationError("GPS access denied or unavailable. Please allow location access in your browser, or click anywhere on the map to set it manually.");
        setIsDetectingLocation(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading company profile...</div>;
  if (error) return <div className="p-8 text-center text-red-500">Error loading company profile: {error}</div>;
  if (!profileData || !profileData.user) return null;

  return (
    <div className="company-profile-container">
      
      {/* Header Section */}
      <div className="cp-header">
        <div className="cp-header-left">
          <div className="cp-breadcrumbs">
            <span>Dashboard</span> <ChevronRight size={14} /> <span className="active">Company Profile</span>
          </div>
          <h1>Company Profile</h1>
          <p className="cp-subtitle">Manage your company information, showcase your work, and build trust in the community.</p>
        </div>
        <div className="cp-header-right">
          <button className="btn-edit-profile">
            <Pencil size={16} /> Edit Profile
          </button>
          <button className="btn-options">
            <MoreHorizontal size={18} />
          </button>
        </div>
      </div>

      {/* Hero Banner Card */}
      <div className="cp-hero-card" style={{ backgroundImage: `url('/company-banner.png')`, backgroundSize: 'cover', backgroundPosition: 'right center', backgroundColor: '#e2e8f0', minHeight: '200px' }}>
        <div className="cp-hero-content">
          <div className="cp-avatar-wrapper">
            {profileData.companyProfile?.companyLogoUrl ? (
              <img src={profileData.companyProfile.companyLogoUrl} alt="Company Logo" className="cp-avatar" />
            ) : (
              <div className="cp-avatar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#059669', color: '#ffffff', fontWeight: 'bold', fontSize: '2.5rem', borderRadius: '16px' }}>
                {(profileData.user.name || 'Company').charAt(0).toUpperCase()}
              </div>
            )}
            <button className="cp-avatar-edit-btn"><Camera size={14} /></button>
          </div>
          
          <div className="cp-hero-info">
            <div className="cp-hero-title-row">
              <h2>{profileData.user.name || 'Company Name'}</h2>
              <BadgeCheck size={20} className="text-green-600 ml-2" fill="#16a34a" color="white" />
            </div>
            <p className="cp-hero-tagline">Building Communities Through Collaborative Work</p>
            
            <div className="cp-hero-stats">
              <span className="stat-item"><MapPin size={14} /> {profileData.user.address?.city || 'Chandigarh'}, {profileData.user.address?.state || 'Punjab'}</span>
              <span className="stat-item"><Calendar size={14} /> Registered · {new Date(profileData.user.createdAt).getFullYear()}</span>
              <span className="stat-item"><Users size={14} /> {profileData.workersCount || '0'} Workers</span>
              <span className="stat-item"><Star size={14} /> {profileData.averageRating || '0.0'} ({profileData.totalReviews || 0} reviews)</span>
            </div>

            <div className="cp-hero-tags">
              <span className="service-tag">Construction</span>
              <span className="service-tag">Cleaning</span>
              <span className="service-tag">Maintenance</span>
              <span className="service-tag">Electrical</span>
              <span className="service-tag">Plumbing</span>
              <span className="service-tag-more">+3 more</span>
            </div>
          </div>

          <div className="bg-quote">
             <span>"People</span>
             <span>Progress</span>
             <span className="underline-text">Partnership"</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="cp-tabs">
        <button className={`tab-item ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
          <LayoutGrid size={16} /> Overview
        </button>
        <button className={`tab-item ${activeTab === 'gallery' ? 'active' : ''}`} onClick={() => setActiveTab('gallery')}>
          <ImageIcon size={16} /> Gallery
        </button>
        <button className={`tab-item ${activeTab === 'documents' ? 'active' : ''}`} onClick={() => setActiveTab('documents')}>
          <FileCheck size={16} /> Verified Documents
        </button>
        <button className={`tab-item ${activeTab === 'reviews' ? 'active' : ''}`} onClick={() => setActiveTab('reviews')}>
          <Star size={16} /> Reviews
        </button>
        <button className={`tab-item ${activeTab === 'areas' ? 'active' : ''}`} onClick={() => setActiveTab('areas')}>
          <MapPin size={16} /> Company Location
        </button>
      </div>

      {/* Main Grid Layout */}
      <div className="cp-main-grid">
        
        {/* Left Column */}
        <div className="cp-col-left">
          {/* About Company */}
          <div className="cp-card">
            <div className="cp-card-header">
              <div className="card-title"><FileText size={18} /> About Company</div>
              <button className="btn-edit-text"><Pencil size={12} /> Edit</button>
            </div>
            <div className="cp-card-body">
              <p className="about-text">
                {profileData.user.companyDescription || `${profileData.user.name} is a registered labour cooperative society dedicated to connecting skilled workers with opportunities across ${profileData.user.address?.city || 'the region'}. Our mission is to promote fair work, secure livelihoods, and strengthen communities through collaboration and trust.`}
              </p>
              <div className="about-badges">
                <div className="about-badge">
                  <div className="badge-icon bg-green-light"><Users size={20} className="text-green-600" /></div>
                  <span>Community<br/>Driven</span>
                </div>
                <div className="about-badge">
                  <div className="badge-icon bg-orange-light"><ShieldCheck size={20} className="text-orange-500" /></div>
                  <span>Verified<br/>Workers</span>
                </div>
                <div className="about-badge">
                  <div className="badge-icon bg-blue-light"><TrendingUp size={20} className="text-blue-500" /></div>
                  <span>Reliable<br/>Services</span>
                </div>
              </div>
            </div>
          </div>

          {/* Services Offered */}
          <div className="cp-card">
            <div className="cp-card-header">
              <div className="card-title"><Wrench size={18} /> Services Offered</div>
              <button className="btn-edit-text"><Pencil size={12} /> Edit</button>
            </div>
            <div className="cp-card-body">
              <div className="services-grid">
                <div className="service-pill"><Building2 size={16} className="text-green-600" /> Construction</div>
                <div className="service-pill"><Droplet size={16} className="text-blue-500" /> Cleaning</div>
                <div className="service-pill"><ShieldCheck size={16} className="text-purple-500" /> Maintenance</div>
                <div className="service-pill"><Zap size={16} className="text-orange-500" /> Electrical</div>
                <div className="service-pill"><Wrench size={16} className="text-red-500" /> Plumbing</div>
                <div className="service-pill"><Building size={16} className="text-amber-700" /> Carpentry</div>
                <div className="service-pill"><Paintbrush size={16} className="text-pink-500" /> Painting</div>
                <div className="service-pill"><Truck size={16} className="text-amber-800" /> Loading & Unloading</div>
                <div className="service-pill"><Flower2 size={16} className="text-green-500" /> Gardening</div>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Column */}
        <div className="cp-col-middle">
          {/* Company Details */}
          <div className="cp-card">
            <div className="cp-card-header">
              <div className="card-title"><Building2 size={18} /> Company Details</div>
              <button className="btn-edit-text"><Pencil size={12} /> Edit</button>
            </div>
            <div className="cp-card-body">
              <table className="details-table">
                <tbody>
                  <tr>
                    <td className="detail-label">Company Name</td>
                    <td className="detail-separator">:</td>
                    <td className="detail-value">{profileData.user.name}</td>
                  </tr>
                  <tr>
                    <td className="detail-label">Registration Number</td>
                    <td className="detail-separator">:</td>
                    <td className="detail-value">{profileData.user.registrationNumber || 'N/A'}</td>
                  </tr>
                  <tr>
                    <td className="detail-label">Email</td>
                    <td className="detail-separator">:</td>
                    <td className="detail-value">{profileData.user.email}</td>
                  </tr>
                  <tr>
                    <td className="detail-label">Phone</td>
                    <td className="detail-separator">:</td>
                    <td className="detail-value">{profileData.user.phone}</td>
                  </tr>
                  <tr>
                    <td className="detail-label">Address</td>
                    <td className="detail-separator">:</td>
                    <td className="detail-value">{profileData.user.address?.line1 || 'N/A'},<br/>{profileData.user.address?.city}, {profileData.user.address?.state} - {profileData.user.address?.zip}</td>
                  </tr>
                  <tr>
                    <td className="detail-label">Website</td>
                    <td className="detail-separator">:</td>
                    <td className="detail-value"><a href="#" className="text-green-600 underline">{'N/A'}</a></td>
                  </tr>
                  <tr>
                    <td className="detail-label">GST Number</td>
                    <td className="detail-separator">:</td>
                    <td className="detail-value">{profileData.user.gstNumber || 'N/A'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Company Location */}
          <div className="cp-card">
            <div className="cp-card-header">
              <div className="card-title"><MapPin size={18} /> Company Location</div>
              <button className="btn-edit-text" onClick={handleDetectLocation}>
                {isDetectingLocation ? 'Detecting...' : <><MapPin size={12} /> Detect Location</>}
              </button>
            </div>
            <div className="cp-card-body pb-0" style={{ paddingBottom: '15px' }}>
              {locationError && <p className="text-red-500 text-sm mb-2 px-4 pt-2">{locationError}</p>}
              <div className="areas-container" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div className="areas-map" style={{ height: '300px', width: '100%', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e2e8f0', zIndex: 1 }}>
                   <MapContainer 
                     center={detectedLocation ? [detectedLocation.lat, detectedLocation.lng] : [30.7333, 76.7794]} 
                     zoom={13} 
                     style={{ height: '100%', width: '100%' }}
                   >
                     <TileLayer
                       attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                       url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                     />
                     <LocationMarker 
                       position={detectedLocation ? [detectedLocation.lat, detectedLocation.lng] : [30.7333, 76.7794]} 
                       setPosition={(pos) => setDetectedLocation(pos.lat ? pos : { lat: pos[0], lng: pos[1] })}
                       setAddress={setDetectedAddress}
                     />
                     {detectedLocation && <RecenterMap position={[detectedLocation.lat, detectedLocation.lng]} />}
                   </MapContainer>
                </div>
                <div className="areas-list" style={{ padding: '10px 15px' }}>
                  <p className="flex items-start gap-2 text-gray-700 font-medium">
                    <MapPin size={18} className="text-green-600 mt-1 flex-shrink-0" /> 
                    <span>
                      {detectedAddress || [
                        profileData.user.address?.line1,
                        profileData.user.address?.city || 'Chandigarh',
                        profileData.user.address?.state || 'Punjab',
                        profileData.user.address?.zip ? `- ${profileData.user.address.zip}` : null
                      ].filter(Boolean).join(', ')}
                    </span>
                  </p>
                  {detectedLocation && (
                    <p className="text-sm text-gray-500 mt-2 ml-7">
                      Current GPS: {detectedLocation.lat.toFixed(4)}, {detectedLocation.lng.toFixed(4)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="cp-col-right">
          {/* Quote Card */}
          <div className="cp-quote-card">
            <div className="quote-icon-large">“</div>
            <p className="quote-text-main">
              Together<br/>we build a stronger<br/>tomorrow.
            </p>
            <div className="quote-line"></div>
          </div>

          {/* Stats Box */}
          <div className="cp-stats-box">
            <div className="stat-row">
              <div className="stat-icon-wrapper bg-green-light text-green-600"><Users size={20} /></div>
              <div className="stat-info">
                <h4>{profileData.workersCount || '0'}</h4>
                <span>Registered Workers</span>
              </div>
            </div>
            <div className="stat-row">
              <div className="stat-icon-wrapper bg-teal-light text-teal-600"><Briefcase size={20} /></div>
              <div className="stat-info">
                <h4>{profileData.completedJobs || '0'}</h4>
                <span>Projects Completed</span>
              </div>
            </div>
            <div className="stat-row">
              <div className="stat-icon-wrapper bg-orange-light text-orange-500"><Star size={20} fill="#f59e0b" /></div>
              <div className="stat-info">
                <h4>{profileData.averageRating || '0.0'}</h4>
                <span>Average Rating</span>
              </div>
            </div>
            <div className="stat-row">
              <div className="stat-icon-wrapper bg-orange-light text-orange-500"><Clock size={20} /></div>
              <div className="stat-info">
                <h4>{Math.max(1, new Date().getFullYear() - new Date(profileData.user.createdAt).getFullYear())} Years</h4>
                <span>In Service</span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="cp-actions-card">
            <div className="card-title mb-4"><Zap size={18} /> Quick Actions</div>
            <button className="btn-action-primary">
              <Pencil size={16} /> Edit Company Profile
            </button>
            <button className="btn-action-secondary">
              <Upload size={16} /> Upload Documents
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default CompanyProfile;
