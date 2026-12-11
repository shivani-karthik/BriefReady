import { describe, expect, it } from "vitest";
import type { Finding } from "../lib/contract";
import { applyFindingGuards } from "../lib/analysis/guards";

function finding(
  quote: string,
  qualifier: Finding["qualifier"] = "requested",
): Finding {
  return {
    id: "finding-test",
    topic: "features",
    decisionKey: "features.list",
    entityKey: "online-payments",
    category: "feature",
    status: "confirmed",
    qualifier,
    description: "Online payments",
    evidenceRefs: [{ sourceId: "request-1", quote }],
    evidence: [
      {
        sourceId: "request-1",
        quote,
        start: 0,
        end: quote.length,
      },
    ],
    notes: [],
    origin: "extracted",
  };
}

describe("applyFindingGuards", () => {
  it("keeps an explicit request confirmed", () => {
    const result = applyFindingGuards(
      finding("Add online payments."),
    );

    expect(result.status).toBe("confirmed");
    expect(result.qualifier).toBe("requested");
  });

  it("flags negation incorrectly labelled as requested", () => {
    const result = applyFindingGuards(
      finding("No online payments."),
    );

    expect(result.status).toBe("unclear");
    expect(result.notes.length).toBeGreaterThan(0);
  });

  it("preserves an explicit exclusion", () => {
    const result = applyFindingGuards(
      finding("No online payments.", "excluded"),
    );

    expect(result.status).toBe("confirmed");
    expect(result.qualifier).toBe("excluded");
  });

  it.each(["optional", "conditional", "unknown"] as const)(
    "keeps %s work unresolved",
    (qualifier) => {
      const result = applyFindingGuards(
        finding("Online payments", qualifier),
      );

      expect(result.status).toBe("unclear");
      expect(result.qualifier).toBe(qualifier);
    },
  );

  it("flags conditional wording labelled as requested", () => {
    const result = applyFindingGuards(
      finding("Add online payments if budget allows."),
    );

    expect(result.status).toBe("unclear");
  });

  it("does not mutate the original finding", () => {
    const original = finding("No online payments.");
    const before = structuredClone(original);

    applyFindingGuards(original);

    expect(original).toEqual(before);
  });
});