const RETRYABLE_STATUSES = [502, 503, 504];
const MAX_ATTEMPTS = 3;
const TOTAL_TIMEOUT = 45_000;

export async function withGeminiRetry<T>(
  operation: (timeout: number) => Promise<T>,
): Promise<T> {
  const deadline = Date.now() + TOTAL_TIMEOUT;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const remaining = deadline - Date.now();

    if (remaining <= 0) {
      throw new Error("Analysis timed out");
    }

    try {
      return await operation(remaining);
    } catch (error) {
      const status =
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        typeof error.status === "number"
          ? error.status
          : undefined;

      if (
        status === undefined ||
        !RETRYABLE_STATUSES.includes(status) ||
        attempt === MAX_ATTEMPTS - 1
      ) {
        throw error;
      }

      const delay = 1000 * 2 ** attempt;

      if (Date.now() + delay >= deadline) {
        throw error;
      }

      if (process.env.NODE_ENV === "development") {
        console.warn("Retrying Gemini analysis", {
          status,
          nextAttempt: attempt + 2,
        });
      }

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw new Error("Analysis could not be completed");
}
