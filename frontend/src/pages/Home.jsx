import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Home = () => {
  const { user } = useContext(AuthContext);

  return (
    <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
      <div className="glass-card" style={{ maxWidth: '750px', margin: '0 auto', padding: '3rem 2rem' }}>
        
        {/* Simple professional developer-style icon container */}
        <div 
          style={{ 
            display: 'inline-flex', 
            justifyContent: 'center', 
            alignItems: 'center',
            width: '64px',
            height: '64px',
            borderRadius: '6px',
            backgroundColor: 'var(--bg-main)',
            border: '1px solid var(--border-color)',
            marginBottom: '1.5rem'
          }}
        >
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </div>

        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.75rem', fontWeight: '700', color: 'var(--text-bold)' }}>
          QuizGlow Platform
        </h1>
        <p style={{ fontSize: '1.05rem', color: 'var(--text-muted)', marginBottom: '2rem', maxWidth: '550px', margin: '0 auto 2rem auto' }}>
          Create custom multiple-choice quizzes, test your knowledge, and inspect score logs in real-time.
        </p>

        {user ? (
          <div style={{ marginBottom: '1.75rem' }}>
            <h3 style={{ fontSize: '1.15rem', color: 'var(--text-bold)', fontWeight: '500' }}>
              Logged in as <span style={{ color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>{user.username}</span>.
            </h3>
          </div>
        ) : null}

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/quizzes" className="btn btn-primary" style={{ padding: '0.6rem 1.5rem' }}>
            Browse Quizzes
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </Link>
          <Link to={user ? "/create-quiz" : "/auth"} className="btn btn-secondary" style={{ padding: '0.6rem 1.5rem' }}>
            Create a Quiz
          </Link>
        </div>
      </div>

      {/* Structured, clean flat feature boxes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', maxWidth: '950px', margin: '2.5rem auto 0 auto' }}>
        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'left' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-bold)' }}>Secure Scoring</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Answers are calculated and checked on the Node.js backend to prevent client-side evaluation checks.
          </p>
        </div>
        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'left' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-bold)' }}>Flexible Constructor</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Add questions dynamically and specify multiple options with validation parameters.
          </p>
        </div>
        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'left' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-bold)' }}>Performance Tracking</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Submissions are saved to MongoDB and logged to your Profile dashboard with complete metrics.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Home;
