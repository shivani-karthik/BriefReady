// Shared data shapes (handbook pages 2-3). Both members review changes.
import { z } from "zod";
import { DECISIONS, type DecisionKey, type Topic } from "./slots";

export const LIMITS = {
  messageChars: 4000,
  totalSourceChars: 20000,
  requestBytes: 64 * 1024,
  findings: 100,
  questions: 30,
} as const;

// "other" holds statements that answer none of the decisions.
const decisionKeys = [...DECISIONS.map((d) => d.key), "other"] as (DecisionKey | "other")[];
const topics = [...new Set(DECISIONS.map((d) => d.topic)), "other"] as (Topic | "other")[];

export const SourceSchema = z.strictObject({
  id: z.string(),
  kind: z.enum(["request", "reply"]),
  text: z.string().max(LIMITS.messageChars).refine((t) => t.trim() !== "", "Text is empty"),
  speaker: z.string().optional(),
  timestamp: z.string().optional(),
});

export const EvidenceSchema = z.strictObject({
  sourceId: z.string(),
  quote: z.string().min(1),
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
});

// What the model is allowed to return.
export const ModelFindingSchema = z.strictObject({
  topic: z.enum(topics),
  decisionKey: z.enum(decisionKeys),
  entityKey: z.string().optional(), // short readable name, e.g. "online-ordering"
  category: z.enum(["deliverable", "feature", "constraint", "date", "responsibility", "acceptance"]),
  status: z.enum(["confirmed", "unclear"]),
  qualifier: z.enum(["requested", "excluded", "optional", "conditional", "unknown"]),
  description: z.string().min(1),
  evidenceRefs: z.array(z.strictObject({ sourceId: z.string(), quote: z.string().min(1) })).min(1),
  questionId: z.string().optional(),
});

// Model fields plus what code adds after checking the quotes.
export const FindingSchema = ModelFindingSchema.extend({
  id: z.string(),
  evidence: z.array(EvidenceSchema).min(1),
  notes: z.array(z.string()),
  origin: z.enum(["extracted", "contextual"]),
});

export const QuestionSchema = z.strictObject({
  id: z.string(),
  decisionKey: z.enum(decisionKeys),
  text: z.string().min(1),
  reason: z.string(),
  priority: z.number().int().min(0).max(4),
});

export const AnalyseRequestSchema = z.strictObject({
  source: SourceSchema,
  context: z.strictObject({
    sources: z.array(SourceSchema),
    activeFindings: z.array(FindingSchema).max(LIMITS.findings),
    questions: z.array(QuestionSchema).max(LIMITS.questions),
  }),
  answeredQuestionIds: z.array(z.string()).max(LIMITS.questions),
});

export type Source = z.infer<typeof SourceSchema>;
export type Evidence = z.infer<typeof EvidenceSchema>;
export type ModelFinding = z.infer<typeof ModelFindingSchema>;
export type Finding = z.infer<typeof FindingSchema>;
export type Question = z.infer<typeof QuestionSchema>;
export type AnalyseRequest = z.infer<typeof AnalyseRequestSchema>;

export type AnalysisResult = {
  mode: "ai" | "rules-only";
  findings: Finding[];
  rejected: { entry: unknown; reason: string }[];
};

export type AnalyseResponse =
  | { ok: true; result: AnalysisResult }
  | {
      ok: false;
      code: "bad_input" | "rate_limited" | "ai_failed" | "context_too_large";
      message: string;
      fallback?: AnalysisResult; // initial request only
    };

export type OpenDecision = {
  key: DecisionKey;
  topic: Topic;
  entityKey?: string;
  state: "missing" | "unclear";
  findingIds: string[];
  relevant: boolean;
  dismissed: boolean;
};

export type Proposal = {
  id: string;
  finding: Finding;
  beforeIds: string[];
  type: "fills_missing" | "resolves_unclear" | "adds" | "conflicts";
  replaceIds: string[];
};

export type Edit = {
  lineKey: string;
  text: string;
  findingIds: string[];
  userEdited: true;
};