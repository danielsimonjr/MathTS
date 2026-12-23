import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { binomialDist } from '../binomial.js';
import { hypergeometricDist, negativeBinomialDist } from '../counting.js';
import { poissonDist } from '../poisson.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import {
  logBetaincScalar,
  logGammaincScalar,
  logGammaincpScalar,
} from '../family-core/tail-math.js';
import { betaBinomialDist } from '../parametric-families/counting-families.js';
import {
  defineDiscreteFamily,
  openUniform,
  requirePositive,
} from '../parametric-families/family-helper.js';
import { logConcaveIntegral } from '../numeric-families/log-concave-sum.js';
import { defineSummedFamily, defineTabulatedFamily, logSumUnimodal } from './summed-family.js';

/** Check that `value` is an integer of at least `min`. */
function requireCount(fn: string, name: string, value: number, min = 0): number {
  value = _numberArg(fn, name, value);
  if (!Number.isSafeInteger(value) || value < min) {
    throw new RangeError(`${fn}: ${name} must be an integer of at least ${min} (got ${value})`);
  }
  return value;
}

/** `ln` of the Poisson mass at `j` for the mean `mu`. */
const logPoisson = (j: number, mu: f64): f64 =>
  j === 0 ? -mu : j * Math.log(mu) - mu - _lgamma(j + 1);

/** One Poisson draw, from the shared sampler of `poissonDist`. */
function poissonDraw(mu: f64): (rng: () => number) => number {
  const law = poissonDist(mu);
  return (rng) => law.sampleWith?.(rng) ?? law.quantile(openUniform(rng));
}

/**
 * Skellam distribution: the difference of two independent Poisson variables with the means `mu1`
 * and `mu2`. SciPy: `skellam(mu1, mu2, loc)`; Wolfram: `SkellamDistribution[mu1, mu2]`.
 *
 * @param mu1 - Mean > 0 of the first variable
 * @param mu2 - Mean > 0 of the second variable
 * @param loc - Integer shift (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * skellamDist(3, 1).mean; // 2
 * ```
 */
export function skellamDist(mu1: number, mu2: number, loc: number = 0): Distribution {
  const fn = 'skellamDist';
  _noIgnoredOptions(fn, arguments, 3);
  mu1 = _numberArg(fn, 'mu1', mu1);
  mu2 = _numberArg(fn, 'mu2', mu2);
  loc = _numberArg(fn, 'loc', loc);
  requirePositive(fn, 'mu1', mu1);
  requirePositive(fn, 'mu2', mu2);
  const variance = mu1 + mu2;
  // All three functions average a Poisson function of X1 over X2 = j.
  const logpmf = (k: number): f64 =>
    logSumUnimodal(
      (j) => logPoisson(j, mu2) + logPoisson(k + j, mu1),
      Math.max(0, -k),
      Infinity,
      mu2
    );
  const logcdf = (k: number): f64 =>
    Math.min(
      0,
      logSumUnimodal(
        (j) => logPoisson(j, mu2) + logGammaincpScalar(k + j + 1, mu1),
        Math.max(0, -k),
        Infinity,
        mu2
      )
    );
  const logsf = (k: number): f64 =>
    Math.min(
      0,
      logSumUnimodal(
        (j) => logPoisson(j, mu2) + (k + j < 0 ? 0 : logGammaincScalar(k + j + 1, mu1)),
        0,
        Infinity,
        mu2
      )
    );
  const [first, second] = [poissonDraw(mu1), poissonDraw(mu2)];
  let mode = Math.round(mu1 - mu2);
  while (logpmf(mode + 1) > logpmf(mode)) mode++;
  while (logpmf(mode - 1) > logpmf(mode)) mode--;
  return defineDiscreteFamily(
    {
      support: [-Infinity, Infinity],
      logpmf,
      cdf: (k) => Math.exp(logcdf(k)),
      sf: (k) => Math.exp(logsf(k)),
      logcdf,
      logsf,
      mean: mu1 - mu2,
      variance,
      skewness: (mu1 - mu2) / variance ** 1.5,
      kurtosis: 1 / variance,
      mode,
      mgf: (t) => Math.exp(mu1 * Math.expm1(t) + mu2 * Math.expm1(-t)),
      draw: (rng) => first(rng) - second(rng),
    },
    loc
  );
}

/**
 * Negative hypergeometric distribution: from a population of `population` objects with `successes`
 * successes, drawn without replacement, the number of successes before the failure number
 * `failures`. SciPy: `nhypergeom(M, n, r, loc)` with the same parameter order.
 *
 * @param population - Population size
 * @param successes - Successes in the population
 * @param failures - Failure at which the drawing stops, at most `population - successes`
 * @param loc - Integer shift (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * negativeHypergeometricDist(20, 7, 12).mean; // 6
 * ```
 */
