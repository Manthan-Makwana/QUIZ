const express = require('express');
const router = express.Router();
const Submission = require('../models/Submission');
const Quiz = require('../models/Quiz');
const auth = require('../middleware/auth');

// @route   GET api/submissions/my
// @desc    Get current user's quiz submissions
// @access  Private
router.get('/my', auth, async (req, res) => {
  try {
    const submissions = await Submission.find({ user: req.user.id })
      .populate('quiz', 'title category description')
      .sort({ completedAt: -1 });

    res.json(submissions);
  } catch (error) {
    console.error('Get My Submissions Error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/submissions/:id
// @desc    Get detailed submission review by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate({
        path: 'quiz',
        select: 'title category description questions'
      });

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Security: Only the submission taker or the quiz creator can view this submission
    if (submission.user.toString() !== req.user.id && submission.quiz.creator.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this submission' });
    }

    // Build the detailed review
    const questionsReview = submission.quiz.questions.map((question, index) => {
      const selectedAnswer = submission.answers[index];
      const correctAnswer = question.correctAnswerIndex;
      return {
        questionText: question.questionText,
        options: question.options,
        selectedAnswer,
        correctAnswer,
        isCorrect: selectedAnswer === correctAnswer
      };
    });

    res.json({
      _id: submission._id,
      quizId: submission.quiz._id,
      quizTitle: submission.quiz.title,
      quizCategory: submission.quiz.category,
      score: submission.score,
      totalQuestions: submission.totalQuestions,
      percentage: Math.round((submission.score / submission.totalQuestions) * 100),
      completedAt: submission.completedAt,
      questionsReview
    });

  } catch (error) {
    console.error('Get Submission Detail Error:', error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Submission not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/submissions/quiz/:quizId/leaderboard
// @desc    Get top 5 submissions for a quiz
// @access  Public
router.get('/quiz/:quizId/leaderboard', async (req, res) => {
  try {
    const leaderboard = await Submission.find({ quiz: req.params.quizId })
      .populate('user', 'username')
      .sort({ score: -1, completedAt: 1 }) // Highest score first, then fastest completion
      .limit(5);

    const formatted = leaderboard.map(item => ({
      username: item.user ? item.user.username : 'Anonymous',
      score: item.score,
      totalQuestions: item.totalQuestions,
      percentage: Math.round((item.score / item.totalQuestions) * 100),
      completedAt: item.completedAt
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Leaderboard error:', error.message);
    res.status(500).json({ message: 'Server error loading leaderboard' });
  }
});

module.exports = router;
