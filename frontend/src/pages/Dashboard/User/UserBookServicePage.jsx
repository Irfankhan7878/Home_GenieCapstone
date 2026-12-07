import { useState, useRef, useEffect } from 'react';
import { useDashboard } from '../../../context/DashboardContext';
import NotificationBell from '../../../components/NotificationBell/NotificationBell';
import { userService } from '../../../services/userService';
import heroBg from '../../../assets/image.png';
import lowerLeafBg from '../../../assets/lowerLeaf.png';
import './UserDashboardHome.css';
import './UserBookServicePage.css';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning,';
  if (h < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Services' },
  { value: 'plumber', label: 'Plumber' },
  { value: 'electrician', label: 'Electrician' },
  { value: 'cleaning', label: 'Home Cleaning' },
  { value: 'carpenter', label: 'Carpenter' },
  { value: 'domestic', label: 'Domestic Help' },
];

const INDIAN_STATES = [
  'All States',
  'Punjab',
  'Delhi',
  'Chandigarh',
  'Uttar Pradesh',
  'Haryana',
  'Maharashtra',
  'Karnataka',
  'West Bengal',
  'Tamil Nadu',
  'Rajasthan',
  'Gujarat',
  'Telangana',
];

const LOCATION_OPTIONS = [
  'All Cities', 'Chandigarh', 'Delhi', 'New Delhi', 'Jalandhar', 'Phagwara', 'Ludhiana', 'Mohali', 'Noida', 'Mumbai', 'Bangalore'
];

const DATE_OPTIONS = [
  { value: 'any', label: 'Any Date' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'weekend', label: 'This Weekend' },
];

