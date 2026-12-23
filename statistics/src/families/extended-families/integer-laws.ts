import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { poissonDist } from '../poisson.js';
import { factorialToRawMoments, rawToCentralMoments } from '../family-core/moments-engine.js';
import { defineDiscreteFamily, openUniform } from '../parametric-families/family-helper.js';
import { gammaSampleRng } from '../../probability-laws/gamma-sample.js';
import { finiteTable, latticeTails, logGammaShift, stirlingCorrection } from './lattice-tails.js';
import {
  bernoulliOverFactorial,
  drawFromLaw,
  finiteArg,
  integerArg,
  LOG_ROOT_TWO_PI,
  openIntervalArg,
  positiveArg,
} from './law-helpers.js';

/** Largest number of masses of a finite support that is tabulated. */
const MAX_TABULATED = 5_000_000;

/** Mean and shape from falling factorial moments, where a missing moment is `Infinity`. */
function shapeFromFactorial(factorial: (r: number) => f64): {
  mean: f64;
  variance: f64;
  skewness: f64;
  kurtosis: f64;
} {
  const [mean, second, third, fourth] = [1, 2, 3, 4].map(factorial);
  const variance = second === Infinity ? Infinity : second + mean - mean * mean;
  if (!Number.isFinite(third)) return { mean, variance, skewness: NaN, kurtosis: NaN };
  const known = Number.isFinite(fourth);
  const central = rawToCentralMoments(
    factorialToRawMoments(known ? [mean, second, third, fourth] : [mean, second, third])
  );
  return {
    mean,
    variance,
    skewness: central[2] / variance ** 1.5,
    kurtosis: known ? central[3] / variance ** 2 - 3 : NaN,
  };
}

/**
 * Create a Benford distribution: the law `log_base(1 + 1/k)` of the leading digit `k`, from 1 to
 * `base - 1`.
 *
 * Wolfram: `BenfordDistribution[b]`.
 *
 * @param base - Number base, an integer from 3 to 5,000,000 (default 10)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * benfordDist(10).pmf(1); // 0.30102999566398114
 * ```
 */
export function benfordDist(base: number = 10): Distribution {
  const fn = 'benfordDist';
  _noIgnoredOptions(fn, arguments, 1);
  base = integerArg(fn, 'base', base, 3, MAX_TABULATED);
  const logBase = Math.log(base);
  const pmf = (k: number): f64 => Math.log1p(1 / k) / logBase;
  const moments = finiteTable(
    1,
    Float64Array.from({ length: base - 1 }, (_, i) => Math.log(pmf(i + 1)))
  );
  return defineDiscreteFamily({
    support: [1, base - 1],
    logpmf: (k) => Math.log(pmf(k)),
    pmf,
    cdf: (k) => Math.log1p(k) / logBase,
    sf: (k) => Math.log1p((base - 1 - k) / (k + 1)) / logBase,
    mean: moments.mean,
    variance: moments.variance,
    skewness: moments.skewness,
    kurtosis: moments.kurtosis,
    mode: 1,
  });
}

/**
 * Create a beta negative binomial distribution (Waring): the number of failures before the `n`-th
 * success, whose success probability has a Beta(`alpha`, `beta`) law. The moment of order `r`
 * exists for `alpha > r`.
 *
 * SciPy: `betanbinom(n, a, b)`; Wolfram: `BetaNegativeBinomialDistribution[alpha, beta, n]`.
 *
 * @param n - Number of successes > 0 (need not be an integer)
 * @param alpha - First shape > 0
 * @param beta - Second shape > 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * betaNegativeBinomialDist(3, 5, 2).mean; // 1.5
 * ```
 */
export function betaNegativeBinomialDist(n: number, alpha: number, beta: number): Distribution {
  const fn = 'betaNegativeBinomialDist';
  _noIgnoredOptions(fn, arguments, 3);
  n = positiveArg(fn, 'n', n);
  alpha = positiveArg(fn, 'alpha', alpha);
  beta = positiveArg(fn, 'beta', beta);
  // Gamma(n+k)/(Gamma(n) k!) B(alpha+n, beta+k)/B(alpha, beta), with paired gamma functions.
  const logNorm = logGammaShift(alpha, n) + logGammaShift(beta, alpha) - _lgamma(n);
  const logpmf = (k: f64): f64 =>
    logNorm + logGammaShift(k + 1, n - 1) - logGammaShift(k + beta, alpha + n);
  const factorial = (r: number): f64 => {
    if (!(alpha > r)) return Infinity;
    let v = 1;
    for (let i = 0; i < r; i++) v *= ((n + i) * (beta + i)) / (alpha - 1 - i);
    return v;
  };
  const mode = Math.max(0, Math.floor(((n - 1) * (beta - 1)) / (alpha + 1)));
  return defineDiscreteFamily({
    support: [0, Infinity],
    logpmf,
    ...latticeTails(logpmf, 0, mode),
    ...shapeFromFactorial(factorial),
    mode,
    draw: (rng) => {
      const x = gammaSampleRng(alpha, rng);
      const y = gammaSampleRng(beta, rng);
      return drawFromLaw(poissonDist((gammaSampleRng(n, rng) * y) / x), rng);
    },
  });
}

