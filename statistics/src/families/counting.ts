import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { betaincClosedScalar, chooseScalar } from '@danielsimonjr/mathts-core/special';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _logFactorial } from './scalars.js';

// ======================================================================// hypergeometricDist / negativeBinomialDist (Wave 3 — stats completeness)
// ======================================================================
/** log C(n, r) = ln(n! / (r!·(n−r)!)) via log-factorials (integer args). */
function _logChoose(n: number, r: number): f64 {
  if (r < 0 || r > n) return -Infinity;
  return _logFactorial(n) - _logFactorial(r) - _logFactorial(n - r);
}

/** Inverse-transform sampler for a discrete distribution: smallest k with cdf(k) ≥ u. */
function _discreteSample(cdf: (k: f64) => f64, rng: () => number, cap: number): f64 {
  const u = rng();
  for (let k = 0; k <= cap; k++) {
    if (cdf(k) >= u) return k;
  }
  return cap;
}

/**
 * Hypergeometric distribution — the number of successes in `draws` samples drawn
 * WITHOUT replacement from a `population` containing `successes` successes.
 * `hypergeometricDist(population, successes, draws)` matches
 * `scipy.stats.hypergeom(M=population, n=successes, N=draws)`.
 *
 * @example hypergeometricDist(50, 5, 10).pmf(1) // 0.4313371972
 */
export function hypergeometricDist(
  population: number,
  successes: number,
  draws: number
): Distribution {
  _noIgnoredOptions('hypergeometricDist', arguments, 3);
  population = _numberArg('hypergeometricDist', 'population', population);
  successes = _numberArg('hypergeometricDist', 'successes', successes);
  draws = _numberArg('hypergeometricDist', 'draws', draws);
  if (![population, successes, draws].every((v) => Number.isInteger(v) && v >= 0)) {
    throw new Error(
      'hypergeometricDist: population, successes, draws must be non-negative integers'
    );
  }
  if (successes > population || draws > population) {
    throw new Error('hypergeometricDist: successes and draws cannot exceed population');
  }
  const M = population;
  const K = successes;
  const N = draws;
  const kMin = Math.max(0, N - (M - K));
  const kMax = Math.min(K, N);
  // Exact binomials when C(M,N) fits in a double (the common case → full
  // precision); fall back to the log path for very large populations.
  const useExact = M <= 1000;
  const pmf = (k: f64): f64 => {
    if (!Number.isInteger(k) || k < kMin || k > kMax) return 0;
    return useExact
      ? (chooseScalar(K, k) * chooseScalar(M - K, N - k)) / chooseScalar(M, N)
      : Math.exp(_logChoose(K, k) + _logChoose(M - K, N - k) - _logChoose(M, N));
  };
  const cdf = (k: f64): f64 => {
    if (k < kMin) return 0;
    const kk = Math.min(Math.floor(k), kMax);
    let sum = 0;
    for (let i = kMin; i <= kk; i++) sum += pmf(i);
    return Math.min(1, sum);
  };
  const mean = (N * K) / M;
  const variance = N * (K / M) * ((M - K) / M) * ((M - N) / (M - 1));
  return _withSampleCount({
    pdf: pmf,
    cdf,
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return kMin;
      if (p >= 1) return kMax;
      for (let k = kMin; k <= kMax; k++) if (cdf(k) >= p) return k;
      return kMax;
    },
    mean,
    variance,
    sample: () => _discreteSample(cdf, Math.random, kMax),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _discreteSample(cdf, rng, kMax);
        return out;
      }),
  });
}

/**
 * Negative-binomial distribution — the number of failures before the `r`-th
 * success in i.i.d. Bernoulli(`p`) trials. `negativeBinomialDist(r, p)` matches
 * `scipy.stats.nbinom(r, p)` (integer `r`).
 *
 * @example negativeBinomialDist(5, 0.4).pmf(3) // 0.0774144
 */
export function negativeBinomialDist(r: number, p: f64): Distribution {
  _noIgnoredOptions('negativeBinomialDist', arguments, 2);
  r = _numberArg('negativeBinomialDist', 'r', r);
  p = _numberArg('negativeBinomialDist', 'p', p);
  if (!Number.isInteger(r) || r < 1)
    throw new Error('negativeBinomialDist: r must be a positive integer');
  if (p <= 0 || p > 1) throw prefixedDomainError('negativeBinomialDist', 'p must be in (0, 1]');
  const pmf = (k: f64): f64 => {
    if (!Number.isInteger(k) || k < 0) return 0;
    return Math.exp(_logChoose(k + r - 1, k) + r * Math.log(p) + k * Math.log(1 - p));
  };
  // P(X ≤ k) = I_p(r, k+1) — regularized incomplete beta (matches scipy nbinom.cdf).
  const cdf = (k: f64): f64 => {
    if (k < 0) return 0;
    return Math.min(1, betaincClosedScalar(p, r, Math.floor(k) + 1));
  };
  const mean = (r * (1 - p)) / p;
  const variance = (r * (1 - p)) / (p * p);
  return _withSampleCount({
    pdf: pmf,
    cdf,
    quantile: (prob: f64) => {
      if (prob !== prob) return NaN;
      if (prob <= 0) return 0;
      if (prob >= 1) return Infinity;
      let cumul = 0;
      for (let k = 0; k < 100000; k++) {
        cumul += pmf(k);
        if (cumul >= prob) return k;
      }
      return Infinity;
    },
    mean,
    variance,
    sample: () =>
      _discreteSample(cdf, Math.random, Math.ceil(mean + 20 * Math.sqrt(variance) + 20)),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        const cap = Math.ceil(mean + 20 * Math.sqrt(variance) + 20);
        for (let j = 0; j < count; j++) out[j] = _discreteSample(cdf, rng, cap);
        return out;
      }),
  });
}
