import React, { createContext, useState, useEffect } from 'react';
import { api } from '../utils/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const checkUser = async () => {
      const token = localStorage.getItem('quiz_token');
      if (token) {
        try {
          const profile = await api.get('/auth/me');
          setUser(profile);
        } catch (err) {
          console.error('Initial auth check failed:', err);
          localStorage.removeItem('quiz_token');
          setUser(null);
        }
      }
      setLoading(false);
    };

    checkUser();
  }, []);

  const login = async (emailOrUsername, password) => {
    setError(null);
    try {
      const response = await api.post('/auth/login', { emailOrUsername, password });
      localStorage.setItem('quiz_token', response.token);
      setUser(response.user);
      return response.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const register = async (username, email, password) => {
    setError(null);
    try {
      const response = await api.post('/auth/register', { username, email, password });
      localStorage.setItem('quiz_token', response.token);
      setUser(response.user);
      return response.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const guestLogin = async (nickname) => {
    setError(null);
    try {
      const response = await api.post('/auth/guest', { nickname });
      localStorage.setItem('quiz_token', response.token);
      setUser(response.user);
      return response.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem('quiz_token');
    setUser(null);
  };

  const value = {
    user,
    loading,
    error,
    login,
    register,
    guestLogin,
    logout,
    setError
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
