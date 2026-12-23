import { Complex } from '@danielsimonjr/mathts-core';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, betaincClosedScalar, chooseScalar } from '@danielsimonjr/mathts-core/special';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import {
  invertDiscreteIsf,
  invertDiscreteQuantile,
  logBetaincScalar,
  logSumExpArray,
} from './family-core/tail-math.js';

// ======================================================================// hypergeometricDist / negativeBinomialDist (Wave 3 — stats completeness)
// ======================================================================
/** Exact log C(n, r) via double-double lgamma. */
function _logChoose(n: number, r: number): f64 {
  if (r < 0 || r > n) return -Infinity;
  return _lgamma(n + 1) - _lgamma(r + 1) - _lgamma(n - r + 1);
}

/** Inverse-transform sampler for a discrete distribution: smallest k with cdf(k) >= u. */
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
  const useExact = M <= 1000;
  const logDenom = _logChoose(M, N);

  const logpmf = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (!Number.isInteger(k) || k < kMin || k > kMax) return -Infinity;
    return _logChoose(K, k) + _logChoose(M - K, N - k) - logDenom;
  };
  const pmf = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (!Number.isInteger(k) || k < kMin || k > kMax) return 0;
    return useExact
      ? (chooseScalar(K, k) * chooseScalar(M - K, N - k)) / chooseScalar(M, N)
      : Math.exp(logpmf(k));
  };
  const cdf = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < kMin) return 0;
    if (k >= kMax) return 1;
    const kk = Math.floor(k);
    let sum = 0;
    for (let i = kMin; i <= kk; i++) sum += pmf(i);
    return Math.min(1, sum);
  };
  const sf = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < kMin) return 1;
    if (k >= kMax) return 0;
    const kk = Math.floor(k);
    let sum = 0;
    for (let i = kk + 1; i <= kMax; i++) sum += pmf(i);
    return Math.min(1, sum);
  };
  const logcdf = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < kMin) return -Infinity;
    if (k >= kMax) return 0;
    const kk = Math.floor(k);
    const logs: f64[] = [];
    for (let i = kMin; i <= kk; i++) logs.push(logpmf(i));
    return Math.min(0, logSumExpArray(logs));
  };
  const logsf = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < kMin) return 0;
    if (k >= kMax) return -Infinity;
    const kk = Math.floor(k);
    const logs: f64[] = [];
    for (let i = kk + 1; i <= kMax; i++) logs.push(logpmf(i));
    return Math.min(0, logSumExpArray(logs));
  };

  const mean = M === 0 ? 0 : (N * K) / M;
  const variance = M <= 1 ? 0 : N * (K / M) * ((M - K) / M) * ((M - N) / (M - 1));
  const skewness =
    variance > 0 && M > 2
      ? ((M - 2 * K) * Math.sqrt(M - 1) * (M - 2 * N)) /
        (Math.sqrt(N * K * (M - K) * (M - N)) * (M - 2))
      : NaN;
  const kurtosis =
    variance > 0 && M > 3
      ? ((M - 1) * M * M * (M * (M + 1) - 6 * K * (M - K) - 6 * N * (M - N)) +
          6 * N * K * (M - K) * (M - N) * (5 * M - 6)) /
        (N * K * (M - K) * (M - N) * (M - 2) * (M - 3))
      : NaN;
  const modeVal = Math.min(kMax, Math.max(kMin, Math.floor(((N + 1) * (K + 1)) / (M + 2))));

  return buildDistribution({
    kind: 'discrete',
    loc: 0,
    scale: 1,
    support: [kMin, kMax],
    pdf: pmf,
    logpdf: logpmf,
    cdf,
    logcdf,
    sf,
    logsf,
    quantile: (p: f64) => {
      if (Number.isNaN(p)) return NaN;
      if (p <= 0) return kMin;
      if (p >= 1) return kMax;
      return invertDiscreteQuantile(p, cdf, kMin, kMax, mean);
    },
    isf: (q: f64) => invertDiscreteIsf(q, sf, kMin, kMax, mean),
    mean,
    variance,
    skewness,
    kurtosis,
    mode: modeVal,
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
 * `scipy.stats.nbinom(r, p)`. Any real `r > 0` works (the Polya distribution, a gamma mixture
 * of Poisson laws).
 *
 * @example negativeBinomialDist(5, 0.4).pmf(3) // 0.0774144
 */
export function negativeBinomialDist(r: number, p: f64): Distribution {
  _noIgnoredOptions('negativeBinomialDist', arguments, 2);
  r = _numberArg('negativeBinomialDist', 'r', r);
  p = _numberArg('negativeBinomialDist', 'p', p);
  if (!(r > 0) || r === Infinity) {
    throw new Error('negativeBinomialDist: r must be positive and finite');
  }
  if (p <= 0 || p > 1) throw prefixedDomainError('negativeBinomialDist', 'p must be in (0, 1]');

  const q = 1 - p;
  const logP = Math.log(p);
  const logQ = q > 0 ? Math.log1p(-p) : -Infinity;
  const lgR = _lgamma(r);

  const logpmf = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (!Number.isInteger(k) || k < 0) return -Infinity;
    if (p === 1) return k === 0 ? 0 : -Infinity;
    return _lgamma(k + r) - lgR - _lgamma(k + 1) + r * logP + k * logQ;
  };
  const pmf = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    const lp = logpmf(k);
    return lp === -Infinity ? 0 : Math.exp(lp);
  };
  // P(X <= k) = I_p(r, k + 1), P(X > k) = I_{1 - p}(k + 1, r)
  const cdf = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < 0) return 0;
    if (k === Infinity || p === 1) return 1;
    return Math.min(1, betaincClosedScalar(p, r, Math.floor(k) + 1, q));
  };
  const sf = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < 0) return 1;
    if (k === Infinity || p === 1) return 0;
    return Math.min(1, betaincClosedScalar(q, Math.floor(k) + 1, r, p));
  };

  const mean = (r * q) / p;
  const variance = (r * q) / (p * p);

  return buildDistribution({
    kind: 'discrete',
    loc: 0,
    scale: 1,
    support: [0, Infinity],
    pdf: pmf,
    logpdf: logpmf,
    cdf,
    logcdf: (k: f64) => {
      if (Number.isNaN(k)) return NaN;
      if (k < 0) return -Infinity;
      if (k === Infinity || p === 1) return 0;
      return logBetaincScalar(p, r, Math.floor(k) + 1, q);
    },
    sf,
    logsf: (k: f64) => {
      if (Number.isNaN(k)) return NaN;
      if (k < 0) return 0;
      if (k === Infinity || p === 1) return -Infinity;
      return logBetaincScalar(q, Math.floor(k) + 1, r, p);
    },
    quantile: (prob: f64) => {
      if (Number.isNaN(prob)) return NaN;
      if (prob <= 0) return 0;
      if (prob >= 1) return Infinity;
      if (p === 1) return 0;
      return invertDiscreteQuantile(prob, cdf, 0, Infinity, mean);
    },
    isf: (prob: f64) => {
      if (Number.isNaN(prob) || prob < 0 || prob > 1) return NaN;
      if (p === 1) return prob === 0 ? Infinity : 0;
      return invertDiscreteIsf(prob, sf, 0, Infinity, mean);
    },
    mean,
    variance,
    skewness: q > 0 ? (2 - p) / Math.sqrt(r * q) : NaN,
    kurtosis: q > 0 ? 6 / r + (p * p) / (r * q) : NaN,
    mode: r > 1 && q > 0 ? Math.floor(((r - 1) * q) / p) : 0,
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      const denom = new Complex(1 - q * Math.cos(t), -q * Math.sin(t));
      return new Complex(p, 0).div(denom).pow(r);
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      if (q === 0) return 1;
      const qe = q * Math.exp(t);
      return qe < 1 ? Math.pow(p / (1 - qe), r) : Infinity;
    },
    cgf: (t: f64) => {
      if (q === 0) return 0;
      const s = 1 - q * Math.exp(t);
      return s <= 0 ? Infinity : r * (logP - Math.log(s));
    },
    fmgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      if (q === 0) return 1;
      return q * t < 1 ? Math.pow(p / (1 - q * t), r) : Infinity;
    },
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
