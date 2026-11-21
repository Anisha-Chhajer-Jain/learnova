const express = require("express");
const Task = require("../models/Task");
const requireAuth = require("../middleware/auth");

const router = express.Router();
const fields = ["title", "description", "priority", "dueDate", "status"];

function pickFields(body) {
  return Object.fromEntries(fields
    .filter((field) => Object.prototype.hasOwnProperty.call(body || {}, field))
    .map((field) => [field, body[field]]));
}

router.use(requireAuth);

router.get("/", async (req, res) => {
  const tasks = await Task.find({ user: req.user._id }).sort({ dueDate: 1, createdAt: -1 }).lean();
  return res.json({ tasks });
});

router.post("/", async (req, res) => {
  const values = pickFields(req.body);
  const task = await Task.create({ ...values, user: req.user._id });
  return res.status(201).json({ task });
});

router.put("/:id", async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ message: "Assignment not found." });
  Object.assign(task, pickFields(req.body));
  await task.save();
  return res.json({ task });
});

router.patch("/:id", async (req, res) => {
  const values = pickFields(req.body);
  if (!Object.keys(values).length) {
    return res.status(400).json({ message: "Provide at least one assignment field to update." });
  }
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ message: "Assignment not found." });
  Object.assign(task, values);
  await task.save();
  return res.json({ task });
});

router.delete("/:id", async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ message: "Assignment not found." });
  return res.status(204).end();
});

module.exports = router;
