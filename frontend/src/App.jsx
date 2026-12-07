import { useState, useEffect } from 'react'
import Navbar from './components/Navbar/Navbar'
import AuthPage from './pages/Auth/AuthPage'
import OnboardingModal from './components/Onboarding/OnboardingModal'
import DashboardPage from './pages/Dashboard/DashboardPage'
import UserDashboard from './pages/Dashboard/UserDashboard'
import WorkerDashboard from './components/Worker/WorkerDashboard'
import CompanyDashboard from './pages/Dashboard/Company/CompanyDashboard'
import AdminDashboard from './pages/Dashboard/Admin/AdminDashboard'
import BlockedPage from './pages/Blocked/BlockedPage'
import { authService } from './services/authService'
import { onboardingService } from './services/onboardingService'
import { adminService } from './services/adminService'
import WorkerLayout from './components/Worker/WorkerLayout'
import WorkerProfile from './components/Worker/WorkerProfile'
import WorkerServices from './components/Worker/WorkerServices'
import WorkerAvailableJobs from './components/Worker/WorkerAvailableJobs'
import WorkerMyJobs from './components/Worker/WorkerMyJobs'
import WorkerSchedule from './components/Worker/WorkerSchedule'
import WorkerEarnings from './components/Worker/WorkerEarnings'
import WorkerNotifications from './components/Worker/WorkerNotifications'
import WorkerMessages from './components/Worker/WorkerMessages'
import WorkerReviews from './components/Worker/WorkerReviews'
import WorkerPerformance from './components/Worker/WorkerPerformance'
import WorkerVerification from './components/Worker/WorkerVerification'
import WorkerDocuments from './components/Worker/WorkerDocuments'
import WorkerSettings from './components/Worker/WorkerSettings'
import WorkerHelpSupport from './components/Worker/WorkerHelpSupport'
import VideoCallModal from './components/VideoCall/VideoCallModal'
import videoCallService from './services/videoCallService'
import karmikaBanner from './assets/karmika-hero-new.png'
import user1Img from './assets/testimonial-user1.jpg'
import user2Img from './assets/testimonial-user2.jpg'
import user3Img from './assets/testimonial-user3.jpg'
import './App.css'

