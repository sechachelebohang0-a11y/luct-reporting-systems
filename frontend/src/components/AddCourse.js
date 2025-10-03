// src/components/AddCourse.js - UPDATED (with program_name)
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

function AddCourse() {
  const { user, apiCall } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [faculties, setFaculties] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  
  const [formData, setFormData] = useState({
    course_code: '',
    course_name: '',
    course_description: '',
    credits: '',
    semester: '',
    program_name: '',
    faculty_id: '',
    program_leader_id: user.id
  });

  useEffect(() => {
    fetchFormData();
  }, []);

  const fetchFormData = async () => {
    try {
      const [facultiesData, lecturersData] = await Promise.all([
        apiCall('/faculties'),
        apiCall('/users?role=lecturer')
      ]);

      if (facultiesData.success) setFaculties(facultiesData.faculties);
      if (lecturersData.success) setLecturers(lecturersData.users);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      console.log('Submitting course:', formData);
      
      const response = await apiCall('/courses', {
        method: 'POST',
        body: JSON.stringify(formData)
      });

      if (response.success) {
        alert('✅ Course created successfully!');
        navigate('/courses');
      } else {
        alert('❌ Error: ' + response.message);
      }
    } catch (error) {
      console.error('Submission error:', error);
      alert('❌ Error creating course: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-4">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow">
            <div className="card-header bg-primary text-white">
              <h4 className="mb-0">
                <i className="fas fa-plus me-2"></i>
                Add New Course
              </h4>
            </div>
            <div className="card-body p-4">
              <form onSubmit={handleSubmit}>
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Course Code *</label>
                    <input
                      type="text"
                      className="form-control"
                      name="course_code"
                      value={formData.course_code}
                      onChange={handleChange}
                      placeholder="e.g., CS101"
                      required
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Course Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      name="course_name"
                      value={formData.course_name}
                      onChange={handleChange}
                      placeholder="e.g., Introduction to Computer Science"
                      required
                    />
                  </div>

                  <div className="col-12 mb-3">
                    <label className="form-label fw-semibold">Course Description</label>
                    <textarea
                      className="form-control"
                      name="course_description"
                      value={formData.course_description}
                      onChange={handleChange}
                      rows="3"
                      placeholder="Describe the course content, objectives, and learning outcomes..."
                    ></textarea>
                  </div>

                  <div className="col-md-4 mb-3">
                    <label className="form-label fw-semibold">Credits</label>
                    <input
                      type="number"
                      className="form-control"
                      name="credits"
                      value={formData.credits}
                      onChange={handleChange}
                      min="1"
                      max="10"
                      placeholder="e.g., 3"
                    />
                  </div>

                  <div className="col-md-4 mb-3">
                    <label className="form-label fw-semibold">Semester</label>
                    <select 
                      className="form-select"
                      name="semester"
                      value={formData.semester}
                      onChange={handleChange}
                    >
                      <option value="">Select Semester</option>
                      <option value="1">Semester 1</option>
                      <option value="2">Semester 2</option>
                      <option value="3">Semester 3</option>
                    </select>
                  </div>

                  <div className="col-md-4 mb-3">
                    <label className="form-label fw-semibold">Program Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      name="program_name"
                      value={formData.program_name}
                      onChange={handleChange}
                      placeholder="e.g., Bachelor of Computer Science"
                      required
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Faculty *</label>
                    <select 
                      className="form-select"
                      name="faculty_id"
                      value={formData.faculty_id}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select Faculty</option>
                      {faculties.map(faculty => (
                        <option key={faculty.id} value={faculty.id}>
                          {faculty.faculty_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Program Leader</label>
                    <input
                      type="text"
                      className="form-control"
                      value={user.name}
                      readOnly
                      disabled
                    />
                    <small className="text-muted">You are the program leader for this course</small>
                  </div>
                </div>

                <div className="d-grid gap-2 d-md-flex justify-content-md-end mt-4">
                  <button 
                    type="button" 
                    className="btn btn-secondary me-md-2"
                    onClick={() => navigate('/courses')}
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
                        Creating...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-plus me-2"></i>
                        Create Course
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

export default AddCourse;