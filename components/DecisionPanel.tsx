"use client";

import { useState } from "react";
import type { OpenDecision } from "../lib/contract";
import { generateQuestions } from "../lib/analysis/questions";
import { copyText } from "../lib/copy";
import { DECISIONS } from "../lib/slots";
import { decisionId } from "../lib/state";

export default function DecisionPanel({
  decisions,
}: {
  decisions: OpenDecision[];
}) {
  const [editedText, setEditedText] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const open = decisions.filter((d) => d.relevant && !d.dismissed);
  const questions = generateQuestions(open);

  const generatedText = questions
    .map((question, index) => `${index + 1}. ${question.text}`)
    .join("\n");

  const text = editedText ?? generatedText;

  async function copy() {
    const copied = await copyText(text);
    setMessage(
      copied
        ? "Questions copied."
        : "Copying was blocked. Select the text below and copy it manually.",
    );
  }

  return (
    <section className="br-decision-grid">
      <div className="space-y-3">
        <h2 className="text-2xl font-semibold">Details to confirm</h2>
        <p className="text-sm">
          These details don’t yet have a settled answer in your draft.
          Check the original request in case something was missed.
        </p>

        {open.length === 0 && <p>No open decisions identified.</p>}

        <ul className="br-decision-list">
          {open.map((decision) => {
            const label = DECISIONS.find(
              (d) => d.key === decision.key,
            )!.label;

            return (
              <li key={decisionId(decision.key, decision.entityKey)}>
                <span className={`br-badge br-badge-${decision.state === "missing" ? "missing" : "unclear"}`}>
                  {decision.state === "missing" ? "Not specified" : "Unclear"}
                </span>{" "}
                {label}
                {decision.entityKey
                  ? ` (${decision.entityKey.replace(/-/g, " ")})`
                  : ""}
                {" — To be confirmed"}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-3">
        <h2 className="text-2xl font-semibold">Ask your client</h2>
        <p className="text-sm">
          Start with these {questions.length} questions. You can edit them
          before sending.
        </p>

        <label htmlFor="client-questions" className="sr-only">
          Edit questions for the client
        </label>

        <textarea
          id="client-questions"
          value={text}
          onChange={(event) => setEditedText(event.target.value)}
          rows={8}
          className="br-textarea w-full"
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!text.trim()}
            onClick={copy}
            className="br-button br-button-primary"
          >
            Copy questions
          </button>

          {editedText !== null && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Discard your question edits?")) {
                  setEditedText(null);
                  setMessage("");
                }
              }}
              className="br-button"
            >
              Restore suggested questions
            </button>
          )}
        </div>

        <p role="status">{message}</p>
      </div>
    </section>
  );
}
