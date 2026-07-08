import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Auth from './pages/Auth';
import QuizList from './pages/QuizList';
import QuizCreate from './pages/QuizCreate';
import QuizTake from './pages/QuizTake';
import QuizResults from './pages/QuizResults';
import Profile from './pages/Profile';
import JoinRoom from './pages/JoinRoom';
import HostRoom from './pages/HostRoom';
import LobbyRoom from './pages/LobbyRoom';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="app-container">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/quizzes" element={<QuizList />} />
              <Route path="/create-quiz" element={<QuizCreate />} />
              <Route path="/take-quiz/:id" element={<QuizTake />} />
              <Route path="/results/:id" element={<QuizResults />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/join" element={<JoinRoom />} />
              <Route path="/join/:code" element={<JoinRoom />} />
              <Route path="/session/host/:id" element={<HostRoom />} />
              <Route path="/session/lobby/:id" element={<LobbyRoom />} />
              <Route
                path="*"
                element={
                  <div style={{ textAlign: 'center', padding: '3rem' }}>
                    <h2>404 - Page Not Found</h2>
                    <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>The page you are looking for does not exist.</p>
                  </div>
                }
              />
            </Routes>
          </main>
          <footer style={{ borderTop: '1px solid var(--border-color)', padding: '1.5rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-dim)', background: 'rgba(11, 15, 25, 0.4)' }}>
            &copy; {new Date().getFullYear()} QuizGlow Platform. All rights reserved. Created with passion.
          </footer>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
