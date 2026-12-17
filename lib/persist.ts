import { useEffect, useState } from "react";
import { z } from "zod";
import { FindingSchema, QuestionSchema, SourceSchema } from "./contract";
import { initialState, type Action, type State } from "./state";

const KEY = "briefready:v1";

const edit = z.object({ lineKey: z.string(), text: z.string(), findingIds: z.array(z.string()), userEdited: z.literal(true) });

export const SavedSchema = z.object({
  changes: z.array(z.any()).default([]),
  sources: z.array(SourceSchema).min(1),
  mode: z.enum(["ai", "rules-only"]).nullable(),
  findings: z.array(FindingSchema),
  hiddenIds: z.array(z.string()),
  dismissedDecisionKeys: z.array(z.string()),
  rejected: z.array(z.object({ entry: z.unknown(), reason: z.string() })),
  edits: z.array(edit),
  orphanedEdits: z.array(edit),
  conflictChoices: z.array(z.any()).default([]),
  proposals: z.array(z.object({
    id: z.string(), finding: FindingSchema, beforeIds: z.array(z.string()),
    type: z.enum(["fills_missing", "resolves_unclear", "adds", "conflicts"]), replaceIds: z.array(z.string()),
  })),
  versions: z.array(z.object({
    number: z.number(), createdAt: z.string(), briefText: z.string(),
    approval: z.object({ approvedBy: z.string(), method: z.string(), approvedAt: z.string() }),
    findings: z.array(FindingSchema), edits: z.array(edit), openDecisionIds: z.array(z.string()),
    overrides: z.record(z.string(), z.enum(["requested", "excluded", "optional", "conditional", "unknown"])),
    conflictChoices: z.array(z.any()),
  })).default([]),
  questionsSent: z.array(QuestionSchema),
  overrides: z.record(z.string(), z.enum(["requested", "excluded", "optional", "conditional", "unknown"])),
});

// Keeps the project across a refresh in the same tab.
export function usePersistence(state: State, dispatch: (action: Action) => void, onRestore: (requestText: string) => void) {
  const [loaded, setLoaded] = useState(false);
  const [warning, setWarning] = useState("");

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const saved = SavedSchema.parse(JSON.parse(raw)) as State;
        dispatch({ type: "restore", state: { ...initialState, ...saved } });
        onRestore(saved.sources[0].text);
      }
    } catch {
      setWarning("Your earlier draft could not be restored.");
    }
    setLoaded(true);
    // Runs once on page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      if (state.sources.length) sessionStorage.setItem(KEY, JSON.stringify(state));
      else sessionStorage.removeItem(KEY);
    } catch {
      setWarning("This browser could not save your draft. Copy it before refreshing.");
    }
  }, [loaded, state]);

  return warning;
}