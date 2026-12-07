import React, { useState, useEffect } from 'react';
import './WorkerPerformance.css';
import { 
  Users, 
  CheckCircle2, 
  Briefcase, 
  Star, 
  BarChart2, 
  ArrowUpRight, 
  Calendar, 
  ChevronDown,
  Search,
  Download,
  MoreHorizontal,
  Trophy,
  Medal,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { companyService } from '../../../services/companyService';

const WorkerPerformance = () => {
  const [performance, setPerformance] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [skillFilter, setSkillFilter] = useState('All Skills');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [perfRes, workersRes] = await Promise.all([
          companyService.getPerformance(),
          companyService.getWorkers()
        ]);
        setPerformance(perfRes);
        setWorkers(workersRes || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading performance data...</div>;
  if (error) return <div className="p-8 text-center text-red-500">Error loading performance: {error}</div>;
  if (!performance) return null;

  const filteredWorkers = workers.filter(w => {
    if (statusFilter === 'Available' && w.isAvailable !== true) return false;
    if (statusFilter === 'Busy' && w.isAvailable !== false) return false;
    if (statusFilter === 'Offline') return false; // not implemented
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!(w.name && w.name.toLowerCase().includes(q)) && 
          !(w.profession && w.profession.toLowerCase().includes(q))) {
        return false;
      }
    }

    if (skillFilter !== 'All Skills') {
      if (!w.profession || !w.profession.toLowerCase().includes(skillFilter.toLowerCase())) return false;
    }

    return true;
  });

  return (
    <div className="worker-performance-dashboard">
      
      {/* Header Section */}
      <div className="wp-header-section">
        <div className="wp-header-title">
          <h2>Worker Performance</h2>
          <p>Track your workers' performance, service history and overall contribution to your cooperative.</p>
        </div>
        <div className="wp-header-actions">
          <button className="wp-month-filter">
            <Calendar size={16} />
            This Month
            <ChevronDown size={16} />
          </button>
        </div>
      </div>

      {/* Stats Cards Row */}
      <div className="wp-stats-row">
        <div className="wp-stat-card">
          <div className="wp-stat-icon green-bg">
            <Users size={20} className="green-text" />
          </div>
          <div className="wp-stat-content">
            <span className="wp-stat-title">Total Workers</span>
            <div className="wp-stat-main">
              <h3>{workers.length}</h3>
            </div>
            <span className="wp-stat-trend positive">
              <ArrowUpRight size={14} /> +4 this month
            </span>
          </div>
        </div>

        <div className="wp-stat-card">
          <div className="wp-stat-icon light-green-bg">
            <CheckCircle2 size={20} className="light-green-text" />
          </div>
          <div className="wp-stat-content">
            <span className="wp-stat-title">Active Workers</span>
            <div className="wp-stat-main">
              <h3>{performance.activeWorkers}</h3>
            </div>
            <span className="wp-stat-trend neutral">
              72% of total
            </span>
          </div>
        </div>

        <div className="wp-stat-card">
          <div className="wp-stat-icon teal-bg">
            <Briefcase size={20} className="teal-text" />
          </div>
          <div className="wp-stat-content">
            <span className="wp-stat-title">Total Services</span>
            <div className="wp-stat-main">
              <h3>{performance.totalJobs}</h3>
            </div>
            <span className="wp-stat-trend positive">
              <ArrowUpRight size={14} /> +18% from last month
            </span>
          </div>
        </div>

        <div className="wp-stat-card">
          <div className="wp-stat-icon yellow-bg">
            <Star size={20} className="yellow-text" fill="currentColor" />
          </div>
          <div className="wp-stat-content">
            <span className="wp-stat-title">Average Rating</span>
            <div className="wp-stat-main">
              <h3>{performance.averageRating} <Star size={16} fill="#F59E0B" color="#F59E0B" /></h3>
            </div>
            <span className="wp-stat-trend positive">
              <ArrowUpRight size={14} /> +0.3 from last month
            </span>
          </div>
        </div>

        <div className="wp-stat-card">
          <div className="wp-stat-icon green-bg">
            <BarChart2 size={20} className="green-text" />
          </div>
          <div className="wp-stat-content">
            <span className="wp-stat-title">Completion Rate</span>
            <div className="wp-stat-main">
              <h3>{performance.completionRate}%</h3>
            </div>
            <span className="wp-stat-trend positive">
              <ArrowUpRight size={14} /> +5% from last month
            </span>
          </div>
        </div>
      </div>

      {/* Middle Charts Row */}
      <div className="wp-charts-row">
        
        {/* Performance Overview Chart */}
        <div className="wp-chart-card performance-overview-card">
          <div className="wp-card-header">
            <div>
              <h3>Performance Overview</h3>
              <span className="wp-card-subtitle">Monthly completed services breakdown</span>
            </div>
            <button className="wp-chart-filter">
              Last 9 Months <ChevronDown size={14} />
            </button>
          </div>
          <div className="wp-combo-chart">
            <div className="wp-chart-y-axis">
              <span>50</span><span>40</span><span>30</span><span>20</span><span>10</span><span>0</span>
            </div>
            <div className="wp-chart-area">
              <div className="wp-chart-grid">
                <div className="grid-line"></div>
                <div className="grid-line"></div>
                <div className="grid-line"></div>
                <div className="grid-line"></div>
                <div className="grid-line"></div>
              </div>
              <div className="wp-bars-container">
                {(performance.monthlyData || Array.from({ length: 9 }).map((_, i) => {
                  const d = new Date();
                  d.setMonth(d.getMonth() - (8 - i));
                  const monthName = d.toLocaleString('default', { month: 'short' });
                  const isCurrent = i === 8;
                  const val = isCurrent ? (performance.completedJobs || 0) : 0;
                  return { month: monthName, val, pct: `${Math.min(val * 2, 100)}%` };
                })).map((item, idx) => (
                  <div className="wp-bar-group" key={idx}>
                    <span className="wp-bar-val">{item.val}</span>
                    <div className="wp-bar-track">
                      <div className="wp-bar-fill" style={{ height: item.pct }}></div>
                    </div>
                    <span className="wp-x-label">{item.month}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="wp-chart-legend">
            <span className="legend-item"><span className="legend-dot green"></span> Completed Services</span>
          </div>
        </div>

        {/* Workers by Rating Chart */}
        <div className="wp-chart-card rating-chart-card">
          <div className="wp-card-header">
            <h3>Workers by Rating</h3>
          </div>
          <div className="wp-donut-chart-container">
            <div className="wp-donut-chart">
              <div className="wp-donut-inner">
                <span className="wp-donut-val">{workers.length}</span>
                <span className="wp-donut-lbl">Workers</span>
              </div>
            </div>
            <div className="wp-donut-legend">
              <div className="wp-legend-row"><span className="legend-dot green"></span> <span>4.5 - 5.0</span> <strong>{workers.filter(w => w.rating >= 4.5).length}</strong></div>
              <div className="wp-legend-row"><span className="legend-dot yellow"></span> <span>4.0 - 4.4</span> <strong>{workers.filter(w => w.rating >= 4.0 && w.rating < 4.5).length}</strong></div>
              <div className="wp-legend-row"><span className="legend-dot orange"></span> <span>3.5 - 3.9</span> <strong>{workers.filter(w => w.rating >= 3.5 && w.rating < 4.0).length}</strong></div>
              <div className="wp-legend-row"><span className="legend-dot red"></span> <span>Below 3.5</span> <strong>{workers.filter(w => w.rating > 0 && w.rating < 3.5).length}</strong></div>
              <div className="wp-legend-row"><span className="legend-dot gray" style={{ backgroundColor: '#94a3b8' }}></span> <span>New / Unrated</span> <strong>{workers.filter(w => !w.rating || w.rating === 0).length}</strong></div>
            </div>
          </div>
        </div>

        {/* Service Distribution Chart */}
        <div className="wp-chart-card distribution-chart-card">
          <div className="wp-card-header">
            <h3>Service Distribution</h3>
          </div>
          <div className="wp-dist-list">
            <div className="wp-dist-item">
              <div className="wp-dist-icon yellow-bg"><Star size={12} className="yellow-text" /></div>
              <span className="wp-dist-name">Electrical</span>
              <div className="wp-dist-bar-bg"><div className="wp-dist-bar yellow-bg" style={{width: `${Math.round((workers.filter(w => w.profession?.toLowerCase().includes('electric')).length / Math.max(workers.length, 1)) * 100)}%`}}></div></div>
              <span className="wp-dist-val">{Math.round((workers.filter(w => w.profession?.toLowerCase().includes('electric')).length / Math.max(workers.length, 1)) * 100)}%</span>
            </div>
            <div className="wp-dist-item">
              <div className="wp-dist-icon blue-bg"><CheckCircle2 size={12} className="blue-text" /></div>
              <span className="wp-dist-name">Plumbing</span>
              <div className="wp-dist-bar-bg"><div className="wp-dist-bar blue-bg" style={{width: `${Math.round((workers.filter(w => w.profession?.toLowerCase().includes('plumb')).length / Math.max(workers.length, 1)) * 100)}%`}}></div></div>
              <span className="wp-dist-val">{Math.round((workers.filter(w => w.profession?.toLowerCase().includes('plumb')).length / Math.max(workers.length, 1)) * 100)}%</span>
            </div>
            <div className="wp-dist-item">
              <div className="wp-dist-icon green-bg"><Briefcase size={12} className="green-text" /></div>
              <span className="wp-dist-name">Cleaning</span>
              <div className="wp-dist-bar-bg"><div className="wp-dist-bar green-bg" style={{width: `${Math.round((workers.filter(w => w.profession?.toLowerCase().includes('clean')).length / Math.max(workers.length, 1)) * 100)}%`}}></div></div>
              <span className="wp-dist-val">{Math.round((workers.filter(w => w.profession?.toLowerCase().includes('clean')).length / Math.max(workers.length, 1)) * 100)}%</span>
            </div>
            <div className="wp-dist-item">
              <div className="wp-dist-icon orange-bg"><Users size={12} className="orange-text" /></div>
              <span className="wp-dist-name">Carpentry</span>
              <div className="wp-dist-bar-bg"><div className="wp-dist-bar orange-bg" style={{width: `${Math.round((workers.filter(w => w.profession?.toLowerCase().includes('carpent')).length / Math.max(workers.length, 1)) * 100)}%`}}></div></div>
              <span className="wp-dist-val">{Math.round((workers.filter(w => w.profession?.toLowerCase().includes('carpent')).length / Math.max(workers.length, 1)) * 100)}%</span>
            </div>
            <div className="wp-dist-item">
              <div className="wp-dist-icon red-bg"><Star size={12} className="red-text" /></div>
              <span className="wp-dist-name">Caregiver</span>
              <div className="wp-dist-bar-bg"><div className="wp-dist-bar red-bg" style={{width: `${Math.round((workers.filter(w => w.profession?.toLowerCase().includes('care')).length / Math.max(workers.length, 1)) * 100)}%`}}></div></div>
              <span className="wp-dist-val">{Math.round((workers.filter(w => w.profession?.toLowerCase().includes('care')).length / Math.max(workers.length, 1)) * 100)}%</span>
            </div>
            <div className="wp-dist-item">
              <div className="wp-dist-icon gray-bg"><MoreHorizontal size={12} className="gray-text" /></div>
              <span className="wp-dist-name">Others</span>
              <div className="wp-dist-bar-bg"><div className="wp-dist-bar gray-bg" style={{width: `${Math.round((workers.filter(w => !['electric','plumb','clean','carpent','care'].some(kw => w.profession?.toLowerCase().includes(kw))).length / Math.max(workers.length, 1)) * 100)}%`}}></div></div>
              <span className="wp-dist-val">{Math.round((workers.filter(w => !['electric','plumb','clean','carpent','care'].some(kw => w.profession?.toLowerCase().includes(kw))).length / Math.max(workers.length, 1)) * 100)}%</span>
            </div>
          </div>
        </div>

      </div>

      {/* Top Performing Workers Section */}
      <div className="wp-section">
        <div className="wp-section-header">
          <h3>Top Performing Workers</h3>
          <button className="wp-btn-link">View All <ChevronRight size={16} /></button>
        </div>
        <div className="wp-top-performers-grid">
          {performance.topWorkers && performance.topWorkers.length > 0 ? (
            performance.topWorkers.map((worker, idx) => {
              let badge = 'Reliable';
              let badgeType = 'green';
              if (idx === 0) { badge = 'Top Performer'; badgeType = 'gold'; }
              else if (idx === 1) { badge = 'Consistent Performer'; badgeType = 'blue'; }
              
              return (
                <div key={worker.id} className="wp-performer-card">
                  <div className="wp-perf-header">
                    <div className="wp-perf-avatar-placeholder" style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: '#64748b' }}>
                      {worker.name.charAt(0)}
                    </div>
                    <div className="wp-perf-info">
                      <h4>{worker.name}</h4>
                      <span className="wp-perf-role">{worker.profession}</span>
                      <div className="wp-perf-rating">
                        {worker.rating > 0 ? (
                          <>
                            <Star size={14} fill="#F59E0B" color="#F59E0B" /> {worker.rating}
                          </>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>New</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="wp-perf-stats">
                    <div className="wp-perf-stat-col">
                      <strong>{worker.totalJobs}</strong>
                      <span>Services</span>
                    </div>
                    <div className="wp-perf-stat-divider"></div>
                    <div className="wp-perf-stat-col">
                      <strong>{worker.totalJobs > 0 ? Math.round((worker.completedJobs/worker.totalJobs)*100) : 100}%</strong>
                      <span>Completion</span>
                    </div>
                  </div>
                  <div className={`wp-perf-badge ${badgeType}`}>
                    {badgeType === 'gold' && <Trophy size={14} />}
                    {badgeType === 'blue' && <Medal size={14} />}
                    {badgeType === 'green' && <ShieldCheck size={14} />}
                    {badge}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-4 w-full text-center text-gray-500">No performance data available.</div>
          )}
        </div>
      </div>

      {/* All Workers Performance Table */}
      <div className="wp-section">
        <div className="wp-section-header">
          <h3>All Workers Performance</h3>
          <div className="wp-table-actions">
            <div className="wp-search-box">
              <Search size={16} className="search-icon" />
              <input 
                type="text" 
                placeholder="Search workers..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <select className="wp-select" value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)}>
              <option>All Skills</option>
              <option>Plumber</option>
              <option>Electrician</option>
              <option>Cleaner</option>
              <option>Carpenter</option>
            </select>
            <select className="wp-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option>All Status</option>
              <option>Available</option>
              <option>Busy</option>
              <option>Offline</option>
            </select>
            <button className="wp-btn-export">
              <Download size={16} /> Export
            </button>
          </div>
        </div>
        
        <div className="wp-table-container">
          <table className="wp-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Worker</th>
                <th>Skill</th>
                <th>Services Completed</th>
                <th>Completion Rate</th>
                <th>Average Rating</th>
                <th>Status</th>
                <th>Last Active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredWorkers.length > 0 ? (
                filteredWorkers.map((worker, idx) => (
                  <tr key={worker.id}>
                    <td className="text-gray">{idx + 1}</td>
                    <td>
                      <div className="wp-td-worker">
                        <div className="wp-td-avatar-placeholder" style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: '#64748b' }}>
                          {worker.name.charAt(0)}
                        </div>
                        <span className="wp-td-name" style={{ marginLeft: '12px' }}>{worker.name}</span>
                      </div>
                    </td>
                    <td className="text-gray">{worker.profession}</td>
                    <td>{worker.jobsCompleted}</td>
                    <td>{worker.jobsCompleted > 0 ? '100%' : 'N/A'}</td>
                    <td>
                      <div className="wp-td-rating">
                        {worker.rating > 0 ? (
                          <>
                            <Star size={14} fill="#F59E0B" color="#F59E0B" /> {worker.rating}
                          </>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>New</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`wp-status-pill ${worker.isAvailable ? 'available' : 'busy'}`}>
                        {worker.isAvailable ? 'Available' : 'Busy'}
                      </span>
                    </td>
                    <td className="text-gray">{new Date(worker.enrolledAt).toLocaleDateString()}</td>
                    <td>
                      <div className="wp-td-actions">
                        <button className="wp-btn-view" onClick={() => alert('View performance details not implemented yet')}>View</button>
                        <button className="wp-btn-more"><MoreHorizontal size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="text-center p-4">No workers found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default WorkerPerformance;
