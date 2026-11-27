const express = require('express');
const router = express.Router();
const Revision = require('../models/Revision');

// GET /api/revision - List upcoming and completed revisions
router.get('/', async (req, res) => {
  try {
    const userId = req.query.userId || req.userId;
    const filter = userId ? { userId } : {};
    const items = await Revision.find(filter).sort({ nextRevisionDate: 1 });
    return res.json({ revisions: items });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch revision tasks' });
  }
});

// POST /api/revision - Create/Schedule a topic for spaced repetition
router.post('/', async (req, res) => {
  try {
    const { topic, subject, intervalDays = 1, userId } = req.body;
    if (!topic?.trim()) {
      return res.status(400).json({ error: 'Topic is required' });
    }
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + intervalDays);

    const revision = new Revision({
      topic: topic.trim(),
      subject: subject || 'General',
      intervalDays,
      repetitionCount: 1,
      lastRevised: new Date(),
      nextRevisionDate: nextDate,
      status: 'understood',
      userId: userId || 'workspace',
    });
    await revision.save();
    return res.status(201).json({ revision });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to create revision task' });
  }
});

// POST /api/revision/:id/review - Review topic (applies SuperMemo/Spaced Repetition interval multiplier)
router.post('/:id/review', async (req, res) => {
  try {
    const { performance } = req.body; // 'understood' (good) or 'needs_practice' (hard)
    const revision = await Revision.findById(req.params.id);
    if (!revision) return res.status(404).json({ error: 'Revision item not found' });

    let newInterval = revision.intervalDays;
    if (performance === 'needs_practice') {
      newInterval = 1; // reset back to 1 day for difficult material
      revision.status = 'needs_practice';
    } else {
      // Spaced repetition progression: 1 -> 3 -> 7 -> 14 -> 30 days
      newInterval = Math.min(30, Math.round(revision.intervalDays * 2.2));
      revision.status = 'understood';
    }

    revision.repetitionCount += 1;
    revision.intervalDays = newInterval;
    revision.lastRevised = new Date();

    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + newInterval);
    revision.nextRevisionDate = nextDate;

    await revision.save();
    return res.json({ revision });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to update review' });
  }
});

// DELETE /api/revision/:id
router.delete('/:id', async (req, res) => {
  try {
    const item = await Revision.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ error: 'Revision item not found' });
    return res.json({ success: true, message: 'Revision task removed' });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to delete revision task' });
  }
});

module.exports = router;
