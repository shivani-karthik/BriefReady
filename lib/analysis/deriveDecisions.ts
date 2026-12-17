import { detectConflicts } from "./conflicts";
import type { Finding, OpenDecision } from "../contract";
import { DECISIONS } from "../slots";
import { activeFindings,visibleFindings, decisionId, type State } from "../state";

function settled(finding: Finding) {
  return (
    finding.status === "confirmed" &&
    ["requested", "excluded"].includes(finding.qualifier)
  );
}

export function deriveDecisions(state: State): OpenDecision[] {
  if (state.sources.length === 0) return [];

  const findings = activeFindings(state);
  const open: OpenDecision[] = [];
  const conflicted = new Set(detectConflicts(visibleFindings(state)).flatMap((c) => c.findingIds));

  const featureKeys = [
    ...new Set(
      findings
        .filter((f) => f.decisionKey.startsWith("features."))
        .map((f) => f.entityKey)
        .filter((key): key is string => Boolean(key)),
    ),
  ];

  function add(
    definition: (typeof DECISIONS)[number],
    related: Finding[],
    entityKey?: string,
  ) {
    const hasRequested = related.some(
      (f) => settled(f) && f.qualifier === "requested",
    );
    const hasExcluded = related.some(
      (f) => settled(f) && f.qualifier === "excluded",
    );

    // Opposing qualifiers or any unresolved statement need review.
    const unresolved =
      related.some((f) => !settled(f) || conflicted.has(f.id)) ||
      (hasRequested && hasExcluded);

    if (related.length > 0 && !unresolved) return;

    open.push({
      key: definition.key,
      topic: definition.topic,
      entityKey,
      state: related.length ? "unclear" : "missing",
      findingIds: related.map((f) => f.id),
      relevant: true,
      dismissed: state.dismissedDecisionKeys.includes(
        decisionId(definition.key, entityKey),
      ),
    });
  }

  for (const definition of DECISIONS) {
    if (!definition.perEntity) {
      let related = findings.filter(
        (f) => f.decisionKey === definition.key,
      );

      if (definition.key === "features.list") {
        // Mentioning an excluded feature does not tell us which
        // features the client actually wants.
        related = related.filter(
          (f) => f.qualifier !== "excluded",
        );
      }

      add(definition, related);
      continue;
    }

    for (const entityKey of featureKeys) {
      const feature = findings.filter(
        (f) => f.entityKey === entityKey &&
          f.decisionKey.startsWith("features."),
      );

      const inclusion = feature.filter(
        (f) =>
          f.decisionKey === "features.list" ||
          f.decisionKey === "features.inclusion",
      );

      if (definition.key === "features.inclusion") {
        add(definition, inclusion, entityKey);
        continue;
      }

      // Ask about behaviour only after inclusion is settled.
      // Excluded or optional features do not create implementation tasks.
      const included =
        inclusion.length > 0 &&
        inclusion.every(
          (f) => settled(f) && f.qualifier === "requested",
        );

      if (definition.key === "features.behaviour" && included) {
        add(
          definition,
          feature.filter(
            (f) => f.decisionKey === "features.behaviour",
          ),
          entityKey,
        );
      }
    }
  }

  return open;
}