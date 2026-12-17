import { detectOwnershipConflicts } from "./ownershipConflicts";
import { detectBudgetConflicts } from "./budgetConflicts";
import type { Finding } from "../contract";
import { decisionId } from "../state";

export type Conflict = {
  findingIds: string[];
  reason: string;
};

const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const numbers = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

// Deliberately narrow: do not guess relative dates, years or ambiguous numeric dates.
function dates(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) {
    found.add(`${Number(match[1])}-${Number(match[2])}-${Number(match[3])}`);
  }
  for (const match of text.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s*,?\s*(\d{4})\b/gi)) {
    found.add(`${Number(match[3])}-${months.indexOf(match[2].slice(0, 3).toLowerCase()) + 1}-${Number(match[1])}`);
  }
  return [...found];
}

function pageCounts(text: string): string[] {
  return [...text.matchAll(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[\s-]+pages?\b/gi)]
    .map((match) => String(/^\d+$/.test(match[1]) ? Number(match[1]) : numbers.indexOf(match[1].toLowerCase())));
}

export function detectConflicts(findings: readonly Finding[]): Conflict[] {
  const groups = new Map<string, Finding[]>();
  for (const finding of findings) {
    const key = ["features.list", "features.inclusion"].includes(finding.decisionKey)
      ? "features.inclusion"
      : finding.decisionKey;
    const entity = key.startsWith("features.") ? finding.entityKey : undefined;
    const id = decisionId(key, entity);
    groups.set(id, [...(groups.get(id) ?? []), finding]);
  }

  const conflicts: Conflict[] = [
    ...detectBudgetConflicts(findings),
    ...detectOwnershipConflicts(findings),
  ];
  for (const group of groups.values()) {
    const key = group[0].decisionKey;
    const requested = group.filter((f) => f.qualifier === "requested");
    const excluded = group.filter((f) => f.qualifier === "excluded");

    if (key.startsWith("features.") && requested.length && excluded.length) {
      conflicts.push({
        findingIds: [...requested, ...excluded].map((f) => f.id),
        reason: "This feature is both requested and excluded. Confirm whether to include it.",
      });
    }

    const values = group.map((f) => ({
      finding: f,
      values: ["timeline.launchDate", "content.date", "media.date"].includes(key)
        ? dates(f.description)
        : key === "pages.list" ? pageCounts(f.description) : [],
    })).filter((entry) => entry.values.length > 0);

    if (new Set(values.flatMap((entry) => entry.values)).size > 1) {
      conflicts.push({
        findingIds: values.map((entry) => entry.finding.id),
        reason: "Different values were stated for the same decision. Confirm which applies; earlier wording is retained.",
      });
    }
  }
  return conflicts;
}



