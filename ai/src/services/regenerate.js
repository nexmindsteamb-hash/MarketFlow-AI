const { generateContent } = require("./generateContent");
const { AIError } = require("../errors");

// Re-runs generation with a change request such as "shorter" or "more formal".
// Send the previous caption/hashtags as `previousContent` and the old `version` number.
async function regenerate(input, deps = {}) {
  if (!input || typeof input.instruction !== "string" || !input.instruction.trim()) {
    throw new AIError("INVALID_INPUT", "instruction is required to regenerate.");
  }
  const version = (Number(input.version) || 1) + 1;
  return generateContent({ ...input, version }, deps);
}

module.exports = { regenerate };
