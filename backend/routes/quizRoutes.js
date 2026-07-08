const express = require('express');
const router = express.Router();
const Quiz = require('../models/Quiz');
const Submission = require('../models/Submission');
const auth = require('../middleware/auth');

// @route   POST api/quizzes
// @desc    Create a new quiz
// @access  Private
router.post('/', auth, async (req, res) => {
  const { title, description, category, questions } = req.body;

  try {
    if (!title || !category || !questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'Title, category and at least one question are required' });
    }

    // Validate questions structure
    for (const q of questions) {
      if (!q.questionText || !q.options || !Array.isArray(q.options) || q.options.length < 2) {
        return res.status(400).json({ message: 'Each question must have text and at least 2 options' });
      }
      if (q.correctAnswerIndex === undefined || q.correctAnswerIndex === null || q.correctAnswerIndex < 0 || q.correctAnswerIndex >= q.options.length) {
        return res.status(400).json({ message: 'Each question must specify a valid correctAnswerIndex within the options range' });
      }
    }

    const newQuiz = new Quiz({
      title,
      description,
      category,
      creator: req.user.id,
      questions
    });

    await newQuiz.save();
    res.status(201).json(newQuiz);
  } catch (error) {
    console.error('Create Quiz Error:', error.message);
    res.status(500).json({ message: 'Server error, failed to create quiz' });
  }
});

// @route   GET api/quizzes
// @desc    Get all quizzes with filters
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query;
    let query = {};

    if (category && category !== 'All') {
      query.category = { $regex: new RegExp('^' + category + '$', 'i') };
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const quizzes = await Quiz.find(query)
      .populate('creator', 'username')
      .sort({ createdAt: -1 })
      .select('-questions.correctAnswerIndex'); // Strip correct answers from search list

    res.json(quizzes);
  } catch (error) {
    console.error('Get Quizzes Error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/quizzes/:id
// @desc    Get quiz details (stripping correct answers)
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.id || req.params.id)
      .populate('creator', 'username')
      .select('-questions.correctAnswerIndex'); // Crucial: Hide correct answers during quiz taking

    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    res.json(quiz);
  } catch (error) {
    console.error('Get Quiz Detail Error:', error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Quiz not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST api/quizzes/:id/submit
// @desc    Submit answers for a quiz, evaluate score, save submission, return correct answers
// @access  Private
router.post('/:id/submit', auth, async (req, res) => {
  const { answers, sessionId } = req.body; // Array of selected option indices (numbers), and optional live lobby session ID
  const quizId = req.params.id;

  try {
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    if (!answers || !Array.isArray(answers) || answers.length !== quiz.questions.length) {
      return res.status(400).json({ message: `Please provide answers for all ${quiz.questions.length} questions` });
    }

    // Evaluate answers
    let score = 0;
    const questionsReview = quiz.questions.map((question, index) => {
      const selectedAnswer = answers[index];
      const correctAnswer = question.correctAnswerIndex;
      const isCorrect = selectedAnswer === correctAnswer;

      if (isCorrect) {
        score++;
      }

      return {
        questionText: question.questionText,
        options: question.options,
        selectedAnswer,
        correctAnswer,
        isCorrect
      };
    });

    // Save Submission
    const submission = new Submission({
      quiz: quizId,
      user: req.user.id,
      answers,
      score,
      totalQuestions: quiz.questions.length,
      ...(sessionId ? { session: sessionId } : {})
    });

    await submission.save();

    res.status(200).json({
      submissionId: submission._id,
      quizId: quiz._id,
      quizTitle: quiz.title,
      score,
      totalQuestions: quiz.questions.length,
      percentage: Math.round((score / quiz.questions.length) * 100),
      questionsReview
    });

  } catch (error) {
    console.error('Submit Quiz Error:', error.message);
    res.status(500).json({ message: 'Server error, submission failed' });
  }
});

module.exports = router;
