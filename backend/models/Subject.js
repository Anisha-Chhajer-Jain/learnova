const mongoose = require('mongoose');

const SubjectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  color: { type: String, default: '#6d5ce8' },
  icon: { type: String, default: 'book' },
  userId: { type: String, required: true, index: true },
}, { timestamps: true });

SubjectSchema.index({ userId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Subject', SubjectSchema);
