const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 2000, default: "" },
  priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
  dueDate: {
    type: String,
    required: true,
    validate: {
      validator: (value) => /^\d{4}-\d{2}-\d{2}$/.test(value)
        && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
        && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value,
      message: "Use a real date in YYYY-MM-DD format.",
    },
  },
  status: { type: String, enum: ["pending", "in_progress", "completed"], default: "pending" },
}, { timestamps: true });

taskSchema.index({ user: 1, dueDate: 1 });

module.exports = mongoose.model("Task", taskSchema);
