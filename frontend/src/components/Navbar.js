import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const handleLogout = () => {
    logout();
  };

  const getNavLinks = () => {
    if (!user) {
      return (
        <>
          <li className="nav-item">
            <Link className={`nav-link ${location.pathname === '/login' ? 'active' : ''}`} to="/login">
              Login
            </Link>
          </li>
          <li className="nav-item">
            <Link className={`nav-link ${location.pathname === '/register' ? 'active' : ''}`} to="/register">
              Register
            </Link>
          </li>
        </>
      );
    }

    const commonLinks = [
      { path: '/dashboard', label: 'Dashboard' },
      { path: '/reports', label: 'Reports' },
      { path: '/classes', label: 'Classes' },
    ];

    if (user.role === 'program_leader' || user.role === 'principal_lecturer') {
      commonLinks.splice(2, 0, { path: '/courses', label: 'Courses' });
    }

    if (user.role === 'lecturer') {
      commonLinks.splice(1, 0, { path: '/report-form', label: 'New Report' });
    }

    return (
      <>
        {commonLinks.map(link => (
          <li key={link.path} className="nav-item">
            <Link className={`nav-link ${location.pathname === link.path ? 'active' : ''}`} to={link.path}>
              {link.label}
            </Link>
          </li>
        ))}
        <li className="nav-item dropdown">
          <a className="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">
            {user.name} ({user.role})
          </a>
          <ul className="dropdown-menu">
            <li><button className="dropdown-item" onClick={handleLogout}>Logout</button></li>
          </ul>
        </li>
      </>
    );
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/">
          <i className="fas fa-graduation-cap me-2"></i>
          LUCT Reporting
        </Link>
        
        <button 
          className="navbar-toggler" 
          type="button" 
          data-bs-toggle="collapse" 
          data-bs-target="#navbarNav"
        >
          <span className="navbar-toggler-icon"></span>
        </button>
        
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav ms-auto">
            {getNavLinks()}
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;