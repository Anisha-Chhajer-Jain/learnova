const mongoose = require('mongoose');

const NoteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, default: '' },
  subject: { type: String, default: 'General' },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', default: null },
  tags: [{ type: String }],
  isPinned: { type: Boolean, default: false },
  isVoiceNote: { type: Boolean, default: false },
  audioUrl: { type: String, default: '' },
  images: [{ type: String }],
  attachments: [{ type: Object }],
  favourite: { type: Boolean, default: false },
  userId: { type: String, index: true },
}, { timestamps: true });

module.exports = mongoose.model('Note', NoteSchema);
