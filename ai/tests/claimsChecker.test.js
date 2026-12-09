const { checkClaims } = require("../src/validators/claimsChecker");

const source = "Social Media Management We plan, design and schedule posts. Free audit for 30 minutes.";

test("no warnings when the output only uses facts from the source", () => {
  const item = { caption: "We plan, design and schedule posts.", description: "Free audit for 30 minutes.", cta: "Message us." };
  expect(checkClaims(item, source)).toEqual([]);
});

test("flags numbers that are not in the source", () => {
  const item = { caption: "Get 50% more clients and 200 leads.", description: "", cta: "" };
  const warnings = checkClaims(item, source).join(" ");
  expect(warnings).toContain('"50%"');
  expect(warnings).toContain('"200"');
});

test("flags unsupported superlatives and guarantees", () => {
  const item = { caption: "The best agency, guaranteed results.", description: "", cta: "" };
  const warnings = checkClaims(item, source).join(" ");
  expect(warnings).toContain('"best"');
  expect(warnings).toContain('"guaranteed"');
});

test("does not flag a claim that the source itself makes", () => {
  const item = { caption: "Award-winning team.", description: "", cta: "" };
  expect(checkClaims(item, "We are an award-winning team.")).toEqual([]);
});
