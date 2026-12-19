# BriefReady

**Team BrainNotFound | CodeEncoders Hackathon 2026**

[Try BriefReady](https://briefready-silk-two.vercel.app/)

## About the project

“Build me a modern website quickly.”

Requests like this are common, but they leave plenty of room for misunderstanding. How many pages does the client need? Who provides the content? What does quickly mean?

BriefReady helps freelancers and small teams turn informal client messages into editable project briefs. It separates what the client has confirmed from what still needs clarification.

## Features

- Analyse project requests in English and Hinglish.
- Display the original request alongside the review.
- Separate confirmed requirements, unclear wording and missing decisions.
- Verify supporting quotes against the original message.
- Flag potential conflicts and vague requirements.
- Preserve exclusions, optional features and conditional requests.
- Generate an editable project brief and deliverables checklist.
- Suggest up to five prioritised questions for the client.
- Label user edits separately from client-confirmed requirements.
- Copy the brief, checklist and questions individually.
- Provide a manual copying option when clipboard access is blocked.
- Explain why unsupported findings were rejected.
- Support desktop and mobile screens.

## Round 3 improvements

- Review client replies and accept or reject proposed updates.
- Resolve conflicting requirements by choosing between statements.
- Correct requirement qualifiers and undo corrections.
- Save approved versions and compare later client messages using Scope Guard.
- Review additions and removals before updating the brief.
- Save, rename, reopen and delete projects in the browser.
- Download and reopen JSON project files.

## How it works

1. Paste a client request and select **Create draft**.
2. Review the extracted requirements alongside their original quotes.
3. Check unclear wording, potential conflicts and missing decisions.
4. Edit the generated brief and checklist.
5. Copy the brief and send the suggested questions to the client.

For example, “I'll send the photos later” confirms who will provide the photos. The delivery date remains **To be confirmed**.

## Technology stack

| Technology | Purpose |
|---|---|
| Next.js | Application framework and API routes |
| React | User interface |
| TypeScript | Application logic and type safety |
| Tailwind CSS and CSS | Styling and responsive layouts |
| Google Gemini | Requirement extraction |
| Zod | Data structure validation |
| Vitest | Unit testing |
| Playwright | Browser workflow testing |
| JSON | Synthetic evaluation cases and results |
| GitHub | Version control and collaboration |
| Vercel | Hosting and deployment |

## Technical approach

The browser sends the request to a server-side API route, which uses Google Gemini to extract structured requirements.

Each finding passes through a validation process. Zod checks the response structure, while the application verifies supporting quotes against the original message and checks qualifiers.

The application then identifies open decisions, detects potential conflicts and generates the brief, checklist and client questions.

Only confirmed, requested deliverables and features are included in the checklist. Unresolved details remain marked as "To be confirmed".

## Running locally

### Prerequisites

- Node.js 24 recommended
- npm
- Google Gemini API key

### Installation

Clone the repository and install dependencies.

```bash
git clone https://github.com/shivani-karthik/BriefReady.git
cd BriefReady
npm ci
```

Create a `.env.local` file in the project root.

```dotenv
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Start the development server.

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Testing

Run unit tests.

```bash
npm test
```

Install Chromium and run browser tests.

```bash
npx playwright install chromium
npm run test:e2e
```

Create a production build.

```bash
npm run build
```

The browser tests use simulated analysis responses to check the interface, editing, copying and clipboard fallback. Live model behaviour was evaluated separately.

## Round 3 workflow

After reviewing a draft, paste a client reply and review its proposed
updates. Approve a version before comparing later messages. Review each
scope change and save a new version when ready.

Use My projects to save work in the current browser profile.
Saved projects remain available between sessions. Download a project
file to keep a separate backup or move it to another device.

No login is required. Anyone using the same browser profile may access
its saved projects.

## Round 2 evaluation and results

We prepared 30 distinct synthetic project requests covering six categories.

| Category | Cases |
|---|---:|
| Vague requests | 5 |
| Clear requirements | 5 |
| Exclusions, optional and conditional requirements | 5 |
| Conflicting requirements | 5 |
| Hinglish requests | 5 |
| Misleading instructions | 5 |
| **Total** | **30** |

Twenty cases were used during development. The remaining ten were kept separate for evaluation and run twice against the frozen version at commit `90dd288`.

### Held-out evaluation

| Measure | Run 1 | Run 2 |
|---|---:|---:|
| Requests completed | 10/10 | 10/10 |
| Retained quotes matching the source | 52/52 | 50/50 |
| Findings rejected during validation | 1 | 0 |
| Excluded, optional or conditional items entering the checklist | 0 | 0 |

The evaluation also revealed limitations. Some budget and content-ownership conflicts were missed, and a few clarification questions were incomplete. One finding was rejected because its supporting quote contained an ellipsis that was absent from the original message.

These results describe our internal synthetic evaluation. Matching quotes alone does not establish overall accuracy.

### Evaluation files

- [Development cases – Shivani](evals/dev-shivani.json)
- [Development cases – Srinika](evals/dev-srinika.json)
- [Held-out cases](evals/heldout-srinika.json)
- [Evaluation results](evals/results/)
- [Page-level checks](evals/page-checks.ts)

To run development cases with the local server running:

```bash
node evals/run.mjs evals/dev-shivani.json evals/results/local-run.json gemini-3.5-flash-lite
```

To replay saved evaluation results without making additional model calls:

```bash
npx tsx evals/page-checks.ts evals/heldout-srinika.json evals/results/heldout-run1.json evals/results/heldout-run2.json
```

## Project structure

```text
app/                 Main interface and API routes
components/          Review, editing and copy controls
lib/analysis/        Extraction, validation and conflict detection
lib/brief/           Brief and checklist generation
lib/contract.ts      Shared data structures
lib/slots.ts         Project decision definitions
lib/state.ts         Application state management
tests/               Unit tests
e2e/                 Browser tests
evals/               Synthetic cases and evaluation scripts
evals/results/       Saved evaluation results
```

## Privacy and limitations

- The Gemini API key is kept on the server.
- Requests are sent to Google Gemini for analysis. Users should remove confidential information before submitting.
- No account or application database is required.
- The current draft survives a refresh in the same tab. Save a named project before closing the tab.
- Clearing browser data removes locally saved projects.
- Client replies and later messages are also sent to Gemini for analysis.
- Model responses may vary between runs.
- Conflict detection can miss disagreements.
- Users should review the generated brief before sharing it with a client.
