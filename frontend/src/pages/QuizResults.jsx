import React, { useState, useEffect, useContext } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { api } from '../utils/api';

const QuizResults = () => {
  const { id } = useParams();
  const location = useLocation();
  const { user, loading: authLoading } = useContext(AuthContext);

  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [leaderboard, setLeaderboard] = useState([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(true);

  useEffect(() => {
    const loadResults = async () => {
      // 1. Check if results were passed via router state (e.g. redirected from QuizTake)
      if (location.state && location.state.results) {
        setResults(location.state.results);
        setLoading(false);
        return;
      }

      // 2. Fetch from backend if state is not present (e.g. page refresh)
      try {
        const data = await api.get(`/submissions/${id}`);
        setResults(data);
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to retrieve quiz submission details.');
      } finally {
        setLoading(false);
      }
    };

    if (id) loadResults();
  }, [id, location.state]);

  // Fetch leaderboard once results are available
  useEffect(() => {
    const fetchLeaderboard = async () => {
      if (!results || !results.quizId) return;
      try {
        const data = await api.get(`/submissions/quiz/${results.quizId}/leaderboard`);
        setLeaderboard(data);
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
      } finally {
        setLoadingLeaderboard(false);
      }
    };

    fetchLeaderboard();
  }, [results]);

  // Helper to format code blocks (inline backticks)
  const formatQuestionText = (text) => {
    if (!text) return '';
    const parts = text.split(/(`[^`]+`)/g);
    return parts.map((part, index) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={index}>{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  if (authLoading || loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 0' }}>
        <h3 className="timer-warning">Evaluating submission details...</h3>
      </div>
    );
  }

  if (error || !results) {
    return (
      <div style={{ maxWidth: '600px', margin: '2rem auto' }}>
        <div style={{ backgroundColor: 'rgba(220, 38, 38, 0.08)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '1.5rem', borderRadius: '8px', textAlign: 'center' }}>
          {error || 'No results data found.'}
        </div>
        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <Link to="/quizzes" className="btn btn-primary">Back to Quizzes</Link>
        </div>
      </div>
    );
  }

  const { score, totalQuestions, percentage, questionsReview, quizTitle } = results;

  // Grade color coding
  let strokeClass = 'circle-score-average';
  let ratingMessage = 'Good Job!';
  if (percentage >= 80) {
    strokeClass = 'circle-score-good';
    ratingMessage = 'Excellent Work!';
  } else if (percentage < 50) {
    strokeClass = 'circle-score-poor';
    ratingMessage = 'Keep Practicing!';
  }

  return (
    <div style={{ maxWidth: '950px', margin: '0 auto' }}>
      
      {/* Two Column Layout: Left (Results), Right (Leaderboard) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '2rem', marginBottom: '2.5rem' }} className="mobile-column-layout">
        
        {/* Results Card */}
        <div className="glass-card" style={{ textAlign: 'center' }}>
          <span className="quiz-badge" style={{ marginBottom: '0.5rem' }}>Quiz Results</span>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '1.5rem', fontWeight: '700' }}>
            {quizTitle || 'Quiz Completed'}
          </h2>

          {/* Circular score chart */}
          <div className="result-score-circle">
            <svg viewBox="0 0 36 36" className="circular-chart">
              <path
                className="circle-bg"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className={`circle ${strokeClass}`}
                strokeDasharray={`${percentage}, 100`}
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="score-text">
              <span>{percentage}%</span>
              <span className="score-label">{score} / {totalQuestions}</span>
            </div>
          </div>

          <h3 style={{ fontSize: '1.2rem', color: 'var(--text-bold)', marginBottom: '1.5rem' }}>{ratingMessage}</h3>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
            <Link to="/quizzes" className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>Browse Quizzes</Link>
            <Link to="/profile" className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>My Profile</Link>
          </div>
        </div>

        {/* Leaderboard Card */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--text-bold)', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            Top Scorers
          </h3>

          {loadingLeaderboard ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading leaderboard...</div>
          ) : leaderboard.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
              No scores recorded yet. Be the first to secure a spot!
            </div>
          ) : (
            <div className="log-table-container" style={{ flex: 1 }}>
              <table className="log-table" style={{ fontSize: '0.8rem' }}>
                <thead>
                  <tr>
                    <th>Rank & Username</th>
                    <th style={{ textAlign: 'right' }}>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((item, idx) => {
                    const isCurrentUser = user && item.username === user.username;
                    return (
                      <tr key={idx} style={{ backgroundColor: isCurrentUser ? 'rgba(9, 105, 218, 0.05)' : '' }}>
                        <td style={{ fontWeight: isCurrentUser ? 'bold' : 'normal', color: 'var(--text-bold)' }}>
                          {idx + 1}. {item.username} {isCurrentUser && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>(You)</span>}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: '700', fontFamily: 'var(--font-mono)' }}>
                          {item.percentage}%
                          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>
                            {item.score}/{item.totalQuestions}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {/* Answer corrections review list */}
      <div>
        <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem', color: 'var(--text-bold)' }}>Correction Review</h3>
        
        {questionsReview.map((item, qIndex) => {
          const wasCorrect = item.isCorrect || item.selectedAnswer === item.correctAnswer;
          
          return (
            <div key={qIndex} className="glass-card" style={{ marginBottom: '1.25rem', borderLeft: `3px solid ${wasCorrect ? 'var(--accent)' : 'var(--danger)'}`, padding: '1.5rem' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span className="quiz-badge" style={{ margin: 0, fontSize: '0.65rem', padding: '0.2rem 0.5rem' }}>
                  Question {qIndex + 1}
                </span>
                <span style={{ fontSize: '0.8rem', fontWeight: '700', color: wasCorrect ? 'var(--accent)' : 'var(--danger)' }}>
                  {wasCorrect ? '✓ Correct' : '✕ Incorrect'}
                </span>
              </div>

              <h4 style={{ fontSize: '1.05rem', color: 'var(--text-bold)', marginBottom: '1.25rem', lineHeight: '1.4' }}>
                {formatQuestionText(item.questionText)}
              </h4>

              {/* Options */}
              <div className="option-list" style={{ margin: 0, gap: '0.5rem' }}>
                {item.options.map((option, oIndex) => {
                  const letter = String.fromCharCode(65 + oIndex);
                  
                  let optionClass = '';
                  // Highlight correct option as green
                  if (oIndex === item.correctAnswer) {
                    optionClass = 'correct';
                  } 
                  // If user selected incorrect option, highlight it as red
                  else if (oIndex === item.selectedAnswer && !wasCorrect) {
                    optionClass = 'incorrect';
                  }

                  return (
                    <div key={oIndex} className={`option-button ${optionClass}`} style={{ cursor: 'default', padding: '0.75rem 1rem', fontSize: '0.875rem' }}>
                      <span className="option-marker">{letter}</span>
                      <span style={{ flex: 1 }}>{formatQuestionText(option)}</span>
                      
                      {oIndex === item.correctAnswer && (
                        <span style={{ color: 'var(--accent)', fontWeight: 'bold', fontSize: '0.75rem' }}>Correct Answer</span>
                      )}
                      {oIndex === item.selectedAnswer && !wasCorrect && (
                        <span style={{ color: 'var(--danger)', fontWeight: 'bold', fontSize: '0.75rem' }}>Your Choice</span>
                      )}
                      {oIndex === item.selectedAnswer && wasCorrect && (
                        <span style={{ color: 'var(--accent)', fontWeight: 'bold', fontSize: '0.75rem' }}>Your Correct Choice</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {item.selectedAnswer === -1 && (
                <div style={{ marginTop: '0.8rem', color: 'var(--danger)', fontSize: '0.8rem', fontWeight: 'bold' }}>
                  ⚠️ Time ran out! You did not select an answer.
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default QuizResults;
