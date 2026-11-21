const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";

async function generateText(prompt, generationConfig = {}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const error = new Error("AI study tools are not configured. Add a Gemini API key to the backend environment.");
    error.status = 503;
    throw error;
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  let response;
  try {
    response = await fetch(
      `${GEMINI_URL}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 2048,
            ...generationConfig,
          },
        }),
      },
    );
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      const timeoutError = new Error("The AI service took too long to respond. Please try again.");
      timeoutError.status = 504;
      throw timeoutError;
    }
    const networkError = new Error("Could not reach the AI service. Check the backend connection and try again.");
    networkError.status = 502;
    throw networkError;
  }

  if (!response.ok) {
    const serviceError = new Error(`The AI service returned status ${response.status}. Please try again later.`);
    serviceError.status = 502;
    throw serviceError;
  }

  const result = await response.json();
  const text = result.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();
  if (!text) {
    const emptyError = new Error("The AI service returned an empty answer. Please try again.");
    emptyError.status = 502;
    throw emptyError;
  }
  return text;
}

module.exports = { generateText };
