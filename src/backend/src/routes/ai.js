const express = require("express");
const { rateLimit } = require("express-rate-limit");
const requireAuth = require("../middleware/auth");
const { generateText } = require("../services/gemini");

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

  const answer = await generateText(prompt, { responseMimeType: "application/json", temperature: 0.2 });
  let parsed;
  try {
    const jsonText = answer.startsWith("{") ? answer : answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1);
    parsed = JSON.parse(jsonText);
  } catch {
    const error = new Error("The AI service returned an invalid quiz. Please generate another one.");
    error.status = 502;
    throw error;
  }
  const questions = parsed.questions;
  const valid = Array.isArray(questions)
    && questions.length > 0
    && questions.length <= questionCount
    && questions.every((item) => item
      && typeof item.question === "string"
      && Array.isArray(item.options)
      && item.options.length === 4
      && item.options.every((option) => typeof option === "string")
      && Number.isInteger(item.correctAnswer)
      && item.correctAnswer >= 0
      && item.correctAnswer < 4
      && typeof item.explanation === "string");
  if (!valid) {
    const error = new Error("The AI service returned an incomplete quiz. Please generate another one.");
    error.status = 502;
    throw error;
  }
  return res.json({ quiz: { questions } });
});

module.exports = router;
