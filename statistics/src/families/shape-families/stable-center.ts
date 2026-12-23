import { type f64 } from '../types.js';

/** Step of the trapezoidal rule in the transformed variable. */
const STEP = 0.02;
/** Largest `|x|` for which the rule resolves the oscillation of the integrand. */
const REACH = 8;
/** Smallest density for which the absolute error of 1e-16 is a relative one of 1e-13. */
const SMALLEST = 1e-3;

/**
 * Fast log density of the standard `S0` stable law near its center, for `alpha >= 1.2`.
 *
 * It is the inversion integral of the characteristic function,
 * `1/pi int_0^inf exp(-t^alpha) cos(x t + b (t - t^alpha)) dt` with `b = beta tan(pi alpha / 2)`,
 * by the trapezoidal rule after the double-exponential map `t = exp(u - exp(-u))`. The nodes do
 * not depend on `x`, so one law computes them once, at the first call. Measured absolute error
 * against the angle integral for `|x| <= 8`: at most 3e-16.
 *
 * @param alpha - Stability index in `[1.2, 2)`
 * @param b - `beta tan(pi alpha / 2)`
 * @returns The log density, or `undefined` where the caller must use the angle integral
 */
export function stableCenter(alpha: f64, b: f64): (x: f64) => f64 | undefined {
  let nodes: { t: f64[]; weight: f64[]; phase: f64[] } | undefined;
  const build = (): { t: f64[]; weight: f64[]; phase: f64[] } => {
    const [t, weight, phase]: [f64[], f64[], f64[]] = [[], [], []];
    // exp(-t^alpha) is below exp(-40) at the upper end; t is below exp(-40) at the lower one.
    const top = Math.log(40) / alpha;
    for (let i = 0; i < 1000; i++) {
      const u = -3.6 + i * STEP;
      const logT = u - Math.exp(-u);
      if (logT > top) break;
      const v = Math.exp(logT);
      t.push(v);
      weight.push((Math.exp(-Math.pow(v, alpha)) * v * (1 + Math.exp(-u)) * STEP) / Math.PI);
      phase.push(-b * v * Math.expm1((alpha - 1) * logT));
    }
    return { t, weight, phase };
  };
  return (x) => {
    if (!(Math.abs(x) <= REACH)) return undefined;
    nodes ??= build();
    const { t, weight, phase } = nodes;
    let sum = 0;
    for (let i = 0; i < t.length; i++) sum += weight[i] * Math.cos(x * t[i] + phase[i]);
    return sum > SMALLEST ? Math.log(sum) : undefined;
  };
}
