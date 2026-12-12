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

  // A calendar deadline needs an explicit date and year in the source.
  // Durations and ambiguous numeric formats stay visible for human clarification.
  const namedMonth = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
  const calendarDate = new RegExp(
    `\\b(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}(?:st|nd|rd|th)?\\s+${namedMonth}\\.?\\s*,?\\s*\\d{4}|${namedMonth}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\s*,?\\s*\\d{4})\\b`,
    "i",
  );
  if (
    ["timeline.launchDate", "content.date", "media.date"].includes(finding.decisionKey) &&
    finding.qualifier !== "excluded" &&
    !calendarDate.test(quoteText)
  ) {
    status = "unclear";
    notes.push("The calendar date and year still need confirmation; no date has been inferred.");
  }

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