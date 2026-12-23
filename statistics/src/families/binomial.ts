import { Complex } from '@danielsimonjr/mathts-core';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, betaincClosedScalar } from '@danielsimonjr/mathts-core/special';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { SADDLE_POINT_FROM, logBinomialMass } from './shape-families/saddle-point.js';
import {
  invertDiscreteIsf,
  invertDiscreteQuantile,
  logBetaincScalar,
} from './family-core/tail-math.js';

// ======================================================================// binomialDist
// ======================================================================
/**
 * Create a Binomial distribution object.
 *
 * SciPy: `scipy.stats.binom(n, p)`.
 *
 * @param n - Number of trials (non-negative integer)
 * @param p - Success probability (0 <= p <= 1)
 * @returns Distribution object
 *
 * @example
 * const d = binomialDist(10, 0.5);
 * d.mean // 5
 */
export function binomialDist(n: number, p: f64): Distribution {
  _noIgnoredOptions('binomialDist', arguments, 2);
  n = _numberArg('binomialDist', 'n', n);
  p = _numberArg('binomialDist', 'p', p);
  if (!Number.isInteger(n) || n < 0)
    throw new Error('binomialDist: n must be a non-negative integer');
  if (p < 0 || p > 1) throw prefixedDomainError('binomialDist', 'p must be in [0, 1]');
  const q = 1 - p;
  const lgN1 = _lgamma(n + 1);
  const logP = p > 0 ? Math.log(p) : -Infinity;
  const logQ = q > 0 ? Math.log1p(-p) : -Infinity;
  const mean = n * p;
  const variance = n * p * q;
  const drawBatch = (sz: number, rng: () => number): Float64Array => {
    const out = new Float64Array(sz);
    for (let j = 0; j < sz; j++) {
      let successes = 0;
      for (let i = 0; i < n; i++) {
        if (rng() < p) successes++;
      }
      out[j] = successes;
    }
    return out;
  };

  const logpmfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (!Number.isInteger(k) || k < 0 || k > n) return -Infinity;
    if (p === 0) return k === 0 ? 0 : -Infinity;
    if (p === 1) return k === n ? 0 : -Infinity;
    if (n >= SADDLE_POINT_FROM) return logBinomialMass(k, n, p);
    const logC = lgN1 - _lgamma(k + 1) - _lgamma(n - k + 1);
    return logC + k * logP + (n - k) * logQ;
  };
  const pmfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    const lp = logpmfFn(k);
    return lp === -Infinity ? 0 : Math.exp(lp);
  };
  const cdfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < 0) return 0;
    if (k >= n) return 1;
    if (p === 0) return 1;
    if (p === 1) return 0;
    const kInt = Math.floor(k);
    return betaincClosedScalar(q, n - kInt, kInt + 1, p);
  };
  const sfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < 0) return 1;
    if (k >= n) return 0;
    if (p === 0) return 0;
    if (p === 1) return 1;
    const kInt = Math.floor(k);
    return betaincClosedScalar(p, kInt + 1, n - kInt, q);
  };

  return buildDistribution({
    kind: 'discrete',
    loc: 0,
    scale: 1,
    support: [0, n],
    pdf: pmfFn,
    logpdf: logpmfFn,
    cdf: cdfFn,
    logcdf: (k: f64) => {
      if (Number.isNaN(k)) return NaN;
      if (k < 0) return -Infinity;
      if (k >= n) return 0;
      if (p === 0) return 0;
      if (p === 1) return -Infinity;
      const kInt = Math.floor(k);
      return logBetaincScalar(q, n - kInt, kInt + 1, p);
    },
    sf: sfFn,
    logsf: (k: f64) => {
      if (Number.isNaN(k)) return NaN;
      if (k < 0) return 0;
      if (k >= n) return -Infinity;
      if (p === 0) return -Infinity;
      if (p === 1) return 0;
      const kInt = Math.floor(k);
      return logBetaincScalar(p, kInt + 1, n - kInt, q);
    },
    quantile: (prob: f64) => {
      if (Number.isNaN(prob)) return NaN;
      if (prob <= 0) return 0;
      if (prob >= 1) return n;
      return invertDiscreteQuantile(prob, cdfFn, 0, n, mean);
    },
    isf: (prob: f64) => invertDiscreteIsf(prob, sfFn, 0, n, mean),
    mean,
    variance,
    skewness: variance > 0 ? (1 - 2 * p) / Math.sqrt(variance) : NaN,
    kurtosis: variance > 0 ? (1 - 6 * p * q) / variance : NaN,
    mode: p === 1 ? n : Math.floor((n + 1) * p),
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      const base = new Complex(q + p * Math.cos(t), p * Math.sin(t));
      return base.pow(n);
    },
    mgf: (t: f64) => (Number.isNaN(t) ? NaN : Math.pow(q + p * Math.exp(t), n)),
    cgf: (t: f64) => {
      const x = p * Math.expm1(t);
      if (p === 0 || Math.abs(x) < 0.5) return n * (p === 0 ? 0 : Math.log1p(x));
      if (q === 0) return n * t;
      return n * (t > 0 ? t + Math.log(p + q * Math.exp(-t)) : Math.log(q + p * Math.exp(t)));
    },
    fmgf: (t: f64) => (Number.isNaN(t) ? NaN : Math.pow(q + p * t, n)),
    sample: () => {
      let successes = 0;
      for (let i = 0; i < n; i++) {
        if (Math.random() < p) successes++;
      }
      return successes;
    },
    drawBatch,
    sampleN: (count: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], count, opts, drawBatch),
  });
}
