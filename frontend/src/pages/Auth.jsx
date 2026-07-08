import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationError, setValidationError] = useState('');

  const { login, register, error, setError, user } = useContext(AuthContext);
  const navigate = useNavigate();

  // Redirect if already logged in
  const queryParams = new URLSearchParams(window.location.search);
  const redirectTo = queryParams.get('redirect') || '/';

  useEffect(() => {
    if (user) {
      navigate(redirectTo);
    }
  }, [user, navigate, redirectTo]);

  // Reset errors on toggle
  const toggleMode = () => {
    setIsLogin(!isLogin);
    setValidationError('');
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    setError(null);

    // Frontend validations
    if (isLogin) {
      if (!email || !password) {
        setValidationError('All fields are required');
        return;
      }
    } else {
      if (!username || !email || !password || !confirmPassword) {
        setValidationError('All fields are required');
        return;
      }
      if (username.length < 3) {
        setValidationError('Username must be at least 3 characters');
        return;
      }
      if (password.length < 6) {
        setValidationError('Password must be at least 6 characters');
        return;
      }
      if (password !== confirmPassword) {
        setValidationError('Passwords do not match');
        return;
      }
    }

    try {
      if (isLogin) {
        await login(email, password); // email parameter can act as username or email
      } else {
        await register(username, email, password);
      }
      navigate(redirectTo);
    } catch (err) {
      // Handled in Context
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '70vh' }}>
      <div className="glass-card" style={{ width: '100%', maxWidth: '450px' }}>
        <h2 style={{ fontSize: '2rem', textAlign: 'center', marginBottom: '2rem', fontFamily: 'var(--font-heading)' }}>
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h2>

        {validationError && (
          <div style={{ backgroundColor: 'var(--danger-glow)', border: '1px solid var(--danger)', color: '#fda4af', padding: '0.8rem 1.2rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            {validationError}
          </div>
        )}

        {error && (
          <div style={{ backgroundColor: 'var(--danger-glow)', border: '1px solid var(--danger)', color: '#fda4af', padding: '0.8rem 1.2rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label className="form-label">Username</label>
              <input
                type="text"
                className="form-control"
                placeholder="Choose a username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">{isLogin ? 'Username or Email' : 'Email Address'}</label>
            <input
              type="text"
              className="form-control"
              placeholder={isLogin ? "Enter email or username" : "Enter email"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {!isLogin && (
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem', padding: '0.9rem' }}>
            {isLogin ? 'Sign In' : 'Sign Up'}
          </button>
        </form>

        <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.9rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button
              onClick={toggleMode}
              style={{ background: 'none', border: 'none', color: '#a5b4fc', cursor: 'pointer', fontWeight: '600', textDecoration: 'underline' }}
            >
              {isLogin ? 'Sign Up' : 'Sign In'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Auth;
