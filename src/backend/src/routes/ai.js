const express = require("express");
const { rateLimit } = require("express-rate-limit");
const requireAuth = require("../middleware/auth");
const { generateText } = require("../services/gemini");
const { parseQuizResponse } = require("../services/quiz");
const { parseStudyPlanResponse, validateStudyPlanInput } = require("../services/studyPlan");

const router = express.Router();
const aiLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many AI requests. Wait a few minutes and try again." },
});

router.use(requireAuth, aiLimit);

router.post("/tutor", async (req, res) => {
  const { question, context = "" } = req.body || {};
  if (typeof question !== "string" || question.trim().length < 3 || question.length > 2000) {
    return res.status(400).json({ message: "Enter a question between 3 and 2,000 characters." });
  }
  if (typeof context !== "string" || context.length > 8000) {
    return res.status(400).json({ message: "Study context must be 8,000 characters or fewer." });
  }

  const prompt = [
    "You are a patient study tutor for a college student.",
    "Explain concepts clearly in simple language, show steps when useful, and do not invent facts.",
    context.trim() ? `Use this student-provided context when answering:\n${context.trim()}` : "",
    `Student question:\n${question.trim()}`,
  ].filter(Boolean).join("\n\n");
  return res.json({ answer: await generateText(prompt) });
});

router.post("/summarize", async (req, res) => {
  const { text } = req.body || {};
  if (typeof text !== "string" || text.trim().length < 30 || text.length > 12000) {
    return res.status(400).json({ message: "Enter study text between 30 and 12,000 characters." });
  }

  const prompt = [
    "Summarize these study notes for a college student.",
    "Use a short overview followed by clear key points. Preserve important definitions and do not add unsupported facts.",
    `Notes:\n${text.trim()}`,
  ].join("\n\n");
  return res.json({ summary: await generateText(prompt) });
});

router.post("/quiz", async (req, res) => {
  const { text, questionCount = 5 } = req.body || {};
  if (typeof text !== "string" || text.trim().length < 30 || text.length > 10000) {
    return res.status(400).json({ message: "Enter study text between 30 and 10,000 characters." });
  }
  if (!Number.isInteger(questionCount) || questionCount < 3 || questionCount > 10) {
    return res.status(400).json({ message: "Choose between 3 and 10 quiz questions." });
  }

  const prompt = [
    "Create a multiple-choice study quiz using only the notes below.",
    `Return valid JSON only, with this shape: {"questions":[{"question":"...","options":["A","B","C","D"],"correctAnswer":0,"explanation":"..."}]}.`,
    `Create ${questionCount} questions. Each correctAnswer is a zero-based option index.`,
    `Study notes:\n${text.trim()}`,
  ].join("\n\n");

  const answer = await generateText(prompt, {
    responseMimeType: "application/json",
    temperature: 0.2,
  });
  const quiz = parseQuizResponse(answer, questionCount);
  return res.json({ quiz });
});

router.post("/study-plan", async (req, res) => {
  const inputError = validateStudyPlanInput(req.body);
  if (inputError) return res.status(400).json({ message: inputError });

  const { goal, availableMinutes, breakMinutes = 10, date, startTime } = req.body;
  const prompt = [
    "Build a practical study plan for a college student using only the stated goal.",
    "Return valid JSON only, in this shape: {\"sessions\":[{\"title\":\"...\",\"subject\":\"...\",\"description\":\"...\",\"durationMinutes\":45}]}",
    "Create 1 to 8 focused sessions. Use whole-minute durations from 20 to 120. Keep the total session minutes within the available study time. Leave the requested break between sessions.",
    `Study goal:\n${goal.trim()}`,
    `Study date: ${date}`,
    `Start time: ${startTime}`,
    `Available study minutes: ${availableMinutes}`,
    `Break between sessions: ${breakMinutes} minutes`,
  ].join("\n\n");
  const answer = await generateText(prompt, {
    responseMimeType: "application/json",
    temperature: 0.2,
  });
  const studyPlan = parseStudyPlanResponse(answer, {
    ...req.body,
    breakMinutes: req.body.breakMinutes ?? 10,
  });
  return res.json({ studyPlan });
});

module.exports = router;
