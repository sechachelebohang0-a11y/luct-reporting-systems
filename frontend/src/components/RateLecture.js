// src/components/RateLecture.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useParams, useNavigate, Link } from 'react-router-dom';

function RateLecture() {
  const { user, apiCall } = useAuth();
  const { reportId } = useParams();
  const navigate = useNavigate();
  
  const [report, setReport] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchReportDetails();
  }, [reportId]);

  const fetchReportDetails = async () => {
    try {
      const reportsData = await apiCall('/reports');
      if (reportsData.success) {
        const foundReport = reportsData.reports.find(r => r.id == reportId);
        setReport(foundReport);
      }
    } catch (error) {
      console.error('Error fetching report:', error);
      setError('Failed to load lecture details');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    
    if (rating === 0) {
      setError('Please select a rating');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const result = await apiCall(`/reports/${reportId}/rate`, {
        method: 'POST',
        body: JSON.stringify({
          student_id: user.id,
          rating: rating,
          comment: comment,
          aspect: 'overall'
        })
      });

      if (result.success) {
        alert('Rating submitted successfully!');
        navigate('/ratings');
      } else {
        setError(result.message || 'Failed to submit rating');
      }
    } catch (error) {
      setError('Failed to submit rating: ' + error.message);
    } finally {
      setSubmitting(false);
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

  if (!report) {
    return (
      <div className="container mt-4">
        <div className="alert alert-danger">Lecture not found</div>
        <Link to="/reports" className="btn btn-primary">Back to Reports</Link>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card shadow-sm">
            <div className="card-header bg-primary text-white">
              <h5 className="card-title mb-0">
                <i className="fas fa-star me-2"></i>
                Rate Lecture
              </h5>
            </div>
            <div className="card-body">
              {/* Lecture Info */}
              <div className="mb-4 p-3 bg-light rounded">
                <h6>{report.course_name} ({report.course_code})</h6>
                <p className="mb-1"><strong>Date:</strong> {new Date(report.date_of_lecture).toLocaleDateString()}</p>
                <p className="mb-1"><strong>Class:</strong> {report.class_name}</p>
                <p className="mb-1"><strong>Topic:</strong> {report.topic_taught}</p>
                <p className="mb-0"><strong>Lecturer:</strong> {report.lecturer_name}</p>
              </div>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmitRating}>
                {/* Star Rating */}
                <div className="mb-4">
                  <label className="form-label fw-bold">How would you rate this lecture?</label>
                  <div className="star-rating">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`btn btn-link p-1 ${star <= rating ? 'text-warning' : 'text-muted'}`}
                        onClick={() => setRating(star)}
                      >
                        <i className="fas fa-star fa-2x"></i>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2">
                    <small className="text-muted">
                      {rating === 0 ? 'Select a rating' : 
                       rating === 1 ? 'Poor' :
                       rating === 2 ? 'Fair' :
                       rating === 3 ? 'Good' :
                       rating === 4 ? 'Very Good' : 'Excellent'}
                    </small>
                  </div>
                </div>

                {/* Comment */}
                <div className="mb-4">
                  <label htmlFor="comment" className="form-label fw-bold">
                    Your Feedback (Optional)
                  </label>
                  <textarea
                    className="form-control"
                    id="comment"
                    rows="4"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your thoughts about this lecture..."
                  ></textarea>
                </div>

                {/* Submit Button */}
                <div className="d-grid gap-2">
                  <button 
                    type="submit" 
                    className="btn btn-warning btn-lg"
                    disabled={submitting || rating === 0}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-paper-plane me-2"></i>
                        Submit Rating
                      </>
                    )}
                  </button>
                  <button 
                    type="button" 
                    className="btn btn-outline-secondary"
                    onClick={() => navigate('/reports')}
                  >
                    Cancel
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

export default RateLecture;