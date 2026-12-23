import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { hypergeometricDist, negativeBinomialDist } from '../counting.js';
import { poissonDist } from '../poisson.js';
import { logSumUnimodal } from '../counting-families/summed-family.js';
import { vectorSampler } from '../multivariate-families/vector-sampler.js';
import { finiteSample } from '../parametric-families/data-families.js';
import { openUniform, requirePositive } from '../parametric-families/family-helper.js';
import { gammaSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  discreteExpectation,
  isCountVector,
  marginalMethod,
  readPoint,
  type JointDistribution,
} from './joint-distribution.js';

const sumOf = (x: readonly number[]): number => x.reduce((s, v) => s + v, 0);
const logFactorial = (k: number): f64 => _lgamma(k + 1);
const logChoose = (n: number, k: number): f64 =>
  logFactorial(n) - logFactorial(k) - logFactorial(n - k);
/** One draw of a univariate law. */
const drawOf = (law: Distribution, rng: () => number): number =>
  law.sampleWith?.(rng) ?? law.quantile(openUniform(rng));

/**
 * Multivariate hypergeometric distribution: the numbers of objects of each type among `draws`
 * objects that are taken without replacement from a population with `counts[i]` objects of type `i`.
 *
 * SciPy: `multivariate_hypergeom(m, n)` with the same order; Wolfram:
 * `MultivariateHypergeometricDistribution[n, {m1, m2, ...}]`.
 *
 * @param counts - Number of objects of each type
 * @param draws - Number of objects taken, at most the population size
 * @returns A {@link JointDistribution}
 *
 * @example
 * ```ts
 * multivariateHypergeometricDist([10, 20], 12).pdf([8, 4]); // 0.0025207...
 * ```
 */
export function multivariateHypergeometricDist(
  counts: ArrayLike<number>,
  draws: number
): JointDistribution {
  const fn = 'multivariateHypergeometricDist';
  _noIgnoredOptions(fn, arguments, 2);
  const m = finiteSample(fn, counts, 'counts');
  if (!m.every((v) => Number.isSafeInteger(v) && v >= 0)) {
    throw new RangeError(`${fn}: counts must be non-negative integers`);
  }
  draws = _numberArg(fn, 'draws', draws);
  const population = sumOf(m);
  if (!Number.isInteger(draws) || draws < 0 || draws > population) {
    throw new RangeError(`${fn}: draws must be an integer from 0 to ${population}`);
  }
  const one = (i: number): Distribution => hypergeometricDist(population, m[i], draws);
  const logpdf = (point: number[]): f64 => {
    const x = readPoint(fn, point, m.length);
    if (x.some(Number.isNaN)) return NaN;
    if (!isCountVector(x) || x.some((v, i) => v > m[i]) || sumOf(x) !== draws) return -Infinity;
    return x.reduce((s, v, i) => s + logChoose(m[i], v), 0) - logChoose(population, draws);
  };
  const factor =
    population > 1
      ? (draws * (population - draws)) / (population * population * (population - 1))
      : 0;
  return {
    dimension: m.length,
    discrete: true,
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean: m.map((v) => (population > 0 ? (draws * v) / population : 0)),
    cov: m.map((a, i) => m.map((b, j) => factor * a * (i === j ? population - a : -b))),
    // The log mass is a sum over the components, so the marginal laws give its mean.
    entropy: () =>
      logChoose(population, draws) -
      sumOf(m.map((v, i) => discreteExpectation(one(i), (k) => logChoose(v, k)))),
    marginal: marginalMethod(fn, m.length, one, (indices) => {
      const chosen = indices.map((i) => m[i]);
      const rest = population - sumOf(chosen);
      const full = multivariateHypergeometricDist([...chosen, rest], draws);
      return dropLast(fn, full, draws);
    }),
    sampleWith: vectorSampler((rng) => {
      let left = population;
      let need = draws;
      return m.map((v) => {
        const k = need === 0 || v === 0 ? 0 : drawOf(hypergeometricDist(left, v, need), rng);
        left -= v;
        need -= k;
        return k;
      });
    }),
  };
}

/** The law of all components but the last, when the last one is `total` minus the others. */
function dropLast(fn: string, full: JointDistribution, total: number): JointDistribution {
  const n = full.dimension - 1;
  const complete = (x: number[]): number[] => [...readPoint(fn, x, n), total - sumOf(x)];
  return {
    dimension: n,
    discrete: true,
    logpdf: (x) => full.logpdf(complete(x)),
    pdf: (x) => full.pdf(complete(x)),
    mean: full.mean.slice(0, n),
    cov: full.cov.slice(0, n).map((row) => row.slice(0, n)),
    entropy: full.entropy,
    marginal: marginalMethod(fn, n, full.marginal, full.marginal),
    sampleWith: vectorSampler((rng) => full.sampleWith(rng).slice(0, n)),
  };
}

/** Largest number of points of an entropy sum. */
const MAX_ENTROPY_POINTS = 5_000_000;

/**
 * Multivariate Poisson distribution: `X_i = Y_0 + Y_i` for independent Poisson variables with the
 * means `mu0` and `mu[i]`, so `mu0` is the covariance of every pair.
 * Wolfram: `MultivariatePoissonDistribution[mu0, {mu1, mu2, ...}]`.
 *
 * @param mu0 - Mean > 0 of the common part
 * @param mu - Means > 0 of the own parts
 * @returns A {@link JointDistribution}. Its `entropy` is a sum over the grid of values and throws a
 * `RangeError` when that has more than 5,000,000 points
 *
 * @example
 * ```ts
 * multivariatePoissonDist(1, [2, 3]).mean; // [3, 4]
 * ```
 */
