import { describe, expect, it } from "vitest";
import type { Finding } from "../lib/contract";
import { detectOwnershipConflicts } from "../lib/analysis/ownershipConflicts";

function provider(
  id: string,
  description: string,
  media = false,
): Finding {
  return {
    id,
    topic: media ? "media" : "content",
    decisionKey: media ? "media.provider" : "content.provider",
    category: "responsibility",
    status: "confirmed",
    qualifier: "requested",
    description,
    evidenceRefs: [
      { sourceId: "source-1", quote: description },
    ],
    evidence: [
      {
        sourceId: "source-1",
        quote: description,
        start: 0,
        end: description.length,
      },
    ],
    notes: [],
    origin: "extracted",
  };
}

describe("Content ownership conflicts", () => {
  it("detects conflicting written content ownership", () => {
    const result = detectOwnershipConflicts([
      provider("a", "Client will provide the text"),
      provider("b", "Developer will write the text"),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].findingIds).toEqual(["a", "b"]);
  });

  it("detects conflicting photo ownership", () => {
    expect(detectOwnershipConflicts([
      provider("a", "Client supplies photos", true),
      provider("b", "Designer will provide photos", true),
    ])).toHaveLength(1);
  });

  it("accepts separate text and photo responsibilities", () => {
    expect(detectOwnershipConflicts([
      provider("a", "Client provides photos", true),
      provider("b", "Developer writes the text"),
    ])).toHaveLength(0);
  });

  it("ignores repeated client ownership", () => {
    expect(detectOwnershipConflicts([
      provider("a", "Client provides text"),
      provider("b", "Client will send text"),
    ])).toHaveLength(0);
  });

  it("recognises passive ownership wording", () => {
    expect(detectOwnershipConflicts([
      provider("a", "Content provided by the client"),
      provider("b", "Content written by the developer"),
    ])).toHaveLength(1);
  });

  it("ignores unclear responsibilities", () => {
    const uncertain = provider("b", "Developer will write text");
    uncertain.status = "unclear";

    expect(detectOwnershipConflicts([
      provider("a", "Client provides text"),
      uncertain,
    ])).toHaveLength(0);
  });

  it("ignores optional responsibilities", () => {
    const optional = provider("b", "Developer will write text");
    optional.qualifier = "optional";

    expect(detectOwnershipConflicts([
      provider("a", "Client provides text"),
      optional,
    ])).toHaveLength(0);
  });

  it("does not guess ambiguous speakers", () => {
    expect(detectOwnershipConflicts([
      provider("a", "Someone will provide the text"),
      provider("b", "Developer writes the text"),
    ])).toHaveLength(0);
  });

  it("flags competing first-person and builder responsibilities", () => {
    expect(detectOwnershipConflicts([
      provider("a", "We will supply the copy"),
      provider("b", "Developer writes the copy"),
    ])).toHaveLength(1);
  });

  it("handles empty findings", () => {
    expect(detectOwnershipConflicts([])).toHaveLength(0);
  });

  it("allows different people to supply different text", () => {
    expect(detectOwnershipConflicts([
      provider("a", "Client provides product descriptions"),
      provider("b", "Developer writes the homepage introduction"),
    ])).toHaveLength(0);
  });
});

describe("Unknown ownership qualifiers", () => {
  it("detects conflicting unclear content providers", () => {
    const first = provider("a", "Client provides text");
    const second = provider("b", "Developer writes text");

    first.status = second.status = "unclear";
    first.qualifier = second.qualifier = "unknown";

    expect(detectOwnershipConflicts([first, second]))
      .toHaveLength(1);
  });

  it("detects conflicting unknown media providers", () => {
    const first = provider("a", "Client supplies photos", true);
    const second = provider("b", "Designer provides photos", true);

    first.status = second.status = "unclear";
    first.qualifier = second.qualifier = "unknown";

    expect(detectOwnershipConflicts([first, second]))
      .toHaveLength(1);
  });

  it("does not invent unknown ownership", () => {
    const first = provider("a", "Someone provides text");
    first.status = "unclear";
    first.qualifier = "unknown";

    expect(detectOwnershipConflicts([
      first,
      provider("b", "Developer writes text"),
    ])).toHaveLength(0);
  });
});
