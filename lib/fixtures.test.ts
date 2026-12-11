import { expect, it } from "vitest";
import { FindingSchema } from "./contract";
import { bakeryFindings, bakerySource, qualifierFindings, qualifierSource } from "./fixtures";

it("sample findings fit the contract and quote their source exactly", () => {
  const groups = [[bakerySource, bakeryFindings], [qualifierSource, qualifierFindings]] as const;
  for (const [source, findings] of groups) {
    for (const finding of findings) {
      expect(FindingSchema.safeParse(finding).success).toBe(true);
      for (const e of finding.evidence) expect(source.text.slice(e.start, e.end)).toBe(e.quote);
    }
  }
});