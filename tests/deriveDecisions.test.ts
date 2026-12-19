import { describe, expect, it } from "vitest";
import type { Finding } from "../lib/contract";
import { deriveDecisions } from "../lib/analysis/deriveDecisions";
import { DECISIONS, type DecisionKey } from "../lib/slots";
import { initialState, type State } from "../lib/state";

function finding(
  key: DecisionKey,
  changes: Partial<Finding> = {},
): Finding {
  return {
    id: `finding-${key}`,
    decisionKey: key,
    topic: DECISIONS.find((d) => d.key === key)!.topic,
    category: "constraint",
    status: "confirmed",
    qualifier: "requested",
    description: "Synthetic finding",
    evidenceRefs: [{ sourceId: "s1", quote: "Synthetic request" }],
    evidence: [
      {
        sourceId: "s1",
        quote: "Synthetic request",
        start: 0,
        end: 17,
      },
    ],
    notes: [],
    origin: "extracted",
    ...changes,
  };
}

function state(findings: Finding[]): State {
  return {
    ...initialState,
    sources: [
      { id: "s1", kind: "request", text: "Synthetic request" },
    ],
    findings,
  };
}

describe("deriveDecisions", () => {
  function quoted(key: DecisionKey, quote: string) {
    return finding(key, {
      evidenceRefs: [{ sourceId: "s1", quote }],
      evidence: [{ sourceId: "s1", quote, start: 0, end: quote.length }],
    });
  }

  it("keeps page scope open for an individual page request", () => {
    const result = deriveDecisions(state([
      quoted("pages.list", "Add a services page"),
    ]));
    expect(result.some(d => d.key === "pages.list")).toBe(true);
  });

  it("respects an explicit single page scope", () => {
    const result = deriveDecisions(state([
      quoted("pages.list", "A single page website"),
    ]));
    expect(result.some(d => d.key === "pages.list")).toBe(false);
  });

  it("recognises an explicit rupee symbol", () => {
    const result = deriveDecisions(state([
      quoted("budget.amount", "Budget is \u20b918000"),
    ]));
    expect(result.some(d => d.key === "budget.currency")).toBe(false);
  });

  it("keeps currency open for a bare amount", () => {
    const result = deriveDecisions(state([
      quoted("budget.amount", "Budget is 18000"),
    ]));
    expect(result.some(d => d.key === "budget.currency")).toBe(true);
  });

  it("shows no decisions before a request is analysed", () => {
    expect(deriveDecisions(initialState)).toEqual([]);
  });

  it("keeps a missing deadline unresolved", () => {
    const decisions = deriveDecisions(state([]));

    expect(
      decisions.find((d) => d.key === "timeline.launchDate"),
    ).toMatchObject({
      state: "missing",
      findingIds: [],
    });
  });

  it("does not infer delivery date from content ownership", () => {
    const decisions = deriveDecisions(
      state([finding("content.provider")]),
    );

    expect(
      decisions.some((d) => d.key === "content.provider"),
    ).toBe(false);

    expect(
      decisions.find((d) => d.key === "content.date")?.state,
    ).toBe("missing");
  });

  it("keeps vague wording unclear rather than missing", () => {
    const decisions = deriveDecisions(
      state([
        finding("timeline.launchDate", {
          status: "unclear",
          qualifier: "unknown",
        }),
      ]),
    );

    expect(
      decisions.find((d) => d.key === "timeline.launchDate"),
    ).toMatchObject({
      state: "unclear",
      findingIds: ["finding-timeline.launchDate"],
    });
  });

  it("does not ask how to implement an excluded feature", () => {
    const decisions = deriveDecisions(
      state([
        finding("features.inclusion", {
          entityKey: "online-payments",
          qualifier: "excluded",
        }),
      ]),
    );

    expect(
      decisions.some((d) => d.entityKey === "online-payments"),
    ).toBe(false);
  });

  it("asks whether an optional feature is included first", () => {
    const decisions = deriveDecisions(
      state([
        finding("features.list", {
          entityKey: "blog",
          status: "unclear",
          qualifier: "optional",
        }),
      ]),
    );

    expect(
      decisions.find(
        (d) => d.key === "features.inclusion" &&
          d.entityKey === "blog",
      )?.state,
    ).toBe("unclear");

    expect(
      decisions.some((d) => d.key === "features.behaviour"),
    ).toBe(false);
  });

  it("keeps behaviour decisions separate for each feature", () => {
    const decisions = deriveDecisions(
      state([
        finding("features.list", {
          id: "blog",
          entityKey: "blog",
        }),
        finding("features.list", {
          id: "ordering",
          entityKey: "online-ordering",
        }),
        finding("features.behaviour", {
          entityKey: "blog",
        }),
      ]),
    );

    const behaviour = decisions.filter(
      (d) => d.key === "features.behaviour",
    );

    expect(behaviour).toHaveLength(1);
    expect(behaviour[0].entityKey).toBe("online-ordering");
  });
});
