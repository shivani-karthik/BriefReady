# BriefReady

Paste a client's project request and get an editable draft brief. Findings are labelled Confirmed or Unclear with the client's exact words quoted, excluded, optional and conditional wording is kept separate, and missing decisions stay "To be confirmed".

Team BrainNotFound: Shivani Karthik, Srinika Warrier 

Live: https://briefready-silk-two.vercel.app/

## What works
- Paste one request and keep its original wording on screen
- Gemini review with code-checked quotes, status, and qualifier
- Conflict flags, open decisions, and client questions
- Editable brief and checklist, with every edit labelled and the label included in copied text
- Copy with a manual-copy fallback, and recovery from analysis errors

## Not built yet
Client-reply analysis, Scope Guard, approved versions, and export/import.

## Run it locally
Requires Node 22 or newer.

    npm ci
    npm run dev

Create `.env.local` with your own values (never commit it):

    GEMINI_API_KEY=your-key
    GEMINI_MODEL=gemini-3.5-flash-lite

## Checks
    npm test            unit tests
    npm run test:e2e    browser tests (the analysis response is faked)
    npm run build

## Evaluation
Synthetic, team-written cases are in `evals/`, results in `evals/results/`.

    node evals/run.mjs <cases.json> <results.json> <model-name>
    npx tsx evals/page-checks.ts <cases.json> <results.json>

The first needs the app running (or EVAL_URL set to a deployed /api/analyse). The second replays saved results through the app's own logic and makes no AI calls.

## Layout
- `app/`: main page and `/api/analyse`
- `lib/analysis/`: Gemini call, quote and qualifier checks, conflicts, open decisions
- `lib/brief/`: brief builder and reply proposals
- `lib/contract.ts`, `lib/slots.ts`, `lib/state.ts`: shared data shapes, decision list, state
- `components/`: screens
- `tests/`, `e2e/`: tests

## Limits
- A valid quote can still be misread; users review the meaning.
- Model answers vary between runs, and analysis occasionally fails and needs a retry.
- Conflict detection is a heuristic and misses some conflicts.
- Work lives in the browser tab and is lost on refresh.
- Text is sent to Google Gemini. Use synthetic or cleaned requests.
- Thirty synthetic cases do not show general reliability or real-user results.

