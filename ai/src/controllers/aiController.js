// Express handlers for the AI endpoints. They need no Express import, so Garima can wire them in:
//   const ai = require("../ai/src/controllers/aiController");
//   app.post("/api/ai/generate", ai.generate);
//   app.post("/api/ai/regenerate", ai.regenerate);
const { generateContent } = require("../services/generateContent");
const { regenerate } = require("../services/regenerate");
const { AIError } = require("../errors");

function sendError(res, err) {
  const known = err instanceof AIError ? err : new AIError("INTERNAL_ERROR", "Unexpected AI error.");
  return res.status(known.httpStatus).json({
    success: false,
    error: { code: known.code, message: known.message },
  });
}

function createController(deps = {}) {
  const run = (service) => async (req, res) => {
    try {
      const data = await service(req.body || {}, deps);
      return res.status(200).json({ success: true, data });
    } catch (err) {
      return sendError(res, err);
    }
  };
  return { generate: run(generateContent), regenerate: run(regenerate) };
}

module.exports = { ...createController(), createController };
