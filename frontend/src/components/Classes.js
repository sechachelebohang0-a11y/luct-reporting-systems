// src/components/Classes.js - CLEAN VERSION
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import SearchBox from './SearchBox';
import { exportToExcel, generateClassData } from '../utils/exportUtils';

function Classes() {
  const { user, apiCall } = useAuth();
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [filteredClasses, setFilteredClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    filterClasses();
  }, [classes, searchTerm, facultyFilter, yearFilter]);

  const fetchClasses = async () => {
    try {
      const data = await apiCall('/classes');
      if (data.success) {
        setClasses(data.classes);
      }
    } catch (error) {
      console.error('Error fetching classes:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterClasses = () => {
    let filtered = classes;

    if (searchTerm) {
      filtered = filtered.filter(cls =>
        cls.class_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cls.class_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cls.course_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cls.lecturer_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (facultyFilter !== 'all') {
      filtered = filtered.filter(cls => cls.faculty_name === facultyFilter);
    }

    if (yearFilter !== 'all') {
      filtered = filtered.filter(cls => cls.academic_year === yearFilter);
    }

    setFilteredClasses(filtered);
  };

  const handleExportExcel = () => {
    const exportData = generateClassData(filteredClasses);
    const headers = [
      'Class ID', 'Class Code', 'Class Name', 'Faculty', 'Program',
      'Academic Year', 'Semester', 'Total Students', 'Course', 'Lecturer'
    ];
    
    exportToExcel(exportData, 'LUCT_Classes', headers);
  };

  const handleViewDetails = (classId) => {
    navigate(`/class-details/${classId}`);
  };

  const handleAssignLecturer = (classId) => {
    navigate(`/assign-lecturer/${classId}`);
  };

  const handleAddClass = () => {
    navigate('/add-class');
  };

  const getUniqueValues = (key) => {
    return [...new Set(classes.map(item => item[key]).filter(Boolean))];
  };

  const SearchFilters = () => (
    <div className="row g-2">
      <div className="col-md-3">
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
      <div className="col-md-3">
        <select 
          className="form-select" 
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
        >
          <option value="all">All Years</option>
          {getUniqueValues('academic_year').map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
      </div>
      <div className="col-md-6">
        <div className="d-flex gap-2">
          <button 
            className="btn btn-success flex-fill"
            onClick={handleExportExcel}
            disabled={filteredClasses.length === 0}
          >
            <i className="fas fa-file-excel me-2"></i>
            Export Excel
          </button>
          {user.role === 'program_leader' && (
            <button className="btn btn-primary" onClick={handleAddClass}>
              <i className="fas fa-plus me-2"></i>
              Add Class
            </button>
          )}
        </div>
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
          <h2 className="mb-4">Classes</h2>

          <SearchBox
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            placeholder="Search by class name, code, course, or lecturer..."
            filters={<SearchFilters />}
          />

          <div className="d-flex justify-content-between align-items-center mb-3">
            <small className="text-muted">
              Showing {filteredClasses.length} of {classes.length} classes
            </small>
            {(searchTerm || facultyFilter !== 'all' || yearFilter !== 'all') && (
              <button 
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setSearchTerm('');
                  setFacultyFilter('all');
                  setYearFilter('all');
                }}
              >
                Clear Filters
              </button>
            )}
          </div>

          <div className="card">
            <div className="card-body">
              {filteredClasses.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-striped table-hover">
                    <thead>
                      <tr>
                        <th>Class Code</th>
                        <th>Class Name</th>
                        <th>Course</th>
                        <th>Lecturer</th>
                        <th>Faculty</th>
                        <th>Academic Year</th>
                        <th>Students</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredClasses.map(cls => (
                        <tr key={cls.id}>
                          <td>
                            <strong>{cls.class_code}</strong>
                          </td>
                          <td>{cls.class_name}</td>
                          <td>
                            {cls.course_name ? (
                              <>
                                <div><strong>{cls.course_code}</strong></div>
                                <small className="text-muted">{cls.course_name}</small>
                              </>
                            ) : (
                              <span className="text-muted">No course assigned</span>
                            )}
                          </td>
                          <td>
                            {cls.lecturer_name || 'Not assigned'}
                            {!cls.lecturer_name && user.role === 'program_leader' && (
                              <button 
                                className="btn btn-sm btn-outline-warning ms-2"
                                onClick={() => handleAssignLecturer(cls.id)}
                              >
                                <i className="fas fa-user-plus"></i>
                              </button>
                            )}
                          </td>
                          <td>{cls.faculty_name}</td>
                          <td>{cls.academic_year}</td>
                          <td>
                            <span className="badge bg-primary">
                              {cls.total_registered_students || 0} students
                            </span>
                          </td>
                          <td>
                            <div className="btn-group">
                              <button 
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => handleViewDetails(cls.id)}
                              >
                                <i className="fas fa-eye"></i>
                              </button>
                              {user.role === 'program_leader' && !cls.lecturer_name && (
                                <button 
                                  className="btn btn-sm btn-outline-warning"
                                  onClick={() => handleAssignLecturer(cls.id)}
                                >
                                  <i className="fas fa-user-plus"></i>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-4">
                  <i className="fas fa-chalkboard-teacher fa-3x text-muted mb-3"></i>
                  <h5>No classes found</h5>
                  <p className="text-muted">
                    {searchTerm ? 'Try adjusting your search terms' : 'No classes available'}
                  </p>
                  {user.role === 'program_leader' && (
                    <button className="btn btn-primary mt-2" onClick={handleAddClass}>
                      <i className="fas fa-plus me-2"></i>
                      Add Your First Class
                    </button>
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

export default Classes;