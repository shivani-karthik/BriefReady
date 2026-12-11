import { describe, expect, it } from "vitest";
import type { OpenDecision } from "../lib/contract";
import { DECISIONS } from "../lib/slots";
import { generateQuestions } from "../lib/analysis/questions";

const decisions: OpenDecision[] = DECISIONS.map((d) => ({ key: d.key, topic: d.topic, state: "missing", findingIds: [], relevant: true, dismissed: false }));

describe("client question generation", () => {
  it("caps the list at five with launch date first", () => {
    const result = generateQuestions(decisions);
    expect(result).toHaveLength(5);
    expect(result[0].decisionKey).toBe("timeline.launchDate");
  });
  it("omits dismissed and irrelevant decisions", () => {
    expect(generateQuestions([{ ...decisions[0], dismissed: true }, { ...decisions[1], relevant: false }])).toEqual([]);
  });
  it("distinguishes questions about different features", () => {
    const feature = decisions.find((d) => d.key === "features.inclusion")!;
    const result = generateQuestions([{ ...feature, entityKey: "blog" }, { ...feature, entityKey: "online-ordering" }]);
    expect(result[0].id).not.toBe(result[1].id);
    expect(result[0].text).toContain('"blog"');
    expect(result[1].text).toContain('"online ordering"');
  });
});
