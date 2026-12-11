"use client";

import { useState } from "react";
import { proposeUpdates } from "../lib/brief/proposeUpdates";
import { LIMITS, type AnalyseRequest, type AnalyseResponse, type Proposal, type Question, type Source } from "../lib/contract";
import { activeFindings } from "../lib/state";
import type { PanelProps } from "./types";

const button = "rounded border border-neutral-500 px-3 py-1 text-sm disabled:opacity-50";

const TYPE_TEXT: Record<Proposal["type"], string> = {
    fills_missing: "Fills a gap",
    resolves_unclear: "Resolves something unclear",
    adds: "Adds a statement",
    conflicts: "Possible conflict - check both",
};

type Props = Omit<PanelProps, "derived"> & {
    questions: Question[];
    analyse: (request: AnalyseRequest) => Promise<AnalyseResponse>;
};

export default function ClarifyPanel({ state, dispatch, questions, analyse }: Props) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const tooLong = text.length > LIMITS.messageChars;

  async function send() {
    if (state.proposals.length && !window.confirm("Replace the suggestions you have not decided on?")) return;
    setBusy(true);
    setMessage("");
    const source: Source = { id: crypto.randomUUID(), kind: "reply", text };
    const asked = questions.filter((q) => picked.includes(q.id));
    try {
      const response = await analyse({
        source,
        context: { sources: state.sources, activeFindings: activeFindings(state), questions: asked },
        answeredQuestionIds: asked.map((q) => q.id),
      });
      if (!response.ok) {
        setMessage(`${response.message} Your reply and brief are unchanged.`);
        return;
      }
      const { result } = response;
      const proposals = proposeUpdates(state, result);
      dispatch({ type: "replyAnalysed", source, proposals, questions: asked, rejected: result.rejected });
      const notes = [];
      if (!proposals.length) {
        notes.push(asked.length ? "No changes could be suggested from this reply." : "Which question does this answer? Tick it and try again.");
      }
      if (result.rejected.length) notes.push(`${result.rejected.length} item(s) failed the source check and were left out.`);
      setMessage(notes.join(" "));
      if (proposals.length) {
        setText("");
        setPicked([]);
      }
    } catch {
      setMessage("The reply could not be analysed. Your reply and brief are unchanged. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-semibold">Client reply</h2>

      <fieldset>
        <legend className="font-semibold">Which questions does it answer?</legend>
        {questions.map((q) => (
          <label key={q.id} className="block">
            <input type="checkbox" checked={picked.includes(q.id)}
              onChange={(e) => setPicked(e.target.checked ? [...picked, q.id] : picked.filter((id) => id !== q.id))} />{" "}
            {q.text}
          </label>
        ))}
      </fieldset>

      <label className="block">
        Paste the reply
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4}
          className="w-full border border-neutral-500 p-2" />
      </label>
      {tooLong && <p>This reply is over {LIMITS.messageChars} characters. Shorten it to continue.</p>}
      <button className={button} disabled={busy || tooLong || !text.trim()} onClick={send}>
        {busy ? "Analysing…" : "Suggest changes"}
      </button>
      <p role="status">{message}</p>

      {state.proposals.map((p) => <Suggestion key={p.id} proposal={p} state={state} dispatch={dispatch} />)}
    </section>
  );
}

function Suggestion({ proposal, state, dispatch }: { proposal: Proposal } & Omit<PanelProps, "derived">) {
  const [replace, setReplace] = useState(proposal.replaceIds);
  const active = activeFindings(state);
  const before = active.filter((f) => proposal.beforeIds.includes(f.id));
  const question = state.questionsSent.find((q) => q.id === proposal.finding.questionId);
  const decide = (accept: boolean) =>
    dispatch({ type: "decide", proposalId: proposal.id, accept, replaceIds: replace });

  return (
    <article className="space-y-2 border border-neutral-500 p-3">
      <p className="font-semibold">{TYPE_TEXT[proposal.type]}: {proposal.finding.description}</p>
      <p className="text-sm">Marked as {proposal.finding.status}, {proposal.finding.qualifier}.</p>
      {proposal.finding.evidence.map((e, i) => <p key={i} className="text-sm">“{e.quote}” (source {e.sourceId})</p>)}
      {question && <p className="text-sm">In answer to: {question.text}</p>}
      {before.length < proposal.beforeIds.length && (
        <p className="text-sm font-semibold">An earlier item here has already changed. Check before accepting.</p>
      )}
      {before.map((f) => (
        <label key={f.id} className="block text-sm">
          <input type="checkbox" checked={replace.includes(f.id)}
            onChange={(e) => setReplace(e.target.checked ? [...replace, f.id] : replace.filter((id) => id !== f.id))} />{" "}
          Replace “{f.description}”
        </label>
      ))}
      <button className={button} onClick={() => decide(true)}>Accept</button>{" "}
      <button className={button} onClick={() => decide(false)}>Reject</button>
    </article>
  );
}