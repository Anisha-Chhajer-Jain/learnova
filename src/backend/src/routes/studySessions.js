const express = require("express");
const StudySession = require("../models/StudySession");
const requireAuth = require("../middleware/auth");
const { isDateOnly, isTime } = require("../utils/validation");

const router = express.Router();
const fields = [
  "title",
  "subject",
  "description",
  "date",
  "startTime",
  "endTime",
  "category",
  "priority",
  "sessionType",
  "notes",
  "reminderMinutes",
  "status",
];

function pickFields(body) {
  return Object.fromEntries(fields
    .filter((field) => Object.prototype.hasOwnProperty.call(body || {}, field))
    .map((field) => [field, body[field]]));
}

function validSessionTimes(session) {
  return isDateOnly(session.date)
    && isTime(session.startTime)
    && isTime(session.endTime)
    && session.endTime > session.startTime;
}

async function overlapsAnotherSession(userId, values, currentId) {
  const overlapping = await StudySession.findOne({
    user: userId,
    date: values.date,
    startTime: { $lt: values.endTime },
    endTime: { $gt: values.startTime },
    ...(currentId ? { _id: { $ne: currentId } } : {}),
  }).select("_id title");
  return overlapping;
}

function sendOverlapError(res, session) {
  return res.status(409).json({
    message: `This time overlaps with "${session.title}". Choose a different time.`,
  });
}

router.use(requireAuth);

router.get("/", async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const studySessions = await StudySession.find({ user: req.user._id })
    .sort({ date: 1, startTime: 1 })
    .lean();

  const sessions = studySessions.map((session) => ({
    ...session,
    status: session.status === "planned" && session.date < today ? "missed" : session.status,
  }));
  return res.json({ studySessions: sessions });
});

router.post("/", async (req, res) => {
  const values = pickFields(req.body);
  if (!validSessionTimes(values)) {
    return res.status(400).json({ message: "Add a valid date, start time, and end time. The end must be later than the start." });
  }

  const overlapping = await overlapsAnotherSession(req.user._id, values);
  if (overlapping) return sendOverlapError(res, overlapping);

  const studySession = await StudySession.create({ ...values, user: req.user._id });
  return res.status(201).json({ studySession });
});

router.put("/:id", async (req, res) => {
  const studySession = await StudySession.findOne({ _id: req.params.id, user: req.user._id });
  if (!studySession) return res.status(404).json({ message: "Study session not found." });

  const values = { ...studySession.toObject(), ...pickFields(req.body) };
  if (!validSessionTimes(values)) {
    return res.status(400).json({ message: "Add a valid date, start time, and end time. The end must be later than the start." });
  }
  const overlapping = await overlapsAnotherSession(req.user._id, values, studySession._id);
  if (overlapping) return sendOverlapError(res, overlapping);

  Object.assign(studySession, pickFields(req.body));
  await studySession.save();
  return res.json({ studySession });
});

router.patch("/:id", async (req, res) => {
  const updates = pickFields(req.body);
  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: "Provide at least one study-session field to update." });
  }
  const studySession = await StudySession.findOne({ _id: req.params.id, user: req.user._id });
  if (!studySession) return res.status(404).json({ message: "Study session not found." });

  const values = { ...studySession.toObject(), ...updates };
  if (!validSessionTimes(values)) {
    return res.status(400).json({ message: "Add a valid date, start time, and end time. The end must be later than the start." });
  }
  const overlapping = await overlapsAnotherSession(req.user._id, values, studySession._id);
  if (overlapping) return sendOverlapError(res, overlapping);

  const wasCompleted = studySession.status === "completed";
  Object.assign(studySession, updates);
  if (updates.status === "completed" && !wasCompleted) {
    studySession.completedAt = new Date();
    if (!studySession.actualMinutes) {
      const [startHour, startMinute] = studySession.startTime.split(":").map(Number);
      const [endHour, endMinute] = studySession.endTime.split(":").map(Number);
      studySession.actualMinutes = (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
    }
  } else if (updates.status && updates.status !== "completed") {
    studySession.completedAt = null;
  }
  await studySession.save();
  return res.json({ studySession });
});

router.patch("/:id/complete", async (req, res) => {
  const actualMinutes = req.body?.actualMinutes;
  if (actualMinutes != null && (!Number.isInteger(actualMinutes) || actualMinutes < 0 || actualMinutes > 1440)) {
    return res.status(400).json({ message: "Study time must be between 0 and 1,440 whole minutes." });
  }

  const studySession = await StudySession.findOne({ _id: req.params.id, user: req.user._id });
  if (!studySession) return res.status(404).json({ message: "Study session not found." });
  studySession.status = "completed";
  studySession.completedAt = new Date();
  if (actualMinutes != null) studySession.actualMinutes = actualMinutes;
  else if (!studySession.actualMinutes) {
    const [startHour, startMinute] = studySession.startTime.split(":").map(Number);
    const [endHour, endMinute] = studySession.endTime.split(":").map(Number);
    studySession.actualMinutes = (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
  }
  await studySession.save();
  return res.json({ studySession });
});

router.patch("/:id/focus", async (req, res) => {
  const { minutes } = req.body || {};
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
    return res.status(400).json({ message: "Focus time must be between 1 and 180 whole minutes." });
  }

  const studySession = await StudySession.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $inc: { actualMinutes: minutes } },
    { new: true, runValidators: true },
  );
  if (!studySession) return res.status(404).json({ message: "Study session not found." });
  return res.json({ studySession });
});

router.delete("/:id", async (req, res) => {
  const studySession = await StudySession.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!studySession) return res.status(404).json({ message: "Study session not found." });
  return res.status(204).end();
});

module.exports = router;
