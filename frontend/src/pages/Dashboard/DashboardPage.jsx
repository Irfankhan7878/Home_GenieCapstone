import { DashboardProvider, useDashboard } from '../../context/DashboardContext';
import { PoliceProvider } from '../../context/PoliceContext';
import Sidebar from '../../components/Sidebar/Sidebar';
import UserDashboardHome from './User/UserDashboardHome';
import UserBookingsPage from './User/UserBookingsPage';
import UserBookServicePage from './User/UserBookServicePage';
import UserSavedCompaniesPage from './User/UserSavedCompaniesPage';
import UserPaymentPage from './User/UserPaymentPage';
import PaymentCheckoutPage from './User/PaymentCheckoutPage';
import UserReviewsPage from './User/UserReviewsPage';
import UserProfilePage from './User/UserProfilePage';
import UserMessagesPage from './User/UserMessagesPage';
import UserSupportPage from './User/UserSupportPage';
import UserSettingsPage from './User/UserSettingsPage';

// Police Portal Pages
import PoliceDashboardHome from './Police/PoliceDashboardHome';
import WorkerVerificationPage from './Police/WorkerVerificationPage';
import CompanyVerificationPage from './Police/CompanyVerificationPage';
import VerifiedWorkersPage from './Police/VerifiedWorkersPage';
import VerifiedCompaniesPage from './Police/VerifiedCompaniesPage';
import RejectedRequestsPage from './Police/RejectedRequestsPage';
import PoliceProfilePage from './Police/PoliceProfilePage';

import './DashboardPage.css';

export default function DashboardPage({ currentUser, onLogout, onNavigateHome }) {
  return (
    <DashboardProvider initialUser={currentUser} onLogout={onLogout} onNavigateHome={onNavigateHome}>
      <PoliceProvider>
        <DashboardInner />
      </PoliceProvider>
    </DashboardProvider>
  );
}

function DashboardInner() {
  const { activePage } = useDashboard();
  return (
    <div className="dashboard-shell">
      <Sidebar />
      <main className={`dashboard-main ${activePage === 'messages' ? 'dashboard-main-fixed' : ''}`} id="dashboard-main-content">
        <DashboardContent />
      </main>
    </div>
  );
}

function DashboardContent() {
  const { activePage, user } = useDashboard();

  // ── Police Portal Role Routing ──
  if (user?.role === 'police') {
    if (activePage === 'dashboard') {
      return <PoliceDashboardHome />;
    }
    if (activePage === 'worker-verification') {
      return <WorkerVerificationPage />;
    }
    if (activePage === 'company-verification') {
      return <CompanyVerificationPage />;
    }
    if (activePage === 'verified-workers') {
      return <VerifiedWorkersPage />;
    }
    if (activePage === 'verified-companies') {
      return <VerifiedCompaniesPage />;
    }
    if (activePage === 'rejected-requests') {
      return <RejectedRequestsPage />;
    }
    if (activePage === 'profile' || activePage === 'settings') {
      return <PoliceProfilePage />;
    }
    return <PoliceDashboardHome />;
  }

  // ── User / Customer Pages ──
  if (activePage === 'dashboard') {
    return <UserDashboardHome />;
  }

  if (activePage === 'bookings') {
    return <UserBookingsPage />;
  }

  if (activePage === 'book-service') {
    return <UserBookServicePage />;
  }

  if (activePage === 'payment-checkout') {
    return <PaymentCheckoutPage />;
  }

  if (activePage === 'saved-companies') {
    return <UserSavedCompaniesPage />;
  }

  if (activePage === 'messages') {
    return <UserMessagesPage />;
  }

  if (activePage === 'payments') {
    return <UserPaymentPage />;
  }

  if (activePage === 'reviews') {
    return <UserReviewsPage />;
  }

  if (activePage === 'profile') {
    return <UserProfilePage />;
  }

  if (activePage === 'support') {
    return <UserSupportPage />;
  }

  if (activePage === 'settings') {
    return <UserSettingsPage />;
  }

  // ── Placeholder for all other pages ──
  return (
    <div className="dashboard-page-content">
      <div className="dashboard-placeholder">
        <div className="placeholder-icon" aria-hidden="true">🚧</div>
        <h2 className="placeholder-title">
          {activePage.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
        </h2>
        <p className="placeholder-desc">
          Coming soon — signed in as <strong>{user?.role ?? 'user'}</strong>.
        </p>
        <p className="placeholder-hint">
          Connect your backend API and drop the page component here.
        </p>
      </div>
    </div>
  );
}

