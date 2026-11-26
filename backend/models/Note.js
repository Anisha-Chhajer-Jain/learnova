const mongoose = require('mongoose');

const NoteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, default: '' },
  subject: { type: String, default: 'General' },
  images: [{ type: String }],
  attachments: [{ type: Object }],
  favourite: { type: Boolean, default: false },
  userId: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Note', NoteSchema);
