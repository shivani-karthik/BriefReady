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
    <section className="space-y-6">
      <div className="space-y-3">
        <h2 className="text-2xl font-semibold">Decisions to settle</h2>
        <p className="text-sm">
          Missing means no answer was found in the extracted requirements.
          Check the original request in case something was missed.
        </p>

        {open.length === 0 && <p>No open decisions identified.</p>}

        <ul className="space-y-2">
          {open.map((decision) => {
            const label = DECISIONS.find(
              (d) => d.key === decision.key,
            )!.label;

            return (
              <li key={decisionId(decision.key, decision.entityKey)}>
                <strong>
                  {decision.state === "missing" ? "Missing" : "Unclear"}:
                </strong>{" "}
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
        <h2 className="text-2xl font-semibold">Questions for the client</h2>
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
          className="w-full rounded-lg border border-neutral-500 bg-transparent p-3"
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!text.trim()}
            onClick={copy}
            className="rounded-lg border border-neutral-500 px-4 py-2 disabled:opacity-50"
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
              className="rounded-lg border border-neutral-500 px-4 py-2"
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
