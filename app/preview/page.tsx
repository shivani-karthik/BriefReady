"use client";

// TEMPORARY: preview with sample data. Delete this folder before submission.
import { useReducer } from "react";
import BriefWorkspace from "../../components/BriefWorkspace";
import ClarifyPanel from "../../components/ClarifyPanel";
import type { AnalyseRequest, AnalyseResponse, Question } from "../../lib/contract";
import { bakeryFindings, bakeryOpenDecisions, bakerySource } from "../../lib/fixtures";
import { initialState, reducer } from "../../lib/state";

const questions: Question[] = [
  { id: "sample-q1", decisionKey: "timeline.launchDate", text: "What launch date do you want?", reason: "Sample", priority: 2 },
];

// Fake analysis: treats any reply as a launch date.
async function sampleAnalyse({ source }: AnalyseRequest): Promise<AnalyseResponse> {
  const evidence = { sourceId: source.id, quote: source.text, start: 0, end: source.text.length };
  const finding = {
    ...bakeryFindings[4], id: `sample-${source.id}`, status: "confirmed" as const,
    description: `Launch date (sample): ${source.text}`, questionId: "sample-q1",
    evidenceRefs: [{ sourceId: source.id, quote: source.text }], evidence: [evidence], origin: "contextual" as const,
  };
  return { ok: true, result: { mode: "ai", findings: [finding], rejected: [] } };
}

export default function Preview() {
  const [state, dispatch] = useReducer(reducer, { ...initialState, sources: [bakerySource], findings: bakeryFindings });
  const answered = state.findings.some((f) => f.origin === "contextual");
  const openDecisions = state.findings.length
    ? bakeryOpenDecisions.filter((d) => !(answered && d.key === "timeline.launchDate"))
    : [];

  return (
    <main className="mx-auto max-w-2xl space-y-8 p-4">
      <p className="font-semibold">Sample data preview (not AI output)</p>
      <BriefWorkspace state={state} derived={{ openDecisions, conflicts: [] }} dispatch={dispatch} />
      <ClarifyPanel state={state} dispatch={dispatch} questions={questions} analyse={sampleAnalyse} />
    </main>
  );
}