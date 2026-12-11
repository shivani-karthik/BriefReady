export type QuoteMatch =
  | {
      status: "found";
      quote: string;
      start: number;
      end: number;
    }
  | { status: "not_found" }
  | { status: "ambiguous" };

function isWordCharacter(character: string | undefined): boolean {
  return character !== undefined && /[\p{L}\p{N}\p{M}_]/u.test(character);
}

function hasWordBoundaries(
  source: string,
  start: number,
  end: number,
): boolean {
  const quoteCharacters = Array.from(source.slice(start, end));
  const before = Array.from(source.slice(0, start)).pop();
  const after = Array.from(source.slice(end))[0];

  const startsInsideWord =
    isWordCharacter(quoteCharacters[0]) &&
    isWordCharacter(before);

  const endsInsideWord =
    isWordCharacter(quoteCharacters[quoteCharacters.length - 1]) &&
    isWordCharacter(after);

  return !startsInsideWord && !endsInsideWord;
}

function normaliseWithOffsets(text: string) {
  let normalised = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let originalPosition = 0;

  for (const character of text) {
    const start = originalPosition;
    originalPosition += character.length;
    const end = originalPosition;

    if (/\s/u.test(character)) {
      if (normalised.endsWith(" ")) {
        ends[ends.length - 1] = end;
      } else {
        normalised += " ";
        starts.push(start);
        ends.push(end);
      }

      continue;
    }

    const replacement = character
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .toLowerCase();

    normalised += replacement;

    for (let index = 0; index < replacement.length; index++) {
      starts.push(start);
      ends.push(end);
    }
  }

  return { text: normalised, starts, ends };
}

export function verifyQuote(
  source: string,
  proposedQuote: string,
): QuoteMatch {
  const normalisedSource = normaliseWithOffsets(source);
  const query = normaliseWithOffsets(proposedQuote).text.trim();

  if (query.length === 0) {
    return { status: "not_found" };
  }

  let match: { start: number; end: number } | undefined;
  let searchFrom = 0;

  while (searchFrom < normalisedSource.text.length) {
    const position = normalisedSource.text.indexOf(query, searchFrom);

    if (position === -1) {
      break;
    }

    const lastPosition = position + query.length - 1;

    // Do not match only part of an original character.
    const startsMidCharacter =
      position > 0 &&
      normalisedSource.starts[position] ===
        normalisedSource.starts[position - 1];

    const endsMidCharacter =
      lastPosition + 1 < normalisedSource.text.length &&
      normalisedSource.starts[lastPosition] ===
        normalisedSource.starts[lastPosition + 1];

    const start = normalisedSource.starts[position];
    const end = normalisedSource.ends[lastPosition];

    if (
      !startsMidCharacter &&
      !endsMidCharacter &&
      hasWordBoundaries(source, start, end)
    ) {
      if (match !== undefined) {
        return { status: "ambiguous" };
      }

      match = { start, end };
    }

    searchFrom = position + 1;
  }

  if (match === undefined) {
    return { status: "not_found" };
  }

  return {
    status: "found",
    quote: source.slice(match.start, match.end),
    start: match.start,
    end: match.end,
  };
}