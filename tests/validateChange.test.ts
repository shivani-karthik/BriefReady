import { describe, expect, it } from "vitest";
import { validateChange } from "../lib/analysis/validateChange";
import { LIMITS, type AnalyseRequest } from "../lib/contract";

function makeChange(): AnalyseRequest {
  return {
    source: {
      id: "change-1",
      kind: "change",
      text: "Please add a newsletter signup form.",
    },
    context: {
      sources: [
        {
          id: "request-1",
          kind: "request",
          text: "Build a website for our music school.",
        },
      ],
      activeFindings: [],
      questions: [],
    },
    answeredQuestionIds: [],
  };
}

describe("Scope Guard change validation", () => {
  it("accepts a valid change request", () => {
    expect(validateChange(makeChange())).toBeNull();
  });

  it("rejects an initial request", () => {
    const data = makeChange();
    data.source.kind = "request";
    expect(validateChange(data))
      .toBe("Expected a change request.");
  });

  it("rejects a reply", () => {
    const data = makeChange();
    data.source.kind = "reply";
    expect(validateChange(data))
      .toBe("Expected a change request.");
  });

  it("rejects empty change messages", () => {
    const data = makeChange();
    data.source.text = "   ";
    expect(validateChange(data))
      .toBe("Change request cannot be empty.");
  });

  it("requires an original request", () => {
    const data = makeChange();
    data.context.sources = [];
    expect(validateChange(data))
      .toBe("An original project request is required.");
  });

  it("rejects duplicate source IDs", () => {
    const data = makeChange();
    data.source.id = "request-1";
    expect(validateChange(data))
      .toBe("Duplicate source ID.");
  });

  it("rejects reply question IDs", () => {
    const data = makeChange();
    data.answeredQuestionIds = ["q1"];
    expect(validateChange(data))
      .toBe("Change requests cannot include reply questions.");
  });

  it("rejects oversized context", () => {
    const data = makeChange();
    data.context.sources[0].text =
      "a".repeat(LIMITS.totalSourceChars);

    expect(validateChange(data))
      .toBe("Project context is too large.");
  });

  it("accepts previous replies in project history", () => {
    const data = makeChange();

    data.context.sources.push({
      id: "reply-1",
      kind: "reply",
      text: "We need a contact page.",
    });

    expect(validateChange(data)).toBeNull();
  });
});
