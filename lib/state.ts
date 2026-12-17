// One shared state for all panels (handbook page 4). Screens ask before discarding work.
import type { AnalysisResult,ChangeProposal, Edit,ConflictChoice, Finding, Proposal, Question, Source,Version } from "./contract";

export type State = {
  sources: Source[];
  versions: Version[];
  mode: AnalysisResult["mode"] | null;
  findings: Finding[];
  hiddenIds: string[];
  dismissedDecisionKeys: string[];
  rejected: AnalysisResult["rejected"];
  edits: Edit[];
  orphanedEdits: Edit[]; // shown as "Saved user notes"
  proposals: Proposal[];
  questionsSent: Question[];
  overrides: Record<string, Finding["qualifier"]>;
  conflictChoices: ConflictChoice[];
  changes: ChangeProposal[];
};

export const initialState: State = {
  sources: [], mode: null, findings: [], hiddenIds: [], dismissedDecisionKeys: [],
  rejected: [], edits: [],changes: [], conflictChoices: [], orphanedEdits: [], proposals: [], questionsSent: [], overrides: {}, versions: [],
};

export type Action =
  | { type: "analysed"; source: Source; result: AnalysisResult }
  | { type: "toggleFinding"; id: string }
  | { type: "toggleDecision"; id: string }
  | { type: "editLine"; edit: Edit }
  | { type: "replyAnalysed"; source: Source; proposals: Proposal[]; questions: Question[]; rejected: AnalysisResult["rejected"] }
  | { type: "decide"; proposalId: string; accept: boolean; replaceIds: string[] }
  | { type: "setQualifier"; id: string; qualifier: Finding["qualifier"] | null }
  | { type: "restore"; state: State }
  | { type: "approve"; version: Omit<Version, "number"> }
  | { type: "chooseConflict"; choice: ConflictChoice }
  | { type: "undoConflict"; id: string }
  | { type: "changesAnalysed"; source: Source; changes: ChangeProposal[] }
  | { type: "reviewChange"; id: string; accept: boolean; keepOld?: boolean }
  | { type: "reset" };

// Keeps the same question about two features separate, e.g. "features.behaviour:blog".
export const decisionId = (key: string, entityKey?: string) => (entityKey ? `${key}:${entityKey}` : key);

export const visibleFindings = (state: State) => state.findings.filter((f) => !state.hiddenIds.includes(f.id));

export const activeFindings = (state: State) =>
  visibleFindings(state).map((f) => (state.overrides[f.id] ? { ...f, qualifier: state.overrides[f.id] } : f));

const toggle = (list: string[], item: string) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "analysed":
      return { ...initialState, sources: [action.source], mode: action.result.mode, findings: action.result.findings, rejected: action.result.rejected };
    case "toggleFinding":
      return { ...state, hiddenIds: toggle(state.hiddenIds, action.id) };
    case "toggleDecision":
      return { ...state, dismissedDecisionKeys: toggle(state.dismissedDecisionKeys, action.id) };
    case "editLine":
      return { ...state, edits: [...state.edits.filter((e) => e.lineKey !== action.edit.lineKey), action.edit] };
    case "replyAnalysed":
      return {
        ...state,
        sources: [...state.sources, action.source],
        proposals: action.proposals,
        questionsSent: action.questions,
        rejected: [...state.rejected, ...action.rejected],
      };
    case "decide": {
      const proposal = state.proposals.find((p) => p.id === action.proposalId);
      if (!proposal) return state;
      const proposals = state.proposals.filter((p) => p.id !== proposal.id);
      if (!action.accept) return { ...state, proposals };
      const activeIds = activeFindings(state).map((f) => f.id);
      const replaced = action.replaceIds.filter((id) => activeIds.includes(id));
      const orphaned = state.edits.filter((e) => e.findingIds.some((id) => replaced.includes(id)));
      return {
        ...state,
        proposals,
        findings: [...state.findings, proposal.finding],
        hiddenIds: [...state.hiddenIds, ...replaced],
        edits: state.edits.filter((e) => !orphaned.includes(e)),
        orphanedEdits: [...state.orphanedEdits, ...orphaned],
      };
    }
    case "setQualifier": {
      const overrides = { ...state.overrides };
      const original = state.findings.find((f) => f.id === action.id)?.qualifier;
      if (!action.qualifier || action.qualifier === original) delete overrides[action.id];
      else overrides[action.id] = action.qualifier;
      return { ...state, overrides };
    }
    case "restore":
      return action.state;
    case "approve":
      return { ...state, versions: [...state.versions, { ...action.version, number: state.versions.length + 1 }] };
        case "chooseConflict": {
      const c = action.choice;
      if (state.conflictChoices.some((x) => x.id === c.id)) return state;
      const others = c.findingIds.filter((id) => id !== c.chosenId);
      return { ...state, conflictChoices: [...state.conflictChoices, c], hiddenIds: [...state.hiddenIds, ...others] };
    }
    case "undoConflict": {
      const c = state.conflictChoices.find((x) => x.id === action.id);
      if (!c) return state;
      return {
        ...state,
        conflictChoices: state.conflictChoices.filter((x) => x.id !== c.id),
        hiddenIds: state.hiddenIds.filter((id) => id === c.chosenId || !c.findingIds.includes(id)),
      };
    }
    case "changesAnalysed":
      return { ...state, sources: [...state.sources, action.source], changes: action.changes };
    case "reviewChange": {
      const change = state.changes.find((c) => c.id === action.id && c.review === "pending");
      if (!change) return state;
      const changes = state.changes.map((c) =>
        c.id === change.id ? { ...c, review: action.accept ? ("accepted" as const) : ("rejected" as const) } : c);
      if (!action.accept || !change.after) return { ...state, changes };
      const hiddenIds = action.keepOld ? state.hiddenIds : [...state.hiddenIds, ...change.before];
      return { ...state, changes, findings: [...state.findings, change.after], hiddenIds };
    }
    case "reset":
      return initialState;
  }
}
