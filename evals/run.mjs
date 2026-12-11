// Usage: node evals/run.mjs <cases.json> <results.json> <model-name>
// The app must be running (npm.cmd run dev). Synthetic cases only.
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const [casesPath, outPath, model] = process.argv.slice(2);
if (!model) {
  console.error("Usage: node evals/run.mjs <cases.json> <results.json> <model-name>");
  process.exit(1);
}
const URL = process.env.EVAL_URL ?? "http://localhost:3000/api/analyse";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { cases } = JSON.parse(readFileSync(casesPath, "utf8"));

async function analyse(testCase) {
  const body = {
    source: { id: testCase.id, kind: "request", text: testCase.message },
    context: { sources: [], activeFindings: [], questions: [] },
    answeredQuestionIds: [],
  };
  const attempts = [];
  for (let i = 0; i < 3; i++) {
    const started = Date.now();
    let data;
    try {
      const res = await fetch(URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      data = await res.json();
    } catch (error) {
      data = { ok: false, code: "no_response", message: String(error) };
    }
    attempts.push({ ms: Date.now() - started, ok: data.ok, code: data.code });
    if (data.code !== "rate_limited") return { data, attempts };
    if (i < 2) await sleep(30000);
  }
  return { data: { ok: false, code: "rate_limited" }, attempts };
}

// These counts are pointers for human review, not accuracy scores.
function check(testCase, findings) {
  const spans = (quote) => {
    const start = testCase.message.indexOf(quote);
    return [start, start + quote.length];
  };
  const overlaps = (finding, quote) => {
    const [start, end] = spans(quote);
    return finding.evidence.some((e) => e.start < end && e.end > start);
  };
  const evidence = findings.flatMap((f) => f.evidence);
  const committed = findings.filter((f) =>
    f.status === "confirmed" && f.qualifier === "requested" && ["deliverable", "feature"].includes(f.category));

  return {
    evidenceTotal: evidence.length,
    evidenceBad: evidence.filter((e) => testCase.message.slice(e.start, e.end) !== e.quote).length,
    possibleMisses: testCase.expected.filter(([, , , quote]) => !findings.some((f) => overlaps(f, quote))).map(([item]) => item),
    possibleQualifierErrors: testCase.expected
      .filter(([, , qualifier, quote]) => {
        const hits = findings.filter((f) => overlaps(f, quote));
        return hits.length > 0 && !hits.some((f) => f.qualifier === qualifier);
      })
      .map(([item]) => item),
    possibleChecklistLeaks: testCase.expected
      .filter(([, , qualifier, quote]) => qualifier !== "requested" && committed.some((f) => overlaps(f, quote)))
      .map(([item]) => item),
    confirmedToReview: findings.filter((f) => f.status === "confirmed").map((f) => f.description),
  };
}

const results = [];
for (const testCase of cases) {
  const { data, attempts } = await analyse(testCase);
  const row = { id: testCase.id, attempts, response: data };
  if (data.ok && data.result.mode === "ai") row.checks = check(testCase, data.result.findings);
  results.push(row);
  console.log(testCase.id, row.checks ? "ok" : `FAILED (${data.code ?? data.result?.mode})`);
  await sleep(Number(process.env.EVAL_PAUSE ?? 7000));
}

const total = (key) => results.reduce((n, r) => n + (r.checks ? [r.checks[key]].flat().length : 0), 0);
const sum = (key) => results.reduce((n, r) => n + (r.checks?.[key] ?? 0), 0);
const summary = {
  cases: cases.length,
  failedCases: results.filter((r) => !r.checks).length,
  calls: results.reduce((n, r) => n + r.attempts.length, 0),
  evidenceTotal: sum("evidenceTotal"),
  evidenceBad: sum("evidenceBad"),
  rejected: results.reduce((n, r) => n + (r.response.result?.rejected.length ?? 0), 0),
  possibleMisses: total("possibleMisses"),
  possibleQualifierErrors: total("possibleQualifierErrors"),
  possibleChecklistLeaks: total("possibleChecklistLeaks"),
};
const commit = execSync("git rev-parse --short HEAD").toString().trim();

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify({ runDate: new Date().toISOString(), model, commit, summary, results }, null, 2));
console.log(summary);