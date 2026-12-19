"use client";
import ClarifyPanel from "../components/ClarifyPanel";
import { generateQuestions } from "../lib/analysis/questions";
import { detectConflicts } from "../lib/analysis/conflicts";
import { usePersistence } from "../lib/persist";
import { useReducer, useState, type FormEvent } from "react";
import RejectedItems from "../components/RejectedItems";
import BriefWorkspace from "../components/BriefWorkspace";
import { analyse } from "../lib/api";
import { LIMITS, type Source } from "../lib/contract";
import { activeFindings, initialState,visibleFindings, reducer } from "../lib/state";
import { deriveDecisions } from "../lib/analysis/deriveDecisions";
import DecisionPanel from "../components/DecisionPanel";
import ApprovalPanel from "../components/ApprovalPanel";
import ProjectFilePanel from "../components/ProjectFilePanel";
import ProjectHistory from "../components/ProjectHistory";
import ConflictPanel from "../components/ConflictPanel";
import ScopeGuardPanel from "../components/ScopeGuardPanel";

const panel = "br-panel";
const button =
  "br-button br-button-primary";

export default function Home() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [historyKey, setHistoryKey] = useState(0);
  const [message, setMessage] = useState("");
  const storageWarning = usePersistence(state, dispatch, setText);
  const tooLong = text.length > LIMITS.messageChars;
  const hasResult = state.sources.length > 0;
  const conflicts = detectConflicts(visibleFindings(state));
  const conflictedIds = new Set(conflicts.flatMap((c) => c.findingIds));

  const approved = state.versions.length > 0;
  const stage = !hasResult ? 1 : state.changes.length ? 4 : approved ? 3 : 2;
  const nextStep = [
    "",
    "Paste your client's message and click Create draft.",
    "Check each item against the client's words and fix anything wrong. Then copy the questions to send to your client.",
    "Version saved. When the client sends a later message, paste it under Later changes.",
    "Review each proposed change below. Accept or reject it, then save a new version.",
  ][stage];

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
          : "We couldn’t create a reliable brief from this request. Add more detail and try again.",
      );
    } catch {
      setMessage("Analysis could not be completed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="br-app">
      <a href="#request" className="br-skip">Skip to your request</a>
      <header className="br-topbar">
        <a className="br-brand" href="/" aria-label="BriefReady home">
          <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
            <rect width="40" height="40" rx="11" fill="currentColor" />
            <path d="M12 10h12l5 5v15H12z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
            <path d="M24 10v6h5M16 23l3 3 6-7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>BriefReady<span className="br-brand-dot">.</span></span>
        </a>

      </header>

      <div className="br-content">
        <div className="br-intro">

          <h1>What’s the project?</h1>
          <p>Paste what your client sent. Get a draft brief and a list of things to ask before you start.</p>
        </div>

        <ol className="br-steps" aria-label="How BriefReady works">
          {["Paste a request", "Review and edit", "Approve a version", "Later changes"].map((label, i) => (
            <li key={label} aria-current={stage === i + 1 ? "step" : undefined} style={{ fontWeight: stage === i + 1 ? 600 : 400 }}>
              <span>0{i + 1}</span> {label}
            </li>
          ))}
        </ol>
        <p className="br-message"><strong>Next:</strong> {nextStep}</p>

        <div className="br-input-grid">
          <form onSubmit={submit} className={`${panel} br-request-panel`} aria-busy={busy}>
            <div className="br-section-heading">
              <span className="br-step-number">01</span>
              <div>
                <label htmlFor="request" className="br-section-title">Paste the client’s request</label>
                <p>Copy their message or email here, just as they wrote it.</p>
              </div>
            </div>
            <textarea
              id="request"
              value={text}
              onChange={(event) => setText(event.target.value)}
              disabled={busy}
              rows={7}
              aria-describedby="request-help request-count"
              aria-invalid={tooLong}
              className="br-request-input"
              placeholder="Hi, I need a modern website for my bakery. We need Home and Contact pages, and it should be ready quickly…"
            />
            <div className="br-input-actions">
              <p id="request-count" className={tooLong ? "br-error-text" : "br-count"}>
                {text.length.toLocaleString()} / {LIMITS.messageChars.toLocaleString()} characters
                {tooLong ? " — please shorten your request." : ""}
              </p>
              <button type="submit" className={button} disabled={busy || tooLong || !text.trim()}>
                {busy ? "Preparing your brief…" : "Create draft"}

              </button>
            </div>
            <p id="request-help" className="br-privacy">
              This text is sent to Google Gemini to prepare your brief.
              Leave out passwords, payment details and anything confidential.
            </p>
          </form>

          <aside className="br-guide" aria-label="Understanding your review">

            <h2>What you’ll get</h2>
            <div className="br-guide-item">
              <span className="br-badge br-badge-confirmed">Confirmed</span>
              <p>What the client asked for, with the original quote.</p>
            </div>
            <div className="br-guide-item">
              <span className="br-badge br-badge-unclear">Unclear</span>
              <p>Things they mentioned but haven’t made clear.</p>
            </div>
            <div className="br-guide-item">
              <span className="br-badge br-badge-missing">Not specified</span>
              <p>Details you still need to ask about.</p>
            </div>
            <p className="br-guide-footnote">You can edit the brief and copy the questions to send back.</p>
          </aside>
        </div>

        <p role="status" aria-live="polite" className={message ? "br-message" : "br-empty-status"}>{message}</p>
        {storageWarning && <p role="alert" className="br-message">{storageWarning}</p>}
        
        {hasResult && (
          <fieldset disabled={busy} className="br-results">
            <legend className="sr-only">Analysis results</legend>
            <div className="br-results-heading">
              <div><h2>Your draft</h2></div>
              <span className="br-draft-label">Draft · review before sharing</span>
            </div>
            <div className="br-review-grid">
              <section className={`${panel} br-source-panel`}>

                <h2>Original request</h2>
                <p className="br-original-text">{state.sources[0].text}</p>
              </section>

              <section className={`${panel} br-review-panel`}>
                <div className="br-section-heading">
                  <span className="br-step-number">02</span>
                  <div><h2>Review requirements</h2><p>Check that each item matches what the client said.</p></div>
                </div>
                {conflicts.length > 0 && (
                  <div role="note" className="br-conflict-note">
                    <strong>These details may conflict</strong>
                    <p>We’ve kept both versions. Ask the client which one to use.</p>
                  </div>
                )}
                <div className="br-finding-list">
                  {activeFindings(state).map((finding) => {
                    const conflicting = conflictedIds.has(finding.id);
                    const excluded = finding.qualifier === "excluded";
                    const tone = conflicting ? "conflict" : finding.status === "unclear" ? "unclear" : excluded ? "excluded" : "confirmed";
                    const label = conflicting ? "Potential conflict" : finding.status === "unclear" ? "Unclear" : excluded ? "Explicitly excluded" : "Confirmed";
                    return (
                      <article key={finding.id} className="br-finding">
                        <div className="br-badge-row">
                          <span className={`br-badge br-badge-${tone}`}>{label}</span>
                          {finding.qualifier !== "requested" && finding.qualifier !== "unknown" && !(excluded && tone === "excluded") && (
                            <span className="br-badge br-badge-neutral">{finding.qualifier}</span>
                          )}
                        </div>
                        <p className="br-finding-title">{finding.description}</p>
                        {finding.evidence.map((evidence, index) => (
                          <blockquote key={`${finding.id}-${index}`} className="br-quote">“{evidence.quote}”</blockquote>
                        ))}
                        {finding.notes.map((note, index) => <p key={index} className="br-finding-note">{note}</p>)}
                        <label className="mt-2 block text-sm">
                          Misread? What the client said:{" "}
                          <select className="ml-1 rounded border border-neutral-400 px-2 py-1" value={finding.qualifier}
                            onChange={(e) => dispatch({ type: "setQualifier", id: finding.id, qualifier: e.target.value as typeof finding.qualifier })}>
                            {finding.qualifier === "unknown" && <option value="unknown">Not sure</option>}
                            <option value="requested">They want this</option>
                            <option value="optional">Maybe, or later</option>
                            <option value="conditional">Only if something happens</option>
                            <option value="excluded">They don't want this</option>
                          </select>
                        </label>
                        <p className="text-sm">Only items they want go on the checklist.</p>
                        {finding.id in state.overrides && (
                          <p className="text-sm">
                              Changed by you.{" "}
                              <button type="button" className="br-button br-button-small"
                                onClick={() => dispatch({ type: "setQualifier", id: finding.id, qualifier: null })}>Undo</button>
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
                {state.findings.length === 0 && <p>No validated requirements to display yet.</p>}
                <RejectedItems items={state.rejected} />
              </section>
            </div>

            <div className={`${panel} br-brief-panel`}>
              <p className="br-panel-kicker"><span className="br-step-number">03</span> Edit and copy</p>
              <BriefWorkspace key={state.sources[0].id} state={state} dispatch={dispatch}
                derived={{ openDecisions: deriveDecisions(state), conflicts }} />
            </div>
            <ConflictPanel state={state} dispatch={dispatch} />
            <div className={`${panel} br-decisions-panel`}>
              <p className="br-panel-kicker"><span className="br-step-number">04</span> Questions for the client</p>
              <DecisionPanel key={state.sources[0].id} decisions={deriveDecisions(state)} />
            </div>
            <details className={panel}>
              <summary className="br-section-title">Client replied? Paste the reply here</summary>
              <ClarifyPanel
                key={state.sources[0].id}
                state={state}
                dispatch={dispatch}
                questions={generateQuestions(deriveDecisions(state))}
                analyse={analyse}
              />
            </details>
            <details className={panel}>
              <summary className="br-section-title">Approve this version</summary>
              <ApprovalPanel key={state.sources[0].id} state={state} dispatch={dispatch} />
            </details>
            <div className={panel}>
              <h2 className="br-section-title">Later changes</h2>
              {approved ? (
                <ScopeGuardPanel key={state.sources[0].id} state={state} dispatch={dispatch} analyse={analyse} />
              ) : (
                <p>Save an approved version above first. Then you can compare later client messages with it.</p>
              )}
            </div>
          </fieldset>
        )}
        <ProjectHistory
          key={historyKey}
          state={state}
          dispatch={dispatch}
          onOpen={(value) => {
            setText(value);
            setMessage("");
          }}
          busy={busy}
        />
        <ProjectFilePanel
          state={state}
          dispatch={dispatch}
          onImport={(value) => {
            setHistoryKey((key) => key + 1);
            setText(value);
            setMessage("");
          }}
        />
        <footer className="br-footer"><span>BriefReady</span><p>Check the brief with your client before work begins.</p></footer>
      </div>
    </main>
  );
}


