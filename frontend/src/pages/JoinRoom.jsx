import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { api } from '../utils/api';

const JoinRoom = () => {
  const { code: urlCode } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading, guestLogin } = useContext(AuthContext);

  const [code, setCode] = useState(urlCode || '');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState(null);
  const [isJoining, setIsJoining] = useState(false);

  // Auto-submit join request if code is in the URL and user is logged in
  useEffect(() => {
    if (user && urlCode && urlCode.length === 6) {
      handleJoinRoom(null, urlCode);
    }
  }, [user, urlCode]);

  const handleJoinRoom = async (e, directCode) => {
    if (e) e.preventDefault();
    setError(null);

    const joinCode = (directCode || code).trim();
    if (!joinCode || joinCode.length !== 6) {
      setError('Please enter a valid 6-digit code.');
      return;
    }

    // Require nickname for guests
    if (!user && (!nickname || nickname.trim().length < 2)) {
      setError('Please enter a nickname (at least 2 characters) to join.');
      return;
    }

    setIsJoining(true);
    try {
      // 1. If not logged in, authenticate as guest first
      if (!user) {
        await guestLogin(nickname);
      }

      // 2. Get the session details to verify it exists and get ID
      const session = await api.get(`/sessions/code/${joinCode}`);
      
      // 3. Call backend join endpoint
      await api.post(`/sessions/${session._id}/join`, {});

      // 4. Redirect to the student lobby room
      navigate(`/session/lobby/${session._id}`);
    } catch (err) {
      console.error('Join room error:', err);
      setError(err.message || 'Lobby not found. Please verify the code.');
    } finally {
      setIsJoining(false);
    }
  };

  if (authLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 0' }}>
        <h3 style={{ color: 'var(--text-muted)' }}>Checking authentication status...</h3>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <div className="glass-card" style={{ width: '100%', maxWidth: '460px', textAlign: 'center' }}>
        
        {/* Visual Badge */}
        <div style={{ display: 'inline-flex', padding: '0.75rem', borderRadius: '50%', backgroundColor: 'var(--primary-glow)', color: 'var(--primary)', marginBottom: '1.25rem' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </div>

        <h2 style={{ fontSize: '2rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--text-bold)' }}>
          Join Live Quiz Room
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '2rem' }}>
          Ask your teacher for the 6-digit session pin or scan the room QR code to start playing.
        </p>

        {error && (
          <div style={{ backgroundColor: 'rgba(220, 38, 38, 0.08)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '0.8rem 1.2rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.9rem', textAlign: 'left' }}>
            {error}
          </div>
        )}

        <form onSubmit={(e) => handleJoinRoom(e)}>
          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label" style={{ textAlign: 'left' }}>6-Digit Room Code</label>
            <input
              type="text"
              className="form-control"
              placeholder="0 0 0 0 0 0"
              maxLength="6"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              disabled={isJoining}
              style={{
                textAlign: 'center',
                fontSize: '2rem',
                letterSpacing: '0.5rem',
                fontFamily: 'var(--font-mono)',
                fontWeight: '700',
                padding: '0.75rem',
              }}
            />
          </div>

          {!user && (
            <div className="form-group" style={{ marginBottom: '1.5rem', textAlign: 'left' }}>
              <label className="form-label">Your Nickname / Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="Enter nickname to show on leaderboard"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                disabled={isJoining}
                maxLength="15"
                style={{ padding: '0.75rem' }}
              />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={isJoining || code.length !== 6 || (!user && nickname.trim().length < 2)}
            style={{ width: '100%', padding: '0.9rem', fontSize: '1rem' }}
          >
            {isJoining ? 'Joining Lobby...' : 'Connect to Quiz'}
          </button>
        </form>

        {!user && (
          <div style={{ marginTop: '1.5rem', fontSize: '0.85rem', borderTop: '1px dashed var(--border-color)', paddingTop: '1rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Want to save stats or host? </span>
            <Link 
              to={`/auth?redirect=${encodeURIComponent(urlCode ? `/join/${urlCode}` : '/join')}`}
              style={{ color: 'var(--primary)', fontWeight: '600', textDecoration: 'underline' }}
            >
              Sign In
            </Link>
          </div>
        )}

      </div>
    </div>
  );
};

export default JoinRoom;
