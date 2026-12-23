import { binomialDist } from '../families/binomial.js';
import { chiSquaredDist } from '../families/chi-squared.js';
import { normalIsfStd, normalSfStd } from '../families/family-core/tail-math.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { logNoncentralT } from '../families/shape-families/noncentral-kernels.js';
import { tDist } from '../families/student-t.js';
import { readTail, type TestTail } from '../matlab-procedures/location-scale-tests.js';

/** Test of {@link sampsizepwr}. */
export type SampleSizeTest = 'z' | 't' | 't2' | 'var' | 'p';

/** Options of {@link sampsizepwr}. */
export interface SampsizepwrOptions {
  /** Significance level (default 0.05). */
  alpha?: number;
  /** Alternative (default `'both'`). */
  tail?: TestTail;
  /** `'t2'`: size of the second sample over the size of the first, at least 1 (default 1). */
  ratio?: number;
}

type Power = (p1: number, n: number) => number;

/** Largest size that is tried. */
const MAX_SIZE = 1e9;

function tPower(t: { nc: number; df: number }, alpha: number, tail: TestTail): number {
  const { nc, df } = t;
  const right = (level: number): number =>
    Math.exp(logNoncentralT('sf', tDist(df).isf(level), df, nc));
  const left = (level: number): number =>
    Math.exp(logNoncentralT('cdf', -tDist(df).isf(level), df, nc));
  if (tail === 'both') return left(alpha / 2) + right(alpha / 2);
  return tail === 'right' ? right(alpha) : left(alpha);
}

/** Power of the exact binomial test; its critical region has at most `alpha/2` below. */
function binomialPower(p0: number, p1: number, n: number, alpha: number, tail: TestTail): number {
  const under = binomialDist(n, p0);
  const real = binomialDist(n, p1);
  let power = 0;
  let spent = 0;
  if (tail !== 'right') {
    const level = tail === 'both' ? alpha / 2 : alpha;
    // Largest c with P(X <= c) <= level.
    let c = under.quantile(level);
    if (under.cdf(c) > level) c--;
    if (c >= 0) {
      spent = under.cdf(c);
      power += real.cdf(c);
    }
  }
  if (tail !== 'left') {
    // Smallest u with P(X > u) <= what is left of alpha.
    power += real.sf(under.isf(alpha - spent));
  }
  return power;
}

function makePower(
  test: SampleSizeTest,
  p0: readonly number[],
  alpha: number,
  tail: TestTail,
  ratio: number
): Power {
  const [center, sigma] = p0;
  switch (test) {
    case 'z':
      return (p1, n) => {
        const shift = ((p1 - center) * Math.sqrt(n)) / sigma;
        const z = normalIsfStd(tail === 'both' ? alpha / 2 : alpha);
        return (
          (tail === 'left' ? 0 : normalSfStd(z - shift)) +
          (tail === 'right' ? 0 : normalSfStd(z + shift))
        );
      };
    case 't':
      return (p1, n) =>
        tPower({ nc: ((p1 - center) * Math.sqrt(n)) / sigma, df: n - 1 }, alpha, tail);
    case 't2':
      return (p1, n) => {
        const second = Math.ceil(ratio * n - 1e-9);
        const nc = (p1 - center) / (sigma * Math.sqrt(1 / n + 1 / second));
        return tPower({ nc, df: n + second - 2 }, alpha, tail);
      };
    case 'var':
      return (p1, n) => {
        const law = chiSquaredDist(n - 1);
        const level = tail === 'both' ? alpha / 2 : alpha;
        const scale = center / p1;
        return (
          (tail === 'left' ? 0 : law.sf(law.isf(level) * scale)) +
          (tail === 'right' ? 0 : law.cdf(law.quantile(level) * scale))
        );
      };
    case 'p':
      return (p1, n) => binomialPower(center, p1, n, alpha, tail);
  }
}

/** Smallest size with at least the wanted power. */
function solveSize(test: SampleSizeTest, power: Power, p1: number, wanted: number): number {
  const least = test === 'z' || test === 'p' ? 1 : 2;
  const enough = (n: number): boolean => power(p1, n) >= wanted;
  let hi = least;
  while (!enough(hi)) {
    hi *= 2;
    if (hi > MAX_SIZE) throw new RangeError('sampsizepwr: the size is larger than 1e9');
  }
  let lo = Math.max(least - 1, hi / 2);
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (enough(mid)) hi = mid;
    else lo = mid;
  }
  if (test !== 'p') return hi;
  // The power of the binomial test is a saw tooth in n: find the first size that has enough.
  for (let n = hi > 5000 ? Math.floor(0.8 * hi) : 1; n < hi; n++) {
    if (enough(n)) return n;
  }
  return hi;
}

/** Alternative value, on the side of the tail (`'both'`: above), with the wanted power. */
function solveAlternative(
  test: SampleSizeTest,
  power: Power,
  p0: readonly number[],
  n: number,
  tail: TestTail,
  wanted: number
): number {
  const [center, sigma] = p0;
  const sign = tail === 'left' ? -1 : 1;
  const bound =
    test === 'p' ? (sign < 0 ? 0 : 1) : test === 'var' && sign < 0 ? 0 : sign * Infinity;
  const at = (u: number): number => {
    if (bound === 0) return center * (1 - u / (1 + u));
    if (bound === 1) return center + (1 - center) * (u / (1 + u));
    return test === 'var' ? center * (1 + u) : center + sign * sigma * u;
  };
  let hi = 1 / Math.sqrt(n);
  while (power(at(hi), n) < wanted) {
    hi *= 2;
    if (hi > 1e15) return NaN;
  }
  let lo = 0;
  for (let i = 0; i < 200 && hi - lo > 1e-15 * hi; i++) {
    const mid = (lo + hi) / 2;
    if (power(at(mid), n) < wanted) lo = mid;
    else hi = mid;
  }
  return at(hi);
}

