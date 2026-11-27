const express = require('express');
const router = express.Router();
const Flashcard = require('../models/Flashcard');

// GET /api/flashcards
router.get('/', async (req, res) => {
  try {
    const userId = req.query.userId || req.userId;
    const filter = userId ? { userId } : {};
    const decks = await Flashcard.find(filter).sort({ updatedAt: -1 });
    return res.json({ decks });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch flashcards' });
  }
});

// POST /api/flashcards
router.post('/', async (req, res) => {
  try {
    const { deckTitle, subject, cards, userId } = req.body;
    if (!deckTitle || !cards?.length) {
      return res.status(400).json({ error: 'Deck title and cards are required' });
    }
    const deck = new Flashcard({
      deckTitle,
      subject: subject || 'General',
      cards,
      userId: userId || 'workspace',
    });
    await deck.save();
    return res.status(201).json({ deck });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to create flashcards' });
  }
});

// PUT /api/flashcards/:id - update deck or card ratings
router.put('/:id', async (req, res) => {
  try {
    const deck = await Flashcard.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!deck) return res.status(404).json({ error: 'Deck not found' });
    return res.json({ deck });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to update deck' });
  }
});

// DELETE /api/flashcards/:id
router.delete('/:id', async (req, res) => {
  try {
    const deck = await Flashcard.findByIdAndDelete(req.params.id);
    if (!deck) return res.status(404).json({ error: 'Deck not found' });
    return res.json({ success: true, message: 'Deck deleted' });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to delete deck' });
  }
});

module.exports = router;
