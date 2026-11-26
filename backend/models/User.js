const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  preferences: {
    dailyStudyGoalMinutes: { type: Number, default: 120 },
    weekStartsOn: { type: String, default: 'Monday' },
    defaultReminderMinutes: { type: Number, default: null },
    notifications: {
      assignmentReminders: { type: Boolean, default: true },
      examReminders: { type: Boolean, default: true },
      overdueNotifications: { type: Boolean, default: true },
      examPrepReminders: { type: Boolean, default: true },
      soundEnabled: { type: Boolean, default: true },
      vibrationEnabled: { type: Boolean, default: true },
      assignmentTimings: { type: [String], default: ['24h', '3h', '30m'] },
      examTimings: { type: [String], default: ['7d', '3d', '1d', '1h'] },
      preferredTime: { type: String, default: '09:00' },
    },
  },
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
