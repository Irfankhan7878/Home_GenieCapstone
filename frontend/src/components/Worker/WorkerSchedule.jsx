import React, { useState, useEffect, useCallback } from 'react';
import './WorkerSchedule.css';
import { workerService } from '../../services/workerService';

const DEFAULT_SCHEDULE_DATA = {};

export default function WorkerSchedule({ onNavigate, currentUser }) {
  // Calendar month state dynamically initialized to current date
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(() => today.getFullYear());
  const [monthIndex, setMonthIndex] = useState(() => today.getMonth());
  const [selectedDate, setSelectedDate] = useState(() => today.getDate());
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'assigned' | 'personal'

  // Availability state
  const [isAvailable, setIsAvailable] = useState(true);
  const [workingHours, setWorkingHours] = useState({
    start: '10:00 AM',
    end: '10:00 PM',
    days: 'Mon - Sat'
  });

  // Modal states
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [showTimeOffModal, setShowTimeOffModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const [scheduleDataByDate, setScheduleDataByDate] = useState({});

  const fetchScheduleData = useCallback(async () => {
    const token = workerService.getToken();
    if (!token) return;

    try {
      const monthStr = `${currentYear}-${String(monthIndex + 1).padStart(2, '0')}`;
      const [availRes, schedRes, myJobsRes] = await Promise.allSettled([
        workerService.getAvailability(),
        workerService.getSchedule(monthStr),
        workerService.getMyJobs()
      ]);

      if (availRes.status === 'fulfilled' && availRes.value) {
        const a = availRes.value;
        setIsAvailable(a.isAvailableManual ?? true);
        if (a.shiftStart && a.shiftEnd) {
          setWorkingHours({
            start: a.shiftStart,
            end: a.shiftEnd,
            days: Array.isArray(a.workingDays) ? a.workingDays.join(', ') : 'Mon - Sat',
          });
        }
      }

      const formattedDays = {};

      // 1. Process getSchedule API response
      if (schedRes.status === 'fulfilled' && schedRes.value) {
        const calendarDays = schedRes.value.scheduleByDate || schedRes.value.calendarDays || {};
        
        Object.keys(calendarDays).forEach(dateStr => {
          const dateObj = new Date(dateStr);
          if (!isNaN(dateObj.getTime())) {
            const dayNum = dateObj.getDate();
            if (!formattedDays[dayNum]) formattedDays[dayNum] = [];

            calendarDays[dateStr].forEach(job => {
              if (!formattedDays[dayNum].some(j => j.id === job.id)) {
                const cat = (job.category || job.serviceTitle || 'electrical').toLowerCase();
                let normCat = 'electrical';
                if (cat.includes('plumb')) normCat = 'plumbing';
                else if (cat.includes('carpent') || cat.includes('wood')) normCat = 'carpentry';
                else if (cat.includes('paint')) normCat = 'painting';

                formattedDays[dayNum].push({
                  id: job.id,
                  title: job.serviceTitle || job.title || 'Assigned Job',
                  category: normCat,
                  time: job.timeSlot || '10:00 AM – 12:00 PM',
                  location: typeof job.address === 'string' ? job.address : (job.address?.line1 || 'Customer Address'),
                  customer: job.customerName || 'Customer',
                  phone: job.customerPhone || '+91 98765-XXXXX',
                  pay: `₹${job.totalAmount || 500}`,
                  status: job.status === 'assigned' || job.status === 'in_progress' ? 'Upcoming' : (job.status === 'completed' ? 'Completed' : 'Upcoming')
                });
              }
            });
          }
        });
      }

      // 2. Process all jobs assigned to this worker from getMyJobs
      if (myJobsRes.status === 'fulfilled' && Array.isArray(myJobsRes.value)) {
        myJobsRes.value.forEach(job => {
          if (job.bookingDate) {
            const dateObj = new Date(job.bookingDate);
            if (!isNaN(dateObj.getTime())) {
              // Match month & year or include active upcoming jobs
              const jMonth = dateObj.getMonth();
              const jYear = dateObj.getFullYear();
              
              if (jMonth === monthIndex && jYear === currentYear) {
                const dayNum = dateObj.getDate();
                if (!formattedDays[dayNum]) formattedDays[dayNum] = [];

                if (!formattedDays[dayNum].some(j => j.id === job.id)) {
                  const cat = (job.category || job.serviceTitle || 'electrical').toLowerCase();
                  let normCat = 'electrical';
                  if (cat.includes('plumb')) normCat = 'plumbing';
                  else if (cat.includes('carpent') || cat.includes('wood')) normCat = 'carpentry';
                  else if (cat.includes('paint')) normCat = 'painting';

                  formattedDays[dayNum].unshift({
                    id: job.id,
                    title: job.serviceTitle || 'Assigned Job',
                    category: normCat,
                    time: job.timeSlot || '10:00 AM – 12:00 PM',
                    location: typeof job.address === 'string' ? job.address : (job.address?.line1 || 'Customer Location'),
                    customer: job.customerName || 'Customer',
                    phone: job.customerPhone || '+91 98765-XXXXX',
                    pay: `₹${job.totalAmount || 500}`,
                    status: job.status === 'completed' ? 'Completed' : (job.status === 'in_progress' ? 'In Progress' : 'Upcoming')
                  });
                }
              }
            }
          }
        });
      }
      
      setScheduleDataByDate(formattedDays);
    } catch (err) {
      console.warn('Schedule sync note:', err.message);
    }
  }, [currentYear, monthIndex]);

  useEffect(() => {
    fetchScheduleData();
  }, [fetchScheduleData, currentUser]);

  // Time off request state
  const [timeOffData, setTimeOffData] = useState({
    startDate: '',
    endDate: '',
    reason: 'Personal Leave',
    notes: ''
  });
  const [timeOffList, setTimeOffList] = useState([]);

  // Temp working hours state for modal
  const [tempHours, setTempHours] = useState({
    start: '10:00 AM',
    end: '10:00 PM',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  });

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const handlePrevMonth = () => {
    if (monthIndex === 0) {
      setMonthIndex(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setMonthIndex(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (monthIndex === 11) {
      setMonthIndex(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setMonthIndex(prev => prev + 1);
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Schedule database for September 2026 (Now populated dynamically via API in useEffect)

  // Get jobs for selected date
  const jobsForSelectedDate = scheduleDataByDate[selectedDate] || [];

  // Helper to render dot colors
  const getCategoryDotColor = (category) => {
    switch (category) {
      case 'electrical': return '#10b981'; // Green
      case 'plumbing': return '#3b82f6';   // Blue
      case 'carpentry': return '#f59e0b';  // Orange / Amber
      case 'painting': return '#8b5cf6';   // Purple
      default: return '#6b7280';           // Grey
    }
  };

  const getCategoryBgLight = (category) => {
    switch (category) {
      case 'electrical': return '#e6f7f0';
      case 'plumbing': return '#eff6ff';
      case 'carpentry': return '#fffbeb';
      case 'painting': return '#f3e8ff';
      default: return '#f3f4f6';
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'electrical':
        return (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
        );
      case 'plumbing':
        return (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
          </svg>
        );
      case 'carpentry':
        return (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
        );
      case 'painting':
        return (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 11D12 11D12 2D19 2Z" />
            <path d="M12 2H19V11H12V2Z" />
            <path d="M12 11C12 13 10 15 8 15C6 15 4 13 4 11V5H12V11Z" />
            <path d="M8 15V22" />
          </svg>
        );
      default:
        return (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
          </svg>
        );
    }
  };

  // All upcoming jobs across the schedule
  const allUpcomingJobs = Object.keys(scheduleDataByDate)
    .sort((a, b) => Number(a) - Number(b))
    .flatMap(d => scheduleDataByDate[d] || [])
    .slice(0, 5);

  // Dynamic Calendar rendering grid days for current month & year
  const firstDayOfWeek = (new Date(currentYear, monthIndex, 1).getDay() + 6) % 7; // Monday = 0, Sunday = 6
  const daysInCurrentMonth = new Date(currentYear, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(currentYear, monthIndex, 0).getDate();

  const calendarCells = [];

  // Previous month trailing days
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    calendarCells.push({
      dateNum: daysInPrevMonth - i,
      isCurrentMonth: false,
      jobs: []
    });
  }

  // Current month days
  for (let d = 1; d <= daysInCurrentMonth; d++) {
    const jobs = scheduleDataByDate[d] || [];
    calendarCells.push({
      dateNum: d,
      isCurrentMonth: true,
      jobs: jobs,
      hasArrow: jobs.length > 0
    });
  }

  // Next month leading days to complete 6-row grid (42 cells)
  const remainingCells = 42 - calendarCells.length;
  for (let n = 1; n <= remainingCells; n++) {
    calendarCells.push({
      dateNum: n,
      isCurrentMonth: false,
      jobs: []
    });
  }

  const handleSaveAvailability = (e) => {
    e.preventDefault();
    setWorkingHours({
      start: tempHours.start,
      end: tempHours.end,
      days: tempHours.days.join(', ')
    });
    setShowAvailabilityModal(false);
    showToast(`Availability updated: ${tempHours.start} - ${tempHours.end} (${tempHours.days.join(', ')})`);
  };

  const handleSaveTimeOff = (e) => {
    e.preventDefault();
    if (!timeOffData.startDate || !timeOffData.endDate) {
      alert("Please select both start and end date for time off.");
      return;
    }
    const newEntry = {
      id: Date.now(),
      ...timeOffData,
      status: 'Approved'
    };
    setTimeOffList([newEntry, ...timeOffList]);
    setShowTimeOffModal(false);
    showToast(`Time off request added for ${timeOffData.startDate} to ${timeOffData.endDate}`);
    setTimeOffData({ startDate: '', endDate: '', reason: 'Personal Leave', notes: '' });
  };

  return (
    <div className="schedule-page-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="schedule-toast-banner">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP BANNER CARD & QUICK ACTIONS */}
      <div className="schedule-header-card-wrap">
        <div className="schedule-banner-card">
          <div className="banner-left-content">
            <div className="banner-icon-badge">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
                <path d="M9 16l2 2 4-4" />
              </svg>
            </div>
            <div className="banner-text-group">
              <h1 className="banner-title">My Schedule</h1>
              <p className="banner-subtitle">
                View your work schedule, assigned jobs and manage your availability.
              </p>
            </div>
          </div>

          <div className="banner-right-hero">
            <div className="banner-graphic-badge">
              <span className="stay-organized-line">Stay Organized</span>
              <span className="work-smarter-line">Work Smarter</span>
            </div>
            {currentUser?.profilePictureUrl || currentUser?.avatarUrl ? (
              <img 
                src={currentUser.profilePictureUrl || currentUser.avatarUrl} 
                alt={currentUser?.name || "Worker"} 
                className="banner-worker-img" 
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            ) : (
              <div className="banner-worker-initials-badge">
                {(currentUser?.name?.trim()?.[0] || 'W').toUpperCase()}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions Buttons Row */}
        <div className="quick-actions-bar">
          <span className="quick-actions-label">Quick Actions</span>
          <div className="quick-buttons-row">
            <button 
              type="button" 
              className="quick-action-btn"
              onClick={() => setShowAvailabilityModal(true)}
            >
              <div className="quick-icon-wrap green-light">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <span className="quick-btn-text">Set Availability</span>
            </button>

            <button 
              type="button" 
              className="quick-action-btn"
              onClick={() => onNavigate && onNavigate('/worker/my-jobs')}
            >
              <div className="quick-icon-wrap green-light">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
                  <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                  <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                </svg>
              </div>
              <span className="quick-btn-text">View Jobs</span>
            </button>

            <button 
              type="button" 
              className="quick-action-btn"
              onClick={() => setShowTimeOffModal(true)}
            >
              <div className="quick-icon-wrap green-light">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="12" y1="11" x2="12" y2="17" />
                  <line x1="9" y1="14" x2="15" y2="14" />
                </svg>
              </div>
              <span className="quick-btn-text">Add Time Off</span>
            </button>
          </div>
        </div>
      </div>

      {/* MAIN TWO-COLUMN SECTION */}
      <div className="schedule-main-grid">
        {/* LEFT / CENTER: CALENDAR VIEW CARD */}
        <div className="calendar-card-wrapper">
          {/* Calendar Header Controls */}
          <div className="calendar-controls-header">
            <div className="month-navigator">
              <button type="button" className="month-nav-btn" onClick={handlePrevMonth} title="Previous Month">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <h2 className="current-month-title">
                {monthNames[monthIndex]} {currentYear}
              </h2>
              <button type="button" className="month-nav-btn" onClick={handleNextMonth} title="Next Month">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            {/* Filter Pills */}
            <div className="calendar-filter-pills">
              <button 
                type="button" 
                className={`filter-pill ${activeFilter === 'all' ? 'active' : ''}`}
                onClick={() => setActiveFilter('all')}
              >
                All Jobs
              </button>
              <button 
                type="button" 
                className={`filter-pill ${activeFilter === 'assigned' ? 'active' : ''}`}
                onClick={() => setActiveFilter('assigned')}
              >
                Assigned Jobs
              </button>
              <button 
                type="button" 
                className={`filter-pill ${activeFilter === 'personal' ? 'active' : ''}`}
                onClick={() => setActiveFilter('personal')}
              >
                Personal Calendar
              </button>
            </div>
          </div>

          {/* Calendar Table Grid */}
          <div className="calendar-grid-container">
            {/* Days of Week Header */}
            <div className="calendar-weekdays-row">
              <div className="weekday-col">Mon</div>
              <div className="weekday-col">Tue</div>
              <div className="weekday-col">Wed</div>
              <div className="weekday-col">Thu</div>
              <div className="weekday-col">Fri</div>
              <div className="weekday-col">Sat</div>
              <div className="weekday-col">Sun</div>
            </div>

            {/* Dates Grid Matrix */}
            <div className="calendar-days-matrix">
              {calendarCells.map((cell, idx) => {
                const isSelected = cell.isCurrentMonth && cell.dateNum === selectedDate;
                const jobsCount = cell.jobs.length;

                return (
                  <div 
                    key={idx}
                    className={`calendar-day-cell ${!cell.isCurrentMonth ? 'other-month' : ''} ${isSelected ? 'selected-day' : ''}`}
                    onClick={() => {
                      if (cell.isCurrentMonth) {
                        setSelectedDate(cell.dateNum);
                      }
                    }}
                  >
                    <div className="cell-top-row">
                      <span className={`cell-date-num ${isSelected ? 'highlight-num' : ''}`}>
                        {cell.dateNum}
                      </span>
                      {cell.hasArrow && (
                        <span className="cell-arrow-icon">↑</span>
                      )}
                    </div>

                    {cell.isCurrentMonth && jobsCount > 0 && (
                      <div className="cell-jobs-content">
                        <div className="cell-job-pills-list">
                          {cell.jobs.slice(0, 2).map((j, jidx) => (
                            <div 
                              key={jidx} 
                              className="cell-job-pill"
                              style={{
                                backgroundColor: getCategoryBgLight(j.category),
                                color: getCategoryDotColor(j.category),
                                borderLeft: `2.5px solid ${getCategoryDotColor(j.category)}`
                              }}
                              title={`${j.title} (${j.time})`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDate(cell.dateNum);
                                setSelectedJob(j);
                              }}
                            >
                              <span className="cell-job-pill-title">{j.title}</span>
                            </div>
                          ))}
                        </div>
                        {jobsCount > 2 ? (
                          <span className="jobs-count-text">+{jobsCount - 2} more</span>
                        ) : (
                          <div className="category-dots-row">
                            {cell.jobs.map((j, jidx) => (
                              <span 
                                key={jidx} 
                                className="cat-dot" 
                                style={{ backgroundColor: getCategoryDotColor(j.category) }}
                                title={j.title}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Calendar Bottom Category Legend */}
          <div className="calendar-legend-bar">
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#10b981' }}></span>
              <span className="legend-label">Electrical Repair</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#3b82f6' }}></span>
              <span className="legend-label">Plumbing Service</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#f59e0b' }}></span>
              <span className="legend-label">Carpentry Work</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#8b5cf6' }}></span>
              <span className="legend-label">Painting Work</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#6b7280' }}></span>
              <span className="legend-label">Other</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: TODAY'S SCHEDULE & WORKING HOURS */}
        <div className="schedule-right-column">
          {/* Today's Schedule Card */}
          <div className="today-schedule-card">
            <div className="today-card-header">
              <div className="header-title-row">
                <div className="header-icon-green-circle">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </div>
                <div>
                  <h3 className="card-heading">Today's Schedule</h3>
                  <span className="date-subtitle">
                    {new Date(currentYear, monthIndex, selectedDate).toLocaleDateString('en-GB', {
                      weekday: 'short',
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </span>
                </div>
              </div>
              <button 
                type="button" 
                className="view-full-cal-link"
                onClick={() => onNavigate && onNavigate('/worker/my-jobs')}
              >
                View Full Calendar &rarr;
              </button>
            </div>

            {/* List of Jobs for Selected Date */}
            <div className="today-jobs-list">
              {jobsForSelectedDate.length > 0 ? (
                jobsForSelectedDate.map((job) => (
                  <div 
                    key={job.id} 
                    className="today-job-item"
                    onClick={() => setSelectedJob(job)}
                  >
                    <div className="job-item-timeline">
                      <span className="timeline-time">{job.time}</span>
                      <div className="job-item-title-row">
                        <div 
                          className="job-cat-icon-circle"
                          style={{ backgroundColor: getCategoryBgLight(job.category) }}
                        >
                          {getCategoryIcon(job.category)}
                        </div>
                        <div className="job-details-col">
                          <h4 className="job-title-text">{job.title}</h4>
                          <span className="job-location-text">{job.location}</span>
                        </div>
                      </div>
                    </div>

                    <span className="status-upcoming-badge">
                      {job.status}
                    </span>
                  </div>
                ))
              ) : (
                <div className="no-jobs-scheduled">
                  <span className="empty-icon">☕</span>
                  <p className="empty-title">No Jobs Scheduled</p>
                  <p className="empty-sub">You have no tasks assigned for this date.</p>
                </div>
              )}
            </div>
          </div>

          {/* Working Hours & Availability Status Card */}
          <div className="working-hours-card">
            <div className="hours-left-info">
              <div className="clock-icon-wrap">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <div>
                <span className="hours-label">Working Hours</span>
                <div className="hours-time-text">
                  {workingHours.start} – {workingHours.end}
                </div>
                <span className="hours-days-text">{workingHours.days}</span>
              </div>
            </div>

            <div className="available-status-box">
              <div className="available-toggle-row">
                <div className="avail-text-col">
                  <span className="available-status-title">Currently Available</span>
                  <span className="available-status-sub">You can receive new job assignments.</span>
                </div>
                <label className="schedule-toggle-switch">
                  <input 
                    type="checkbox" 
                    checked={isAvailable}
                    onChange={(e) => {
                      setIsAvailable(e.target.checked);
                      showToast(e.target.checked ? "You are now ONLINE and ready for jobs." : "You are now OFFLINE.");
                    }}
                  />
                  <span className="schedule-toggle-slider" />
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM THREE CARDS GRID */}
      <div className="schedule-bottom-grid">
        {/* CARD 1: UPCOMING JOBS (4) */}
        <div className="bottom-card">
          <div className="bottom-card-header">
            <h3 className="bottom-card-title">Upcoming Jobs (4)</h3>
            <button 
              type="button" 
              className="bottom-card-link"
              onClick={() => onNavigate && onNavigate('/worker/my-jobs')}
            >
              View All &rarr;
            </button>
          </div>

          <div className="upcoming-jobs-stack">
            {allUpcomingJobs.length > 0 ? (
              allUpcomingJobs.map((job) => (
                <div 
                  key={job.id} 
                  className="upcoming-job-row" 
                  onClick={() => setSelectedJob(job)}
                >
                  <div 
                    className="upcoming-icon-wrap"
                    style={{ backgroundColor: getCategoryBgLight(job.category) }}
                  >
                    {getCategoryIcon(job.category)}
                  </div>
                  <div className="upcoming-info-col">
                    <h4 className="upcoming-title">{job.title}</h4>
                    <p className="upcoming-sub">{job.time} • {job.location}</p>
                  </div>
                  <span className="status-upcoming-badge">{job.status}</span>
                </div>
              ))
            ) : (
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', padding: '16px 0', textAlign: 'center' }}>
                No upcoming jobs scheduled.
              </p>
            )}
          </div>
        </div>

        {/* CARD 2: RECENT NOTIFICATIONS */}
        <div className="bottom-card">
          <div className="bottom-card-header">
            <h3 className="bottom-card-title">Recent Notifications</h3>
            <button 
              type="button" 
              className="bottom-card-link"
              onClick={() => onNavigate && onNavigate('/worker/notifications')}
            >
              View All &rarr;
            </button>
          </div>

          <div className="notifications-stack">
            <div className="notification-item-row">
              <div className="notif-icon-circle green-light">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                </svg>
              </div>
              <div className="notif-content-col">
                <h4 className="notif-title">New job assigned</h4>
                <p className="notif-desc">Electrical repair at Model Town</p>
              </div>
              <span className="notif-time">10 min ago</span>
            </div>

            <div className="notification-item-row">
              <div className="notif-icon-circle blue-light">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
              </div>
              <div className="notif-content-col">
                <h4 className="notif-title">Payment received</h4>
                <p className="notif-desc">₹660 credited to your account</p>
              </div>
              <span className="notif-time">2 hrs ago</span>
            </div>

            <div className="notification-item-row">
              <div className="notif-icon-circle amber-light">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </div>
              <div className="notif-content-col">
                <h4 className="notif-title">Profile verified</h4>
                <p className="notif-desc">Your profile has been approved</p>
              </div>
              <span className="notif-time">1 day ago</span>
            </div>

            <div className="notification-item-row">
              <div className="notif-icon-circle purple-light">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <div className="notif-content-col">
                <h4 className="notif-title">New message</h4>
                <p className="notif-desc">From ABC Cooperative</p>
              </div>
              <span className="notif-time">1 day ago</span>
            </div>
          </div>
        </div>

        {/* CARD 3: YOUR PERFORMANCE */}
        <div className="bottom-card">
          <div className="bottom-card-header">
            <h3 className="bottom-card-title">Your Performance</h3>
            <button 
              type="button" 
              className="bottom-card-link"
              onClick={() => onNavigate && onNavigate('/worker/performance')}
            >
              View Details &rarr;
            </button>
          </div>

          <div className="performance-content-wrap">
            {/* Rating Ring & Text Row */}
            <div className="performance-rating-row">
              <div className="rating-ring-wrap">
                <svg className="rating-donut-svg" viewBox="0 0 36 36">
                  <path
                    className="donut-bg"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="donut-segment"
                    strokeDasharray="96, 100"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="rating-inner-badge">
                  <span className="star-icon">⭐</span>
                  <span className="rating-val">4.8</span>
                </div>
              </div>

              <div className="rating-text-meta">
                <span className="avg-rating-heading">Average Rating</span>
                <span className="avg-reviews-sub">Based on 127 reviews</span>
              </div>
            </div>

            {/* 2x2 Performance Metrics Grid */}
            <div className="perf-stats-grid">
              <div className="perf-stat-box green">
                <div className="perf-icon-circle green">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <div>
                  <span className="perf-stat-val">24</span>
                  <span className="perf-stat-label">Completed Jobs</span>
                </div>
              </div>

              <div className="perf-stat-box red">
                <div className="perf-icon-circle red">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="3">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </div>
                <div>
                  <span className="perf-stat-val">5%</span>
                  <span className="perf-stat-label">Cancellation Rate</span>
                </div>
              </div>

              <div className="perf-stat-box blue">
                <div className="perf-icon-circle blue">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="3">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </div>
                <div>
                  <span className="perf-stat-val">98%</span>
                  <span className="perf-stat-label">On-Time Rate</span>
                </div>
              </div>

              <div className="perf-stat-box teal">
                <div className="perf-icon-circle teal">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0d9488" strokeWidth="3">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <div>
                  <span className="perf-stat-val">100%</span>
                  <span className="perf-stat-label">Profile Completion</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL 1: SET AVAILABILITY */}
      {showAvailabilityModal && (
        <div className="schedule-modal-overlay" onClick={() => setShowAvailabilityModal(false)}>
          <div className="schedule-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-row">
                <div className="modal-icon-circle green">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </div>
                <div>
                  <h3 className="modal-title">Set Working Hours & Availability</h3>
                  <p className="modal-sub">Configure your daily working slot for receiving jobs.</p>
                </div>
              </div>
              <button 
                type="button" 
                className="modal-close-btn"
                onClick={() => setShowAvailabilityModal(false)}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveAvailability} className="modal-form">
              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label">Shift Start Time</label>
                  <select 
                    className="form-select"
                    value={tempHours.start}
                    onChange={(e) => setTempHours({ ...tempHours, start: e.target.value })}
                  >
                    <option value="08:00 AM">08:00 AM</option>
                    <option value="09:00 AM">09:00 AM</option>
                    <option value="10:00 AM">10:00 AM (Default)</option>
                    <option value="11:00 AM">11:00 AM</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Shift End Time</label>
                  <select 
                    className="form-select"
                    value={tempHours.end}
                    onChange={(e) => setTempHours({ ...tempHours, end: e.target.value })}
                  >
                    <option value="06:00 PM">06:00 PM</option>
                    <option value="08:00 PM">08:00 PM</option>
                    <option value="10:00 PM">10:00 PM (Default)</option>
                    <option value="11:00 PM">11:00 PM</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Active Working Days</label>
                <div className="days-checkbox-grid">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                    const isChecked = tempHours.days.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        className={`day-pill-toggle ${isChecked ? 'selected' : ''}`}
                        onClick={() => {
                          if (isChecked) {
                            setTempHours({ ...tempHours, days: tempHours.days.filter(d => d !== day) });
                          } else {
                            setTempHours({ ...tempHours, days: [...tempHours.days, day] });
                          }
                        }}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="modal-actions-row">
                <button 
                  type="button" 
                  className="modal-btn-cancel"
                  onClick={() => setShowAvailabilityModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-btn-submit">
                  Save Working Hours
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD TIME OFF */}
      {showTimeOffModal && (
        <div className="schedule-modal-overlay" onClick={() => setShowTimeOffModal(false)}>
          <div className="schedule-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-row">
                <div className="modal-icon-circle amber">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="12" y1="11" x2="12" y2="17" />
                    <line x1="9" y1="14" x2="15" y2="14" />
                  </svg>
                </div>
                <div>
                  <h3 className="modal-title">Schedule Time Off / Vacation</h3>
                  <p className="modal-sub">Block dates when you will not be available for job assignments.</p>
                </div>
              </div>
              <button 
                type="button" 
                className="modal-close-btn"
                onClick={() => setShowTimeOffModal(false)}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveTimeOff} className="modal-form">
              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input 
                    type="date" 
                    className="form-input" 
                    value={timeOffData.startDate}
                    onChange={(e) => setTimeOffData({ ...timeOffData, startDate: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input 
                    type="date" 
                    className="form-input" 
                    value={timeOffData.endDate}
                    onChange={(e) => setTimeOffData({ ...timeOffData, endDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Reason for Leave</label>
                <select 
                  className="form-select"
                  value={timeOffData.reason}
                  onChange={(e) => setTimeOffData({ ...timeOffData, reason: e.target.value })}
                >
                  <option value="Personal Leave">Personal Leave / Family Event</option>
                  <option value="Medical / Health">Medical / Health Reason</option>
                  <option value="Holiday / Vacation">Festival / Holiday</option>
                  <option value="Equipment Maintenance">Tool / Equipment Repair</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Additional Notes (Optional)</label>
                <textarea 
                  className="form-textarea"
                  placeholder="Provide any details for community coordinators..."
                  rows="3"
                  value={timeOffData.notes}
                  onChange={(e) => setTimeOffData({ ...timeOffData, notes: e.target.value })}
                />
              </div>

              <div className="modal-actions-row">
                <button 
                  type="button" 
                  className="modal-btn-cancel"
                  onClick={() => setShowTimeOffModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-btn-submit">
                  Submit Time Off Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: JOB DETAILS */}
      {selectedJob && (
        <div className="schedule-modal-overlay" onClick={() => setSelectedJob(null)}>
          <div className="schedule-modal-card job-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-row">
                <div className="modal-icon-circle" style={{ backgroundColor: getCategoryBgLight(selectedJob.category) }}>
                  {getCategoryIcon(selectedJob.category)}
                </div>
                <div>
                  <h3 className="modal-title">{selectedJob.title}</h3>
                  <p className="modal-sub">Job ID: {selectedJob.id} • Scheduled for {selectedJob.time}</p>
                </div>
              </div>
              <button 
                type="button" 
                className="modal-close-btn"
                onClick={() => setSelectedJob(null)}
              >
                &times;
              </button>
            </div>

            <div className="job-detail-body">
              <div className="job-meta-pills">
                <span className="job-meta-pill green">
                  💰 Expected Pay: {selectedJob.pay || '₹750'}
                </span>
                <span className="job-meta-pill blue">
                  📍 {selectedJob.location}
                </span>
                <span className="job-meta-pill amber">
                  ⏰ {selectedJob.time}
                </span>
              </div>

              <div className="job-detail-section">
                <h4 className="detail-section-heading">Customer Information</h4>
                <div className="customer-info-box">
                  <div className="customer-row">
                    <span className="info-label">Customer Name:</span>
                    <span className="info-value-bold">{selectedJob.customer || 'Customer'}</span>
                  </div>
                  <div className="customer-row">
                    <span className="info-label">Contact Number:</span>
                    <span className="info-value">{selectedJob.phone || '+91 98765 43210'}</span>
                  </div>
                  <div className="customer-row">
                    <span className="info-label">Service Address:</span>
                    <span className="info-value">{selectedJob.address || selectedJob.location}</span>
                  </div>
                </div>
              </div>

              <div className="job-detail-section">
                <h4 className="detail-section-heading">Scope of Work</h4>
                <p className="job-desc-text">
                  {selectedJob.description || 'Standard service requested as per Karmika customer platform requirements. Please ensure all safety standards and tools are prepared.'}
                </p>
              </div>

              <div className="modal-actions-row">
                <button 
                  type="button" 
                  className="modal-btn-cancel"
                  onClick={() => setSelectedJob(null)}
                >
                  Close
                </button>
                <a 
                  href={`tel:${selectedJob.phone || '+919876543210'}`} 
                  className="modal-btn-call"
                >
                  📞 Call Customer
                </a>
                <button 
                  type="button" 
                  className="modal-btn-submit"
                  onClick={() => {
                    setSelectedJob(null);
                    showToast(`Marked ${selectedJob.title} as in-progress!`);
                  }}
                >
                  Start Job Navigation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
