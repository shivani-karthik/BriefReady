import { applyFindingGuards } from "./guards";
import { randomUUID } from "node:crypto";
import {
  LIMITS,
  ModelFindingSchema,
  type AnalysisResult,
  type Finding,
  type Source,
} from "../contract";
import { verifyEvidence } from "./evidence";

export function validateFindings(
  entries: readonly unknown[],
  sources: readonly Source[],
): Pick<AnalysisResult, "findings" | "rejected"> {
  if (entries.length > LIMITS.findings) {
    throw new RangeError("Too many findings");
  }

  const findings: Finding[] = [];
  const rejected: AnalysisResult["rejected"] = [];

  for (const entry of entries) {
    const parsed = ModelFindingSchema.safeParse(entry);

    if (!parsed.success) {
      rejected.push({
        entry,
        reason: `invalid_structure:${[...new Set(parsed.error.issues.map((issue) => {
          const field = String(issue.path[0] ?? "finding");
          return ["topic", "decisionKey", "entityKey", "category", "status", "qualifier", "description", "evidenceRefs", "questionId"].includes(field) ? field : "finding";
        }))].join(",")}`,
      });
      continue;
    }

    const evidence: Finding["evidence"] = [];
    let failure: string | undefined;

    for (const reference of parsed.data.evidenceRefs) {
      const checked = verifyEvidence(sources, reference);

      if (checked.status === "rejected") {
        failure = checked.reason;
        break;
      }

      evidence.push(checked.evidence);
    }

    // Every quoted reference must pass.
    if (failure) {
      rejected.push({ entry, reason: failure });
      continue;
    }

     findings.push(
      applyFindingGuards({
        ...parsed.data,
        id: `finding-${randomUUID()}`,
        evidence,
        notes: [],
        origin: "extracted",
      }),
    );
  }

  return { findings, rejected };
}