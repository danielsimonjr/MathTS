/**
 * Accurate log masses and tails of integer-valued laws with an infinite support (#1679).
 *
 * @packageDocumentation
 */
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type f64 } from '../types.js';
import { logUnimodalIntegral } from '../shape-families/unimodal-integral.js';
import { bernoulliOverFactorial } from './law-helpers.js';

/** Bernoulli terms of Stirling's series: `log Gamma(z) - ((z - 1/2) log z - z + log sqrt(2 pi))`. */
export function stirlingCorrection(z: f64): f64 {
  const w = 1 / (z * z);
  return (
    (1 / 12 -
      w * (1 / 360 - w * (1 / 1260 - w * (1 / 1680 - w * (1 / 1188 - (w * 691) / 360360))))) /
    z
  );
}

/** `log(Gamma(z + a) / Gamma(z))` for `z > 0`, `z + a > 0`, without cancellation for a large `z`. */
export function logGammaShift(z: f64, a: f64): f64 {
  if (a === 0) return 0;
  if (a < 0) return -logGammaShift(z + a, -a);
  if (z < 16) return _lgamma(z + a) - _lgamma(z);
  return (
    a * Math.log(z) +
    (z + a - 0.5) * Math.log1p(a / z) -
    a +
    stirlingCorrection(z + a) -
    stirlingCorrection(z)
  );
}

/** The two tails of an integer-valued law on `lo, lo + 1, ...`. */
export interface LatticeTails {
  cdf: (k: number) => f64;
  sf: (k: number) => f64;
  logsf: (k: number) => f64;
}

/** Number of masses that are summed one by one. */
const TABLE = 4096;

/**
 * Tails of a law on `lo, lo + 1, ...` from its log mass function, which must be unimodal and defined
 * for real arguments from `lo + 4000` on. The first masses are summed; the sum over the rest is an
 * integral between half-integers with the end correction of the midpoint rule, whose error is below
 * 1e-13 relative there, because the log mass is almost linear over a unit step.
 *
 * @param logpmf - Log mass
 * @param lo - First integer of the support
 * @param mode - A point near the largest mass
 */