function App() {
  // 'home' | 'auth' | 'dashboard'
  // DEV TIP: Visit ?preview=dashboard in the browser to preview the dashboard
  const urlPreview = new URLSearchParams(window.location.search).get('preview')
  const isDashboardPreview =
    urlPreview === 'dashboard' ||
    urlPreview === 'police' ||
    urlPreview === 'police-portal' ||
    urlPreview === 'police-verification' ||
    urlPreview === 'user-dashboard' ||
    urlPreview === 'admin' ||
    urlPreview === 'admin-dashboard';

  const [currentUser, setCurrentUser] = useState(() => authService.getCurrentUser());
  const [currentPage, setCurrentPage] = useState(() => {
    if (isDashboardPreview) return 'dashboard';
    const saved = sessionStorage.getItem('currentPage');
    const user = authService.getCurrentUser();
    if (!user && saved === 'dashboard') {
      return 'home';
    }
    return urlPreview || saved || 'home';
  });
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [showOnboarding, setShowOnboarding] = useState(() => {
    const user = authService.getCurrentUser();
    return Boolean(user && !user.onboardingCompleted);
  });
  const [isOnboardingEnforced, setIsOnboardingEnforced] = useState(() => localStorage.getItem("onboarding_enforcement") !== "false");
  const [activeTab, setActiveTab] = useState('Home')
  const [testimonialIdx, setTestimonialIdx] = useState(0)
  const [workerPath, setWorkerPath] = useState('/worker/dashboard')


  useEffect(() => {
    // Clean up legacy localStorage key so new tabs don't inherit dashboard
    localStorage.removeItem('currentPage');
    // Fetch user on load to ensure valid token and fresh data
    const fetchUser = async () => {
      try {
        const user = await authService.getMe();
        if (user) {
          setCurrentUser(user);
          // Sync to storage just in case
          localStorage.setItem('karmika_user', JSON.stringify(user));
          sessionStorage.setItem('karmika_user', JSON.stringify(user));
        } else if (authService.getToken()) {
          // Token is invalid/expired
          authService.logout();
          setCurrentUser(null);
          setCurrentPage('home');
        }
      } catch (err) {
        // A network or server error occurred. Don't log the user out!
        console.warn('Failed to verify session with backend, attempting to use cached user', err);
        const cachedUserStr = localStorage.getItem('karmika_user') || sessionStorage.getItem('karmika_user');
        if (cachedUserStr) {
          try {
            setCurrentUser(JSON.parse(cachedUserStr));
          } catch (e) {
            // Ignore parse errors
          }
        }
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    videoCallService.setMyUser(currentUser);
  }, [currentUser]);

  useEffect(() => {
    let mounted = true;
    const syncSettings = async () => {
      try {
        const settings = await adminService.getSettings();
        if (mounted && settings && typeof settings.onboardingEnforcement === 'boolean') {
          setIsOnboardingEnforced(settings.onboardingEnforcement);
          localStorage.setItem('onboarding_enforcement', String(settings.onboardingEnforcement));
        }
      } catch (err) {
        console.warn('Could not sync admin settings in App:', err);
      }
    };
    syncSettings();

    const handleControlUpdate = (e) => {
      const key = e.detail?.key || e.key;
      const val = e.detail !== undefined ? e.detail.value : e.newValue;
      if (key === 'onboarding_enforcement') {
        const enforced = val !== false && val !== 'false';
        setIsOnboardingEnforced(enforced);
      }
    };

    window.addEventListener('storage', handleControlUpdate);
    window.addEventListener('karmika_control_updated', handleControlUpdate);
    return () => {
      mounted = false;
      window.removeEventListener('storage', handleControlUpdate);
      window.removeEventListener('karmika_control_updated', handleControlUpdate);
    };
  }, []);

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#auth' || hash === '#login') {
        setCurrentPage('auth');
        setAuthMode('login');
      } else if (hash === '#signup') {
        setCurrentPage('auth');
        setAuthMode('signup');
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  useEffect(() => {
    sessionStorage.setItem('currentPage', currentPage);
  }, [currentPage]);

  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
    setCurrentPage('auth');
    setAuthMode('login');
    sessionStorage.removeItem('currentPage');
    localStorage.removeItem('currentPage');
  };

  const testimonials = [
    {
      id: 1,
      name: "Priya S.",
      role: "Chandigarh",
      quote: "Karmika made it so easy to find a trusted plumber. The process was smooth and the service was excellent!",
      image: user1Img,
      stars: 5
    },
    {
      id: 2,
      name: "Ramesh K.",
      role: "Electrician, Ludhiana",
      quote: "I finally get fair opportunities and respect for my skills. Karmika is a game-changer.",
      image: user2Img,
      stars: 5
    },
    {
      id: 3,
      name: "Anita M.",
      role: "NGO Director, Delhi",
      quote: "As an organization, we've found reliable professionals for our facility needs. Highly recommended!",
      image: user3Img,
      stars: 5
    }
  ]

  const services = [
    {
      name: 'Electrician',
      bgClass: 'service-bg-orange',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#ea580c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      )
    },
    {
      name: 'Plumber',
      bgClass: 'service-bg-blue',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 12h12v3a6 6 0 0 1-6 6v0a6 6 0 0 1-6-6v-3z" />
          <path d="M12 6v6" />
          <path d="M8 6h8" />
          <path d="M10 2h4" />
        </svg>
      )
    },
    {
      name: 'Carpenter',
      bgClass: 'service-bg-amber',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 12-8.5 8.5c-.83.83-2.17.83-3 0 0 0 0 0 0 0a2.12 2.12 0 0 1 0-3L12 9" />
          <path d="M17.64 15 22 10.64" />
          <path d="m20.91 3.26-6.36 6.36a2 2 0 0 1-2.83 0l-.7-.7a2 2 0 0 1 0-2.83l6.36-6.36a2 2 0 0 1 2.83 0l.7.7a2 2 0 0 1 0 2.83z" />
        </svg>
      )
    },
    {
      name: 'Painter',
      bgClass: 'service-bg-purple',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#9333ea" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="3" width="16" height="7" rx="2" />
          <path d="M20 7h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-9v6a2 2 0 0 1-2 2h0a2 2 0 0 1-2-2v-3" />
        </svg>
      )
    },
    {
      name: 'Cleaner',
      bgClass: 'service-bg-teal',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#0d9488" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m19 11-4-7-3 5-5-2 2 8" />
          <path d="M5 15l4 4 10-10" />
          <path d="M18 21l3-3" />
        </svg>
      )
    },
    {
      name: 'Driver',
      bgClass: 'service-bg-sky',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 17h14v-4a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v4z" />
          <path d="M7 11V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4" />
          <circle cx="8.5" cy="15.5" r="1.5" fill="#0284c7" />
          <circle cx="15.5" cy="15.5" r="1.5" fill="#0284c7" />
        </svg>
      )
    },
    {
      name: 'Gardener',
      bgClass: 'service-bg-green',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 20h10" />
          <path d="M10 20c0-5 2-8 2-8s2 3 2 8" />
          <path d="M12 12c-3-2-6-1-7 2 2 1 5 1 7-2z" />
          <path d="M12 10c3-2 6-1 7 2-2 1-5 1-7-2z" />
        </svg>
      )
    },
    {
      name: 'Caregiver',
      bgClass: 'service-bg-rose',
      icon: (
        <svg viewBox="0 0 24 24" fill="#e11d48" stroke="#e11d48" strokeWidth="1">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      )
    },
    {
      name: 'And More',
      bgClass: 'service-bg-gray',
      icon: (
        <svg viewBox="0 0 24 24" fill="#475569">
          <circle cx="6" cy="12" r="2.2" />
          <circle cx="12" cy="12" r="2.2" />
          <circle cx="18" cy="12" r="2.2" />
        </svg>
      )
    }
  ]

  const steps = [
    {
      num: 1,
      title: 'Register',
      desc: 'Sign up as a user, worker or organization.',
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 12c2.67 0 8 1.34 8 4v2H4v-2c0-2.66 5.33-4 8-4zm0-2a4 4 0 100-8 4 4 0 000 8z" />
        </svg>
      )
    },
    {
      num: 2,
      title: 'Get Verified',
      desc: 'Background and skill verification.',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <path d="m9 15 2 2 4-4" />
        </svg>
      )
    },
    {
      num: 3,
      title: 'Find or Apply',
      desc: 'Browse services or apply to organizations.',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      )
    },
    {
      num: 4,
      title: 'Book or Hire',
      desc: 'Schedule and confirm with ease.',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      )
    },
    {
      num: 5,
      title: 'Rate & Support',
      desc: 'Share feedback and help us grow.',
      icon: (
        <svg viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      )
    }
  ]

  const features = [
    {
      title: 'Cooperative Owned',
      desc: 'Built for people, not profit.',
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
        </svg>
      )
    },
    {
      title: 'Verified & Secure',
      desc: 'Police verification skill trusted profiles.',
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
        </svg>
      )
    },
    {
      title: 'Fair & Transparent',
      desc: 'Fair wages and clear pricing.',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
          <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
          <path d="M7 21h10" />
          <path d="M12 3v18" />
          <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
        </svg>
      )
    },
    {
      title: 'Community Impact',
      desc: 'Supporting local talent and stronger communities.',
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
        </svg>
      )
    }
  ]

  if (currentPage === 'auth') {
    return (
      <AuthPage
        initialMode={authMode}
        onBackToHome={() => {
          if (window.location.hash) {
            window.history.replaceState(null, '', window.location.pathname);
          }
          setCurrentPage('home');
        }}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          if (!user.onboardingCompleted) {
            setShowOnboarding(true);
            setCurrentPage('home');
          } else {
            setCurrentPage('dashboard');
          }
        }}
      />
    );
  }

  // Render Worker Portal (Master Layout + Dashboard / Sub-pages)
  if (currentPage === 'worker' || (currentPage === 'dashboard' && currentUser?.role === 'worker')) {
    return (
      <WorkerLayout
        currentPath={workerPath}
        onNavigate={(path) => setWorkerPath(path)}
        onLogout={handleLogout}
        currentUser={currentUser}
      >
        {workerPath === '/worker/dashboard' ? (
          <WorkerDashboard currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/profile' || workerPath === '/worker/profile/edit' ? (
          <WorkerProfile currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/services' ? (
          <WorkerServices currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/jobs' ? (
          <WorkerAvailableJobs currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/my-jobs' ? (
          <WorkerMyJobs currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/schedule' || workerPath === '/worker/availability' ? (
          <WorkerSchedule currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/earnings' || workerPath === '/worker/payment-history' || workerPath === '/worker/withdraw' ? (
          <WorkerEarnings currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/notifications' ? (
          <WorkerNotifications currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/messages' || workerPath.startsWith('/worker/messages/') ? (
          <WorkerMessages currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/reviews' ? (
          <WorkerReviews currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/performance' ? (
          <WorkerPerformance currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/verification' ? (
          <WorkerVerification currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/documents' ? (
          <WorkerDocuments currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/settings' ? (
          <WorkerSettings currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : workerPath === '/worker/help-support' ? (
          <WorkerHelpSupport currentUser={currentUser} onNavigate={(path) => setWorkerPath(path)} />
        ) : (
          <WorkerPagePlaceholder
            path={workerPath}
            title={getWorkerPageTitle(workerPath)}
            onBackToDashboard={() => setWorkerPath('/worker/dashboard')}
          />
        )}
      </WorkerLayout>
    );
  }

  // Role-Based Dashboard View
  if (currentPage === 'dashboard') {
    if (!currentUser && !urlPreview && !isDashboardPreview) {
      setCurrentPage('home');
      return null;
    }

    // Blocked Account Restriction Guard
    if (currentUser && (currentUser.accountStatus === 'BLOCKED' || currentUser.isBlocked) && currentUser.role !== 'admin') {
      return <BlockedPage user={currentUser} onLogout={handleLogout} />;
    }
    if (urlPreview === 'admin' || urlPreview === 'admin-dashboard' || currentUser?.role === 'admin') {
      return (
        <AdminDashboard
          currentUser={currentUser}
          onLogout={handleLogout}
          onNavigateHome={() => setCurrentPage('home')}
        />
      );
    }
    if (urlPreview === 'user-dashboard') {
      return (
        <UserDashboard
          currentUser={currentUser}
          onLogout={handleLogout}
          onNavigateHome={() => setCurrentPage('home')}
        />
      );
    }

    if (currentUser && !currentUser.onboardingCompleted && !isDashboardPreview && isOnboardingEnforced) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: '#f8fafc', padding: '24px', textAlign: 'center' }}>
          <div style={{ backgroundColor: 'white', padding: '40px', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', maxWidth: '400px', width: '100%' }}>
            <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1e293b', marginBottom: '16px' }}>Almost There!</h2>
            <p style={{ color: '#64748b', marginBottom: '32px' }}>You need to complete your profile setup before accessing the dashboard.</p>
            <button
              onClick={() => {
                setCurrentPage('home');
                setShowOnboarding(true);
              }}
              style={{ width: '100%', backgroundColor: '#059669', color: 'white', fontWeight: '500', padding: '12px', borderRadius: '8px', border: 'none', cursor: 'pointer', marginBottom: '12px' }}
            >
              Complete Setup
            </button>
            <button
              onClick={handleLogout}
              style={{ width: '100%', backgroundColor: 'transparent', color: '#64748b', fontWeight: '500', padding: '12px', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
            >
              Logout
            </button>
          </div>
        </div>
      );
    }

    if (currentUser?.role === 'company') {
      return (
        <CompanyDashboard
          currentUser={currentUser}
          onLogout={handleLogout}
          onNavigateHome={() => setCurrentPage('home')}
        />
      );
    }

    return (
      <DashboardPage
        currentUser={currentUser}
        onLogout={handleLogout}
        onNavigateHome={() => setCurrentPage('home')}
      />
    );
  }

  // Render Main Landing Page
  return (
    <div className="app-container">
      {/* Exact Navbar */}
      <Navbar
        activePage={activeTab}
        onNavigate={(page) => setActiveTab(page)}
        currentUser={currentUser}
        onLogout={handleLogout}
        onDashboardClick={() => setCurrentPage('dashboard')}
        onLoginClick={() => {
          setAuthMode('login');
          setCurrentPage('auth');
        }}
      />

      <main className="main-content">
        {/* HERO SECTION */}
        <section className="hero-section">
          <div className="hero-banner-wrap">
            <img
              src={karmikaBanner}
              alt="Karmika Workers and Community Banner"
              className="hero-banner-image"
            />
            <div className="hero-overlay-gradient"></div>

            <div className="hero-floating-talent-card">
              <div className="talent-avatar-badge">
                <svg viewBox="0 0 24 24" fill="currentColor" className="talent-users-icon">
                  <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                </svg>
              </div>
              <div className="talent-text-col">
                <span className="talent-title">Empowering Local Talent</span>
                <span className="talent-subtitle">for a Better Tomorrow</span>
              </div>
            </div>
          </div>

          <div className="hero-content-container">
            <div className="hero-text-area">
              <h1 className="hero-heading">
                Skilled People.<br />
                <span className="hero-highlight">Stronger Communities.</span>
              </h1>
              <p className="hero-description">
                A cooperative platform connecting verified skilled workers with households and organizations — for a fairer, safer and more inclusive tomorrow.
              </p>

              <div className="hero-cta-group">
                <button
                  className="cta-primary-btn"
                  onClick={() => setCurrentPage('worker')}
                >
                  <span>Worker Dashboard Demo</span>
                  <svg className="cta-arrow-icon" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
                <button
                  className="cta-outline-btn"
                  onClick={() => {
                    setAuthMode('login');
                    setCurrentPage('auth');
                  }}
                >
                  Login / Register
                </button>
              </div>

              <p className="hero-subtext">
                Join as a worker, hire skilled professionals, or partner with us.
              </p>

              {/* 4 Value proposition badges */}
              <div className="hero-badges-row">
                <div className="badge-card">
                  <div className="badge-icon green-bg">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
                    </svg>
                  </div>
                  <div className="badge-text">
                    <strong>Verified</strong>
                    <span>Professionals</span>
                  </div>
                </div>

                <div className="badge-card">
                  <div className="badge-icon blue-bg">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                    </svg>
                  </div>
                  <div className="badge-text">
                    <strong>Safe & Trusted</strong>
                    <span>Services</span>
                  </div>
                </div>

                <div className="badge-card">
                  <div className="badge-icon yellow-bg">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  </div>
                  <div className="badge-text">
                    <strong>Fair Wages</strong>
                    <span>Better Livelihoods</span>
                  </div>
                </div>

                <div className="badge-card">
                  <div className="badge-icon red-bg">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  </div>
                  <div className="badge-text">
                    <strong>Stronger</strong>
                    <span>Communities</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pronounced Bottom SVG Wave Curves */}
          <div className="hero-wave-curve-container" aria-hidden="true">
            <svg
              viewBox="0 0 1440 140"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              preserveAspectRatio="none"
              className="hero-wave-svg"
            >
              <path
                d="M0,50 C320,130 560,0 880,75 C1140,130 1320,15 1440,45 L1440,140 L0,140 Z"
                fill="#ffffff"
              />
            </svg>
          </div>
        </section>

        {/* SECTION 1: OUR SERVICES */}
        <section className="services-section">
          <div className="section-container">
            <div className="section-header-center">
              <div className="section-tag-row">
                <span className="section-tag-text">OUR SERVICES</span>
                <span className="section-tag-line" />
              </div>
              <h2 className="section-title">Everyday Services. Exceptional People.</h2>
              <p className="section-subtitle">
                From home repairs to personal care, find trusted professionals for all your needs.
              </p>
            </div>

            <div className="services-cards-grid">
              {services.map((srv, idx) => (
                <div key={idx} className={`service-card ${srv.bgClass}`}>
                  <div className="service-icon-box">
                    {srv.icon}
                  </div>
                  <span className="service-name">{srv.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 2: HOW KARMIKA WORKS */}
        <section className="how-it-works-section">
          <div className="section-container">
            <div className="section-header-center">
              <h2 className="section-title">How Karmika Works</h2>
              <p className="section-subtitle">
                A simple, secure, and transparent process for everyone.
              </p>
            </div>

            <div className="steps-row">
              {steps.map((step, idx) => (
                <div key={idx} className="step-wrapper">
                  <div className="step-card">
                    <div className="step-badge-num">{step.num}</div>
                    <div className="step-icon-circle">
                      {step.icon}
                    </div>
                    <h3 className="step-title">{step.title}</h3>
                    <p className="step-desc">{step.desc}</p>
                  </div>

                  {idx < steps.length - 1 && (
                    <div className="step-arrow">
                      <svg viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3: WHY CHOOSE KARMIKA? */}
        <section className="why-choose-section">
          <div className="section-container">
            <div className="section-header-center">
              <h2 className="section-title">Why Choose Karmika?</h2>
            </div>

            <div className="why-choose-grid">
              {features.map((feat, idx) => (
                <div key={idx} className="why-card">
                  <div className="why-icon-bubble">
                    {feat.icon}
                  </div>
                  <div className="why-card-content">
                    <h3 className="why-card-title">{feat.title}</h3>
                    <p className="why-card-desc">{feat.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: WHAT OUR USERS SAY */}
        <section className="testimonials-section">
          <div className="section-container">
            {/* Header with Title and "View All Testimonials" button */}
            <div className="testimonials-header-bar">
              <div className="testimonials-heading-col">
                <span className="testimonials-tag">WHAT OUR USERS SAY</span>
                <h2 className="testimonials-main-title">Real People. Real Stories.</h2>
                <p className="testimonials-main-sub">
                  Hear from workers, households, and organizations who are making a difference with Karmika.
                </p>
              </div>
              <button type="button" className="view-all-testimonials-btn">
                <span>View All Testimonials</span>
                <svg className="view-all-arrow" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            {/* Testimonials Carousel Row with Left and Right Arrows */}
            <div className="testimonials-carousel-container">
              <button
                type="button"
                className="carousel-nav-btn prev-btn"
                onClick={() => setTestimonialIdx((prev) => (prev === 0 ? testimonials.length - 1 : prev - 1))}
                aria-label="Previous testimonial"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>

              <div className="testimonials-cards-grid">
                {testimonials.map((item, idx) => {
                  const isHighlighted = testimonialIdx === idx;
                  return (
                    <div
                      key={item.id}
                      className={`testimonial-story-card ${isHighlighted ? 'active-highlight' : ''}`}
                      onClick={() => setTestimonialIdx(idx)}
                    >
                      <div className="card-avatar-wrapper">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="user-circular-avatar"
                        />
                      </div>

                      <div className="card-body-wrapper">
                        <p className="user-testimonial-quote">
                          "{item.quote}"
                        </p>

                        <div className="card-footer-meta">
                          <div className="author-details-col">
                            <strong className="author-full-name">{item.name}</strong>
                            <span className="author-sub-info">{item.role}</span>
                          </div>

                          <div className="stars-rating-list">
                            {[...Array(item.stars)].map((_, s) => (
                              <svg key={s} className="card-star-icon" viewBox="0 0 20 20" fill="#f59e0b">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                              </svg>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="carousel-nav-btn next-btn"
                onClick={() => setTestimonialIdx((prev) => (prev === testimonials.length - 1 ? 0 : prev + 1))}
                aria-label="Next testimonial"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            {/* Pagination Dots */}
            <div className="testimonials-dots-indicator">
              {testimonials.map((_, dotIdx) => (
                <button
                  key={dotIdx}
                  type="button"
                  className={`dot-indicator ${testimonialIdx === dotIdx ? 'dot-active' : ''}`}
                  onClick={() => setTestimonialIdx(dotIdx)}
                  aria-label={`Go to slide ${dotIdx + 1}`}
                />
              ))}
            </div>
          </div>
        </section>
      </main>

      {showOnboarding && (
        <OnboardingModal
          currentUser={currentUser}
          onComplete={(updatedUser) => {
            setCurrentUser(updatedUser);
            setShowOnboarding(false);
            setCurrentPage('dashboard');
          }}
          onDismiss={() => {
            setShowOnboarding(false);
          }}
        />
      )}

      {/* Global Video Calling System */}
      <VideoCallModal />
    </div>
  )
}
export default App
