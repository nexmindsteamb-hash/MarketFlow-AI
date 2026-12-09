const { buildPrompt, validateInput, PROMPT_VERSION } = require("../prompts/promptBuilder");
const { parseAndValidate } = require("../validators/outputSchema");
const { checkClaims } = require("../validators/claimsChecker");
const { AIError, mapGeminiError } = require("../errors");

const MAX_PARSE_ATTEMPTS = 2;

// Generates caption, hashtags, description and CTA for one company item and one platform.
// `deps.client` can be replaced in tests; by default the real Gemini client is used.
async function generateContent(input, deps = {}) {
  const request = validateInput(input);
  const client = deps.client || require("../client/geminiClient");
  const prompt = buildPrompt(request);
  const temperature = request.instruction ? 0.8 : 0.6;

  let items = null;
  let model = null;
  let lastError = null;

  for (let attempt = 1; attempt <= MAX_PARSE_ATTEMPTS && !items; attempt++) {
    let result;
    try {
      result = await client.generate(prompt, { responseMimeType: "application/json", temperature });
    } catch (err) {
      throw mapGeminiError(err);
    }
    if (!result || typeof result.text !== "string" || !result.text.trim()) {
      throw new AIError("BLOCKED_CONTENT", "The AI returned no content. Try changing the input.");
    }
    try {
      items = parseAndValidate(result.text, request.platform, request.variations);
      model = result.model;
    } catch (err) {
      if (err instanceof AIError && err.code === "INVALID_AI_RESPONSE") {
        lastError = err; // ask once more when the JSON was malformed
      } else {
        throw err;
      }
    }
  }
  if (!items) throw lastError;

  const source = `${request.companyItem.title} ${request.companyItem.description}`;
  const sourceRefs = [{ itemId: request.companyItem.id, sourceUrl: request.companyItem.sourceUrl }];
  items = items.map((item) => ({
    ...item,
    sourceRefs,
    warnings: [...item.warnings, ...checkClaims(item, source)],
  }));

  return {
    items,
    model,
    promptVersion: PROMPT_VERSION,
    platform: request.platform,
    tone: request.tone,
    version: request.version,
  };
}

module.exports = { generateContent };
