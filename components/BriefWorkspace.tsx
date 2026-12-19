"use client";

import { useState } from "react";
import { briefToText, buildBrief, checklistToText, type BriefLine } from "../lib/brief/buildBrief";
import { copyText, EDITED_LABEL } from "../lib/copy";
import type { PanelProps } from "./types";

const button = "br-button br-button-small";

export default function BriefWorkspace({ state, derived, dispatch }: PanelProps) {
  const brief = buildBrief(state, derived);
  const [message, setMessage] = useState("");
  const [manual, setManual] = useState("");

  async function copy(text: string, name: string) {
    const ok = await copyText(text);
    setManual(ok ? "" : text);
    setMessage(ok ? `${name} copied.` : "Copying was blocked. Select the text below and copy it yourself.");
  }

  function startOver() {
    if (window.confirm("Start over? Your brief and edits will be lost.")) dispatch({ type: "reset" });
  }

  const save = (line: BriefLine, text: string) =>
    dispatch({ type: "editLine", edit: { lineKey: line.key, text, findingIds: line.findingIds, userEdited: true } });

  return (
    <section className="br-brief-workspace space-y-6">
      <h2 className="text-2xl font-semibold">Draft brief</h2>
      <p className="text-sm">Your draft survives a refresh. Save it under My projects to return later, or download a backup.</p>

      {brief.sections.map((section) => (
        <div key={section.title} className="br-brief-section">
          <h3 className="font-semibold">{section.title}</h3>
          <ul>
            {section.lines.map((line) => (
              <Line key={line.key} line={line} onSave={line.key.startsWith("note:") ? undefined : save} />
            ))}
          </ul>
        </div>
      ))}

      <div>
        <h3 className="font-semibold">Deliverables checklist</h3>
        {brief.checklist.length === 0 && <p>No confirmed deliverables yet.</p>}
        <ul>
          {brief.checklist.map((line) => <Line key={line.key} line={line} onSave={save} />)}
        </ul>
      </div>

      <div className="br-copy-actions flex flex-wrap gap-2">
        <button className={button} onClick={() => copy(briefToText(brief), "Brief")}>Copy brief</button>
        <button className={button} onClick={() => copy(checklistToText(brief), "Checklist")}>Copy checklist</button>
        <button className={button} onClick={startOver}>Start over</button>
      </div>
      <p role="status">{message}</p>
      {manual && (
        <textarea aria-label="Text to copy" readOnly value={manual} rows={10}
          onFocus={(e) => e.target.select()} className="br-textarea w-full" />
      )}
    </section>
  );
}

function Line({ line, onSave }: { line: BriefLine; onSave?: (line: BriefLine, text: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <li className="br-brief-line">
      {draft === null ? (
        <div className="flex items-start justify-between gap-3">
          <span>{line.text}</span>
          {onSave && (
            <button className={button} aria-label={`Edit: ${line.text}`} onClick={() => setDraft(line.text)}>Edit</button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <textarea aria-label="Edit line" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)}
            className="br-textarea w-full" />
          <button className={button} disabled={!draft.trim()}
            onClick={() => { if (draft !== line.text) onSave?.(line, draft.trim()); setDraft(null); }}>Save</button>{" "}
          <button className={button} onClick={() => setDraft(null)}>Cancel</button>
        </div>
      )}

      {line.edited && <p className="br-edited-label">{EDITED_LABEL}</p>}

      {(line.quotes.length > 0 || (line.edited && line.originalText)) && (
        <details className="text-sm">
          <summary>{line.edited ? "Original and source" : "Source"}</summary>
          {line.edited && <p>Original: {line.originalText}</p>}
          {line.quotes.map((q, i) => <p key={i}>“{q.quote}” (source {q.sourceId})</p>)}
        </details>
      )}
    </li>
  );
}