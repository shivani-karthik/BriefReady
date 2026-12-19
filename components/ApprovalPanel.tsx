"use client";
import { useState } from "react";
import { detectConflicts } from "../lib/analysis/conflicts";
import { deriveDecisions } from "../lib/analysis/deriveDecisions";
import { briefToText, buildBrief } from "../lib/brief/buildBrief";
import { activeFindings, decisionId, visibleFindings, type Action, type State } from "../lib/state";

export default function ApprovalPanel({ state, dispatch }: { state: State; dispatch: (a: Action) => void }) {
  const [approvedBy, setApprovedBy] = useState("");
  const [method, setMethod] = useState("");
  const [date, setDate] = useState("");
  const ready = approvedBy.trim() && method.trim() && date;

  function save() {
    if (!ready) return;
    const openDecisions = deriveDecisions(state);
    const brief = buildBrief(state, { conflicts: detectConflicts(visibleFindings(state)), openDecisions });
    dispatch({
      type: "approve",
      version: {
        createdAt: new Date().toISOString(),
        approval: { approvedBy: approvedBy.trim(), method: method.trim(), approvedAt: date },
        briefText: briefToText(brief),
        findings: activeFindings(state),
        edits: state.edits,
        openDecisionIds: openDecisions.filter((d) => d.relevant && !d.dismissed).map((d) => decisionId(d.key, d.entityKey)),
        overrides: state.overrides,
        conflictChoices: state.conflictChoices,
      },
    });
    setApprovedBy("");
    setMethod("");
    setDate("");
  }

  const field = "mt-1 block w-full max-w-sm rounded border border-neutral-400 px-2 py-1";
  return (
    <section className="mt-3 space-y-3">
      <p>Record who approved this draft. BriefReady does not verify it.</p>
      <label className="block">Approved by <input className={field} value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} /></label>
      <label className="block">How (email, call) <input className={field} value={method} onChange={(e) => setMethod(e.target.value)} /></label>
      <label className="block">Date <input className={field} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <button type="button" className="br-button br-button-small" disabled={!ready} onClick={save}>
        Save as version {state.versions.length + 1}
      </button>
      {state.versions.map((v) => (
        <details key={v.number}>
          <summary className="cursor-pointer">Version {v.number}: {v.approval.approvedBy}, {v.approval.method}, {v.approval.approvedAt}</summary>
          <pre className="mt-2 whitespace-pre-wrap">{v.briefText}</pre>
        </details>
      ))}
    </section>
  );
}