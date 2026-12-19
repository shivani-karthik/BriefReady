 #BriefReady


**Team BrainNotFound | CodeEncoders Hackathon 2026**


[Try BriefReady](https://briefready-silk-two.vercel.app/)


BriefReady turns a client's message into an editable website brief, a deliverables checklist and up to five questions to ask before quoting. It supports English and Hinglish. No sign-in is required.


## Try a project


Paste this request and select **Create draft**.


> We need a bakery website with a menu page. No online payments. Add table booking only if the budget allows.


Check the **Deliverables checklist**. The site and menu page belong there. Online payments should be excluded and table booking should stay conditional.


Compare each finding with the original quote. Edit the brief and copy the questions you want to send. If clipboard access is blocked, the app displays the text for manual copying.


## What changed in Round 3


1. **Client replies and conflict resolution.** Paste a reply and accept or reject each proposed update. When statements conflict, compare the source quotes, choose one or leave the decision open. You can undo a choice.
2. **Approved versions and Scope Guard.** Record who approved the brief, how and when. Save version 1, then compare “Please add card payments” with it under **Later changes**. Review the change against the earlier exclusion before saving a new version. The original snapshot remains available.
3. **Requirement corrections.** Change an item to requested, optional, conditional or excluded. The checklist updates, the original quote stays visible and the app labels your correction. **Undo** restores the previous label.


## Saving a project


A draft survives a refresh in the same tab. To return after closing the tab, give the project a name under **My projects** and select **Save project**. You can reopen, rename or delete saved projects.


Use **Download project** to keep a JSON backup. On another device, select **Open a saved project** and choose the file. An invalid file leaves the current draft unchanged.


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


On a fresh clone, run `next typegen` before checking TypeScript so the generated layout types are available. Playwright starts the development server on port 3000 or reuses an existing one.


```bash
npm test
npx next typegen
npx tsc --noEmit
npx playwright install chromium
npm run test:e2e
npm run build
```


## Round 3 results


### Automated checks


At [bb23db7](https://github.com/shivani-karthik/BriefReady/commit/bb23db7191c568e7b34b1afaa07715748a45d586), 139 Vitest cases and both Playwright tests passed. The fresh-clone installation, type check and production build also passed.


Playwright uses simulated responses to check pasting, reviewing, editing, copying and the clipboard fallback. Approval, Scope Guard and file export are outside those two tests.


### Manual browser checks


All five checks passed in a private window on the live build at `0b33321`.


| Check | What we observed |
|---|---|
| Budget conflict | Choosing ₹35,000 removed ₹25,000. Undo restored both amounts. |
| Qualifier correction | Marking search optional removed it from the checklist. The quote and correction label remained visible. Undo restored the item. |
| Refresh | The request, correction and draft survived a refresh. |
| Invalid file | Opening an invalid JSON file displayed an error and preserved the current draft. |
| Mobile layout | At 360 px there was no horizontal scrolling or clipped content. |


A separate Scope Guard check also passed. The app flagged a request for card payments against the approved exclusion of online payments.


### Frozen evaluation


We agreed on [ten synthetic cases](eval/round3-cases.md) before running them on `0b33321`. On the first attempt, **6 passed, 4 were partial and 0 failed**. A partial result means the workflow completed but missed an expected detail.


| Case | What was missed |
|---|---|
| Srinika 4 | The client offered to send photos next week. The app left both the sender and the date open. A second run gave the same result. |
| SH-R1 | Both budgets were flagged, but the two content providers were not flagged as a conflict. |
| SH-R2 | The menu page was captured, but the remaining page list was treated as settled. |
| SH-R3 | The app asked for currency even though the reply specified ₹40,000. |


After these runs, we updated ownership, page scope and currency checks. The 139 Vitest cases include five new regression tests. The live scores above describe the original build.


Both team members verified the same SHA-256 for their copies of `eval/round3-cases.md`. Line endings affect the hash.


```text
F682020BA5885BD754D1C67A2E80B57A224CB5044A24BAF748BCAC7491CDAC6E
```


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
eval/                Round 3 frozen cases
evals/               Round 2 synthetic cases and evaluation scripts
evals/results/       Saved evaluation results
```


## Privacy and limitations


- Requests, replies and later messages are sent to Google Gemini. Remove confidential information before submitting. Keep the server key in `.env.local` and never commit it.
- Anyone using the same browser profile can open saved projects. Clearing browser data removes them. Keep exported files private.
- The reviewer records approval details. BriefReady does not independently verify the approver's identity.
- A matching quote verifies the wording. Review the interpretation and any missing decisions before sharing a brief.


## Roadmap


Next we plan to separate clear commitments from vague timing, improve how later messages match approved requirements and test more Hinglish requests. Browser coverage will expand to approvals, Scope Guard and file recovery.
