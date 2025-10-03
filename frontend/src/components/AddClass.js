import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

function AddClass() {
  const { user, apiCall } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [faculties, setFaculties] = useState([]);
  const [courses, setCourses] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  
  const [formData, setFormData] = useState({
    class_code: '',
    class_name: '',
    faculty_id: '',
    program_name: '',
    academic_year: new Date().getFullYear().toString(),
    semester: '1',
    total_registered_students: '',
    course_id: '',
    lecturer_id: ''
  });

  useEffect(() => {
    fetchFormData();
  }, []);

  const fetchFormData = async () => {
    try {
      const [facultiesData, coursesData, lecturersData] = await Promise.all([
        apiCall('/faculties'),
        apiCall('/courses'),
        apiCall('/users?role=lecturer')
      ]);

      if (facultiesData.success) setFaculties(facultiesData.faculties);
      if (coursesData.success) setCourses(coursesData.courses);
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
      console.log('Submitting class:', formData);
      
      const response = await apiCall('/classes', {
        method: 'POST',
        body: JSON.stringify(formData)
      });

      if (response.success) {
        alert('✅ Class created successfully!');
        navigate('/classes');
      } else {
        alert('❌ Error: ' + response.message);
      }
    } catch (error) {
      console.error('Submission error:', error);
      alert('❌ Error creating class: ' + error.message);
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
                Add New Class
              </h4>
            </div>
            <div className="card-body p-4">
              <form onSubmit={handleSubmit}>
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Class Code *</label>
                    <input
                      type="text"
                      className="form-control"
                      name="class_code"
                      value={formData.class_code}
                      onChange={handleChange}
                      placeholder="e.g., CS101-A"
                      required
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Class Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      name="class_name"
                      value={formData.class_name}
                      onChange={handleChange}
                      placeholder="e.g., Computer Science 101 - Section A"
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
                    <label className="form-label fw-semibold">Academic Year *</label>
                    <input
                      type="text"
                      className="form-control"
                      name="academic_year"
                      value={formData.academic_year}
                      onChange={handleChange}
                      placeholder="e.g., 2024"
                      required
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Semester *</label>
                    <select 
                      className="form-select"
                      name="semester"
                      value={formData.semester}
                      onChange={handleChange}
                      required
                    >
                      <option value="1">Semester 1</option>
                      <option value="2">Semester 2</option>
                      <option value="3">Semester 3</option>
                    </select>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Total Students *</label>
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

                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Course</label>
                    <select 
                      className="form-select"
                      name="course_id"
                      value={formData.course_id}
                      onChange={handleChange}
                    >
                      <option value="">Select Course (Optional)</option>
                      {courses.map(course => (
                        <option key={course.id} value={course.id}>
                          {course.course_code} - {course.course_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Assign Lecturer</label>
                    <select 
                      className="form-select"
                      name="lecturer_id"
                      value={formData.lecturer_id}
                      onChange={handleChange}
                    >
                      <option value="">Select Lecturer (Optional)</option>
                      {lecturers.map(lecturer => (
                        <option key={lecturer.id} value={lecturer.id}>
                          {lecturer.name} ({lecturer.email})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="d-grid gap-2 d-md-flex justify-content-md-end mt-4">
                  <button 
                    type="button" 
                    className="btn btn-secondary me-md-2"
                    onClick={() => navigate('/classes')}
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
                        Create Class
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

export default AddClass;