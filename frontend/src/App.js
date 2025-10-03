// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import Reports from './components/Reports';
import Courses from './components/Courses';
import Classes from './components/Classes';
import ReportForm from './components/ReportForm';
import Ratings from './components/Ratings'; // Add Ratings component import
import RateLecture from './components/RateLecture';
import Monitoring from './components/Monitoring';
import { AuthProvider, useAuth } from './context/AuthContext';
import './App.css';
import AddClass from './components/AddClass';
import AddCourse from './components/AddCourse';
import AssignLecturer from './components/AssignLecturer';
import ClassDetails from './components/ClassDetails';
import CourseDetails from './components/CourseDetails';

// API Base URL - points to your backend
export const API_BASE_URL = 'http://localhost:5000/api';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
              <Route path="/courses" element={<ProtectedRoute><Courses /></ProtectedRoute>} />
              <Route path="/classes" element={<ProtectedRoute><Classes /></ProtectedRoute>} />
              <Route path="/report-form" element={<ProtectedRoute><ReportForm /></ProtectedRoute>} />
              <Route path="/ratings" element={<ProtectedRoute><Ratings /></ProtectedRoute>} /> {/* Add Ratings route */}
              <Route path="/rate-lecture/:reportId" element={<ProtectedRoute><RateLecture /></ProtectedRoute>} />
              <Route path="/monitoring" element={<ProtectedRoute><Monitoring /></ProtectedRoute>} />
              <Route path="/add-class" element={<ProtectedRoute><AddClass /></ProtectedRoute>} />
              <Route path="/add-course" element={<ProtectedRoute><AddCourse /></ProtectedRoute>} />
              <Route path="/assign-lecturer/:classId" element={<ProtectedRoute><AssignLecturer /></ProtectedRoute>} />
              <Route path="/class-details/:id" element={<ProtectedRoute><ClassDetails /></ProtectedRoute>} />
              <Route path="/course-details/:id" element={<ProtectedRoute><CourseDetails /></ProtectedRoute>} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
}

function HomePage() {
  const { user } = useAuth();
  
  if (user) {
    return <Navigate to="/dashboard" />;
  }

  const systemFeatures = [
    {
      title: 'Lecture Reporting',
      description: 'Submit detailed lecture reports with comprehensive session documentation and analytics',
      icon: 'fas fa-file-alt',
      color: 'primary',
      status: 'active'
    },
    {
      title: 'Attendance Tracking',
      description: 'Real-time attendance monitoring with automated tracking and comprehensive reporting',
      icon: 'fas fa-user-check',
      color: 'success',
      status: 'active'
    },
    {
      title: 'Course Management',
      description: 'Complete course administration including curriculum planning and materials management',
      icon: 'fas fa-book-open',
      color: 'info',
      status: 'active'
    },
    {
      title: 'Real-time Monitoring',
      description: 'Live dashboard with instant updates and real-time academic activity insights',
      icon: 'fas fa-chart-line',
      color: 'warning',
      status: 'active'
    },
    {
      title: 'Role-based Access',
      description: 'Secure multi-level access control with customized permissions for all users',
      icon: 'fas fa-users-cog',
      color: 'danger',
      status: 'active'
    }
  ];

  return (
    <div className="min-vh-100 bg-light">
      {/* Hero Section */}
      <section className="hero-section bg-primary text-white">
        <div className="container">
          <div className="row align-items-center min-vh-100">
            <div className="col-lg-6">
              <h1 className="display-4 fw-bold mb-4">
                LUCT Faculty Reporting System
              </h1>
              <p className="lead mb-5 fs-5">
                Streamline your academic reporting process with our comprehensive faculty management system. 
                Track lectures, monitor attendance, and generate detailed reports effortlessly.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <a href="/login" className="btn btn-light btn-lg px-4 py-3 fw-semibold">
                  <i className="fas fa-chalkboard-teacher me-2"></i>
                  Faculty Login
                </a>
                <a href="/register" className="btn btn-outline-light btn-lg px-4 py-3 fw-semibold">
                  <i className="fas fa-user-graduate me-2"></i>
                  Student Register
                </a>
              </div>
            </div>
            <div className="col-lg-6 text-center">
              <div className="hero-image mt-5 mt-lg-0">
                <div className="position-relative">
                  <div className="bg-white bg-opacity-10 rounded-circle p-5 d-inline-block">
                    <i className="fas fa-chart-line fa-8x text-white opacity-75"></i>
                  </div>
                  <div className="position-absolute top-0 start-100 translate-middle">
                    <div className="bg-warning rounded-circle p-3 shadow">
                      <i className="fas fa-user-check fa-2x text-dark"></i>
                    </div>
                  </div>
                  <div className="position-absolute bottom-0 end-0 translate-middle-y">
                    <div className="bg-success rounded-circle p-3 shadow">
                      <i className="fas fa-file-alt fa-2x text-white"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-5 bg-white">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-8 text-center mb-5">
              <h2 className="display-5 fw-bold text-primary mb-3">
                System Features
              </h2>
              <p className="lead text-muted">
                Comprehensive tools designed to enhance academic management and reporting efficiency
              </p>
            </div>
          </div>
          
          <div className="row g-4">
            {systemFeatures.map((feature, index) => (
              <div key={index} className="col-lg-4 col-md-6">
                <div className={`card border-${feature.color} border-2 shadow-lg h-100 feature-card-home`}>
                  <div className="card-body text-center p-4">
                    <div className={`feature-icon bg-${feature.color} bg-opacity-10 rounded-circle p-4 mb-3 d-inline-flex align-items-center justify-content-center`}>
                      <i className={`${feature.icon} fa-3x text-${feature.color}`}></i>
                    </div>
                    <h5 className="fw-bold mb-3 text-dark">{feature.title}</h5>
                    <p className="text-muted mb-4">
                      {feature.description}
                    </p>
                    <div className={`badge bg-${feature.color} text-white rounded-pill px-3 py-2`}>
                      <i className="fas fa-check me-1"></i>
                      Active
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {/* Additional CTA Card */}
            <div className="col-lg-4 col-md-6">
              <div className="card border-0 bg-primary text-white h-100">
                <div className="card-body text-center p-4 d-flex flex-column justify-content-center">
                  <h5 className="fw-bold mb-3">Ready to Get Started?</h5>
                  <p className="mb-4 opacity-90">
                    Join hundreds of faculty members and students already using our platform
                  </p>
                  <div className="d-grid gap-2">
                    <a href="/register" className="btn btn-light btn-lg fw-semibold">
                      Get Started Today
                    </a>
                    <a href="/login" className="btn btn-outline-light btn-lg">
                      Existing User
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-dark text-white py-4">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-md-6">
              <h5 className="fw-bold mb-0">
                <i className="fas fa-graduation-cap me-2"></i>
                LUCT Reporting System
              </h5>
            </div>
            <div className="col-md-6 text-md-end">
              <p className="mb-0 text-muted">
                &copy; 2024 LUCT Faculty Reporting. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;