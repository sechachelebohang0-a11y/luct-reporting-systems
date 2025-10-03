// src/components/Ratings.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

function Ratings() {
  const { user, apiCall } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReportsWithRatings();
  }, []);

  const fetchReportsWithRatings = async () => {
    try {
      const reportsData = await apiCall('/reports');
      if (reportsData.success) {
        setReports(reportsData.reports);
      }
    } catch (error) {
      console.error('Error fetching reports with ratings:', error);
    } finally {
      setLoading(false);
    }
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

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12">
          <div className="card shadow-sm">
            <div className="card-header bg-white">
              <h5 className="card-title mb-0">
                <i className="fas fa-star text-warning me-2"></i>
                Lecture Ratings & Feedback
              </h5>
            </div>
            <div className="card-body">
              {reports.filter(report => report.ratings && report.ratings.length > 0).length > 0 ? (
                <div className="row">
                  {reports.map(report => (
                    report.ratings && report.ratings.length > 0 && (
                      <div key={report.id} className="col-lg-6 mb-4">
                        <div className="card h-100">
                          <div className="card-header">
                            <h6 className="mb-0">{report.course_name}</h6>
                            <small className="text-muted">{report.class_name} - {new Date(report.date_of_lecture).toLocaleDateString()}</small>
                          </div>
                          <div className="card-body">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                              <div>
                                <strong>Overall Rating:</strong>
                                <div className="d-flex align-items-center mt-1">
                                  <i className="fas fa-star text-warning"></i>
                                  <span className="ms-1 fw-bold">{report.average_rating}/5</span>
                                  <span className="text-muted ms-2">({report.total_ratings} reviews)</span>
                                </div>
                              </div>
                            </div>
                            
                            {report.ratings.map((rating, index) => (
                              <div key={index} className="border-top pt-3 mt-3">
                                <div className="d-flex justify-content-between align-items-start">
                                  <div>
                                    <strong>{rating.rated_by_name}</strong>
                                    <div className="d-flex align-items-center mt-1">
                                      {[...Array(5)].map((_, i) => (
                                        <i 
                                          key={i}
                                          className={`fas fa-star ${i < rating.rating ? 'text-warning' : 'text-muted'}`}
                                        ></i>
                                      ))}
                                      <span className="ms-2 text-muted">({rating.aspect})</span>
                                    </div>
                                    <p className="mt-2 mb-0">{rating.comment}</p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )
                  ))}
                </div>
              ) : (
                <div className="text-center py-5">
                  <i className="fas fa-star fa-4x text-muted mb-3"></i>
                  <h5>No ratings available</h5>
                  <p className="text-muted">Student ratings will appear here once they rate lectures</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Ratings;