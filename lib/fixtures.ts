// SAMPLE DATA ONLY: hand-written, not AI output. Never use it when a live call fails.
import type { Finding, OpenDecision, Source } from "./contract";
import { DECISIONS, type DecisionKey } from "./slots";

export const bakerySource: Source = {
  id: "sample-s1",
  kind: "request",
  text: "Hi, I need a modern website for my bakery quickly. It should have online ordering. I will send the photos later. Keep it simple but premium.",
};

export const qualifierSource: Source = {
  id: "sample-s2",
  kind: "request",
  text: "Maybe a blog later. Payments only if budget allows. No login.",
};

function sample(
  source: Source, id: string, decisionKey: DecisionKey, category: Finding["category"],
  status: Finding["status"], qualifier: Finding["qualifier"], description: string,
  quote: string, entityKey?: string,
): Finding {
  const start = source.text.indexOf(quote);
  return {
    id, decisionKey, entityKey, category, status, qualifier, description,
    topic: DECISIONS.find((d) => d.key === decisionKey)!.topic,
    evidenceRefs: [{ sourceId: source.id, quote }],
    evidence: [{ sourceId: source.id, quote, start, end: start + quote.length }],
    notes: [],
    origin: "extracted",
  };
}

const b = bakerySource;
export const bakeryFindings: Finding[] = [
  sample(b, "sample-f1", "project.purpose", "deliverable", "confirmed", "requested", "Website for a bakery", "website for my bakery"),
  sample(b, "sample-f2", "features.list", "feature", "confirmed", "requested", "Online ordering", "online ordering", "online-ordering"),
  sample(b, "sample-f3", "media.provider", "responsibility", "confirmed", "requested", "Client will send the photos", "I will send the photos"),
  sample(b, "sample-f4", "media.date", "date", "unclear", "requested", "Photos to be sent 'later'", "later"),
  sample(b, "sample-f5", "timeline.launchDate", "date", "unclear", "requested", "Wanted 'quickly'", "quickly"),
  sample(b, "sample-f6", "design.direction", "constraint", "unclear", "requested", "'Modern' style", "modern"),
  sample(b, "sample-f7", "design.direction", "constraint", "unclear", "requested", "'Simple but premium' style", "simple but premium"),
];

const q = qualifierSource;
export const qualifierFindings: Finding[] = [
  sample(q, "sample-f8", "features.list", "feature", "confirmed", "optional", "Blog", "Maybe a blog later", "blog"),
  sample(q, "sample-f9", "features.list", "feature", "confirmed", "conditional", "Payments, only if budget allows", "Payments only if budget allows", "payments"),
  sample(q, "sample-f10", "features.list", "feature", "confirmed", "excluded", "Login", "No login", "login"),
];

function open(key: DecisionKey, state: OpenDecision["state"], findingIds: string[] = [], entityKey?: string): OpenDecision {
  const topic = DECISIONS.find((d) => d.key === key)!.topic;
  return { key, topic, entityKey, state, findingIds, relevant: true, dismissed: false };
}

// Stands in for derive() while it is being built.
export const bakeryOpenDecisions: OpenDecision[] = [
  open("project.audience", "missing"),
  open("pages.list", "missing"),
  open("features.behaviour", "unclear", ["sample-f2"], "online-ordering"),
  open("timeline.launchDate", "unclear", ["sample-f5"]),
  open("budget.amount", "missing"),
  open("budget.currency", "missing"),
  open("hosting.arranger", "missing"),
  open("hosting.payer", "missing"),
  open("domain.arranger", "missing"),
  open("domain.payer", "missing"),
  open("content.provider", "missing"),
  open("content.date", "missing"),
  open("media.date", "unclear", ["sample-f4"]),
  open("design.direction", "unclear", ["sample-f6", "sample-f7"]),
  open("acceptance.criteria", "missing"),
];