// Replays saved runs through the app's own logic. Evaluation only; makes no AI calls.
import { readFileSync } from "node:fs";
import { buildBrief } from "../lib/brief/buildBrief";
import { detectConflicts } from "../lib/analysis/conflicts";
import { deriveDecisions } from "../lib/analysis/deriveDecisions";
import { activeFindings, initialState } from "../lib/state";

const [casesPath, ...runPaths] = process.argv.slice(2);
const cases = JSON.parse(readFileSync(casesPath, "utf8")).cases;

for (const runPath of runPaths) {
  console.log("==", runPath);
  for (const x of JSON.parse(readFileSync(runPath, "utf8")).results) {
    const c = cases.find((k: any) => k.id === x.id);
    if (!x.response.ok) { console.log(x.id, "NO RESULT"); continue; }
    const findings = x.response.result.findings;
    const source = { id: x.id, kind: "request" as const, text: c.message };
    const state: any = { ...initialState, sources: [source], findings, mode: "ai" };
    const conflicts = detectConflicts(activeFindings(state));
    const decisions: any[] = deriveDecisions(state);
    const brief = buildBrief(state, { openDecisions: decisions, conflicts });

    const spans = (quote: string): [number, number] => [c.message.indexOf(quote), c.message.indexOf(quote) + quote.length];
    const inChecklist = (quote: string) => {
      const [s, t] = spans(quote);
      return brief.checklist.some((l) => l.findingIds.some((id) =>
        findings.find((f: any) => f.id === id)?.evidence.some((v: any) => v.start < t && v.end > s)));
    };
    const leaks = c.expected.filter((e: any) => (e[2] !== "requested" || e[1] === "unclear") && inChecklist(e[3])).map((e: any) => e[0]);

    const keys = new Set(decisions.filter((d) => d.relevant !== false).map((d) => d.key));
    const allowed = new Set([...c.open, ...(c.openOptional ?? [])]);
    const notAsked = c.open.filter((k: string) => !keys.has(k));
    const extra = [...keys].filter((k) => !allowed.has(k as string));

    console.log(x.id, "| checklist:", brief.checklist.map((l) => l.text).join("; "));
    console.log("   conflicts:", conflicts.length, "| leaks:", leaks.join(", ") || "none",
      "| expected open but not asked:", notAsked.join(", ") || "none", "| asked but not expected:", extra.join(", ") || "none");
  }
}