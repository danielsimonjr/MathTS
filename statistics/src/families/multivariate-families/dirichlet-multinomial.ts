import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type SampleWithRng, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { binomialDist } from '../binomial.js';
import { gammaSampleRng } from '../../probability-laws/gamma-sample.js';
import { drawFromLaw, integerArg } from '../extended-families/law-helpers.js';
import { betaBinomialDist } from '../parametric-families/counting-families.js';
import { finiteSample } from '../parametric-families/data-families.js';
import { vectorSampler } from './vector-sampler.js';

/** A Dirichlet-multinomial distribution on vectors of counts with a fixed sum. */
export interface DirichletMultinomialDistribution {
  /** Concentration parameters. */
  readonly alpha: readonly f64[];
  /** Number of trials, the sum of every point of the support. */
  readonly n: number;
  /** Mean vector. */
  readonly mean: readonly f64[];
  /** Variance of each count. */
  readonly variance: readonly f64[];
  /** Covariance matrix. */
  readonly cov: readonly (readonly f64[])[];
  /** Probability of a vector of counts; 0 outside the support. */
  pmf: (x: ArrayLike<number>) => f64;
  /** Log probability of a vector of counts; `-Infinity` outside the support. */
  logpmf: (x: ArrayLike<number>) => f64;
  /** Law of count `i`, a beta-binomial law. */
  marginal: (i: number) => Distribution;
  /** Synchronous sampling. */
  sampleWith: { (rng: SampleWithRng): number[]; (rng: SampleWithRng, count: number): number[][] };
}

/**
 * Create a Dirichlet-multinomial distribution: the counts of `n` trials whose category
 * probabilities have a Dirichlet law.
 *
 * SciPy: `dirichlet_multinomial(alpha, n)`. SciPy raises an error for a point whose sum is not `n`;
 * here its probability is 0.
 *
 * @param alpha - At least one concentration parameter > 0
 * @param n - Number of trials, a non-negative integer
 * @returns A {@link DirichletMultinomialDistribution}
 *
 * @example
 * ```ts
 * dirichletMultinomialDist([1, 1], 3).pmf([1, 2]); // about 0.25
 * ```
 */
export function dirichletMultinomialDist(
  alpha: ArrayLike<number>,
  n: number
): DirichletMultinomialDistribution {
  const fn = 'dirichletMultinomialDist';
  _noIgnoredOptions(fn, arguments, 2);
  const a = finiteSample(fn, alpha, 'alpha');
  if (a.some((v) => !(v > 0))) throw new RangeError(`${fn}: every alpha must be positive`);
  n = integerArg(fn, 'n', n, 0);
  const total = a.reduce((acc, v) => acc + v, 0);
  const spread = (n * (n + total)) / (total * total * (total + 1));
  const logNorm = _lgamma(total) + _lgamma(n + 1) - _lgamma(n + total);
  const logpmf = (x: ArrayLike<number>): f64 => {
    const counts = Array.from(x);
    if (counts.length !== a.length) {
      throw new RangeError(`${fn}: a point must have ${a.length} counts`);
    }
    if (counts.some((c) => typeof c !== 'number')) {
      throw new TypeError(`${fn}: a point must hold numbers`);
    }
    if (counts.some(Number.isNaN)) return NaN;
    const valid = counts.every((c) => Number.isInteger(c) && c >= 0);
    if (!valid || counts.reduce((acc, c) => acc + c, 0) !== n) return -Infinity;
    return counts.reduce(
      (acc, c, i) => acc + _lgamma(c + a[i]) - _lgamma(a[i]) - _lgamma(c + 1),
      logNorm
    );
  };
  const drawOne = (uniform: () => number): number[] => {
    // Chain of binomial draws with the probabilities of one Dirichlet variate.
    const g = a.map((v) => gammaSampleRng(v, uniform));
    let mass = g.reduce((acc, v) => acc + v, 0);
    let left = n;
    return g.map((v, i) => {
      if (i === g.length - 1 || left === 0) {
        const all = left;
        left = 0;
        return all;
      }
      const share = mass > 0 ? Math.min(1, v / mass) : 0;
      mass -= v;
      const count = drawFromLaw(binomialDist(left, share), uniform);
      left -= count;
      return count;
    });
  };
  const cov = a.map((ai, i) => a.map((aj, j) => spread * (i === j ? ai * (total - ai) : -ai * aj)));
  return {
    alpha: a,
    n,
    mean: a.map((v) => (n * v) / total),
    variance: cov.map((row, i) => row[i]),
    cov,
    pmf: (x) => Math.exp(logpmf(x)),
    logpmf,
    marginal: (i) => {
      const index = integerArg(fn, 'i', i, 0, a.length - 1);
      if (a.length === 1) return binomialDist(n, 1);
      return betaBinomialDist(n, a[index], total - a[index]);
    },
    sampleWith: vectorSampler(drawOne),
  };
}
