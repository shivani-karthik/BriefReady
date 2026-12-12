import { afterEach, describe, expect, it, vi } from "vitest";
import { analyse } from "../lib/api";
import type { AnalyseRequest } from "../lib/contract";

const request: AnalyseRequest = {
  source: {
    id: "request-1",
    kind: "request",
    text: "Build a bakery website.",
  },
  context: {
    sources: [],
    activeFindings: [],
    questions: [],
  },
  answeredQuestionIds: [],
};

function mockResponse(body: unknown, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("analyse API client", () => {
  it("posts the request and returns a valid result", async () => {
    const response = {
      ok: true,
      result: {
        mode: "ai",
        findings: [],
        rejected: [],
      },
    };

    const fetchMock = mockResponse(response);

    expect(await analyse(request)).toEqual(response);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/analyse",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      }),
    );
  });

  it("rejects empty input without calling the server", async () => {
    const fetchMock = mockResponse({});

    const result = await analyse({
      ...request,
      source: { ...request.source, text: "   " },
    });

    expect(result).toMatchObject({
      ok: false,
      code: "bad_input",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("preserves a structured server error", async () => {
    const response = {
      ok: false,
      code: "rate_limited",
      message: "Please wait before trying again.",
    };

    mockResponse(response, 429);

    expect(await analyse(request)).toEqual(response);
  });

  it("rejects malformed findings", async () => {
    mockResponse({
      ok: true,
      result: {
        mode: "ai",
        findings: [{ description: "Unsupported result" }],
        rejected: [],
      },
    });

    expect(await analyse(request)).toMatchObject({
      ok: false,
      code: "ai_failed",
    });
  });

  it("handles a network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Network error")),
    );

    expect(await analyse(request)).toMatchObject({
      ok: false,
      code: "ai_failed",
    });
  });

  it("rejects a success body sent with an HTTP error", async () => {
    mockResponse(
      {
        ok: true,
        result: { mode: "ai", findings: [], rejected: [] },
      },
      500,
    );

    expect(await analyse(request)).toMatchObject({
      ok: false,
      code: "ai_failed",
    });
  });
});
it.each(["<html>Too many requests</html>", ""])(
  "handles a firewall 429 response with body %j",
  async (body) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(body, {
          status: 429,
          headers: { "Content-Type": "text/html" },
        }),
      ),
    );

    expect(await analyse(request)).toEqual({
      ok: false,
      code: "rate_limited",
      message: "Too many requests. Please wait a minute before trying again.",
    });
  },
);