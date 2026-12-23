import { Complex } from '@danielsimonjr/mathts-core';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, gammaincScalar, gammaincpScalar } from '@danielsimonjr/mathts-core/special';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { stirlingSecondTable } from './family-core/moments-engine.js';
import { SADDLE_POINT_FROM, logPoissonMass } from './shape-families/saddle-point.js';
import {
  invertDiscreteIsf,
  invertDiscreteQuantile,
  logGammaincScalar,
  logGammaincpScalar,
} from './family-core/tail-math.js';

// ======================================================================// poissonDist
// ======================================================================
/** Largest mean of one run of Knuth's algorithm; `exp(-mean)` underflows above 745. */
const MAX_KNUTH_MEAN = 500;

/** One draw: Knuth's algorithm, for a large mean as a sum of independent parts. */
function drawPoisson(lambda: f64, rng: () => number): number {
  let count = 0;
  for (let rest = lambda; rest > 0; rest -= MAX_KNUTH_MEAN) {
    const limit = Math.exp(-Math.min(rest, MAX_KNUTH_MEAN));
    for (let product = rng(); product > limit; product *= rng()) count++;
  }
  return count;
}

/**
 * Create a Poisson distribution object.
 *
 * SciPy: `scipy.stats.poisson(lambda)`.
 *
 * @param lambda - Rate parameter (positive)
 * @returns Distribution object
 *
 * @example
 * const d = poissonDist(5);
 * d.mean // 5
 */
export function poissonDist(lambda: f64): Distribution {
  _noIgnoredOptions('poissonDist', arguments, 1);
  lambda = _numberArg('poissonDist', 'lambda', lambda);
  if (lambda <= 0) throw prefixedDomainError('poissonDist', 'lambda must be positive');
  const logLambda = Math.log(lambda);
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    for (let j = 0; j < count; j++) out[j] = drawPoisson(lambda, rng);
    return out;
  };

  const logpmfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (!Number.isInteger(k) || k < 0) return -Infinity;
    if (k >= SADDLE_POINT_FROM) return logPoissonMass(lambda, k);
    return k * logLambda - lambda - _lgamma(k + 1);
  };
  const pmfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    const lp = logpmfFn(k);
    return lp === -Infinity ? 0 : Math.exp(lp);
  };
  // P(X <= k) = Q(k + 1, lambda), P(X > k) = P(k + 1, lambda)
  const cdfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < 0) return 0;
    if (k === Infinity) return 1;
    return gammaincpScalar(Math.floor(k) + 1, lambda);
  };
  const sfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < 0) return 1;
    if (k === Infinity) return 0;
    return gammaincScalar(Math.floor(k) + 1, lambda);
  };

  return buildDistribution({
    kind: 'discrete',
    loc: 0,
    scale: 1,
    support: [0, Infinity],
    pdf: pmfFn,
    logpdf: logpmfFn,
    cdf: cdfFn,
    logcdf: (k: f64) => {
      if (Number.isNaN(k)) return NaN;
      if (k < 0) return -Infinity;
      if (k === Infinity) return 0;
      return logGammaincpScalar(Math.floor(k) + 1, lambda);
    },
    sf: sfFn,
    logsf: (k: f64) => {
      if (Number.isNaN(k)) return NaN;
      if (k < 0) return 0;
      if (k === Infinity) return -Infinity;
      return logGammaincScalar(Math.floor(k) + 1, lambda);
    },
    quantile: (p: f64) => {
      if (Number.isNaN(p)) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      return invertDiscreteQuantile(p, cdfFn, 0, Infinity, lambda);
    },
    isf: (q: f64) => invertDiscreteIsf(q, sfFn, 0, Infinity, lambda),
    mean: lambda,
    variance: lambda,
    skewness: 1 / Math.sqrt(lambda),
    kurtosis: 1 / lambda,
    mode: Math.floor(lambda),
    rawMoment: (n: number) => {
      // Touchard polynomial T_n(lambda) = sum_{k=1}^n S(n, k) * lambda^k
      const S = stirlingSecondTable(n);
      let sum = 0;
      let powL = lambda;
      for (let k = 1; k <= n; k++) {
        sum += S[n][k] * powL;
        powL *= lambda;
      }
      return sum;
    },
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      const re = lambda * (Math.cos(t) - 1);
      const im = lambda * Math.sin(t);
      const mag = Math.exp(re);
      return new Complex(mag * Math.cos(im), mag * Math.sin(im));
    },
    mgf: (t: f64) => (Number.isNaN(t) ? NaN : Math.exp(lambda * Math.expm1(t))),
    cgf: (t: f64) => lambda * Math.expm1(t),
    fmgf: (t: f64) => (Number.isNaN(t) ? NaN : Math.exp(lambda * (t - 1))),
    cumulant: (n: number) => {
      if (!Number.isInteger(n) || n < 1) {
        throw new RangeError(`cumulant: order must be a positive integer (got ${n})`);
      }
      return lambda;
    },
    sample: () => drawPoisson(lambda, Math.random),
    drawBatch,
    sampleN: (n: number, opts?: SampleNOptions) => _sampleNDispatch(null, [], n, opts, drawBatch),
  });
}
