import { Complex } from '@danielsimonjr/mathts-core';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, betaincClosedScalar, digammaScalar } from '@danielsimonjr/mathts-core/special';
import { invertContinuousQuantile } from './scalars.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gammaRandom, _gammaRandomRng } from './random.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { SADDLE_POINT_FROM, logBetaKernel } from './shape-families/saddle-point.js';
import { quadGK } from './family-core/quadrature.js';
import { invertContinuousSf, logBetaincScalar } from './family-core/tail-math.js';

// ======================================================================// betaDist
// ======================================================================
/**
 * Create a Beta distribution object.
 *
 * SciPy: `scipy.stats.beta(alpha, beta)`.
 *
 * @param alpha - Shape parameter alpha > 0
 * @param beta_ - Shape parameter beta > 0
 * @returns Distribution object
 *
 * @example
 * const d = betaDist(2, 5);
 * d.mean // 2/7
 */
export function betaDist(alpha: f64, beta_: f64): Distribution {
  _noIgnoredOptions('betaDist', arguments, 2);
  alpha = _numberArg('betaDist', 'alpha', alpha);
  beta_ = _numberArg('betaDist', 'beta_', beta_);
  if (alpha <= 0 || beta_ <= 0)
    throw prefixedDomainError('betaDist', 'alpha and beta must be positive');
  const ab = alpha + beta_;
  const lnB = _lgamma(alpha) + _lgamma(beta_) - _lgamma(ab);
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      const ga = _gammaRandomRng(alpha, rng);
      const gb = _gammaRandomRng(beta_, rng);
      out[i] = ga / (ga + gb);
    }
    return out;
  };

  const cdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return betaincClosedScalar(x, alpha, beta_);
  };
  const sfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0) return 1;
    if (x >= 1) return 0;
    return betaincClosedScalar(1 - x, beta_, alpha, x);
  };
  const tails = { cdf: cdfFn, sf: sfFn };

  const modeVal =
    alpha > 1 && beta_ > 1
      ? (alpha - 1) / (ab - 2)
      : alpha <= 1 && beta_ > 1
        ? 0
        : alpha > 1 && beta_ <= 1
          ? 1
          : alpha === 1 && beta_ === 1
            ? 0.5
            : NaN;

  const skewness =
    (2 * (beta_ - alpha) * Math.sqrt(ab + 1)) / ((ab + 2) * Math.sqrt(alpha * beta_));
  const kurtosis =
    (6 * ((alpha - beta_) ** 2 * (ab + 1) - alpha * beta_ * (ab + 2))) /
    (alpha * beta_ * (ab + 2) * (ab + 3));

  /** Log density inside `(0, 1)`; the saddle-point form does not cancel for large parameters. */
  const interiorLogPdf = (x: f64): f64 =>
    alpha + beta_ >= SADDLE_POINT_FROM
      ? logBetaKernel(x, 1 - x, alpha, beta_) - Math.log(x) - Math.log1p(-x)
      : (alpha - 1) * Math.log(x) + (beta_ - 1) * Math.log1p(-x) - lnB;

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: 1,
    support: [0, 1],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < 0 || x > 1) return 0;
      if (x === 0) return alpha < 1 ? Infinity : alpha === 1 ? Math.exp(-lnB) : 0;
      if (x === 1) return beta_ < 1 ? Infinity : beta_ === 1 ? Math.exp(-lnB) : 0;
      return Math.exp(interiorLogPdf(x));
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < 0 || x > 1) return -Infinity;
      if (x === 0) return alpha < 1 ? Infinity : alpha === 1 ? -lnB : -Infinity;
      if (x === 1) return beta_ < 1 ? Infinity : beta_ === 1 ? -lnB : -Infinity;
      return interiorLogPdf(x);
    },
    cdf: cdfFn,
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return -Infinity;
      if (x >= 1) return 0;
      return logBetaincScalar(x, alpha, beta_);
    },
    sf: sfFn,
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 0;
      if (x >= 1) return -Infinity;
      return logBetaincScalar(1 - x, beta_, alpha, x);
    },
    quantile: (p: f64) => {
      if (Number.isNaN(alpha) || Number.isNaN(beta_) || Number.isNaN(p)) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return 1;
      return invertContinuousQuantile(p, tails, 'unit', { lo: 0, hi: 1 });
    },
    isf: (q: f64) => {
      if (Number.isNaN(alpha) || Number.isNaN(beta_) || Number.isNaN(q) || q < 0 || q > 1)
        return NaN;
      if (q === 0) return 1;
      if (q === 1) return 0;
      return invertContinuousSf(q, tails, 'unit', { lo: 0, hi: 1 });
    },
    mean: alpha / ab,
    variance: (alpha * beta_) / (ab * ab * (ab + 1)),
    skewness,
    kurtosis,
    mode: modeVal,
    entropy: () =>
      lnB -
      (alpha - 1) * digammaScalar(alpha) -
      (beta_ - 1) * digammaScalar(beta_) +
      (ab - 2) * digammaScalar(ab),
    rawMoment: (n: number) => {
      let prod = 1;
      for (let r = 0; r < n; r++) prod *= (alpha + r) / (ab + r);
      return prod;
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      if (t === 0) return 1;
      // Confluent hypergeometric 1F1(alpha; alpha + beta; t) via power series for moderate |t|.
      if (Math.abs(t) <= 40) {
        let sum = 1;
        let term = 1;
        for (let k = 1; k <= 300; k++) {
          term *= ((alpha + k - 1) * t) / ((ab + k - 1) * k);
          sum += term;
          if (Math.abs(term) <= 1e-16 * Math.abs(sum)) break;
        }
        return sum;
      }
      // For large |t|, evaluate directly by Gauss-Kronrod quadrature on [0, 1].
      return quadGK(
        (x) => {
          if (x <= 0 || x >= 1) return 0;
          return Math.exp(t * x + (alpha - 1) * Math.log(x) + (beta_ - 1) * Math.log1p(-x) - lnB);
        },
        0,
        1
      );
    },
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      if (t === 0) return new Complex(1, 0);
      if (Math.abs(t) <= 30) {
        // 1F1(alpha; alpha + beta; i * t) power series
        let re = 1;
        let im = 0;
        let termRe = 1;
        let termIm = 0;
        for (let k = 1; k <= 300; k++) {
          const factor = ((alpha + k - 1) * t) / ((ab + k - 1) * k);
          // multiply (termRe + i*termIm) by i * factor => (-termIm * factor, termRe * factor)
          const nextRe = -termIm * factor;
          const nextIm = termRe * factor;
          termRe = nextRe;
          termIm = nextIm;
          re += termRe;
          im += termIm;
          if (Math.hypot(termRe, termIm) <= 1e-16 * Math.hypot(re, im)) break;
        }
        return new Complex(re, im);
      }
      // Kummer transformation/quadrature fallback via default buildDistribution expect
      const d = betaDist(alpha, beta_);
      return new Complex(
        d.expect((x) => Math.cos(t * x)),
        d.expect((x) => Math.sin(t * x))
      );
    },
    sample: () => {
      const ga = _gammaRandom(alpha);
      const gb = _gammaRandom(beta_);
      return ga / (ga + gb);
    },
    drawBatch,
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('beta', [alpha, beta_], n, opts, drawBatch),
  });
}