export function negativeHypergeometricDist(
  population: number,
  successes: number,
  failures: number,
  loc: number = 0
): Distribution {
  const fn = 'negativeHypergeometricDist';
  _noIgnoredOptions(fn, arguments, 4);
  population = requireCount(fn, 'population', population);
  successes = requireCount(fn, 'successes', successes);
  failures = requireCount(fn, 'failures', failures);
  loc = _numberArg(fn, 'loc', loc);
  if (successes > population) throw new RangeError(`${fn}: successes must not exceed population`);
  if (failures > population - successes) {
    throw new RangeError(`${fn}: failures must not exceed population - successes`);
  }
  if (failures === 0) return withLocScale(binomialDist(successes, 0), loc, 1);
  // The place of the failure among the successes has a beta law, so the count is beta-binomial.
  const rest = population - successes - failures + 1;
  return withLocScale(betaBinomialDist(successes, failures, rest), loc, 1);
}

/**
 * Pascal distribution: the number of trials up to and including success number `n`.
 * Wolfram: `PascalDistribution[n, p]`. `negativeBinomialDist` counts only the failures.
 *
 * @param n - Number of successes, a positive integer
 * @param p - Success probability in `(0, 1]`
 * @returns A {@link Distribution} object on `n, n + 1, ...`
 *
 * @example
 * ```ts
 * pascalDist(3, 0.5).mean; // 6
 * ```
 */
export function pascalDist(n: number, p: number): Distribution {
  const fn = 'pascalDist';
  _noIgnoredOptions(fn, arguments, 2);
  n = requireCount(fn, 'n', n, 1);
  p = _numberArg(fn, 'p', p);
  if (!(p > 0 && p <= 1)) throw prefixedDomainError(fn, 'p must be in (0, 1]');
  return withLocScale(negativeBinomialDist(n, p), n, 1);
}

/**
 * Planck (discrete exponential) distribution with the mass `(1 - e^-lambda) e^(-lambda k)` at
 * `k = 0, 1, ...`. SciPy: `planck(lambda, loc)`.
 *
 * @param lambda - Rate > 0
 * @param loc - Integer shift (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * planckDist(Math.LN2).pmf(0); // 0.5
 * ```
 */
export function planckDist(lambda: number, loc: number = 0): Distribution {
  const fn = 'planckDist';
  _noIgnoredOptions(fn, arguments, 2);
  lambda = _numberArg(fn, 'lambda', lambda);
  loc = _numberArg(fn, 'loc', loc);
  requirePositive(fn, 'lambda', lambda);
  const p = -Math.expm1(-lambda);
  return defineDiscreteFamily(
    {
      support: [0, Infinity],
      logpmf: (k) => Math.log(p) - lambda * k,
      cdf: (k) => -Math.expm1(-lambda * (k + 1)),
      sf: (k) => Math.exp(-lambda * (k + 1)),
      logsf: (k) => -lambda * (k + 1),
      mean: 1 / Math.expm1(lambda),
      variance: Math.exp(-lambda) / (p * p),
      skewness: 2 * Math.cosh(lambda / 2),
      kurtosis: 4 + 2 * Math.cosh(lambda),
      mode: 0,
      entropy: () => lambda / Math.expm1(lambda) - Math.log(p),
      mgf: (t) => (t < lambda ? p / -Math.expm1(t - lambda) : Infinity),
      draw: (rng) => Math.floor(-Math.log(openUniform(rng)) / lambda),
    },
    loc
  );
}

/**
 * Poisson binomial distribution: the number of successes in independent trials with their own
 * success probabilities. SciPy: `poisson_binom(p, loc)`.
 *
 * The table of the mass function costs `n^2 / 2` operations and has only positive terms.
 *
 * @param p - Success probabilities in `[0, 1]`, at least one
 * @param loc - Integer shift (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * poissonBinomialDist([0.5, 0.25]).pmf(0); // 0.375
 * ```
 */
