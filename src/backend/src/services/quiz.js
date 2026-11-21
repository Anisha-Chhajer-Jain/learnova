function createQuizError(message) {
  const error = new Error(message);
  error.status = 502;
  return error;
}

function isValidQuestion(question) {
  return question
    && typeof question.question === "string"
    && Array.isArray(question.options)
    && question.options.length === 4
    && question.options.every((option) => typeof option === "string")
    && Number.isInteger(question.correctAnswer)
    && question.correctAnswer >= 0
    && question.correctAnswer < 4
    && typeof question.explanation === "string";
}

function parseQuizResponse(answer, questionCount) {
  const cleanedAnswer = answer
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  let quiz;
  try {
    quiz = JSON.parse(cleanedAnswer);
  } catch {
    throw createQuizError("The AI service returned an invalid quiz. Please generate another one.");
  }

  if (!quiz || typeof quiz !== "object" || Array.isArray(quiz)) {
    throw createQuizError("The AI service returned an incomplete quiz. Please generate another one.");
  }

  const questions = quiz.questions;
  const validQuiz = Array.isArray(questions)
    && questions.length > 0
    && questions.length <= questionCount
    && questions.every(isValidQuestion);

  if (!validQuiz) {
    throw createQuizError("The AI service returned an incomplete quiz. Please generate another one.");
  }

  return { questions };
}

module.exports = { parseQuizResponse };
