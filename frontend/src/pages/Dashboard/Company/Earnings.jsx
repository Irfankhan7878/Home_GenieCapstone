import React, { useState, useRef } from 'react';
import './Earnings.css';
import bannerImg from '../../../assets/earnings-banner.png';
import promoBg from '../../../assets/promo-bg.png';
import reinvestBanner from '../../../assets/reinvest-banner.png';
import { 
  TrendingUp, 
  ArrowRight, 
  Download, 
  Clock, 
  CheckCircle, 
  BarChart2, 
  MoreVertical,
  ExternalLink,
  ChevronDown,
  Info,
  Trophy,
  Leaf
} from 'lucide-react';
import { companyService } from '../../../services/companyService';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const Earnings = () => {
  const txTableRef = useRef(null);

  const scrollToTransactions = () => {
    txTableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleActionClick = (txnId) => {
    alert(`Action menu for transaction: ${txnId}`);
  };

  const handleViewAll = (e) => {
    e.preventDefault();
    alert('Loading all transactions...');
  };
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await companyService.getEarnings();
        setData(res);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const transactions = data?.recentTransactions || [];

  const getServiceIcon = (service) => {
    switch (service) {
      case 'Plumbing': return <div className="service-icon-bg bg-blue-100"><span className="text-blue-500">💧</span></div>;
      case 'Electrical': return <div className="service-icon-bg bg-orange-100"><span className="text-orange-500">⚡</span></div>;
      case 'Home Cleaning': return <div className="service-icon-bg bg-green-100"><span className="text-green-500">🧹</span></div>;
      case 'Carpentry': return <div className="service-icon-bg bg-amber-100"><span className="text-amber-500">🔨</span></div>;
      case 'AC Repair': return <div className="service-icon-bg bg-blue-100"><span className="text-blue-500">❄️</span></div>;
      default: return <div className="service-icon-bg bg-gray-100"><span>🔧</span></div>;
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading earnings data...</div>;
  if (error) return <div className="p-8 text-center text-red-500">Error loading earnings: {error}</div>;
  if (!data) return null;

  return (
    <div className="earnings-page">
      <div className="earnings-layout">
        <div className="earnings-main">
          <div className="breadcrumb">Dashboard &gt; <span>Earnings</span></div>
          <header className="earnings-header">
            <div className="header-titles">
              <h1>Earnings</h1>
              <p>Every service creates impact — for your business and for the community.</p>
            </div>
            <div className="header-quote">
              <p>"Stronger communities<br/>build brighter tomorrows."</p>
            </div>
          </header>

          {/* Main Banner */}
          <div className="earnings-banner" style={{ backgroundImage: `url(${bannerImg})` }}>
            <div className="banner-content">
              <h3>Total Earnings</h3>
              <h2>₹{data.totalEarnings?.toLocaleString() || 0}</h2>
              <div className="growth-badge">
                <TrendingUp size={14} />
                <span>12% from last month</span>
                <div className="mini-chart-icon">
                  <div className="bar bar-1"></div>
                  <div className="bar bar-2"></div>
                  <div className="bar bar-3"></div>
                </div>
              </div>
              
              <div className="impact-stats-badge">
                {data.completedServices || 0} services completed &nbsp;|&nbsp; {(data.completedServices || 0) * 2}+ lives impacted
              </div>

              <div className="banner-actions">
                <button className="btn-view-tx" onClick={scrollToTransactions}>
                  View Transactions <ArrowRight size={16} />
                </button>
                <button className="btn-download" onClick={() => alert('Downloading statement...')}>
                  <Download size={16} /> Download Statement
                </button>
              </div>
            </div>
            <div className="banner-bg-graphics">
              <div className="fair-work-text">Fair Work<br/>Real Growth</div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="earnings-stats-grid">
            <div className="stat-card">
              <div className="stat-icon bg-green-light text-green">
                <TrendingUp size={20} />
              </div>
              <div className="stat-info">
                <h4>₹{data.totalEarnings?.toLocaleString() || 0}</h4>
                <p>Total Earnings</p>
                <span className="trend-up">↑ 12% from last month</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon bg-orange-light text-orange">
                <Clock size={20} />
              </div>
              <div className="stat-info">
                <h4>₹{data.pendingPayments?.toLocaleString() || 0}</h4>
                <p>Pending Amount</p>
                <span className="trend-neutral">3 payments pending</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon bg-blue-light text-blue">
                <CheckCircle size={20} />
              </div>
              <div className="stat-info">
                <h4>₹{(data.totalEarnings - data.pendingPayments)?.toLocaleString() || 0}</h4>
                <p>Received Amount</p>
                <span className="trend-neutral">28 payments received</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon bg-red-light text-red">
                <BarChart2 size={20} />
              </div>
              <div className="stat-info">
                <h4>{data.completedServices || 0}</h4>
                <p>Total Services</p>
                <span className="trend-up">↑ 10% from last month</span>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="charts-row">
            <div className="chart-card flex-2">
              <div className="chart-header">
                <div>
                  <h3>Earnings Trend</h3>
                  <p>Track your income growth over time</p>
                </div>
                <div className="chart-select">
                  <span>Last 6 Months</span>
                  <ChevronDown size={14} />
                </div>
              </div>
              <div className="chart-body" style={{ height: '220px', marginTop: '20px' }}>
                {data.earningsTrend && data.earningsTrend.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.earningsTrend} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                      <defs>
                        <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(val) => `₹${val/1000}K`} />
                      <Tooltip 
                        content={({ active, payload, label }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div style={{ backgroundColor: 'white', padding: '10px', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', border: '1px solid #f1f5f9' }}>
                                <p style={{ fontSize: '11px', color: '#64748b', margin: 0, marginBottom: '4px' }}>{label}</p>
                                <p style={{ fontSize: '14px', fontWeight: 'bold', color: '#0f172a', margin: 0 }}>₹{payload[0].value.toLocaleString()}</p>
                              </div>
                            );
                          }
                          return null;
                        }} 
                      />
                      <Line type="monotone" dataKey="amount" stroke="#22c55e" strokeWidth={3} dot={{ r: 4, fill: 'white', stroke: '#22c55e', strokeWidth: 2 }} activeDot={{ r: 6, fill: '#22c55e', stroke: 'white', strokeWidth: 2 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-400">No trend data available</div>
                )}
              </div>
            </div>
            
            <div className="chart-card flex-1">
              <div className="chart-header">
                <h3>Earnings by Service</h3>
              </div>
              <div className="chart-body donut-body" style={{ height: '220px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <div className="donut-chart-container" style={{ width: '100%', height: '140px' }}>
                  {data.earningsByService && data.earningsByService.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.earningsByService}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={65}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {data.earningsByService.map((entry, index) => {
                            const colors = ['#22c55e', '#f97316', '#a855f7', '#ec4899', '#64748b', '#3b82f6'];
                            return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                          })}
                        </Pie>
                        <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">No service data</div>
                  )}
                  {data.earningsByService && data.earningsByService.length > 0 && (
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', marginTop: '-20px' }}>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>₹{data.totalEarnings?.toLocaleString() || 0}</h4>
                      <span style={{ fontSize: '10px', color: '#64748b' }}>Total</span>
                    </div>
                  )}
                </div>
                <div className="donut-legend" style={{ width: '100%', marginTop: '10px' }}>
                  <ul style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', margin: 0, padding: '0 10px' }}>
                    {data.earningsByService?.slice(0, 6).map((service, idx) => {
                      const colors = ['#22c55e', '#f97316', '#a855f7', '#ec4899', '#64748b', '#3b82f6'];
                      return (
                        <li key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', color: '#475569' }}>
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: colors[idx % colors.length], marginRight: '6px' }}></span> 
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '60px' }}>{service.name}</span>
                          </div>
                          <span style={{ fontWeight: '600' }}>{service.pct}%</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="transactions-section card-panel" ref={txTableRef}>
            <div className="panel-header">
              <h3>Recent Transactions</h3>
              <a href="#" className="view-all-link text-green-600 font-semibold flex items-center" onClick={handleViewAll}>
                View All <ArrowRight size={16} className="ml-1" />
              </a>
            </div>
            <div className="table-responsive">
              <table className="txn-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>Service</th>
                    <th>Customer</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Payment Mode</th>
                    <th>Invoice</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((txn, index) => (
                    <tr key={index}>
                      <td className="text-gray-500">{txn.requestNumber || txn.id}</td>
                      <td>{new Date(txn.bookingDate).toLocaleDateString()}</td>
                      <td>
                        <div className="service-td-cell">
                          {getServiceIcon(txn.serviceTitle)}
                          <span>{txn.serviceTitle}</span>
                        </div>
                      </td>
                      <td>{txn.customerName}</td>
                      <td className="font-semibold">₹{txn.amount}</td>
                      <td>
                        <span className={`status-pill ${txn.status === 'completed' ? 'status-received' : 'status-pending'}`}>
                          {txn.status}
                        </span>
                      </td>
                      <td>{'Online'}</td>
                      <td>
                        <a href="#" className="invoice-link flex items-center gap-1 text-blue-600" onClick={(e) => { e.preventDefault(); alert(`Viewing invoice ${txn.id}`); }}>
                          <span className="invoice-text">INV-<br/>{txn.id.slice(-4).toUpperCase()}</span> 
                          <ExternalLink size={14} />
                        </a>
                      </td>
                      <td>
                        <button className="btn-action-dot" onClick={() => handleActionClick(txn.id)} title="Actions">
                          <MoreVertical size={16} className="text-gray-500" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {transactions.length === 0 && (
                    <tr>
                      <td colSpan="9" className="text-center p-4">No transactions found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="earnings-sidebar">
          {/* Promo Card */}
          <div className="promo-card" style={{ backgroundImage: `url(${promoBg})` }}>
            <h3>Your work creates value</h3>
            <p>Manage services, empower workers and grow your earnings — together for stronger communities.</p>
          </div>

          {/* Payout & Balance */}
          <div className="payout-card">
            <div className="card-heading">
              <h3>Payout & Balance <Info size={14} className="text-gray-400 ml-1" /></h3>
            </div>
            <div className="balance-info">
              <div className="wallet-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M19 5H5C3.89543 5 3 5.89543 3 7V17C3 18.1046 3.89543 19 5 19H19C20.1046 19 21 18.1046 21 17V7C21 5.89543 20.1046 5 19 5Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M21 12H17C16.4477 12 16 11.5523 16 11V10C16 9.44772 16.4477 9 17 9H21" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="balance-details">
                <span>Available Balance</span>
                <h2>₹{data.thisMonthEarnings?.toLocaleString() || 0}</h2>
                <p>Amount ready for withdrawal</p>
              </div>
            </div>
            <button className="btn-withdraw">
              Withdraw Funds <ArrowRight size={16} />
            </button>
            <div className="account-details">
              <div className="detail-row">
                <div className="detail-label">
                  <span className="icon-emoji">🏛️</span> Bank Account
                </div>
                <div className="detail-value">XXXX 4321 <a href="#">Change</a></div>
              </div>
              <div className="detail-row">
                <div className="detail-label">
                  <span className="upi-icon">UPI</span> UPI ID
                </div>
                <div className="detail-value">abc.coop@okicici <a href="#">Change</a></div>
              </div>
            </div>
          </div>

          {/* Reinvest Card */}
          <div className="reinvest-card-img-wrapper">
            <img src={reinvestBanner} alt="Reinvest for Greater Impact" className="reinvest-banner-img" />
          </div>

          {/* Milestones */}
          <div className="milestones-card">
            <div className="card-heading justify-between">
              <h3 className="flex items-center gap-2 text-indigo-900">
                <Trophy size={20} fill="#eab308" color="#eab308" />
                Milestones
              </h3>
              <span className="keep-going">Keep going!</span>
            </div>
            
            <div className="milestone-item">
              <div className="milestone-header">
                <div className="milestone-title">
                  <CheckCircle size={18} fill="#22c55e" color="white" />
                  <span>50 services completed</span>
                </div>
              </div>
              <div className="milestone-progress-row">
                <div className="progress-bar-container">
                  <div className="progress-bar bg-green-600" style={{ width: `${Math.min(((data.completedServices || 0) / 50) * 100, 100)}%` }}></div>
                </div>
                <span className="milestone-fraction">{data.completedServices || 0}/50</span>
              </div>
            </div>

            <div className="milestone-item">
              <div className="milestone-header">
                <div className="milestone-title">
                  <CheckCircle size={18} fill="#22c55e" color="white" />
                  <span>₹2,00,000 total earnings</span>
                </div>
              </div>
              <div className="milestone-progress-row">
                <div className="progress-bar-container">
                  <div className="progress-bar bg-green-600" style={{ width: `${Math.min(((data.totalEarnings || 0) / 200000) * 100, 100)}%` }}></div>
                </div>
                <span className="milestone-fraction">₹{data.totalEarnings?.toLocaleString() || 0} / ₹2,00,000</span>
              </div>
            </div>

            <div className="milestone-item">
              <div className="milestone-header">
                <div className="milestone-title">
                  <CheckCircle size={18} fill="#22c55e" color="white" />
                  <span>100 workers onboarded</span>
                </div>
              </div>
              <div className="milestone-progress-row">
                <div className="progress-bar-container">
                  <div className="progress-bar bg-green-600" style={{ width: '28%' }}></div>
                </div>
                <span className="milestone-fraction">28/100</span>
              </div>
            </div>

            <div className="milestone-quote">
              <Leaf size={18} fill="#15803d" color="#15803d" className="quote-icon" />
              <i>"Small steps create big change."</i>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Earnings;
