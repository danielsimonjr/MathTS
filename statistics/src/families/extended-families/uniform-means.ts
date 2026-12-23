import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { defineContinuousFamily } from '../parametric-families/family-helper.js';
import { finiteArg, integerArg } from './law-helpers.js';

/** Largest number of uniform terms: one evaluation costs `O(n^2)`. */
const MAX_TERMS = 1000;

/**
 * Cardinal B-splines `M_n(x + j)`, `j = 0, ..., n - 1`, for `0 <= x < 1`. `M_n` is the density of the
 * sum of `n` standard uniform variates. Every term of the recurrence is non-negative, so each value
 * keeps its relative accuracy: also in the far tails, where the alternating sum fails.
 */
export function uniformSumSplines(n: number, x: f64): Float64Array {
  const m = new Float64Array(n);
  m[0] = 1;
  for (let k = 2; k <= n; k++) {
    for (let j = k - 1; j >= 0; j--) {
      const y = x + j;
      const right = j < k - 1 ? y * m[j] : 0;
      const left = j > 0 ? (k - y) * m[j - 1] : 0;
      m[j] = (right + left) / (k - 1);
    }
  }
  return m;
}

/** Density of the sum of `n` standard uniform variates at `0 < s < n`. */
export function uniformSumDensity(n: number, s: f64): f64 {
  const j = Math.min(n - 1, Math.floor(s));
  return uniformSumSplines(n, s - j)[j];
}

/** Distribution function of the sum of `n` standard uniform variates at `0 < s < n`. */
export function uniformSumLower(n: number, s: f64): f64 {
  const j = Math.min(n - 1, Math.floor(s));
  const splines = uniformSumSplines(n + 1, s - j);
  let sum = 0;
  for (let i = 0; i <= j; i++) sum += splines[i];
  return sum;
}

/**
 * Create a Bates distribution: the mean of `n` independent uniform variates on `[a, b]`.
 *
 * Wolfram: `BatesDistribution[n]` and `BatesDistribution[n, {a, b}]`.
 *
 * @param n - Number of terms, an integer from 1 to 1000
 * @param a - Lower end (default 0)
 * @param b - Upper end > a (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * batesDist(2).pdf(0.5); // 2 (the triangular law)
 * ```
 */
export function batesDist(n: number, a: number = 0, b: number = 1): Distribution {
  const fn = 'batesDist';
  _noIgnoredOptions(fn, arguments, 3);
  n = integerArg(fn, 'n', n, 1, MAX_TERMS);
  a = finiteArg(fn, 'a', a);
  b = finiteArg(fn, 'b', b);
  if (!(b > a)) throw new RangeError(`${fn}: b must be above a`);
  const pdf = (x: f64): f64 => n * uniformSumDensity(n, n * x);
  const cdf = (x: f64): f64 => uniformSumLower(n, n * x);
  // The lower half is evaluated on its own side, and the law is symmetric.
  const variance = 1 / (12 * n);
  return defineContinuousFamily(
    {
      support: [0, 1],
      logpdf: (x) => Math.log(pdf(x)),
      pdf,
      cdf,
      sf: (x) => cdf(1 - x),
      ...(n === 1 ? { quantile: (p: f64) => p, isf: (q: f64) => 1 - q } : {}),
      mean: 0.5,
      variance,
      skewness: 0,
      kurtosis: -1.2 / n,
      mode: 0.5,
      draw: (rng) => {
        let sum = 0;
        for (let i = 0; i < n; i++) sum += rng();
        return sum / n;
      },
    },
    a,
    b - a
  );
}
