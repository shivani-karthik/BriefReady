import { describe, expect, it } from "vitest";
import { FindingSchema, type Finding } from "../lib/contract";
import { detectConflicts } from "../lib/analysis/conflicts";
import { deriveDecisions } from "../lib/analysis/deriveDecisions";
import { briefToText, buildBrief } from "../lib/brief/buildBrief";
import { initialState } from "../lib/state";
import recorded from "./fixtures/srinika-d4-findings.json";

const findings = recorded.map((entry) => FindingSchema.parse(entry));
const launch = findings.find((f) => f.decisionKey === "timeline.launchDate")!;
const feature = (id: string, entityKey: string, qualifier: Finding["qualifier"]): Finding => ({
  ...launch, id, entityKey, qualifier, topic: "features", decisionKey: "features.list", category: "feature",
});

describe("potential conflict checks", () => {
  it("catches both dates in Srinika's recorded S-D4 response", () => {
    const result = detectConflicts(findings);
    expect(result).toHaveLength(1);
    expect(result[0].findingIds).toEqual(findings.filter((f) => f.topic === "timeline").map((f) => f.id));
  });

  it("keeps the conflicting launch decision open and both dates visible in the brief", () => {
    const state = { ...initialState, sources: [{ id: "S-D4", kind: "request" as const, text: "Synthetic evaluation" }], findings };
    const derived = { openDecisions: deriveDecisions(state), conflicts: detectConflicts(findings) };
    expect(derived.openDecisions.find((d) => d.key === "timeline.launchDate")?.state).toBe("unclear");
    const brief = buildBrief(state, derived);
    const text = briefToText(brief);
    expect(text).toContain("Conflicting: Launch on 3 February 2027.");
    expect(text).toContain("Conflicting: Has to be live by 27 January 2027.");
    expect(text).toContain("Target launch date: To be confirmed");
  });

  it("does not confuse content delivery with launch", () => {
    expect(detectConflicts([
      launch,
      { ...launch, id: "content-date", topic: "content", decisionKey: "content.date", description: "Text by 5 January 2027" },
    ])).toEqual([]);
  });

  it("does not flag equivalent dates written in supported formats", () => {
    expect(detectConflicts([launch, { ...launch, id: "repeat", description: "Launch 2027-02-03" }])).toEqual([]);
  });

  it("does not treat different named pages as conflicting counts", () => {
    const page = { ...launch, topic: "pages" as const, decisionKey: "pages.list" as const };
    expect(detectConflicts([{ ...page, id: "home", description: "Home page" }, { ...page, id: "contact", description: "Contact page" }])).toEqual([]);
  });

  it("flags differing explicit page counts and keeps them out of the checklist", () => {
    const pages: Finding[] = [
      { ...launch, id: "old", topic: "pages", decisionKey: "pages.list", category: "deliverable", description: "Five pages" },
      { ...launch, id: "new", topic: "pages", decisionKey: "pages.list", category: "deliverable", description: "Three pages: Home, Services and Contact" },
    ];
    const conflicts = detectConflicts(pages);
    expect(conflicts[0].findingIds).toEqual(["old", "new"]);
    expect(buildBrief({ ...initialState, findings: pages }, { openDecisions: [], conflicts }).checklist).toEqual([]);
  });

  it("flags opposing inclusion statements only for the same feature", () => {
    expect(detectConflicts([feature("a", "blog", "requested"), feature("b", "payments", "excluded")])).toEqual([]);
    expect(detectConflicts([feature("a", "blog", "requested"), feature("b", "blog", "excluded")])[0].findingIds).toEqual(["a", "b"]);
  });
});
