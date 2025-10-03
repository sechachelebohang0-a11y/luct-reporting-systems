// src/components/ReportForm.js - UPDATED WITH PROPER TIME HANDLING
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

function ReportForm() {
  const { user, apiCall } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  
  const [formData, setFormData] = useState({
    faculty_id: 1,
    class_id: '',
    course_id: '',
    lecturer_id: user.id,
    week_of_reporting: '',
    date_of_lecture: '',
    actual_students_present: '',
    total_registered_students: '',
    venue: '',
    scheduled_lecture_time: '', // Now stores time in HH:MM format
    topic_taught: '',
    learning_outcomes: '',
    lecturer_recommendations: ''
  });

  useEffect(() => {
    fetchFormData();
  }, []);

  const fetchFormData = async () => {
    try {
      const [coursesData, classesData] = await Promise.all([
        apiCall('/courses'),
        apiCall('/classes')
      ]);

      if (coursesData.success) setCourses(coursesData.courses);
      if (classesData.success) setClasses(classesData.classes);

    } catch (error) {
      console.error('Error fetching form data:', error);
      alert('Error loading form data: ' + error.message);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleCourseChange = (e) => {
    const courseId = e.target.value;
    setFormData({
      ...formData,
      course_id: courseId
    });
  };

  const handleClassChange = (e) => {
    const classId = e.target.value;
    const selectedClass = classes.find(c => c.id == classId);
    
    if (selectedClass) {
      setFormData({
        ...formData,
        class_id: classId,
        total_registered_students: selectedClass.total_registered_students || ''
      });
    } else {
      setFormData({
        ...formData,
        class_id: classId
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      console.log('Submitting report:', formData);
      
      const response = await apiCall('/reports', {
        method: 'POST',
        body: JSON.stringify({
          ...formData,
          // Convert time to proper format if needed
          scheduled_lecture_time: formData.scheduled_lecture_time || '09:00:00'
        })
      });

      if (response.success) {
        alert('✅ Report submitted successfully!');
        navigate('/reports');
      } else {
        alert('❌ Error: ' + response.message);
      }
    } catch (error) {
      console.error('Submission error:', error);
      alert('❌ Error submitting report: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getSelectedClass = () => {
    return classes.find(c => c.id == formData.class_id);
  };

  return (
    <div className="container mt-4">
      <div className="row justify-content-center">
        <div className="col-lg-10">
          <div className="card shadow">
            <div className="card-header bg-primary text-white">
              <h4 className="mb-0">
                <i className="fas fa-file-alt me-2"></i>
                New Lecture Report
              </h4>
            </div>
            <div className="card-body p-4">
              <form onSubmit={handleSubmit}>
                <div className="row">
                  {/* Class Selection */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Class *</label>
                    <select 
                      className="form-select"
                      value={formData.class_id}
                      onChange={handleClassChange}
                      required
                    >
                      <option value="">Select Class</option>
                      {classes.map(cls => (
                        <option key={cls.id} value={cls.id}>
                          {cls.class_name} 
                        </option>
                      ))}
                    </select>
                    {getSelectedClass() && (
                      <small className="text-muted">
                        Total Registered: {getSelectedClass().total_registered_students} students
                      </small>
                    )}
                  </div>

                  {/* Course Selection */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Course *</label>
                    <select 
                      className="form-select"
                      value={formData.course_id}
                      onChange={handleCourseChange}
                      required
                    >
                      <option value="">Select Course</option>
                      {courses.map(course => (
                        <option key={course.id} value={course.id}>
                          {course.course_code} - {course.course_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Week of Reporting */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Week of Reporting *</label>
                    <input
                      type="text"
                      className="form-control"
                      name="week_of_reporting"
                      value={formData.week_of_reporting}
                      onChange={handleChange}
                      placeholder="e.g., Week 5, Semester 1 2024"
                      required
                    />
                  </div>

                  {/* Date of Lecture */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Date of Lecture *</label>
                    <input
                      type="date"
                      className="form-control"
                      name="date_of_lecture"
                      value={formData.date_of_lecture}
                      onChange={handleChange}
                      max={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>

                  {/* Student Numbers */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Actual Students Present *</label>
                    <input
                      type="number"
                      className="form-control"
                      name="actual_students_present"
                      value={formData.actual_students_present}
                      onChange={handleChange}
                      min="0"
                      max={formData.total_registered_students || 100}
                      required
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Total Registered Students *</label>
                    <input
                      type="number"
                      className="form-control"
                      name="total_registered_students"
                      value={formData.total_registered_students}
                      onChange={handleChange}
                      min="1"
                      max="200"
                      required
                    />
                  </div>

                  {/* Venue */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Venue *</label>
                    <input
                      type="text"
                      className="form-control"
                      name="venue"
                      value={formData.venue}
                      onChange={handleChange}
                      placeholder="e.g., Room 101, Computer Lab 2"
                      required
                    />
                  </div>

                  {/* Scheduled Lecture Time - FIXED */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Scheduled Lecture Start Time *</label>
                    <input
                      type="time"
                      className="form-control"
                      name="scheduled_lecture_time"
                      value={formData.scheduled_lecture_time}
                      onChange={handleChange}
                      required
                    />
                    <small className="text-muted">Select the lecture start time</small>
                  </div>

                  {/* Lecturer Info (Read-only) */}
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Lecturer</label>
                    <input
                      type="text"
                      className="form-control"
                      value={user.name}
                      readOnly
                      disabled
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Faculty</label>
                    <input
                      type="text"
                      className="form-control"
                      value={user.faculty || 'Faculty of Computing'}
                      readOnly
                      disabled
                    />
                  </div>

                  {/* Topic Taught */}
                  <div className="col-12 mb-3">
                    <label className="form-label fw-semibold">Topic Taught *</label>
                    <textarea
                      className="form-control"
                      name="topic_taught"
                      value={formData.topic_taught}
                      onChange={handleChange}
                      rows="3"
                      placeholder="Describe the main topics covered in this lecture..."
                      required
                    />
                  </div>

                  {/* Learning Outcomes */}
                  <div className="col-12 mb-3">
                    <label className="form-label fw-semibold">Learning Outcomes *</label>
                    <textarea
                      className="form-control"
                      name="learning_outcomes"
                      value={formData.learning_outcomes}
                      onChange={handleChange}
                      rows="3"
                      placeholder="What should students be able to do after this lecture?..."
                      required
                    />
                  </div>

                  {/* Lecturer Recommendations */}
                  <div className="col-12 mb-4">
                    <label className="form-label fw-semibold">Lecturer's Recommendations</label>
                    <textarea
                      className="form-control"
                      name="lecturer_recommendations"
                      value={formData.lecturer_recommendations}
                      onChange={handleChange}
                      rows="3"
                      placeholder="Any recommendations for improvement or follow-up actions..."
                    />
                  </div>
                </div>

                {/* Submit Buttons */}
                <div className="d-grid gap-2 d-md-flex justify-content-md-end">
                  <button 
                    type="button" 
                    className="btn btn-secondary me-md-2"
                    onClick={() => navigate('/reports')}
                    disabled={loading}
                  >
                    <i className="fas fa-times me-2"></i>
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-paper-plane me-2"></i>
                        Submit Report
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReportForm;