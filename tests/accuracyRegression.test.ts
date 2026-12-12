import { describe, expect, it } from "vitest";
import { validateFindings } from "../lib/analysis/validateFindings";
import { deriveDecisions } from "../lib/analysis/deriveDecisions";
import { initialState } from "../lib/state";

function analyseTiming(text: string, description = text) {
  const source = { id: "synthetic", kind: "request" as const, text };
  const result = validateFindings([{
    topic: "timeline", decisionKey: "timeline.launchDate", category: "date",
    status: "confirmed", qualifier: "requested", description,
    evidenceRefs: [{ sourceId: source.id, quote: text }],
  }], [source]);
  return { source, result };
}

describe("unresolved timing regression", () => {
  it.each(["Diwali se pehle bana do", "Launch soon", "Launch next week", "Within 10 days", "Launch on 3 February"])(
    "keeps %s unresolved without inventing a date", (text) => {
      const { source, result } = analyseTiming(text);
      expect(result.rejected).toEqual([]);
      expect(result.findings[0].status).toBe("unclear");
      expect(result.findings[0].evidence[0].quote).toBe(text);
      const state = { ...initialState, sources: [source], findings: result.findings };
      expect(deriveDecisions(state).find((d) => d.key === "timeline.launchDate")?.state).toBe("unclear");
    },
  );

  it.each(["Launch on 3 February 2027", "Launch February 3, 2027", "Launch 2027-02-03"])(
    "preserves a supported explicit date: %s", (text) => {
      expect(analyseTiming(text).result.findings[0].status).toBe("confirmed");
    },
  );

  it("does not trust an invented date in the description when the quote only says Diwali", () => {
    expect(analyseTiming("Diwali se pehle bana do", "Launch 2027-10-29").result.findings[0].status).toBe("unclear");
  });

  it("reports invalid fields without including the original content in the reason", () => {
    const result = validateFindings([{ category: "SECRET-INVALID-VALUE" }], []);
    expect(result.rejected[0].reason).toContain("invalid_structure:");
    expect(result.rejected[0].reason).toContain("category");
    expect(result.rejected[0].reason).not.toContain("SECRET");
  });
});
