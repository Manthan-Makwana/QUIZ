const express = require('express');
const router = express.Router();
const os = require('os');
const Session = require('../models/Session');
const Submission = require('../models/Submission');
const auth = require('../middleware/auth');

// Helper to get local IPv4 address
const getLocalIpAddress = () => {
  const interfaces = os.networkInterfaces();
  for (const devName in interfaces) {
    const iface = interfaces[devName];
    for (let i = 0; i < iface.length; i++) {
      const alias = iface[i];
      if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) {
        return alias.address;
      }
    }
  }
  return 'localhost';
};

// Helper function to generate a unique 6-digit code
const generateJoinCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// @route   POST api/sessions
// @desc    Create/Host a new live room session for a quiz
// @access  Private
router.post('/', auth, async (req, res) => {
  const { quizId } = req.body;

  try {
    if (!quizId) {
      return res.status(400).json({ message: 'Quiz ID is required to host a session' });
    }

    // Generate code and ensure uniqueness
    let code = generateJoinCode();
    let codeExists = await Session.findOne({ code, status: { $ne: 'finished' } });
    while (codeExists) {
      code = generateJoinCode();
      codeExists = await Session.findOne({ code, status: { $ne: 'finished' } });
    }

    const session = new Session({
      quiz: quizId,
      host: req.user.id,
      code,
      status: 'waiting',
      joinedUsers: []
    });

    await session.save();
    res.status(201).json(session);
  } catch (error) {
    console.error('Create Session Error:', error.message);
    res.status(500).json({ message: 'Failed to create live session room' });
  }
});

// @route   GET api/sessions/code/:code
// @desc    Get session details by the 6-digit join code
// @access  Private
router.get('/code/:code', auth, async (req, res) => {
  try {
    const session = await Session.findOne({ code: req.params.code, status: { $ne: 'finished' } })
      .populate('quiz', 'title description category questions')
      .populate('joinedUsers', 'username');

    if (!session) {
      return res.status(404).json({ message: 'Active session not found. Check the code.' });
    }

    res.json(session);
  } catch (error) {
    console.error('Get Session by Code Error:', error.message);
    res.status(500).json({ message: 'Server error retrieving session' });
  }
});

// @route   POST api/sessions/:id/join
// @desc    Join a live session lobby as a student
// @access  Private
router.post('/:id/join', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.status === 'finished') {
      return res.status(400).json({ message: 'This session has already ended' });
    }

    // Add user to joinedUsers array if they haven't joined yet
    if (!session.joinedUsers.includes(req.user.id)) {
      session.joinedUsers.push(req.user.id);
      await session.save();
    }

    res.json(session);
  } catch (error) {
    console.error('Join Session Error:', error.message);
    res.status(500).json({ message: 'Failed to join lobby' });
  }
});

// @route   POST api/sessions/:id/start
// @desc    Start the quiz session (Host only)
// @access  Private
router.post('/:id/start', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.host.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only the host can start the session' });
    }

    session.status = 'active';
    await session.save();
    res.json(session);
  } catch (error) {
    console.error('Start Session Error:', error.message);
    res.status(500).json({ message: 'Failed to start session' });
  }
});

// @route   POST api/sessions/:id/end
// @desc    End the quiz session (Host only)
// @access  Private
router.post('/:id/end', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.host.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only the host can end the session' });
    }

    session.status = 'finished';
    await session.save();
    res.json(session);
  } catch (error) {
    console.error('End Session Error:', error.message);
    res.status(500).json({ message: 'Failed to end session' });
  }
});

// @route   GET api/sessions/:id
// @desc    Get current session status, quiz info, and joined users list
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate('quiz', 'title category questions')
      .populate('joinedUsers', 'username');

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    res.json(session);
  } catch (error) {
    console.error('Get Session Detail Error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/sessions/:id/leaderboard
// @desc    Get score leaderboard of students who completed this live session
// @access  Private
router.get('/:id/leaderboard', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Get submissions linked to this session, sorted by score descending
    const submissions = await Submission.find({ session: req.params.id })
      .populate('user', 'username')
      .sort({ score: -1, completedAt: 1 });

    const leaderboard = submissions.map(item => ({
      username: item.user ? item.user.username : 'Anonymous',
      score: item.score,
      totalQuestions: item.totalQuestions,
      percentage: Math.round((item.score / item.totalQuestions) * 100),
      completedAt: item.completedAt
    }));

    res.json(leaderboard);
  } catch (error) {
    console.error('Session Leaderboard Error:', error.message);
    res.status(500).json({ message: 'Server error loading session leaderboard' });
  }
});

// @route   GET api/sessions/local-ip
// @desc    Get the host machine's local IPv4 network address
// @access  Public
router.get('/local-ip', async (req, res) => {
  try {
    const ip = getLocalIpAddress();
    res.json({ localIp: ip });
  } catch (error) {
    console.error('Get Local IP Error:', error.message);
    res.status(500).json({ message: 'Failed to resolve network IP' });
  }
});

module.exports = router;
