import { describe, expect, it } from "vitest";
import type { Finding } from "../lib/contract";
import { detectBudgetConflicts } from "../lib/analysis/budgetConflicts";

function budget(id: string, description: string): Finding {
  return {
    id,
    topic: "budget",
    decisionKey: "budget.amount",
    category: "constraint",
    status: "confirmed",
    qualifier: "requested",
    description,
    evidenceRefs: [
      { sourceId: "source-1", quote: description },
    ],
    evidence: [
      {
        sourceId: "source-1",
        quote: description,
        start: 0,
        end: description.length,
      },
    ],
    notes: [],
    origin: "extracted",
  };
}

describe("Budget conflict detection", () => {
  it("detects different budget amounts", () => {
    const result = detectBudgetConflicts([
      budget("a", "INR 12000"),
      budget("b", "INR 18000"),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].findingIds).toEqual(["a", "b"]);
  });

  it("ignores identical budgets", () => {
    expect(detectBudgetConflicts([
      budget("a", "INR 30000"),
      budget("b", "INR 30000"),
    ])).toHaveLength(0);
  });

  it("recognises equivalent shorthand amounts", () => {
    expect(detectBudgetConflicts([
      budget("a", "30,000"),
      budget("b", "30k"),
    ])).toHaveLength(0);
  });

  it("recognises Indian lakh notation", () => {
    expect(detectBudgetConflicts([
      budget("a", "1,00,000"),
      budget("b", "1 lakh"),
    ])).toHaveLength(0);
  });

  it("does not treat a budget range as a conflict", () => {
    expect(detectBudgetConflicts([
      budget("a", "20000 to 30000"),
    ])).toHaveLength(0);
  });

  it("does not invent vague budget amounts", () => {
    expect(detectBudgetConflicts([
      budget("a", "Keep it affordable"),
    ])).toHaveLength(0);
  });

  it("ignores excluded budget findings", () => {
    const excluded = budget("b", "40000");
    excluded.qualifier = "excluded";

    expect(detectBudgetConflicts([
      budget("a", "30000"),
      excluded,
    ])).toHaveLength(0);
  });

  it("detects different shorthand budgets", () => {
    expect(detectBudgetConflicts([
      budget("a", "10k"),
      budget("b", "15k"),
    ])).toHaveLength(1);
  });

  it("handles an empty findings list", () => {
    expect(detectBudgetConflicts([])).toHaveLength(0);
  });
});

it("detects conflicting budgets with unknown qualifiers", () => {
  const first = budget("a", "INR 42000");
  const second = budget("b", "INR 51000");

  first.status = second.status = "unclear";
  first.qualifier = second.qualifier = "unknown";

  expect(detectBudgetConflicts([first, second]))
    .toHaveLength(1);
});
