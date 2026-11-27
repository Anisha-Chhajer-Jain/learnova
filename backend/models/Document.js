const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  originalName: { type: String },
  fileUrl: { type: String, required: true },
  fileSize: { type: String, default: '1.2 MB' },
  fileType: { type: String, default: 'pdf' },
  subject: { type: String, default: 'General' },
  extractedText: { type: String, default: '' },
  summary: { type: String, default: '' },
  userId: { type: String, required: true, index: true },
}, { timestamps: true });

module.exports = mongoose.model('Document', DocumentSchema);
