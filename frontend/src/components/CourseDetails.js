// src/components/ClassDetails.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useParams, useNavigate } from 'react-router-dom';

function ClassDetails() {
  const { user, apiCall } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const [classData, setClassData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClassDetails();
  }, [id]);

  const fetchClassDetails = async () => {
    try {
      const data = await apiCall(`/classes/${id}`);
      if (data.success) {
        setClassData(data.class);
      }
    } catch (error) {
      console.error('Error fetching class details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="d-flex justify-content-center"><div className="spinner-border"></div></div>;
  }

  if (!classData) {
    return <div className="alert alert-danger">Class not found</div>;
  }

  return (
    <div className="container mt-4">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow">
            <div className="card-header bg-primary text-white">
              <h4 className="mb-0">
                <i className="fas fa-chalkboard-teacher me-2"></i>
                Class Details
              </h4>
            </div>
            <div className="card-body">
              {/* Class details display */}
              <div className="row">
                <div className="col-md-6">
                  <p><strong>Class Code:</strong> {classData.class_code}</p>
                  <p><strong>Class Name:</strong> {classData.class_name}</p>
                  <p><strong>Faculty:</strong> {classData.faculty_name}</p>
                </div>
                <div className="col-md-6">
                  <p><strong>Program:</strong> {classData.program_name}</p>
                  <p><strong>Academic Year:</strong> {classData.academic_year}</p>
                  <p><strong>Semester:</strong> {classData.semester}</p>
                </div>
                <div className="col-12">
                  <p><strong>Total Students:</strong> {classData.total_registered_students}</p>
                  <p><strong>Lecturer:</strong> {classData.lecturer_name || 'Not assigned'}</p>
                  <p><strong>Course:</strong> {classData.course_name ? `${classData.course_code} - ${classData.course_name}` : 'Not assigned'}</p>
                </div>
              </div>
              
              <button className="btn btn-secondary mt-3" onClick={() => navigate('/classes')}>
                Back to Classes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ClassDetails;