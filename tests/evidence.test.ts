import { describe, expect, it } from "vitest";
import { verifyEvidence } from "../lib/analysis/evidence";

describe("verifyEvidence", () => {
  it("verifies a quote in the specified source", () => {
    const sources = [
      { id: "s1", text: "Build a bakery website." },
      { id: "s2", text: "Use WhatsApp orders." },
    ];

    expect(
      verifyEvidence(sources, {
        sourceId: "s2",
        quote: "WhatsApp orders",
      }),
    ).toEqual({
      status: "verified",
      evidence: {
        sourceId: "s2",
        quote: "WhatsApp orders",
        start: 4,
        end: 19,
      },
    });
  });

  it("preserves original text when matching normalised wording", () => {
    const sources = [
      { id: "s1", text: "Need ONLINE   ORDERING." },
    ];

    expect(
      verifyEvidence(sources, {
        sourceId: "s1",
        quote: "online ordering",
      }),
    ).toEqual({
      status: "verified",
      evidence: {
        sourceId: "s1",
        quote: "ONLINE   ORDERING",
        start: 5,
        end: 22,
      },
    });
  });

  it("rejects an unknown source ID", () => {
    expect(
      verifyEvidence(
        [{ id: "s1", text: "Build a website." }],
        { sourceId: "s99", quote: "website" },
      ),
    ).toEqual({
      status: "rejected",
      reason: "source_not_found",
    });
  });

  it("does not accept a quote found only in a different source", () => {
    const sources = [
      { id: "s1", text: "Build a website." },
      { id: "s2", text: "Add online payments." },
    ];

    expect(
      verifyEvidence(sources, {
        sourceId: "s1",
        quote: "online payments",
      }),
    ).toEqual({
      status: "rejected",
      reason: "quote_not_found",
    });
  });

  it("rejects an ambiguous quote within the named source", () => {
    expect(
      verifyEvidence(
        [{ id: "s1", text: "Payments now; payments later." }],
        { sourceId: "s1", quote: "payments" },
      ),
    ).toEqual({
      status: "rejected",
      reason: "ambiguous_quote",
    });
  });

  it("rejects duplicate IDs instead of choosing a source", () => {
    const sources = [
      { id: "s1", text: "Build a website." },
      { id: "s1", text: "Add payments." },
    ];

    expect(
      verifyEvidence(sources, {
        sourceId: "s1",
        quote: "website",
      }),
    ).toEqual({
      status: "rejected",
      reason: "duplicate_source_id",
    });
  });
});