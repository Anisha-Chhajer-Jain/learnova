const mongoose = require('mongoose');

const FlashcardSchema = new mongoose.Schema({
  deckTitle: { type: String, required: true },
  subject: { type: String, default: 'General' },
  cards: [
    {
      question: { type: String, required: true },
      answer: { type: String, required: true },
      difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    },
  ],
  userId: { type: String, required: true, index: true },
}, { timestamps: true });

module.exports = mongoose.model('Flashcard', FlashcardSchema);
