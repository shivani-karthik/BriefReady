const messages: Record<string, string> = {
  quote_not_found: "The supporting quote could not be matched to the original text.",
  ambiguous_quote: "The quote appears more than once, so its location could not be verified.",
  source_not_found: "The item refers to a source that was not supplied.",
  duplicate_source_id: "More than one source has the same identifier, so the evidence is ambiguous.",
  "Invalid finding structure": "The item had an invalid classification or missing required information.",
};

export function rejectionMessage(reason: string): string {
  if (reason.startsWith("invalid_structure:")) {
    return messages["Invalid finding structure"];
  }
  return messages[reason] ?? "The item could not be validated and was left out for review.";
}
