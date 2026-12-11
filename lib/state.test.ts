import { describe, expect, it } from "vitest";
import type { Finding } from "./contract";
import { activeFindings, initialState, reducer, type State } from "./state";

const finding = (id: string): Finding => ({
  id, topic: "timeline", decisionKey: "timeline.launchDate", category: "date", status: "unclear",
  qualifier: "requested", description: id, evidenceRefs: [{ sourceId: "s1", quote: "quickly" }],
  evidence: [{ sourceId: "s1", quote: "quickly", start: 0, end: 7 }], notes: [], origin: "extracted",
});

const start: State = {
  ...initialState,
  findings: [finding("old")],
  edits: [{ lineKey: "date", text: "my note", findingIds: ["old"], userEdited: true }],
  proposals: [{ id: "p1", finding: finding("new"), beforeIds: ["old"], type: "resolves_unclear", replaceIds: ["old"] }],
};

describe("decide", () => {
  it("accepting replaces the finding and keeps the user's note", () => {
    const next = reducer(start, { type: "decide", proposalId: "p1", accept: true, replaceIds: ["old"] });
    expect(activeFindings(next).map((f) => f.id)).toEqual(["new"]);
    expect(next.orphanedEdits[0].text).toBe("my note");
  });

  it("rejecting changes no findings or edits", () => {
    const next = reducer(start, { type: "decide", proposalId: "p1", accept: false, replaceIds: ["old"] });
    expect(next.findings).toEqual(start.findings);
    expect(next.edits).toEqual(start.edits);
    expect(next.proposals).toEqual([]);
  });
});