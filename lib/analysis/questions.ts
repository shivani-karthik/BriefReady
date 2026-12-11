import type { OpenDecision, Question } from "../contract";
import { DECISIONS, type DecisionKey } from "../slots";
import { decisionId } from "../state";

const wording: Record<DecisionKey, string> = {
  "project.purpose": "What should this project achieve?",
  "project.audience": "Who is the website for?",
  "pages.list": "Which pages do you need?",
  "features.list": "Which features do you need, if any?",
  "features.behaviour": "What should this feature let users do?",
  "features.inclusion": "Should this feature be included?",
  "timeline.launchDate": "What date do you need the website live?",
  "budget.amount": "What is your budget or budget range?",
  "budget.currency": "Which currency is the budget in?",
  "hosting.arranger": "Who will arrange hosting, or is it already arranged?",
  "hosting.payer": "Who will pay for hosting, if payment is needed?",
  "domain.arranger": "Who will arrange the domain, or do you already have one?",
  "domain.payer": "Who will pay for the domain, if payment is needed?",
  "content.provider": "Who will provide the written content, if needed?",
  "content.date": "When will any required written content be ready?",
  "media.provider": "Who will provide photos or other media, if needed?",
  "media.date": "When will any required photos or media be ready?",
  "design.direction": "Can you share a website or reference for the style you want?",
  "acceptance.criteria": "What must work for you to approve the finished website?",
};

export function generateQuestions(
  decisions: readonly OpenDecision[],
): Question[] {
  return decisions
    .filter((d) => d.relevant && !d.dismissed)
    .map((decision): Question => {
      const definition = DECISIONS.find(
        (d) => d.key === decision.key,
      )!;

      const feature = decision.entityKey?.replace(/-/g, " ");
      let text = wording[decision.key];

      if (feature && decision.key === "features.inclusion") {
        text = `Should "${feature}" be included in this project?`;
      }

      if (feature && decision.key === "features.behaviour") {
        text = `What should "${feature}" let users do?`;
      }

      return {
        id: `question:${decisionId(decision.key, decision.entityKey)}`,
        decisionKey: decision.key,
        entityKey: decision.entityKey,
        text,
        reason:
          decision.state === "unclear"
            ? "The current wording needs clarification."
            : "No settled answer was found in the reviewed requirements.",
        priority:
          decision.key === "timeline.launchDate"
            ? 0
            : decision.state === "unclear"
              ? 1
              : definition.priority,
      };
    })
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 5);
}