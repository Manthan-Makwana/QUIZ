import React, { useState, useEffect, useContext, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { api } from '../utils/api';

const QuizTake = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useContext(AuthContext);

  const [quiz, setQuiz] = useState(null);
  const [loadingQuiz, setLoadingQuiz] = useState(true);
  const [error, setError] = useState(null);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Countdown timer parameters
  const SECONDS_PER_QUESTION = 30;
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_QUESTION);
  const timerRef = useRef(null);

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      const sessionId = new URLSearchParams(window.location.search).get('session');
      const currentPath = sessionId 
        ? `/take-quiz/${id}?session=${sessionId}` 
        : `/take-quiz/${id}`;
      navigate(`/auth?redirect=${encodeURIComponent(currentPath)}`);
    }
  }, [user, authLoading, id, navigate]);

  // Fetch Quiz details
  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const data = await api.get(`/quizzes/${id}`);
        setQuiz(data);
        setAnswers(new Array(data.questions.length).fill(null));
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to load quiz details.');
      } finally {
        setLoadingQuiz(false);
      }
    };
    if (id) fetchQuiz();
  }, [id]);

  // Timer loop logic
  useEffect(() => {
    if (loadingQuiz || !quiz || isSubmitting) return;

    // Start timer interval
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleTimeOut();
          return SECONDS_PER_QUESTION;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [currentQuestionIndex, loadingQuiz, quiz, isSubmitting]);

  // Keyboard Navigation & Interaction listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (loadingQuiz || !quiz || isSubmitting) return;

      const key = e.key.toLowerCase();
      const currentQuestion = quiz.questions[currentQuestionIndex];
      const numOptions = currentQuestion.options.length;

      // 1. Check if option keys 'a' to 'f' are pressed
      const charCode = key.charCodeAt(0);
      const optionIdxFromLetter = charCode - 97; // 'a' is 97
      if (key.length === 1 && optionIdxFromLetter >= 0 && optionIdxFromLetter < numOptions) {
        handleOptionSelect(optionIdxFromLetter);
        return;
      }

      // 2. Check if option keys '1' to '6' are pressed
      const optionIdxFromNum = parseInt(key, 10) - 1;
      if (!isNaN(optionIdxFromNum) && optionIdxFromNum >= 0 && optionIdxFromNum < numOptions) {
        handleOptionSelect(optionIdxFromNum);
        return;
      }

      // 3. Check navigation shortcuts
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        const isLastQuestion = currentQuestionIndex === quiz.questions.length - 1;
        if (isLastQuestion) {
          // Verify they selected an option before letting them enter-submit
          if (answers[currentQuestionIndex] !== null) {
            handleSubmitAnswers();
          }
        } else {
          handleNext();
        }
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentQuestionIndex, loadingQuiz, quiz, answers, isSubmitting]);

  const handleTimeOut = () => {
    const nextIndex = currentQuestionIndex + 1;
    if (quiz && nextIndex < quiz.questions.length) {
      setCurrentQuestionIndex(nextIndex);
      setTimeLeft(SECONDS_PER_QUESTION);
    } else {
      handleSubmitAnswers();
    }
  };

  const handleOptionSelect = (optionIndex) => {
    const updated = [...answers];
    updated[currentQuestionIndex] = optionIndex;
    setAnswers(updated);
  };

  const handleNext = () => {
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setTimeLeft(SECONDS_PER_QUESTION);
    }
  };

  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      setTimeLeft(SECONDS_PER_QUESTION);
    }
  };

  const handleSubmitAnswers = async () => {
    setIsSubmitting(true);
    clearInterval(timerRef.current);

    const finalAnswers = answers.map((ans) => (ans === null ? -1 : ans));
    const sessionId = new URLSearchParams(window.location.search).get('session');

    try {
      const response = await api.post(`/quizzes/${id}/submit`, { 
        answers: finalAnswers,
        ...(sessionId ? { sessionId } : {})
      });
      
      if (sessionId) {
        navigate(`/session/lobby/${sessionId}`);
      } else {
        navigate(`/results/${response.submissionId}`, { state: { results: response } });
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Submission failed. Please try again.');
      setIsSubmitting(false);
    }
  };

  // Helper function to format code backticks inside the text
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

  if (authLoading || loadingQuiz) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 0' }}>
        <h3 className="timer-warning">Loading quiz details...</h3>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: '600px', margin: '2rem auto' }}>
        <div style={{ backgroundColor: 'rgba(220, 38, 38, 0.08)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '1.5rem', borderRadius: '8px', textAlign: 'center' }}>
          {error}
        </div>
      </div>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progressPercent = Math.round(((currentQuestionIndex + 1) / quiz.questions.length) * 100);

  return (
    <div style={{ maxWidth: '750px', margin: '0 auto' }}>
      
      {/* Header Info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <span className="quiz-badge" style={{ marginBottom: '0.4rem' }}>{quiz.category}</span>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--text-bold)' }}>{quiz.title}</h2>
        </div>

        {/* Visual Timer */}
        <div className={`timer-box ${timeLeft <= 5 ? 'timer-warning' : ''}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span>{timeLeft}s</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="progress-container">
        <div className="progress-bar" style={{ width: `${progressPercent}%` }}></div>
      </div>

      {/* Question Card */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '1.5rem', fontFamily: 'var(--font-mono)' }}>
          <span>QUESTION {currentQuestionIndex + 1} / {quiz.questions.length}</span>
          <span>TIME LEFT: {timeLeft}s</span>
        </div>

        <h3 style={{ fontSize: '1.25rem', color: 'var(--text-bold)', marginBottom: '1.75rem', fontWeight: '600', lineHeight: '1.4' }}>
          {formatQuestionText(currentQuestion.questionText)}
        </h3>

        {/* Options List with Keyboard cues */}
        <div className="option-list">
          {currentQuestion.options.map((option, index) => {
            const letter = String.fromCharCode(65 + index); // A, B, C, D...
            const isSelected = answers[currentQuestionIndex] === index;

            return (
              <button
                key={index}
                className={`option-button ${isSelected ? 'selected' : ''}`}
                onClick={() => handleOptionSelect(index)}
              >
                <span className="option-marker">{letter}</span>
                <span style={{ flex: 1 }}>{formatQuestionText(option)}</span>
                <kbd className="option-kbd">{letter}</kbd>
              </button>
            );
          })}
        </div>

        {/* Navigation Buttons */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
          <button
            onClick={handlePrev}
            disabled={currentQuestionIndex === 0 || isSubmitting}
            className="btn btn-secondary"
          >
            ← Previous
          </button>

          {currentQuestionIndex < quiz.questions.length - 1 ? (
            <button
              onClick={handleNext}
              className="btn btn-primary"
            >
              Next Question →
            </button>
          ) : (
            <button
              onClick={handleSubmitAnswers}
              className="btn btn-accent"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Grading Quiz...' : 'Finish & Submit'}
            </button>
          )}
        </div>

        {/* Unique UI Keyboard Shortcut Helper */}
        <div className="shortcuts-helper">
          <span>
            Shortcut keys: <kbd>A</kbd>–<kbd>{String.fromCharCode(64 + currentQuestion.options.length)}</kbd> or <kbd>1</kbd>–<kbd>{currentQuestion.options.length}</kbd> to select &nbsp;|&nbsp; <kbd>➔</kbd> or <kbd>Enter</kbd> to go next &nbsp;|&nbsp; <kbd>←</kbd> to go back
          </span>
        </div>
      </div>
    </div>
  );
};

export default QuizTake;
