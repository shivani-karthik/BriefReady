import { LIMITS, type AnalyseRequest } from "../contract";

export function validateReply(data: AnalyseRequest): string | null {
  const { source, context, answeredQuestionIds } = data;

  if (source.kind !== "reply") {
    return "Expected a client reply.";
  }

  if (!source.text.trim()) {
    return "Reply cannot be empty.";
  }

  if (!context.sources.some((s) => s.kind === "request")) {
    return "An original request is required.";
  }

  const sourceIds = context.sources.map((s) => s.id);

  if (
    new Set(sourceIds).size !== sourceIds.length ||
    sourceIds.includes(source.id)
  ) {
    return "Duplicate source ID.";
  }

  const questionIds = new Set(
    context.questions.map((q) => q.id)
  );

  if (answeredQuestionIds.some((id) => !questionIds.has(id))) {
    return "Unknown question ID.";
  }

  if (
    new Set(answeredQuestionIds).size !== answeredQuestionIds.length
  ) {
    return "Duplicate answered question ID.";
  }

  const totalCharacters = context.sources.reduce(
    (total, item) => total + item.text.length,
    source.text.length
  );

  if (totalCharacters > LIMITS.totalSourceChars) {
    return "Project context is too large.";
  }

  return null;
}
