
import type { Finding, OpenDecision } from "../contract";
import { EDITED_LABEL } from "../copy";
import { DECISIONS, type Topic } from "../slots";
import { activeFindings, decisionId, type State } from "../state";

export type BriefLine = {
  key: string;
  text: string;
  edited: boolean;
  originalText: string;
  relabelled: boolean;
  findingIds: string[];
  quotes: { sourceId: string; quote: string }[];
};
export type BriefSection = { title: string; lines: BriefLine[] };
export type Brief = { sections: BriefSection[]; checklist: BriefLine[] };
export type Derived = { openDecisions: OpenDecision[]; conflicts: { findingIds: string[] }[] };

const TOPIC_TITLES: [Topic | "other", string][] = [
  ["project", "Project"], ["pages", "Pages"], ["features", "Features"], ["timeline", "Timeline"],
  ["budget", "Budget"], ["hosting", "Hosting and domain"], ["content", "Written content"],
  ["media", "Photos and media"], ["design", "Design"], ["acceptance", "Acceptance"], ["other", "Other statements"],
];

export function buildBrief(state: State, derived: Derived): Brief {
  const findings = activeFindings(state);
  const conflicted = new Set(derived.conflicts.flatMap((c) => c.findingIds));
  const open = derived.openDecisions.filter(
    (d) => d.relevant && !d.dismissed && !state.dismissedDecisionKeys.includes(decisionId(d.key, d.entityKey)),
  );
  const usedKeys = new Set<string>();

  function line(key: string, original: string, related: Finding[]): BriefLine {
    usedKeys.add(key);
    const edit = state.edits.find((e) => e.lineKey === key);
    return {
      key,
      text: edit ? edit.text : original,
      edited: Boolean(edit),
      relabelled: related.some((x) => x.id in state.overrides),
      originalText: original,
      findingIds: related.map((f) => f.id),
      quotes: related.flatMap((f) => f.evidence.map(({ sourceId, quote }) => ({ sourceId, quote }))),
    };
  }

  function findingLine(f: Finding): BriefLine {
    let text = f.description;
    if (conflicted.has(f.id)) text = `Conflicting: ${text}`;
    else if (f.status === "unclear" || f.qualifier === "unknown") text = `Unclear: ${text}`;
    if (f.qualifier === "optional" || f.qualifier === "conditional") text += " (inclusion: To be confirmed)";
    return line(`finding:${f.id}`, text, [f]);
  }

  const settled = (f: Finding) => f.qualifier === "requested" || f.qualifier === "unknown";

  const sections: BriefSection[] = TOPIC_TITLES.map(([topic, title]) => ({
    title,
    lines: [
      ...findings.filter((f) => f.topic === topic && settled(f)).map(findingLine),
      ...open.filter((d) => d.topic === topic).map((d) => {
        const label = DECISIONS.find((x) => x.key === d.key)!.label;
        const name = d.entityKey ? `${label} (${d.entityKey.replace(/-/g, " ")})` : label;
        return line(`open:${decisionId(d.key, d.entityKey)}`, `${name}: To be confirmed`, []);
      }),
    ],
  }));

  for (const [qualifier, title] of [["excluded", "Excluded"], ["optional", "Optional ideas"], ["conditional", "Conditional"]] as const) {
    sections.push({ title, lines: findings.filter((f) => f.qualifier === qualifier).map(findingLine) });
  }

  const checklist = findings
    .filter((f) =>
      f.status === "confirmed" && f.qualifier === "requested" && f.evidence.length > 0 &&
      !conflicted.has(f.id) && (f.category === "deliverable" || f.category === "feature"))
    .map((f) => {
      const needsDetail = open.some((d) => d.key === "features.behaviour" && d.entityKey === f.entityKey);
      return line(`check:${f.id}`, needsDetail ? `${f.description} (details to be confirmed)` : f.description, [f]);
    });

  // Edits whose line has gone are kept, never silently lost.
  const notes = [...state.edits.filter((e) => !usedKeys.has(e.lineKey)), ...state.orphanedEdits];
  sections.push({
    title: "Saved user notes",
    relabelled: false,
    lines: notes.map((e, i) => ({
      key: `note:${i}:${e.lineKey}`, text: e.text, edited: true, originalText: "", findingIds: e.findingIds, quotes: [],
    })),
  });

  return { sections: sections.filter((s) => s.lines.length > 0), checklist };
}

const RELABELLED = " [Qualifier changed by you]";

// Edited lines carry the label and never the client's quote.
function plain(l: BriefLine): string {
  const mark = l.relabelled ? RELABELLED : "";
  if (l.edited) return `${l.text} [${EDITED_LABEL}]${mark}`;
  const quotes = l.quotes.map((q) => `"${q.quote}"`).join(", ");
  return (quotes ? `${l.text} (client wrote: ${quotes})` : l.text) + mark;
}

export const briefToText = (brief: Brief) =>
  brief.sections.map((s) => [s.title, ...s.lines.map((l) => `- ${plain(l)}`)].join("\n")).join("\n\n");

export const checklistToText = (brief: Brief) =>
  brief.checklist.map((l) => `[ ] ${l.edited ? plain(l) : l.text + (l.relabelled ? RELABELLED : "")}`).join("\n");