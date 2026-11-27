const express = require('express');
const router = express.Router();
const Bookmark = require('../models/Bookmark');

// GET /api/bookmarks
router.get('/', async (req, res) => {
  try {
    const userId = req.query.userId || req.userId;
    const filter = userId ? { userId } : {};
    const bookmarks = await Bookmark.find(filter).sort({ createdAt: -1 });
    return res.json({ bookmarks });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch bookmarks' });
  }
});

// POST /api/bookmarks
router.post('/', async (req, res) => {
  try {
    const { title, url, subject, description, userId } = req.body;
    if (!title || !url) {
      return res.status(400).json({ error: 'Title and URL are required' });
    }
    const bookmark = new Bookmark({
      title: title.trim(),
      url: url.trim(),
      subject: subject || 'General',
      description: description || '',
      userId: userId || 'workspace',
    });
    await bookmark.save();
    return res.status(201).json({ bookmark });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to create bookmark' });
  }
});

// PUT /api/bookmarks/:id
router.put('/:id', async (req, res) => {
  try {
    const bookmark = await Bookmark.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!bookmark) return res.status(404).json({ error: 'Bookmark not found' });
    return res.json({ bookmark });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to update bookmark' });
  }
});

// DELETE /api/bookmarks/:id
router.delete('/:id', async (req, res) => {
  try {
    const bookmark = await Bookmark.findByIdAndDelete(req.params.id);
    if (!bookmark) return res.status(404).json({ error: 'Bookmark not found' });
    return res.json({ success: true, message: 'Bookmark deleted' });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to delete bookmark' });
  }
});

module.exports = router;