export function latticeTails(
  logpmf: (k: f64) => f64,
  lo: number,
  mode: f64
): LatticeTails & { entropy: () => f64 } {
  const first = lo + TABLE;
  /**
   * The end correction at the half-integer `x`, `delta/24 - 7 delta^3/5760 + ...`, as a factor of
   * the mass `f(x)`.
   */
  const endTerm = (x: f64): f64 => {
    const delta = logpmf(x - 0.5) - logpmf(x + 0.5);
    if (Math.abs(delta) > 1) return 0.5 / Math.sinh(delta / 2) - 1 / delta;
    let term = 0;
    let power = delta;
    // (delta/2) / sinh(delta/2) - 1 over delta, with the numbers B_2k (1 - 2^(1-2k)) / (2k)!.
    for (let k = 1; k <= 8; k++) {
      term -= bernoulliOverFactorial(k) * (1 - 2 ** (1 - 2 * k)) * power;
      power *= delta * delta;
    }
    return term;
  };
  /** `log` of the integral of `exp(log f)`, in `ln x`, where a tail `x^(-1 - a)` is exponential. */
  const integral = (logf: (x: f64) => f64, from: f64, to: f64): f64 => {
    const guess = Math.min(Math.max(mode, from), to);
    const slope = Math.abs(logf(guess + 0.5) - logf(guess - 0.5)) * guess;
    const step = Math.min(0.25, Math.max(1 / guess, 1 / Math.max(slope, 1e-300)));
    // Beyond e^600 the logarithm of a tail that is still relevant is a line in ln x.
    const g = (t: f64): f64 =>
      t <= 600 ? logf(Math.exp(t)) + t : g(600) + (g(600) - g(599)) * (t - 600);
    return logUnimodalIntegral(g, Math.log(from), Math.log(to), Math.log(guess), step);
  };
  /** `log P(X > k)` for `k >= first - 1`. */
  const farUpper = (k: number): f64 => {
    const start = k + 0.5;
    const log = integral(logpmf, start, Infinity);
    return log + Math.log1p(endTerm(start) * Math.exp(logpmf(start) - log));
  };
  let table: { lower: Float64Array; upper: Float64Array; rest: f64 } | undefined;
  const tabulate = (): { lower: Float64Array; upper: Float64Array; rest: f64 } => {
    if (table) return table;
    const lower = new Float64Array(TABLE);
    const upper = new Float64Array(TABLE);
    const rest = Math.exp(farUpper(first - 1));
    const mass = new Float64Array(TABLE);
    for (let i = 0; i < TABLE; i++) mass[i] = Math.exp(logpmf(lo + i));
    let sum = 0;
    for (let i = 0; i < TABLE; i++) lower[i] = sum += mass[i];
    sum = rest;
    for (let i = TABLE - 1; i >= 0; i--) {
      upper[i] = sum;
      sum += mass[i];
    }
    table = { lower, upper, rest };
    return table;
  };
  const sf = (k: number): f64 => (k < first ? tabulate().upper[k - lo] : Math.exp(farUpper(k)));
  /** `-f ln f` at a real point, and its logarithm. */
  const surprise = (x: f64): f64 => -logpmf(x) * Math.exp(logpmf(x));
  const logSurprise = (x: f64): f64 => logpmf(x) + Math.log(-logpmf(x));
  return {
    entropy: () => {
      let sum = 0;
      for (let i = 0; i < TABLE; i++) {
        const log = logpmf(lo + i);
        if (log > -Infinity) sum -= log * Math.exp(log);
      }
      if (tabulate().rest === 0) return sum;
      const far = integral(logSurprise, first - 0.5, Infinity);
      return sum + Math.exp(far) + (surprise(first) - surprise(first - 1)) / 24;
    },
    sf,
    logsf: (k) => (k < first ? Math.log(tabulate().upper[k - lo]) : farUpper(k)),
    cdf: (k) => {
      const t = tabulate();
      if (k < first) return t.lower[k - lo];
      const q = sf(k);
      if (q < 0.5) return 1 - q;
      const [from, to] = [first - 0.5, k + 0.5];
      const ends = [to, from].map((x) => endTerm(x) * Math.exp(logpmf(x)));
      return t.lower[TABLE - 1] + Math.exp(integral(logpmf, from, to)) - ends[0] + ends[1];
    },
  };
}

/** A law on finitely many integers, tabulated. */
export interface FiniteTable extends LatticeTails {
  logpmf: (k: number) => f64;
  mean: f64;
  variance: f64;
  skewness: f64;
  kurtosis: f64;
}

/**
 * Tabulate the law with the log weights `logWeight[i]` at the integers `lo + i`. The masses are
 * normalized, and the moments are sums around the mean.
 */
export function finiteTable(lo: number, logWeight: Float64Array): FiniteTable {
  const n = logWeight.length;
  const top = logWeight.reduce((a, b) => Math.max(a, b), -Infinity);
  let total = 0;
  for (let i = 0; i < n; i++) total += Math.exp(logWeight[i] - top);
  const logTotal = Math.log(total) + top;
  const mass = logWeight.map((w) => Math.exp(w - logTotal));
  const lower = new Float64Array(n);
  const upper = new Float64Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) lower[i] = sum += mass[i];
  sum = 0;
  for (let i = n - 1; i >= 0; i--) {
    upper[i] = sum;
    sum += mass[i];
  }
  const expect = (g: (k: number) => f64): f64 => {
    let acc = 0;
    for (let i = 0; i < n; i++) acc += g(lo + i) * mass[i];
    return acc;
  };
  const mean = expect((k) => k);
  const variance = expect((k) => (k - mean) ** 2);
  return {
    logpmf: (k) => logWeight[k - lo] - logTotal,
    cdf: (k) => lower[k - lo],
    sf: (k) => upper[k - lo],
    logsf: (k) => Math.log(upper[k - lo]),
    mean,
    variance,
    skewness: expect((k) => (k - mean) ** 3) / variance ** 1.5,
    kurtosis: expect((k) => (k - mean) ** 4) / variance ** 2 - 3,
  };
}
