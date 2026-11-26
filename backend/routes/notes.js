// backend/routes/notes.js
const express = require('express');
const router = express.Router();
const Note = require('../models/Note');

// GET /api/notes - list notes
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.userId) filter.userId = req.query.userId;
    const notes = await Note.find(filter).sort({ updatedAt: -1, createdAt: -1 });
    return res.json({ notes });
  } catch (err) {
    console.error('Fetch notes error:', err);
    return res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// POST /api/notes - create a new note
router.post('/', async (req, res) => {
  try {
    const note = new Note(req.body);
    await note.save();
    return res.status(201).json({ note });
  } catch (err) {
    console.error('Create note error:', err);
    return res.status(400).json({ error: 'Failed to create note' });
  }
});

// PUT /api/notes/:id - update note
router.put('/:id', async (req, res) => {
  try {
    const note = await Note.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!note) return res.status(404).json({ error: 'Note not found' });
    return res.json({ note });
  } catch (err) {
    console.error('Update note error:', err);
    return res.status(400).json({ error: 'Failed to update note' });
  }
});

// DELETE /api/notes/:id - delete note
router.delete('/:id', async (req, res) => {
  try {
    const note = await Note.findByIdAndDelete(req.params.id);
    if (!note) return res.status(404).json({ error: 'Note not found' });
    return res.json({ success: true, message: 'Note deleted successfully' });
  } catch (err) {
    console.error('Delete note error:', err);
    return res.status(400).json({ error: 'Failed to delete note' });
  }
});

module.exports = router;
