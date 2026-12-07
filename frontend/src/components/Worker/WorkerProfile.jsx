import React, { useState, useEffect, useRef } from 'react';
import './WorkerProfile.css';
import { workerService } from '../../services/workerService';
import { cloudinaryService } from '../../services/cloudinaryService';
import { workerDocumentStore } from '../../services/workerDocumentStore';

export default function WorkerProfile({ onNavigate, currentUser }) {
  const [activeTab, setActiveTab] = useState('Overview');
  const [activeEditModal, setActiveEditModal] = useState(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Initial State initialized from user
  const [profile, setProfile] = useState({
    name: currentUser?.name || "Worker Name",
    role: currentUser?.profession || "Profession",
    isVerified: currentUser?.isVerified ?? false,
    rating: currentUser?.rating || 0,
    reviewCount: currentUser?.reviewCount || 0,
    location: currentUser?.location || "Location Not Set",
    serviceRadius: "10 km radius",
    serviceRadiusValue: 10,
    visibility: "Visible to companies",
    avatar: currentUser?.profilePictureUrl || currentUser?.avatarUrl || null,

    // About Me
    about: "No bio provided yet.",
    experienceYears: "0 Years",
    hoursType: "Flexible Hours",
    proType: "Local Professional",

    // Service Area
    areaLocation: "Not Set",
    areaRadius: "10 km",

    // Skills & Services
    primarySkill: "Not Set",
    otherSkills: [],

    // Availability
    workingHours: "10:00 AM – 10:00 PM",
    workingDays: "Mon – Sat",
    availableFor: [],

    // Work Experience
    experiences: [],

    // Documents
    documents: [],

    // Quick Stats
    quickStats: {
      yearsExp: "0",
      avgRating: "0.0",
      totalReviews: "0",
      completedJobs: "0"
    },

    // Reviews
    reviews: []
  });

  // Modal edit form states
  const [formData, setFormData] = useState({});

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Ref for hidden file input
  const fileInputRef = useRef(null);

  // Trigger hidden file input click
  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  // Handle file selection and upload to Cloudinary
  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const uploadedUrl = await cloudinaryService.uploadImage(file);
      setProfile(prev => ({ ...prev, avatar: uploadedUrl }));
      showToast('Profile picture updated successfully!');
    } catch (err) {
      console.error('Image upload error:', err);
      showToast('Failed to upload profile picture.');
    }
  };

  // Fetch real profile on mount and sync documents
  useEffect(() => {
    let isMounted = true;

    const syncDocs = () => {
      const storedDocs = workerDocumentStore.getStoredDocs();
      if (Array.isArray(storedDocs) && storedDocs.length > 0 && isMounted) {
        const mappedDocs = storedDocs.map((d) => ({
          id: d.id,
          type: d.documentType === 'aadhaar' ? 'Aadhaar ID Proof' : d.documentType === 'pan' ? 'PAN Card' : d.documentType === 'skill_certificate' ? 'Skill Certificate' : d.documentType === 'police_verification' ? 'Police Clearance' : 'Address Proof',
          status: d.verificationStatus === 'approved' ? 'Verified' : d.verificationStatus === 'under_review' ? 'Pending' : 'Action Needed',
          icon: d.documentType === 'aadhaar' ? '🪪' : d.documentType === 'pan' ? '💳' : d.documentType === 'police_verification' ? '👮' : d.documentType === 'skill_certificate' ? '🛡️' : '📍',
          color: d.verificationStatus === 'approved' ? 'green' : 'orange'
        }));
        setProfile(prev => ({ ...prev, documents: mappedDocs }));
      }
    };

    const loadProfile = async () => {
      syncDocs();
      const token = workerService.getToken();
      if (!token) return;

      try {
        const [profRes, revRes, jobsRes] = await Promise.allSettled([
          workerService.getProfile(),
          workerService.getReviews(),
          workerService.getMyJobs()
        ]);

        if (isMounted && profRes.status === 'fulfilled' && profRes.value) {
          const data = profRes.value;
          
          let fetchedReviews = [];
          let revStats = { avgRating: '0.0', totalReviews: '0' };
          if (revRes.status === 'fulfilled' && revRes.value) {
            fetchedReviews = revRes.value.reviews || [];
            revStats.avgRating = revRes.value.averageRating?.toFixed(1) || '0.0';
            revStats.totalReviews = revRes.value.totalReviews?.toString() || '0';
          }

          let completedJobsCount = '0';
          if (jobsRes.status === 'fulfilled' && jobsRes.value) {
            completedJobsCount = jobsRes.value.filter(j => j.status === 'completed').length.toString();
          }

          setProfile(prev => ({
            ...prev,
            name: data.user?.name || prev.name,
            role: data.profile?.profession || prev.role,
            isVerified: data.verification?.status === 'approved',
            rating: parseFloat(revStats.avgRating) || 0,
            reviewCount: parseInt(revStats.totalReviews) || 0,
            location: data.address?.city ? `${data.address.city}, ${data.address.state || ''}` : prev.location,
            serviceRadius: data.profile?.serviceRadius ? `${data.profile.serviceRadius} km radius` : prev.serviceRadius,
            serviceRadiusValue: data.profile?.serviceRadius || prev.serviceRadiusValue,
            about: data.profile?.profile || 'No about me provided.',
            experienceYears: data.profile?.experience ? `${data.profile.experience} Years` : '0 Years',
            avatar: data.profile?.profilePictureUrl || data.profile?.facePhotoUrl || data.user?.profilePictureUrl || currentUser?.profilePictureUrl || currentUser?.avatarUrl || prev.avatar,
            primarySkill: data.profile?.profession || 'Not Set',
            quickStats: {
              ...prev.quickStats,
              yearsExp: data.profile?.experience ? `${data.profile.experience}+` : '0',
              avgRating: revStats.avgRating,
              totalReviews: revStats.totalReviews,
              completedJobs: completedJobsCount
            },
            reviews: fetchedReviews.length > 0 ? fetchedReviews.map(r => ({
              id: r.id,
              name: r.customerName || 'Customer',
              avatar: user3Img, // Fallback avatar for reviews
              rating: r.rating,
              comment: r.comment || 'No comment provided.',
              date: new Date(r.createdAt).toLocaleDateString()
            })) : [],
            experiences: [] // Wipe out fake experience if not provided by backend
          }));
        }
      } catch (err) {
        console.warn('Profile sync note:', err.message);
      }
    };

    loadProfile();
    const unsub = workerDocumentStore.subscribe(() => {
      syncDocs();
    });

    return () => { 
      isMounted = false; 
      unsub();
    };
  }, [currentUser]);

  const handleOpenEdit = (modalName) => {
    setActiveEditModal(modalName);
    setFormData({ ...profile });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setProfile(prev => ({
      ...prev,
      ...formData,
      quickStats: {
        ...prev.quickStats,
        yearsExp: `${parseInt(formData.experienceYears) || formData.experienceYears || '5'}+`
      }
    }));
    setActiveEditModal(null);

    try {
      if (workerService.getToken()) {
        await workerService.updateProfile({
          profession: formData.primarySkill || formData.role,
          experience: parseInt(formData.experienceYears) || 5,
          serviceRadius: parseInt(formData.serviceRadiusValue) || 10,
          profile: formData.about,
        });
      }
      showToast("Profile details updated successfully!");
    } catch (err) {
      showToast(err.message || "Saved locally.");
    }
  };

  const tabs = ['Overview', 'Skills', 'Experience', 'Service Area', 'Availability', 'Reviews'];

  return (
    <div className="worker-profile-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="profile-toast shadow-lg">
          <span className="toast-icon">✓</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP NAVIGATION / ACTION BAR */}
      <div className="profile-top-bar">
        <button
          type="button"
          className="back-dash-btn"
          onClick={() => onNavigate('/worker/dashboard')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Back to Dashboard
        </button>
      </div>

      {/* HERO PROFILE BANNER CARD (Dashboard-style clean white card) */}
      <div className="profile-banner-card">
        <div className="profile-banner-main">
          <div className="profile-banner-left">
            <div className="profile-avatar-wrapper">
              {profile.avatar && !profile.avatar.includes('testimonial-user2') ? (
                <img 
                  src={profile.avatar} 
                  alt={profile.name} 
                  className="profile-banner-avatar" 
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <div className="profile-banner-avatar-initials">
                  {(profile.name?.trim()?.[0] || 'W').toUpperCase()}
                </div>
              )}
              <button
                type="button"
                className="profile-avatar-edit-badge"
                title="Change Profile Picture"
                onClick={triggerFileSelect}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </button>
              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </div>

            <div className="profile-banner-details">
              <div className="profile-name-row">
                <h1 className="profile-worker-name">{profile.name}</h1>
                {profile.isVerified && (
                  <span className="profile-verified-badge">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Verified Worker
                  </span>
                )}
              </div>

              <p className="profile-worker-role">{profile.role}</p>

              <div className="profile-banner-meta-row">
                <span className="profile-meta-item location">
                  📍 {profile.location}
                </span>
                <span className="profile-meta-item radius">
                  🗺️ {profile.serviceRadius}
                </span>
                <span className="profile-meta-item rating">
                  ⭐ <strong>{profile.rating}</strong> ({profile.reviewCount} reviews)
                </span>
              </div>
            </div>
          </div>

          {/* Profile Visibility Status Box */}
          <div className="profile-visibility-card">
            <div className="visibility-header-line">
              <div className="visibility-icon-title">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#00875a" strokeWidth="2.2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <span>Profile Visibility</span>
              </div>
              <button
                type="button"
                className="visibility-edit-btn"
                onClick={() => handleOpenEdit('visibility')}
              >
                Edit
              </button>
            </div>
            <span className="visibility-status-text">{profile.visibility}</span>
          </div>
        </div>

        {/* SUB NAVIGATION TABS */}
        <div className="profile-nav-tabs">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`profile-tab-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* MAIN TWO COLUMN LAYOUT */}
      <div className="profile-grid-layout">
        {/* LEFT COLUMN - MAIN SECTIONS (68%) */}
        <div className="profile-left-col">
          {/* SECTION 1: ABOUT ME */}
          {(activeTab === 'Overview' || activeTab === 'Skills') && (
            <div className="profile-section-card">
              <div className="section-card-header">
                <h2 className="section-card-title">About Me</h2>
                <button
                  type="button"
                  className="edit-section-btn"
                  onClick={() => handleOpenEdit('about')}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  Edit
                </button>
              </div>
              <p className="about-bio-text">{profile.about}</p>

              <div className="about-highlights-row">
                <div className="highlight-chip">
                  <div className="highlight-icon-box green">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                  </div>
                  <div className="highlight-text-wrap">
                    <span className="highlight-title">{profile.experienceYears}</span>
                    <span className="highlight-sub">Experience</span>
                  </div>
                </div>

                <div className="highlight-chip">
                  <div className="highlight-icon-box teal">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                  <div className="highlight-text-wrap">
                    <span className="highlight-title">{profile.hoursType}</span>
                    <span className="highlight-sub">Hours</span>
                  </div>
                </div>

                <div className="highlight-chip">
                  <div className="highlight-icon-box orange">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                  </div>
                  <div className="highlight-text-wrap">
                    <span className="highlight-title">{profile.proType}</span>
                    <span className="highlight-sub">Professional</span>
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* SECTION 3: SKILLS & SERVICES */}
          {(activeTab === 'Overview' || activeTab === 'Skills') && (
            <div className="profile-section-card">
              <div className="section-card-header">
                <h2 className="section-card-title">Skills & Services</h2>
                <button
                  type="button"
                  className="edit-section-btn"
                  onClick={() => handleOpenEdit('skills')}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  Edit
                </button>
              </div>

              <div className="skills-block">
                <span className="skills-group-label">Primary Skill</span>
                <div className="primary-skill-pill">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                  </svg>
                  <span>{profile.primarySkill}</span>
                </div>

                <span className="skills-group-label" style={{ marginTop: '20px' }}>Other Skills</span>
                <div className="other-skills-grid">
                  {profile.otherSkills.slice(0, 4).map((skill, idx) => (
                    <span key={idx} className="skill-item-tag">{skill}</span>
                  ))}
                  {profile.otherSkills.length > 4 && (
                    <span className="skill-item-tag more">+{profile.otherSkills.length - 4} more</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: AVAILABILITY */}
          {(activeTab === 'Overview' || activeTab === 'Availability') && (
            <div className="profile-section-card">
              <div className="section-card-header">
                <h2 className="section-card-title">Availability</h2>
                <button
                  type="button"
                  className="edit-section-btn"
                  onClick={() => handleOpenEdit('availability')}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  Edit
                </button>
              </div>

              <div className="availability-body">
                <div className="avail-hours-row">
                  <div className="avail-clock-icon">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00875a" strokeWidth="2.2">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                  <div>
                    <span className="avail-label-text">Working Hours</span>
                    <h3 className="avail-time-value">{profile.workingHours}</h3>
                    <span className="avail-days-tag">{profile.workingDays}</span>
                  </div>
                </div>

                <div className="available-for-group">
                  <span className="skills-group-label">Available For</span>
                  <div className="available-pills-row">
                    {profile.availableFor.map((item, idx) => (
                      <span key={idx} className="avail-pill-item">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 5: WORK EXPERIENCE */}
          {(activeTab === 'Overview' || activeTab === 'Experience') && (
            <div className="profile-section-card">
              <div className="section-card-header">
                <h2 className="section-card-title">Work Experience</h2>
                <button
                  type="button"
                  className="edit-section-btn"
                  onClick={() => handleOpenEdit('experience')}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  Edit
                </button>
              </div>

              <div className="experience-timeline">
                {profile.experiences.map((exp, idx) => (
                  <div key={exp.id} className="timeline-item">
                    <div className={`timeline-node-icon ${idx === 0 ? 'green' : 'blue'}`}>
                      {idx === 0 ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                      )}
                    </div>

                    <div className="timeline-content">
                      <h3 className="exp-company-title">{exp.company}</h3>
                      <span className="exp-role-name">{exp.role}</span>
                      <span className="exp-period-text">{exp.period}</span>

                      <ul className="exp-bullets-list">
                        {exp.bullets.map((b, bIdx) => (
                          <li key={bIdx}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 6: DOCUMENTS */}
          {(activeTab === 'Overview' || activeTab === 'Overview') && (
            <div className="profile-section-card">
              <div className="section-card-header">
                <h2 className="section-card-title">Documents</h2>
                <button
                  type="button"
                  className="link-view-all-btn"
                  onClick={() => onNavigate('/worker/documents')}
                >
                  View All
                </button>
              </div>

              <div className="documents-cards-grid">
                {profile.documents.map((doc) => (
                  <div key={doc.id} className="doc-card-item">
                    <div className={`doc-icon-box ${doc.color}`}>
                      <span>{doc.icon}</span>
                    </div>
                    <div className="doc-meta-info">
                      <span className="doc-type-title">{doc.type}</span>
                      <span className={`doc-status-badge ${doc.status.toLowerCase().replace(' ', '-')}`}>
                        {doc.status === 'Verified' && '✔ Verified'}
                        {doc.status === 'Pending' && '⚡ Pending'}
                        {doc.status === 'Not Uploaded' && 'Not Uploaded'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN - SIDEBAR WIDGETS (32%) */}
        <div className="profile-right-col">
          {/* WIDGET 1: QUICK STATS */}
          <div className="profile-widget-card">
            <h3 className="widget-title">Quick Stats</h3>
            <div className="quick-stats-grid">
              <div className="stat-square-box">
                <div className="stat-icon-circle green">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </div>
                <div className="stat-square-data">
                  <span className="stat-val">{profile.quickStats.yearsExp}</span>
                  <span className="stat-lbl">Years Experience</span>
                </div>
              </div>

              <div className="stat-square-box">
                <div className="stat-icon-circle amber">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </div>
                <div className="stat-square-data">
                  <span className="stat-val">{profile.quickStats.avgRating}</span>
                  <span className="stat-lbl">Average Rating</span>
                </div>
              </div>

              <div className="stat-square-box">
                <div className="stat-icon-circle blue">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </div>
                <div className="stat-square-data">
                  <span className="stat-val">{profile.quickStats.totalReviews}</span>
                  <span className="stat-lbl">Total Reviews</span>
                </div>
              </div>

              <div className="stat-square-box">
                <div className="stat-icon-circle mint">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                  </svg>
                </div>
                <div className="stat-square-data">
                  <span className="stat-val">{profile.quickStats.completedJobs}</span>
                  <span className="stat-lbl">Completed Jobs</span>
                </div>
              </div>
            </div>
          </div>

          {/* WIDGET 2: RECENT REVIEWS */}
          {(activeTab === 'Overview' || activeTab === 'Reviews') && (
            <div className="profile-widget-card">
              <div className="widget-header-flex">
                <h3 className="widget-title">Recent Reviews</h3>
                {profile.reviews.length > 0 && (
                  <button
                    type="button"
                    className="widget-link-btn"
                    onClick={() => onNavigate('/worker/reviews')}
                  >
                    View All
                  </button>
                )}
              </div>

              <div className="recent-reviews-list">
                {profile.reviews.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>No recent reviews yet.</div>
                ) : (
                  profile.reviews.map((rev) => (
                    <div key={rev.id} className="review-card-item">
                      <div className="review-user-row">
                        <img src={rev.avatar} alt={rev.name} className="review-user-img" />
                        <div className="review-user-info">
                          <span className="review-user-name">{rev.name}</span>
                          <div className="review-stars-row">
                            <span className="stars-gold">{"★".repeat(Math.floor(rev.rating))}</span>
                            <span className="stars-val">{rev.rating.toFixed(1)}</span>
                          </div>
                        </div>
                      </div>
                      <p className="review-comment-quote">"{rev.comment}"</p>
                      <span className="review-date-text">{rev.date}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* WIDGET 3: COMMUNITY IMPACT BANNER */}
          <div className="community-impact-banner">
            <div className="impact-illustration-box">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#00875a" strokeWidth="1.8">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="#d1fae5" />
                <path d="M12 8v8" />
                <path d="M8 12h8" />
              </svg>
              <div className="impact-sprout-badge">🌱</div>
            </div>
            <div className="impact-content-text">
              <h4 className="impact-headline">Your work builds stronger communities.</h4>
              <p className="impact-subhead">Thank you for being a part of Karmika!</p>
            </div>
          </div>
        </div>
      </div>

      {/* EDIT MODAL DIALOGS */}
      {activeEditModal && (
        <div className="modal-backdrop-overlay" onClick={() => setActiveEditModal(null)}>
          <div className="modal-dialog-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-row">
              <h3 className="modal-title-text">
                Edit {activeEditModal === 'about' && 'About Me & Basic Info'}
                {activeEditModal === 'service-area' && 'Service Area & Radius'}
                {activeEditModal === 'skills' && 'Skills & Services'}
                {activeEditModal === 'availability' && 'Working Hours & Shifts'}
                {activeEditModal === 'experience' && 'Work Experience'}
                {activeEditModal === 'visibility' && 'Profile Visibility'}
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setActiveEditModal(null)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="modal-form-content">
              <div className="modal-scrollable-fields">
                {activeEditModal === 'about' && (
                  <>
                    <div className="form-group-field">
                      <label className="field-label">Full Name</label>
                    <input
                      type="text"
                      className="field-input"
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group-field">
                    <label className="field-label">Primary Profession / Role</label>
                    <input
                      type="text"
                      className="field-input"
                      value={formData.role || ''}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group-field">
                    <label className="field-label">Total Experience (Years)</label>
                    <input
                      type="text"
                      className="field-input"
                      placeholder="e.g. 5 Years or 2 Years"
                      value={formData.experienceYears || ''}
                      onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group-field">
                    <label className="field-label">Working Hours & Shift Type</label>
                    <select
                      className="field-select"
                      value={formData.hoursType || 'Flexible Hours'}
                      onChange={(e) => setFormData({ ...formData, hoursType: e.target.value })}
                    >
                      <option value="Flexible Hours">Flexible Hours</option>
                      <option value="Full-Time (8 AM – 6 PM)">Full-Time (8 AM – 6 PM)</option>
                      <option value="Part-Time (Evening)">Part-Time (Evening)</option>
                      <option value="On-Demand Shifts">On-Demand Shifts</option>
                      <option value="24/7 Emergency Dispatch">24/7 Emergency Dispatch</option>
                    </select>
                  </div>
                  <div className="form-group-field">
                    <label className="field-label">Professional Level / Badge Type</label>
                    <select
                      className="field-select"
                      value={formData.proType || 'Local Professional'}
                      onChange={(e) => setFormData({ ...formData, proType: e.target.value })}
                    >
                      <option value="Local Professional">Local Professional (Standard local tradesperson)</option>
                      <option value="Certified Specialist">Certified Specialist (ITI / Trade certified)</option>
                      <option value="Master Tradesperson">Master Tradesperson (8+ years master craftsman)</option>
                      <option value="Independent Contractor">Independent Contractor</option>
                    </select>
                  </div>
                  <div className="form-group-field">
                    <label className="field-label">About Me (Bio)</label>
                    <textarea
                      rows="4"
                      className="field-textarea"
                      value={formData.about || ''}
                      onChange={(e) => setFormData({ ...formData, about: e.target.value })}
                      required
                    />
                  </div>
                </>
              )}

              {activeEditModal === 'service-area' && (
                <>
                  <div className="form-group-field">
                    <label className="field-label">City / Location</label>
                    <input
                      type="text"
                      className="field-input"
                      value={formData.areaLocation || ''}
                      onChange={(e) => setFormData({ ...formData, areaLocation: e.target.value, location: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group-field">
                    <label className="field-label">Service Radius: {formData.areaRadius}</label>
                    <input
                      type="range"
                      min="1"
                      max="50"
                      className="field-range"
                      value={parseInt(formData.areaRadius) || 10}
                      onChange={(e) => setFormData({ ...formData, areaRadius: `${e.target.value} km`, serviceRadius: `${e.target.value} km radius` })}
                    />
                  </div>
                </>
              )}

              {activeEditModal === 'skills' && (
                <>
                  <div className="form-group-field">
                    <label className="field-label">Primary Skill</label>
                    <input
                      type="text"
                      className="field-input"
                      value={formData.primarySkill || ''}
                      onChange={(e) => setFormData({ ...formData, primarySkill: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group-field">
                    <label className="field-label">Other Skills (comma separated)</label>
                    <input
                      type="text"
                      className="field-input"
                      value={Array.isArray(formData.otherSkills) ? formData.otherSkills.join(', ') : formData.otherSkills}
                      onChange={(e) => setFormData({ ...formData, otherSkills: e.target.value.split(',').map(s => s.trim()) })}
                    />
                  </div>
                </>
              )}

              {activeEditModal === 'availability' && (
                <>
                  <div className="form-group-field">
                    <label className="field-label">Working Hours</label>
                    <input
                      type="text"
                      className="field-input"
                      value={formData.workingHours || ''}
                      onChange={(e) => setFormData({ ...formData, workingHours: e.target.value })}
                      placeholder="e.g. 10:00 AM – 10:00 PM"
                    />
                  </div>
                  <div className="form-group-field">
                    <label className="field-label">Working Days</label>
                    <input
                      type="text"
                      className="field-input"
                      value={formData.workingDays || ''}
                      onChange={(e) => setFormData({ ...formData, workingDays: e.target.value })}
                      placeholder="e.g. Mon – Sat"
                    />
                  </div>
                </>
              )}

              {activeEditModal === 'experience' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {(formData.experiences || []).map((exp, idx) => (
                    <div key={exp.id || idx} className="exp-editor-card">
                      <div className="exp-editor-header">
                        <span className="exp-editor-title">Experience #{idx + 1}</span>
                        <button
                          type="button"
                          className="exp-remove-btn"
                          onClick={() => {
                            const updated = formData.experiences.filter((_, i) => i !== idx);
                            setFormData({ ...formData, experiences: updated });
                          }}
                        >
                          Remove
                        </button>
                      </div>

                      <div className="form-group-field">
                        <label className="field-label">Company / Workplace Name</label>
                        <input
                          type="text"
                          className="field-input"
                          placeholder="e.g. ABC Electrical Services or Self Employed"
                          value={exp.company || ''}
                          onChange={(e) => {
                            const updated = [...formData.experiences];
                            updated[idx] = { ...updated[idx], company: e.target.value };
                            setFormData({ ...formData, experiences: updated });
                          }}
                          required
                        />
                      </div>

                      <div className="form-group-field">
                        <label className="field-label">Job Role / Title</label>
                        <input
                          type="text"
                          className="field-input"
                          placeholder="e.g. Senior Electrician"
                          value={exp.role || ''}
                          onChange={(e) => {
                            const updated = [...formData.experiences];
                            updated[idx] = { ...updated[idx], role: e.target.value };
                            setFormData({ ...formData, experiences: updated });
                          }}
                          required
                        />
                      </div>

                      <div className="form-group-field">
                        <label className="field-label">Time Period & Duration</label>
                        <input
                          type="text"
                          className="field-input"
                          placeholder="e.g. Jan 2021 – Present (5 years)"
                          value={exp.period || ''}
                          onChange={(e) => {
                            const updated = [...formData.experiences];
                            updated[idx] = { ...updated[idx], period: e.target.value };
                            setFormData({ ...formData, experiences: updated });
                          }}
                          required
                        />
                      </div>

                      <div className="form-group-field">
                        <label className="field-label">Responsibilities / Key Highlights (one per line)</label>
                        <textarea
                          rows="2"
                          className="field-textarea"
                          placeholder="Wiring & installation&#10;Client handling and diagnostics"
                          value={Array.isArray(exp.bullets) ? exp.bullets.join('\n') : (exp.bullets || '')}
                          onChange={(e) => {
                            const updated = [...formData.experiences];
                            updated[idx] = { ...updated[idx], bullets: e.target.value.split('\n').filter(Boolean) };
                            setFormData({ ...formData, experiences: updated });
                          }}
                        />
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="exp-add-btn"
                    onClick={() => {
                      const newExp = {
                        id: Date.now(),
                        company: '',
                        role: formData.primarySkill || formData.role || 'Professional',
                        period: 'Present',
                        bullets: ['Quality service delivery', 'Customer satisfaction']
                      };
                      setFormData({
                        ...formData,
                        experiences: [...(formData.experiences || []), newExp]
                      });
                    }}
                  >
                    + Add New Work Experience Entry
                  </button>
                </div>
              )}

              {activeEditModal === 'visibility' && (
                <div className="form-group-field">
                  <label className="field-label">Select Visibility</label>
                  <select
                    className="field-select"
                    value={formData.visibility || ''}
                    onChange={(e) => setFormData({ ...formData, visibility: e.target.value })}
                  >
                    <option value="Visible to companies">Visible to companies</option>
                    <option value="Visible to all users">Visible to all users</option>
                    <option value="Private / Hidden">Private / Hidden</option>
                  </select>
                </div>
              )}
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setActiveEditModal(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-save-btn">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MAP VIEW MODAL */}
      {showMapModal && (
        <div className="modal-backdrop-overlay" onClick={() => setShowMapModal(false)}>
          <div className="modal-dialog-box map-modal-size" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-row">
              <h3 className="modal-title-text">Service Location & Radius Map</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowMapModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="interactive-map-preview">
              <div className="map-radar-ring outer pulse"></div>
              <div className="map-radar-ring inner pulse"></div>
              <div className="map-pin-center large">
                📍
              </div>
              <div className="map-overlay-card">
                <h4>{profile.location}</h4>
                <p>Coverage: {profile.serviceRadius} around center point</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