/**
 * `(-1)^r` times the `r`-th derivative of `-log(1 - exp(-s))` (for `r` from 1 to 4), without its
 * pole `(r - 1)!/s^r` when `regular` is set.
 */
function geometricCumulant(r: number, s: f64, regular: boolean): f64 {
  if (regular && s < 2) {
    let sum = r === 1 ? -0.5 : 0;
    for (let k = 1; k < 16; k++) {
      if (2 * k < r) continue;
      let falling = 1;
      for (let i = 1; i < r; i++) falling *= 2 * k - i;
      sum -= (r % 2 === 0 ? 1 : -1) * bernoulliOverFactorial(k) * falling * s ** (2 * k - r);
    }
    return sum;
  }
  const q = Math.exp(-s);
  const top = [q, q, q * (1 + q), q * (1 + q * (4 + q))][r - 1];
  const value = top / (-Math.expm1(-s)) ** r;
  return regular ? value - [1, 1, 2, 6][r - 1] / s ** r : value;
}

/**
 * Create a Boltzmann distribution (a geometric law truncated to `0, 1, ..., N - 1`): the mass at
 * `k` is proportional to `exp(-lambda k)`. (`boltzmann` is the physical constant.)
 *
 * SciPy: `boltzmann(lambda, N)`.
 *
 * @param lambda - Decay rate > 0
 * @param N - Number of states, a positive integer
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * boltzmannDist(Math.LN2, 2).pmf(0); // 0.6666666666666666
 * ```
 */
export function boltzmannDist(lambda: number, N: number): Distribution {
  const fn = 'boltzmannDist';
  _noIgnoredOptions(fn, arguments, 2);
  lambda = positiveArg(fn, 'lambda', lambda);
  N = integerArg(fn, 'N', N, 1);
  const total = -Math.expm1(-lambda * N);
  const logNorm = Math.log(-Math.expm1(-lambda)) - Math.log(total);
  // Both poles cancel; they are left out when lambda is small.
  const regular = lambda < 2;
  const cumulant = (r: number): f64 =>
    geometricCumulant(r, lambda, regular) - N ** r * geometricCumulant(r, N * lambda, regular);
  const variance = N === 1 ? 0 : cumulant(2);
  return defineDiscreteFamily({
    support: [0, N - 1],
    logpmf: (k) => logNorm - lambda * k,
    cdf: (k) => -Math.expm1(-lambda * (k + 1)) / total,
    sf: (k) => (Math.exp(-lambda * (k + 1)) * -Math.expm1(-lambda * (N - 1 - k))) / total,
    mean: N === 1 ? 0 : cumulant(1),
    variance,
    skewness: cumulant(3) / variance ** 1.5,
    kurtosis: cumulant(4) / variance ** 2,
    mode: 0,
    draw: (rng) => Math.min(N - 1, Math.floor(-Math.log1p(-openUniform(rng) * total) / lambda)),
  });
}

/**
 * Create a Borel-Tanner distribution: the total progeny of a branching process that starts with `n`
 * individuals whose numbers of children are Poisson with the mean `alpha`. It is also the number of
 * customers of a busy period that starts with `n` customers.
 *
 * Wolfram: `BorelTannerDistribution[alpha, n]`. `n = 1` is the Borel law.
 *
 * @param alpha - Mean number of children, in `(0, 1)`
 * @param n - Number of first individuals, a positive integer (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * borelTannerDist(0.5, 2).mean; // 4
 * ```
 */
export function borelTannerDist(alpha: number, n: number = 1): Distribution {
  const fn = 'borelTannerDist';
  _noIgnoredOptions(fn, arguments, 2);
  alpha = openIntervalArg(fn, 'alpha', alpha, 0, 1);
  n = integerArg(fn, 'n', n, 1);
  // log(alpha) + 1 - alpha, the decay of the tail.
  const decay = Math.log1p(alpha - 1) - (alpha - 1);
  const logpmf = (k: f64): f64 => {
    const m = k - n;
    if (m === 0) return -alpha * n;
    const head = Math.log(n / k) - alpha * n;
    if (m < 16) return head + m * (Math.log(alpha * k) - alpha) - _lgamma(m + 1);
    // Stirling's series for m!, with m log(k/m) and the decay combined.
    return (
      head +
      m * decay +
      m * Math.log1p(n / m) -
      LOG_ROOT_TWO_PI -
      0.5 * Math.log(m) -
      stirlingCorrection(m)
    );
  };
  const rest = 1 - alpha;
  const mean = n / rest;
  // The ratio of neighbours falls through 1 at the mode.
  const rises = (k: number): boolean => logpmf(k + 1) > logpmf(k);
  let mode = n;
  let end = Math.ceil(mean) + 1;
  while (mode < end) {
    const mid = Math.floor((mode + end) / 2);
    if (rises(mid)) mode = mid + 1;
    else end = mid;
  }
  return defineDiscreteFamily({
    support: [n, Infinity],
    logpmf,
    ...latticeTails(logpmf, n, mode),
    mean,
    variance: (n * alpha) / rest ** 3,
    skewness: (1 + 2 * alpha) / Math.sqrt(n * alpha * rest),
    kurtosis: (1 + 8 * alpha + 6 * alpha * alpha) / (n * alpha * rest),
    mode,
    draw: (rng) => {
      let total = n;
      let generation = n;
      while (generation > 0) {
        generation = drawFromLaw(poissonDist(alpha * generation), rng);
        total += generation;
      }
      return total;
    },
  });
}