export function poissonBinomialDist(p: ArrayLike<number>, loc: number = 0): Distribution {
  const fn = 'poissonBinomialDist';
  _noIgnoredOptions(fn, arguments, 2);
  if (p === null || typeof p !== 'object' || typeof p.length !== 'number') {
    throw new TypeError(`${fn}: p must be an array of probabilities`);
  }
  loc = _numberArg(fn, 'loc', loc);
  const probs = Array.from(p, (v, i) => {
    if (typeof v !== 'number') throw new TypeError(`${fn}: p[${i}] must be a number`);
    if (!(v >= 0 && v <= 1)) throw prefixedDomainError(fn, `p[${i}] must be in [0, 1]`);
    return v;
  });
  if (probs.length === 0) throw new RangeError(`${fn}: p must not be empty`);
  const mass = new Float64Array(probs.length + 1);
  mass[0] = 1;
  let [mean, variance, third, fourth] = [0, 0, 0, 0];
  probs.forEach((pi, i) => {
    const qi = 1 - pi;
    for (let k = i + 1; k > 0; k--) mass[k] = mass[k] * qi + mass[k - 1] * pi;
    mass[0] *= qi;
    mean += pi;
    variance += pi * qi;
    third += pi * qi * (qi - pi);
    fourth += pi * qi * (1 - 6 * pi * qi);
  });
  const law = defineTabulatedFamily(0, mass, {
    mean,
    variance,
    skewness: third / variance ** 1.5,
    kurtosis: fourth / variance ** 2,
  });
  return withLocScale(law, loc, 1);
}

/**
 * Poisson-Consul (generalized Poisson, Lagrangian Poisson) distribution with the mass
 * `mu (mu + k lambda)^(k-1) e^(-mu - k lambda) / k!`. Wolfram: `PoissonConsulDistribution[mu, lambda]`.
 *
 * It is the total number of a branching process with Poisson(`lambda`) offspring that starts from
 * Poisson(`mu`) individuals.
 *
 * @param mu - Rate > 0
 * @param lambda - Dispersion in `[0, 1)`; 0 gives the Poisson law
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * poissonConsulDist(2, 0.5).mean; // 4
 * ```
 */
export function poissonConsulDist(mu: number, lambda: number): Distribution {
  const fn = 'poissonConsulDist';
  _noIgnoredOptions(fn, arguments, 2);
  mu = _numberArg(fn, 'mu', mu);
  lambda = _numberArg(fn, 'lambda', lambda);
  requirePositive(fn, 'mu', mu);
  if (!(lambda >= 0 && lambda < 1)) throw prefixedDomainError(fn, 'lambda must be in [0, 1)');
  if (lambda === 0) return poissonDist(mu);
  const logMu = Math.log(mu);
  const logpmf = (k: number): f64 => {
    const rate = mu + k * lambda;
    return logMu + (k - 1) * Math.log(rate) - rate - _lgamma(k + 1);
  };
  const rest = 1 - lambda;
  const offspring = poissonDraw(lambda);
  const founders = poissonDraw(mu);
  let mode = 0;
  for (let step = 1; step >= 1;) {
    if (logpmf(mode + step) > logpmf(mode)) {
      mode += step;
      step *= 2;
    } else step = Math.floor(step / 2);
  }
  return defineSummedFamily({
    support: [0, Infinity],
    logpmf,
    mean: mu / rest,
    variance: mu / rest ** 3,
    skewness: (1 + 2 * lambda) / Math.sqrt(mu * rest),
    kurtosis: (1 + 8 * lambda + 6 * lambda * lambda) / (mu * rest),
    mode,
    draw: (rng) => {
      let total = 0;
      for (let waiting = founders(rng); waiting > 0; waiting--) {
        total++;
        waiting += offspring(rng);
      }
      return total;
    },
  });
}

/**
 * Polya-Aeppli (geometric Poisson) distribution: the sum of a Poisson(`theta`) number of geometric
 * variables on `1, 2, ...` with the mass `(1 - p) p^(k-1)`.
 * Wolfram: `PolyaAeppliDistribution[theta, p]`.
 *
 * @param theta - Mean > 0 of the number of clusters
 * @param p - Continuation probability in `[0, 1)`; 0 gives the Poisson law
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * polyaAeppliDist(2, 0.5).mean; // 4
 * ```
 */
