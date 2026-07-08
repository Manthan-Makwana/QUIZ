import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { AuthContext } from '../context/AuthContext';

const QuizList = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const categories = ['All', 'Programming', 'Web Design', 'Science', 'General'];

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const endpoint = `/quizzes?search=${search}${category !== 'All' ? `&category=${category}` : ''}`;
      const data = await api.get(endpoint);
      setQuizzes(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch quizzes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchQuizzes();
    }, 300); // Debounce search queries

    return () => clearTimeout(timer);
  }, [search, category]);

  // Host Live Room Lobby
  const handleHostSession = async (quizId) => {
    try {
      const session = await api.post('/sessions', { quizId });
      navigate(`/session/host/${session._id}`);
    } catch (err) {
      console.error('Failed to host session:', err);
      alert('Failed to initialize live session room lobby. Please check login state.');
    }
  };

  // Export Quiz Configuration to JSON file
  const handleExportSchema = (quiz) => {
    const cleanQuestions = (quiz.questions || []).map(q => ({
      questionText: q.questionText,
      options: q.options,
      correctAnswerIndex: 0
    }));

    const schema = {
      title: quiz.title,
      description: quiz.description || '',
      category: quiz.category,
      questions: cleanQuestions
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(schema, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${quiz.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-schema.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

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

  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '2.2rem', fontFamily: 'var(--font-sans)', fontWeight: '700' }}>Explore Quizzes</h2>
        
        {/* Filters and Search */}
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          
          {/* Category Badges */}
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`btn ${category === cat ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '0.5rem 1.2rem', fontSize: '0.85rem', borderRadius: '20px' }}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div style={{ position: 'relative', width: '100%', maxWidth: '320px' }}>
            <input
              type="text"
              placeholder="Search quizzes..."
              className="form-control"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingRight: '2.5rem' }}
            />
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <div className="timer-warning" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Loading quizzes...</div>
        </div>
      ) : error ? (
        <div style={{ backgroundColor: 'rgba(220, 38, 38, 0.08)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '1.5rem', borderRadius: '8px', textAlign: 'center' }}>
          {error}
        </div>
      ) : quizzes.length === 0 ? (
        <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>No quizzes found</h3>
          <p style={{ color: 'var(--text-dim)' }}>Try adjusting your search criteria or create a new quiz!</p>
        </div>
      ) : (
        <div className="quiz-grid">
          {quizzes.map((quiz) => (
            <div key={quiz._id} className="quiz-card">
              <div>
                <span className="quiz-badge">{quiz.category}</span>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: 'var(--text-bold)', fontWeight: '600' }}>
                  {formatQuestionText(quiz.title)}
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '3.5rem' }}>
                  {quiz.description || 'No description provided.'}
                </p>
              </div>

              <div>
                <div className="quiz-meta">
                  <span>Questions: <strong>{quiz.questions ? quiz.questions.length : 0}</strong></span>
                  <span>By: <strong>{quiz.creator?.username || 'Anonymous'}</strong></span>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', marginTop: '1.2rem' }}>
                  <Link
                    to={`/take-quiz/${quiz._id}`}
                    className="btn btn-primary"
                    style={{ flex: 2, padding: '0.6rem 0.5rem', fontSize: '0.85rem' }}
                  >
                    Start Quiz
                  </Link>
                  {user && (
                    <button
                      onClick={() => handleHostSession(quiz._id)}
                      className="btn btn-accent"
                      style={{ flex: 1.5, padding: '0.6rem 0.5rem', fontSize: '0.85rem' }}
                      title="Host Live Room Lobby"
                    >
                      Host Live
                    </button>
                  )}
                  <button
                    onClick={() => handleExportSchema(quiz)}
                    className="btn btn-secondary"
                    title="Export JSON Schema"
                    style={{ padding: '0.6rem 0.8rem' }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default QuizList;
