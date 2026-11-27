const express = require('express');
const router = express.Router();
const geminiService = require('../services/geminiService');
const Chat = require('../models/Chat');

// POST /api/ai/ask - Ask question / Chat with AI tutor
router.post('/ask', async (req, res) => {
  try {
    const { question, chatId, history = [], userId } = req.body;
    if (!question?.trim()) {
      return res.status(400).json({ error: 'Question is required' });
    }

    const answer = await geminiService.askQuestion(question.trim(), history);

    // Save to conversation if user or chatId provided
    let activeChat = null;
    if (chatId) {
      activeChat = await Chat.findById(chatId);
    } else if (userId) {
      activeChat = new Chat({
        title: question.trim().slice(0, 40) + '...',
        userId,
        messages: [],
      });
    }

    if (activeChat) {
      activeChat.messages.push({ role: 'user', content: question.trim() });
      activeChat.messages.push({ role: 'model', content: answer });
      await activeChat.save();
    }

    return res.json({
      success: true,
      answer,
      chatId: activeChat?._id || null,
    });
  } catch (err) {
    console.error('AI ask error:', err);
    return res.status(500).json({ error: 'Failed to process AI question' });
  }
});

// GET /api/ai/chats - List chat conversations
router.get('/chats', async (req, res) => {
  try {
    const userId = req.query.userId || req.userId;
    const filter = userId ? { userId } : {};
    const chats = await Chat.find(filter).sort({ updatedAt: -1 }).select('title createdAt updatedAt');
    return res.json({ chats });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch chats' });
  }
});

// GET /api/ai/chats/:id - Get single chat history
router.get('/chats/:id', async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);
    if (!chat) return res.status(404).json({ error: 'Chat not found' });
    return res.json({ chat });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

// DELETE /api/ai/chats/:id - Delete chat conversation
router.delete('/chats/:id', async (req, res) => {
  try {
    await Chat.findByIdAndDelete(req.params.id);
    return res.json({ success: true, message: 'Chat deleted' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete chat' });
  }
});

// POST /api/ai/doubt - Solve academic doubt
router.post('/doubt', async (req, res) => {
  try {
    const { doubt, detailLevel } = req.body;
    if (!doubt?.trim()) return res.status(400).json({ error: 'Doubt is required' });
    const solution = await geminiService.solveDoubt(doubt.trim(), detailLevel || 'detailed');
    return res.json({ success: true, solution });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to solve doubt' });
  }
});

// POST /api/ai/summarize - Summarize text/notes
router.post('/summarize', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'Text is required' });
    const summary = await geminiService.summarizeText(text.trim());
    return res.json({ success: true, summary });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to summarize text' });
  }
});

// POST /api/ai/generate-quiz - Generate MCQs
router.post('/generate-quiz', async (req, res) => {
  try {
    const { topic, count, difficulty } = req.body;
    if (!topic?.trim()) return res.status(400).json({ error: 'Topic is required' });
    const questions = await geminiService.generateQuiz({
      topic: topic.trim(),
      count: count || 5,
      difficulty: difficulty || 'medium',
    });
    return res.json({ success: true, questions });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate quiz' });
  }
});

// POST /api/ai/generate-flashcards
router.post('/generate-flashcards', async (req, res) => {
  try {
    const { topic, count } = req.body;
    if (!topic?.trim()) return res.status(400).json({ error: 'Topic is required' });
    const flashcards = await geminiService.generateFlashcards({
      topic: topic.trim(),
      count: count || 6,
    });
    return res.json({ success: true, flashcards });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate flashcards' });
  }
});

// POST /api/ai/generate-notes
router.post('/generate-notes', async (req, res) => {
  try {
    const { topic, subject } = req.body;
    if (!topic?.trim()) return res.status(400).json({ error: 'Topic is required' });
    const notes = await geminiService.generateStructuredNotes({
      topic: topic.trim(),
      subject: subject || 'General',
    });
    return res.json({ success: true, notes });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate notes' });
  }
});

// POST /api/ai/learning-path
router.post('/learning-path', async (req, res) => {
  try {
    const { skill, targetLevel } = req.body;
    if (!skill?.trim()) return res.status(400).json({ error: 'Skill is required' });
    const roadmap = await geminiService.generateLearningPath({
      skill: skill.trim(),
      targetLevel: targetLevel || 'Intermediate',
    });
    return res.json({ success: true, roadmap });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate learning path' });
  }
});

// POST /api/ai/evaluate-answer
router.post('/evaluate-answer', async (req, res) => {
  try {
    const { question, studentAnswer } = req.body;
    if (!question || !studentAnswer) {
      return res.status(400).json({ error: 'Question and student answer are required' });
    }
    const evaluation = await geminiService.evaluateAnswer({
      question: question.trim(),
      studentAnswer: studentAnswer.trim(),
    });
    return res.json({ success: true, evaluation });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to evaluate answer' });
  }
});

// POST /api/ai/generate-questions
router.post('/generate-questions', async (req, res) => {
  try {
    const { topic, syllabus } = req.body;
    const questions = await geminiService.generateQuestions({ topic, syllabus });
    return res.json({ success: true, questions });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate questions' });
  }
});

// POST /api/ai/lecture-summary
router.post('/lecture-summary', async (req, res) => {
  try {
    const { transcript } = req.body;
    const summary = await geminiService.summarizeLecture({ transcript });
    return res.json({ success: true, summary });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to summarize lecture' });
  }
});

module.exports = router;
