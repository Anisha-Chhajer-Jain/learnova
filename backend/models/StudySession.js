const mongoose = require('mongoose');

const StudySessionSchema = new mongoose.Schema({
  title: { type: String },
  subject: { type: String, required: true },
  description: { type: String, default: '' },
  date: { type: String },
  startTime: { type: String, default: '16:00' },
  endTime: { type: String, default: '17:00' },
  category: { type: String, default: 'Study' },
  priority: { type: String, default: 'Medium' },
  location: { type: String, default: '' },
  status: { type: String, enum: ['scheduled', 'in_progress', 'completed'], default: 'scheduled' },
  actualFocusedMinutes: { type: Number, default: 0 },
  userId: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('StudySession', StudySessionSchema);
