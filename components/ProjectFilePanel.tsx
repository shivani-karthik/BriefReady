"use client";
import { useState } from "react";
import { SavedSchema } from "../lib/persist";
import { initialState, type Action, type State } from "../lib/state";

type Props = { state: State; dispatch: (a: Action) => void; onImport: (requestText: string) => void };

export default function ProjectFilePanel({ state, dispatch, onImport }: Props) {
  const [message, setMessage] = useState("");

  function download() {
    const project = { schemaVersion: 1, ...state, rejected: state.rejected.map((r) => ({ entry: null, reason: r.reason })) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(project, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "briefready-project.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function open(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      if (file.size > 1_000_000) throw new Error("too large");
      const data = JSON.parse(await file.text());
      if (data.schemaVersion !== 1) throw new Error("wrong version");
      const saved = SavedSchema.parse(data) as State;
      if (state.sources.length && !window.confirm("Replace your current project?")) return;
      dispatch({ type: "restore", state: { ...initialState, ...saved } });
      onImport(saved.sources[0].text);
      setMessage("Project opened.");
    } catch {
      setMessage("That file could not be opened. Your current project is unchanged.");
    }
  }

  return (
    <section className="my-4 rounded-lg border p-4">
      <p className="br-panel-kicker">Project file</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {state.sources.length > 0 && (
          <button type="button" className="br-button br-button-small" onClick={download}>Download project</button>
        )}
        <label className="br-button br-button-small cursor-pointer focus-within:outline">
          Open a saved project
          <input type="file" className="sr-only" accept=".json,application/json" onChange={(e) => open(e.target)} />
        </label>
      </div>
      {message && <p role="status" className="mt-2 text-sm">{message}</p>}
    </section>
  );
}