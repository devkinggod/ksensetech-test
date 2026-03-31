export interface RetryOptions {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
}

export class RetryableError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "RetryableError";
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function jitter(ms: number): number {
  const factor = 0.2; // +/- 20%
  const delta = ms * factor;
  const rand = (Math.random() * 2 - 1) * delta;
  return Math.max(0, Math.round(ms + rand));
}

export function parseRetryAfterMs(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.round(seconds * 1000);
  const date = Date.parse(value);
  if (Number.isFinite(date)) {
    const diff = date - Date.now();
    if (diff > 0) return diff;
  }
  return undefined;
}

export async function withRetry<T>(fn: (attempt: number) => Promise<T>, options: RetryOptions): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= options.maxAttempts; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastError = err;

      const isRetryable =
        err instanceof RetryableError ||
        (err instanceof Error && /fetch failed|ECONNRESET|ETIMEDOUT|EAI_AGAIN/i.test(err.message));

      if (!isRetryable || attempt === options.maxAttempts) break;

      const retryAfterMs = err instanceof RetryableError ? err.retryAfterMs : undefined;
      const backoff = Math.min(options.maxDelayMs, options.baseDelayMs * 2 ** (attempt - 1));
      const delay = jitter(retryAfterMs ?? backoff);
      await sleep(delay);
    }
  }

  if (lastError instanceof Error) throw lastError;
  throw new Error("Retry failed");
}

