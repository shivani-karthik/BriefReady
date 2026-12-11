"use client";

import { detectConflicts } from "../lib/analysis/conflicts";

import { useReducer, useState, type FormEvent } from "react";
import BriefWorkspace from "../components/BriefWorkspace";
import { analyse } from "../lib/api";
import { LIMITS, type Source } from "../lib/contract";
import { activeFindings, initialState, reducer } from "../lib/state";
import { deriveDecisions } from "../lib/analysis/deriveDecisions";
import DecisionPanel from "../components/DecisionPanel";

const panel = "rounded-xl border border-neutral-500/40 p-5";
const button =
  "rounded-lg border border-neutral-500 px-4 py-2 disabled:opacity-50";

export default function Home() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const tooLong = text.length > LIMITS.messageChars;
  const hasResult = state.sources.length > 0;
  const conflicts = detectConflicts(activeFindings(state));
  const conflictedIds = new Set(conflicts.flatMap((c) => c.findingIds));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy || !text.trim() || tooLong) return;

    if (
      hasResult &&
      !window.confirm(
        "Analyse a new request? On success, it will replace your current brief and edits.",
      )
    ) {
      return;
    }

    const source: Source = {
      id: `request-${crypto.randomUUID()}`,
      kind: "request",
      text,
    };

    setBusy(true);
    setMessage("");

    try {
      const response = await analyse({
        source,
        context: {
          sources: [],
          activeFindings: [],
          questions: [],
        },
        answeredQuestionIds: [],
      });

      if (!response.ok) {
        setMessage(response.message);
        return;
      }

      dispatch({
        type: "analysed",
        source,
        result: response.result,
      });

      setMessage(
        response.result.findings.length
          ? "Draft ready. Review the wording and source quotes."
          : "No findings passed validation. Check your request and try again.",
      );
    } catch {
      setMessage("Analysis could not be completed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <header className="space-y-2">
        <h1 className="text-4xl font-bold">BriefReady</h1>
        <p>
          Turn a client request into a draft you can review, edit and share.
        </p>
      </header>

      <form onSubmit={submit} className={`${panel} space-y-4`}>
        <label htmlFor="request" className="block text-lg font-semibold">
          Paste the client’s request
        </label>

        <textarea
          id="request"
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={busy}
          rows={6}
          aria-describedby="request-help request-count"
          className="w-full rounded-lg border border-neutral-500 bg-transparent p-3"
          placeholder="Build a modern bakery website with Home and Contact pages..."
        />

        <p id="request-help" className="text-sm">
          Analysis sends this text to Google Gemini. Remove private details
          before submitting. Use synthetic requests while testing.
        </p>

        <p id="request-count" className="text-sm">
          {text.length} / {LIMITS.messageChars} characters
          {tooLong ? " — please shorten your request." : ""}
        </p>

        <button
          type="submit"
          className={button}
          disabled={busy || tooLong || !text.trim()}
        >
          {busy ? "Analysing…" : "Create draft"}
        </button>
      </form>

      <p role="status" aria-live="polite">
        {message}
      </p>

      {hasResult && (
        <fieldset disabled={busy} className="min-w-0 space-y-8">
          <legend className="sr-only">Analysis results</legend>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <section className={`${panel} space-y-3`}>
              <h2 className="text-2xl font-semibold">Original request</h2>
              <p className="whitespace-pre-wrap break-words">
                {state.sources[0].text}
              </p>
            </section>

            <section className={`${panel} space-y-4`}>
              <h2 className="text-2xl font-semibold">Review</h2>
              <p className="text-sm">
                Quotes are checked against the source. Review their meaning
                before agreeing to the brief.
              </p>

              {conflicts.length > 0 && (
                <div role="note" className="rounded-lg border border-amber-600 p-3">
                  <p className="font-semibold">Check conflicting statements</p>
                  <p>Different values or opposing instructions need confirmation. Both statements remain below; neither is treated as settled.</p>
                </div>
              )}

              {state.findings.map((finding) => (
                <article
                  key={finding.id}
                  className="space-y-2 border-t border-neutral-500/30 pt-4"
                >
                  <p className="font-semibold">
                    {conflictedIds.has(finding.id) ? "Unclear · potential conflict" : finding.status === "confirmed" ? "Confirmed" : "Unclear"}
                    {" · "}
                    {finding.qualifier}
                  </p>

                  <p>{finding.description}</p>

                  {finding.evidence.map((evidence, index) => (
                    <blockquote
                      key={`${finding.id}-${index}`}
                      className="border-l-2 border-neutral-500 pl-3 text-sm"
                    >
                      “{evidence.quote}”
                    </blockquote>
                  ))}

                  {finding.notes.map((note, index) => (
                    <p key={index} className="text-sm">
                      {note}
                    </p>
                  ))}
                </article>
              ))}

              {state.findings.length === 0 && (
                <p>No validated findings to display.</p>
              )}

              {state.rejected.length > 0 && (
                <p className="text-sm">
                  {state.rejected.length} item(s) failed structure or source
                  validation and were left out.
                </p>
              )}
            </section>
          </div>
                    <div className={panel}>
            <DecisionPanel
              key={state.sources[0].id}
              decisions={deriveDecisions(state)}
            />
          </div>
          <div className={panel}>
            <BriefWorkspace
              key={state.sources[0].id}
              state={state}
              dispatch={dispatch}
              derived={{
  openDecisions: deriveDecisions(state),
  conflicts,
}}
            />
          </div>
        </fieldset>
      )}
    </main>
  );
}