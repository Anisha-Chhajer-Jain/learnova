const mongoose = require("mongoose");
const { cleanAttachmentList } = require("../utils/validation");

const noteSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 160 },
  subject: { type: String, trim: true, maxlength: 100, default: "" },
  content: { type: String, required: true, trim: true, minlength: 1, maxlength: 12000 },
  attachments: {
    type: [{
      id: { type: String, required: true, maxlength: 200 },
      name: { type: String, required: true, trim: true, maxlength: 255 },
      mimeType: { type: String, required: true, maxlength: 150 },
      kind: { type: String, enum: ["photo", "document"], required: true },
    }],
    default: [],
    validate: {
      validator: (attachments) => attachments.length <= 10,
      message: "A note can have at most 10 attachments.",
    },
  },
}, { timestamps: true });

noteSchema.pre("validate", function validateAttachments() {
  if (!Array.isArray(this.attachments)) return;
  try {
    this.attachments = cleanAttachmentList(this.attachments);
  } catch (error) {
    this.invalidate("attachments", error.message);
  }
});

noteSchema.index({ user: 1, updatedAt: -1 });

module.exports = mongoose.model("Note", noteSchema);
