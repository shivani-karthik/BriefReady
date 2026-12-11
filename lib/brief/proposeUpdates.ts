// Turns reply findings into suggestions (handbook page 6, B2). Changes nothing until accepted.
import type { AnalysisResult, Finding, Proposal } from "../contract";
import { activeFindings, type State } from "../state";

// These can hold several statements, so a second one is not a conflict.
const CAN_HOLD_SEVERAL = ["design.direction", "acceptance.criteria", "other"];

const unsettled = (f: Finding) => f.status === "unclear" || !["requested", "excluded"].includes(f.qualifier);

const same = (a: Finding, b: Finding) =>
  a.status === b.status && a.qualifier === b.qualifier &&
  a.description.trim().toLowerCase() === b.description.trim().toLowerCase();

// Match by decision and feature, never by topic alone.
function matches(old: Finding, next: Finding) {
  if (next.decisionKey === "other" || old.entityKey !== next.entityKey) return false;
  if (old.decisionKey === next.decisionKey) return true;
  // An include/leave-out answer settles an optional or conditional feature.
  return next.decisionKey === "features.inclusion" && old.decisionKey === "features.list" && unsettled(old);
}

export function proposeUpdates(state: State, result: AnalysisResult): Proposal[] {
  const active = activeFindings(state);

  return result.findings.flatMap((finding) => {
    const before = active.filter((old) => matches(old, finding));
    if (before.some((old) => same(old, finding))) return []; // nothing new

    const open = before.filter(unsettled);
    const sure = !unsettled(finding);
    let type: Proposal["type"] = "adds";
    if (sure && open.length > 0) type = "resolves_unclear";
    else if (sure && before.length > 0 && !CAN_HOLD_SEVERAL.includes(finding.decisionKey)) type = "conflicts";
    else if (sure && before.length === 0 && !["features.list", "other"].includes(finding.decisionKey)) type = "fills_missing";

    return [{
      id: `proposal:${finding.id}`,
      finding,
      beforeIds: before.map((f) => f.id),
      type,
      replaceIds: sure && open.length === 1 ? [open[0].id] : [],
    }];
  });
}