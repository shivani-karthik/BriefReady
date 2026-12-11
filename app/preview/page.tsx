"use client";

// TEMPORARY: preview with sample data. Delete this folder before submission.
import { useReducer } from "react";
import BriefWorkspace from "../../components/BriefWorkspace";
import { bakeryFindings, bakeryOpenDecisions, bakerySource } from "../../lib/fixtures";
import { initialState, reducer } from "../../lib/state";

export default function Preview() {
  const [state, dispatch] = useReducer(reducer, { ...initialState, sources: [bakerySource], findings: bakeryFindings });
  const derived = { openDecisions: state.findings.length ? bakeryOpenDecisions : [], conflicts: [] };

  return (
    <main className="mx-auto max-w-2xl p-4">
      <p className="mb-4 font-semibold">Sample data preview (not AI output)</p>
      <BriefWorkspace state={state} derived={derived} dispatch={dispatch} />
    </main>
  );
}