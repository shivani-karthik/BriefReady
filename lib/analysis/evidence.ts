import { verifyQuote } from "./verify";

type EvidenceSource = {
  id: string;
  text: string;
};

type EvidenceReference = {
  sourceId: string;
  quote: string;
};

export type EvidenceCheck =
  | {
      status: "verified";
      evidence: {
        sourceId: string;
        quote: string;
        start: number;
        end: number;
      };
    }
  | {
      status: "rejected";
      reason:
        | "source_not_found"
        | "duplicate_source_id"
        | "quote_not_found"
        | "ambiguous_quote";
    };

export function verifyEvidence(
  sources: readonly EvidenceSource[],
  reference: EvidenceReference,
): EvidenceCheck {
  const matchingSources = sources.filter(
    (source) => source.id === reference.sourceId,
  );

  if (matchingSources.length === 0) {
    return {
      status: "rejected",
      reason: "source_not_found",
    };
  }

  if (matchingSources.length > 1) {
    return {
      status: "rejected",
      reason: "duplicate_source_id",
    };
  }

  const source = matchingSources[0];
  const match = verifyQuote(source.text, reference.quote);

  if (match.status === "not_found") {
    return {
      status: "rejected",
      reason: "quote_not_found",
    };
  }

  if (match.status === "ambiguous") {
    return {
      status: "rejected",
      reason: "ambiguous_quote",
    };
  }

  return {
    status: "verified",
    evidence: {
      sourceId: source.id,
      quote: match.quote,
      start: match.start,
      end: match.end,
    },
  };
}