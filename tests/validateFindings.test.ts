import { describe, expect, it } from "vitest";
import {
  FindingSchema,
  LIMITS,
  type Source,
} from "../lib/contract";
import { validateFindings } from "../lib/analysis/validateFindings";

const sources: Source[] = [
  {
    id: "request-1",
    kind: "request",
    text: "Build a bakery website.",
  },
];

function candidate() {
  return {
    topic: "project",
    decisionKey: "project.purpose",
    category: "deliverable",
    status: "confirmed",
    qualifier: "requested",
    description: "Build a bakery website.",
    evidenceRefs: [
      {
        sourceId: "request-1",
        quote: "Build a bakery website.",
      },
    ],
  };
}

describe("validateFindings", () => {
  it("accepts a valid finding with original source offsets", () => {
    const result = validateFindings([candidate()], sources);

    expect(result.rejected).toEqual([]);
    expect(result.findings).toHaveLength(1);

    const finding = result.findings[0];

    expect(FindingSchema.safeParse(finding).success).toBe(true);
    expect(finding.evidence).toEqual([
      {
        sourceId: "request-1",
        quote: sources[0].text,
        start: 0,
        end: sources[0].text.length,
      },
    ]);
  });

  it("rejects a finding whose quote is absent", () => {
    const entry = {
      ...candidate(),
      evidenceRefs: [
        { sourceId: "request-1", quote: "Online payments" },
      ],
    };

    const result = validateFindings([entry], sources);

    expect(result.findings).toEqual([]);
    expect(result.rejected[0].reason).toBe("quote_not_found");
  });

  it("rejects the whole finding if any reference fails", () => {
    const entry = {
      ...candidate(),
      evidenceRefs: [
        ...candidate().evidenceRefs,
        { sourceId: "unknown-source", quote: "Build a website" },
      ],
    };

    const result = validateFindings([entry], sources);

    expect(result.findings).toEqual([]);
    expect(result.rejected[0].reason).toBe("source_not_found");
  });

  it("rejects invalid structure but keeps other valid entries", () => {
    const result = validateFindings(
      [{ ...candidate(), topic: "budget" }, candidate()],
      sources,
    );

    expect(result.rejected).toHaveLength(1);
    expect(result.findings).toHaveLength(1);
  });

  it("assigns distinct IDs within and across calls", () => {
    const first = validateFindings(
      [candidate(), candidate()],
      sources,
    );
    const second = validateFindings([candidate()], sources);

    const ids = [...first.findings, ...second.findings].map(
      (finding) => finding.id,
    );

    expect(new Set(ids).size).toBe(3);
  });

  it("rejects batches exceeding the finding limit", () => {
    const entries = Array.from(
      { length: LIMITS.findings + 1 },
      candidate,
    );

    expect(() => validateFindings(entries, sources)).toThrow(
      "Too many findings",
    );
  });
});
