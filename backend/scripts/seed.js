const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('../models/User');
const Quiz = require('../models/Quiz');
const Submission = require('../models/Submission');

// Load env
dotenv.config();

const seedData = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/quizmaker');
    console.log('Connected to DB for seeding...');

    // Clear existing data
    await User.deleteMany();
    await Quiz.deleteMany();
    await Submission.deleteMany();
    console.log('Database cleared.');

    // Create seed users
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    const users = [
      new User({
        username: 'QuizMaster',
        email: 'quizmaster@quiz.com',
        password: hashedPassword
      }),
      new User({
        username: 'TeacherJohn',
        email: 'teacher@quiz.com',
        password: hashedPassword
      }),
      new User({
        username: 'EducatorSarah',
        email: 'educator@quiz.com',
        password: hashedPassword
      })
    ];

    const savedUsers = await User.insertMany(users);
    console.log('Demo profiles created:');
    console.log('  Profile 1: quizmaster@quiz.com / password123');
    console.log('  Profile 2: teacher@quiz.com / password123');
    console.log('  Profile 3: educator@quiz.com / password123');

    // Create sample quizzes
    const quizzes = [
      {
        title: 'JavaScript Fundamentals',
        description: 'Test your understanding of basic JavaScript concepts including variables, loops, functions, and scopes.',
        category: 'Programming',
        creator: savedUsers[0]._id,
        questions: [
          {
            questionText: 'Which keyword is used to declare a block-scoped local variable in JavaScript?',
            options: ['var', 'let', 'const', 'both let and const'],
            correctAnswerIndex: 3
          },
          {
            questionText: 'What is the output of: console.log(typeof NaN);',
            options: ['"nan"', '"number"', '"undefined"', '"object"'],
            correctAnswerIndex: 1
          },
          {
            questionText: 'Which array method adds one or more elements to the end of an array and returns the new length?',
            options: ['pop()', 'shift()', 'push()', 'unshift()'],
            correctAnswerIndex: 2
          },
          {
            questionText: 'What does JSON stand for?',
            options: [
              'JavaScript Object Notation',
              'Java Standard Object Network',
              'JavaScript Online Node',
              'Joint Serialization Object Name'
            ],
            correctAnswerIndex: 0
          },
          {
            questionText: 'How do you write a single-line comment in JavaScript?',
            options: ['<!-- comment -->', '/* comment */', '# comment', '// comment'],
            correctAnswerIndex: 3
          }
        ]
      },
      {
        title: 'Web Design & CSS Basics',
        description: 'A beginner quiz covering HTML5 layout rules and CSS styling parameters.',
        category: 'Web Design',
        creator: savedUsers[1]._id,
        questions: [
          {
            questionText: 'What does CSS stand for?',
            options: [
              'Creative Style Sheets',
              'Computer Style Sheets',
              'Cascading Style Sheets',
              'Colorful Style Sheets'
            ],
            correctAnswerIndex: 2
          },
          {
            questionText: 'Which HTML5 element is used to define navigation links?',
            options: ['<nav>', '<navigate>', '<links>', '<menu>'],
            correctAnswerIndex: 0
          },
          {
            questionText: 'What CSS property controls the spacing inside an element, between its content and border?',
            options: ['margin', 'padding', 'border-spacing', 'width'],
            correctAnswerIndex: 1
          },
          {
            questionText: 'Which of the following is NOT a valid display property value in CSS?',
            options: ['block', 'inline-flex', 'grid', 'center'],
            correctAnswerIndex: 3
          }
        ]
      },
      {
        title: 'General Trivia & Science',
        description: 'A fun general knowledge quiz covering science and geography.',
        category: 'General',
        creator: savedUsers[2]._id,
        questions: [
          {
            questionText: 'Which planet is known as the Red Planet?',
            options: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
            correctAnswerIndex: 1
          },
          {
            questionText: 'What is the chemical symbol for gold?',
            options: ['Gd', 'Au', 'Ag', 'Fe'],
            correctAnswerIndex: 1
          },
          {
            questionText: 'What is the largest ocean on Earth?',
            options: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'],
            correctAnswerIndex: 2
          }
        ]
      }
    ];

    await Quiz.insertMany(quizzes);
    console.log('Quizzes seeded successfully.');

    // Disconnect
    mongoose.connection.close();
    console.log('DB Connection closed. Seeding done.');
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedData();
