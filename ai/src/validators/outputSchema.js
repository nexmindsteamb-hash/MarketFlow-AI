const { platformRules } = require("../config/platformRules");
const { AIError } = require("../errors");

const HASHTAG_PATTERN = /#[\p{L}\p{N}_]+/gu;

// Gemini sometimes wraps JSON in ```json fences or adds a sentence around it.
function extractJson(text) {
  if (typeof text !== "string" || !text.trim()) {
    throw new AIError("INVALID_AI_RESPONSE", "The AI returned an empty response.");
  }
  let body = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(body);
  } catch (_) {
    const start = body.search(/[{[]/);
    const end = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(body.slice(start, end + 1));
      } catch (_) {
        /* fall through */
      }
    }
  }
  throw new AIError("INVALID_AI_RESPONSE", "The AI response was not valid JSON.");
}

function normalizeHashtag(tag) {
  const word = String(tag).trim().replace(/^#+/, "").replace(/[^\p{L}\p{N}_]/gu, "");
  return word ? `#${word}` : null;
}

function dedupe(tags) {
  const seen = new Set();
  return tags.filter((t) => {
    const key = t.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function cutAtWord(text, max) {
  if (text.length <= max) return text;
  const slice = text.slice(0, Math.max(0, max - 1));
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? slice.slice(0, lastSpace) : slice).trim() + "…";
}

const withTags = (caption, tags) => (tags.length ? `${caption}\n\n${tags.join(" ")}` : caption);

// Cleans one generated item and enforces the platform rules in code (not just in the prompt).
function validateItem(raw, platform) {
  const rules = platformRules[platform];
  if (!raw || typeof raw !== "object" || typeof raw.caption !== "string" || !raw.caption.trim()) {
    throw new AIError("INVALID_AI_RESPONSE", "The AI response had no caption.");
  }
  const warnings = [];

  // Move any hashtags written inside the caption into the hashtag list.
  const inline = raw.caption.match(HASHTAG_PATTERN) || [];
  let caption = raw.caption.replace(HASHTAG_PATTERN, "").replace(/[ \t]+/g, " ").trim();

  const listed = Array.isArray(raw.hashtags)
    ? raw.hashtags
    : typeof raw.hashtags === "string"
    ? raw.hashtags.split(/[\s,]+/)
    : [];
  let hashtags = dedupe([...listed, ...inline].map(normalizeHashtag).filter(Boolean));

  if (hashtags.length > rules.maxHashtags) {
    hashtags = hashtags.slice(0, rules.maxHashtags);
    warnings.push(`Hashtags reduced to the ${rules.maxHashtags} allowed for ${platform}.`);
  }
  if (hashtags.length < rules.minHashtags) {
    warnings.push(`Fewer than ${rules.minHashtags} hashtags were generated for ${platform}.`);
  }

  if (caption.length > rules.maxChars) {
    caption = cutAtWord(caption, rules.maxChars);
    warnings.push(`Caption was shortened to fit the ${rules.maxChars}-character limit.`);
  } else if (caption.length > rules.targetChars) {
    warnings.push(`Caption is longer than the recommended ${rules.targetChars} characters.`);
  }

  // Caption plus hashtags must fit together; drop hashtags from the end if needed.
  while (hashtags.length && withTags(caption, hashtags).length > rules.maxChars) {
    hashtags.pop();
    warnings.push("A hashtag was removed so the post fits the character limit.");
  }

  const full = withTags(caption, hashtags);
  return {
    caption,
    hashtags,
    description: typeof raw.description === "string" ? raw.description.trim() : "",
    cta: typeof raw.cta === "string" ? raw.cta.trim() : "",
    charCount: full.length,
    warnings,
  };
}

// Parses Gemini's text and returns up to `variations` validated items.
function parseAndValidate(text, platform, variations = 1) {
  const data = extractJson(text);
  const list = Array.isArray(data) ? data : Array.isArray(data.items) ? data.items : data.caption ? [data] : null;
  if (!list || !list.length) {
    throw new AIError("INVALID_AI_RESPONSE", "The AI response had no items.");
  }
  return list.slice(0, variations).map((raw) => validateItem(raw, platform));
}

module.exports = { parseAndValidate, validateItem, extractJson, normalizeHashtag };
