const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

// @route   POST api/auth/register
// @desc    Register a user
// @access  Public
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  try {
    // Basic validation
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Please enter all fields' });
    }

    // Check if user already exists
    let userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      return res.status(400).json({ message: 'Username or Email already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const newUser = new User({
      username,
      email,
      password: hashedPassword
    });

    await newUser.save();

    // Sign JWT
    const token = jwt.sign(
      { id: newUser._id, username: newUser.username },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email
      }
    });

  } catch (error) {
    console.error('Registration Error:', error.message);
    res.status(500).json({ message: 'Server error, please try again later' });
  }
});

// @route   POST api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res) => {
  const { emailOrUsername, password } = req.body;

  try {
    if (!emailOrUsername || !password) {
      return res.status(400).json({ message: 'Please enter all fields' });
    }

    // Find user by email or username
    const user = await User.findOne({
      $or: [
        { email: emailOrUsername.toLowerCase() },
        { username: emailOrUsername }
      ]
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Validate password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Sign JWT
    const token = jwt.sign(
      { id: user._id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Login Error:', error.message);
    res.status(500).json({ message: 'Server error, please try again later' });
  }
});

// @route   GET api/auth/me
// @desc    Get current user profile
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    console.error('Auth GetProfile Error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST api/auth/guest
// @desc    Register a temporary guest user (nickname join)
// @access  Public
router.post('/guest', async (req, res) => {
  const { nickname } = req.body;

  try {
    if (!nickname || nickname.trim().length < 2) {
      return res.status(400).json({ message: 'Nickname must be at least 2 characters long' });
    }

    const cleanNickname = nickname.trim();
    
    // Check for unique username and append a suffix if already taken
    let finalUsername = cleanNickname;
    let userExists = await User.findOne({ username: finalUsername });
    while (userExists) {
      const randomSuffix = Math.floor(100 + Math.random() * 900).toString();
      finalUsername = `${cleanNickname}_${randomSuffix}`;
      userExists = await User.findOne({ username: finalUsername });
    }

    const uniqueEmail = `guest_${Date.now()}_${Math.floor(Math.random() * 1000)}@guest.quiz.com`;
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(Math.random().toString(36), salt);

    const newUser = new User({
      username: finalUsername,
      email: uniqueEmail,
      password: hashedPassword
    });

    await newUser.save();

    // Sign token (valid for 1 day)
    const token = jwt.sign(
      { id: newUser._id, username: newUser.username },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(201).json({
      token,
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
        isGuest: true
      }
    });
  } catch (error) {
    console.error('Guest Register Error:', error.message);
    res.status(500).json({ message: 'Server error creating guest user' });
  }
});

module.exports = router;
