import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import RejectedItems from "../components/RejectedItems";
import { rejectionMessage } from "../lib/analysis/rejectionMessages";

describe("rejection explanations", () => {
  it.each(["quote_not_found", "ambiguous_quote", "source_not_found", "duplicate_source_id", "Invalid finding structure", "invalid_structure:category"])(
    "explains %s", (reason) => {
      expect(rejectionMessage(reason)).not.toContain("could not be validated");
    },
  );
  it("does not display an arbitrary raw error", () => {
    expect(rejectionMessage("SECRET RAW ERROR")).not.toContain("SECRET");
  });
  it("shows a reason and incomplete-draft notice without promoting rejected content", () => {
    const html = renderToStaticMarkup(<RejectedItems items={[{ entry: { description: "Invented requirement" }, reason: "quote_not_found" }]} />);
    expect(html).toContain("draft may be incomplete");
    expect(html).toContain("could not be matched");
    expect(html).not.toContain("Invented requirement");
  });
});
