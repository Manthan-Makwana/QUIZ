import React, { useState, useEffect, useContext, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { api } from '../utils/api';

const HostRoom = () => {
  const { id } = useParams(); // Session ID
  const navigate = useNavigate();
  const { user, loading: authLoading } = useContext(AuthContext);

  const [session, setSession] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [localIp, setLocalIp] = useState('');

  const pollIntervalRef = useRef(null);

  // Fetch machine's local IP
  useEffect(() => {
    const fetchLocalIp = async () => {
      try {
        const data = await api.get('/sessions/local-ip');
        setLocalIp(data.localIp);
      } catch (err) {
        console.error('Error fetching local IP:', err);
      }
    };
    fetchLocalIp();
  }, []);

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      navigate(`/auth?redirect=/session/host/${id}`);
    }
  }, [user, authLoading, id, navigate]);

  const fetchSessionDetails = async () => {
    try {
      const sessionData = await api.get(`/sessions/${id}`);
      setSession(sessionData);

      // Check if user is the host
      if (user && sessionData.host !== user.id) {
        setError('Unauthorized: Only the host of this session can access this page.');
        clearInterval(pollIntervalRef.current);
        setLoading(false);
        return;
      }

      // Fetch leaderboard/submissions if active or finished
      if (sessionData.status === 'active' || sessionData.status === 'finished') {
        const boardData = await api.get(`/sessions/${id}/leaderboard`);
        setLeaderboard(boardData);
      }

      setError(null);
    } catch (err) {
      console.error('Host poll error:', err);
      setError('Failed to sync host panel. Reconnecting...');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || authLoading) return;

    fetchSessionDetails();

    // Poll every 2 seconds
    pollIntervalRef.current = setInterval(fetchSessionDetails, 2000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [user, authLoading, id]);

  const handleStartSession = async () => {
    setActionLoading(true);
    try {
      const updatedSession = await api.post(`/sessions/${id}/start`, {});
      setSession(updatedSession);
    } catch (err) {
      console.error('Error starting session:', err);
      alert(err.message || 'Failed to start quiz');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndSession = async () => {
    if (!window.confirm('Are you sure you want to end this quiz session and show the final leaderboard? Students will not be able to submit after this.')) return;
    
    setActionLoading(true);
    try {
      const updatedSession = await api.post(`/sessions/${id}/end`, {});
      setSession(updatedSession);
      clearInterval(pollIntervalRef.current);
      
      // Final fetch of leaderboard
      const boardData = await api.get(`/sessions/${id}/leaderboard`);
      setLeaderboard(boardData);
    } catch (err) {
      console.error('Error ending session:', err);
      alert(err.message || 'Failed to end quiz');
    } finally {
      setActionLoading(false);
    }
  };

  if (authLoading || (loading && !session)) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 0' }}>
        <h3 style={{ color: 'var(--text-muted)' }}>Loading host session dashboard...</h3>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: '600px', margin: '2rem auto' }}>
        <div style={{ backgroundColor: 'rgba(220, 38, 38, 0.08)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '1.5rem', borderRadius: '8px', textAlign: 'center' }}>
          {error}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.5rem' }}>
          <Link to="/quizzes" className="btn btn-secondary">Back to Quizzes</Link>
        </div>
      </div>
    );
  }

  // QR Code URL pointing to students joining route
  // If the host is on localhost, we prefer using the computer's local IP (resolved from backend)
  // so that external devices (like mobile phones) scanning the QR code on the same Wi-Fi can connect.
  const getJoinUrl = () => {
    if (localIp && localIp !== 'localhost' && window.location.hostname === 'localhost') {
      return `http://${localIp}:5173/join/${session.code}`;
    }
    return `${window.location.origin}/join/${session.code}`;
  };
  const joinUrl = getJoinUrl();
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(joinUrl)}`;

  const studentsFinishedCount = leaderboard.length;
  const totalJoinedCount = session.joinedUsers?.length || 0;

  return (
    <div style={{ maxWidth: '850px', margin: '0 auto' }}>
      
      {/* Host Room Header */}
      <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span className="quiz-badge" style={{ textTransform: 'uppercase' }}>Host Control Panel</span>
            <h2 style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--text-bold)', marginTop: '0.4rem' }}>
              Quiz: {session.quiz?.title}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Host Username: <strong style={{ color: 'var(--text-main)' }}>{user.username}</strong>
            </p>
          </div>
          <Link to="/quizzes" className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.4rem 1rem' }}>
            ← Exit Panel
          </Link>
        </div>
      </div>

      <div className="mobile-column-layout">
        
        {/* Left Column: Code and Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Join Code Card */}
          <div className="glass-card" style={{ textAlign: 'center', padding: '2rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted)', letterSpacing: '1px', textTransform: 'uppercase' }}>
              Student Access Code
            </span>
            <h1 style={{ fontSize: '3.5rem', fontWeight: '800', letterSpacing: '4px', fontFamily: 'var(--font-mono)', color: 'var(--primary)', margin: '0.5rem 0' }}>
              {session.code}
            </h1>
            <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>
              Direct link: <a href={joinUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>{joinUrl}</a>
            </p>

            {/* QR Code Container */}
            <div style={{ display: 'inline-block', border: '1px dashed var(--border-hover)', borderRadius: '12px', padding: '1rem', marginTop: '1.5rem', backgroundColor: '#ffffff' }}>
              <img src={qrCodeUrl} alt="Room QR Code" style={{ display: 'block', width: '160px', height: '160px' }} />
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', fontWeight: '600' }}>
                Scan to Join Live Room
              </div>
            </div>
          </div>

          {/* Room Controls Box */}
          <div className="glass-card" style={{ padding: '1.5rem 2rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1rem', color: 'var(--text-bold)' }}>
              Session Actions
            </h3>
            
            {session.status === 'waiting' && (
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                  Wait for all your students to join the lobby. Once everyone has connected, click the button below to start the quiz.
                </p>
                <button
                  onClick={handleStartSession}
                  className="btn btn-accent"
                  disabled={actionLoading || totalJoinedCount === 0}
                  style={{ width: '100%', padding: '0.8rem', fontSize: '0.95rem' }}
                >
                  {actionLoading ? 'Starting Session...' : totalJoinedCount === 0 ? 'Waiting for Students...' : 'Start Quiz Now'}
                </button>
              </div>
            )}

            {session.status === 'active' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Progress:</span>
                  <strong style={{ fontFamily: 'var(--font-mono)' }}>{studentsFinishedCount} / {totalJoinedCount} Finished</strong>
                </div>
                <div className="progress-container" style={{ marginBottom: '1.25rem' }}>
                  <div 
                    className="progress-bar" 
                    style={{ width: `${totalJoinedCount > 0 ? (studentsFinishedCount / totalJoinedCount) * 100 : 0}%`, backgroundColor: 'var(--accent)' }}
                  ></div>
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                  The quiz is running on student screens. You can wait until everyone has completed, or end the session manually to reveal final scores.
                </p>
                <button
                  onClick={handleEndSession}
                  className="btn btn-danger"
                  disabled={actionLoading}
                  style={{ width: '100%', padding: '0.8rem', fontSize: '0.95rem' }}
                >
                  {actionLoading ? 'Ending Session...' : 'End Quiz & Show Scores'}
                </button>
              </div>
            )}

            {session.status === 'finished' && (
              <div style={{ textAlign: 'center' }}>
                <span className="quiz-badge" style={{ backgroundColor: '#fee2e2', color: 'var(--danger)', borderColor: '#fca5a5', marginBottom: '0.75rem' }}>Session Closed</span>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  This quiz session has concluded. The final leaderboard is active.
                </p>
              </div>
            )}

          </div>

        </div>

        {/* Right Column: Students list or Leaderboard */}
        <div>
          
          {session.status === 'waiting' && (
            <div className="glass-card" style={{ height: '100%', minHeight: '350px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--text-bold)' }}>
                  Lobby Players
                </h3>
                <span className="btn btn-secondary" style={{ pointerEvents: 'none', padding: '0.2rem 0.6rem', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', boxShadow: 'none' }}>
                  COUNT: {totalJoinedCount}
                </span>
              </div>

              {totalJoinedCount === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-dim)', marginTop: '4rem' }}>
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: '1rem' }}>
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                  <p style={{ fontStyle: 'italic', fontSize: '0.9rem' }}>Waiting for students to join...</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  {session.joinedUsers.map((u) => (
                    <div 
                      key={u._id}
                      style={{
                        padding: '0.6rem 0.8rem',
                        backgroundColor: 'var(--bg-main)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '6px',
                        fontSize: '0.85rem',
                        fontWeight: '600',
                        color: 'var(--text-main)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      <span className="dot" style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--accent)' }}></span>
                      {u.username}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {session.status === 'active' && (
            <div className="glass-card" style={{ height: '100%', minHeight: '350px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--text-bold)' }}>
                  Student Progress
                </h3>
                <span className="btn btn-secondary" style={{ pointerEvents: 'none', padding: '0.2rem 0.6rem', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', boxShadow: 'none' }}>
                  {studentsFinishedCount} / {totalJoinedCount} Done
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {session.joinedUsers?.map((u) => {
                  const finished = leaderboard.some((sub) => sub.username === u.username);
                  return (
                    <div
                      key={u._id}
                      style={{
                        padding: '0.75rem 1rem',
                        backgroundColor: '#ffffff',
                        border: '1px solid var(--border-color)',
                        borderRadius: '6px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.9rem'
                      }}
                    >
                      <span style={{ fontWeight: '600', color: 'var(--text-main)' }}>{u.username}</span>
                      {finished ? (
                        <span style={{ color: 'var(--accent)', fontWeight: '600', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          Finished
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span className="dot" style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'goldenrod', display: 'inline-block', animation: 'pulse 1.5s infinite' }}></span>
                          Answering...
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {session.status === 'finished' && (
            <div className="glass-card" style={{ height: '100%' }}>
              <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--text-bold)' }}>
                  Final Scoreboard
                </h3>
              </div>

              <div className="log-table-container">
                <table className="log-table" style={{ fontSize: '0.8rem' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '50px', textAlign: 'center' }}>Rank</th>
                      <th>Student</th>
                      <th style={{ textAlign: 'center' }}>Score</th>
                      <th style={{ textAlign: 'center' }}>Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.length === 0 ? (
                      <tr>
                        <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '2rem' }}>
                          No responses submitted.
                        </td>
                      </tr>
                    ) : (
                      leaderboard.map((row, idx) => (
                        <tr key={idx}>
                          <td style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', fontWeight: 'bold', color: idx === 0 ? 'goldenrod' : idx === 1 ? 'silver' : idx === 2 ? '#cd7f32' : 'var(--text-muted)' }}>
                            #{idx + 1}
                          </td>
                          <td style={{ fontWeight: '600' }}>{row.username}</td>
                          <td style={{ textAlign: 'center', fontFamily: 'var(--font-mono)' }}>{row.score} / {row.totalQuestions}</td>
                          <td style={{ textAlign: 'center', fontFamily: 'var(--font-mono)' }}>{row.percentage}%</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

      </div>

      <style>{`
        @keyframes pulse {
          0% { transform: scale(0.9); opacity: 0.5; }
          50% { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(0.9); opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

export default HostRoom;
