const mongoose = require('mongoose');

const RevisionSchema = new mongoose.Schema({
  topic: { type: String, required: true },
  subject: { type: String, default: 'General' },
  intervalDays: { type: Number, default: 1 },
  repetitionCount: { type: Number, default: 1 },
  lastRevised: { type: Date, default: Date.now },
  nextRevisionDate: { type: Date, required: true, index: true },
  status: { type: String, enum: ['understood', 'needs_practice'], default: 'understood' },
  userId: { type: String, required: true, index: true },
}, { timestamps: true });

module.exports = mongoose.model('Revision', RevisionSchema);
