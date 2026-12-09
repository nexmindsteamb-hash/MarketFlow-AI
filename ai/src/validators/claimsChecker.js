// Flags content that is not supported by the source text, so an admin reviews it before approval.
const RISKY_WORDS = [
  "best",
  "guarantee",
  "guaranteed",
  "cheapest",
  "#1",
  "number one",
  "leading",
  "top-rated",
  "award-winning",
  "proven",
  "risk-free",
  "instantly",
  "world-class",
];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const normalizeNumber = (n) => n.replace(/,/g, "").replace(/[.]$/, "");

function checkClaims(item, sourceText) {
  const source = String(sourceText || "").toLowerCase();
  const sourceNumbers = new Set((source.match(/\d[\d,.]*%?/g) || []).map(normalizeNumber));
  const output = [item.caption, item.description, item.cta].filter(Boolean).join(" ");
  const lower = output.toLowerCase();
  const warnings = [];

  for (const num of new Set((output.match(/\d[\d,.]*%?/g) || []).map(normalizeNumber))) {
    if (!sourceNumbers.has(num)) {
      warnings.push(`Number "${num}" is not in the source text. Please verify.`);
    }
  }
  for (const word of RISKY_WORDS) {
    const pattern = word.startsWith("#") ? escapeRegex(word) : `\\b${escapeRegex(word)}\\b`;
    if (new RegExp(pattern, "i").test(lower) && !new RegExp(pattern, "i").test(source)) {
      warnings.push(`"${word}" is a claim that is not in the source text. Please verify.`);
    }
  }
  return warnings;
}

module.exports = { checkClaims, RISKY_WORDS };