/**
 * Create a discrete Laplace distribution: the mass at the integer `k` is proportional to
 * `exp(-a |k|)`.
 *
 * SciPy: `dlaplace(a, loc)`.
 *
 * @param a - Decay rate > 0
 * @param loc - Integer location shift (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * discreteLaplaceDist(Math.LN2).pmf(0); // 0.3333333333333333
 * ```
 */
export function discreteLaplaceDist(a: number, loc: number = 0): Distribution {
  const fn = 'discreteLaplaceDist';
  _noIgnoredOptions(fn, arguments, 2);
  a = positiveArg(fn, 'a', a);
  loc = finiteArg(fn, 'loc', loc);
  if (!Number.isInteger(loc)) throw new RangeError(`${fn}: loc must be an integer`);
  const logNorm = Math.log(Math.tanh(a / 2));
  // P(X > k) = exp(-a (k + 1)) / (1 + exp(-a)) for k >= 0.
  const logShare = -Math.log1p(Math.exp(-a));
  const logTail = (k: number): f64 => logShare - a * (k + 1);
  const sinh = Math.sinh(a / 2);
  const logsf = (k: number): f64 => (k >= 0 ? logTail(k) : Math.log(-Math.expm1(logTail(-k - 1))));
  const sf = (k: number): f64 => (k >= 0 ? Math.exp(logTail(k)) : -Math.expm1(logTail(-k - 1)));
  const geometric = (rng: () => number): number => Math.floor(-Math.log(openUniform(rng)) / a);
  return defineDiscreteFamily(
    {
      support: [-Infinity, Infinity],
      logpmf: (k) => logNorm - a * Math.abs(k),
      cdf: (k) => sf(-k - 1),
      sf,
      logcdf: (k) => logsf(-k - 1),
      logsf,
      mean: 0,
      variance: 1 / (2 * sinh * sinh),
      skewness: 0,
      kurtosis: 3 + 2 * sinh * sinh,
      mode: 0,
      draw: (rng) => geometric(rng) - geometric(rng),
    },
    loc
  );
}

/**
 * Create a Fisher noncentral hypergeometric distribution: the number of successes in a sample of
 * `n` from `nTot` items with `nSucc` successes, when the odds of success and failure have the ratio
 * `omega`. The mass is proportional to `C(nSucc, k) C(nTot - nSucc, n - k) omega^k`.
 *
 * Wolfram: `FisherHypergeometricDistribution[n, nSucc, nTot, omega]`. SciPy
 * `nchypergeom_fisher(M, n, N, odds)` has `M = nTot`, `n = nSucc`, `N = n`, `odds = omega`.
 *
 * @param n - Sample size, a non-negative integer
 * @param nSucc - Number of success items
 * @param nTot - Number of items
 * @param omega - Odds ratio > 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * fisherHypergeometricDist(2, 2, 4, 1).pmf(1); // 0.6666666666666666
 * ```
 */
export function fisherHypergeometricDist(
  n: number,
  nSucc: number,
  nTot: number,
  omega: number
): Distribution {
  const fn = 'fisherHypergeometricDist';
  _noIgnoredOptions(fn, arguments, 4);
  nTot = integerArg(fn, 'nTot', nTot, 0);
  n = integerArg(fn, 'n', n, 0, nTot);
  nSucc = integerArg(fn, 'nSucc', nSucc, 0, nTot);
  omega = positiveArg(fn, 'omega', omega);
  const lo = Math.max(0, n + nSucc - nTot);
  const hi = Math.min(n, nSucc);
  if (hi - lo >= MAX_TABULATED) {
    throw new RangeError(`${fn}: the support has more than ${MAX_TABULATED} values`);
  }
  /** Mass at `k + 1` over the mass at `k`; it falls with `k`. */
  const ratio = (k: number): f64 =>
    ((nSucc - k) / (k + 1)) * ((n - k) / (nTot - nSucc - n + k + 1)) * omega;
  let mode = lo;
  let end = hi;
  while (mode < end) {
    const mid = Math.floor((mode + end) / 2);
    if (ratio(mid) > 1) mode = mid + 1;
    else end = mid;
  }
  // The log weights grow away from the mode, so the large masses have the smallest errors.
  const weights = new Float64Array(hi - lo + 1);
  for (let k = mode; k < hi; k++) weights[k + 1 - lo] = weights[k - lo] + Math.log(ratio(k));
  for (let k = mode; k > lo; k--) weights[k - 1 - lo] = weights[k - lo] - Math.log(ratio(k - 1));
  return defineDiscreteFamily({ support: [lo, hi], ...finiteTable(lo, weights), mode });
}
