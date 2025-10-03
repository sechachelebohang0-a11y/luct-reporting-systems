// src/components/Monitoring.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import SearchBox from './SearchBox';
import { exportToExcel, generateMonitoringData } from '../utils/exportUtils';

function Monitoring() {
  const { user, apiCall } = useAuth();
  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [facultyFilter, setFacultyFilter] = useState('all');
  const [timeRangeFilter, setTimeRangeFilter] = useState('all');

  useEffect(() => {
    fetchMonitoringData();
  }, []);

  useEffect(() => {
    filterReports();
  }, [reports, searchTerm, statusFilter, facultyFilter, timeRangeFilter]);

  const fetchMonitoringData = async () => {
    try {
      const data = await apiCall('/reports');
      if (data.success) {
        setReports(data.reports);
      }
    } catch (error) {
      console.error('Error fetching monitoring data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterReports = () => {
    let filtered = reports;

    // Role-based filtering
    if (user.role === 'lecturer') {
      filtered = filtered.filter(report => report.lecturer_id === user.id);
    } else if (user.role === 'principal_lecturer') {
      // PRL sees reports from their faculty
      filtered = filtered.filter(report => report.faculty_name === user.faculty);
    } else if (user.role === 'program_leader') {
      // PL sees reports from their program
      filtered = filtered.filter(report => report.program_name === user.program);
    }

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(report =>
        report.course_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.class_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.lecturer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.topic_taught?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(report => report.status === statusFilter);
    }

    // Faculty filter (for PRL and PL)
    if (facultyFilter !== 'all') {
      filtered = filtered.filter(report => report.faculty_name === facultyFilter);
    }

    // Time range filter
    if (timeRangeFilter !== 'all') {
      const now = new Date();
      let startDate = new Date();

      switch (timeRangeFilter) {
        case 'today':
          startDate.setHours(0, 0, 0, 0);
          break;
        case 'week':
          startDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          startDate.setMonth(now.getMonth() - 1);
          break;
        case 'semester':
          startDate.setMonth(now.getMonth() - 6);
          break;
        default:
          break;
      }

      filtered = filtered.filter(report => 
        new Date(report.date_of_lecture) >= startDate
      );
    }

    setFilteredReports(filtered);
  };

  const handleExportExcel = () => {
    const exportData = generateMonitoringData(filteredReports, user.role);
    const headers = getExportHeaders();
    exportToExcel(exportData, `LUCT_Monitoring_${user.role}`, headers);
  };

  const getExportHeaders = () => {
    const baseHeaders = [
      'Report ID', 'Date', 'Class', 'Course', 'Lecturer', 
      'Students Present', 'Total Students', 'Attendance Rate',
      'Topic', 'Status', 'Rating'
    ];

    if (user.role === 'principal_lecturer' || user.role === 'program_leader') {
      baseHeaders.splice(4, 0, 'Faculty');
    }

    return baseHeaders;
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { class: 'bg-warning', text: 'Pending' },
      approved: { class: 'bg-success', text: 'Approved' },
      rejected: { class: 'bg-danger', text: 'Rejected' },
      submitted: { class: 'bg-info', text: 'Submitted' }
    };
    
    const config = statusConfig[status] || { class: 'bg-secondary', text: status };
    return <span className={`badge ${config.class}`}>{config.text}</span>;
  };

  const getRatingStars = (rating) => {
    return (
      <div className="d-flex align-items-center">
        {[...Array(5)].map((_, i) => (
          <i 
            key={i}
            className={`fas fa-star ${i < rating ? 'text-warning' : 'text-muted'} me-1`}
            style={{ fontSize: '0.8rem' }}
          ></i>
        ))}
        <small className="text-muted ms-1">({rating}/5)</small>
      </div>
    );
  };

  const getUniqueValues = (key) => {
    return [...new Set(reports.map(item => item[key]).filter(Boolean))];
  };

  const SearchFilters = () => (
    <div className="row g-2">
      <div className="col-md-2">
        <select 
          className="form-select" 
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="submitted">Submitted</option>
        </select>
      </div>
      
      {(user.role === 'principal_lecturer' || user.role === 'program_leader') && (
        <div className="col-md-2">
          <select 
            className="form-select" 
            value={facultyFilter}
            onChange={(e) => setFacultyFilter(e.target.value)}
          >
            <option value="all">All Faculties</option>
            {getUniqueValues('faculty_name').map(faculty => (
              <option key={faculty} value={faculty}>{faculty}</option>
            ))}
          </select>
        </div>
      )}
      
      <div className="col-md-3">
        <select 
          className="form-select" 
          value={timeRangeFilter}
          onChange={(e) => setTimeRangeFilter(e.target.value)}
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="week">Last 7 Days</option>
          <option value="month">Last 30 Days</option>
          <option value="semester">This Semester</option>
        </select>
      </div>
      
      <div className="col-md-2">
        <button 
          className="btn btn-success w-100"
          onClick={handleExportExcel}
          disabled={filteredReports.length === 0}
        >
          <i className="fas fa-file-excel me-2"></i>
          Export
        </button>
      </div>
    </div>
  );

  const getMonitoringStats = () => {
    const totalReports = filteredReports.length;
    const approvedReports = filteredReports.filter(r => r.status === 'approved').length;
    const averageAttendance = filteredReports.length > 0 
      ? filteredReports.reduce((acc, report) => 
          acc + (report.actual_students_present / report.total_registered_students), 0
        ) / filteredReports.length * 100 
      : 0;
    
    const averageRating = filteredReports.length > 0
      ? filteredReports.reduce((acc, report) => acc + (report.average_rating || 0), 0) / filteredReports.length
      : 0;

    return { totalReports, approvedReports, averageAttendance, averageRating };
  };

  if (loading) {
    return (
      <div className="container mt-4">
        <div className="d-flex justify-content-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  const stats = getMonitoringStats();

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12">
          <h2 className="mb-4">
            <i className="fas fa-chart-line me-2 text-primary"></i>
            Monitoring Dashboard
          </h2>

          {/* Statistics Cards */}
          <div className="row mb-4">
            <div className="col-xl-3 col-md-6 mb-4">
              <div className="card border-primary shadow-sm">
                <div className="card-body">
                  <div className="d-flex justify-content-between">
                    <div>
                      <h3 className="fw-bold text-primary">{stats.totalReports}</h3>
                      <p className="text-muted mb-0">Total Reports</p>
                    </div>
                    <div className="bg-primary bg-opacity-10 rounded p-3">
                      <i className="fas fa-file-alt fa-2x text-primary"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-xl-3 col-md-6 mb-4">
              <div className="card border-success shadow-sm">
                <div className="card-body">
                  <div className="d-flex justify-content-between">
                    <div>
                      <h3 className="fw-bold text-success">{stats.approvedReports}</h3>
                      <p className="text-muted mb-0">Approved Reports</p>
                    </div>
                    <div className="bg-success bg-opacity-10 rounded p-3">
                      <i className="fas fa-check-circle fa-2x text-success"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-xl-3 col-md-6 mb-4">
              <div className="card border-info shadow-sm">
                <div className="card-body">
                  <div className="d-flex justify-content-between">
                    <div>
                      <h3 className="fw-bold text-info">{Math.round(stats.averageAttendance)}%</h3>
                      <p className="text-muted mb-0">Avg Attendance</p>
                    </div>
                    <div className="bg-info bg-opacity-10 rounded p-3">
                      <i className="fas fa-users fa-2x text-info"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-xl-3 col-md-6 mb-4">
              <div className="card border-warning shadow-sm">
                <div className="card-body">
                  <div className="d-flex justify-content-between">
                    <div>
                      <h3 className="fw-bold text-warning">{stats.averageRating.toFixed(1)}/5</h3>
                      <p className="text-muted mb-0">Avg Rating</p>
                    </div>
                    <div className="bg-warning bg-opacity-10 rounded p-3">
                      <i className="fas fa-star fa-2x text-warning"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <SearchBox
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            placeholder="Search by course, class, lecturer, or topic..."
            filters={<SearchFilters />}
          />

          <div className="d-flex justify-content-between align-items-center mb-3">
            <small className="text-muted">
              Showing {filteredReports.length} of {reports.length} reports
            </small>
            {(searchTerm || statusFilter !== 'all' || facultyFilter !== 'all' || timeRangeFilter !== 'all') && (
              <button 
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('all');
                  setFacultyFilter('all');
                  setTimeRangeFilter('all');
                }}
              >
                Clear Filters
              </button>
            )}
          </div>

          <div className="card">
            <div className="card-body">
              {filteredReports.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-striped table-hover">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Class</th>
                        <th>Course</th>
                        {(user.role === 'principal_lecturer' || user.role === 'program_leader') && <th>Faculty</th>}
                        <th>Lecturer</th>
                        <th>Attendance</th>
                        <th>Topic</th>
                        <th>Rating</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReports.map(report => (
                        <tr key={report.id}>
                          <td>{new Date(report.date_of_lecture).toLocaleDateString()}</td>
                          <td>{report.class_name}</td>
                          <td>
                            <div>
                              <strong>{report.course_code}</strong>
                              <br />
                              <small className="text-muted">{report.course_name}</small>
                            </div>
                          </td>
                          {(user.role === 'principal_lecturer' || user.role === 'program_leader') && (
                            <td>{report.faculty_name}</td>
                          )}
                          <td>{report.lecturer_name}</td>
                          <td>
                            {report.actual_students_present}/{report.total_registered_students}
                            <br />
                            <small className="text-muted">
                              ({Math.round((report.actual_students_present / report.total_registered_students) * 100)}%)
                            </small>
                          </td>
                          <td>
                            <span title={report.topic_taught}>
                              {report.topic_taught?.length > 50 
                                ? report.topic_taught.substring(0, 50) + '...' 
                                : report.topic_taught
                              }
                            </span>
                          </td>
                          <td>
                            {report.average_rating > 0 ? (
                              getRatingStars(Math.round(report.average_rating))
                            ) : (
                              <span className="text-muted small">No ratings</span>
                            )}
                          </td>
                          <td>{getStatusBadge(report.status)}</td>
                          <td>
                            <button 
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => {/* View details logic */}}
                              title="View Details"
                            >
                              <i className="fas fa-eye"></i>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-4">
                  <i className="fas fa-chart-line fa-3x text-muted mb-3"></i>
                  <h5>No reports found</h5>
                  <p className="text-muted">
                    {searchTerm ? 'Try adjusting your search filters' : 'No monitoring data available'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Monitoring;