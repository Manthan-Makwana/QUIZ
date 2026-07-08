import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { api } from '../utils/api';

const QuizCreate = () => {
  const { user, loading } = useContext(AuthContext);
  const navigate = useNavigate();

  // Redirect if not logged in
  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  // Form States
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Programming');
  const [questions, setQuestions] = useState([
    {
      questionText: '',
      options: ['', ''],
      correctAnswerIndex: 0
    }
  ]);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // JSON Import States
  const [showImportModal, setShowImportModal] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [jsonError, setJsonError] = useState('');

  const categories = ['Programming', 'Web Design', 'Science', 'General', 'Language', 'History'];

  const handleQuestionChange = (index, value) => {
    const updated = [...questions];
    updated[index].questionText = value;
    setQuestions(updated);
  };

  const handleOptionChange = (qIndex, oIndex, value) => {
    const updated = [...questions];
    updated[qIndex].options[oIndex] = value;
    setQuestions(updated);
  };

  const addOption = (qIndex) => {
    const updated = [...questions];
    if (updated[qIndex].options.length < 6) {
      updated[qIndex].options.push('');
      setQuestions(updated);
    }
  };

  const removeOption = (qIndex, oIndex) => {
    const updated = [...questions];
    if (updated[qIndex].options.length > 2) {
      updated[qIndex].options.splice(oIndex, 1);
      if (updated[qIndex].correctAnswerIndex >= updated[qIndex].options.length) {
        updated[qIndex].correctAnswerIndex = updated[qIndex].options.length - 1;
      }
      setQuestions(updated);
    }
  };

  const setCorrectAnswer = (qIndex, oIndex) => {
    const updated = [...questions];
    updated[qIndex].correctAnswerIndex = oIndex;
    setQuestions(updated);
  };

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        questionText: '',
        options: ['', ''],
        correctAnswerIndex: 0
      }
    ]);
  };

  const removeQuestion = (index) => {
    if (questions.length > 1) {
      const updated = [...questions];
      updated.splice(index, 1);
      setQuestions(updated);
    }
  };

  // JSON Import execution logic
  const handleJsonImport = () => {
    setJsonError('');
    try {
      const parsed = JSON.parse(jsonInput);
      
      if (!parsed.title || typeof parsed.title !== 'string') {
        throw new Error('Schema must contain a valid "title" string.');
      }
      if (!parsed.category || typeof parsed.category !== 'string') {
        throw new Error('Schema must contain a valid "category" string.');
      }
      if (!parsed.questions || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        throw new Error('Schema must contain a "questions" array with at least one question.');
      }

      const formattedQuestions = parsed.questions.map((q, idx) => {
        if (!q.questionText || typeof q.questionText !== 'string') {
          throw new Error(`Question ${idx + 1}: Missing "questionText" string.`);
        }
        if (!q.options || !Array.isArray(q.options) || q.options.length < 2) {
          throw new Error(`Question ${idx + 1}: "options" must be an array of at least 2 strings.`);
        }
        if (q.correctAnswerIndex === undefined || typeof q.correctAnswerIndex !== 'number' || q.correctAnswerIndex < 0 || q.correctAnswerIndex >= q.options.length) {
          throw new Error(`Question ${idx + 1}: "correctAnswerIndex" must be a valid number within options array bounds.`);
        }
        return {
          questionText: q.questionText,
          options: q.options.map(o => String(o)),
          correctAnswerIndex: q.correctAnswerIndex
        };
      });

      setTitle(parsed.title);
      setDescription(parsed.description || '');
      
      if (categories.includes(parsed.category)) {
        setCategory(parsed.category);
      } else {
        setCategory(categories[0]);
      }
      
      setQuestions(formattedQuestions);
      
      setShowImportModal(false);
      setJsonInput('');
      setJsonError('');
    } catch (err) {
      setJsonError(err.message || 'JSON Parse Error. Make sure format is correct.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validations
    if (!title.trim()) {
      setError('Quiz Title is required');
      return;
    }
    if (!category) {
      setError('Quiz Category is required');
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText.trim()) {
        setError(`Question ${i + 1} is empty`);
        return;
      }
      for (let j = 0; j < q.options.length; j++) {
        if (!q.options[j].trim()) {
          setError(`Option ${j + 1} of Question ${i + 1} is empty`);
          return;
        }
      }
    }

    setIsSubmitting(true);

    try {
      await api.post('/quizzes', {
        title,
        description,
        category,
        questions
      });
      navigate('/quizzes');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to create quiz. Please check backend.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '3rem' }}>Loading auth...</div>;

  return (
    <div style={{ maxWidth: '850px', margin: '0 auto' }}>
      
      {/* Top Header & Import Button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '2.2rem', fontFamily: 'var(--font-sans)', fontWeight: '700' }}>Create a Quiz</h2>
        <button
          type="button"
          onClick={() => setShowImportModal(true)}
          className="btn btn-secondary"
          style={{ fontSize: '0.85rem' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: '2px' }}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          Import JSON Schema
        </button>
      </div>

      {error && (
        <div style={{ backgroundColor: 'rgba(220, 38, 38, 0.08)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '1rem', borderRadius: '6px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* MANUAL EDITOR FORM */}
      <form onSubmit={handleSubmit}>
        {/* Quiz Base Details */}
        <div className="glass-card" style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.15rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', color: 'var(--text-bold)' }}>General Settings</h3>
          
          <div className="form-group">
            <label className="form-label">Quiz Title</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. JavaScript Arrays (Use backticks `code` for code blocks)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '1.5rem' }} className="mobile-column-layout">
            <div className="form-group">
              <label className="form-label">Description</label>
              <input
                type="text"
                className="form-control"
                placeholder="Brief summary of what the quiz covers..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ appearance: 'none', background: 'var(--bg-input)' }}
              >
                {categories.map(cat => (
                  <option key={cat} value={cat} style={{ background: 'var(--bg-card)' }}>{cat}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Questions Builder */}
        <div>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-bold)' }}>
            Questions Builder
            <button
              type="button"
              onClick={addQuestion}
              className="btn btn-secondary"
              style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
            >
              + Add Question
            </button>
          </h3>

          {questions.map((q, qIndex) => (
            <div key={qIndex} className="glass-card" style={{ marginBottom: '1.5rem', position: 'relative' }}>
              
              {/* Question Index Badge / Delete */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
                <span className="quiz-badge" style={{ margin: 0 }}>Question {qIndex + 1}</span>
                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeQuestion(qIndex)}
                    className="btn btn-danger"
                    style={{ padding: '0.3rem 0.8rem', fontSize: '0.75rem' }}
                  >
                    Delete Question
                  </button>
                )}
              </div>

              {/* Question Text */}
              <div className="form-group">
                <label className="form-label">Question Text (Use backticks `code` for code blocks)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. What is the output of: `typeof NaN`?"
                  value={q.questionText}
                  onChange={(e) => handleQuestionChange(qIndex, e.target.value)}
                />
              </div>

              {/* Options */}
              <div className="form-group" style={{ marginTop: '1.5rem' }}>
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  Options (Select correct index radio option)
                  {q.options.length < 6 && (
                    <button
                      type="button"
                      onClick={() => addOption(qIndex)}
                      style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.85rem', textDecoration: 'underline' }}
                    >
                      + Add Option
                    </button>
                  )}
                </label>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                  {q.options.map((option, oIndex) => (
                    <div key={oIndex} style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                      
                      {/* Radio to choose correct index */}
                      <input
                        type="radio"
                        name={`correct-answer-${qIndex}`}
                        checked={q.correctAnswerIndex === oIndex}
                        onChange={() => setCorrectAnswer(qIndex, oIndex)}
                        style={{ width: '18px', height: '18px', accentColor: 'var(--primary)', cursor: 'pointer' }}
                      />

                      {/* Option text input */}
                      <input
                        type="text"
                        className="form-control"
                        placeholder={`Option ${oIndex + 1}`}
                        value={option}
                        onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
                      />

                      {/* Option Remove Button */}
                      {q.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeOption(qIndex, oIndex)}
                          className="btn btn-secondary"
                          style={{ padding: '0.5rem 0.75rem' }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Submit Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2.5rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/quizzes')}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-accent"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving Quiz...' : 'Create & Publish Quiz'}
          </button>
        </div>
      </form>

      {/* JSON Schema Import Modal */}
      {showImportModal && (
        <div className="json-import-overlay" onClick={() => setShowImportModal(false)}>
          <div className="json-import-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '0.75rem', color: 'var(--text-bold)' }}>Import JSON Schema</h3>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Paste a formatted JSON block below:
            </p>
            
            <pre style={{ marginBottom: '1rem', fontSize: '0.7rem' }}>
{`{
  "title": "React Hooks Test",
  "category": "Programming",
  "questions": [
    {
      "questionText": "What does \`useState\` return?",
      "options": ["An array", "An object", "A function"],
      "correctAnswerIndex": 0
    }
  ]
}`}
            </pre>

            {jsonError && (
              <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '1rem', fontWeight: 'bold' }}>
                ⚠️ {jsonError}
              </div>
            )}

            <textarea
              rows="6"
              className="form-control"
              placeholder='Paste JSON here...'
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', marginBottom: '1.5rem' }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setShowImportModal(false);
                  setJsonInput('');
                  setJsonError('');
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleJsonImport}
              >
                Import
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizCreate;
