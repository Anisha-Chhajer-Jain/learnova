const express = require("express");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/User");
const requireAuth = require("../middleware/auth");
const { isEmail } = require("../utils/validation");

const router = express.Router();
const accountLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many sign-in attempts. Wait a few minutes and try again." },
});

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    preferences: user.preferences,
  };
}

function createToken(userId) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: userId.toString(),
    expiresIn: "7d",
  });
}

router.post("/register", accountLimit, async (req, res) => {
  const { name, email, password } = req.body || {};
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
    return res.status(400).json({ message: "Enter a name between 2 and 80 characters." });
  }
  if (!isEmail(email)) return res.status(400).json({ message: "Enter a valid email address." });
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    return res.status(400).json({ message: "Password must be between 8 and 128 characters." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.exists({ email: normalizedEmail });
  if (existingUser) return res.status(409).json({ message: "An account with this email already exists." });

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
  return res.status(201).json({
    token: createToken(user._id),
    user: publicUser(user),
  });
});

router.post("/login", accountLimit, async (req, res) => {
  const { email, password } = req.body || {};
  if (!isEmail(email) || typeof password !== "string" || password.length > 128) {
    return res.status(401).json({ message: "Email or password is incorrect." });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
  if (!user || !(await user.checkPassword(password))) {
    return res.status(401).json({ message: "Email or password is incorrect." });
  }
  return res.json({
    token: createToken(user._id),
    user: publicUser(user),
  });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: "Account not found." });
  return res.json({ user: publicUser(user) });
});

router.patch("/me", requireAuth, async (req, res) => {
  const { name, preferences } = req.body || {};
  const updates = {};
  if (name !== undefined) {
    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
      return res.status(400).json({ message: "Enter a name between 2 and 80 characters." });
    }
    updates.name = name.trim();
  }
  if (preferences !== undefined) {
    if (!preferences || typeof preferences !== "object" || Array.isArray(preferences)) {
      return res.status(400).json({ message: "Preferences must be an object." });
    }
    const allowed = ["dailyStudyGoalMinutes", "weekStartsOn", "defaultReminderMinutes"];
    if (Object.keys(preferences).some((key) => !allowed.includes(key))) {
      return res.status(400).json({ message: "One or more preference fields are not supported." });
    }
    if (preferences.dailyStudyGoalMinutes !== undefined
      && (!Number.isInteger(preferences.dailyStudyGoalMinutes)
        || preferences.dailyStudyGoalMinutes < 15
        || preferences.dailyStudyGoalMinutes > 720)) {
      return res.status(400).json({ message: "Daily study goal must be between 15 and 720 minutes." });
    }
    if (preferences.weekStartsOn !== undefined
      && !["Monday", "Sunday"].includes(preferences.weekStartsOn)) {
      return res.status(400).json({ message: "Week start must be Monday or Sunday." });
    }
    if (preferences.defaultReminderMinutes !== undefined
      && ![null, 5, 10, 15, 30].includes(preferences.defaultReminderMinutes)) {
      return res.status(400).json({ message: "Default reminder must be none, 5, 10, 15, or 30 minutes." });
    }
    for (const [key, value] of Object.entries(preferences)) {
      updates[`preferences.${key}`] = value;
    }
  }
  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: "Provide a profile name or preference to update." });
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true },
  );
  if (!user) return res.status(404).json({ message: "Account not found." });
  return res.json({ user: publicUser(user) });
});

router.put("/password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== "string" || typeof newPassword !== "string"
    || newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({ message: "Enter your current password and a new password between 8 and 128 characters." });
  }
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!user) return res.status(404).json({ message: "Account not found." });
  if (!(await user.checkPassword(currentPassword))) {
    return res.status(401).json({ message: "Current password is incorrect." });
  }
  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();
  return res.json({ message: "Password updated successfully." });
});

module.exports = { publicUser, router };
