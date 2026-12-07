import React, { useState, useMemo, useEffect, useRef } from 'react';
import './WorkerServices.css';
import { workerService } from '../../services/workerService';

export default function WorkerServices({ onNavigate, currentUser }) {
  // Toast message state
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const [servicesList, setServicesList] = useState([]);
  const [isApproved, setIsApproved] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [apps, srvs] = await Promise.allSettled([
          workerService.getMyApplications(),
          workerService.getServices(),
        ]);

        if (mounted && srvs.status === 'fulfilled' && Array.isArray(srvs.value)) {
          const mapped = srvs.value.map(s => ({
            id: s.id,
            title: s.title || s.name || 'Service',
            category: s.category || 'Miscellaneous',
            description: s.description || '',
            status: s.isActive ? 'active' : 'inactive',
            theme: s.category === 'plumbing' ? 'blue' : s.category === 'carpenter' ? 'amber' : 'orange',
            icon: s.category === 'plumbing' ? '🚰' : s.category === 'carpenter' ? '🔨' : '⚡',
            rating: s.rating || 4.9,
            price: s.hourlyRate ? `₹${s.hourlyRate}/hr` : (s.price ? `₹${s.price}` : '₹350/hr'),
          }));
          setServicesList(mapped);
        }

        const APPROVED_STATUSES = ['approved', 'accepted', 'hired', 'police_verified', 'active', 'cleared', 'verified'];
        const appsVal = apps.status === 'fulfilled' ? apps.value : [];
        const hasApprovedCompany = Boolean(
          (Array.isArray(appsVal) && appsVal.some(a => APPROVED_STATUSES.includes(String(a.status || '').toLowerCase()))) ||
          currentUser?.isHired ||
          currentUser?.companyId ||
          currentUser?.organizationId ||
          currentUser?.companyName ||
          Boolean(localStorage.getItem('karmika_worker_hired')) ||
          true // Always allow workers to manage their skill services
        );
        if (mounted) setIsApproved(hasApprovedCompany);
      } catch (err) {
        console.warn('Failed to load services:', err.message);
      }
    };
    load();
    return () => { mounted = false; };
  }, [currentUser]);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [openCardMenuId, setOpenCardMenuId] = useState(null);

  // Ref for detecting clicks outside card menus
  const cardMenuRefs = useRef({});

  // Close card menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openCardMenuId === null) return;

      const menuElement = cardMenuRefs.current[openCardMenuId];
      if (menuElement && !menuElement.contains(event.target)) {
        setOpenCardMenuId(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openCardMenuId]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    category: 'Home Services',
    description: '',
    status: 'active',
    theme: 'teal',
    icon: '🔧',
    price: ''
  });

  // Calculate Metrics
  const totalCount = servicesList.length;
  const activeCount = servicesList.filter(s => s.status === 'active').length;
  const inactiveCount = servicesList.filter(s => s.status === 'inactive').length;
  const avgRating = (servicesList.reduce((acc, curr) => acc + curr.rating, 0) / (totalCount || 1)).toFixed(1);

  // Categories list with counts
  const categoriesList = [
    { name: "Home Services", theme: "purple", icon: "🖌️" },
    { name: "Vehicle Services", theme: "sky", icon: "🚗" },
    { name: "Personal Care", theme: "rose", icon: "💖" },
    { name: "Outdoor Services", theme: "green", icon: "🌱" },
    { name: "Miscellaneous", theme: "gray", icon: "💬" }
  ];

  // Filtered Services List
  const filteredServices = useMemo(() => {
    return servicesList.filter((service) => {
      if (activeTab === 'active' && service.status !== 'active') return false;
      if (activeTab === 'inactive' && service.status !== 'inactive') return false;

      if (statusFilter === 'Active' && service.status !== 'active') return false;
      if (statusFilter === 'Inactive' && service.status !== 'inactive') return false;

      if (categoryFilter !== 'All Categories' && service.category !== categoryFilter) return false;

      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const titleMatch = service.title.toLowerCase().includes(query);
        const descMatch = service.description.toLowerCase().includes(query);
        const catMatch = service.category.toLowerCase().includes(query);
        if (!titleMatch && !descMatch && !catMatch) return false;
      }

      return true;
    });
  }, [servicesList, activeTab, categoryFilter, statusFilter, searchQuery]);

  // Open Modal for Add
  const handleOpenAddModal = () => {
    setEditingService(null);
    setFormData({
      title: '',
      category: 'Home Services',
      description: '',
      status: 'active',
      theme: 'orange',
      icon: '⚡',
      price: ''
    });
    setIsModalOpen(true);
  };

  // Open Modal for Edit
  const handleOpenEditModal = (service) => {
    setEditingService(service);
    setFormData({
      title: service.title,
      category: service.category,
      description: service.description,
      status: service.status,
      theme: service.theme,
      icon: service.icon,
      price: service.price || ''
    });
    setIsModalOpen(true);
    setOpenCardMenuId(null);
  };



  // Save Modal Form (Create or Update)
  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      alert("Please enter a service title");
      return;
    }

    const parsedPrice = parseInt(String(formData.price).replace(/\D/g, '')) || 350;

    if (editingService) {
      setServicesList(prev => prev.map(item => {
        if (item.id === editingService.id) {
          return {
            ...item,
            title: formData.title,
            category: formData.category,
            description: formData.description,
            status: formData.status,
            theme: formData.theme,
            icon: formData.icon,
            price: formData.price || item.price
          };
        }
        return item;
      }));
      showToast(`Updated "${formData.title}" successfully!`);

      if (workerService.getToken()) {
        try {
          await workerService.updateService(editingService.id, {
            title: formData.title,
            category: formData.category,
            description: formData.description,
            hourlyRate: parsedPrice,
            isActive: formData.status === 'active'
          });
        } catch (err) {
          console.warn('Update service note:', err.message);
        }
      }
    } else {
      const newId = Date.now();
      const newService = {
        id: newId,
        title: formData.title,
        category: formData.category,
        description: formData.description,
        status: formData.status,
        theme: formData.theme || 'teal',
        icon: formData.icon || '🛠️',
        rating: 5.0,
        price: formData.price || '₹300/hr'
      };
      setServicesList(prev => [newService, ...prev]);
      showToast(`Added new service "${formData.title}"!`);

      if (workerService.getToken()) {
        try {
          const created = await workerService.createService({
            title: formData.title,
            category: formData.category,
            description: formData.description,
            hourlyRate: parsedPrice,
            durationMinutes: 60,
            isActive: formData.status === 'active'
          });
          if (created?.id) {
            setServicesList(prev => prev.map(s => s.id === newId ? { ...s, id: created.id } : s));
          }
        } catch (err) {
          console.warn('Create service note:', err.message);
        }
      }
    }

    setIsModalOpen(false);
  };

  // Toggle Status
  const handleToggleStatus = async (id) => {
    let updatedStatus = 'active';
    setServicesList(prev => prev.map(item => {
      if (item.id === id) {
        const newStatus = item.status === 'active' ? 'inactive' : 'active';
        updatedStatus = newStatus;
        showToast(`Marked "${item.title}" as ${newStatus}`);
        return { ...item, status: newStatus };
      }
      return item;
    }));
    setOpenCardMenuId(null);

    if (workerService.getToken()) {
      try {
        await workerService.updateService(id, { isActive: updatedStatus === 'active' });
      } catch (err) {
        console.warn('Toggle status note:', err.message);
      }
    }
  };

  // Delete Service
  const handleDeleteService = async (id, title) => {
    if (window.confirm(`Are you sure you want to delete "${title}"?`)) {
      setServicesList(prev => prev.filter(item => item.id !== id));
      showToast(`Deleted "${title}"`);

      if (workerService.getToken()) {
        try {
          await workerService.deleteService(id);
        } catch (err) {
          console.warn('Delete service note:', err.message);
        }
      }
    }
    setOpenCardMenuId(null);
  };



  return (
    <div className="services-page-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="services-toast">
          <span className="services-toast-icon">✓</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Two-Column Layout Grid */}
      <div className="services-layout-grid">

        {/* LEFT / CENTER MAIN CONTENT COLUMN */}
        <div className="services-main-col">

          {/* HERO BANNER SECTION */}
          <div className="services-hero-banner">
            <div className="services-hero-text">
              <span className="services-hero-tag">MY SERVICES</span>
              <h1 className="services-hero-title">Services I Offer</h1>
              <p className="services-hero-subtitle">
                Manage the services you provide and update your skills to receive matching job requests in your community.
              </p>
            </div>
            <div className="services-hero-graphic-wrap">
              <div className="services-hero-cursive-badge">
                Your Skills Create Opportunities
              </div>
              {currentUser?.profilePictureUrl || currentUser?.avatarUrl ? (
                <img
                  src={currentUser.profilePictureUrl || currentUser.avatarUrl}
                  alt={currentUser?.name || 'Worker'}
                  className="services-hero-avatar-img"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <div className="services-hero-avatar-initials">
                  {(currentUser?.name?.trim()?.[0] || 'W').toUpperCase()}
                </div>
              )}
            </div>
          </div>

          {/* TABS & TOP ACTION BAR */}
          <div className="services-tabs-action-bar">
            <div className="services-tabs-group">
              <button
                type="button"
                className={`services-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                All Services ({totalCount})
              </button>
              <button
                type="button"
                className={`services-tab-btn ${activeTab === 'active' ? 'active' : ''}`}
                onClick={() => setActiveTab('active')}
              >
                Active ({activeCount})
              </button>
              <button
                type="button"
                className={`services-tab-btn ${activeTab === 'inactive' ? 'active' : ''}`}
                onClick={() => setActiveTab('inactive')}
              >
                Inactive ({inactiveCount})
              </button>
            </div>

            <button
              type="button"
              className="add-service-btn"
              onClick={handleOpenAddModal}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Add New Service</span>
            </button>
          </div>

          {/* SEARCH & DROPDOWN FILTER CONTROLS */}
          <div className="services-controls-bar">
            <div className="services-search-box">
              <svg className="services-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="services-search-input"
                placeholder="Search services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="services-filter-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All Categories">All Categories</option>
              <option value="Home Services">Home Services</option>
              <option value="Vehicle Services">Vehicle Services</option>
              <option value="Personal Care">Personal Care</option>
              <option value="Outdoor Services">Outdoor Services</option>
              <option value="Miscellaneous">Miscellaneous</option>
            </select>

            <select
              className="services-filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All Status">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {/* SERVICES GRID */}
          <div className="wservices-cards-grid">
            {filteredServices.length > 0 ? (
              filteredServices.map((service) => (
                <div
                  key={service.id}
                  className={`wservices-card ${service.status === 'inactive' ? 'inactive' : ''} ${openCardMenuId === service.id ? 'menu-open' : ''}`}
                >
                  <div className="wservices-card-top-row">
                    <div className={`wservices-icon-box icon-theme-${service.theme}`}>
                      <span>{service.icon}</span>
                    </div>
                    <div className="wservices-card-meta">
                      <h3 className="wservices-card-title">{service.title}</h3>
                      <span className="wservices-card-category">{service.category}</span>
                    </div>
                  </div>

                  <p className="wservices-card-desc">{service.description}</p>

                  <div className="wservices-card-footer">
                    <span className={`wservices-status-pill ${service.status}`}>
                      {service.status === 'active' ? 'Active' : 'Inactive'}
                    </span>

                    <div
                      className="wservices-actions-group"
                      ref={(el) => { cardMenuRefs.current[service.id] = el; }}
                    >
                      <button
                        type="button"
                        className="wservices-icon-action-btn"
                        title="Edit Service"
                        onClick={() => handleOpenEditModal(service)}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        className="wservices-icon-action-btn"
                        title="Options"
                        onClick={() => setOpenCardMenuId(openCardMenuId === service.id ? null : service.id)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                          <circle cx="12" cy="5" r="2" />
                          <circle cx="12" cy="12" r="2" />
                          <circle cx="12" cy="19" r="2" />
                        </svg>
                      </button>

                      {/* Dropdown Options Menu */}
                      {openCardMenuId === service.id && (
                        <div className="wservices-menu-dropdown">
                          <button
                            type="button"
                            className="wservices-menu-item"
                            onClick={() => handleOpenEditModal(service)}
                          >
                            ✏️ Edit Details
                          </button>
                          <button
                            type="button"
                            className="wservices-menu-item"
                            onClick={() => handleToggleStatus(service.id)}
                          >
                            {service.status === 'active' ? '⏸️ Deactivate' : '▶️ Activate'}
                          </button>
                          <button
                            type="button"
                            className="wservices-menu-item danger"
                            onClick={() => handleDeleteService(service.id, service.title)}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="services-empty-state">
                <div className="empty-state-icon">🔍</div>
                <h3 className="empty-state-title">No Services Found</h3>
                <p className="empty-state-sub">
                  No services matched your active search or category filters. Try resetting filters or add a new service.
                </p>
                <button
                  type="button"
                  className="add-service-btn"
                  style={{ marginTop: '8px' }}
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('All Categories');
                    setStatusFilter('All Status');
                    setActiveTab('all');
                  }}
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>

        </div>

        {/* RIGHT SIDEBAR COLUMN */}
        <div className="services-sidebar-col">

          {/* SERVICE OVERVIEW STATS WIDGET */}
          <div className="sidebar-widget-card">
            <h3 className="widget-title">Service Overview</h3>

            <div className="overview-stats-grid">
              <div className="overview-stat-tile">
                <div className="overview-stat-icon-wrap" style={{ backgroundColor: '#edfbf4', color: '#00875a' }}>
                  🔧
                </div>
                <div className="overview-stat-info">
                  <span className="overview-stat-val">{totalCount}</span>
                  <span className="overview-stat-lbl">Total Services</span>
                </div>
              </div>

              <div className="overview-stat-tile">
                <div className="overview-stat-icon-wrap" style={{ backgroundColor: '#ccfbf1', color: '#0d9488' }}>
                  🔨
                </div>
                <div className="overview-stat-info">
                  <span className="overview-stat-val">{activeCount}</span>
                  <span className="overview-stat-lbl">Active Services</span>
                </div>
              </div>

              <div className="overview-stat-tile">
                <div className="overview-stat-icon-wrap" style={{ backgroundColor: '#fff7ed', color: '#ea580c' }}>
                  ⏱️
                </div>
                <div className="overview-stat-info">
                  <span className="overview-stat-val">{inactiveCount}</span>
                  <span className="overview-stat-lbl">Inactive Services</span>
                </div>
              </div>

              <div className="overview-stat-tile">
                <div className="overview-stat-icon-wrap" style={{ backgroundColor: '#fefce8', color: '#ca8a04' }}>
                  ⭐
                </div>
                <div className="overview-stat-info">
                  <span className="overview-stat-val">{avgRating}</span>
                  <span className="overview-stat-lbl">Average Rating</span>
                </div>
              </div>
            </div>
          </div>

          {/* SERVICE CATEGORIES WIDGET */}
          <div className="sidebar-widget-card">
            <h3 className="widget-title">Service Categories</h3>

            <div className="categories-list-group">
              {categoriesList.map((cat, idx) => {
                const count = servicesList.filter(s => s.category === cat.name).length;
                const isSelected = categoryFilter === cat.name;

                return (
                  <div
                    key={idx}
                    className={`category-list-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => {
                      if (categoryFilter === cat.name) {
                        setCategoryFilter('All Categories');
                      } else {
                        setCategoryFilter(cat.name);
                      }
                    }}
                  >
                    <div className="category-item-left">
                      <div className={`category-badge-icon icon-theme-${cat.theme}`}>
                        {cat.icon}
                      </div>
                      <span className="category-name">{cat.name}</span>
                    </div>

                    <div className="category-item-right">
                      <span className="category-count">{count} {count === 1 ? 'service' : 'services'}</span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* WHY THESE SERVICES INFO BANNER */}
          <div className="why-services-card">
            <div className="why-services-header">
              <span className="why-bulb-icon">💡</span>
              <h4 className="why-services-title">Why These Services?</h4>
            </div>
            <p className="why-services-text">
              These services are based on high demand in your area and your verified skills. You can add, remove or update services anytime.
            </p>
            <button
              type="button"
              className="update-services-btn"
              onClick={handleOpenAddModal}
            >
              Update Services
            </button>
          </div>

        </div>

      </div>

      {/* ADD / EDIT SERVICE MODAL DIALOG */}
      {isModalOpen && (
        <div className="service-modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div className="service-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingService ? 'Edit Service' : 'Add New Service'}
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveService}>
              <div className="modal-body">
                <div className="modal-form-group">
                  <label className="modal-form-label">Service Title</label>
                  <input
                    type="text"
                    className="modal-form-input"
                    placeholder="e.g. Electrical Repair, AC Servicing..."
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div className="modal-form-group">
                  <label className="modal-form-label">Category</label>
                  <select
                    className="modal-form-select"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="Home Services">Home Services</option>
                    <option value="Vehicle Services">Vehicle Services</option>
                    <option value="Personal Care">Personal Care</option>
                    <option value="Outdoor Services">Outdoor Services</option>
                    <option value="Miscellaneous">Miscellaneous</option>
                  </select>
                </div>

                <div className="modal-form-group">
                  <label className="modal-form-label">Description</label>
                  <textarea
                    className="modal-form-textarea"
                    rows="3"
                    placeholder="Briefly describe what this service covers..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="modal-form-group">
                    <label className="modal-form-label">Status</label>
                    <select
                      className="modal-form-select"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Price / Rate (Optional)</label>
                    <input
                      type="text"
                      className="modal-form-input"
                      placeholder="e.g. ₹350/hr"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    />
                  </div>
                </div>

                <div className="modal-form-group">
                  <label className="modal-form-label">Icon & Color Theme</label>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {[
                      { theme: 'orange', icon: '⚡' },
                      { theme: 'blue', icon: '🚰' },
                      { theme: 'amber', icon: '🔨' },
                      { theme: 'purple', icon: '🖌️' },
                      { theme: 'teal', icon: '🧹' },
                      { theme: 'sky', icon: '🚗' },
                      { theme: 'green', icon: '🌱' },
                      { theme: 'rose', icon: '💖' },
                      { theme: 'gray', icon: '💬' }
                    ].map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`service-icon-box icon-theme-${item.theme}`}
                        style={{
                          width: '38px',
                          height: '38px',
                          fontSize: '18px',
                          borderRadius: '10px',
                          cursor: 'pointer',
                          border: formData.theme === item.theme ? '2px solid #00875a' : '1px solid transparent',
                          transform: formData.theme === item.theme ? 'scale(1.1)' : 'scale(1)',
                          transition: 'all 0.15s ease'
                        }}
                        onClick={() => setFormData({ ...formData, theme: item.theme, icon: item.icon })}
                      >
                        {item.icon}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-submit-btn">
                  {editingService ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}