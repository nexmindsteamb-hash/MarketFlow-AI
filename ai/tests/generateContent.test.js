const { generateContent } = require("../src/services/generateContent");
const { regenerate } = require("../src/services/regenerate");

const companyItem = {
  id: "mock-001",
  title: "Social Media Management",
  type: "service",
  description: "We plan, design and schedule posts for small businesses.",
  sourceUrl: "https://example.com/services/social-media",
};
const input = { companyItem, platform: "instagram", tone: "friendly", goal: "leads" };

const good = JSON.stringify({
  items: [
    {
      caption: "Too busy to post? We plan, design and schedule it for you.",
      hashtags: ["#SocialMedia", "#SmallBusiness", "#Marketing"],
      description: "We plan, design and schedule posts for small businesses.",
      cta: "Message us to get started.",
    },
  ],
});

const fakeClient = (...replies) => {
  const generate = jest.fn();
  replies.forEach((r) =>
    r instanceof Error ? generate.mockRejectedValueOnce(r) : generate.mockResolvedValueOnce({ text: r, model: "fake-model" })
  );
  return { generate };
};

test("returns validated items with sources, model and version", async () => {
  const client = fakeClient(good);
  const result = await generateContent(input, { client });
  expect(result.model).toBe("fake-model");
  expect(result.promptVersion).toBe("v1");
  expect(result.items[0].caption).toMatch(/Too busy/);
  expect(result.items[0].sourceRefs).toEqual([{ itemId: "mock-001", sourceUrl: companyItem.sourceUrl }]);
  expect(result.items[0].warnings).toEqual([]);
  expect(client.generate).toHaveBeenCalledTimes(1);
  expect(client.generate.mock.calls[0][1]).toMatchObject({ responseMimeType: "application/json" });
});

test("asks again once when the first answer is not valid JSON", async () => {
  const client = fakeClient("not json at all", good);
  const result = await generateContent(input, { client });
  expect(result.items).toHaveLength(1);
  expect(client.generate).toHaveBeenCalledTimes(2);
});

test("fails with INVALID_AI_RESPONSE when the answer stays invalid", async () => {
  const client = fakeClient("nope", "still nope");
  await expect(generateContent(input, { client })).rejects.toMatchObject({ code: "INVALID_AI_RESPONSE" });
});

test("maps Gemini errors to contract error codes", async () => {
  const cases = [
    [503, "MODEL_BUSY"],
    [429, "RATE_LIMITED"],
    [408, "TIMEOUT"],
    [400, "INTERNAL_ERROR"],
  ];
  for (const [status, code] of cases) {
    const client = fakeClient(Object.assign(new Error("raw secret details"), { status }));
    await expect(generateContent(input, { client })).rejects.toMatchObject({ code });
  }
});

test("does not leak the raw Gemini error message", async () => {
  const client = fakeClient(Object.assign(new Error("API key AIza-secret invalid"), { status: 400 }));
  await expect(generateContent(input, { client })).rejects.toThrow(/AI service failed/);
});

test("returns BLOCKED_CONTENT when Gemini returns nothing", async () => {
  const client = fakeClient("   ");
  await expect(generateContent(input, { client })).rejects.toMatchObject({ code: "BLOCKED_CONTENT" });
});

test("rejects bad input before calling Gemini", async () => {
  const client = fakeClient(good);
  await expect(generateContent({ ...input, platform: "tiktok" }, { client })).rejects.toMatchObject({
    code: "INVALID_INPUT",
  });
  expect(client.generate).not.toHaveBeenCalled();
});

test("adds claim warnings for numbers that are not in the source", async () => {
  const invented = JSON.stringify({
    items: [{ caption: "Get 300% more leads!", hashtags: ["#a", "#b", "#c"], description: "d", cta: "c" }],
  });
  const result = await generateContent(input, { client: fakeClient(invented) });
  expect(result.items[0].warnings.join(" ")).toContain('"300%"');
});

test("supports several variations", async () => {
  const three = JSON.stringify({
    items: [1, 2, 3].map((n) => ({ caption: `Caption ${n}`, hashtags: ["#a", "#b", "#c"], description: "", cta: "" })),
  });
  const result = await generateContent({ ...input, variations: 3 }, { client: fakeClient(three) });
  expect(result.items).toHaveLength(3);
});

test("regenerate needs an instruction and increases the version", async () => {
  await expect(regenerate(input, { client: fakeClient(good) })).rejects.toMatchObject({ code: "INVALID_INPUT" });
  const client = fakeClient(good);
  const result = await regenerate(
    { ...input, instruction: "shorter", version: 2, previousContent: { caption: "Old", hashtags: ["#a"] } },
    { client }
  );
  expect(result.version).toBe(3);
  expect(client.generate.mock.calls[0][0]).toContain("CHANGE REQUEST: shorter");
});
