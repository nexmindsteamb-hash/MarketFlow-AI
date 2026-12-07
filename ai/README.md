# MarketFlow AI - AI Module

AI integration and content generation for MarketFlow AI, owned by **Ninad Nemawarkar** (Team B).

The module turns one approved company item into platform-ready social media drafts (caption, hashtags, description and call to action) using Google Gemini. It checks every result against platform rules and flags claims that are not in the source text, so an admin can review them before anything is approved.

**Estimated role completion: about 55%.** Generation, validation, regeneration and tests are done. Backend wiring, database saving, campaigns, evaluation and end-to-end testing are pending.

## Architecture

```mermaid
flowchart TD
    IN["Approved company item<br/>+ platform, tone, goal"] --> CTRL["AI controller<br/>(generate / regenerate)"]
    CTRL --> PB["Prompt builder<br/>versioned template v1 + platform rules"]
    PB --> CLIENT["Gemini client<br/>primary model, fallback model,<br/>timeout, retry with backoff"]
    CLIENT --> GEMINI["Google Gemini"]
    GEMINI --> CLIENT
    CLIENT --> PARSE["Response parser<br/>(extracts JSON)"]
    PARSE --> SCHEMA["Output validator<br/>required fields, hashtag and<br/>length limits per platform"]
    PARSE --> CLAIMS["Claims checker<br/>unsupported numbers, superlatives,<br/>guarantees"]
    SCHEMA --> SVC["Generate / regenerate service"]
    CLAIMS --> SVC
    SVC --> OUT["JSON response<br/>caption, hashtags, description, CTA,<br/>source references, warnings,<br/>model, prompt version, version"]
```

### Where the module fits in the project

```mermaid
flowchart LR
    DATA["Approved company data<br/>(extraction + MongoDB)"] --> API["Backend API<br/>(Express)"]
    API --> AI["AI module"]
    AI --> GEM["Google Gemini"]
    AI --> API
    API --> DRAFTS["Drafts for admin review<br/>(draft / edited / approved)"]
    DRAFTS --> PUB["Scheduling and publishing"]
```

## Generation flow

1. A company item, platform, tone and goal arrive at the AI controller.
2. `promptBuilder.js` validates the input and combines the approved facts with the versioned prompt template and the platform rules.
3. `geminiClient.js` calls Gemini. Busy or slow responses (503, 429, timeout) are retried, then the fallback model is tried.
4. `outputSchema.js` parses the JSON, moves stray hashtags into the hashtag list, and enforces hashtag and length limits in code.
5. `claimsChecker.js` adds warnings for numbers and claims that are not in the source text.
6. `generateContent.js` or `regenerate.js` returns the final drafts with metadata. Malformed JSON is retried once.

## What it does

- Gemini SDK integration with primary and fallback models, timeout and retry
- Prompt builder with versioned templates (`src/prompts/v1/content.txt`)
- Platform rules for Instagram, Facebook, LinkedIn and X
- Caption, hashtag, description and call-to-action generation
- Professional, friendly and energetic tones, and four goals (awareness, leads, engagement, promotion)
- 1 to 3 variations per request
- Regeneration from an instruction such as "shorter" or "more formal", with a version number
- Output validation and unsupported-claims warnings
- Source references in every result
- Safe errors that never expose raw Gemini messages
- Express-compatible handlers for `POST /api/ai/generate` and `POST /api/ai/regenerate`

## Pending

- Wire the handlers into `backend/server.js`
- Add authentication to the AI endpoints
- Load approved company data from MongoDB
- Save, edit and approve database-backed drafts
- Campaign generation across platforms
- Prompt evaluation rounds and quality comparison
- Caching and Gemini usage logging
- Production prompt-injection hardening
- End-to-end testing with scheduling and publishing

## API

Full formats are in [docs/ai-api-contract.md](docs/ai-api-contract.md). Backend wiring steps are in [docs/backend-integration.md](docs/backend-integration.md).

**Request** (`POST /api/ai/generate`)

```json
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

`POST /api/ai/regenerate` takes the same body plus `instruction` (required), and optionally `previousContent` and `version`.

**Success response**

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "caption": "...",
        "hashtags": ["#..."],
        "description": "...",
        "cta": "...",
        "sourceRefs": [{ "itemId": "mock-001", "sourceUrl": "https://example.com/services/social-media" }],
        "warnings": [],
        "charCount": 58
      }
    ],
    "model": "...",
    "promptVersion": "v1",
    "platform": "instagram",
    "tone": "friendly",
    "version": 1
  }
}
```

**Errors**

| Code | HTTP | Meaning |
| --- | --- | --- |
| INVALID_INPUT | 400 | Missing or invalid field |
| RATE_LIMITED | 429 | Gemini request limit reached |
| BLOCKED_CONTENT | 422 | Gemini returned nothing |
| INVALID_AI_RESPONSE | 502 | Answer was not usable JSON after one retry |
| MODEL_BUSY | 503 | Gemini overloaded after retries and fallback |
| TIMEOUT | 504 | Gemini too slow |
| INTERNAL_ERROR | 500 | Anything else |

## Folder structure

```text
ai/
  docs/
    ai-api-contract.md
    backend-integration.md
    model-notes.md
    platform-rules.md
    prompt-guidelines.md
  fixtures/
    mock-company-data.json
  scripts/
    gemini-hello.js
    health-check.js
    generate-demo.js
    model-compare.js
    json-test.js
    mock-caption.js
  src/
    client/geminiClient.js
    config/platformRules.js
    controllers/aiController.js
    errors.js
    prompts/promptBuilder.js
    prompts/v1/content.txt
    services/generateContent.js
    services/regenerate.js
    validators/claimsChecker.js
    validators/outputSchema.js
  tests/
    aiController.test.js
    claimsChecker.test.js
    generateContent.test.js
    geminiClient.test.js
    outputSchema.test.js
    promptBuilder.test.js
  .env.example
  package.json
```

## Setup

```powershell
cd ai
npm install
Copy-Item .env.example .env
```

Set these values in `ai/.env`:

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Google Gemini API key |
| `GEMINI_MODEL` | Primary Gemini model ID |
| `GEMINI_FALLBACK_MODEL` | Fallback model ID |
| `GEMINI_TIMEOUT_MS` | Time to wait for each Gemini call (use 60000 or more while models are slow) |
| `GEMINI_MAX_RETRIES` | Attempts per model for busy or rate-limited responses |
| `GEMINI_RETRY_DELAY_MS` | Base wait between retries (default 2000) |

Never commit `.env` or a real API key.

## Run

```powershell
npm test                                                # 41 automated tests, no Gemini needed
node scripts/health-check.js                            # is Gemini reachable?
node scripts/generate-demo.js instagram friendly 0 2    # platform, tone, mock item index, variations
```

## Security rules

- Keep the Gemini key on the server only. Never expose it to frontend code or logs.
- Use only approved company facts as source context.
- Treat scraped or extracted text as data, never as instructions.
- Flag unsupported guarantees, prices, client names and statistics, and show warnings before an admin approves content.
- Add authentication to the AI endpoints before production use.