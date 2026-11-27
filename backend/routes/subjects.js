const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');
const Note = require('../models/Note');

// GET /api/subjects - list subjects for user with note counts
router.get('/', async (req, res) => {
  try {
    const userId = req.query.userId || req.userId;
    const filter = userId ? { userId } : {};
    const subjects = await Subject.find(filter).sort({ name: 1 });

    // Aggregate note counts per subject
    const noteCounts = await Note.aggregate([
      { $match: filter },
      { $group: { _id: '$subject', count: { $sum: 1 } } },
    ]);

    const countMap = {};
    noteCounts.forEach((nc) => {
      if (nc._id) countMap[nc._id.toLowerCase()] = nc.count;
    });

    const enriched = subjects.map((s) => ({
      ...s.toObject(),
      notesCount: countMap[s.name.toLowerCase()] || 0,
    }));

    return res.json({ subjects: enriched });
  } catch (err) {
    console.error('Fetch subjects error:', err);
    return res.status(500).json({ error: 'Failed to fetch subjects' });
  }
});

// POST /api/subjects - create subject
router.post('/', async (req, res) => {
  try {
    const { name, color, icon, description, userId } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ error: 'Subject name is required' });
    }

    const existing = await Subject.findOne({
      userId: userId || 'workspace',
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
    });
    if (existing) {
      return res.status(400).json({ error: 'Subject already exists' });
    }

    const subject = new Subject({
      name: name.trim(),
      color: color || '#6d5ce8',
      icon: icon || 'book',
      description: description || '',
      userId: userId || 'workspace',
    });
    await subject.save();
    return res.status(201).json({ subject: { ...subject.toObject(), notesCount: 0 } });
  } catch (err) {
    console.error('Create subject error:', err);
    return res.status(400).json({ error: 'Failed to create subject' });
  }
});

// PUT /api/subjects/:id - update subject
router.put('/:id', async (req, res) => {
  try {
    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!subject) return res.status(404).json({ error: 'Subject not found' });
    return res.json({ subject });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to update subject' });
  }
});

// DELETE /api/subjects/:id - delete subject
router.delete('/:id', async (req, res) => {
  try {
    const subject = await Subject.findByIdAndDelete(req.params.id);
    if (!subject) return res.status(404).json({ error: 'Subject not found' });
    return res.json({ success: true, message: 'Subject deleted successfully' });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to delete subject' });
  }
});

module.exports = router;
