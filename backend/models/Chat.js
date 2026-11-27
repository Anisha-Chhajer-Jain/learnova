const mongoose = require('mongoose');

const ChatSchema = new mongoose.Schema({
  title: { type: String, default: 'New Conversation' },
  userId: { type: String, required: true, index: true },
  messages: [
    {
      role: { type: String, enum: ['user', 'model'], required: true },
      content: { type: String, required: true },
      timestamp: { type: Date, default: Date.now },
    },
  ],
}, { timestamps: true });

module.exports = mongoose.model('Chat', ChatSchema);
