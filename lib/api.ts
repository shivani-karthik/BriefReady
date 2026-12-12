import { z } from "zod";
import{
  AnalyseRequestSchema,
  FindingSchema,
  type AnalyseRequest,
  type AnalyseResponse,
}from "./contract";

const ResultSchema=z.object({
  mode: z.enum(["ai", "rules-only"]),
  findings: z.array(FindingSchema),
  rejected: z.array(
    z.object({
      entry: z.unknown(),
      reason: z.string(),
    }),
  ),
});

const ResponseSchema=z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    result: ResultSchema,
  }),
  z.object({
    ok: z.literal(false),
    code: z.enum([
      "bad_input",
      "rate_limited",
      "ai_failed",
      "context_too_large",
    ]),
    message:z.string(),
    fallback:ResultSchema.optional(),
  }),
]);

export async function analyse(
  request: AnalyseRequest,
): Promise<AnalyseResponse> {
  const checked = AnalyseRequestSchema.safeParse(request);

  if (!checked.success) {
    return {
      ok:false,
      code:"bad_input",
      message:"Please check the request before trying again.",
    };
  }

  try {
    const response = await fetch("/api/analyse", {
      method:"POST",
      headers:{ "Content-Type": "application/json" },
      body: JSON.stringify(checked.data),
      signal:AbortSignal.timeout(60_000),
    });

        const body: unknown = await response.json().catch(() => null);
    const parsed = ResponseSchema.safeParse(body);

    // Vercel may return HTML or an empty body when blocking requests.
    if (response.status === 429) {
      if (
        parsed.success &&
        !parsed.data.ok &&
        parsed.data.code === "rate_limited"
      ) {
        return parsed.data;
      }

      return {
        ok: false,
        code: "rate_limited",
        message: "Too many requests. Please wait a minute before trying again.",
      };
    }

    if(!parsed.success){
      throw new Error("Invalid server response");
    }

    // An HTTP failure must never be treated as a successful analysis.
    if (!response.ok && parsed.data.ok) {
      throw new Error("Unexpected success response");
    }

    return parsed.data;
  } catch{
    return{
      ok:false,
      code:"ai_failed",
      message:"Analysis could not be completed. Please try again.",
    };
  }
}