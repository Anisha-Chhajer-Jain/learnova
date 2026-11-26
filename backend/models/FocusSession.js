const mongoose = require('mongoose');

const FocusSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  clientSessionId: {
    type: String,
    required: true,
  },
  studySessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudySession',
    default: null,
  },
  subject: {
    type: String,
    trim: true,
    default: 'General Study',
    maxlength: 120,
  },
  task: {
    type: String,
    trim: true,
    default: '',
    maxlength: 500,
  },
  plannedDuration: {
    type: Number,
    required: true,
    min: 1,
    max: 480,
  },
  actualDuration: {
    type: Number,
    default: 0,
    min: 0,
  },
  actualSeconds: {
    type: Number,
    default: 0,
    min: 0,
  },
  breakDuration: {
    type: Number,
    default: 5,
    min: 1,
    max: 60,
  },
  startTime: {
    type: Date,
    required: true,
  },
  endTime: {
    type: Date,
    default: null,
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'completed', 'interrupted'],
    default: 'active',
  },
  strictModeEnabled: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

FocusSessionSchema.index({ userId: 1, clientSessionId: 1 }, { unique: true });

module.exports = mongoose.model('FocusSession', FocusSessionSchema);
