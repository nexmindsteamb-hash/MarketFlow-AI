# MarketFlow AI - Run locally (Windows PowerShell)

## 0. Apply this update (once)
Unzip `marketflow-final-update.zip` over `D:\MarketFlow-AI` (let it overwrite files), then:

    cd D:\MarketFlow-AI
    git pull origin main
    git status
    git add .
    git commit -m "feat: save drafts, approvals, calendar, social accounts, analytics, seed"
    git push origin main

Do NOT add any `.env` file. Check `git status` shows no `.env`.

## 1. Prerequisites
- Node.js 20+
- MongoDB running locally (MongoDB Community Server) OR a free MongoDB Atlas URI.

## 2. Environment files
backend\.env   (copy from .env.example)

    PORT=5000
    MONGO_URI=mongodb://127.0.0.1:27017/marketflow_ai
    JWT_SECRET=any-long-random-text
    TOKEN_ENCRYPTION_KEY=<64 hex characters>

Make a key with:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

ai\.env   (copy from .env.example)

    GEMINI_API_KEY=<your rotated key>
    GEMINI_MODEL=gemini-4-hydrogen
    GEMINI_FALLBACK_MODEL=gemini-3.8-flash
    GEMINI_TIMEOUT_MS=120000
    GEMINI_MAX_RETRIES=2

Note: the backend loads the AI module from ..\ai, and `@google/genai` + `dotenv` are installed in ai\. 
If the backend says it cannot find the Gemini package or key, run `npm install` in ai\ and check ai\.env.

## 3. Install and start (3 terminals)

    cd D:\MarketFlow-AI\ai ; npm install
    cd D:\MarketFlow-AI\backend ; npm install ; npm run seed ; npm run dev
    cd D:\MarketFlow-AI\frontend ; npm install ; npm run dev

Open http://localhost:5173

Seed login: admin@marketflow.test / Admin@12345  (demo data, labelled "Demo:")

## 4. Demo flow
1. Login.
2. Company Data: approve a pending item (seed items are already approved).
3. Campaigns: Create (or use "Demo Campaign").
4. Content Studio: pick approved content, platform, tone -> Generate -> "Save as draft".
5. Approvals: Edit if needed -> Approve -> "Create post".
6. Social Accounts: connect a test-mode account (seed already created three).
7. Calendar: Approve post -> Publish now or Schedule (a minute ahead).
8. Analytics: totals and recent posts.

## 5. Problems
- "Backend connection failed": backend not running or Mongo not reachable.
- Gemini 503: retry; the fallback model handles most cases.
- 401 after login: clear localStorage and log in again.
