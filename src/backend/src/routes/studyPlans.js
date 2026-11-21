const express = require("express");
const StudyPlan = require("../models/StudyPlan");
const requireAuth = require("../middleware/auth");

const router = express.Router();
const fields = ["subject", "date", "startTime", "endTime", "notes"];

function pickFields(body) {
  return Object.fromEntries(fields
    .filter((field) => Object.prototype.hasOwnProperty.call(body || {}, field))
    .map((field) => [field, body[field]]));
}

router.use(requireAuth);

router.get("/", async (req, res) => {
  const studyPlans = await StudyPlan.find({ user: req.user._id })
    .sort({ date: 1, startTime: 1 })
    .lean();
  return res.json({ studyPlans });
});

router.post("/", async (req, res) => {
  const studyPlan = await StudyPlan.create({ ...pickFields(req.body), user: req.user._id });
  return res.status(201).json({ studyPlan });
});

router.put("/:id", async (req, res) => {
  const studyPlan = await StudyPlan.findOne({ _id: req.params.id, user: req.user._id });
  if (!studyPlan) return res.status(404).json({ message: "Study session not found." });
  Object.assign(studyPlan, pickFields(req.body));
  await studyPlan.save();
  return res.json({ studyPlan });
});

router.delete("/:id", async (req, res) => {
  const studyPlan = await StudyPlan.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!studyPlan) return res.status(404).json({ message: "Study session not found." });
  return res.status(204).end();
});

module.exports = router;
