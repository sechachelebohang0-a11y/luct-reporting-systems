// src/components/Login.js
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

function Login() {
  const [step, setStep] = useState('role'); // 'role' or 'credentials'
  const [selectedRole, setSelectedRole] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const roles = [
    {
      value: 'student',
      label: 'Student',
      icon: 'fas fa-user-graduate',
      description: 'Access courses, view schedule, and rate lectures'
    },
    {
      value: 'lecturer',
      label: 'Lecturer',
      icon: 'fas fa-chalkboard-teacher',
      description: 'Submit reports and manage classes'
    },
    {
      value: 'principal_lecturer',
      label: 'Principal Lecturer',
      icon: 'fas fa-user-tie',
      description: 'Review reports and oversee faculty operations'
    },
    {
      value: 'program_leader',
      label: 'Program Leader',
      icon: 'fas fa-tasks',
      description: 'Manage program curriculum and courses'
    }
  ];

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setStep('credentials');
    setError('');
  };

  const handleBackToRoleSelection = () => {
    setStep('role');
    setSelectedRole('');
    setError('');
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(formData.email, formData.password, selectedRole);
    
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.message);
    }
    
    setLoading(false);
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="card shadow">
            <div className="card-body p-4">
              {/* Header */}
              <div className="text-center mb-4">
                <h3 className="card-title">
                  {step === 'role' ? 'Select Your Role' : `${selectedRole.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')} Login`}
                </h3>
                <p className="text-muted">
                  {step === 'role' 
                    ? 'Choose your role to continue to login' 
                    : 'Enter your credentials to access your account'
                  }
                </p>
              </div>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              {/* Role Selection Step */}
              {step === 'role' && (
                <div className="row g-3">
                  {roles.map((role) => (
                    <div key={role.value} className="col-md-6">
                      <div 
                        className="card h-100 border hover-lift cursor-pointer"
                        onClick={() => handleRoleSelect(role.value)}
                        style={{ transition: 'all 0.2s' }}
                      >
                        <div className="card-body text-center p-4">
                          <div className="bg-primary bg-opacity-10 rounded-circle p-3 mb-3 d-inline-flex align-items-center justify-content-center" 
                               style={{width: '80px', height: '80px'}}>
                            <i className={`${role.icon} fa-2x text-primary`}></i>
                          </div>
                          <h5 className="fw-bold mb-2">{role.label}</h5>
                          <p className="text-muted small">{role.description}</p>
                          <div className="mt-3">
                            <span className="badge bg-primary">Select Role</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Credentials Step */}
              {step === 'credentials' && (
                <>
                  {/* Back Button */}
                  <div className="mb-4">
                    <button 
                      type="button" 
                      className="btn btn-outline-secondary btn-sm"
                      onClick={handleBackToRoleSelection}
                    >
                      <i className="fas fa-arrow-left me-2"></i>
                      Back to Role Selection
                    </button>
                  </div>

                  {/* Role Indicator */}
                  <div className="alert alert-info d-flex align-items-center mb-4">
                    <i className={`${roles.find(r => r.value === selectedRole)?.icon} me-2 fa-lg`}></i>
                    <div>
                      <strong>Logging in as: </strong>
                      {selectedRole.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                    </div>
                  </div>

                  <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                      <label htmlFor="email" className="form-label">Email</label>
                      <input
                        type="email"
                        className="form-control"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        autoFocus
                      />
                    </div>

                    <div className="mb-3">
                      <label htmlFor="password" className="form-label">Password</label>
                      <input
                        type="password"
                        className="form-control"
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <button 
                      type="submit" 
                      className="btn btn-primary w-100" 
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          Logging in...
                        </>
                      ) : (
                        'Login'
                      )}
                    </button>
                  </form>
                </>
              )}

              {/* Footer Message */}
              <div className="text-center mt-4">
                <small className="text-muted">
                  {step === 'role' 
                    ? 'Select your role to proceed with login' 
                    : 'Ensure you have the correct role selected for your account'
                  }
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;