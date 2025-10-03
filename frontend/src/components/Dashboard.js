// src/components/Dashboard.js - CLEANED AND UPDATED
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

function Dashboard() {
  const { user, apiCall } = useAuth();
  const [stats, setStats] = useState([]);
  const [recentReports, setRecentReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickActions, setQuickActions] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const reportsData = await apiCall('/reports?limit=10');
      
      if (reportsData.success) {
        setRecentReports(reportsData.reports);
      }

      // Enhanced role-based stats with icons and colors
      const roleStatsConfig = {
        student: [
          { 
            title: 'Enrolled Courses', 
            value: '8',
            icon: 'fas fa-book-open',
            color: 'primary',
            description: 'Active courses this semester',
            trend: '+2 from last semester',
            progress: 85
          },
          { 
            title: 'Attendance Rate', 
            value: '92%',
            icon: 'fas fa-user-check',
            color: 'success',
            description: 'Overall attendance',
            trend: '+5% improvement',
            progress: 92
          },
          { 
            title: 'Assignments Due', 
            value: '3',
            icon: 'fas fa-tasks',
            color: 'warning',
            description: 'Pending submissions',
            trend: 'Due this week',
            progress: 60
          },
          { 
            title: 'Academic Standing', 
            value: 'Excellent',
            icon: 'fas fa-award',
            color: 'info',
            description: 'Current performance',
            trend: 'Maintaining good grades',
            progress: 95
          }
        ],
        lecturer: [
          { 
            title: 'My Reports', 
            value: reportsData.reports?.filter(r => r.lecturer_id === user.id)?.length || 0,
            icon: 'fas fa-file-alt',
            color: 'primary',
            description: 'Total reports submitted',
            trend: reportsData.reports?.filter(r => r.lecturer_id === user.id)?.length > 0 ? '+2 this month' : 'Start reporting',
            progress: reportsData.reports?.filter(r => r.lecturer_id === user.id)?.length > 0 ? 75 : 10
          },
          { 
            title: 'Average Attendance', 
            value: '85%',
            icon: 'fas fa-chart-line',
            color: 'success',
            description: 'Across all classes',
            trend: '+3% from last month',
            progress: 85
          },
          { 
            title: 'Active Classes', 
            value: '6',
            icon: 'fas fa-chalkboard-teacher',
            color: 'info',
            description: 'Currently teaching',
            trend: 'All sessions ongoing',
            progress: 100
          },
          { 
            title: 'Pending Reviews', 
            value: '4',
            icon: 'fas fa-clock',
            color: 'warning',
            description: 'Awaiting approval',
            trend: '2 high priority',
            progress: 40
          }
        ],
        principal_lecturer: [
          { 
            title: 'Faculty Reports', 
            value: reportsData.reports?.length || 0,
            icon: 'fas fa-chart-bar',
            color: 'primary',
            description: 'Reports from your faculty',
            trend: '+15% this semester',
            progress: 88
          },
          { 
            title: 'Lecturers', 
            value: '12',
            icon: 'fas fa-users',
            color: 'info',
            description: 'Under supervision',
            trend: 'All active',
            progress: 100
          },
          { 
            title: 'Approval Rate', 
            value: '94%',
            icon: 'fas fa-check-circle',
            color: 'success',
            description: 'Reports approved',
            trend: '+2% improvement',
            progress: 94
          },
          { 
            title: 'Quality Score', 
            value: '4.8/5',
            icon: 'fas fa-star',
            color: 'warning',
            description: 'Teaching quality',
            trend: 'Excellent rating',
            progress: 96
          }
        ],
        program_leader: [
          { 
            title: 'Total Courses', 
            value: '18',
            icon: 'fas fa-list',
            color: 'primary',
            description: 'In your program',
            trend: '+3 new courses',
            progress: 90
          },
          { 
            title: 'Program Reports', 
            value: reportsData.reports?.length || 0,
            icon: 'fas fa-clipboard-list',
            color: 'info',
            description: 'All program reports',
            trend: '+25% this semester',
            progress: 82
          },
          { 
            title: 'Faculty Members', 
            value: '24',
            icon: 'fas fa-user-tie',
            color: 'success',
            description: 'Teaching staff',
            trend: 'All positions filled',
            progress: 100
          },
          { 
            title: 'Program Rating', 
            value: '4.9/5',
            icon: 'fas fa-trophy',
            color: 'warning',
            description: 'Student satisfaction',
            trend: '#1 in university',
            progress: 98
          }
        ]
      };

      setStats(roleStatsConfig[user.role] || roleStatsConfig.student);
      setQuickActions(getQuickActions(user.role));

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getQuickActions = (role) => {
    const actionsConfig = {
      student: [
        { 
          title: 'View Courses', 
          description: 'Browse available courses',
          icon: 'fas fa-book',
          link: '/courses',
          color: 'primary',
          enabled: true
        },
        { 
          title: 'Check Schedule', 
          description: 'View class timetable',
          icon: 'fas fa-calendar-alt',
          link: '/classes',
          color: 'info',
          enabled: true
        },
        { 
          title: 'Rate Lectures', 
          description: 'Provide feedback on lectures',
          icon: 'fas fa-star',
          link: '#ratings-section',
          color: 'warning',
          enabled: true,
          onClick: () => scrollToSection('ratings-section')
        },
        { 
          title: 'My Progress', 
          description: 'View academic performance',
          icon: 'fas fa-chart-line',
          link: '/reports',
          color: 'success',
          enabled: true
        }
      ],
      lecturer: [
        { 
          title: 'New Report', 
          description: 'Submit lecture report',
          icon: 'fas fa-plus-circle',
          link: '/report-form',
          color: 'primary',
          enabled: true
        },
        { 
          title: 'My Reports', 
          description: 'View all submissions',
          icon: 'fas fa-clipboard-list',
          link: '/reports',
          color: 'info',
          enabled: true
        },
        { 
          title: 'My Classes', 
          description: 'Manage teaching schedule',
          icon: 'fas fa-chalkboard',
          link: '/classes',
          color: 'success',
          enabled: true
        }
      ],
      principal_lecturer: [
        { 
          title: 'Review Reports', 
          description: 'Approve pending reports',
          icon: 'fas fa-check-double',
          link: '/reports',
          color: 'primary',
          enabled: true
        },
        { 
          title: 'Faculty Overview', 
          description: 'View faculty performance',
          icon: 'fas fa-university',
          link: '/courses',
          color: 'info',
          enabled: true
        },
        { 
          title: 'Lecturer Management', 
          description: 'Manage teaching staff',
          icon: 'fas fa-user-cog',
          link: '/classes',
          color: 'success',
          enabled: true
        }
      ],
      program_leader: [
        { 
          title: 'Manage Courses', 
          description: 'Add/edit program courses',
          icon: 'fas fa-cogs',
          link: '/courses',
          color: 'primary',
          enabled: true
        },
        { 
          title: 'Program Reports', 
          description: 'View all program data',
          icon: 'fas fa-file-alt',
          link: '/reports',
          color: 'info',
          enabled: true
        },
        { 
          title: 'Class Management', 
          description: 'Schedule and assign classes',
          icon: 'fas fa-calendar-plus',
          link: '/classes',
          color: 'success',
          enabled: true
        }
      ]
    };

    return actionsConfig[role] || actionsConfig.student;
  };

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const getWelcomeMessage = () => {
    const roleTitles = {
      student: 'Student Portal',
      lecturer: 'Lecturer Dashboard',
      principal_lecturer: 'Principal Lecturer Hub',
      program_leader: 'Program Leader Center'
    };

    const greetings = {
      morning: 'Good morning',
      afternoon: 'Good afternoon', 
      evening: 'Good evening'
    };

    const getTimeBasedGreeting = () => {
      const hour = new Date().getHours();
      if (hour < 12) return greetings.morning;
      if (hour < 18) return greetings.afternoon;
      return greetings.evening;
    };

    return {
      greeting: getTimeBasedGreeting(),
      name: user.name,
      role: roleTitles[user.role],
      description: getRoleDescription(user.role)
    };
  };

  const getRoleDescription = (role) => {
    const descriptions = {
      student: 'Track your academic progress, view courses, and manage your learning journey.',
      lecturer: 'Submit reports, manage classes, and monitor your teaching activities.',
      principal_lecturer: 'Oversee faculty operations, review reports, and ensure quality standards.',
      program_leader: 'Manage program curriculum, coordinate courses, and analyze performance metrics.'
    };
    return descriptions[role];
  };

  if (loading) {
    return (
      <div className="container mt-4">
        <div className="d-flex justify-content-center align-items-center min-vh-50">
          <div className="text-center">
            <div className="spinner-border text-primary mb-3" style={{width: '3rem', height: '3rem'}} role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <h5>Loading your dashboard...</h5>
          </div>
        </div>
      </div>
    );
  }

  const welcome = getWelcomeMessage();

  return (
    <div className="container mt-4">
      {/* Welcome Header */}
      <div className="row mb-5">
        <div className="col-12">
          <div className="card bg-gradient-primary text-white shadow-lg">
            <div className="card-body p-5">
              <div className="row align-items-center">
                <div className="col-md-8">
                  <h1 className="display-5 fw-bold mb-2">{welcome.greeting}, {welcome.name}!</h1>
                  <h3 className="mb-3">{welcome.role}</h3>
                  <p className="lead mb-4 opacity-90">{welcome.description}</p>
                  <div className="d-flex gap-3">
                   
                  </div>
                </div>
                <div className="col-md-4 text-center">
                  <div className="position-relative">
                    <div className="bg-white bg-opacity-20 rounded-circle p-4 d-inline-block">
                      <i className="fas fa-user-tie fa-4x text-white"></i>
                    </div>
                    <div className="mt-3">
                      <span className="badge bg-warning text-dark fs-6 p-2">
                        {user.role.split('_').map(word => 
                          word.charAt(0).toUpperCase() + word.slice(1)
                        ).join(' ')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="row mb-5">
        <div className="col-12 mb-4">
          <h3 className="fw-bold text-primary">
            <i className="fas fa-chart-line me-2"></i>
            Overview & Analytics
          </h3>
        </div>
        {stats.map((stat, index) => (
          <div key={index} className="col-xl-3 col-lg-6 col-md-6 mb-4">
            <div className={`card border-${stat.color} shadow-sm h-100 hover-lift`}>
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <div className={`bg-${stat.color} bg-opacity-10 rounded p-3`}>
                    <i className={`${stat.icon} fa-2x text-${stat.color}`}></i>
                  </div>
                  <span className="badge bg-success bg-opacity-20 text-success fs-7">
                    {stat.trend}
                  </span>
                </div>
                <h2 className="fw-bold text-dark mb-1">{stat.value}</h2>
                <h6 className="text-muted mb-2">{stat.title}</h6>
                <p className="text-muted small mb-0">{stat.description}</p>
              </div>
              <div className={`card-footer bg-${stat.color} bg-opacity-10 border-0`}>
                <small className="text-muted">
                  <i className="fas fa-info-circle me-1"></i>
                  Updated just now
                </small>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="row mb-5">
        <div className="col-12 mb-4">
          <h3 className="fw-bold text-primary">
            <i className="fas fa-bolt me-2"></i>
            Quick Actions
          </h3>
        </div>
        {quickActions.map((action, index) => (
          <div key={index} className="col-xl-3 col-lg-6 col-md-6 mb-4">
            <div className="card shadow-sm h-100 hover-lift">
              <div className="card-body text-center p-4">
                <div className={`bg-${action.color} bg-opacity-10 rounded-circle p-3 mb-3 d-inline-flex align-items-center justify-content-center`} 
                     style={{width: '80px', height: '80px'}}>
                  <i className={`${action.icon} fa-2x text-${action.color}`}></i>
                </div>
                <h5 className="fw-bold mb-2">{action.title}</h5>
                <p className="text-muted small mb-3">{action.description}</p>
                {action.enabled ? (
                  action.onClick ? (
                    <button 
                      onClick={action.onClick}
                      className={`btn btn-${action.color} btn-sm w-100`}
                    >
                      Get Started <i className="fas fa-arrow-right ms-1"></i>
                    </button>
                  ) : (
                    <Link to={action.link} className={`btn btn-${action.color} btn-sm w-100`}>
                      Get Started <i className="fas fa-arrow-right ms-1"></i>
                    </Link>
                  )
                ) : (
                  <button className={`btn btn-${action.color} btn-sm w-100`} disabled>
                    Coming Soon <i className="fas fa-clock ms-1"></i>
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Rating Section for Students */}
      {user.role === 'student' && (
        <div className="row mb-5" id="ratings-section">
          <div className="col-12 mb-4">
            <h3 className="fw-bold text-primary">
              <i className="fas fa-star me-2"></i>
              Rate Your Lectures
            </h3>
            <p className="text-muted">Provide feedback on recent lectures you attended</p>
          </div>
          
          {/* Recent Reports Available for Rating */}
          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-header bg-transparent border-bottom">
                <h5 className="card-title mb-0">
                  <i className="fas fa-chalkboard-teacher me-2 text-warning"></i>
                  Lectures Available for Rating
                </h5>
              </div>
              <div className="card-body">
                {recentReports.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-hover">
                      <thead>
                        <tr>
                          <th>Course</th>
                          <th>Lecturer</th>
                          <th>Date</th>
                          <th>Topic</th>
                          <th>Your Rating</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentReports.map(report => {
                          // Check if student already rated this report
                          const studentRating = report.ratings?.find(r => r.rated_by === user.id);
                          const hasRated = !!studentRating;
                          
                          return (
                            <tr key={report.id}>
                              <td>
                                <div className="d-flex align-items-center">
                                  <div className="bg-primary bg-opacity-10 rounded p-2 me-3">
                                    <i className="fas fa-book text-primary"></i>
                                  </div>
                                  <div>
                                    <strong className="d-block">{report.course_code}</strong>
                                    <small className="text-muted">{report.course_name}</small>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <span className="fw-semibold">{report.lecturer_name}</span>
                              </td>
                              <td>
                                <small className="text-muted">
                                  {new Date(report.date_of_lecture).toLocaleDateString()}
                                </small>
                              </td>
                              <td>
                                <small className="text-muted" title={report.topic_taught}>
                                  {report.topic_taught?.length > 50 
                                    ? report.topic_taught.substring(0, 50) + '...'
                                    : report.topic_taught
                                  }
                                </small>
                              </td>
                              <td>
                                {hasRated ? (
                                  <div className="d-flex align-items-center">
                                    {[...Array(5)].map((_, i) => (
                                      <i 
                                        key={i}
                                        className={`fas fa-star ${i < studentRating.rating ? 'text-warning' : 'text-muted'}`}
                                      ></i>
                                    ))}
                                    <small className="ms-2 text-muted">({studentRating.rating}/5)</small>
                                  </div>
                                ) : (
                                  <span className="text-muted small">Not rated yet</span>
                                )}
                              </td>
                              <td>
                                {hasRated ? (
                                  <button className="btn btn-outline-success btn-sm" disabled>
                                    <i className="fas fa-check me-1"></i>
                                    Rated
                                  </button>
                                ) : (
                                  <Link 
                                    to={`/rate-lecture/${report.id}`} 
                                    className="btn btn-warning btn-sm"
                                  >
                                    <i className="fas fa-star me-1"></i>
                                    Rate Now
                                  </Link>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <i className="fas fa-chalkboard-teacher fa-3x text-muted mb-3"></i>
                    <h5>No lectures available for rating</h5>
                    <p className="text-muted">Your recent lectures will appear here once they are reported by lecturers</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="row">
        <div className="col-12">
          <div className="card shadow-sm">
            <div className="card-header bg-transparent border-bottom">
              <h5 className="card-title mb-0">
                <i className="fas fa-history me-2 text-primary"></i>
                Recent Activity
              </h5>
            </div>
            <div className="card-body">
              {recentReports.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead>
                      <tr>
                        <th>Course</th>
                        <th>Class</th>
                        <th>Date</th>
                        <th>Attendance</th>
                        <th>Rating</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentReports.map(report => (
                        <tr key={report.id}>
                          <td>
                            <div className="d-flex align-items-center">
                              <div className={`bg-${report.status === 'approved' ? 'success' : 'warning'} bg-opacity-10 rounded p-2 me-3`}>
                                <i className={`fas fa-${report.status === 'approved' ? 'check' : 'clock'} text-${report.status === 'approved' ? 'success' : 'warning'}`}></i>
                              </div>
                              <div>
                                <strong className="d-block">{report.course_code}</strong>
                                <small className="text-muted">{report.course_name}</small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="fw-semibold">{report.class_name}</span>
                          </td>
                          <td>
                            <small className="text-muted">
                              {new Date(report.date_of_lecture).toLocaleDateString()}
                            </small>
                          </td>
                          <td>
                            <div className="d-flex align-items-center">
                              <div className="progress flex-grow-1 me-2" style={{height: '6px'}}>
                                <div 
                                  className={`progress-bar bg-${Math.round((report.actual_students_present / report.total_registered_students) * 100) > 80 ? 'success' : 'warning'}`}
                                  style={{width: `${(report.actual_students_present / report.total_registered_students) * 100}%`}}
                                ></div>
                              </div>
                              <small>
                                {Math.round((report.actual_students_present / report.total_registered_students) * 100)}%
                              </small>
                            </div>
                          </td>
                          <td>
                            <div className="text-center">
                              {report.average_rating > 0 ? (
                                <>
                                  <div className="d-flex align-items-center justify-content-center mb-1">
                                    <i className="fas fa-star text-warning me-1"></i>
                                    <span className="fw-bold">{report.average_rating}</span>
                                  </div>
                                  <small className="text-muted">({report.total_ratings})</small>
                                </>
                              ) : (
                                <span className="text-muted small">No ratings</span>
                              )}
                            </div>
                          </td>
                          <td>
                            <span className={`badge bg-${report.status === 'approved' ? 'success' : report.status === 'pending' ? 'warning' : 'secondary'}`}>
                              {report.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-5">
                  <i className="fas fa-inbox fa-4x text-muted mb-3"></i>
                  <h5>No recent activity</h5>
                  <p className="text-muted">Your recent activities will appear here</p>
                  {user.role === 'lecturer' && (
                    <Link to="/report-form" className="btn btn-primary">
                      <i className="fas fa-plus me-2"></i>
                      Create Your First Report
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;