const { parseAndValidate, extractJson, normalizeHashtag } = require("../src/validators/outputSchema");

const json = (obj) => JSON.stringify(obj);

test("parses clean JSON", () => {
  const [item] = parseAndValidate(
    json({ items: [{ caption: "Grow with us", hashtags: ["#One", "#Two", "#Three"], description: "d", cta: "c" }] }),
    "instagram"
  );
  expect(item.caption).toBe("Grow with us");
  expect(item.hashtags).toEqual(["#One", "#Two", "#Three"]);
  expect(item.warnings).toEqual([]);
});

test("parses JSON wrapped in markdown fences", () => {
  const text = "```json\n" + json({ items: [{ caption: "Hi", hashtags: ["#a"] }] }) + "\n```";
  expect(extractJson(text).items[0].caption).toBe("Hi");
});

test("throws INVALID_AI_RESPONSE for non-JSON text", () => {
  expect(() => parseAndValidate("Sorry, I cannot do that", "instagram")).toThrow(
    expect.objectContaining({ code: "INVALID_AI_RESPONSE" })
  );
});

test("throws when there is no caption", () => {
  expect(() => parseAndValidate(json({ items: [{ hashtags: ["#a"] }] }), "instagram")).toThrow(/no caption/);
});

test("normalizes and de-duplicates hashtags", () => {
  expect(normalizeHashtag("  # Digital Marketing! ")).toBe("#DigitalMarketing");
  const [item] = parseAndValidate(
    json({ items: [{ caption: "Hi", hashtags: ["#Growth", "growth", "#SEO", "#Ads", "#More"] }] }),
    "instagram"
  );
  expect(item.hashtags).toEqual(["#Growth", "#SEO", "#Ads", "#More"]);
});

test("moves hashtags written inside the caption into the hashtag list", () => {
  const [item] = parseAndValidate(json({ items: [{ caption: "Big news #Launch today", hashtags: [] }] }), "x");
  expect(item.caption).toBe("Big news today");
  expect(item.hashtags).toEqual(["#Launch"]);
});

test("limits hashtags to the platform maximum and warns", () => {
  const tags = ["#a", "#b", "#c", "#d", "#e", "#f", "#g"];
  const [item] = parseAndValidate(json({ items: [{ caption: "Hi", hashtags: tags }] }), "instagram");
  expect(item.hashtags).toHaveLength(5);
  expect(item.warnings.join(" ")).toMatch(/reduced/);
});

test("warns when there are too few hashtags", () => {
  const [item] = parseAndValidate(json({ items: [{ caption: "Hi", hashtags: ["#a"] }] }), "instagram");
  expect(item.warnings.join(" ")).toMatch(/Fewer than 3/);
});

test("keeps caption plus hashtags inside the X 280-character limit", () => {
  const long = "word ".repeat(80).trim();
  const [item] = parseAndValidate(json({ items: [{ caption: long, hashtags: ["#One", "#Two"] }] }), "x");
  expect(item.charCount).toBeLessThanOrEqual(280);
  expect(item.warnings.length).toBeGreaterThan(0);
});

test("returns only the requested number of variations", () => {
  const items = [1, 2, 3].map((n) => ({ caption: `Caption ${n}`, hashtags: ["#a", "#b", "#c"] }));
  expect(parseAndValidate(json({ items }), "instagram", 2)).toHaveLength(2);
});