export function polyaAeppliDist(theta: number, p: number): Distribution {
  const fn = 'polyaAeppliDist';
  _noIgnoredOptions(fn, arguments, 2);
  theta = _numberArg(fn, 'theta', theta);
  p = _numberArg(fn, 'p', p);
  requirePositive(fn, 'theta', theta);
  if (!(p >= 0 && p < 1)) throw prefixedDomainError(fn, 'p must be in [0, 1)');
  if (p === 0) return poissonDist(theta);
  const q = 1 - p;
  const [lp, lq] = [Math.log(p), Math.log(q)];
  /** `ln C(k - 1, j - 1)`. */
  const logChoose = (k: number, j: number): f64 => _lgamma(k) - _lgamma(j) - _lgamma(k - j + 1);
  const logpmf = (k: number): f64 =>
    k === 0
      ? -theta
      : logSumUnimodal(
          (j) => logPoisson(j, theta) + logChoose(k, j) + (k - j) * lp + j * lq,
          1,
          k,
          Math.sqrt((theta * k * q) / p)
        );
  // Given j clusters, the sum is at most k with the probability I_q(j, k - j + 1).
  const logcdf = (k: number): f64 =>
    Math.min(
      0,
      logSumUnimodal(
        (j) => logPoisson(j, theta) + (j === 0 ? 0 : logBetaincScalar(q, j, k - j + 1)),
        0,
        k,
        theta
      )
    );
  const logsf = (k: number): f64 =>
    Math.min(
      0,
      logSumUnimodal(
        (j) => logPoisson(j, theta) + (j > k ? 0 : logBetaincScalar(p, k - j + 1, j)),
        1,
        Infinity,
        theta
      )
    );
  const clusters = poissonDraw(theta);
  const center = Math.ceil(theta / q);
  let mode = 0;
  for (let k = 1, best = logpmf(0); k <= center; k++) {
    const v = logpmf(k);
    if (v > best) {
      best = v;
      mode = k;
    }
  }
  const variance = (theta * (1 + p)) / (q * q);
  return defineDiscreteFamily({
    support: [0, Infinity],
    logpmf,
    cdf: (k) => Math.exp(logcdf(k)),
    sf: (k) => Math.exp(logsf(k)),
    logcdf,
    logsf,
    mean: theta / q,
    variance,
    skewness: (theta * (1 + 4 * p + p * p)) / q ** 3 / variance ** 1.5,
    kurtosis: (theta * (1 + 11 * p + 11 * p * p + p ** 3)) / q ** 4 / variance ** 2,
    mode,
    mgf: (t) => {
      const s = Math.exp(t);
      return p * s < 1 ? Math.exp((theta * (s - 1)) / (1 - p * s)) : Infinity;
    },
    draw: (rng) => {
      let total = 0;
      for (let j = clusters(rng); j > 0; j--) {
        total += 1 + Math.floor(Math.log(openUniform(rng)) / lp);
      }
      return total;
    },
  });
}

/**
 * Wallenius noncentral hypergeometric distribution: objects are drawn one by one without
 * replacement, and each draw takes a success with the odds `odds` times its share.
 *
 * SciPy: `nchypergeom_wallenius(M, n, N, odds, loc)` with the same parameter order; Wolfram:
 * `WalleniusHypergeometricDistribution[draws, successes, population, odds]`.
 *
 * @param population - Population size
 * @param successes - Successes in the population
 * @param draws - Number of draws
 * @param odds - Odds ratio > 0; 1 gives the hypergeometric law
 * @param loc - Integer shift (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * walleniusHypergeometricDist(5, 2, 1, 3).pmf(1); // 3 * 2 / (3 * 2 + 3) = 2/3
 * ```
 */
export function walleniusHypergeometricDist(
  population: number,
  successes: number,
  draws: number,
  odds: number,
  loc: number = 0
): Distribution {
  const fn = 'walleniusHypergeometricDist';
  _noIgnoredOptions(fn, arguments, 5);
  population = requireCount(fn, 'population', population);
  successes = requireCount(fn, 'successes', successes);
  draws = requireCount(fn, 'draws', draws);
  odds = _numberArg(fn, 'odds', odds);
  loc = _numberArg(fn, 'loc', loc);
  if (successes > population) throw new RangeError(`${fn}: successes must not exceed population`);
  if (draws > population) throw new RangeError(`${fn}: draws must not exceed population`);
  requirePositive(fn, 'odds', odds);
  if (odds === 1) return withLocScale(hypergeometricDist(population, successes, draws), loc, 1);
  const others = population - successes;
  const lo = Math.max(0, draws - others);
  const hi = Math.min(draws, successes);
  const logC = (n: number, k: number): f64 => _lgamma(n + 1) - _lgamma(k + 1) - _lgamma(n - k + 1);
  /** Wallenius' integral over a race of exponential clocks, in the log of the time. */
  const logMass = (x: number): f64 => {
    const y = draws - x;
    const rate = odds * (successes - x) + (others - y);
    // Nothing is left at the end when every object is drawn.
    if (rate === 0) return 0;
    const f = (u: f64): f64 => {
      const t = Math.exp(u);
      const head = x === 0 ? 0 : x * Math.log(-Math.expm1(-odds * t));
      const tail = y === 0 ? 0 : y * Math.log(-Math.expm1(-t));
      return u - rate * t + head + tail;
    };
    const guess = Math.log((draws + 1) / (rate + draws));
    return (
      logC(successes, x) + logC(others, y) + Math.log(rate) + logConcaveIntegral(f, guess, 0.1)
    );
  };
  const logs = Array.from({ length: hi - lo + 1 }, (_, i) => logMass(lo + i));
  return withLocScale(defineTabulatedFamily(lo, Float64Array.from(logs, Math.exp)), loc, 1);
}
