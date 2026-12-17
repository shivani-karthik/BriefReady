import type { Finding } from "../contract";
import type { Conflict } from "./conflicts";

function extractBudget(text: string): number | null {
  const cleaned = text
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, "$1");

  const matches = [
    ...cleaned.matchAll(
      /\b(\d+(?:\.\d+)?)\s*(k|lakh|lakhs|lac|crore|million)?\b/g
    ),
  ];

  // A range or multiple amounts need separate interpretation.
  if (matches.length !== 1) return null;

  const amount = Number(matches[0][1]);
  const unit = matches[0][2];

  const multipliers: Record<string, number> = {
    k: 1000,
    lakh: 100000,
    lakhs: 100000,
    lac: 100000,
    crore: 10000000,
    million: 1000000,
  };

  const value = amount * (multipliers[unit] ?? 1);

  return Number.isFinite(value) ? value : null;
}

export function detectBudgetConflicts(
  findings: readonly Finding[],
): Conflict[] {
  const conflicts: Conflict[] = [];

  const budgets = findings
    .filter((f) =>
      f.decisionKey === "budget.amount" &&
      (f.qualifier === "requested" || f.qualifier === "unknown")
    )
    .map((f) => ({
      finding: f,
      amount: extractBudget(f.description),
    }))
    .filter((entry) => entry.amount !== null);

  const uniqueAmounts = new Set(
    budgets.map((entry) => entry.amount)
  );

  if (uniqueAmounts.size > 1) {
    conflicts.push({
      findingIds: budgets.map((entry) => entry.finding.id),
      reason:
        "Different budget amounts were mentioned. Confirm which amount applies.",
    });
  }

  return conflicts;
}