export default function UserBookServicePage() {
  const { user, setActivePage, setPendingBooking } = useDashboard();
  const [city, setCity] = useState('All Cities');
  const [selectedState, setSelectedState] = useState('All States');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Filter state for Filter Services dialog
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterLocation, setFilterLocation] = useState('All Cities');
  const [filterDate, setFilterDate] = useState('any');
  const [priceMax, setPriceMax] = useState(2000);
  const [selectedRating, setSelectedRating] = useState('4');
  const [onlyVerified, setOnlyVerified] = useState(true);
  const [availableToday, setAvailableToday] = useState(false);
  const [emergencyService, setEmergencyService] = useState(false);
  const [sortBy, setSortBy] = useState('highest');
  const [workersData, setWorkersData] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [servicesData, setServicesData] = useState([]);
  const [marketplaceStats, setMarketplaceStats] = useState({
    totalCompanies: 0,
    totalVerifiedWorkers: 0,
    minPrice: 200,
    maxPrice: 2000,
    categoryCounts: {},
    averageRating: 5.0,
    totalReviews: 0,
  });

  const getCategoryCount = (val) => {
    if (!marketplaceStats.categoryCounts) return 0;
    if (val === 'all') return marketplaceStats.totalCompanies || 0;
    if (val === 'plumber') return marketplaceStats.categoryCounts.plumbing || marketplaceStats.categoryCounts.plumber || 0;
    if (val === 'electrician') return marketplaceStats.categoryCounts.electrical || marketplaceStats.categoryCounts.electrician || 0;
    if (val === 'cleaning') return marketplaceStats.categoryCounts.cleaning || 0;
    if (val === 'carpenter') return marketplaceStats.categoryCounts.carpentry || marketplaceStats.categoryCounts.carpenter || 0;
    if (val === 'domestic') return marketplaceStats.categoryCounts.domestic || 0;
    return 0;
  };

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState(null);
  
  // Booking Form State
  const [bookingForm, setBookingForm] = useState({
    date: new Date().toISOString().split('T')[0],
    time: '10:00',
    serviceId: '',
    address: 'Sector 22',
    city: 'Chandigarh',
    state: 'Punjab',
    postalCode: '160022'
  });

  // Custom Dropdown Open States
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isStateOpen, setIsStateOpen] = useState(false);
  const [isDateOpen, setIsDateOpen] = useState(false);

  // Refs for click outside
  const sortRef = useRef(null);
  const categoryRef = useRef(null);
  const locationRef = useRef(null);
  const stateRef = useRef(null);
  const dateRef = useRef(null);

  const [savedPros, setSavedPros] = useState({});

  useEffect(() => {
    function handleClickOutside(e) {
      if (sortRef.current && !sortRef.current.contains(e.target)) setIsSortOpen(false);
      if (categoryRef.current && !categoryRef.current.contains(e.target)) setIsCategoryOpen(false);
      if (locationRef.current && !locationRef.current.contains(e.target)) setIsLocationOpen(false);
      if (stateRef.current && !stateRef.current.contains(e.target)) setIsStateOpen(false);
      if (dateRef.current && !dateRef.current.contains(e.target)) setIsDateOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    async function loadInitialData() {
      try {
        const svcs = await userService.getServices();
        if (svcs && svcs.data && Array.isArray(svcs.data)) {
          setServicesData(svcs.data);
          if (svcs.data.length > 0) {
            setBookingForm(prev => ({ ...prev, serviceId: svcs.data[0].id }));
          }
        } else if (svcs && Array.isArray(svcs)) {
          setServicesData(svcs);
          if (svcs.length > 0) {
            setBookingForm(prev => ({ ...prev, serviceId: svcs[0].id }));
          }
        }
      } catch (err) {
        console.error('Failed to load services', err);
      }
    }
    loadInitialData();
  }, []);

  // Fetch saved companies map from backend database
  useEffect(() => {
    async function loadSavedMap() {
      try {
        const res = await userService.getSavedCompanies();
        const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
        const map = {};
        for (const item of list) {
          const id = item.companyProfileId || item.savedId || item.id;
          if (id) map[id] = true;
        }
        setSavedPros(map);
      } catch (err) {
        console.warn('Failed to load saved companies map', err);
      }
    }
    loadSavedMap();
  }, []);

  useEffect(() => {
    async function loadStats() {
      try {
        const queryCity = city === 'All Cities' ? undefined : city;
        const queryState = selectedState === 'All States' ? undefined : selectedState;
        const stats = await userService.getMarketplaceStats({ city: queryCity, state: queryState });
        if (stats) {
          setMarketplaceStats(stats);
          if (stats.maxPrice && stats.maxPrice > 0) {
            setPriceMax(prev => Math.max(prev, stats.maxPrice));
          }
        }
      } catch (err) {
        console.warn('Failed to load marketplace stats', err);
      }
    }
    loadStats();
  }, [city, selectedState]);

  useEffect(() => {
    async function loadCompanies() {
      try {
        if (workersData.length === 0) setLoadingCompanies(true);
        const queryCity = city === 'All Cities' ? undefined : city;
        const queryState = selectedState === 'All States' ? undefined : selectedState;
        const data = await userService.searchCompanies({
          search: searchQuery,
          city: queryCity,
          state: queryState,
          category: filterCategory !== 'all' ? filterCategory : undefined
        });
        if (data && Array.isArray(data)) {
          setWorkersData(data.map(c => {
            const numRating = typeof c.rating === 'number' && c.rating > 0 ? Number(c.rating.toFixed(1)) : 0;
            const numReviews = typeof c.reviews === 'number' ? c.reviews : 0;
            return {
              id: c.profileId || c.id,
              userId: c.userId,
              name: c.name || 'Verified Cooperative Partner',
              profession: c.profession || c.organizationType || 'Cooperative Enterprise',
              category: c.category || 'general',
              rating: numRating,
              reviews: numReviews,
              location: (typeof c.location === 'object' ? [c.location?.city, c.location?.state].filter(Boolean).join(', ') : c.location) || (c.address?.city ? `${c.address.city}, ${c.address.state || ''}` : 'Chandigarh'),
              state: c.address?.state || c.location?.state || '',
              city: c.address?.city || c.location?.city || '',
              experience: c.experience ? `${c.experience} Years Exp.` : `${Math.max(1, (c.workersCount || 1) * 2)}+ Years Exp.`,
              price: c.price || 350,
              verified: c.verified !== undefined ? c.verified : true,
              availableToday: true,
              emergency: false,
              initials: getInitials(c.name || 'C'),
              avatarBg: 'linear-gradient(135deg, #1b6b3a, #43a047)',
              profilePictureUrl: c.profilePictureUrl,
            };
          }));
        } else {
          setWorkersData([]);
        }
      } catch (err) {
        console.error('Failed to load companies from database', err);
        setWorkersData([]);
      } finally {
        setLoadingCompanies(false);
      }
    }
    loadCompanies();
  }, [searchQuery, city, selectedState, filterCategory]);

  const sortOptions = [
    { value: 'highest', label: 'Highest Rated' },
    { value: 'price-low', label: 'Price: Low to High' },
    { value: 'price-high', label: 'Price: High to Low' },
    { value: 'experience', label: 'Most Experienced' }
  ];

  const handleSortSelect = (val) => {
    setSortBy(val);
    setIsSortOpen(false);
  };

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  const toggleSave = async (id) => {
    const isCurrentlySaved = !!savedPros[id];
    setSavedPros(prev => ({ ...prev, [id]: !isCurrentlySaved }));
    try {
      if (isCurrentlySaved) {
        await userService.removeSavedCompany(id);
      } else {
        await userService.saveCompany(id);
      }
    } catch (err) {
      console.error('Failed to toggle save company:', err);
    }
  };

  // Filter professionals
  const filteredProfessionals = workersData.filter(p => {
    if (onlyVerified && !p.verified) return false;
    if (availableToday && !p.availableToday) return false;
    if (emergencyService && !p.emergency) return false;
    if (filterCategory !== 'all') {
      const cat = filterCategory.toLowerCase();
      const pCat = (p.category || '').toLowerCase();
      const pName = (p.name || '').toLowerCase();
      const pProf = (p.profession || '').toLowerCase();
      const matches =
        pCat.includes(cat) ||
        pName.includes(cat) ||
        pProf.includes(cat) ||
        pCat === 'cooperative' ||
        pCat === 'general' ||
        pProf.includes('coop');
      if (!matches) return false;
    }
    return true;
  });

  const resetFilters = () => {
    setFilterCategory('all');
    setFilterLocation('All Cities');
    setFilterDate('any');
    setPriceMax(2000);
    setSelectedRating('4');
    setOnlyVerified(true);
    setAvailableToday(false);
    setEmergencyService(false);
  };

  return (
    <div className="udh-root ubsp-root">

      {/* ═══════════════════════════════════════════════════
          HERO HEADER BANNER (exact copy from UserDashboardHome)
      ═══════════════════════════════════════════════════ */}
      <section className="udh-hero" style={{ backgroundImage: `url(${heroBg})` }}>

        <div className="udh-hero-overlay" />

        {/* ── Top-right: notification + profile chip ── */}
        <div className="udh-topbar-right">
          <NotificationBell id="ubsp-notif-btn" />

          <button id="ubsp-profile-chip" className="udh-profile-chip" title="Profile menu">
            <div className="udh-chip-avatar">
              {user?.avatarUrl
                ? <img src={user.avatarUrl} alt={user.name} />
                : <span>{getInitials(user?.name)}</span>}
            </div>
            <span className="udh-chip-name">{firstName}</span>
            <svg className="udh-chip-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>

        {/* ── Left: greeting + subtitle ── */}
        <div className="udh-hero-content">
          <div className="udh-hero-left">
            <p className="udh-greeting-label">{getGreeting()}</p>
            <h1 className="udh-greeting-name">{firstName} <span className="udh-wave">👋</span></h1>
            <p className="udh-greeting-sub">Book verified, trained home professionals in just a few clicks.</p>
          </div>

          <div className="udh-hero-slogan" aria-hidden="true">
            <span>Happier</span>
            <span>Homes</span>
            <span>Stronger</span>
            <span>Communities</span>
          </div>
        </div>

        {/* ── Search bar — exact copy ── */}
        <div className="udh-search-bar-wrap">
          <div className="udh-search-bar" role="search">
            <div className="udh-search-left">
              <svg className="udh-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="ubsp-search-input"
                type="text"
                className="udh-search-input"
                placeholder="Search for services (e.g. plumber, electrician...)"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                aria-label="Search for services"
              />
            </div>

            <div className="udh-search-divider" />

            <div className="udh-city-select-wrap">
              <svg className="udh-pin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <select
                id="ubsp-city-select"
                className="udh-city-select"
                value={selectedState}
                onChange={e => setSelectedState(e.target.value)}
                aria-label="Select state"
              >
                {INDIAN_STATES.map(s => (
                  <option key={s} value={s}>{s === 'All States' ? 'All States (India)' : s}</option>
                ))}
              </select>
              <svg className="udh-select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>

            <button id="ubsp-search-btn" className="udh-search-btn">Search</button>
          </div>
        </div>

      </section>

      {/* ═══════════════════════════════════════════════════
          BELOW HERO — two-column layout
      ═══════════════════════════════════════════════════ */}
      <div className="udh-below-hero">

        {/* ── LEFT: Browse Services + Available Professionals Grid ── */}
        <div className="udh-main-col">
          
          {/* Browse Services section (exact copy) */}
          <div className="udh-section-header">
            <h2 className="udh-section-title">Browse Services</h2>
            <button className="udh-view-all-btn" id="ubsp-browse-view-all">View All →</button>
          </div>

          <div className="udh-services-grid">
            {SERVICES.map(s => (
              <button
                key={s.id}
                id={`ubsp-svc-${s.id}`}
                className="udh-service-tile"
                onClick={() => setFilterCategory(s.id)}
              >
                <div className="udh-service-icon-wrap" style={{ background: s.bg }}>
                  {s.icon}
                </div>
                <span className="udh-service-label">{s.label}</span>
              </button>
            ))}
            <button className="udh-service-tile" id="ubsp-svc-more" onClick={() => setFilterCategory('all')}>
              <div className="udh-service-icon-wrap" style={{ background: '#f1f5f9' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}>
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </div>
              <span className="udh-service-label" style={{color:'#64748b'}}>More</span>
            </button>
          </div>

          {/* ── Available Companies Section ── */}
          <div className="ubsp-available-section" style={{ marginTop: 28 }}>
            <div className="ubsp-available-header">
              <div>
                <h2 className="udh-section-title" style={{ fontSize: '1.25rem' }}>Available Companies</h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  {filteredProfessionals.length} verified {filteredProfessionals.length === 1 ? 'cooperative' : 'cooperatives'} found
                  {selectedState !== 'All States' ? ` in ${selectedState}` : ' across India'}
                </p>
              </div>
              
              <div className="ubsp-sort-wrap">
                <span className="ubsp-sort-label">Sort by</span>
                <div className="ubsp-custom-dropdown-wrap" ref={sortRef} style={{ minWidth: 155 }}>
                  <button 
                    type="button"
                    className="ubsp-dropdown-trigger" 
                    onClick={() => setIsSortOpen(!isSortOpen)}
                  >
                    <span>{sortOptions.find(o => o.value === sortBy)?.label}</span>
                    <svg className={`ubsp-chevron ${isSortOpen ? 'open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </button>
                  {isSortOpen && (
                    <div className="ubsp-dropdown-menu">
                      {sortOptions.map(opt => (
                        <div 
                          key={opt.value}
                          className={`ubsp-dropdown-option ${sortBy === opt.value ? 'active' : ''}`}
                          onClick={() => handleSortSelect(opt.value)}
                        >
                          <span>{opt.label}</span>
                          {sortBy === opt.value && <span className="ubsp-check">✓</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ── State Filter Chips Bar ── */}
            <div className="ubsp-state-filter-box">
              <div className="ubsp-state-filter-top">
                <div className="ubsp-state-filter-label-group">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#00875a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="ubsp-state-marker-svg">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span className="ubsp-state-filter-title">Filter by State:</span>
                </div>
                {selectedState !== 'All States' && (
                  <button
                    type="button"
                    className="ubsp-state-clear-btn"
                    onClick={() => setSelectedState('All States')}
                    title="Clear state filter"
                  >
                    Showing <strong>{selectedState}</strong>
                    <span className="ubsp-state-clear-x">✕ Clear</span>
                  </button>
                )}
              </div>

              <div className="ubsp-state-chips-wrap">
                {INDIAN_STATES.map(st => (
                  <button
                    key={st}
                    type="button"
                    id={`ubsp-state-chip-${st.toLowerCase().replace(/\s+/g, '-')}`}
                    className={`ubsp-state-chip ${selectedState === st ? 'is-active' : ''}`}
                    onClick={() => setSelectedState(st)}
                  >
                    {st === 'All States' ? '🇮🇳 All States' : st}
                  </button>
                ))}
              </div>
            </div>

            {/* Loading state */}
            {loadingCompanies && (
              <div className="ubsp-loading-container">
                <div className="ubsp-spinner" />
                <p>Loading verified companies from database...</p>
              </div>
            )}

            {/* Empty state */}
            {!loadingCompanies && filteredProfessionals.length === 0 && (
              <div className="ubsp-empty-companies">
                <div className="ubsp-empty-icon-wrap">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#00875a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ width: 28, height: 28 }}>
                    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <h3 className="ubsp-empty-title">No Companies Found in {selectedState !== 'All States' ? selectedState : 'this category'}</h3>
                <p className="ubsp-empty-sub">We couldn't find any registered companies matching "{selectedState}". Try switching to "All States" or clearing your service filter to explore other regions.</p>
                <button
                  type="button"
                  className="ubsp-reset-filter-btn"
                  onClick={() => {
                    setSelectedState('All States');
                    setCity('All Cities');
                    setFilterCategory('all');
                  }}
                >
                  Show All Companies
                </button>
              </div>
            )}

            {/* Companies 2x2 Grid */}
            {!loadingCompanies && filteredProfessionals.length > 0 && (
              <div className="ubsp-pros-grid">
              {filteredProfessionals.map(pro => (
                <div key={pro.id} className="ubsp-pro-card" id={`ubsp-pro-${pro.id}`}>
                  {/* Save Heart Button */}
                  <button
                    className="ubsp-card-heart"
                    onClick={() => toggleSave(pro.id)}
                    title="Save professional"
                  >
                    <svg viewBox="0 0 24 24" fill={savedPros[pro.id] ? "#e11d48" : "none"} stroke={savedPros[pro.id] ? "#e11d48" : "#2563eb"} strokeWidth="2" style={{ width: 18, height: 18 }}>
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                  </button>

                  <div className="ubsp-pro-card-content">
                    {/* Left: Avatar */}
                    <div className="ubsp-pro-avatar" style={{ background: pro.avatarBg }}>
                      {pro.profilePictureUrl ? <img src={pro.profilePictureUrl} alt={pro.name} style={{width:'100%', height:'100%', borderRadius:'50%', objectFit:'cover'}} /> : <span>{pro.initials}</span>}
                    </div>

                    {/* Right: Info */}
                    <div className="ubsp-pro-info">
                      {/* Verified Badge */}
                      {pro.verified && (
                        <div className="ubsp-verified-badge">
                          <svg viewBox="0 0 24 24" fill="#00875a" style={{ width: 12, height: 12 }}>
                            <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                          </svg>
                          <span>Verified</span>
                        </div>
                      )}

                      <h3 className="ubsp-pro-name">{pro.name}</h3>
                      <p className="ubsp-pro-profession">{pro.profession}</p>

                      {/* Rating */}
                      <div className="ubsp-pro-rating">
                        <span className="ubsp-star">★</span>
                        <span className="ubsp-rating-val">{pro.rating > 0 ? pro.rating : 'New'}</span>
                        <span className="ubsp-rating-count">
                          {pro.reviews > 0 ? `(${pro.reviews} reviews)` : '(Unrated)'}
                        </span>
                      </div>

                      {/* Location */}
                      <div className="ubsp-pro-location">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{ width: 13, height: 13 }}>
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        <span>{pro.location}</span>
                      </div>

                      {/* Exp + Price Row */}
                      <div className="ubsp-pro-meta">
                        <div className="ubsp-meta-item">
                          <svg viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{ width: 13, height: 13 }}>
                            <rect x="2" y="7" width="20" height="14" rx="2" />
                            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                          </svg>
                          <span>{pro.experience}</span>
                        </div>

                        <div className="ubsp-meta-item ubsp-price-tag">
                          <svg viewBox="0 0 24 24" fill="none" stroke="#00875a" strokeWidth="2" style={{ width: 13, height: 13 }}>
                            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                            <line x1="7" y1="7" x2="7.01" y2="7" />
                          </svg>
                          <span>₹{pro.price} <span className="ubsp-unit">/ hour</span></span>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Bottom Action Buttons */}
                  <div className="ubsp-card-btn-row">
                    <button className="ubsp-btn-view-profile" id={`ubsp-vp-${pro.id}`} onClick={() => alert(`View Profile: ${pro.name}`)}>View Profile</button>
                    <button className="ubsp-btn-book-now" id={`ubsp-bn-${pro.id}`} onClick={() => { setSelectedWorker(pro); if (!bookingForm.serviceId && servicesData.length > 0) { setBookingForm(f => ({ ...f, serviceId: servicesData[0].id })); } setBookingModalOpen(true); }}>Book Now</button>
                  </div>
                </div>
              ))}
            </div>
            )}
          </div>

        </div>

        {/* ── RIGHT COLUMN: Filter Services dialog card ── */}
        <div className="udh-right-col">

          {/* Filter Services Card */}
          <div className="ubsp-filter-card" id="ubsp-filter-card">
            <div className="ubsp-filter-header">
              <div className="ubsp-filter-title-group">
                <div className="ubsp-filter-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#00875a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 20, height: 20 }}>
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                  </svg>
                </div>
                <h3 className="ubsp-filter-title">Filter Services</h3>
              </div>
              <button className="ubsp-filter-reset" onClick={resetFilters}>Reset</button>
            </div>

            <div className="ubsp-filter-body">
              {/* Field 1: Service Category */}
              <div className="ubsp-filter-field">
                <label className="ubsp-filter-label">Service Category</label>
                <div className="ubsp-custom-dropdown-wrap" ref={categoryRef}>
                  <button
                    type="button"
                    className="ubsp-dropdown-trigger"
                    onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                  >
                    <span>{CATEGORY_OPTIONS.find(c => c.value === filterCategory)?.label || 'All Services'}</span>
                    <svg className={`ubsp-chevron ${isCategoryOpen ? 'open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </button>
                  {isCategoryOpen && (
                    <div className="ubsp-dropdown-menu">
                      {CATEGORY_OPTIONS.map(opt => (
                        <div
                          key={opt.value}
                          className={`ubsp-dropdown-option ${filterCategory === opt.value ? 'active' : ''}`}
                          onClick={() => {
                            setFilterCategory(opt.value);
                            setIsCategoryOpen(false);
                          }}
                        >
                          <span>{opt.label} ({getCategoryCount(opt.value)})</span>
                          {filterCategory === opt.value && <span className="ubsp-check">✓</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Field 2: State */}
              <div className="ubsp-filter-field">
                <label className="ubsp-filter-label">State</label>
                <div className="ubsp-custom-dropdown-wrap" ref={stateRef}>
                  <button
                    type="button"
                    className="ubsp-dropdown-trigger"
                    onClick={() => setIsStateOpen(!isStateOpen)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2" style={{ width: 14, height: 14 }}>
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      <span>{selectedState}</span>
                    </div>
                    <svg className={`ubsp-chevron ${isStateOpen ? 'open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </button>
                  {isStateOpen && (
                    <div className="ubsp-dropdown-menu">
                      {INDIAN_STATES.map(st => (
                        <div
                          key={st}
                          className={`ubsp-dropdown-option ${selectedState === st ? 'active' : ''}`}
                          onClick={() => {
                            setSelectedState(st);
                            setIsStateOpen(false);
                          }}
                        >
                          <span>{st}</span>
                          {selectedState === st && <span className="ubsp-check">✓</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Field 3: City Location */}
              <div className="ubsp-filter-field">
                <label className="ubsp-filter-label">City</label>
                <div className="ubsp-custom-dropdown-wrap" ref={locationRef}>
                  <button
                    type="button"
                    className="ubsp-dropdown-trigger"
                    onClick={() => setIsLocationOpen(!isLocationOpen)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2" style={{ width: 14, height: 14 }}>
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      <span>{filterLocation}</span>
                    </div>
                    <svg className={`ubsp-chevron ${isLocationOpen ? 'open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </button>
                  {isLocationOpen && (
                    <div className="ubsp-dropdown-menu">
                      {LOCATION_OPTIONS.map(loc => (
                        <div
                          key={loc}
                          className={`ubsp-dropdown-option ${filterLocation === loc ? 'active' : ''}`}
                          onClick={() => {
                            setFilterLocation(loc);
                            setCity(loc);
                            setIsLocationOpen(false);
                          }}
                        >
                          <span>{loc}</span>
                          {filterLocation === loc && <span className="ubsp-check">✓</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Field 3: Date */}
              <div className="ubsp-filter-field">
                <label className="ubsp-filter-label">Date</label>
                <div className="ubsp-custom-dropdown-wrap" ref={dateRef}>
                  <button
                    type="button"
                    className="ubsp-dropdown-trigger"
                    onClick={() => setIsDateOpen(!isDateOpen)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2" style={{ width: 14, height: 14 }}>
                        <rect x="3" y="4" width="18" height="18" rx="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                      <span>{DATE_OPTIONS.find(d => d.value === filterDate)?.label || 'Any Date'}</span>
                    </div>
                    <svg className={`ubsp-chevron ${isDateOpen ? 'open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </button>
                  {isDateOpen && (
                    <div className="ubsp-dropdown-menu">
                      {DATE_OPTIONS.map(opt => (
                        <div
                          key={opt.value}
                          className={`ubsp-dropdown-option ${filterDate === opt.value ? 'active' : ''}`}
                          onClick={() => {
                            setFilterDate(opt.value);
                            setIsDateOpen(false);
                          }}
                        >
                          <span>{opt.label}</span>
                          {filterDate === opt.value && <span className="ubsp-check">✓</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Field 4: Price Range */}
              <div className="ubsp-filter-field">
                <div className="ubsp-range-header">
                  <label className="ubsp-filter-label">Price Range (per hour)</label>
                </div>
                <div className="ubsp-range-container">
                  <input
                    type="range"
                    min={marketplaceStats.minPrice || 100}
                    max={marketplaceStats.maxPrice ? Math.max(marketplaceStats.maxPrice, 1500) : 2000}
                    step="50"
                    className="ubsp-range-input"
                    value={priceMax}
                    onChange={e => setPriceMax(Number(e.target.value))}
                  />
                  <div className="ubsp-range-labels">
                    <span>₹{marketplaceStats.minPrice || 100}</span>
                    <span className="ubsp-range-current">Max: ₹{priceMax}</span>
                    <span>₹{marketplaceStats.maxPrice ? Math.max(marketplaceStats.maxPrice, 1500) : 2000}</span>
                  </div>
                </div>
              </div>

              {/* Field 5: Rating */}
              <div className="ubsp-filter-field">
                <label className="ubsp-filter-label">Rating</label>
                <div className="ubsp-rating-options">
                  {['4+', '3+', '2+', '1+'].map(r => (
                    <button
                      key={r}
                      type="button"
                      className={`ubsp-rating-btn ${selectedRating === r.charAt(0) ? 'ubsp-rating-btn--active' : ''}`}
                      onClick={() => setSelectedRating(r.charAt(0))}
                    >
                      <span className="ubsp-rating-star">☆</span>
                      <span className="ubsp-rating-num">{r}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Field 6: Checkboxes */}
              <div className="ubsp-filter-field ubsp-checkbox-group">
                <label className="ubsp-checkbox-label">
                  <input
                    type="checkbox"
                    checked={onlyVerified}
                    onChange={e => setOnlyVerified(e.target.checked)}
                  />
                  <span className="ubsp-custom-checkbox">
                    {onlyVerified && <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                  </span>
                  <span>Only Verified Professionals</span>
                </label>

                <label className="ubsp-checkbox-label">
                  <input
                    type="checkbox"
                    checked={availableToday}
                    onChange={e => setAvailableToday(e.target.checked)}
                  />
                  <span className="ubsp-custom-checkbox">
                    {availableToday && <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                  </span>
                  <span>Available Today</span>
                </label>

                <label className="ubsp-checkbox-label">
                  <input
                    type="checkbox"
                    checked={emergencyService}
                    onChange={e => setEmergencyService(e.target.checked)}
                  />
                  <span className="ubsp-custom-checkbox">
                    {emergencyService && <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                  </span>
                  <span>Emergency Service</span>
                </label>
              </div>

              {/* Apply Filters Button */}
              <button className="ubsp-apply-filters-btn" id="ubsp-apply-filters">
                Apply Filters
              </button>
            </div>
          </div>

          {/* Dynamic Network Overview Card */}
          <div className="ubsp-filter-card" style={{ marginTop: '16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
            <div className="ubsp-filter-header" style={{ paddingBottom: '10px', borderBottom: '1px solid #f1f5f9' }}>
              <div className="ubsp-filter-title-group" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 'bold' }}>
                  ⚡
                </div>
                <h3 className="ubsp-filter-title" style={{ fontSize: '0.92rem', margin: 0, color: '#1e293b' }}>Cooperative Network</h3>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.82rem', color: '#334155', marginTop: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e2e8f0', paddingBottom: '6px' }}>
                <span style={{ color: '#64748b' }}>Verified Cooperatives</span>
                <strong style={{ color: '#059669' }}>{marketplaceStats.totalCompanies} registered</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e2e8f0', paddingBottom: '6px' }}>
                <span style={{ color: '#64748b' }}>Active Specialists</span>
                <strong>{marketplaceStats.totalVerifiedWorkers} verified</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e2e8f0', paddingBottom: '6px' }}>
                <span style={{ color: '#64748b' }}>Fair Hourly Rates</span>
                <strong>₹{marketplaceStats.minPrice} - ₹{marketplaceStats.maxPrice}/hr</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Client Rating</span>
                <span>★ {marketplaceStats.averageRating > 0 ? marketplaceStats.averageRating : '5.0'} ({marketplaceStats.totalReviews} reviews)</span>
              </div>
            </div>
          </div>



        </div>

      </div>

      {/* ═══ BOOKING MODAL ═══ */}
      {bookingModalOpen && selectedWorker && (
        <div className="urp-modal-overlay" onClick={() => setBookingModalOpen(false)}>
          <div className="urp-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Book Worker">
            <div className="urp-modal-header">
              <h2 className="urp-modal-title">Book {selectedWorker.name}</h2>
              <button className="urp-modal-close" onClick={() => setBookingModalOpen(false)} aria-label="Close">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{width:18,height:18}}>
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            
            <div className="urp-modal-body" style={{ padding: '24px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label className="urp-modal-label" style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#334155' }}>Select Service *</label>
                <select className="udh-search-input" style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', backgroundColor: '#fff' }} value={bookingForm.serviceId} onChange={e => setBookingForm(f => ({ ...f, serviceId: e.target.value }))}>
                  {servicesData.map(s => (
                    <option key={s.id} value={s.id}>{s.title}</option>
                  ))}
                  {servicesData.length === 0 && <option value="fallback-service">General Service</option>}
                </select>
              </div>
              <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
                <div style={{ flex: 1 }}>
                  <label className="urp-modal-label" style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#334155' }}>Select Date *</label>
                  <input type="date" className="udh-search-input" style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }} value={bookingForm.date} onChange={e => setBookingForm(f => ({ ...f, date: e.target.value }))} />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="urp-modal-label" style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#334155' }}>Select Time *</label>
                  <input type="time" className="udh-search-input" style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }} value={bookingForm.time} onChange={e => setBookingForm(f => ({ ...f, time: e.target.value }))} />
                </div>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label className="urp-modal-label" style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#334155' }}>Address (Street) *</label>
                <input type="text" className="udh-search-input" style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }} value={bookingForm.address} onChange={e => setBookingForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
                <div style={{ flex: 1 }}>
                  <label className="urp-modal-label" style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#334155' }}>City</label>
                  <input type="text" className="udh-search-input" style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }} value={bookingForm.city} onChange={e => setBookingForm(f => ({ ...f, city: e.target.value }))} />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="urp-modal-label" style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#334155' }}>State</label>
                  <input type="text" className="udh-search-input" style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }} value={bookingForm.state} onChange={e => setBookingForm(f => ({ ...f, state: e.target.value }))} />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="urp-modal-label" style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#334155' }}>PIN Code</label>
                  <input type="text" className="udh-search-input" style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }} value={bookingForm.postalCode} onChange={e => setBookingForm(f => ({ ...f, postalCode: e.target.value }))} />
                </div>
              </div>

              <div className="urp-modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
                <button className="urp-modal-cancel" onClick={() => setBookingModalOpen(false)} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', background: 'transparent', color: '#64748b', fontWeight: '500', cursor: 'pointer' }}>Cancel</button>
                <button 
                  className="urp-modal-submit" 
                  disabled={submittingBooking}
                  onClick={async () => {
                    const targetServiceId = bookingForm.serviceId || (servicesData.length > 0 ? servicesData[0].id : null);
                    if (!targetServiceId) {
                      alert('Please select a service from the dropdown before confirming.');
                      return;
                    }
                    if (!bookingForm.address || !bookingForm.address.trim()) {
                      alert('Please enter your street address.');
                      return;
                    }
                    setSubmittingBooking(true);
                    try {
                      const res = await userService.createBooking({
                        workerId: undefined, // undefined because booking a company
                        companyId: selectedWorker.userId || selectedWorker.id,
                        serviceId: targetServiceId,
                        bookingDate: bookingForm.date,
                        timeSlot: bookingForm.time,
                        address: {
                          line1: bookingForm.address,
                          city: bookingForm.city || 'Chandigarh',
                          state: bookingForm.state || 'Punjab',
                          postalCode: bookingForm.postalCode || '160022',
                          country: 'India'
                        },
                        totalAmount: selectedWorker.price
                      });

                      setBookingModalOpen(false);
                      const selectedServiceObj = servicesData.find(s => s.id === targetServiceId);
                      setPendingBooking({
                        bookingId: res?.id || res?.data?.id,
                        providerName: selectedWorker.name,
                        serviceName: selectedServiceObj?.title || 'Service',
                        amount: selectedServiceObj?.basePrice || selectedWorker.price || 350,
                        bookingDate: bookingForm.date,
                        timeSlot: bookingForm.time,
                      });
                      setActivePage('payment-checkout');
                    } catch (err) {
                      console.error('Booking failed', err);
                      alert(`Failed to book service: ${err.message || 'Unknown error'}`);
                    } finally {
                      setSubmittingBooking(false);
                    }
                  }} 
                  style={{ 
                    padding: '10px 20px', 
                    borderRadius: '8px', 
                    border: 'none', 
                    background: submittingBooking ? '#94a3b8' : '#1b6b3a', 
                    color: 'white', 
                    fontWeight: '500', 
                    cursor: submittingBooking ? 'not-allowed' : 'pointer' 
                  }}
                >
                  {submittingBooking ? 'Booking...' : 'Confirm Booking'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// ── Services list ──
const SERVICES = [
  { id:'electrician', label:'Electrician',   bg:'#fff8e1', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg> },
  { id:'plumber',     label:'Plumber',       bg:'#e3f2fd', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#2196f3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M6 12h12v3a6 6 0 0 1-6 6v0a6 6 0 0 1-6-6v-3z"/><path d="M12 6v6"/><path d="M8 6h8"/></svg> },
  { id:'carpenter',   label:'Carpenter',     bg:'#fff3e0', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="m15 12-8.5 8.5c-.83.83-2.17.83-3 0a2.12 2.12 0 0 1 0-3L12 9"/><path d="M17.64 15 22 10.64"/><path d="m20.91 3.26-6.36 6.36a2 2 0 0 1-2.83 0l-.7-.7a2 2 0 0 1 0-2.83l6.36-6.36a2 2 0 0 1 2.83 0l.7.7a2 2 0 0 1 0 2.83z"/></svg> },
  { id:'painter',     label:'Painter',       bg:'#fce4ec', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#e91e63" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><rect x="4" y="3" width="16" height="7" rx="2"/><path d="M20 7h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-9v6a2 2 0 0 1-2 2h0a2 2 0 0 1-2-2v-3"/></svg> },
  { id:'domestic',    label:'Domestic Help', bg:'#e8f5e9', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#1b6b3a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
  { id:'caregiver',   label:'Caregiver',     bg:'#fce4e4', icon:<svg viewBox="0 0 24 24" fill="#e11d48" style={{width:22,height:22}}><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg> },
  { id:'driver',      label:'Driver',        bg:'#e1f5fe', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v9h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg> },
  { id:'gardener',    label:'Gardener',      bg:'#f0fdf4', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M7 20h10"/><path d="M10 20c0-5 2-8 2-8s2 3 2 8"/><path d="M12 12c-3-2-6-1-7 2 2 1 5 1 7-2z"/><path d="M12 10c3-2 6-1 7 2-2 1-5 1-7-2z"/></svg> },
  { id:'cleaning',    label:'Cleaning',      bg:'#f3e8ff', icon:<svg viewBox="0 0 24 24" fill="none" stroke="#9333ea" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{width:22,height:22}}><path d="M3 22l18-8-8 1-1-8L3 22z"/><path d="M11.15 15.85l2.15-4.85"/></svg> },
];