export function multivariatePoissonDist(mu0: number, mu: ArrayLike<number>): JointDistribution {
  const fn = 'multivariatePoissonDist';
  _noIgnoredOptions(fn, arguments, 2);
  mu0 = _numberArg(fn, 'mu0', mu0);
  requirePositive(fn, 'mu0', mu0);
  const rates = finiteSample(fn, mu, 'mu');
  rates.forEach((v, i) => requirePositive(fn, `mu[${i}]`, v));
  const logRates = rates.map(Math.log);
  const logMu0 = Math.log(mu0);
  const total = mu0 + sumOf(rates);
  const one = (i: number): Distribution => poissonDist(mu0 + rates[i]);
  const mass = (x: readonly number[]): f64 =>
    logSumUnimodal(
      (j) =>
        x.reduce(
          (s, v, i) => s + (v - j) * logRates[i] - logFactorial(v - j),
          j * logMu0 - logFactorial(j) - total
        ),
      0,
      Math.min(...x),
      mu0
    );
  const logpdf = (point: number[]): f64 => {
    const x = readPoint(fn, point, rates.length);
    if (x.some(Number.isNaN)) return NaN;
    return isCountVector(x) ? mass(x) : -Infinity;
  };
  const drawAll = [mu0, ...rates].map((v) => poissonDist(v));
  return {
    dimension: rates.length,
    discrete: true,
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean: rates.map((v) => mu0 + v),
    cov: rates.map((v, i) => rates.map((_, j) => (i === j ? mu0 + v : mu0))),
    entropy: () => {
      const tops = rates.map((_, i) => one(i).isf(1e-18) + 1);
      const points = tops.reduce((s, v) => s * v, 1);
      if (points > MAX_ENTROPY_POINTS) {
        throw new RangeError(`${fn}: the entropy sum has ${points} points, too many to add`);
      }
      let h = 0;
      const x = tops.map(() => 0);
      for (;;) {
        const l = mass(x);
        h -= l * Math.exp(l);
        let i = 0;
        while (i < x.length && ++x[i] === tops[i]) x[i++] = 0;
        if (i === x.length) return h;
      }
    },
    marginal: marginalMethod(fn, rates.length, one, (indices) =>
      multivariatePoissonDist(
        mu0,
        indices.map((i) => rates[i])
      )
    ),
    sampleWith: vectorSampler((rng) => {
      const common = drawOf(drawAll[0], rng);
      return rates.map((_, i) => common + drawOf(drawAll[i + 1], rng));
    }),
  };
}

/**
 * Negative multinomial distribution: in independent trials with the outcomes `0, 1, ..., k`, the
 * numbers of the outcomes `1 .. k` before outcome 0 has come `n` times.
 * Wolfram: `NegativeMultinomialDistribution[n, {p1, ..., pk}]`.
 *
 * @param n - Number of stopping outcomes, a real number > 0
 * @param p - Probabilities in `(0, 1)` of the counted outcomes, with a sum below 1
 * @returns A {@link JointDistribution}
 *
 * @example
 * ```ts
 * negativeMultinomialDist(5, [0.2, 0.3]).mean; // [2, 3]
 * ```
 */
export function negativeMultinomialDist(n: number, p: ArrayLike<number>): JointDistribution {
  const fn = 'negativeMultinomialDist';
  _noIgnoredOptions(fn, arguments, 2);
  n = _numberArg(fn, 'n', n);
  requirePositive(fn, 'n', n);
  const probs = finiteSample(fn, p, 'p');
  const stop = 1 - sumOf(probs);
  if (!probs.every((v) => v > 0) || !(stop > 0)) {
    throw prefixedDomainError(fn, 'p must hold positive probabilities with a sum below 1');
  }
  const logStop = Math.log1p(-sumOf(probs));
  const logP = probs.map(Math.log);
  const base = n * logStop - _lgamma(n);
  const one = (i: number): Distribution => negativeBinomialDist(n, stop / (stop + probs[i]));
  const logpdf = (point: number[]): f64 => {
    const x = readPoint(fn, point, probs.length);
    if (x.some(Number.isNaN)) return NaN;
    if (!isCountVector(x)) return -Infinity;
    return x.reduce((s, v, i) => s + v * logP[i] - logFactorial(v), base + _lgamma(n + sumOf(x)));
  };
  const mean = probs.map((v) => (n * v) / stop);
  return {
    dimension: probs.length,
    discrete: true,
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean,
    cov: mean.map((a, i) => mean.map((b, j) => (a * b) / n + (i === j ? a : 0))),
    // The log mass splits into functions of the total and of each component.
    entropy: () =>
      -base -
      discreteExpectation(negativeBinomialDist(n, stop), (s) => _lgamma(n + s)) -
      sumOf(probs.map((_, i) => mean[i] * logP[i] - discreteExpectation(one(i), logFactorial))),
    marginal: marginalMethod(fn, probs.length, one, (indices) => {
      const rest = stop + sumOf(indices.map((i) => probs[i]));
      return negativeMultinomialDist(
        n,
        indices.map((i) => probs[i] / rest)
      );
    }),
    sampleWith: vectorSampler((rng) => {
      const g = gammaSampleRng(n, rng) / stop;
      return probs.map((v) => (g * v > 0 ? drawOf(poissonDist(g * v), rng) : 0));
    }),
  };
}
