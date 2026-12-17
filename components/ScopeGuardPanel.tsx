"use client";
import { useState } from "react";
import { LIMITS, type AnalyseRequest, type AnalyseResponse, type Source } from "../lib/contract";
import { compareScope } from "../lib/scope/compareScope";
import type { Action, State } from "../lib/state";

type Props = { state: State; dispatch: (a: Action) => void; analyse: (r: AnalyseRequest) => Promise<AnalyseResponse> };

export default function ScopeGuardPanel({ state, dispatch, analyse }: Props) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const baseline = state.versions.find((v) => v.number === picked) ?? state.versions.at(-1);

  async function compare() {
    if (!baseline) return;
    setBusy(true);
    setMessage("");
    const source: Source = { id: crypto.randomUUID(), kind: "change", text };
    try {
      const response = await analyse({
        source,
        context: { sources: state.sources, activeFindings: baseline.findings, questions: [] },
        answeredQuestionIds: [],
      });
      if (!response.ok) return setMessage(`${response.message} Your brief is unchanged.`);
      const changes = compareScope(baseline, response.result.findings);
      dispatch({ type: "changesAnalysed", source, changes });
      setMessage(changes.length ? "" : "No changes found in this message.");
      if (changes.length) setText("");
    } catch {
      setMessage("The message could not be analysed. Your brief is unchanged. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <p className="br-panel-kicker">Scope Guard</p>
      {!baseline ? <p>Save an approved version first, then compare later messages with it.</p> : (
        <>
          <label className="block">Compare with{" "}
            <select value={baseline.number} onChange={(e) => setPicked(Number(e.target.value))}>
              {state.versions.map((v) => <option key={v.number} value={v.number}>Version {v.number}</option>)}
            </select>
          </label>
          <label className="block">Later client message
            <textarea className="w-full rounded border p-2" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <button type="button" className="br-button br-button-small" onClick={compare}
            disabled={busy || !text.trim() || text.length > LIMITS.messageChars}>
            {busy ? "Comparing…" : "Compare"}
          </button>
        </>
      )}
      <p role="status">{message}</p>
      {state.changes.map((c) => (
        <div key={c.id} className="mt-2 rounded border p-3">
          <p><strong>{c.type}</strong> (against version {c.baseline}): {c.reason}</p>
          <p>Before: {state.findings.filter((f) => c.before.includes(f.id)).map((f) => f.description).join("; ") || "nothing"}</p>
          <p>Now: {c.after?.description} (client wrote: {c.evidence.map((e) => `"${e.quote}"`).join(", ")})</p>
          {c.review === "pending" ? (
            <p>
              {c.reason.startsWith("May conflict") ? (
                <>
                  <button type="button" className="br-button br-button-small" onClick={() => dispatch({ type: "reviewChange", id: c.id, accept: true })}>Add and remove the exclusion</button>{" "}
                  <button type="button" className="br-button br-button-small" onClick={() => dispatch({ type: "reviewChange", id: c.id, accept: true, keepOld: true })}>Add and keep the exclusion</button>
                </>
              ) : (
                <button type="button" className="br-button br-button-small" onClick={() => dispatch({ type: "reviewChange", id: c.id, accept: true })}>Accept into draft</button>
              )}{" "}
              <button type="button" className="br-button br-button-small" onClick={() => dispatch({ type: "reviewChange", id: c.id, accept: false })}>Reject</button>
            </p>
          ) : <p>{c.review}</p>}
        </div>
      ))}
    </section>
  );
}
