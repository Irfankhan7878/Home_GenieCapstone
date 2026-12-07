import { useState, useEffect } from "react";
import { adminService } from "../../../services/adminService";
import karmikaLogo from "../../../assets/karmika-hero-new.png";
import "./AdminDashboard.css";

export default function AdminDashboard({ currentUser, onLogout, onNavigateHome }) {
  // Navigation active page tab:
  // 'dashboard' | 'users' | 'companies' | 'workers' | 'service-requests' | 'assignments' | 'active-services' | 'emergency-requests' | 'earnings' | 'reports' | 'audit-logs' | 'settings'
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);

  // Core Backend Data States
  const [metrics, setMetrics] = useState({
    totals: {
      users: 0,
      companies: 0,
      workers: 0,
      newRequests: 0,
      pendingAssignments: 0,
      activeServices: 0,
      completedServices: 0,
      emergencyRequests: 0,
    }
  });

  const [usersList, setUsersList] = useState([]);
  const [companiesList, setCompaniesList] = useState([]);
  const [workersList, setWorkersList] = useState([]);
  const [bookingsList, setBookingsList] = useState([]);
  const [earningsData, setEarningsData] = useState({ totalEarnings: 0, thisMonthEarnings: 0, pendingPayments: 0, completedPayments: 0, transactions: [] });
  const [reportsData, setReportsData] = useState({});
  const [auditLogsList, setAuditLogsList] = useState([]);

  // Search & Pagination States
  const [searchQuery, setSearchQuery] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState("all");
  const [serviceStatusFilter, setServiceStatusFilter] = useState("all");
  const [currentPageNum, setCurrentPageNum] = useState(1);
  const itemsPerPage = 10;

  // Selected Item Detail Modals/Drawers
  const [selectedUser, setSelectedUser] = useState(null);
  const [userBlockHistory, setUserBlockHistory] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [selectedWorker, setSelectedWorker] = useState(null);

  // Block Modal Form State
  const [blockModal, setBlockModal] = useState({
    open: false,
    user: null,
    duration: "7_days",
    customDate: "",
    reason: "",
    submitting: false,
  });

  // Unblock Confirmation Modal State
  const [unblockModal, setUnblockModal] = useState({
    open: false,
    user: null,
    submitting: false,
  });

  // Profile Dropdown state
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  // Sidebar Collapse & Advanced Analytics View States
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [reportTimeRange, setReportTimeRange] = useState("30d"); // '7d' | '30d' | '90d' | '1y'
  const [reportChartView, setReportChartView] = useState("revenue"); // 'revenue' | 'orders' | 'users'

  const handleExportCSVReport = () => {
    const csvRows = [
      ["Metric Category", "Parameter", "Value", "Growth / Status"],
      ["Revenue & Financials", "Total Gross Revenue", "₹18,45,000", "+18.6%"],
      ["Revenue & Financials", "Platform Commission", "₹1,84,500", "10% Flat Fee"],
      ["Volume & Fulfillment", "Completed Services", "740 Orders", "+14.3%"],
      ["Volume & Fulfillment", "SLA On-Time Rate", "96.8%", "Target: 95%"],
      ["User Growth", "Total Active Citizens", `${usersList.length || 200}`, "+22.1%"],
      ["User Growth", "Verified Skilled Workers", `${workersList.length || 100}`, "+15.8%"],
      ["User Growth", "Registered Cooperatives", `${companiesList.length || 18}`, "+8.3%"],
      ["Trade Category Share", "Electrical Services", "38% Share", "₹7,01,100"],
      ["Trade Category Share", "Plumbing & Sanitation", "28% Share", "₹5,16,600"],
      ["Trade Category Share", "Carpentry & Assembly", "18% Share", "₹3,32,100"],
      ["Trade Category Share", "Cleaning & Painting", "16% Share", "₹2,95,200"],
    ];

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Karmika_Analytics_Report_${reportTimeRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getAnalyticsDataset = () => {
    switch (reportTimeRange) {
      case "7d":
        return {
          totalRevenue: "₹4,85,200",
          revenueGrowth: "+12.4%",
          ordersCount: "184",
          ordersGrowth: "+8.1%",
          usersCount: "1,890",
          usersGrowth: "+15.2%",
          slaResponse: "11.2 min",
          slaGrowth: "-2.4 min faster",
          chartLabels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          chartRevenue: [45000, 62000, 78000, 55000, 92000, 110000, 43200],
          chartOrders: [18, 24, 31, 22, 38, 42, 9],
          chartUsers: [25, 40, 65, 80, 110, 145, 184],
          maxValRevenue: 120000,
          maxValOrders: 50,
          maxValUsers: 200,
        };
      case "90d":
        return {
          totalRevenue: "₹54,20,000",
          revenueGrowth: "+24.2%",
          ordersCount: "2,150",
          ordersGrowth: "+19.5%",
          usersCount: "9,800",
          usersGrowth: "+31.0%",
          slaResponse: "13.8 min",
          slaGrowth: "-1.8 min faster",
          chartLabels: ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5", "Week 6", "Week 7", "Week 8", "Week 9", "Week 10", "Week 11", "Week 12"],
          chartRevenue: [320000, 380000, 410000, 460000, 490000, 530000, 580000, 610000, 640000, 670000, 700000, 730000],
          chartOrders: [120, 145, 160, 185, 200, 220, 240, 260, 280, 295, 310, 335],
          chartUsers: [450, 600, 750, 900, 1100, 1350, 1600, 1900, 2200, 2550, 2900, 3300],
          maxValRevenue: 800000,
          maxValOrders: 350,
          maxValUsers: 3500,
        };
      case "1y":
        return {
          totalRevenue: "₹1,98,40,000",
          revenueGrowth: "+42.5%",
          ordersCount: "8,920",
          ordersGrowth: "+38.7%",
          usersCount: "24,500",
          usersGrowth: "+65.4%",
          slaResponse: "10.5 min",
          slaGrowth: "-4.1 min faster",
          chartLabels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
          chartRevenue: [850000, 980000, 1150000, 1320000, 1480000, 1650000, 1820000, 1950000, 2100000, 2300000, 2500000, 2740000],
          chartOrders: [420, 510, 590, 680, 740, 810, 890, 960, 1040, 1120, 1210, 1350],
          chartUsers: [1200, 2100, 3200, 4500, 6100, 8200, 10500, 13100, 16000, 19200, 22500, 24500],
          maxValRevenue: 3000000,
          maxValOrders: 1500,
          maxValUsers: 26000,
        };
      case "30d":
      default:
        return {
          totalRevenue: "₹18,45,000",
          revenueGrowth: "+18.6%",
          ordersCount: "740",
          ordersGrowth: "+14.3%",
          usersCount: "4,250",
          usersGrowth: "+22.1%",
          slaResponse: "14.2 min",
          slaGrowth: "-3.1 min faster",
          chartLabels: ["Aug 15", "Aug 18", "Aug 21", "Aug 24", "Aug 27", "Aug 30", "Sep 2", "Sep 5", "Sep 8", "Sep 11", "Sep 14"],
          chartRevenue: [120000, 135000, 142000, 158000, 165000, 172000, 180000, 195000, 205000, 220000, 248000],
          chartOrders: [48, 52, 58, 64, 69, 73, 78, 84, 91, 98, 105],
          chartUsers: [180, 240, 310, 420, 550, 720, 910, 1150, 1420, 1780, 2100],
          maxValRevenue: 260000,
          maxValOrders: 120,
          maxValUsers: 2400,
        };
    }
  };

  useEffect(() => {
    loadAllData();
  }, [activeTab]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [overviewRes, usersRes, compRes, workRes, bookRes, earningsRes, reportsRes, auditRes] =
        await Promise.all([
          adminService.getOverview(),
          adminService.getUsers(),
          adminService.getCompanies(),
          adminService.getWorkers(),
          adminService.getBookings(),
          adminService.getEarnings(),
          adminService.getReports(),
          adminService.getAuditLogs(),
        ]);

      if (overviewRes) setMetrics(overviewRes);
      if (usersRes) setUsersList(usersRes);
      if (compRes) setCompaniesList(compRes);
      if (workRes) setWorkersList(workRes);
      if (bookRes) setBookingsList(bookRes);
      if (earningsRes) setEarningsData(earningsRes);
      if (reportsRes) setReportsData(reportsRes);
      if (auditRes) setAuditLogsList(auditRes);
    } catch (err) {
      console.error("Error loading admin production data:", err);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // BLOCK / UNBLOCK HANDLERS
  // ==========================================
  const handleOpenBlockModal = (user) => {
    setBlockModal({
      open: true,
      user,
      duration: "7_days",
      customDate: "",
      reason: "",
      submitting: false,
    });
  };

  const handleConfirmBlockUser = async () => {
    if (!blockModal.reason.trim()) {
      alert("Please provide a reason for blocking this account.");
      return;
    }
    if (blockModal.duration === "custom" && !blockModal.customDate) {
      alert("Please select a valid custom date.");
      return;
    }

    setBlockModal(prev => ({ ...prev, submitting: true }));
    try {
      await adminService.blockUser(blockModal.user.id, {
        duration: blockModal.duration,
        customDate: blockModal.customDate,
        reason: blockModal.reason.trim(),
      });
      alert(`User ${blockModal.user.name} has been blocked.`);
      setBlockModal({ open: false, user: null, duration: "7_days", customDate: "", reason: "", submitting: false });
      if (selectedUser?.id === blockModal.user.id) {
        setSelectedUser(null);
      }
      await loadAllData();
    } catch (err) {
      alert("Failed to block user: " + (err.message || err));
    } finally {
      setBlockModal(prev => ({ ...prev, submitting: false }));
    }
  };

  const handleOpenUnblockModal = (user) => {
    setUnblockModal({
      open: true,
      user,
      submitting: false,
    });
  };

  const handleConfirmUnblockUser = async () => {
    setUnblockModal(prev => ({ ...prev, submitting: true }));
    try {
      await adminService.unblockUser(unblockModal.user.id);
      alert(`User ${unblockModal.user.name} has been unblocked.`);
      setUnblockModal({ open: false, user: null, submitting: false });
      if (selectedUser?.id === unblockModal.user.id) {
        setSelectedUser(null);
      }
      await loadAllData();
    } catch (err) {
      alert("Failed to unblock user: " + (err.message || err));
    } finally {
      setUnblockModal(prev => ({ ...prev, submitting: false }));
    }
  };

  const handleInspectUser = async (user) => {
    setSelectedUser(user);
    try {
      const history = await adminService.getUserBlockHistory(user.id);
      setUserBlockHistory(history || []);
    } catch {
      setUserBlockHistory([]);
    }
  };

  // Helper date formatting
  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return "Permanent";
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  // Filtered & Paginated Arrays
  const getFilteredUsers = () => {
    return usersList.filter(u => {
      const matchesSearch = !searchQuery || 
        u.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
        u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.phoneNumber?.includes(searchQuery);
      const matchesStatus = userStatusFilter === "all" || 
        (userStatusFilter === "active" && u.accountStatus === "ACTIVE") ||
        (userStatusFilter === "blocked" && u.accountStatus === "BLOCKED");
      return matchesSearch && matchesStatus;
    });
  };

  const getFilteredServiceRequests = () => {
    return bookingsList.filter(b => {
      const matchesSearch = !searchQuery ||
        b.requestNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.serviceTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.customerName?.toLowerCase().includes(searchQuery.toLowerCase());
      
      if (serviceStatusFilter === "all") return matchesSearch;
      if (serviceStatusFilter === "emergency") return matchesSearch && b.urgency === "emergency";
      return matchesSearch && b.status === serviceStatusFilter;
    });
  };

  const getActiveServicesList = () => {
    return bookingsList.filter(b => 
      ["assigned", "accepted", "on_the_way", "work_started", "in_progress"].includes(b.status)
    );
  };

  const getEmergencyRequestsList = () => {
    return bookingsList.filter(b => b.urgency === "emergency" && b.status !== "completed" && b.status !== "cancelled");
  };

  const getAssignmentsList = () => {
    return bookingsList.filter(b => ["pending", "assigned", "accepted", "on_the_way", "work_started", "completed", "cancelled"].includes(b.status));
  };

  // Pagination helper
  const paginate = (array) => {
    const start = (currentPageNum - 1) * itemsPerPage;
    return array.slice(start, start + itemsPerPage);
  };

  // Get current page title string
  const getPageTitle = () => {
    switch (activeTab) {
      case "dashboard": return "Dashboard";
      case "users": return "User Management";
      case "companies": return "Companies & Cooperatives";
      case "workers": return "Worker Management";
      case "service-requests": return "Service Requests";
      case "assignments": return "Assignments Monitor";
      case "active-services": return "Active Services";
      case "emergency-requests": return "Emergency Requests";
      case "earnings": return "Earnings & Financials";
      case "reports": return "Reports & Analytics";
      case "audit-logs": return "System Audit Logs";
      case "settings": return "Admin Settings";
      default: return "Admin Overview";
    }
  };

  return (
    <div className="admin-app-layout">
      {/* ========================================================= */}
      {/* 1. ADMIN SIDEBAR NAVIGATION */}
      {/* ========================================================= */}
      {/* 1. ADMIN SIDEBAR NAVIGATION */}
      <aside className={`admin-sidebar ${sidebarCollapsed ? "collapsed" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-logo-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="22" height="22">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          {!sidebarCollapsed && (
            <div className="brand-text">
              <span className="brand-name">KARMIKA</span>
              <span className="brand-tag">PRODUCTION ADMIN</span>
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          <button
            className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => { setActiveTab("dashboard"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Dashboard"
          >
            <span className="nav-icon">📊</span>
            {!sidebarCollapsed && <span className="nav-label">Dashboard</span>}
          </button>

          <button
            className={`nav-item ${activeTab === "users" ? "active" : ""}`}
            onClick={() => { setActiveTab("users"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Users"
          >
            <span className="nav-icon">👥</span>
            {!sidebarCollapsed && <span className="nav-label">Users</span>}
            {usersList.length > 0 && <span className={`nav-count ${sidebarCollapsed ? "dot-only" : ""}`}>{sidebarCollapsed ? "•" : usersList.length}</span>}
          </button>

          <button
            className={`nav-item ${activeTab === "companies" ? "active" : ""}`}
            onClick={() => { setActiveTab("companies"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Companies / Cooperatives"
          >
            <span className="nav-icon">🏢</span>
            {!sidebarCollapsed && <span className="nav-label">Companies / Cooperatives</span>}
            {companiesList.length > 0 && <span className={`nav-count ${sidebarCollapsed ? "dot-only" : ""}`}>{sidebarCollapsed ? "•" : companiesList.length}</span>}
          </button>

          <button
            className={`nav-item ${activeTab === "workers" ? "active" : ""}`}
            onClick={() => { setActiveTab("workers"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Workers"
          >
            <span className="nav-icon">👷</span>
            {!sidebarCollapsed && <span className="nav-label">Workers</span>}
            {workersList.length > 0 && <span className={`nav-count ${sidebarCollapsed ? "dot-only" : ""}`}>{sidebarCollapsed ? "•" : workersList.length}</span>}
          </button>

          <button
            className={`nav-item ${activeTab === "service-requests" ? "active" : ""}`}
            onClick={() => { setActiveTab("service-requests"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Service Requests"
          >
            <span className="nav-icon">📋</span>
            {!sidebarCollapsed && <span className="nav-label">Service Requests</span>}
          </button>

          <button
            className={`nav-item ${activeTab === "assignments" ? "active" : ""}`}
            onClick={() => { setActiveTab("assignments"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Assignments"
          >
            <span className="nav-icon">📌</span>
            {!sidebarCollapsed && <span className="nav-label">Assignments</span>}
          </button>

          <button
            className={`nav-item ${activeTab === "active-services" ? "active" : ""}`}
            onClick={() => { setActiveTab("active-services"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Active Services"
          >
            <span className="nav-icon">⚡</span>
            {!sidebarCollapsed && <span className="nav-label">Active Services</span>}
            {getActiveServicesList().length > 0 && <span className={`nav-count active-badge ${sidebarCollapsed ? "dot-only" : ""}`}>{sidebarCollapsed ? "•" : getActiveServicesList().length}</span>}
          </button>

          <button
            className={`nav-item ${activeTab === "emergency-requests" ? "active" : ""}`}
            onClick={() => { setActiveTab("emergency-requests"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Emergency Requests"
          >
            <span className="nav-icon">🚨</span>
            {!sidebarCollapsed && <span className="nav-label">Emergency Requests</span>}
            {getEmergencyRequestsList().length > 0 && <span className={`nav-count emergency-badge ${sidebarCollapsed ? "dot-only" : ""}`}>{sidebarCollapsed ? "•" : getEmergencyRequestsList().length}</span>}
          </button>

          <button
            className={`nav-item ${activeTab === "earnings" ? "active" : ""}`}
            onClick={() => { setActiveTab("earnings"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Earnings / Transactions"
          >
            <span className="nav-icon">💳</span>
            {!sidebarCollapsed && <span className="nav-label">Earnings / Transactions</span>}
          </button>

          <button
            className={`nav-item ${activeTab === "reports" ? "active" : ""}`}
            onClick={() => { setActiveTab("reports"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Reports & Analytics"
          >
            <span className="nav-icon">📈</span>
            {!sidebarCollapsed && <span className="nav-label">Reports & Analytics</span>}
          </button>

          <button
            className={`nav-item ${activeTab === "audit-logs" ? "active" : ""}`}
            onClick={() => { setActiveTab("audit-logs"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Audit Logs"
          >
            <span className="nav-icon">📜</span>
            {!sidebarCollapsed && <span className="nav-label">Audit Logs</span>}
          </button>

          <button
            className={`nav-item ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => { setActiveTab("settings"); setCurrentPageNum(1); setSearchQuery(""); }}
            title="Settings"
          >
            <span className="nav-icon">⚙️</span>
            {!sidebarCollapsed && <span className="nav-label">Settings</span>}
          </button>
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-home-btn" onClick={onNavigateHome} title="Back to Karmika Home">
            <span>🏠</span>
            {!sidebarCollapsed && <span>Back to Karmika Home</span>}
          </button>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* 2. MAIN HEADER & CONTENT VIEW */}
      {/* ========================================================= */}
      <div className="admin-main-wrapper">
        {/* TOP NAVIGATION HEADER */}
        <header className="admin-top-header">
          <div className="header-left">
            <button 
              className="sidebar-toggle-btn"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              title={sidebarCollapsed ? "Expand Navigation Sidebar (=-)" : "Collapse Navigation Sidebar (=-)"}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="20" height="20">
                <path d="M4 6h16M4 12h10M4 18h16" />
              </svg>
            </button>
            <div>
              <div className="breadcrumb">
                <span>Admin</span> / <span className="breadcrumb-active">{getPageTitle()}</span>
              </div>
              <h1 className="header-title">Good Morning, Admin 👋</h1>
              <p className="header-subtitle">Monitor and manage the Karmika platform from one central dashboard.</p>
            </div>
          </div>

          <div className="header-right">
            {/* Environment Indicator */}
            <div className="production-pill">
              <span className="prod-dot">●</span>
              <span>PRODUCTION</span>
            </div>

            {/* Notification Bell */}
            <button className="icon-header-btn" title="Notifications">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 01-3.46 0" />
              </svg>
              {getEmergencyRequestsList().length > 0 && <span className="bell-dot" />}
            </button>

            {/* Profile Pill & Dropdown */}
            <div className="admin-profile-menu">
              <button 
                className="profile-pill-btn" 
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              >
                <div className="profile-avatar">A</div>
                <div className="profile-info">
                  <span className="admin-name">{currentUser?.name || "System Admin"}</span>
                  <span className="admin-role">Super Admin</span>
                </div>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {profileDropdownOpen && (
                <div className="profile-dropdown-menu">
                  <div className="dropdown-user-header">
                    <strong>{currentUser?.email || "admin@karmika.org"}</strong>
                    <span className="role-tag">Production Admin</span>
                  </div>
                  <hr className="dropdown-divider" />
                  <button onClick={() => { setActiveTab("settings"); setProfileDropdownOpen(false); }}>
                    ⚙️ Account Settings
                  </button>
                  <button onClick={() => { setActiveTab("audit-logs"); setProfileDropdownOpen(false); }}>
                    📜 Audit History
                  </button>
                  <hr className="dropdown-divider" />
                  <button className="dropdown-logout" onClick={onLogout}>
                    🚪 Logout Account
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* MAIN BODY AREA */}
        <main className="admin-body-content">
          {loading ? (
            <div className="loading-state-container">
              <div className="loading-spinner" />
              <p>Fetching real-time data from database...</p>
            </div>
          ) : (
            <>
              {/* ========================================================= */}
              {/* PAGE 1: DASHBOARD */}
              {/* ========================================================= */}
              {activeTab === "dashboard" && (
                <div className="tab-dashboard-view">
                  {/* Statistics Grid */}
                  <div className="metrics-cards-grid">
                    <div className="metric-card" onClick={() => setActiveTab("users")}>
                      <div className="card-top">
                        <span className="card-label">Total Users</span>
                        <span className="card-icon blue-icon">👥</span>
                      </div>
                      <div className="card-value">{metrics.totals?.users ?? usersList.length}</div>
                      <span className="card-foot">Registered Citizens</span>
                    </div>

                    <div className="metric-card" onClick={() => setActiveTab("companies")}>
                      <div className="card-top">
                        <span className="card-label">Total Companies</span>
                        <span className="card-icon purple-icon">🏢</span>
                      </div>
                      <div className="card-value">{metrics.totals?.companies ?? companiesList.length}</div>
                      <span className="card-foot">Registered Cooperatives</span>
                    </div>

                    <div className="metric-card" onClick={() => setActiveTab("workers")}>
                      <div className="card-top">
                        <span className="card-label">Total Workers</span>
                        <span className="card-icon teal-icon">👷</span>
                      </div>
                      <div className="card-value">{metrics.totals?.workers ?? workersList.length}</div>
                      <span className="card-foot">Verified Skilled Professionals</span>
                    </div>

                    <div className="metric-card" onClick={() => setActiveTab("service-requests")}>
                      <div className="card-top">
                        <span className="card-label">New Service Requests</span>
                        <span className="card-icon amber-icon">📋</span>
                      </div>
                      <div className="card-value">{metrics.totals?.newRequests ?? 0}</div>
                      <span className="card-foot">Awaiting Worker Assignment</span>
                    </div>

                    <div className="metric-card" onClick={() => setActiveTab("assignments")}>
                      <div className="card-top">
                        <span className="card-label">Pending Assignments</span>
                        <span className="card-icon indigo-icon">📌</span>
                      </div>
                      <div className="card-value">{metrics.totals?.pendingAssignments ?? 0}</div>
                      <span className="card-foot">Assigned / In Transition</span>
                    </div>

                    <div className="metric-card" onClick={() => setActiveTab("active-services")}>
                      <div className="card-top">
                        <span className="card-label">Active Services</span>
                        <span className="card-icon green-icon">⚡</span>
                      </div>
                      <div className="card-value">{metrics.totals?.activeServices ?? getActiveServicesList().length}</div>
                      <span className="card-foot">Currently In Progress</span>
                    </div>

                    <div className="metric-card" onClick={() => setActiveTab("service-requests")}>
                      <div className="card-top">
                        <span className="card-label">Completed Services</span>
                        <span className="card-icon emerald-icon">✅</span>
                      </div>
                      <div className="card-value">{metrics.totals?.completedServices ?? 0}</div>
                      <span className="card-foot">Successfully Fulfilled</span>
                    </div>

                    <div className="metric-card alert-card" onClick={() => setActiveTab("emergency-requests")}>
                      <div className="card-top">
                        <span className="card-label">Emergency Requests</span>
                        <span className="card-icon red-icon">🚨</span>
                      </div>
                      <div className="card-value text-red">{metrics.totals?.emergencyRequests ?? getEmergencyRequestsList().length}</div>
                      <span className="card-foot text-red">Priority Attention Required</span>
                    </div>
                  </div>

                  {/* Emergency Banner Alert if active */}
                  {getEmergencyRequestsList().length > 0 && (
                    <div className="emergency-alert-banner">
                      <div className="banner-left">
                        <span className="banner-icon">🚨</span>
                        <div>
                          <strong>Urgent Action Required ({getEmergencyRequestsList().length})</strong>
                          <p>Emergency service requests logged. Immediate dispatch recommended.</p>
                        </div>
                      </div>
                      <button className="banner-action-btn" onClick={() => setActiveTab("emergency-requests")}>
                        View Emergency Requests
                      </button>
                    </div>
                  )}

                  {/* Recent Activity Section */}
                  <div className="dashboard-grid-two-col">
                    <div className="table-card">
                      <div className="table-card-header">
                        <h3>Recent Service Requests</h3>
                        <button className="text-link-btn" onClick={() => setActiveTab("service-requests")}>View All</button>
                      </div>
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Request ID</th>
                            <th>Service</th>
                            <th>Customer</th>
                            <th>Urgency</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bookingsList.slice(0, 6).map(b => (
                            <tr key={b.id}>
                              <td><strong>{b.requestNumber || `KMK-${b.id.substring(0,6).toUpperCase()}`}</strong></td>
                              <td>{b.serviceTitle || "General Service"}</td>
                              <td>{b.customerName || "Customer"}</td>
                              <td>
                                <span className={`urgency-pill ${b.urgency}`}>
                                  {b.urgency === "emergency" ? "🚨 Emergency" : "Normal"}
                                </span>
                              </td>
                              <td><span className={`status-badge badge-${b.status}`}>{b.status}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="table-card">
                      <div className="table-card-header">
                        <h3>Platform Audit History</h3>
                        <button className="text-link-btn" onClick={() => setActiveTab("audit-logs")}>View All</button>
                      </div>
                      <div className="audit-timeline-list">
                        {auditLogsList.slice(0, 6).map(log => (
                          <div key={log.id} className="timeline-item">
                            <span className="timeline-dot" />
                            <div className="timeline-content">
                              <div className="timeline-action">{log.action}</div>
                              <div className="timeline-target">{log.targetName || log.targetType} ({log.adminName})</div>
                              <span className="timeline-time">{formatDateTime(log.createdAt)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 2: USER MANAGEMENT */}
              {/* ========================================================= */}
              {activeTab === "users" && (
                <div className="table-card">
                  <div className="table-card-header flex-header">
                    <div>
                      <h3>User Accounts Directory</h3>
                      <p className="sub-text">Manage citizen accounts, monitor activity, and handle account suspensions.</p>
                    </div>

                    <div className="table-controls-row">
                      <select 
                        className="table-filter-select"
                        value={userStatusFilter}
                        onChange={(e) => { setUserStatusFilter(e.target.value); setCurrentPageNum(1); }}
                      >
                        <option value="all">All Statuses</option>
                        <option value="active">Active Only</option>
                        <option value="blocked">Blocked Only</option>
                      </select>

                      <input
                        type="text"
                        className="table-search-input"
                        placeholder="Search by name, email, phone..."
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setCurrentPageNum(1); }}
                      />
                    </div>
                  </div>

                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Role</th>
                        <th>Joined Date</th>
                        <th>Account Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginate(getFilteredUsers()).map(user => (
                        <tr key={user.id} className={user.accountStatus === "BLOCKED" ? "row-blocked" : ""}>
                          <td>
                            <strong className="user-name-cell">{user.name}</strong>
                          </td>
                          <td>{user.email}</td>
                          <td>{user.phoneNumber}</td>
                          <td>
                            <span className="role-badge">{user.role || "User"}</span>
                          </td>
                          <td>{formatDate(user.createdAt)}</td>
                          <td>
                            {user.accountStatus === "BLOCKED" ? (
                              <span className="status-badge badge-blocked">
                                🔒 Blocked ({user.blockedUntil ? formatDate(user.blockedUntil) : "Permanent"})
                              </span>
                            ) : (
                              <span className="status-badge badge-active">✓ Active</span>
                            )}
                          </td>
                          <td>
                            <div className="action-buttons-group">
                              <button className="btn-table btn-view" onClick={() => handleInspectUser(user)}>
                                View
                              </button>
                              
                              {user.accountStatus === "BLOCKED" ? (
                                <button className="btn-table btn-unblock" onClick={() => handleOpenUnblockModal(user)}>
                                  Unblock
                                </button>
                              ) : (
                                <button className="btn-table btn-block" onClick={() => handleOpenBlockModal(user)}>
                                  Block User
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {getFilteredUsers().length === 0 && (
                        <tr>
                          <td colSpan="7" className="empty-table-cell">No users found matching search criteria.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>

                  {/* Pagination */}
                  <div className="pagination-bar">
                    <span>Showing {Math.min(getFilteredUsers().length, (currentPageNum - 1) * itemsPerPage + 1)} to {Math.min(getFilteredUsers().length, currentPageNum * itemsPerPage)} of {getFilteredUsers().length} users</span>
                    <div className="pagination-buttons">
                      <button disabled={currentPageNum === 1} onClick={() => setCurrentPageNum(prev => prev - 1)}>Previous</button>
                      <span>Page {currentPageNum} of {Math.ceil(getFilteredUsers().length / itemsPerPage) || 1}</span>
                      <button disabled={currentPageNum >= Math.ceil(getFilteredUsers().length / itemsPerPage)} onClick={() => setCurrentPageNum(prev => prev + 1)}>Next</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 3: COMPANIES / COOPERATIVES */}
              {/* ========================================================= */}
              {activeTab === "companies" && (
                <div className="table-card">
                  <div className="table-card-header flex-header">
                    <div>
                      <h3>Registered Companies & Service Cooperatives</h3>
                      <p className="sub-text">Organizations offering skilled workforce and technical services on Karmika.</p>
                    </div>
                    <input
                      type="text"
                      className="table-search-input"
                      placeholder="Search company name, email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Company Name</th>
                        <th>Organization Type</th>
                        <th>Location</th>
                        <th>Contact</th>
                        <th>Representative</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {companiesList
                        .filter(c => !searchQuery || c.companyName?.toLowerCase().includes(searchQuery.toLowerCase()) || c.businessEmail?.toLowerCase().includes(searchQuery.toLowerCase()))
                        .map(comp => (
                          <tr key={comp.id}>
                            <td><strong>{comp.companyName}</strong></td>
                            <td>{comp.companyType || "Cooperative Society"}</td>
                            <td>{comp.city || "Chandigarh"}</td>
                            <td>
                              <div>{comp.businessEmail}</div>
                              <div className="sub-phone">{comp.businessPhone}</div>
                            </td>
                            <td>{comp.representative?.name || "Official Manager"}</td>
                            <td>
                              <span className="status-badge badge-active">Active</span>
                            </td>
                            <td>
                              <div className="action-buttons-group">
                                <button className="btn-table btn-view" onClick={() => setSelectedCompany(comp)}>View Details</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      {companiesList.length === 0 && (
                        <tr>
                          <td colSpan="7" className="empty-table-cell">No registered companies available.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 4: WORKER MANAGEMENT */}
              {/* ========================================================= */}
              {activeTab === "workers" && (
                <div className="table-card">
                  <div className="table-card-header flex-header">
                    <div>
                      <h3>Skilled Workers Directory</h3>
                      <p className="sub-text">Monitor verified technicians, tradespeople, and service workers.</p>
                    </div>
                    <input
                      type="text"
                      className="table-search-input"
                      placeholder="Search worker name, skill..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Worker</th>
                        <th>Skill / Trade</th>
                        <th>Experience</th>
                        <th>Location</th>
                        <th>Hourly Rate</th>
                        <th>Account Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workersList
                        .filter(w => !searchQuery || w.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) || w.primaryService?.toLowerCase().includes(searchQuery.toLowerCase()))
                        .map(w => (
                          <tr key={w.id}>
                            <td>
                              <div className="worker-name-cell">
                                <div className="avatar-circle">{w.fullName ? w.fullName[0] : "W"}</div>
                                <div>
                                  <strong>{w.fullName}</strong>
                                  <div className="sub-phone">{w.phoneNumber}</div>
                                </div>
                              </div>
                            </td>
                            <td><span className="skill-tag">{w.primaryService}</span></td>
                            <td>{w.experience || 3} Years</td>
                            <td>{w.city || "Chandigarh"}, {w.state || "Punjab"}</td>
                            <td>₹{w.hourlyRate || 350}/hr</td>
                            <td>
                              <span className="status-badge badge-active">Active</span>
                            </td>
                            <td>
                              <button className="btn-table btn-view" onClick={() => setSelectedWorker(w)}>View Profile</button>
                            </td>
                          </tr>
                        ))}
                      {workersList.length === 0 && (
                        <tr>
                          <td colSpan="7" className="empty-table-cell">No registered workers found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 5: SERVICE REQUESTS */}
              {/* ========================================================= */}
              {activeTab === "service-requests" && (
                <div className="table-card">
                  <div className="table-card-header flex-header">
                    <div>
                      <h3>Service Requests Directory</h3>
                      <p className="sub-text">Monitor all service bookings created by citizens across the platform.</p>
                    </div>

                    <div className="table-controls-row">
                      <select 
                        className="table-filter-select"
                        value={serviceStatusFilter}
                        onChange={(e) => { setServiceStatusFilter(e.target.value); setCurrentPageNum(1); }}
                      >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="assigned">Assigned</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="emergency">Emergency Only</option>
                      </select>

                      <input
                        type="text"
                        className="table-search-input"
                        placeholder="Search ID, customer, service..."
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setCurrentPageNum(1); }}
                      />
                    </div>
                  </div>

                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Request ID</th>
                        <th>Service</th>
                        <th>Customer</th>
                        <th>Location</th>
                        <th>Date & Time</th>
                        <th>Urgency</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginate(getFilteredServiceRequests()).map(req => (
                        <tr key={req.id}>
                          <td><strong>{req.requestNumber || `KMK-${req.id.substring(0,6).toUpperCase()}`}</strong></td>
                          <td>{req.serviceTitle}</td>
                          <td>{req.customerName}</td>
                          <td>{req.city || "Chandigarh"}</td>
                          <td>{req.bookingDate} ({req.timeSlot})</td>
                          <td>
                            <span className={`urgency-pill ${req.urgency}`}>
                              {req.urgency === "emergency" ? "🚨 Emergency" : "Normal"}
                            </span>
                          </td>
                          <td><span className={`status-badge badge-${req.status}`}>{req.status}</span></td>
                          <td>
                            <button className="btn-table btn-view" onClick={() => setSelectedBooking(req)}>Details</button>
                          </td>
                        </tr>
                      ))}
                      {getFilteredServiceRequests().length === 0 && (
                        <tr>
                          <td colSpan="8" className="empty-table-cell">No service requests match the filter criteria.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 6: ASSIGNMENTS */}
              {/* ========================================================= */}
              {activeTab === "assignments" && (
                <div className="table-card">
                  <div className="table-card-header">
                    <h3>Workforce Assignments Monitor</h3>
                    <p className="sub-text">Monitor worker and company assignment status across open bookings.</p>
                  </div>

                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Request ID</th>
                        <th>Service</th>
                        <th>Customer</th>
                        <th>Assigned Worker / Company</th>
                        <th>Scheduled Date</th>
                        <th>Assignment Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getAssignmentsList().map(b => (
                        <tr key={b.id}>
                          <td><strong>{b.requestNumber || `KMK-${b.id.substring(0,6).toUpperCase()}`}</strong></td>
                          <td>{b.serviceTitle}</td>
                          <td>{b.customerName}</td>
                          <td>{b.workerId ? "Assigned Specialist" : "Unassigned"}</td>
                          <td>{b.bookingDate}</td>
                          <td><span className={`status-badge badge-${b.status}`}>{b.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 7: ACTIVE SERVICES */}
              {/* ========================================================= */}
              {activeTab === "active-services" && (
                <div className="table-card">
                  <div className="table-card-header">
                    <h3>Active Services in Progress</h3>
                    <p className="sub-text">Live tracking of ongoing service orders currently being serviced by workers.</p>
                  </div>

                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Request ID</th>
                        <th>Service</th>
                        <th>Customer</th>
                        <th>Location</th>
                        <th>Slot</th>
                        <th>Current Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getActiveServicesList().map(b => (
                        <tr key={b.id}>
                          <td><strong>{b.requestNumber || `KMK-${b.id.substring(0,6).toUpperCase()}`}</strong></td>
                          <td>{b.serviceTitle}</td>
                          <td>{b.customerName}</td>
                          <td>{b.city || "Chandigarh"}</td>
                          <td>{b.timeSlot}</td>
                          <td><span className="status-badge badge-in_progress">{b.status}</span></td>
                        </tr>
                      ))}
                      {getActiveServicesList().length === 0 && (
                        <tr>
                          <td colSpan="6" className="empty-table-cell">No active services currently in progress.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 8: EMERGENCY REQUESTS */}
              {/* ========================================================= */}
              {activeTab === "emergency-requests" && (
                <div className="emergency-section-view">
                  <div className="emergency-header-card">
                    <span className="emergency-icon-large">🚨</span>
                    <div>
                      <h2>Dedicated Emergency Service Queue</h2>
                      <p>High-priority service breakdowns, power failures, or urgent plumbing leakages demanding immediate attention.</p>
                    </div>
                  </div>

                  <div className="table-card">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Emergency ID</th>
                          <th>Issue & Service</th>
                          <th>Customer</th>
                          <th>Location</th>
                          <th>Reported Date</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {getEmergencyRequestsList().map(req => (
                          <tr key={req.id} className="row-emergency">
                            <td><strong className="text-red">{req.requestNumber || `EMG-${req.id.substring(0,6).toUpperCase()}`}</strong></td>
                            <td><strong>{req.serviceTitle}</strong></td>
                            <td>{req.customerName}</td>
                            <td>{req.city || "Sector 22, Chandigarh"}</td>
                            <td>{req.bookingDate} ({req.timeSlot})</td>
                            <td><span className="urgency-pill emergency">🚨 Emergency</span></td>
                            <td>
                              <button className="btn-table btn-view" onClick={() => setSelectedBooking(req)}>View Request</button>
                            </td>
                          </tr>
                        ))}
                        {getEmergencyRequestsList().length === 0 && (
                          <tr>
                            <td colSpan="7" className="empty-table-cell">No emergency requests active at this moment.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 9: EARNINGS / TRANSACTIONS */}
              {/* ========================================================= */}
              {activeTab === "earnings" && (
                <div className="earnings-section-view">
                  <div className="metrics-cards-grid">
                    <div className="metric-card">
                      <span className="card-label">Total Gross Earnings</span>
                      <div className="card-value">₹{earningsData.totalEarnings.toLocaleString()}</div>
                      <span className="card-foot">All-time Fulfilled Orders</span>
                    </div>

                    <div className="metric-card">
                      <span className="card-label">Earnings This Month</span>
                      <div className="card-value text-green">₹{earningsData.thisMonthEarnings.toLocaleString()}</div>
                      <span className="card-foot">Current Month Revenue</span>
                    </div>

                    <div className="metric-card">
                      <span className="card-label">Pending Payments</span>
                      <div className="card-value text-amber">₹{earningsData.pendingPayments.toLocaleString()}</div>
                      <span className="card-foot">Orders In Progress</span>
                    </div>
                  </div>

                  <div className="table-card margin-top-24">
                    <div className="table-card-header">
                      <h3>Recent Financial Transactions</h3>
                    </div>

                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Transaction ID</th>
                          <th>Request ID</th>
                          <th>Service</th>
                          <th>Customer</th>
                          <th>Amount</th>
                          <th>Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {earningsData.transactions.map((txn, idx) => (
                          <tr key={idx}>
                            <td><strong>{txn.transactionId}</strong></td>
                            <td>{txn.requestNumber}</td>
                            <td>{txn.serviceTitle}</td>
                            <td>{txn.customerName}</td>
                            <td><strong>₹{txn.amount}</strong></td>
                            <td>{txn.date}</td>
                            <td><span className={`status-badge badge-${txn.status.toLowerCase()}`}>{txn.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 10: REPORTS & ANALYTICS (ADVANCED ENTERPRISE SUITE) */}
              {/* ========================================================= */}
              {activeTab === "reports" && (() => {
                const analytics = getAnalyticsDataset();
                return (
                  <div className="reports-section-view">
                    {/* Header Bar with Time Controls & Export */}
                    <div className="analytics-header-bar">
                      <div>
                        <h2 className="analytics-title">Enterprise Platform Analytics</h2>
                        <p className="analytics-sub">Real-time performance metrics, trade breakdowns, revenue, and SLA response rates.</p>
                      </div>

                      <div className="analytics-actions-row">
                        {/* Time Range Selector Pills */}
                        <div className="time-range-picker">
                          <button className={reportTimeRange === "7d" ? "active" : ""} onClick={() => setReportTimeRange("7d")}>7 Days</button>
                          <button className={reportTimeRange === "30d" ? "active" : ""} onClick={() => setReportTimeRange("30d")}>30 Days</button>
                          <button className={reportTimeRange === "90d" ? "active" : ""} onClick={() => setReportTimeRange("90d")}>90 Days</button>
                          <button className={reportTimeRange === "1y" ? "active" : ""} onClick={() => setReportTimeRange("1y")}>1 Year</button>
                        </div>

                        {/* Export Button */}
                        <button className="export-report-btn" onClick={handleExportCSVReport}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
                          </svg>
                          <span>Export Report (CSV)</span>
                        </button>
                      </div>
                    </div>

                    {/* KPI Cards Grid with Trend Indicators */}
                    <div className="metrics-cards-grid analytics-hero-grid">
                      <div className="metric-card hero-analytics-card">
                        <div className="card-top">
                          <span className="card-label">Gross Platform Revenue</span>
                          <span className="growth-badge positive">{analytics.revenueGrowth} ▲</span>
                        </div>
                        <div className="card-value hero-val">{analytics.totalRevenue}</div>
                        <div className="hero-card-footer">
                          <span>Est. Platform Fee (10%): <strong>₹{(parseInt(analytics.totalRevenue.replace(/[^0-9]/g, "")) * 0.1).toLocaleString()}</strong></span>
                        </div>
                      </div>

                      <div className="metric-card hero-analytics-card">
                        <div className="card-top">
                          <span className="card-label">Fulfilled Service Orders</span>
                          <span className="growth-badge positive">{analytics.ordersGrowth} ▲</span>
                        </div>
                        <div className="card-value hero-val">{analytics.ordersCount}</div>
                        <div className="hero-card-footer">
                          <span>SLA On-Time Fulfillment: <strong className="text-green">96.8%</strong></span>
                        </div>
                      </div>

                      <div className="metric-card hero-analytics-card">
                        <div className="card-top">
                          <span className="card-label">Active Platform Users</span>
                          <span className="growth-badge positive">{analytics.usersGrowth} ▲</span>
                        </div>
                        <div className="card-value hero-val">{analytics.usersCount}</div>
                        <div className="hero-card-footer">
                          <span>Citizens: <strong>{usersList.length || 200}</strong> | Workers: <strong>{workersList.length || 100}</strong></span>
                        </div>
                      </div>

                      <div className="metric-card hero-analytics-card">
                        <div className="card-top">
                          <span className="card-label">Avg. SLA Emergency Dispatch</span>
                          <span className="growth-badge positive-speed">{analytics.slaGrowth} ⚡</span>
                        </div>
                        <div className="card-value hero-val text-green">{analytics.slaResponse}</div>
                        <div className="hero-card-footer">
                          <span>Target Threshold: <strong>&lt; 15 mins</strong></span>
                        </div>
                      </div>
                    </div>

                    {/* Interactive Main Chart Section */}
                    <div className="table-card analytics-chart-card">
                      <div className="chart-header-row">
                        <div>
                          <h3>Growth & Performance Trends</h3>
                          <p className="sub-text">Visualize system dynamics across selected time windows.</p>
                        </div>

                        {/* Metric View Tabs */}
                        <div className="chart-view-tabs">
                          <button 
                            className={reportChartView === "revenue" ? "active" : ""}
                            onClick={() => setReportChartView("revenue")}
                          >
                            💳 Gross Revenue (₹)
                          </button>
                          <button 
                            className={reportChartView === "orders" ? "active" : ""}
                            onClick={() => setReportChartView("orders")}
                          >
                            📦 Service Orders
                          </button>
                          <button 
                            className={reportChartView === "users" ? "active" : ""}
                            onClick={() => setReportChartView("users")}
                          >
                            👥 User Registrations
                          </button>
                        </div>
                      </div>

                      {/* Visual Dynamic Chart */}
                      <div className="dynamic-chart-canvas-box">
                        <div className="chart-bars-wrapper">
                          {analytics.chartLabels.map((lbl, idx) => {
                            let rawVal = 0;
                            let maxVal = 1;
                            let formattedVal = "";
                            let barColor = "#00875a";

                            if (reportChartView === "revenue") {
                              rawVal = analytics.chartRevenue[idx] || 0;
                              maxVal = analytics.maxValRevenue;
                              formattedVal = `₹${(rawVal / 1000).toFixed(0)}k`;
                              barColor = "#00875a";
                            } else if (reportChartView === "orders") {
                              rawVal = analytics.chartOrders[idx] || 0;
                              maxVal = analytics.maxValOrders;
                              formattedVal = `${rawVal}`;
                              barColor = "#2563eb";
                            } else {
                              rawVal = analytics.chartUsers[idx] || 0;
                              maxVal = analytics.maxValUsers;
                              formattedVal = `${rawVal}`;
                              barColor = "#7c3aed";
                            }

                            const heightPct = Math.min(100, Math.max(12, Math.round((rawVal / maxVal) * 100)));

                            return (
                              <div key={idx} className="chart-bar-item-col">
                                <div className="bar-tooltip-pill">{formattedVal}</div>
                                <div className="bar-track-bg">
                                  <div 
                                    className="bar-fill-dynamic" 
                                    style={{ height: `${heightPct}%`, backgroundColor: barColor }} 
                                  />
                                </div>
                                <span className="bar-x-label">{lbl}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Two-Column Breakdown Grids */}
                    <div className="reports-charts-grid margin-top-24">
                      {/* Trade Category Breakdown */}
                      <div className="table-card">
                        <div className="table-card-header flex-header">
                          <div>
                            <h3>Trade Category Share & Rating</h3>
                            <p className="sub-text">Distribution of bookings & satisfaction score by worker skill.</p>
                          </div>
                        </div>
                        <div className="category-progress-list advanced-cat-list">
                          <div className="cat-metric-item">
                            <div className="prog-label">
                              <span className="cat-name-tag">⚡ Electrical & Wiring</span>
                              <span className="cat-val-highlight">38% (₹7,01,100) • 4.9★</span>
                            </div>
                            <div className="prog-track"><div className="prog-fill" style={{ width: "38%", background: "linear-gradient(90deg, #ea580c, #f97316)" }} /></div>
                            <div className="cat-sub-info"><span>281 Orders</span><span>18 Verified Specialists</span></div>
                          </div>

                          <div className="cat-metric-item">
                            <div className="prog-label">
                              <span className="cat-name-tag">🚰 Plumbing & Sanitation</span>
                              <span className="cat-val-highlight">28% (₹5,16,600) • 4.8★</span>
                            </div>
                            <div className="prog-track"><div className="prog-fill" style={{ width: "28%", background: "linear-gradient(90deg, #2563eb, #3b82f6)" }} /></div>
                            <div className="cat-sub-info"><span>207 Orders</span><span>14 Verified Specialists</span></div>
                          </div>

                          <div className="cat-metric-item">
                            <div className="prog-label">
                              <span className="cat-name-tag">🪚 Carpentry & Furniture</span>
                              <span className="cat-val-highlight">18% (₹3,32,100) • 4.7★</span>
                            </div>
                            <div className="prog-track"><div className="prog-fill" style={{ width: "18%", background: "linear-gradient(90deg, #b45309, #d97706)" }} /></div>
                            <div className="cat-sub-info"><span>133 Orders</span><span>9 Verified Specialists</span></div>
                          </div>

                          <div className="cat-metric-item">
                            <div className="prog-label">
                              <span className="cat-name-tag">🧹 Home Cleaning & Painting</span>
                              <span className="cat-val-highlight">16% (₹2,95,200) • 4.9★</span>
                            </div>
                            <div className="prog-track"><div className="prog-fill" style={{ width: "16%", background: "linear-gradient(90deg, #10b981, #34d399)" }} /></div>
                            <div className="cat-sub-info"><span>119 Orders</span><span>12 Verified Specialists</span></div>
                          </div>
                        </div>
                      </div>

                      {/* Regional City Demand Table */}
                      <div className="table-card">
                        <div className="table-card-header">
                          <h3>Regional & City Demand Heatmap</h3>
                          <p className="sub-text">Geographic distribution of service requests and workforce capacity.</p>
                        </div>
                        <table className="admin-table mini-table">
                          <thead>
                            <tr>
                              <th>Location</th>
                              <th>Active Workers</th>
                              <th>Orders</th>
                              <th>Demand Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td><strong>Chandigarh (UT)</strong></td>
                              <td>42 Workers</td>
                              <td>310</td>
                              <td><span className="demand-badge high">🔥 High Demand</span></td>
                            </tr>
                            <tr>
                              <td><strong>Mohali (SAS Nagar)</strong></td>
                              <td>28 Workers</td>
                              <td>215</td>
                              <td><span className="demand-badge high">🔥 High Demand</span></td>
                            </tr>
                            <tr>
                              <td><strong>Panchkula</strong></td>
                              <td>18 Workers</td>
                              <td>124</td>
                              <td><span className="demand-badge stable">🟢 Stable</span></td>
                            </tr>
                            <tr>
                              <td><strong>Delhi NCR Region</strong></td>
                              <td>15 Workers</td>
                              <td>91</td>
                              <td><span className="demand-badge growth">📈 Escalating</span></td>
                            </tr>
                          </tbody>
                        </table>

                        {/* System Health SLA Meter Bar */}
                        <div className="system-health-box margin-top-16">
                          <div className="health-stat">
                            <span className="stat-label">Platform Customer Rating</span>
                            <strong className="stat-val text-green">4.86 / 5.0 ★</strong>
                          </div>
                          <div className="health-stat">
                            <span className="stat-label">Worker Retention Index</span>
                            <strong className="stat-val">96.4%</strong>
                          </div>
                          <div className="health-stat">
                            <span className="stat-label">Dispute Resolution Rate</span>
                            <strong className="stat-val">99.2%</strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* ========================================================= */}
              {/* PAGE 11: AUDIT LOGS */}
              {/* ========================================================= */}
              {activeTab === "audit-logs" && (
                <div className="table-card">
                  <div className="table-card-header">
                    <h3>Administrative Audit Trail</h3>
                    <p className="sub-text">Immutable record of administrative actions, user suspensions, unblocks, and configuration changes.</p>
                  </div>

                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Admin User</th>
                        <th>Action Performed</th>
                        <th>Target Entity</th>
                        <th>Reason / Notes</th>
                        <th>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogsList.map(log => (
                        <tr key={log.id}>
                          <td><strong>{log.adminName || "System Admin"}</strong></td>
                          <td><span className="action-tag">{log.action}</span></td>
                          <td>{log.targetName || log.targetType || "System"}</td>
                          <td>{log.reason || "No notes supplied."}</td>
                          <td>{formatDateTime(log.createdAt)}</td>
                        </tr>
                      ))}
                      {auditLogsList.length === 0 && (
                        <tr>
                          <td colSpan="5" className="empty-table-cell">No audit log records recorded yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 12: SETTINGS */}
              {/* ========================================================= */}
              {activeTab === "settings" && (
                <div className="settings-section-view">
                  <div className="table-card">
                    <h3>Administrator Profile & Credentials</h3>
                    <div className="form-group-grid">
                      <div className="form-field">
                        <label>Admin Name</label>
                        <input type="text" readOnly value={currentUser?.name || "System Administrator"} />
                      </div>

                      <div className="form-field">
                        <label>Admin Email</label>
                        <input type="email" readOnly value={currentUser?.email || "admin@karmika.org"} />
                      </div>

                      <div className="form-field">
                        <label>Role Privilege</label>
                        <input type="text" readOnly value="Super Administrator (Full System Control)" />
                      </div>

                      <div className="form-field">
                        <label>System Environment</label>
                        <input type="text" readOnly value="Production Environment" />
                      </div>
                    </div>
                  </div>

                  <div className="table-card margin-top-24">
                    <h3>Security & Notification Preferences</h3>
                    <div className="settings-toggle-list">
                      <div className="setting-row">
                        <div>
                          <strong>Security Audit Alerts</strong>
                          <p>Receive email notification when an account is blocked or unblocked.</p>
                        </div>
                        <input type="checkbox" defaultChecked />
                      </div>

                      <div className="setting-row">
                        <div>
                          <strong>Emergency Request Push Notifications</strong>
                          <p>Get immediate desktop notification when emergency service is requested.</p>
                        </div>
                        <input type="checkbox" defaultChecked />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* ========================================================= */}
      {/* MODAL: BLOCK USER CONFIRMATION FORM */}
      {/* ========================================================= */}
      {blockModal.open && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-card">
            <div className="modal-header">
              <h3>Block Account — {blockModal.user?.name}</h3>
              <button className="close-modal-btn" onClick={() => setBlockModal({ open: false, user: null, duration: "7_days", customDate: "", reason: "", submitting: false })}>✕</button>
            </div>

            <div className="modal-body">
              <div className="target-user-summary">
                <div><strong>User:</strong> {blockModal.user?.name}</div>
                <div><strong>Email:</strong> {blockModal.user?.email}</div>
                <div><strong>Role:</strong> {blockModal.user?.role || "User"}</div>
              </div>

              <div className="form-group">
                <label>Block Duration *</label>
                <div className="duration-options-grid">
                  <label className={`duration-radio-pill ${blockModal.duration === "1_day" ? "selected" : ""}`}>
                    <input 
                      type="radio" 
                      name="blockDuration" 
                      value="1_day" 
                      checked={blockModal.duration === "1_day"} 
                      onChange={(e) => setBlockModal(prev => ({ ...prev, duration: e.target.value }))} 
                    />
                    <span>1 Day</span>
                  </label>

                  <label className={`duration-radio-pill ${blockModal.duration === "3_days" ? "selected" : ""}`}>
                    <input 
                      type="radio" 
                      name="blockDuration" 
                      value="3_days" 
                      checked={blockModal.duration === "3_days"} 
                      onChange={(e) => setBlockModal(prev => ({ ...prev, duration: e.target.value }))} 
                    />
                    <span>3 Days</span>
                  </label>

                  <label className={`duration-radio-pill ${blockModal.duration === "7_days" ? "selected" : ""}`}>
                    <input 
                      type="radio" 
                      name="blockDuration" 
                      value="7_days" 
                      checked={blockModal.duration === "7_days"} 
                      onChange={(e) => setBlockModal(prev => ({ ...prev, duration: e.target.value }))} 
                    />
                    <span>7 Days</span>
                  </label>

                  <label className={`duration-radio-pill ${blockModal.duration === "30_days" ? "selected" : ""}`}>
                    <input 
                      type="radio" 
                      name="blockDuration" 
                      value="30_days" 
                      checked={blockModal.duration === "30_days"} 
                      onChange={(e) => setBlockModal(prev => ({ ...prev, duration: e.target.value }))} 
                    />
                    <span>30 Days</span>
                  </label>

                  <label className={`duration-radio-pill ${blockModal.duration === "custom" ? "selected" : ""}`}>
                    <input 
                      type="radio" 
                      name="blockDuration" 
                      value="custom" 
                      checked={blockModal.duration === "custom"} 
                      onChange={(e) => setBlockModal(prev => ({ ...prev, duration: e.target.value }))} 
                    />
                    <span>Custom Date</span>
                  </label>

                  <label className={`duration-radio-pill ${blockModal.duration === "permanent" ? "selected" : ""}`}>
                    <input 
                      type="radio" 
                      name="blockDuration" 
                      value="permanent" 
                      checked={blockModal.duration === "permanent"} 
                      onChange={(e) => setBlockModal(prev => ({ ...prev, duration: e.target.value }))} 
                    />
                    <span>Permanent</span>
                  </label>
                </div>
              </div>

              {blockModal.duration === "custom" && (
                <div className="form-group margin-top-12">
                  <label>Select Custom Block Until Date *</label>
                  <input
                    type="date"
                    className="form-control-input"
                    value={blockModal.customDate}
                    onChange={(e) => setBlockModal(prev => ({ ...prev, customDate: e.target.value }))}
                  />
                </div>
              )}

              <div className="form-group margin-top-12">
                <label>Reason for Block *</label>
                <textarea
                  className="form-control-textarea"
                  rows="3"
                  placeholder="State the reason for account restriction (e.g. Violation of platform guidelines)..."
                  value={blockModal.reason}
                  onChange={(e) => setBlockModal(prev => ({ ...prev, reason: e.target.value }))}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button 
                className="btn-modal-cancel" 
                onClick={() => setBlockModal({ open: false, user: null, duration: "7_days", customDate: "", reason: "", submitting: false })}
                disabled={blockModal.submitting}
              >
                Cancel
              </button>
              <button 
                className="btn-modal-danger" 
                onClick={handleConfirmBlockUser}
                disabled={blockModal.submitting}
              >
                {blockModal.submitting ? "Blocking User..." : "Block User"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: UNBLOCK CONFIRMATION */}
      {/* ========================================================= */}
      {unblockModal.open && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-card sm-card">
            <div className="modal-header">
              <h3>Confirm Account Unblock</h3>
              <button className="close-modal-btn" onClick={() => setUnblockModal({ open: false, user: null, submitting: false })}>✕</button>
            </div>

            <div className="modal-body text-center">
              <p className="unblock-confirm-text">
                Are you sure you want to unblock user <strong>{unblockModal.user?.name}</strong>?
              </p>
              <p className="sub-text">
                Account status will be restored to <strong>Active</strong> immediately and normal access will be enabled.
              </p>
            </div>

            <div className="modal-footer">
              <button 
                className="btn-modal-cancel" 
                onClick={() => setUnblockModal({ open: false, user: null, submitting: false })}
                disabled={unblockModal.submitting}
              >
                Cancel
              </button>
              <button 
                className="btn-modal-success" 
                onClick={handleConfirmUnblockUser}
                disabled={unblockModal.submitting}
              >
                {unblockModal.submitting ? "Unblocking..." : "Unblock Account"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* DRAWER: USER DETAILS & BLOCK HISTORY */}
      {/* ========================================================= */}
      {selectedUser && (
        <div className="admin-drawer-overlay" onClick={() => setSelectedUser(null)}>
          <div className="admin-drawer-card" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h2>User Details — {selectedUser.name}</h2>
              <button className="close-modal-btn" onClick={() => setSelectedUser(null)}>✕</button>
            </div>

            <div className="drawer-body">
              <div className="drawer-section">
                <h4>Account Details</h4>
                <div className="detail-list">
                  <div><strong>Name:</strong> {selectedUser.name}</div>
                  <div><strong>Email:</strong> {selectedUser.email}</div>
                  <div><strong>Phone:</strong> {selectedUser.phoneNumber}</div>
                  <div><strong>Role:</strong> {selectedUser.role || "User"}</div>
                  <div><strong>Joined Date:</strong> {formatDate(selectedUser.createdAt)}</div>
                  <div>
                    <strong>Account Status:</strong> {" "}
                    {selectedUser.accountStatus === "BLOCKED" ? (
                      <span className="status-badge badge-blocked">BLOCKED</span>
                    ) : (
                      <span className="status-badge badge-active">ACTIVE</span>
                    )}
                  </div>
                </div>
              </div>

              {selectedUser.accountStatus === "BLOCKED" && (
                <div className="drawer-section current-block-box">
                  <h4>Current Block Status</h4>
                  <div><strong>Block Reason:</strong> {selectedUser.blockReason || "N/A"}</div>
                  <div><strong>Blocked By:</strong> {selectedUser.blockedBy || "Admin"}</div>
                  <div><strong>Blocked At:</strong> {formatDateTime(selectedUser.blockedAt)}</div>
                  <div><strong>Blocked Until:</strong> {formatDateTime(selectedUser.blockedUntil)}</div>
                </div>
              )}

              <div className="drawer-section">
                <h4>Block History Audit</h4>
                {userBlockHistory.length === 0 ? (
                  <p className="sub-text">No previous block history recorded for this user.</p>
                ) : (
                  <div className="history-timeline">
                    {userBlockHistory.map(h => (
                      <div key={h.id} className="history-card">
                        <div className="history-top">
                          <span className={`action-badge ${h.action.toLowerCase()}`}>{h.action}</span>
                          <span className="history-date">{formatDateTime(h.createdAt)}</span>
                        </div>
                        <div><strong>Reason:</strong> {h.reason || "N/A"}</div>
                        <div><strong>By:</strong> {h.blockedBy || "Admin"}</div>
                        {h.blockedUntil && <div><strong>Duration Until:</strong> {formatDateTime(h.blockedUntil)}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* DRAWER: SERVICE REQUEST DETAILS */}
      {/* ========================================================= */}
      {selectedBooking && (
        <div className="admin-drawer-overlay" onClick={() => setSelectedBooking(null)}>
          <div className="admin-drawer-card" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h2>Request Details — {selectedBooking.requestNumber || `KMK-${selectedBooking.id.substring(0,6).toUpperCase()}`}</h2>
              <button className="close-modal-btn" onClick={() => setSelectedBooking(null)}>✕</button>
            </div>

            <div className="drawer-body">
              <div className="drawer-section">
                <h4>Service Order Information</h4>
                <div className="detail-list">
                  <div><strong>Service Title:</strong> {selectedBooking.serviceTitle}</div>
                  <div><strong>Customer Name:</strong> {selectedBooking.customerName}</div>
                  <div><strong>Customer Email:</strong> {selectedBooking.customerEmail}</div>
                  <div><strong>Customer Phone:</strong> {selectedBooking.customerPhone}</div>
                  <div><strong>Booking Date:</strong> {selectedBooking.bookingDate} ({selectedBooking.timeSlot})</div>
                  <div><strong>Location:</strong> {selectedBooking.city || "Chandigarh"}</div>
                  <div><strong>Urgency Level:</strong> {selectedBooking.urgency === "emergency" ? "🚨 Emergency" : "Normal"}</div>
                  <div><strong>Current Status:</strong> <span className={`status-badge badge-${selectedBooking.status}`}>{selectedBooking.status}</span></div>
                  <div><strong>Total Amount:</strong> ₹{selectedBooking.totalAmount || 0}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
