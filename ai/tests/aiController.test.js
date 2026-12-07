const { createController } = require("../src/controllers/aiController");

const companyItem = {
  id: "mock-001",
  title: "Social Media Management",
  type: "service",
  description: "We plan, design and schedule posts for small businesses.",
  sourceUrl: "https://example.com/services/social-media",
};
const good = JSON.stringify({
  items: [{ caption: "We plan and schedule it for you.", hashtags: ["#a", "#b", "#c"], description: "d", cta: "c" }],
});

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

test("generate returns 200 with success true", async () => {
  const client = { generate: jest.fn().mockResolvedValue({ text: good, model: "fake" }) };
  const res = mockRes();
  await createController({ client }).generate({ body: { companyItem, platform: "instagram" } }, res);
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json.mock.calls[0][0].success).toBe(true);
  expect(res.json.mock.calls[0][0].data.items[0].caption).toMatch(/schedule/);
});

test("invalid input returns 400 with the contract error shape", async () => {
  const res = mockRes();
  await createController({ client: { generate: jest.fn() } }).generate({ body: { platform: "instagram" } }, res);
  expect(res.status).toHaveBeenCalledWith(400);
  expect(res.json.mock.calls[0][0]).toMatchObject({ success: false, error: { code: "INVALID_INPUT" } });
});

test("a busy model returns 503 MODEL_BUSY", async () => {
  const client = { generate: jest.fn().mockRejectedValue(Object.assign(new Error("x"), { status: 503 })) };
  const res = mockRes();
  await createController({ client }).generate({ body: { companyItem, platform: "x" } }, res);
  expect(res.status).toHaveBeenCalledWith(503);
  expect(res.json.mock.calls[0][0].error.code).toBe("MODEL_BUSY");
});

test("regenerate without an instruction returns 400", async () => {
  const res = mockRes();
  await createController({ client: { generate: jest.fn() } }).regenerate(
    { body: { companyItem, platform: "instagram" } },
    res
  );
  expect(res.status).toHaveBeenCalledWith(400);
});

test("a missing body does not crash", async () => {
  const res = mockRes();
  await createController({ client: { generate: jest.fn() } }).generate({}, res);
  expect(res.status).toHaveBeenCalledWith(400);
});
