// Decision definitions (handbook page 4). Shared file: both members review changes.
// perEntity: asked once for each item (e.g. each broad feature).

export const DECISIONS = [
  { key: "project.purpose", topic: "project", label: "Project purpose", priority: 1, perEntity: false },
  { key: "project.audience", topic: "project", label: "Intended audience", priority: 1, perEntity: false },
  { key: "pages.list", topic: "pages", label: "Page list or count", priority: 1, perEntity: false },
  { key: "features.list", topic: "features", label: "Requested features", priority: 1, perEntity: false },
  { key: "features.behaviour", topic: "features", label: "Feature behaviour", priority: 1, perEntity: true },
  { key: "timeline.launchDate", topic: "timeline", label: "Target launch date", priority: 2, perEntity: false },
  { key: "features.inclusion", topic: "features", label: "Include this feature?", priority: 1, perEntity: true },
  { key: "budget.amount", topic: "budget", label: "Budget amount or range", priority: 2, perEntity: false },
  { key: "budget.currency", topic: "budget", label: "Budget currency", priority: 2, perEntity: false },
  { key: "hosting.arranger", topic: "hosting", label: "Who arranges hosting", priority: 2, perEntity: false },
  { key: "hosting.payer", topic: "hosting", label: "Who pays for hosting", priority: 2, perEntity: false },
  { key: "domain.arranger", topic: "hosting", label: "Who arranges the domain", priority: 2, perEntity: false },
  { key: "domain.payer", topic: "hosting", label: "Who pays for the domain", priority: 2, perEntity: false },
  { key: "content.provider", topic: "content", label: "Written content provider", priority: 3, perEntity: false },
  { key: "content.date", topic: "content", label: "Written content delivery date", priority: 3, perEntity: false },
  { key: "media.provider", topic: "media", label: "Photo and media provider", priority: 3, perEntity: false },
  { key: "media.date", topic: "media", label: "Photo delivery date", priority: 3, perEntity: false },
  { key: "design.direction", topic: "design", label: "Design direction or references", priority: 4, perEntity: false },
  { key: "acceptance.criteria", topic: "acceptance", label: "What must work for approval", priority: 4, perEntity: false },
] as const;

export type DecisionKey = (typeof DECISIONS)[number]["key"];
export type Topic = (typeof DECISIONS)[number]["topic"];
