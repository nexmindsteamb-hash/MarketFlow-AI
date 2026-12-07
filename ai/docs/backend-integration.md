# Backend Integration (for Garima)

The AI module needs no Express import. Wire its handlers into the backend in `backend/server.js`:

```js
const aiController = require("../ai/src/controllers/aiController");

app.post("/api/ai/generate", aiController.generate);
app.post("/api/ai/regenerate", aiController.regenerate);
```
(`express.json()` must be applied before these lines; it already is in `server.js`.)

## Setup on the machine that runs the backend
1. `cd ai && npm install`
2. Create `ai/.env` from `ai/.env.example` (real key; never committed).
3. Start the backend as usual.

## Try it (Postman or curl)
```
POST http://localhost:5000/api/ai/generate
Content-Type: application/json

{
  "companyItem": {
    "id": "mock-001",
    "title": "Social Media Management",
    "type": "service",
    "description": "We plan, design and schedule posts for small businesses.",
    "sourceUrl": "https://example.com/services/social-media"
  },
  "platform": "instagram",
  "tone": "friendly",
  "goal": "leads",
  "variations": 1
}
```
Success: `{ "success": true, "data": { "items": [...], "model": "...", "promptVersion": "v1" } }`.
Errors: `{ "success": false, "error": { "code": "MODEL_BUSY", "message": "..." } }` (codes in `ai-api-contract.md`).

## Saving drafts (Pankaj's models)
Each item in `data.items` can be saved as a `GeneratedContent` document with status `draft`, plus `platform`, `tone`, `model`, `promptVersion`, `version` and `sourceRefs`. The `warnings` array should be shown to the admin before approval.

## Notes
- A call can take up to the Gemini timeout when models are busy. Show a loading state in the frontend.
- Add auth middleware in front of these routes before production.
