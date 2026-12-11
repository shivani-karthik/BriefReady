import { describe, expect, it } from "vitest";
import type { Finding } from "../contract";
import { bakeryFindings, qualifierFindings } from "../fixtures";
import { initialState, type State } from "../state";
import { proposeUpdates } from "./proposeUpdates";

const state: State = { ...initialState, findings: [...bakeryFindings, ...qualifierFindings] };
const byId = (id: string) => state.findings.find((f) => f.id === id)!;
const propose = (finding: Finding) => proposeUpdates(state, { mode: "ai", findings: [finding], rejected: [] })[0];

describe("proposeUpdates", () => {
  it("offers a date to replace 'quickly'", () => {
    const p = propose({ ...byId("sample-f5"), id: "r1", status: "confirmed", description: "Launch 20 January 2027" });
    expect(p.type).toBe("resolves_unclear");
    expect(p.replaceIds).toEqual(["sample-f5"]);
  });

  it("does not choose between two unclear design statements", () => {
    const p = propose({ ...byId("sample-f6"), id: "r2", status: "confirmed", description: "Like our menu card" });
    expect(p.beforeIds).toHaveLength(2);
    expect(p.replaceIds).toEqual([]);
  });

  it("flags a request for something previously excluded", () => {
    const p = propose({ ...byId("sample-f10"), id: "r3", qualifier: "requested" });
    expect(p.type).toBe("conflicts");
    expect(p.replaceIds).toEqual([]);
  });

  it("does not match a different feature", () => {
    const p = propose({ ...byId("sample-f2"), id: "r4", entityKey: "gallery", description: "Gallery" });
    expect(p.beforeIds).toEqual([]);
    expect(p.type).toBe("adds");
  });
});