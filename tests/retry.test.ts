import { describe, it, expect, vi, afterEach } from "vitest";
import { withGeminiRetry } from "../lib/analysis/retry";

afterEach(() => {
  vi.useRealTimers();
});

describe("Gemini automatic retries", () => {
  it("returns immediately on success", async () => {
    const operation = vi.fn().mockResolvedValue("success");

    expect(await withGeminiRetry(operation)).toBe("success");
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("recovers from a temporary 503 error", async () => {
    vi.useFakeTimers();

    const operation = vi.fn()
      .mockRejectedValueOnce({ status: 503 })
      .mockResolvedValue("success");

    const result = withGeminiRetry(operation);

    await vi.advanceTimersByTimeAsync(1000);

    expect(await result).toBe("success");
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("stops after three attempts", async () => {
    vi.useFakeTimers();

    const operation = vi.fn().mockRejectedValue({ status: 503 });

    const result = expect(
      withGeminiRetry(operation)
    ).rejects.toEqual({ status: 503 });

    await vi.advanceTimersByTimeAsync(3000);
    await result;

    expect(operation).toHaveBeenCalledTimes(3);
  });

  it("does not retry invalid requests", async () => {
    const operation = vi.fn().mockRejectedValue({ status: 400 });

    await expect(withGeminiRetry(operation))
      .rejects.toEqual({ status: 400 });

    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("does not retry quota errors", async () => {
    const operation = vi.fn().mockRejectedValue({ status: 429 });

    await expect(withGeminiRetry(operation))
      .rejects.toEqual({ status: 429 });

    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("reduces the timeout budget after retrying", async () => {
    vi.useFakeTimers();

    const operation = vi.fn()
      .mockRejectedValueOnce({ status: 503 })
      .mockResolvedValue("success");

    const result = withGeminiRetry(operation);

    await vi.advanceTimersByTimeAsync(1000);
    await result;

    expect(operation.mock.calls[0][0]).toBe(45000);
    expect(operation.mock.calls[1][0]).toBe(44000);
  });
});
