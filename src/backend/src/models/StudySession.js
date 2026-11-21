const mongoose = require("mongoose");
const { isDateOnly, isTime } = require("../utils/validation");

const studySessionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  subject: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
  date: { type: String, required: true, validate: { validator: isDateOnly, message: "Use a real date in YYYY-MM-DD format." } },
  startTime: { type: String, required: true, validate: { validator: isTime, message: "Use 24-hour HH:mm time." } },
  endTime: { type: String, required: true, validate: { validator: isTime, message: "Use 24-hour HH:mm time." } },
  category: { type: String, trim: true, maxlength: 50, default: "Study" },
  priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
  sessionType: {
    type: String,
    enum: ["Revision", "Practice", "Reading", "Assignment", "Exam Preparation"],
    default: "Revision",
  },
  notes: { type: String, trim: true, maxlength: 1000, default: "" },
  reminderMinutes: { type: Number, enum: [null, 5, 10, 15, 30], default: null },
  status: { type: String, enum: ["planned", "completed", "missed"], default: "planned" },
  actualMinutes: { type: Number, min: 0, max: 1440, default: 0 },
  completedAt: { type: Date, default: null },
}, { timestamps: true });

studySessionSchema.pre("validate", function validateSession() {
  if (this.startTime && this.endTime && this.endTime <= this.startTime) {
    this.invalidate("endTime", "End time must be later than start time.");
  }
});

studySessionSchema.index({ user: 1, date: 1, startTime: 1 });

module.exports = mongoose.model("StudySession", studySessionSchema);
