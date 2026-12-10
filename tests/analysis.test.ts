import { describe, expect, it } from "vitest";
import { verifyQuote } from "../lib/analysis/verify";

describe("verifyQuote: exact matching", () => {
  it("finds a quote and returns its original positions", () => {
    const source = "We need online ordering.";

    expect(verifyQuote(source, "online ordering")).toEqual({
      status: "found",
      quote: "online ordering",
      start: 8,
      end: 23,
    });
  });

  it("rejects a quote absent from the source", () => {
    expect(
      verifyQuote("We need a gallery.", "online payments"),
    ).toEqual({ status: "not_found" });
  });

  it("flags repeated quotes instead of choosing one", () => {
    expect(
      verifyQuote(
        "No payments now. Add payments later.",
        "payments",
      ),
    ).toEqual({ status: "ambiguous" });
  });

  it("rejects an empty quote", () => {
    expect(verifyQuote("Build a website.", "")).toEqual({
      status: "not_found",
    });
  });

  it("rejects a whitespace-only quote", () => {
    expect(verifyQuote("Build a website.", "   ")).toEqual({
      status: "not_found",
    });
  });
});
describe("verifyQuote: word boundaries", () => {
  it("rejects a quote inside a longer word", () => {
    expect(verifyQuote("We offer support.", "port")).toEqual({
      status: "not_found",
    });
  });

  it("skips an invalid match and finds a standalone word", () => {
    expect(verifyQuote("support port", "port")).toEqual({
      status: "found",
      quote: "port",
      start: 8,
      end: 12,
    });
  });

  it("allows punctuation around a quote", () => {
    expect(verifyQuote("(payments).", "payments")).toEqual({
      status: "found",
      quote: "payments",
      start: 1,
      end: 9,
    });
  });

  it("still flags two valid matches as ambiguous", () => {
    expect(verifyQuote("support port port", "port")).toEqual({
      status: "ambiguous",
    });
  });
});

describe("verifyQuote: normalisation", () => {
  it("ignores capitalisation and preserves the original quote", () => {
    expect(
      verifyQuote("Need ONLINE ORDERING.", "online ordering"),
    ).toEqual({
      status: "found",
      quote: "ONLINE ORDERING",
      start: 5,
      end: 20,
    });
  });

  it("matches extra whitespace and preserves original positions", () => {
    expect(
      verifyQuote("Need online   ordering.", "online ordering"),
    ).toEqual({
      status: "found",
      quote: "online   ordering",
      start: 5,
      end: 22,
    });
  });

  it("matches curly apostrophes against straight ones", () => {
    const source = "I\u2019ll send photos.";

    expect(verifyQuote(source, "I'll send photos")).toEqual({
      status: "found",
      quote: "I\u2019ll send photos",
      start: 0,
      end: 16,
    });
  });

  it("flags repeated matches after normalisation", () => {
    expect(
      verifyQuote("Payments now; PAYMENTS later.", "payments"),
    ).toEqual({
      status: "ambiguous",
    });
  });

  it("preserves offsets after an emoji and across a newline", () => {
    const source = "\u{1F370} online\nordering";

    expect(verifyQuote(source, "online ordering")).toEqual({
      status: "found",
      quote: "online\nordering",
      start: 3,
      end: source.length,
    });
  });
});