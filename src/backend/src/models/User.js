const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80,
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    unique: true,
    maxlength: 254,
  },
  passwordHash: {
    type: String,
    required: true,
    select: false,
  },
  preferences: {
    dailyStudyGoalMinutes: { type: Number, min: 15, max: 720, default: 120 },
    weekStartsOn: { type: String, enum: ["Monday", "Sunday"], default: "Monday" },
    defaultReminderMinutes: { type: Number, enum: [5, 10, 15, 30], default: null },
  },
}, { timestamps: true });

userSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.statics.hashPassword = function hashPassword(password) {
  return bcrypt.hash(password, 12);
};

module.exports = mongoose.model("User", userSchema);
