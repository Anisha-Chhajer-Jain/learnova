// backend/routes/studySessions.js
const express = require('express');
const router = express.Router();
const StudySession = require('../models/StudySession');

// GET /api/study-sessions - list study sessions
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.userId) filter.userId = req.query.userId;
    const sessions = await StudySession.find(filter).sort({ date: 1, startTime: 1 });
    return res.json({ studySessions: sessions, sessions });
  } catch (err) {
    console.error('Fetch study sessions error:', err);
    return res.status(500).json({ error: 'Failed to fetch study sessions' });
  }
});

// POST /api/study-sessions - create a study session
router.post('/', async (req, res) => {
  try {
    const session = new StudySession(req.body);
    await session.save();
    return res.status(201).json({ studySession: session, session });
  } catch (err) {
    console.error('Create study session error:', err);
    return res.status(400).json({ error: 'Failed to create study session' });
  }
});

// PUT /api/study-sessions/:id - update study session
router.put('/:id', async (req, res) => {
  try {
    const session = await StudySession.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!session) return res.status(404).json({ error: 'Study session not found' });
    return res.json({ studySession: session, session });
  } catch (err) {
    console.error('Update study session error:', err);
    return res.status(400).json({ error: 'Failed to update study session' });
  }
});

// DELETE /api/study-sessions/:id - delete study session
router.delete('/:id', async (req, res) => {
  try {
    const session = await StudySession.findByIdAndDelete(req.params.id);
    if (!session) return res.status(404).json({ error: 'Study session not found' });
    return res.json({ success: true, message: 'Study session deleted successfully' });
  } catch (err) {
    console.error('Delete study session error:', err);
    return res.status(400).json({ error: 'Failed to delete study session' });
  }
});

module.exports = router;
