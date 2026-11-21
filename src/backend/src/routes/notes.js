const express = require("express");
const Note = require("../models/Note");
const requireAuth = require("../middleware/auth");
const { cleanAttachmentList } = require("../utils/validation");

const router = express.Router();
const fields = ["title", "subject", "content", "attachments"];

function pickFields(body) {
  const values = Object.fromEntries(fields
    .filter((field) => Object.prototype.hasOwnProperty.call(body || {}, field))
    .map((field) => [field, body[field]]));
  if (Object.prototype.hasOwnProperty.call(values, "attachments")) {
    values.attachments = cleanAttachmentList(values.attachments);
  }
  return values;
}

router.use(requireAuth);

router.get("/", async (req, res) => {
  const notes = await Note.find({ user: req.user._id }).sort({ updatedAt: -1 }).lean();
  return res.json({ notes });
});

router.post("/", async (req, res) => {
  const note = await Note.create({ ...pickFields(req.body), user: req.user._id });
  return res.status(201).json({ note });
});

router.put("/:id", async (req, res) => {
  const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
  if (!note) return res.status(404).json({ message: "Note not found." });
  Object.assign(note, pickFields(req.body));
  await note.save();
  return res.json({ note });
});

router.delete("/:id", async (req, res) => {
  const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!note) return res.status(404).json({ message: "Note not found." });
  return res.status(204).end();
});

module.exports = router;
