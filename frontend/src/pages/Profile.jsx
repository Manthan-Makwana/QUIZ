import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { api } from '../utils/api';

const Profile = () => {
  const { user, loading: authLoading } = useContext(AuthContext);
  const navigate = useNavigate();

  const [submissions, setSubmissions] = useState([]);
  const [myQuizzes, setMyQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const fetchProfileData = async () => {
      if (!user) return;
      setLoading(true);
      try {
        // Fetch user submissions
        const subsData = await api.get('/submissions/my');
        setSubmissions(subsData);

        // Fetch user created quizzes (fetch all and filter for simplicity)
        const allQuizzes = await api.get('/quizzes');
        const filtered = allQuizzes.filter(
          (quiz) => quiz.creator && (quiz.creator.username === user.username || quiz.creator._id === user.id)
        );
        setMyQuizzes(filtered);
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to load profile details.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [user]);

  if (authLoading || loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 0' }}>
        <h3 className="timer-warning">Loading profile dashboard...</h3>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      
      {/* Profile Header Card */}
      <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '2.5rem', marginBottom: '2.5rem' }} className="mobile-column-layout glass-card">
        <div 
          style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            width: '80px', 
            height: '80px', 
            borderRadius: '8px', 
            backgroundColor: 'var(--primary)',
            fontSize: '2rem',
            fontWeight: 'bold',
            color: 'white',
          }}
        >
          {user.username.charAt(0).toUpperCase()}
        </div>
        
        <div style={{ flex: 1 }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '700', color: 'var(--text-bold)', marginBottom: '0.25rem' }}>{user.username}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Account email: {user.email}</p>
          <div style={{ display: 'flex', gap: '2rem', marginTop: '1rem', fontSize: '0.875rem' }}>
            <span>Quizzes Taken: <strong style={{ color: 'var(--text-bold)', fontFamily: 'var(--font-mono)' }}>{submissions.length}</strong></span>
            <span>Quizzes Created: <strong style={{ color: 'var(--text-bold)', fontFamily: 'var(--font-mono)' }}>{myQuizzes.length}</strong></span>
          </div>
        </div>
      </div>

      {error && (
        <div style={{ backgroundColor: 'rgba(220, 38, 38, 0.08)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '1rem', borderRadius: '6px', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
          {error}
        </div>
      )}

      {/* Grid splits Submissions (Log Table) & Created Quizzes */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '2rem' }} className="mobile-column-layout">
        
        {/* Submissions Log Table */}
        <div>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem', color: 'var(--text-bold)' }}>Submission Logs</h3>
          
          {submissions.length === 0 ? (
            <div className="glass-card" style={{ padding: '3rem 2rem', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>You have not completed any quizzes yet.</p>
              <Link to="/quizzes" className="btn btn-primary">
                Browse Quizzes
              </Link>
            </div>
          ) : (
            <div className="glass-card" style={{ padding: '1.5rem', overflow: 'hidden' }}>
              <div className="log-table-container">
                <table className="log-table">
                  <thead>
                    <tr>
                      <th>Quiz Name</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th style={{ textAlign: 'right' }}>Score</th>
                      <th style={{ width: '60px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((sub) => {
                      const percentage = Math.round((sub.score / sub.totalQuestions) * 100);
                      let scoreColor = 'var(--text-bold)';
                      if (percentage >= 80) scoreColor = 'var(--accent)';
                      else if (percentage < 50) scoreColor = 'var(--danger)';

                      return (
                        <tr key={sub._id}>
                          <td style={{ fontWeight: '600', color: 'var(--text-bold)' }}>
                            {sub.quiz ? sub.quiz.title : 'Deleted Quiz'}
                          </td>
                          <td>
                            <span className="quiz-badge" style={{ margin: 0, fontSize: '0.65rem' }}>
                              {sub.quiz ? sub.quiz.category : 'N/A'}
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                            {new Date(sub.completedAt).toLocaleDateString()}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: '700', color: scoreColor, fontFamily: 'var(--font-mono)' }}>
                            {percentage}%
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontWeight: 'normal' }}>
                              {sub.score}/{sub.totalQuestions}
                            </div>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <Link 
                              to={`/results/${sub._id}`} 
                              className="btn btn-secondary" 
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                            >
                              Review
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Created Quizzes Section */}
        <div>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem', color: 'var(--text-bold)' }}>Published Quizzes</h3>
          
          {myQuizzes.length === 0 ? (
            <div className="glass-card" style={{ padding: '3rem 2rem', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>You have not created any quizzes yet.</p>
              <Link to="/create-quiz" className="btn btn-secondary" style={{ width: '100%' }}>
                Create a Quiz
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              {myQuizzes.map((quiz) => (
                <div key={quiz._id} className="glass-card" style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-bold)', marginBottom: '0.25rem' }}>{quiz.title}</h4>
                    <span className="quiz-badge" style={{ margin: 0, fontSize: '0.65rem' }}>{quiz.category}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <strong style={{ fontFamily: 'var(--font-mono)' }}>{quiz.questions ? quiz.questions.length : 0}</strong> Qs
                    </span>
                    <Link 
                      to={`/take-quiz/${quiz._id}`} 
                      className="btn btn-primary" 
                      style={{ padding: '0.3rem 0.75rem', fontSize: '0.8rem' }}
                    >
                      Start
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Profile;
