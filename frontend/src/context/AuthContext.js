// src/context/AuthContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const API_BASE_URL = 'http://localhost:5000/api';

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const token = localStorage.getItem('luct_token');
        const userData = localStorage.getItem('luct_user');
        
        if (token && userData) {
          // Verify token is still valid
          try {
            const response = await fetch(`${API_BASE_URL}/auth/profile`, {
              headers: {
                'Authorization': `Bearer ${token}`
              }
            });

            if (response.ok) {
              const userInfo = await response.json();
              if (userInfo.success) {
                setUser(userInfo.user);
              } else {
                clearAuthData();
              }
            } else {
              clearAuthData();
            }
          } catch (error) {
            console.error('Token validation error:', error);
            clearAuthData();
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        clearAuthData();
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const clearAuthData = () => {
    localStorage.removeItem('luct_token');
    localStorage.removeItem('luct_user');
    setUser(null);
  };

  const login = async (email, password, role) => {
    try {
      setError('');
      setLoading(true);

      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, role }),
      });

      const data = await response.json();

      if (data.success) {
        // Validate that the user has the selected role
        if (data.user.role !== role) {
          setError(`This account is not registered as a ${role.replace('_', ' ')}. Please select the correct role.`);
          return { 
            success: false, 
            message: `This account is not registered as a ${role.replace('_', ' ')}. Please select the correct role.` 
          };
        }

        localStorage.setItem('luct_token', data.token);
        localStorage.setItem('luct_user', JSON.stringify(data.user));
        setUser(data.user);
        
        return { 
          success: true, 
          message: 'Login successful!',
          user: data.user
        };
      } else {
        setError(data.message || 'Login failed');
        return { 
          success: false, 
          message: data.message || 'Login failed. Please try again.' 
        };
      }
    } catch (error) {
      console.error('Login error:', error);
      const errorMessage = 'Network error. Please check your connection and try again.';
      setError(errorMessage);
      return { 
        success: false, 
        message: errorMessage 
      };
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setError('');
      setLoading(true);

      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const data = await response.json();

      if (data.success) {
        localStorage.setItem('luct_token', data.token);
        localStorage.setItem('luct_user', JSON.stringify(data.user));
        setUser(data.user);
        
        return { 
          success: true, 
          message: 'Registration successful!',
          user: data.user
        };
      } else {
        setError(data.message || 'Registration failed');
        return { 
          success: false, 
          message: data.message || 'Registration failed. Please try again.' 
        };
      }
    } catch (error) {
      console.error('Registration error:', error);
      const errorMessage = 'Network error. Please check your connection and try again.';
      setError(errorMessage);
      return { 
        success: false, 
        message: errorMessage 
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    clearAuthData();
    setError('');
    window.location.href = '/login';
  };

  const getAuthHeader = () => {
    const token = localStorage.getItem('luct_token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  };

  const apiCall = async (endpoint, options = {}) => {
    try {
      const headers = {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
        ...options.headers
      };

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers
      });

      if (response.status === 401) {
        logout();
        throw new Error('Session expired. Please login again.');
      }

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('API call error:', error);
      throw error;
    }
  };

  // Helper function to check if user has specific role
  const hasRole = (requiredRole) => {
    return user && user.role === requiredRole;
  };

  // Helper function to check if user has any of the specified roles
  const hasAnyRole = (requiredRoles) => {
    return user && requiredRoles.includes(user.role);
  };

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    apiCall,
    getAuthHeader,
    hasRole,
    hasAnyRole,
    isAuthenticated: !!user,
    clearError: () => setError('')
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}