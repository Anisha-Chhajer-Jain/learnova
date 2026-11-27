const mongoose = require('mongoose');

const BookmarkSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  url: { type: String, required: true, trim: true },
  subject: { type: String, default: 'General' },
  description: { type: String, default: '' },
  userId: { type: String, required: true, index: true },
}, { timestamps: true });

module.exports = mongoose.model('Bookmark', BookmarkSchema);
