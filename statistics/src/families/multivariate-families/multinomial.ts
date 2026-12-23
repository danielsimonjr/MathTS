import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type MultivariateDistribution, type f64 } from '../types.js';
import { binomialDist } from '../binomial.js';
import { vectorSampler } from './vector-sampler.js';

/** The counts of `n` independent trials with `k` outcomes. */
export interface MultinomialDistribution extends MultivariateDistribution {
  /** Number of trials. */
  readonly n: number;
  /** Outcome probabilities (normalized). */
  readonly p: number[];
  /** Probability of the counts `x`; 0 when they do not have the sum `n`. */
  pmf: (x: number[]) => f64;
  /** Logarithm of `pmf`. */
  logpmf: (x: number[]) => f64;
  /** Marginal distribution of the count `i`: Binomial(`n`, `p[i]`). */
  marginal: (i: number) => Distribution;
  /** Synchronous sampling. */
  sampleWith: NonNullable<MultivariateDistribution['sampleWith']>;
}

/** `ln n!`, exact to rounding for small `n`. */
const logFactorial = (n: number): f64 => _lgamma(n + 1);

/** Log probability of the counts `x` for the probabilities `p`, with `n = sum(x)`. */
export function multinomialLogMass(x: readonly number[], p: readonly number[]): f64 {
  let total = 0;
  let value = 0;
  for (let i = 0; i < x.length; i++) {
    if (Number.isNaN(x[i])) return NaN;
    if (!(x[i] >= 0) || !Number.isInteger(x[i])) return -Infinity;
    total += x[i];
    // 0^0 = 1: an impossible outcome that did not occur adds nothing.
    if (x[i] > 0) value += x[i] * Math.log(p[i]) - logFactorial(x[i]);
  }
  return value + logFactorial(total);
}

/** The conditional-binomial draw: each count given the counts before it. */
export function drawMultinomial(n: number, p: readonly number[], uniform: () => number): number[] {
  let left = n;
  let mass = 1;
  return p.map((pi, i) => {
    if (left === 0 || pi === 0) return 0;
    const share = i === p.length - 1 ? 1 : Math.min(1, pi / mass);
    const count = share >= 1 ? left : (binomialDist(left, share).sampleWith?.(uniform) ?? NaN);
    left -= count;
    mass -= pi;
    return count;
  });
}

/** Check outcome probabilities: each in `[0, 1]`, sum 1 to 1e-8; returns them normalized. */
export function outcomeProbabilities(fn: string, p: ArrayLike<number>): number[] {
  if (typeof p !== 'object' || p === null || !('length' in p)) {
    throw new TypeError(`${fn}: p must be an array of numbers`);
  }
  const values = Array.from(p);
  if (values.length === 0) throw new RangeError(`${fn}: p must not be empty`);
  let sum = 0;
  for (const v of values) {
    if (typeof v !== 'number') throw new TypeError(`${fn}: p must hold numbers only`);
    if (!(v >= 0 && v <= 1)) throw new RangeError(`${fn}: every probability must be in [0, 1]`);
    sum += v;
  }
  if (Math.abs(sum - 1) > 1e-8) throw new RangeError(`${fn}: the probabilities must sum to 1`);
  // Dividing by a sum of 1 +- 1 ulp would only add rounding error.
  return Math.abs(sum - 1) <= 1e-15 * values.length ? values : values.map((v) => v / sum);
}

/**
 * Create a multinomial distribution object: the counts of `n` trials with the outcome
 * probabilities `p`. (`multinomial(a, b, ...)` is the coefficient, as in mathjs.)
 *
 * SciPy: `scipy.stats.multinomial(n, p)`; MATLAB: `makedist('Multinomial', ...)` is the case
 * `n = 1`; Wolfram: `MultinomialDistribution[n, p]`.
 *
 * @param n - Number of trials, an integer >= 0
 * @param p - Outcome probabilities, which must sum to 1
 * @returns A {@link MultinomialDistribution}
 *
 * @example
 * ```ts
 * multinomialDist(8, [0.3, 0.2, 0.5]).pmf([1, 3, 4]); // 0.042
 * ```
 */
export function multinomialDist(n: number, p: ArrayLike<number>): MultinomialDistribution {
  const fn = 'multinomialDist';
  if (typeof n !== 'number') throw new TypeError(`${fn}: n must be a number`);
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`${fn}: n must be a non-negative integer`);
  }
  const probs = outcomeProbabilities(fn, p);
  const k = probs.length;
  const logpmf = (x: number[]): f64 => {
    if (x.length !== k) throw new RangeError(`${fn}: x must have ${k} counts`);
    const value = multinomialLogMass(x, probs);
    if (Number.isNaN(value)) return NaN;
    return x.reduce((s, v) => s + v, 0) === n ? value : -Infinity;
  };
  const pmf = (x: number[]): f64 => Math.exp(logpmf(x));
  const marginal = (i: number): Distribution => {
    if (!Number.isInteger(i) || i < 0 || i >= k) {
      throw new RangeError(`${fn}: marginal index must be an integer from 0 to ${k - 1}`);
    }
    return binomialDist(n, probs[i]);
  };
  return {
    n,
    p: probs,
    mean: probs.map((v) => n * v),
    cov: probs.map((pi, i) => probs.map((pj, j) => (i === j ? n * pi * (1 - pi) : -n * pi * pj))),
    pmf,
    logpmf,
    pdf: pmf,
    logpdf: logpmf,
    marginal,
    entropy: () => {
      // H = -ln n! - n sum p ln p + sum_i E[ln X_i!], and X_i is binomial.
      let h = -logFactorial(n);
      probs.forEach((pi, i) => {
        if (pi === 0) return;
        h -= n * pi * Math.log(pi);
        const m = marginal(i);
        for (let x = 2; x <= n; x++) h += m.pdf(x) * logFactorial(x);
      });
      return Math.max(0, h);
    },
    sampleWith: vectorSampler((uniform) => drawMultinomial(n, probs, uniform)),
  };
}
