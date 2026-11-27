const express = require('express');
const router = express.Router();
const { Quiz, QuizAttempt } = require('../models/Quiz');

// GET /api/quizzes - List quizzes
router.get('/', async (req, res) => {
  try {
    const userId = req.query.userId || req.userId;
    const filter = userId ? { userId } : {};
    const quizzes = await Quiz.find(filter).sort({ createdAt: -1 });
    return res.json({ quizzes });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch quizzes' });
  }
});

// POST /api/quizzes - Save a quiz
router.post('/', async (req, res) => {
  try {
    const { title, topic, subject, difficulty, questions, userId } = req.body;
    if (!title || !questions?.length) {
      return res.status(400).json({ error: 'Title and questions are required' });
    }
    const quiz = new Quiz({
      title,
      topic: topic || title,
      subject: subject || 'General',
      difficulty: difficulty || 'medium',
      questions,
      userId: userId || 'workspace',
    });
    await quiz.save();
    return res.status(201).json({ quiz });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to save quiz' });
  }
});

// POST /api/quizzes/attempt - Record actual quiz attempt
router.post('/attempt', async (req, res) => {
  try {
    const { quizId, quizTitle, subject, score, totalQuestions, userId } = req.body;
    const accuracy = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
    const attempt = new QuizAttempt({
      quizId,
      quizTitle: quizTitle || 'Study Quiz',
      subject: subject || 'General',
      score,
      totalQuestions,
      accuracy,
      userId: userId || 'workspace',
    });
    await attempt.save();
    return res.status(201).json({ attempt });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to record attempt' });
  }
});

// GET /api/quizzes/history - Get user's quiz attempt history
router.get('/history', async (req, res) => {
  try {
    const userId = req.query.userId || req.userId;
    const filter = userId ? { userId } : {};
    const attempts = await QuizAttempt.find(filter).sort({ createdAt: -1 }).limit(30);
    return res.json({ attempts });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch history' });
  }
});

module.exports = router;
