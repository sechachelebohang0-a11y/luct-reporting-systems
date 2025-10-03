// src/components/Courses.js - CLEAN VERSION
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import SearchBox from './SearchBox';
import { exportToExcel, generateCourseData } from '../utils/exportUtils';

function Courses() {
  const { user, apiCall } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [programFilter, setProgramFilter] = useState('all');
  const [facultyFilter, setFacultyFilter] = useState('all');

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    filterCourses();
  }, [courses, searchTerm, programFilter, facultyFilter]);

  const fetchCourses = async () => {
    try {
      const data = await apiCall('/courses');
      if (data.success) {
        setCourses(data.courses);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterCourses = () => {
    let filtered = courses;

    if (searchTerm) {
      filtered = filtered.filter(course =>
        course.course_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.course_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.course_description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.program_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (programFilter !== 'all') {
      filtered = filtered.filter(course => course.program_name === programFilter);
    }

    if (facultyFilter !== 'all') {
      filtered = filtered.filter(course => course.faculty_name === facultyFilter);
    }

    setFilteredCourses(filtered);
  };

  const handleExportExcel = () => {
    const exportData = generateCourseData(filteredCourses);
    const headers = [
      'Course ID', 'Course Code', 'Course Name', 'Credits', 'Semester',
      'Program', 'Faculty', 'Program Leader', 'Description'
    ];
    
    exportToExcel(exportData, 'LUCT_Courses', headers);
  };

  const handleViewDetails = (courseId) => {
    navigate(`/course-details/${courseId}`);
  };

  const handleAddCourse = () => {
    navigate('/add-course');
  };

  const getUniqueValues = (key) => {
    return [...new Set(courses.map(item => item[key]).filter(Boolean))];
  };

  const SearchFilters = () => (
    <div className="row g-2">
      <div className="col-md-3">
        <select 
          className="form-select" 
          value={programFilter}
          onChange={(e) => setProgramFilter(e.target.value)}
        >
          <option value="all">All Programs</option>
          {getUniqueValues('program_name').map(program => (
            <option key={program} value={program}>{program}</option>
          ))}
        </select>
      </div>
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
      <div className="col-md-6">
        <div className="d-flex gap-2">
          <button 
            className="btn btn-success flex-fill"
            onClick={handleExportExcel}
            disabled={filteredCourses.length === 0}
          >
            <i className="fas fa-file-excel me-2"></i>
            Export Excel
          </button>
          {(user.role === 'program_leader' || user.role === 'principal_lecturer') && (
            <button className="btn btn-primary" onClick={handleAddCourse}>
              <i className="fas fa-plus me-2"></i>
              Add Course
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
          <h2 className="mb-4">Courses</h2>

          <SearchBox
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            placeholder="Search by course name, code, or description..."
            filters={<SearchFilters />}
          />

          <div className="d-flex justify-content-between align-items-center mb-3">
            <small className="text-muted">
              Showing {filteredCourses.length} of {courses.length} courses
            </small>
            {(searchTerm || programFilter !== 'all' || facultyFilter !== 'all') && (
              <button 
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setSearchTerm('');
                  setProgramFilter('all');
                  setFacultyFilter('all');
                }}
              >
                Clear Filters
              </button>
            )}
          </div>

          <div className="row">
            {filteredCourses.length > 0 ? (
              filteredCourses.map(course => (
                <div key={course.id} className="col-md-6 col-lg-4 mb-4">
                  <div className="card h-100">
                    <div className="card-body">
                      <h5 className="card-title text-primary">{course.course_code}</h5>
                      <h6 className="card-subtitle mb-2">{course.course_name}</h6>
                      
                      <div className="mt-3">
                        <small className="text-muted d-block">
                          <i className="fas fa-graduation-cap me-2"></i>
                          {course.program_name}
                        </small>
                        <small className="text-muted d-block">
                          <i className="fas fa-building me-2"></i>
                          {course.faculty_name}
                        </small>
                        {course.credits && (
                          <small className="text-muted d-block">
                            <i className="fas fa-star me-2"></i>
                            {course.credits} Credits
                          </small>
                        )}
                      </div>

                      {course.course_description && (
                        <p className="card-text mt-3 small">
                          {course.course_description.length > 100 
                            ? course.course_description.substring(0, 100) + '...'
                            : course.course_description
                          }
                        </p>
                      )}
                    </div>
                    <div className="card-footer bg-transparent">
                      <div className="d-flex justify-content-between align-items-center">
                        <small className="text-muted">
                          {course.program_leader_name || 'No Leader Assigned'}
                        </small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => handleViewDetails(course.id)}
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-12 text-center py-5">
                <i className="fas fa-book fa-3x text-muted mb-3"></i>
                <h5>No courses found</h5>
                <p className="text-muted">
                  {searchTerm ? 'Try adjusting your search terms' : 'No courses available'}
                </p>
                {(user.role === 'program_leader' || user.role === 'principal_lecturer') && (
                  <button className="btn btn-primary mt-2" onClick={handleAddCourse}>
                    <i className="fas fa-plus me-2"></i>
                    Add Your First Course
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Courses;