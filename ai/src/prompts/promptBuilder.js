const fs = require("fs");
const path = require("path");
const { platformRules } = require("../config/platformRules");
const { AIError } = require("../errors");

const PROMPT_VERSION = "v1";
const TONES = ["professional", "friendly", "energetic"];
const GOALS = ["awareness", "leads", "engagement", "promotion"];
const TONE_GUIDE = {
  professional: "clear, polished and trustworthy",
  friendly: "warm, conversational and approachable",
  energetic: "upbeat, bold and exciting",
};
const MAX_DESCRIPTION_CHARS = 4000;
const MAX_INSTRUCTION_CHARS = 300;

const templateCache = {};
function loadTemplate(version = PROMPT_VERSION) {
  if (!templateCache[version]) {
    const file = path.join(__dirname, version, "content.txt");
    templateCache[version] = fs.readFileSync(file, "utf8");
  }
  return templateCache[version];
}

// Company text is data. Remove angle brackets so it cannot close our <company_data> block.
const clean = (value) => String(value).replace(/[<>]/g, "").trim();
const isText = (v) => typeof v === "string" && v.trim().length > 0;

// Checks the request against docs/ai-api-contract.md and fills in defaults.
function validateInput(input) {
  if (!input || typeof input !== "object") {
    throw new AIError("INVALID_INPUT", "Request body is missing.");
  }
  const item = input.companyItem;
  if (!item || typeof item !== "object") {
    throw new AIError("INVALID_INPUT", "companyItem is required.");
  }
  for (const field of ["id", "title", "type", "description", "sourceUrl"]) {
    if (!isText(item[field] === undefined ? undefined : String(item[field]))) {
      throw new AIError("INVALID_INPUT", `companyItem.${field} is required.`);
    }
  }
  const platform = String(input.platform || "").toLowerCase();
  if (!platformRules[platform]) {
    throw new AIError(
      "INVALID_INPUT",
      `platform must be one of: ${Object.keys(platformRules).join(", ")}.`
    );
  }
  const tone = input.tone ? String(input.tone).toLowerCase() : "professional";
  if (!TONES.includes(tone)) {
    throw new AIError("INVALID_INPUT", `tone must be one of: ${TONES.join(", ")}.`);
  }
  const goal = input.goal ? String(input.goal).toLowerCase() : "awareness";
  if (!GOALS.includes(goal)) {
    throw new AIError("INVALID_INPUT", `goal must be one of: ${GOALS.join(", ")}.`);
  }
  const variations = input.variations === undefined ? 1 : Number(input.variations);
  if (!Number.isInteger(variations) || variations < 1 || variations > 3) {
    throw new AIError("INVALID_INPUT", "variations must be a whole number from 1 to 3.");
  }
  let instruction = "";
  if (input.instruction !== undefined && input.instruction !== null && input.instruction !== "") {
    if (typeof input.instruction !== "string") {
      throw new AIError("INVALID_INPUT", "instruction must be text.");
    }
    instruction = input.instruction.trim().slice(0, MAX_INSTRUCTION_CHARS);
  }
  return {
    companyItem: {
      id: String(item.id),
      title: String(item.title),
      type: String(item.type),
      description: String(item.description).slice(0, MAX_DESCRIPTION_CHARS),
      sourceUrl: String(item.sourceUrl),
    },
    platform,
    tone,
    goal,
    variations,
    instruction,
    previousContent: input.previousContent || null,
    version: Number(input.version) || 1,
  };
}

function fill(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => (key in values ? values[key] : ""));
}

// Builds the full prompt text for one company item and one platform.
function buildPrompt(input) {
  const v = validateInput(input);
  const rules = platformRules[v.platform];
  const instructionBlock = v.instruction
    ? `\nCHANGE REQUEST: ${clean(v.instruction)}. Apply it to the previous version below while keeping to the rules.`
    : "";
  let previousBlock = "";
  if (v.previousContent && typeof v.previousContent === "object") {
    const prevTags = Array.isArray(v.previousContent.hashtags) ? v.previousContent.hashtags.join(" ") : "";
    previousBlock = `\n<previous_version>\nCaption: ${clean(v.previousContent.caption || "")}\nHashtags: ${clean(prevTags)}\n</previous_version>\n`;
  }
  return fill(loadTemplate(), {
    variations: v.variations,
    platform: v.platform,
    tone: v.tone,
    toneGuide: TONE_GUIDE[v.tone],
    goal: v.goal,
    targetChars: rules.targetChars,
    maxChars: rules.maxChars,
    minHashtags: rules.minHashtags,
    maxHashtags: rules.maxHashtags,
    platformNotes: rules.notes ? `- Platform note: ${rules.notes}.` : "",
    instructionBlock,
    title: clean(v.companyItem.title),
    type: clean(v.companyItem.type),
    description: clean(v.companyItem.description),
    sourceUrl: clean(v.companyItem.sourceUrl),
    previousBlock,
  });
}

module.exports = { buildPrompt, validateInput, PROMPT_VERSION, TONES, GOALS };
