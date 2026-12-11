import { describe, expect, it } from "vitest";
import { EDITED_LABEL } from "../copy";
import { bakeryFindings, bakeryOpenDecisions, qualifierFindings } from "../fixtures";
import { initialState, type State } from "../state";
import { briefToText, buildBrief, checklistToText } from "./buildBrief";

const state: State = { ...initialState, findings: bakeryFindings };
const derived = { openDecisions: bakeryOpenDecisions, conflicts: [] };

describe("buildBrief", () => {
  it("shows the photo provider and keeps the delivery date open", () => {
    const text = briefToText(buildBrief(state, derived));
    expect(text).toContain("Client will send the photos");
    expect(text).toContain("Photo delivery date: To be confirmed");
  });

  it("keeps optional, conditional and excluded items off the checklist", () => {
    const brief = buildBrief({ ...initialState, findings: qualifierFindings }, { openDecisions: [], conflicts: [] });
    expect(brief.checklist).toEqual([]);
    expect(brief.sections.map((s) => s.title)).toEqual(["Excluded", "Optional ideas", "Conditional"]);
  });

  it("labels edited lines in copied text and drops the client quote", () => {
    const edited: State = {
      ...state,
      edits: [
        { lineKey: "finding:sample-f2", text: "Ordering with cards", findingIds: ["sample-f2"], userEdited: true },
        { lineKey: "check:sample-f2", text: "Card ordering", findingIds: ["sample-f2"], userEdited: true },
      ],
    };
    const brief = buildBrief(edited, derived);
    expect(briefToText(brief)).toContain(`- Ordering with cards [${EDITED_LABEL}]\n`);
    expect(checklistToText(brief)).toContain(`Card ordering [${EDITED_LABEL}]`);
  });

  it("keeps a note after its question is answered", () => {
    const edited: State = {
      ...state,
      edits: [{ lineKey: "open:pages.list", text: "Ask about a gallery", findingIds: [], userEdited: true }],
    };
    const brief = buildBrief(edited, { openDecisions: [], conflicts: [] });
    expect(brief.sections.at(-1)?.title).toBe("Saved user notes");
    expect(briefToText(brief)).toContain("Ask about a gallery");
  });
});