/**
 * Sample size, power or alternative of a test (MATLAB `sampsizepwr`). Give two of `p1`, `power`
 * and `n`; the function returns the one that is `null` or absent. When only `p1` is given, the
 * result is the size for a power of 0.9.
 *
 * | test    | `p0`          | `p1`        | test                                    |
 * | ------- | ------------- | ----------- | --------------------------------------- |
 * | `'z'`   | `[mu, sigma]` | mean        | mean, known standard deviation          |
 * | `'t'`   | `[mu, sigma]` | mean        | mean                                    |
 * | `'t2'`  | `[mu, sigma]` | second mean | two samples, pooled variance            |
 * | `'var'` | variance      | variance    | variance (chi-square)                   |
 * | `'p'`   | proportion    | proportion  | proportion (exact binomial)             |
 *
 * A size is the smallest integer whose power is large enough; the second sample of `'t2'` has
 * `ceil(ratio n)` values. The power of the binomial test is not monotone in `n`: sizes above 5000
 * are searched only down to 80 % of a sufficient size. An alternative for `tail: 'both'` is the
 * one above `p0`; NaN means that no proportion gives the power.
 *
 * @param test - Kind of test
 * @param p0 - Parameters under the null hypothesis
 * @param p1 - Parameter under the alternative
 * @param power - Wanted power in `(alpha, 1)`
 * @param n - Sample size
 * @param options - `alpha`, `tail`, `ratio`
 *
 * @example
 * ```ts
 * sampsizepwr('t', [100, 5], 102, 0.8); // 52
 * sampsizepwr('t', [100, 5], 102, null, 52); // 0.8077...
 * ```
 */
export function sampsizepwr(
  test: SampleSizeTest,
  p0: number | readonly number[],
  p1?: number | null,
  power?: number | null,
  n?: number | null,
  options: SampsizepwrOptions = {}
): number {
  const fn = 'sampsizepwr';
  assertOptions(fn, options, ['alpha', 'tail', 'ratio']);
  const { alpha = 0.05, ratio = 1 } = options;
  const tail = readTail(fn, options.tail);
  if (!['z', 't', 't2', 'var', 'p'].includes(test)) {
    throw new TypeError(`${fn}: test must be 'z', 't', 't2', 'var' or 'p'`);
  }
  const null0 = typeof p0 === 'number' ? [p0] : Array.from(p0);
  const count = test === 'var' || test === 'p' ? 1 : 2;
  if (null0.length !== count || !null0.every((v) => typeof v === 'number')) {
    throw new TypeError(`${fn}: p0 must hold ${count} number${count > 1 ? 's' : ''} for '${test}'`);
  }
  for (const v of [p1, power, n, alpha, ratio]) {
    if (v !== undefined && v !== null && typeof v !== 'number') {
      throw new TypeError(`${fn}: p1, power, n, alpha and ratio must be numbers`);
    }
  }
  if (!null0.every(Number.isFinite) || (count === 2 && !(null0[1] > 0))) {
    throw new RangeError(`${fn}: p0 must be finite, with a positive sigma`);
  }
  const [low, high] =
    test === 'p' ? [0, 1] : test === 'var' ? [0, Infinity] : [-Infinity, Infinity];
  const allowed = (v: number): boolean => v > low && v < high;
  if (!allowed(null0[0])) throw new RangeError(`${fn}: p0 is out of range`);
  if (!(alpha > 0 && alpha < 1)) throw new RangeError(`${fn}: alpha must be in (0, 1)`);
  if (!(ratio >= 1) || ratio === Infinity) throw new RangeError(`${fn}: ratio must be at least 1`);
  if (options.ratio !== undefined && test !== 't2') {
    throw new TypeError(`${fn}: ratio is for the test 't2'`);
  }
  const has = (v: number | null | undefined): v is number => v !== undefined && v !== null;
  const wanted = has(power) ? power : has(p1) && !has(n) ? 0.9 : undefined;
  if ([has(p1), wanted !== undefined, has(n)].filter(Boolean).length !== 2) {
    throw new TypeError(`${fn}: give exactly two of p1, power and n`);
  }
  if (has(p1) && !allowed(p1)) throw new RangeError(`${fn}: p1 is out of range`);
  if (wanted !== undefined && !(wanted > alpha && wanted < 1)) {
    throw new RangeError(`${fn}: power must be in (alpha, 1)`);
  }
  if (has(n) && !(Number.isInteger(n) && n >= (test === 'z' || test === 'p' ? 1 : 2))) {
    throw new RangeError(`${fn}: n must be an integer that is large enough for the test`);
  }
  const at = makePower(test, null0, alpha, tail, ratio);
  if (has(n)) {
    return has(p1) ? at(p1, n) : solveAlternative(test, at, null0, n, tail, wanted ?? NaN);
  }
  const alternative = p1 ?? NaN;
  if (
    alternative === null0[0] ||
    (tail === 'right' && alternative < null0[0]) ||
    (tail === 'left' && alternative > null0[0])
  ) {
    throw new RangeError(`${fn}: p1 must be on the side of the alternative hypothesis`);
  }
  return solveSize(test, at, alternative, wanted ?? NaN);
}
