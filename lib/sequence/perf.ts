/** Rolling-window percentile meter (TECHNICAL_ARCHITECTURE §4.7). */
export class RollingMeter {
  private samples: { t: number; v: number }[] = [];
  constructor(private windowMs = 2000) {}

  push(v: number, now = performance.now()): void {
    this.samples.push({ t: now, v });
    this.trim(now);
  }

  private trim(now: number): void {
    const cut = now - this.windowMs;
    let i = 0;
    while (i < this.samples.length && this.samples[i]!.t < cut) i++;
    if (i) this.samples.splice(0, i);
  }

  clear(): void {
    this.samples.length = 0;
  }

  count(now = performance.now()): number {
    this.trim(now);
    return this.samples.length;
  }

  percentile(p: number, now = performance.now()): number {
    this.trim(now);
    if (!this.samples.length) return 0;
    const sorted = this.samples.map((s) => s.v).sort((a, b) => a - b);
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
    return sorted[idx]!;
  }
}

/**
 * Tier A → B rule (FIX-3, docs/PERFORMANCE_PLAN.md §8):
 * - a scroll frame is "bad" when its rAF interval exceeds PERF_FRAME_BAD_FACTOR × the idle rAF
 *   baseline (not a fixed 33 ms: a 30 Hz Low Power Mode screen ticks every 33.3 ms by design);
 * - the baseline is the p25 of rAF intervals while NOT scrolling, clamped to
 *   [PERF_BASELINE_MIN_MS, PERF_BASELINE_MAX_MS] — floored at 60 Hz so a 120 Hz screen that drops
 *   to a steady 60 Hz is not degraded;
 * - a 2 s window is bad when p75 frame interval > limit or p75 decode > PERF_DECODE_P75_LIMIT_MS;
 * - downgrade only after PERF_BAD_WINDOWS consecutive bad windows; nothing is measured while
 *   document.visibilityState !== "visible";
 * - a runtime downgrade is undone after PERF_RECOVER_WINDOWS consecutive clearly-good windows
 *   (≈10 s of scrolling), at most PERF_MAX_RECOVERIES times per session.
 */
export const PERF_FRAME_BAD_FACTOR = 1.9;
export const PERF_BASELINE_MIN_MS = 1000 / 60;
export const PERF_BASELINE_MAX_MS = 50;
export const PERF_BASELINE_MIN_SAMPLES = 10;
export const PERF_DECODE_P75_LIMIT_MS = 40;
export const PERF_MIN_SAMPLES = 30;
export const PERF_WINDOW_MS = 2000;
export const PERF_BAD_WINDOWS = 2;
export const PERF_RECOVER_WINDOWS = 5;
/** recovery thresholds = limits × these margins (hysteresis against A ↔ B flapping) */
export const PERF_RECOVER_FRAME_MARGIN = 0.75;
export const PERF_RECOVER_DECODE_MARGIN = 0.85;
export const PERF_MAX_RECOVERIES = 1;
