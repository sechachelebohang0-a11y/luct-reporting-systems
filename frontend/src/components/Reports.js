import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import SearchBox from './SearchBox';
import { exportToExcel, generateReportData } from '../utils/exportUtils';

function Reports() {
  const { user, apiCall } = useAuth();
  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    fetchReports();
  }, []);

  useEffect(() => {
    filterReports();
  }, [reports, searchTerm, statusFilter, dateFilter]);

  const fetchReports = async () => {
    try {
      const data = await apiCall('/reports');
      if (data.success) {
        setReports(data.reports);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterReports = () => {
    let filtered = reports;

    if (searchTerm) {
      filtered = filtered.filter(report =>
        report.course_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.class_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.topic_taught?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.lecturer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.course_code?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(report => report.status === statusFilter);
    }

    if (dateFilter) {
      filtered = filtered.filter(report => 
        report.date_of_lecture.startsWith(dateFilter)
      );
    }

    setFilteredReports(filtered);
  };

  const handleExportExcel = () => {
    const exportData = generateReportData(filteredReports);
    const headers = [
      'Report ID', 'Week', 'Date', 'Faculty', 'Class', 'Course Code', 
      'Course Name', 'Lecturer', 'Students Present', 'Total Students',
      'Attendance Rate', 'Venue', 'Scheduled Time', 'Topic', 
      'Learning Outcomes', 'Recommendations', 'Status', 'Created Date'
    ];
    
    exportToExcel(exportData, 'LUCT_Reports', headers);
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

  const SearchFilters = () => (
    <div className="row g-2">
      <div className="col-md-4">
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
      <div className="col-md-4">
        <input
          type="date"
          className="form-control"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
      </div>
      <div className="col-md-4">
        <button 
          className="btn btn-success w-100"
          onClick={handleExportExcel}
          disabled={filteredReports.length === 0}
        >
          <i className="fas fa-file-excel me-2"></i>
          Export Excel
        </button>
      </div>
    </div>
  );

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

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h2>Lecture Reports</h2>
            <div className="d-flex gap-2">
              {user.role === 'lecturer' && (
                <a href="/report-form" className="btn btn-primary">
                  <i className="fas fa-plus me-2"></i>
                  New Report
                </a>
              )}
              <button 
                className="btn btn-outline-success"
                onClick={handleExportExcel}
                disabled={filteredReports.length === 0}
              >
                <i className="fas fa-download me-2"></i>
                Export
              </button>
            </div>
          </div>

          <SearchBox
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            placeholder="Search by course, class, topic, lecturer..."
            filters={<SearchFilters />}
          />

          <div className="d-flex justify-content-between align-items-center mb-3">
            <small className="text-muted">
              Showing {filteredReports.length} of {reports.length} reports
            </small>
            {(searchTerm || statusFilter !== 'all' || dateFilter) && (
              <button 
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('all');
                  setDateFilter('');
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
                        <th>Course</th>
                        <th>Class</th>
                        <th>Date</th>
                        <th>Lecturer</th>
                        <th>Attendance</th>
                        <th>Topic</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReports.map(report => (
                        <tr key={report.id}>
                          <td>
                            <div>
                              <strong>{report.course_code}</strong>
                              <br />
                              <small className="text-muted">{report.course_name}</small>
                            </div>
                          </td>
                          <td>{report.class_name}</td>
                          <td>{new Date(report.date_of_lecture).toLocaleDateString()}</td>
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
                          <td>{getStatusBadge(report.status)}</td>
                          <td>
                            <button 
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => {/* View details logic */}}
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
                  <i className="fas fa-clipboard-list fa-3x text-muted mb-3"></i>
                  <h5>No reports found</h5>
                  <p className="text-muted">
                    {searchTerm || statusFilter !== 'all' || dateFilter 
                      ? 'Try adjusting your search filters' 
                      : 'No reports have been submitted yet'
                    }
                  </p>
                  {user.role === 'lecturer' && !searchTerm && (
                    <a href="/report-form" className="btn btn-primary mt-2">
                      Create Your First Report
                    </a>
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

export default Reports;