import { createContext, useContext, useState, useEffect } from 'react';

/**
 * DashboardContext
 * ─────────────────────────────────────────────────────────────
 * Holds the authenticated user session for the entire dashboard.
 * 
 * TODAY  → mock data is seeded here for template/design work.
 * LATER  → replace `mockUser` with a real API call to:
 *           GET /api/v1/auth/me  (or decode JWT from localStorage)
 *           and populate `user` from the response.
 *
 * Roles supported: 'user' | 'worker' | 'company'
 */

const DashboardContext = createContext(null);

// ── Mock user – swap this object with your real API response ──
const mockUser = {
  id: 'usr_demo_001',
  name: 'Priya Sharma',
  username: 'priya_sharma',
  email: 'priya@example.com',
  phoneNumber: '+91 98765 43210',
  role: 'user',
  onboardingCompleted: true,
  avatarUrl: null,           // null → shows initials avatar
  unreadMessages: 3,         // badge count shown on Messages nav item
  unreadNotifications: 5,
};

// ── Mock Police User – for Police Authority Dashboard preview ──
const mockPoliceUser = {
  id: 'pol_chd_001',
  name: 'Insp. R. S. Rathore',
  username: 'sho_sector22_chd',
  email: 'sho.sector22@chandigarhpolice.gov.in',
  phoneNumber: '+91 172 270 0412',
  role: 'police',
  station: 'Central Police Station, Sector 22, Chandigarh',
  onboardingCompleted: true,
  avatarUrl: null,
  unreadMessages: 0,
  unreadNotifications: 3,
};

export function DashboardProvider({ children, initialUser, onLogout, onNavigateHome }) {
  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const previewParam = searchParams?.get('preview');
  const isPreview = Boolean(previewParam);
  const roleParam = searchParams?.get('role');
  const pageParam = searchParams?.get('page');
  const isPolice = previewParam === 'police' || previewParam === 'police-portal' || roleParam === 'police' || previewParam === 'police-verification';

  const [user, setUser] = useState(() => {
    if (initialUser) {
      const base = initialUser.role === 'police' || isPolice ? mockPoliceUser : mockUser;
      return { ...base, ...initialUser };
    }
    if (isPolice) return mockPoliceUser;
    return isPreview ? (roleParam ? { ...mockUser, role: roleParam } : mockUser) : null;
  });

  const [activePage, setActivePage] = useState(() => {
    if (pageParam) return pageParam;
    if (previewParam === 'police-verification') return 'worker-verification';
    return 'dashboard';
  });

  // Holds booking details after creation — passed to payment checkout
  const [pendingBooking, setPendingBooking] = useState(null);

  useEffect(() => {
    if (initialUser) {
      const base = initialUser.role === 'police' || isPolice ? mockPoliceUser : mockUser;
      setUser((prev) => ({ ...prev, ...base, ...initialUser }));
    } else if (!isPreview && !isPolice) {
      setUser(null);
    }
  }, [initialUser, isPreview, isPolice]);

  const updateUser = (patch) => setUser((prev) => ({ ...prev, ...patch }));

  const logout = () => {
    if (onLogout) {
      onLogout();
    } else {
      setUser(null);
    }
  };

  return (
    <DashboardContext.Provider
      value={{ user, setUser, updateUser, logout, activePage, setActivePage, onNavigateHome, pendingBooking, setPendingBooking }}
    >
      {children}
    </DashboardContext.Provider>
  );
}


export const useDashboard = () => {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used inside <DashboardProvider>');
  return ctx;
};
