const mongoose = require("mongoose");
const { isDateOnly, isTime } = require("../utils/validation");

const studyPlanSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  subject: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
  date: { type: String, required: true, validate: { validator: isDateOnly, message: "Use a real date in YYYY-MM-DD format." } },
  startTime: { type: String, required: true, validate: { validator: isTime, message: "Use 24-hour HH:mm time." } },
  endTime: { type: String, required: true, validate: { validator: isTime, message: "Use 24-hour HH:mm time." } },
  notes: { type: String, trim: true, maxlength: 1000, default: "" },
}, { timestamps: true });

studyPlanSchema.pre("validate", function validateTimeOrder() {
  if (this.startTime && this.endTime && this.endTime <= this.startTime) {
    this.invalidate("endTime", "End time must be later than start time.");
  }
});

studyPlanSchema.index({ user: 1, date: 1, startTime: 1 });

module.exports = mongoose.model("StudyPlan", studyPlanSchema);
