import type { Finding } from "../contract";
import type { Conflict } from "./conflicts";

function identifyProvider(
  description: string,
): "client" | "builder" | null {
  const text = description.toLowerCase();

  const client =
    /^(?:we|i)(?:['\u2019]ll| will) (?:provide|supply|write|send)\b/.test(text) ||
    /\b(client|customer)\s+(?:will\s+|should\s+|to\s+)?(?:provide|provides|supply|supplies|write|writes|send|sends|arrange|arranges)\b/.test(text) ||
    /\b(?:provided|supplied|written|sent)\s+by\s+(?:the\s+)?client\b/.test(text);

  const builder =
    /\b(developer|designer|builder|freelancer|agency|your team)\s+(?:will\s+|should\s+|to\s+)?(?:provide|provides|supply|supplies|write|writes|send|sends|arrange|arranges)\b/.test(text) ||
    /\b(?:provided|supplied|written|sent)\s+by\s+(?:the\s+)?(?:developer|designer|builder|agency)\b/.test(text);

  if (client === builder) return null;

  return client ? "client" : "builder";
}

function identifyContentTarget(text: string): string {
  const value = text.toLowerCase();

  const targets: [RegExp, string][] = [
    [/\bproduct descriptions?\b/, "product-descriptions"],
    [/\b(homepage|home page)\b/, "homepage"],
    [/\babout (us|page)\b/, "about-page"],
    [/\bblog (posts?|articles?)\b/, "blog"],
    [/\btestimonials?\b/, "testimonials"],
    [/\bteam photos?\b/, "team-photos"],
    [/\bproduct photos?\b/, "product-photos"],
    [/\bvideos?\b/, "videos"],
    [/\blogos?\b/, "logo"],
  ];

  for (const [pattern, target] of targets) {
    if (pattern.test(value)) return target;
  }

  return "general";
}

export function detectOwnershipConflicts(
  findings: readonly Finding[],
): Conflict[] {
  const conflicts: Conflict[] = [];

  for (const key of ["content.provider", "media.provider"]) {
    const relevant = findings.filter(
      (f) =>
        f.decisionKey === key &&
        (f.qualifier === "unknown" ||
          (f.qualifier === "requested" && f.status === "confirmed")),
    );

    const groups = new Map<string, Finding[]>();

    for (const finding of relevant) {
      const target = identifyContentTarget(finding.description);
      const existing = groups.get(target) ?? [];
      groups.set(target, [...existing, finding]);
    }

    for (const group of groups.values()) {
      const client = group.filter(
        (f) => identifyProvider(f.description) === "client",
      );

      const builder = group.filter(
        (f) => identifyProvider(f.description) === "builder",
      );

      if (client.length && builder.length) {
        conflicts.push({
          findingIds: [...client, ...builder].map((f) => f.id),
          reason:
            key === "content.provider"
              ? "The same written content has different assigned providers. Confirm who is responsible."
              : "The same media has different assigned providers. Confirm who is responsible.",
        });
      }
    }
  }

  return conflicts;
}

