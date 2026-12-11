import type { Finding } from "../contract";

export function applyFindingGuards(finding: Finding): Finding {
  const notes = [...finding.notes];
  let status = finding.status;

  // These qualifiers do not establish an agreed requirement.
  if (
    ["optional", "conditional", "unknown"].includes(finding.qualifier)
  ) {
    status = "unclear";
    notes.push("Inclusion or meaning still needs confirmation.");
  }

  // Catch obvious warning phrases in the supporting quotes.
  // Do not guess a replacement qualifier; request review instead.
  const quoteText = finding.evidence.map((e) => e.quote).join("\n");

  const needsReview =
    /\b(no|not|never|without|exclude|excluded|optional|maybe|might|if|unless)\b/i.test(
      quoteText,
    ) || /\b(do not|don't|only if)\b/i.test(quoteText);

  if (finding.qualifier === "requested" && needsReview) {
    status = "unclear";
    notes.push(
      "The quote contains possible exclusion or conditional wording. Review before confirming.",
    );
  }

  return {
    ...finding,
    status,
    notes: [...new Set(notes)],
  };
}