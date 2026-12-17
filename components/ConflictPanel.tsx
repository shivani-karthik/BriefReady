"use client";
import { detectConflicts } from "../lib/analysis/conflicts";
import { visibleFindings, type Action, type State } from "../lib/state";

export default function ConflictPanel({ state, dispatch }: { state: State; dispatch: (a: Action) => void }) {
  const conflicts = detectConflicts(visibleFindings(state));
  if (!conflicts.length && !state.conflictChoices.length) return null;
  const find = (id: string) => state.findings.find((f) => f.id === id);
  const quotes = (id: string) => find(id)?.evidence.map((e) => `"${e.quote}"`).join(", ");

  return (
    <section className="my-4 rounded-lg border p-4">
      <p className="br-panel-kicker">Choose between conflicting statements</p>
      {conflicts.map((c) => (
        <div key={c.findingIds.join("|")} className="mt-2">
          <p>{c.reason}</p>
          {c.findingIds.map((id) => (
            <p key={id} className="mt-1">
              {find(id)?.description} (client wrote: {quotes(id)}){" "}
              <button type="button" className="br-button br-button-small"
                onClick={() => dispatch({ type: "chooseConflict", choice: {
                  id: c.findingIds.join("|"), decisionKey: find(id)!.decisionKey, entityKey: find(id)!.entityKey,
                  findingIds: c.findingIds, reason: c.reason, chosenId: id,
                } })}>Use this</button>
            </p>
          ))}
        </div>
      ))}
      {state.conflictChoices.map((c) => (
        <p key={c.id} className="mt-2 text-sm">
          You chose {quotes(c.chosenId!)} over {c.findingIds.filter((id) => id !== c.chosenId).map(quotes).join(", ")}.{" "}
          <button type="button" className="br-button br-button-small"
            onClick={() => dispatch({ type: "undoConflict", id: c.id })}>Undo</button>
        </p>
      ))}
    </section>
  );
}