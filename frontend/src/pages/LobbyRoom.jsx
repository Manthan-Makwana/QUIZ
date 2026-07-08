import React, { useState, useEffect, useContext, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { api } from '../utils/api';

const LobbyRoom = () => {
  const { id } = useParams(); // Session ID
  const navigate = useNavigate();
  const { user, loading: authLoading } = useContext(AuthContext);

  const [session, setSession] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const pollIntervalRef = useRef(null);

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      navigate(`/auth?redirect=/session/lobby/${id}`);
    }
  }, [user, authLoading, id, navigate]);

  // Main polling function
  const pollSessionStatus = async () => {
    try {
      const sessionData = await api.get(`/sessions/${id}`);
      setSession(sessionData);
      setError(null);

      // If status is active or finished, get the leaderboard to check submission state
      if (sessionData.status === 'active' || sessionData.status === 'finished') {
        const boardData = await api.get(`/sessions/${id}/leaderboard`);
        setLeaderboard(boardData);
        
        // Check if current user has already submitted
        if (user) {
          const submitted = boardData.some((sub) => sub.username === user.username);
          setHasSubmitted(submitted);

          // Auto-direct to taking page if active and NOT submitted
          if (sessionData.status === 'active' && !submitted) {
            clearInterval(pollIntervalRef.current);
            navigate(`/take-quiz/${sessionData.quiz._id}?session=${id}`);
          }
        }
      }

      // If status is finished, we can clear the polling interval
      if (sessionData.status === 'finished') {
        clearInterval(pollIntervalRef.current);
      }
    } catch (err) {
      console.error('Lobby poll error:', err);
      setError('Failed to sync room data. Reconnecting...');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || authLoading) return;

    // Initial fetch
    pollSessionStatus();

    // Start polling every 2 seconds
    pollIntervalRef.current = setInterval(pollSessionStatus, 2000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [user, authLoading, id]);

  if (authLoading || (loading && !session)) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 0' }}>
        <h3 style={{ color: 'var(--text-muted)' }}>Loading room lobby...</h3>
      </div>
    );
  }

  if (error && !session) {
    return (
      <div style={{ maxWidth: '600px', margin: '2rem auto' }}>
        <div style={{ backgroundColor: 'rgba(220, 38, 38, 0.08)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '1.5rem', borderRadius: '8px', textAlign: 'center' }}>
          {error}
        </div>
      </div>
    );
  }

  const getStatusBadgeClass = (status) => {
    if (status === 'waiting') return 'quiz-badge';
    if (status === 'active') return 'btn-accent';
    return 'btn-secondary';
  };

  const getStatusText = (status) => {
    if (status === 'waiting') return 'Waiting Lobby';
    if (status === 'active') return 'Quiz in Progress';
    return 'Session Ended';
  };

  return (
    <div style={{ maxWidth: '750px', margin: '0 auto' }}>
      
      {/* Lobby Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span 
            className={`btn ${getStatusBadgeClass(session.status)}`} 
            style={{ pointerEvents: 'none', padding: '0.2rem 0.8rem', fontSize: '0.75rem', borderRadius: '20px', textTransform: 'uppercase', boxShadow: 'none' }}
          >
            {getStatusText(session.status)}
          </span>
          <h2 style={{ fontSize: '1.8rem', fontWeight: '700', marginTop: '0.5rem', color: 'var(--text-bold)' }}>
            Room: {session.quiz?.title}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Category: <strong style={{ color: 'var(--text-main)' }}>{session.quiz?.category}</strong>
          </p>
        </div>

        <div style={{ padding: '0.5rem 1rem', border: '1px solid var(--border-color)', borderRadius: '8px', backgroundColor: '#ffffff', textAlign: 'right' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>JOIN CODE</span>
          <h3 style={{ fontSize: '1.5rem', fontWeight: '700', letterSpacing: '2px', color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
            {session.code}
          </h3>
        </div>
      </div>

      {error && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.08)', color: 'var(--danger)', padding: '0.8rem 1.2rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}

      {/* Dynamic Lobby Content */}
      {session.status === 'waiting' && (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <div className="timer-box" style={{ display: 'inline-flex', padding: '0.6rem 1.2rem', gap: '0.5rem', borderRadius: '20px' }}>
              <span className="dot" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--accent)', display: 'inline-block', animation: 'pulse 1.5s infinite' }}></span>
              <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>Waiting for teacher to start...</span>
            </div>
          </div>

          <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--text-bold)' }}>
            Players in Lobby ({session.joinedUsers?.length || 0})
          </h3>

          {session.joinedUsers?.length === 0 ? (
            <p style={{ color: 'var(--text-dim)', fontSize: '0.95rem', fontStyle: 'italic', margin: '2rem 0' }}>
              No one else has joined yet. Be the first!
            </p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'center', margin: '2rem 0' }}>
              {session.joinedUsers.map((u) => (
                <div 
                  key={u._id} 
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: '#ffffff',
                    border: '1px solid var(--border-color)',
                    borderRadius: '20px',
                    fontSize: '0.85rem',
                    fontWeight: '600',
                    color: u.username === user.username ? 'var(--accent)' : 'var(--text-main)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  {u.username} {u.username === user.username && '(You)'}
                </div>
              ))}
            </div>
          )}

          <p style={{ color: 'var(--text-dim)', fontSize: '0.8rem', borderTop: '1px dashed var(--border-color)', paddingTop: '1.2rem' }}>
            Keep this tab open. Your page will automatically refresh and start the quiz as soon as the host hits "Start".
          </p>
        </div>
      )}

      {session.status === 'active' && hasSubmitted && (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3.5rem 2rem' }}>
          <div style={{ display: 'inline-flex', padding: '1rem', borderRadius: '50%', backgroundColor: 'rgba(5, 150, 105, 0.08)', color: 'var(--accent)', marginBottom: '1.5rem' }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>

          <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--text-bold)' }}>
            Answers Submitted!
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', maxWidth: '450px', margin: '0 auto 2rem auto', lineHeight: '1.5' }}>
            Excellent work. Your response has been securely graded. Please wait here for the other students to finish. The host will display the leaderboard once everyone completes the quiz.
          </p>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1.2rem', backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: '20px', fontSize: '0.85rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--accent)', display: 'inline-block', animation: 'pulse 1.5s infinite' }}></span>
            <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>Waiting for host to end session...</span>
          </div>
        </div>
      )}

      {session.status === 'finished' && (
        <div className="glass-card" style={{ padding: '2rem' }}>
          <h3 style={{ fontSize: '1.4rem', fontWeight: '700', marginBottom: '1.5rem', color: 'var(--text-bold)', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5">
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
              <path d="M4 22h16" />
              <path d="M10 14.66V17c0 .55-.45 1-1 1H4v2h16v-2h-5c-.55 0-1-.45-1-1v-2.34" />
              <path d="M12 2a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4 4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z" />
            </svg>
            Live Room Leaderboard
          </h3>

          <div className="log-table-container" style={{ margin: '1.5rem 0' }}>
            <table className="log-table">
              <thead>
                <tr>
                  <th style={{ width: '80px', textAlign: 'center' }}>Rank</th>
                  <th>Student</th>
                  <th style={{ textAlign: 'center' }}>Score</th>
                  <th style={{ textAlign: 'center' }}>Percentage</th>
                  <th style={{ textAlign: 'right' }}>Completed At</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-dim)', fontStyle: 'italic', padding: '2rem' }}>
                      No submissions recorded for this session.
                    </td>
                  </tr>
                ) : (
                  leaderboard.map((row, idx) => {
                    const isCurrentUser = row.username === user.username;
                    return (
                      <tr 
                        key={idx} 
                        style={isCurrentUser ? { backgroundColor: 'rgba(5, 150, 105, 0.04)', fontWeight: '600' } : {}}
                      >
                        <td style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', color: idx === 0 ? 'goldenrod' : idx === 1 ? 'silver' : idx === 2 ? '#cd7f32' : 'var(--text-muted)' }}>
                          #{idx + 1}
                        </td>
                        <td>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            {row.username}
                            {isCurrentUser && <span className="quiz-badge" style={{ backgroundColor: 'rgba(5, 150, 105, 0.1)', color: 'var(--accent)', border: '1px solid rgba(5, 150, 105, 0.2)', marginBottom: 0, padding: '0.1rem 0.4rem', fontSize: '0.65rem' }}>You</span>}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
                          {row.score} / {row.totalQuestions}
                        </td>
                        <td style={{ textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
                          <span className={`btn ${row.percentage >= 80 ? 'btn-accent' : row.percentage >= 50 ? 'btn-secondary' : 'btn-danger'}`} style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', cursor: 'default', boxShadow: 'none', minWidth: '50px' }}>
                            {row.percentage}%
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          {new Date(row.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem' }}>
            <Link to="/quizzes" className="btn btn-primary">
              Browse More Quizzes
            </Link>
          </div>
        </div>
      )}

      {/* Style support for spinner / pulse animation */}
      <style>{`
        @keyframes pulse {
          0% {
            transform: scale(0.9);
            opacity: 0.5;
          }
          50% {
            transform: scale(1.1);
            opacity: 1;
          }
          100% {
            transform: scale(0.9);
            opacity: 0.5;
          }
        }
      `}</style>
    </div>
  );
};

export default LobbyRoom;
