import {
  AnalyseRequestSchema,
  LIMITS,
  type AnalyseResponse,
} from "../../../lib/contract";
import { analyseInitialRequest, analyseReply, analyseChange } from "../../../lib/analysis/gemini";
import { validateChange } from "../../../lib/analysis/validateChange";
import { validateReply } from "../../../lib/analysis/validateReply";

export const runtime = "nodejs";

function respond(body: AnalyseResponse, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

// Limit the incoming body while reading it.
async function readBody(request: Request): Promise<string> {
  if (!request.body) return "";

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      bytes += value.byteLength;

      if (bytes > LIMITS.requestBytes) {
        await reader.cancel();
        throw new RangeError("Request too large");
      }

      text += decoder.decode(value, { stream: true });
    }

    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  let input: unknown;

  try {
    input = JSON.parse(await readBody(request));
  } catch (error) {
    if (error instanceof RangeError) {
      return respond(
        {
          ok: false,
          code: "context_too_large",
          message: "This request is too large. Please shorten it.",
        },
        413,
      );
    }

    return respond(
      {
        ok: false,
        code: "bad_input",
        message: "The request must contain valid JSON.",
      },
      400,
    );
  }

  const parsed = AnalyseRequestSchema.safeParse(input);

  if (!parsed.success) {
    return respond(
      {
        ok: false,
        code: "bad_input",
        message: "Please check the request format and text length.",
      },
      400,
    );
  }

  const data = parsed.data;

  if (data.source.kind === "request") {
    if (
      data.context.sources.length > 0 ||
      data.context.activeFindings.length > 0 ||
      data.context.questions.length > 0 ||
      data.answeredQuestionIds.length > 0
    ) {
      return respond(
        {
          ok: false,
          code: "bad_input",
          message: "Initial requests cannot include previous context.",
        },
        400,
      );
    }
  } else if (data.source.kind === "change") {
    const error = validateChange(data);

    if (error) {
      const oversized = error === "Project context is too large.";

      return respond(
        {
          ok: false,
          code: oversized ? "context_too_large" : "bad_input",
          message: error,
        },
        oversized ? 413 : 400,
      );
    }
  } else if (data.source.kind === "reply") {
    const error = validateReply(data);

    if (error) {
      const oversized = error === "Project context is too large.";

      return respond(
        {
          ok: false,
          code: oversized ? "context_too_large" : "bad_input",
          message: error,
        },
        oversized ? 413 : 400,
      );
    }
  } else {
    return respond(
      {
        ok: false,
        code: "bad_input",
        message: "Unsupported source type.",
      },
      400,
    );
  }

  try {
    const result =
      data.source.kind === "change"
        ? await analyseChange(data)
        : data.source.kind === "reply"
        ? await analyseReply(data)
        : await analyseInitialRequest(data.source);

    return respond({ ok: true, result });
  } catch (error) {
    // Log only a numeric status, never the API key or client text.
    const status =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof error.status === "number"
        ? error.status
        : undefined;

        if (process.env.NODE_ENV === "development") {
      let details =
        error instanceof Error ? error.message : "Unknown error";

      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey) {
        details = details.split(apiKey).join("[REDACTED]");
      }

      details = details.replace(/AIza[\w-]+/g, "[REDACTED]");

      console.error("Analysis failed", {
        model: process.env.GEMINI_MODEL,
        status: status ?? "unavailable",
        details: details.slice(0, 2000),
      });
    }

    if (status === 429) {
      return respond(
        {
          ok: false,
          code: "rate_limited",
          message: "The AI service limit was reached. Please try later.",
        },
        429,
      );
    }

    return respond(
      {
        ok: false,
        code: "ai_failed",
        message:
          "We could not analyse your message right now. Please try again in a moment.",
      },
      502,
    );
  }
}


