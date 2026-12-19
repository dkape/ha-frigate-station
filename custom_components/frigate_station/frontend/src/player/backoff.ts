/**
 * Compute truncated exponential backoff delay with Full Jitter:
 * delay in [0, min(capMs, baseMs * 2^attempt)].
 */
export function computeBackoffDelayMs(
  attempt: number,
  rng: () => number = Math.random,
  baseMs = 1000,
  capMs = 30_000,
): number {
  const safeAttempt = Number.isFinite(attempt) ? Math.max(0, Math.floor(attempt)) : 0;
  const safeBase = Number.isFinite(baseMs) && baseMs > 0 ? baseMs : 1000;
  const safeCap = Number.isFinite(capMs) && capMs >= safeBase ? capMs : 30_000;
  const exp = Math.min(safeCap, safeBase * Math.pow(2, safeAttempt));
  const randomSample = rng();
  const clampedRng = Number.isFinite(randomSample)
    ? Math.max(0, Math.min(1, randomSample))
    : 0.5;
  return Math.round(clampedRng * exp);
}

/** Manages scheduled reconnect timers and exponential attempt counters. */
export class BackoffScheduler {
  private attempt = 0;
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private readonly rng: () => number;
  private readonly baseMs: number;
  private readonly capMs: number;

  constructor(
    opts: {
      rng?: () => number;
      baseMs?: number;
      capMs?: number;
    } = {},
  ) {
    this.rng = opts.rng ?? Math.random;
    this.baseMs = opts.baseMs ?? 1000;
    this.capMs = opts.capMs ?? 30_000;
  }

  getAttempt(): number {
    return this.attempt;
  }

  schedule(callback: () => void): { attempt: number; delayMs: number } {
    this.cancel();
    const currentAttempt = this.attempt;
    const delayMs = computeBackoffDelayMs(
      currentAttempt,
      this.rng,
      this.baseMs,
      this.capMs,
    );
    this.attempt += 1;
    this.timerId = setTimeout(() => {
      this.timerId = null;
      callback();
    }, delayMs);
    return { attempt: currentAttempt, delayMs };
  }

  cancel(): void {
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  reset(): void {
    this.cancel();
    this.attempt = 0;
  }
}
