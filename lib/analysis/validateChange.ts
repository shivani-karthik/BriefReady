import { LIMITS, type AnalyseRequest } from "../contract";

export function validateChange(data: AnalyseRequest): string | null {
  const { source, context, answeredQuestionIds } = data;

  if (source.kind !== "change") {
    return "Expected a change request.";
  }

  if (!source.text.trim()) {
    return "Change request cannot be empty.";
  }

  if (!context.sources.some((s) => s.kind === "request")) {
    return "An original project request is required.";
  }

  if (
    context.questions.length > 0 ||
    answeredQuestionIds.length > 0
  ) {
    return "Change requests cannot include reply questions.";
  }

  const sourceIds = context.sources.map((s) => s.id);

  if (
    new Set(sourceIds).size !== sourceIds.length ||
    sourceIds.includes(source.id)
  ) {
    return "Duplicate source ID.";
  }

  const findingIds = context.activeFindings.map((f) => f.id);

  if (new Set(findingIds).size !== findingIds.length) {
    return "Duplicate baseline finding ID.";
  }

  const totalCharacters = context.sources.reduce(
    (total, item) => total + item.text.length,
    source.text.length,
  );

  if (totalCharacters > LIMITS.totalSourceChars) {
    return "Project context is too large.";
  }

  return null;
}
