const { isDateOnly, isTime } = require("../utils/validation");

function planError(message) {
  const error = new Error(message);
  error.status = 502;
  return error;
}

function parseStudyPlanResponse(answer, { date, startTime, availableMinutes, breakMinutes }) {
  const cleaned = answer.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw planError("The AI service returned an invalid study plan. Please try again.");
  }

  if (!parsed || !Array.isArray(parsed.sessions) || parsed.sessions.length < 1 || parsed.sessions.length > 8) {
    throw planError("The AI service returned an incomplete study plan. Please try again.");
  }

  let cursor = startTime.split(":").reduce((total, part) => total * 60 + Number(part), 0);
  const sessions = parsed.sessions.map((session) => {
    if (
      !session
      || typeof session.title !== "string"
      || session.title.trim().length < 2
      || session.title.trim().length > 120
      || typeof session.subject !== "string"
      || session.subject.trim().length < 1
      || session.subject.trim().length > 100
      || typeof session.description !== "string"
      || session.description.length > 1000
    ) {
      throw planError("The AI service returned invalid study sessions. Please generate another plan.");
    }

    const durationMinutes = session.durationMinutes;
    if (typeof durationMinutes !== "number" || !Number.isInteger(durationMinutes) || durationMinutes < 20 || durationMinutes > 120) {
      throw planError("The AI service returned invalid study session durations. Please try again.");
    }
    const start = cursor;
    const end = start + durationMinutes;
    if (end > 23 * 60 + 59) {
      throw planError("The proposed plan does not fit within this day. Choose an earlier start time.");
    }
    cursor = end + breakMinutes;
    return {
      title: session.title.trim(),
      subject: session.subject.trim(),
      description: session.description.trim(),
      date,
      startTime: formatTime(start),
      endTime: formatTime(end),
      category: "Study",
      priority: "Medium",
      sessionType: "Revision",
      status: "planned",
    };
  });

  const usedMinutes = sessions.reduce((total, session) => {
    const [startHour, startMinute] = session.startTime.split(":").map(Number);
    const [endHour, endMinute] = session.endTime.split(":").map(Number);
    return total + (endHour * 60 + endMinute - startHour * 60 - startMinute);
  }, 0);
  if (usedMinutes > availableMinutes) {
    throw planError("The AI service returned a plan that exceeds your available study time. Please try again.");
  }
  return { sessions };
}

function formatTime(totalMinutes) {
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
}

function validateStudyPlanInput(input) {
  const { goal, date, startTime, availableMinutes, breakMinutes = 10 } = input || {};
  if (typeof goal !== "string" || goal.trim().length < 5 || goal.length > 1200) {
    return "Describe your study goal in 5 to 1,200 characters.";
  }
  if (!isDateOnly(date)) return "Choose a valid study date.";
  if (!isTime(startTime)) return "Choose a valid start time in HH:mm format.";
  if (!Number.isInteger(availableMinutes) || availableMinutes < 30 || availableMinutes > 480) {
    return "Available study time must be between 30 and 480 minutes.";
  }
  if (!Number.isInteger(breakMinutes) || breakMinutes < 0 || breakMinutes > 30) {
    return "Break time must be between 0 and 30 minutes.";
  }
  return null;
}

module.exports = { parseStudyPlanResponse, validateStudyPlanInput };
