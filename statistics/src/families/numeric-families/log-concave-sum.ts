import { type f64 } from '../types.js';

/** Log drop below the peak at which a term is treated as zero. */
const CUTOFF = 42;

/**
 * `ln` of the integral of `exp(logf)` over the real line for an analytic log-concave integrand, by
 * the trapezoidal rule, whose error falls exponentially with the step for such a function.
 *
 * The step is `0.4` of the width at the peak (from the curvature of `logf`), at most `maxStep`.
 * It needs about five times fewer evaluations than an adaptive rule, which matters for a nested
 * integral.
 *
 * @param logf - Log integrand; it can be `-Infinity`
 * @param guess - A point where `logf` is finite, near the peak
 * @param maxStep - Largest step
 */
export function logConcaveIntegral(logf: (x: f64) => f64, guess: f64, maxStep: f64): f64 {
  let peak = guess;
  let top = logf(peak);
  if (Number.isNaN(top)) return NaN;
  // Climb by steps that shrink; the peak is needed only to a fraction of the width.
  for (let h = 1; h > 0.01; h /= 4) {
    for (const dir of [1, -1]) {
      for (let i = 0; i < 100_000; i++) {
        const v = logf(peak + dir * h);
        if (!(v > top)) break;
        peak += dir * h;
        top = v;
      }
    }
  }
  if (top === -Infinity) return -Infinity;
  const d = 0.05;
  const curvature = (2 * top - logf(peak + d) - logf(peak - d)) / (d * d);
  const h = curvature > 0 ? Math.min(maxStep, 0.4 / Math.sqrt(curvature)) : maxStep;
  let total = 1;
  for (const dir of [1, -1]) {
    for (let i = 1; i < 100_000; i++) {
      const v = logf(peak + dir * i * h) - top;
      if (!(v > -CUTOFF)) break;
      total += Math.exp(v);
    }
  }
  return top + Math.log(h * total);
}
