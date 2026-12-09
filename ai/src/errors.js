// Error type used by the whole AI module. `code` matches docs/ai-api-contract.md.
const HTTP_STATUS = {
  INVALID_INPUT: 400,
  RATE_LIMITED: 429,
  BLOCKED_CONTENT: 422,
  INVALID_AI_RESPONSE: 502,
  MODEL_BUSY: 503,
  TIMEOUT: 504,
  INTERNAL_ERROR: 500,
};

class AIError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "AIError";
    this.code = code;
    this.httpStatus = HTTP_STATUS[code] || 500;
  }
}

// Turns a raw Gemini/client error into a safe AIError (no internal details leaked).
function mapGeminiError(err) {
  if (err instanceof AIError) return err;
  switch (err && err.status) {
    case 503:
      return new AIError("MODEL_BUSY", "The AI model is busy. Please try again.");
    case 429:
      return new AIError("RATE_LIMITED", "AI request limit reached. Please wait a moment and try again.");
    case 408:
      return new AIError("TIMEOUT", "The AI took too long to respond. Please try again.");
    default:
      return new AIError("INTERNAL_ERROR", "The AI service failed. Please try again later.");
  }
}

module.exports = { AIError, HTTP_STATUS, mapGeminiError };
