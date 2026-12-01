/* global __APP_SESSION_ID__ */
import React, { createContext, useState, useEffect, useContext } from 'react';
import * as authService from '../services/authService';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user profile if token exists
  const loadUser = async () => {
    const token = sessionStorage.getItem('maxxfit_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/profile');
      if (res.data && res.data.success) {
        const u = res.data.user;
        if (u && u.profile) {
          const legacyUnit = u.profile.unitSystem;
          u.profile.heightUnit = u.profile.heightUnit || (legacyUnit === 'imperial' ? 'ft_in' : 'cm');
          u.profile.weightUnit = u.profile.weightUnit || (legacyUnit === 'imperial' ? 'lbs' : 'kg');
        }
        setUser(u);
      } else {
        logout();
      }
    } catch (err) {
      console.error('Failed to load user profile:', err);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Dev Session validation (only in development mode)
    if (import.meta.env.DEV === true) {
      const storedSessionId = sessionStorage.getItem('maxxfit_dev_session_id');
      const currentSessionId = typeof __APP_SESSION_ID__ !== 'undefined' ? __APP_SESSION_ID__ : '';
      
      if (storedSessionId && storedSessionId !== currentSessionId) {
        // Fresh development session: Clear authentication state & token
        sessionStorage.removeItem('maxxfit_token');
      }
      
      if (currentSessionId) {
        sessionStorage.setItem('maxxfit_dev_session_id', currentSessionId);
      }
    }

    // Setup global interceptor for 401 Unauthorized errors
    const interceptor = api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && error.response.status === 401) {
          logout();
        }
        return Promise.reject(error);
      }
    );

    loadUser();

    return () => {
      api.interceptors.response.eject(interceptor);
    };
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await authService.login(email, password);
      sessionStorage.setItem('maxxfit_token', data.token);
      try {
        localStorage.removeItem('maxxfit_active_conv_id');
      } catch (e) {}
      await loadUser();
      return data;
    } catch (err) {
      setLoading(false);
      throw err; // rethrow full error so caller can inspect err.response.data
    }
  };

  const register = async (email, password) => {
    setLoading(true);
    try {
      const data = await authService.register(email, password);
      // No token returned until email is verified — just return the response
      setLoading(false);
      return data;
    } catch (err) {
      setLoading(false);
      throw err.response?.data?.error || (err.request && !err.response ? 'Unable to reach the server. Please make sure the backend is running.' : 'Registration failed');
    }
  };

  const loginWithGoogle = async (idToken) => {
    setLoading(true);
    try {
      const data = await authService.googleAuth(idToken);
      sessionStorage.setItem('maxxfit_token', data.token);
      try {
        localStorage.removeItem('maxxfit_active_conv_id');
      } catch (e) {}
      await loadUser();
      return data;
    } catch (err) {
      setLoading(false);
      throw err.response?.data?.error || (err.request && !err.response ? 'Unable to reach the server. Please make sure the backend is running.' : 'Google sign-in failed');
    }
  };

  const logout = () => {
    sessionStorage.removeItem('maxxfit_token');
    try {
      localStorage.removeItem('maxxfit_active_conv_id');
    } catch (e) {}
    setUser(null);
    setLoading(false);
  };

  const updateProfileState = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, logout, updateProfileState, reloadUser: loadUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
