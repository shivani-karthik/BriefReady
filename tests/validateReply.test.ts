import { describe, expect, it } from "vitest";
import { validateReply } from "../lib/analysis/validateReply";
import { LIMITS, type AnalyseRequest } from "../lib/contract";

function makeReply(): AnalyseRequest {
  return {
    source: {
      id: "reply-1",
      kind: "reply",
      text: "We need four pages.",
    },
    context: {
      sources: [
        {
          id: "request-1",
          kind: "request",
          text: "Build a website for our business.",
        },
      ],
      activeFindings: [],
      questions: [],
    },
    answeredQuestionIds: [],
  };
}

describe("validateReply", () => {
  it("accepts a valid reply", () => {
    expect(validateReply(makeReply())).toBeNull();
  });

  it("rejects an initial request as a reply", () => {
    const data = makeReply();
    data.source.kind = "request";
    expect(validateReply(data)).toBe("Expected a client reply.");
  });

  it("rejects an empty reply", () => {
    const data = makeReply();
    data.source.text = "   ";
    expect(validateReply(data)).toBe("Reply cannot be empty.");
  });

  it("rejects a missing original request", () => {
    const data = makeReply();
    data.context.sources = [];
    expect(validateReply(data)).toBe("An original request is required.");
  });

  it("rejects duplicate source IDs", () => {
    const data = makeReply();
    data.source.id = "request-1";
    expect(validateReply(data)).toBe("Duplicate source ID.");
  });

  it("rejects unknown question IDs", () => {
    const data = makeReply();
    data.answeredQuestionIds = ["unknown-question"];
    expect(validateReply(data)).toBe("Unknown question ID.");
  });

  it("rejects duplicate answered question IDs", () => {
    const data = makeReply();
    data.context.questions = [
      {
        id: "q1",
        decisionKey: "other",
        text: "How many pages?",
        reason: "Clarify page count",
        priority: 1,
      },
    ];
    data.answeredQuestionIds = ["q1", "q1"];
    expect(validateReply(data)).toBe("Duplicate answered question ID.");
  });

  it("rejects oversized project context", () => {
    const data = makeReply();
    data.context.sources[0].text = "a".repeat(LIMITS.totalSourceChars);
    expect(validateReply(data)).toBe("Project context is too large.");
  });
});
