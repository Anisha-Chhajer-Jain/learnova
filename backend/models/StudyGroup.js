// backend/models/StudyGroup.js

const mongoose = require('mongoose');
const { Schema } = mongoose;

const StudyGroupSchema = new Schema({
  name: { type: String, required: true },
  description: { type: String },
  subject: { type: String },
  category: { type: String },
  profileImageUrl: { type: String },
  isPublic: { type: Boolean, default: true },
  inviteCode: { type: String, unique: true, sparse: true }, // for private groups
  admin: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  membersCount: { type: Number, default: 1 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('StudyGroup', StudyGroupSchema);
