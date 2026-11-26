const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  dedupeKey: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    default: '',
    trim: true,
  },
  category: {
    type: String,
    enum: ['assignment', 'exam', 'overdue', 'completed'],
    default: 'assignment',
  },
  type: {
    type: String,
    default: 'general',
  },
  relatedId: {
    type: String,
    default: null,
  },
  relatedType: {
    type: String,
    enum: ['task', 'studySession', null],
    default: null,
  },
  isRead: {
    type: Boolean,
    default: false,
  },
  scheduledFor: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

NotificationSchema.index({ userId: 1, dedupeKey: 1 }, { unique: true });

module.exports = mongoose.model('Notification', NotificationSchema);
