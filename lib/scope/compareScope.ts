import type { ChangeProposal, Finding, Version } from "../contract";

const same = (a: Finding, b: Finding) =>
  a.entityKey || b.entityKey ? a.entityKey === b.entityKey && a.topic === b.topic : a.decisionKey === b.decisionKey;
const GENERIC = ["page", "form", "section", "button", "system"];
const words = (key?: string) => (key ?? "").split("-").filter((w) => w && !GENERIC.includes(w));
// e.g. card-payments may affect an excluded online-payments
const related = (a: Finding, b: Finding) =>
  b.qualifier === "excluded" && a.qualifier !== "excluded" && words(a.entityKey).some((w) => words(b.entityKey).includes(w));

export function compareScope(baseline: Version, later: Finding[]): ChangeProposal[] {
  return later.map((after) => {
    let old = baseline.findings.filter((f) => same(f, after));
    const guessed = !old.length;
    if (guessed) old = baseline.findings.filter((f) => related(after, f));
    let type: ChangeProposal["type"];
    let reason: string;
    if (after.status === "unclear") [type, reason] = ["unclear", "The message does not settle this."];
    else if (!old.length) {
      [type, reason] = after.qualifier === "excluded"
        ? ["unclear", "Asks to leave out something not in the approved version."]
        : ["addition", "Not in the approved version."];
    } else if (after.qualifier === "excluded" && old.some((f) => f.qualifier !== "excluded"))
      [type, reason] = ["removal", "Removes something that was approved."];
    else if (old.some((f) => f.status === "unclear")) [type, reason] = ["clarification", "Settles something left unclear."];
    else if (old.some((f) => f.qualifier === after.qualifier && f.description === after.description))
      [type, reason] = ["clarification", "Matches the approved version."];
    else [type, reason] = ["change", "Differs from the approved version."];
    if (guessed && old.length && type !== "unclear")
      reason = `May conflict with "${old.map((f) => f.description).join("; ")}". Check before accepting.`;
    return {
      id: after.id, baseline: baseline.number, type, reason, after, evidence: after.evidence,
      before: type === "unclear" ? [] : old.map((f) => f.id), review: "pending",
    };
  });
}