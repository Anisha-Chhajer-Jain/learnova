const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  subject: { type: String, default: 'General' },
  description: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
  completed: { type: Boolean, default: false },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  dueDate: { type: String },
  dueTime: { type: String, default: '23:59' },
  deadline: { type: Date },
  userId: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Task', TaskSchema);
