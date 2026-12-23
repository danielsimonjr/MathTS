import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { quadGK } from '../family-core/quadrature.js';
import { normalLogCdfStd, normalSfStd } from '../family-core/tail-math.js';
import { gammaSampleRng, normalSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  defineContinuousFamily,
  numericMode,
  requirePositive,
  shapeFromRawMoments,
} from '../parametric-families/family-helper.js';
import { logConcaveIntegral } from './log-concave-sum.js';
import { tabulatedSampler } from './tabulated-sampler.js';

const LN_SQRT_2PI = 0.9189385332046728;

/** `ln(Phi(z) - Phi(z - w))` for `w > 0`, from the tail in which the difference is relative. */
function logWindow(z: f64, w: f64): f64 {
  const d = z < w / 2 ? normalSfStd(-z) - normalSfStd(w - z) : normalSfStd(z - w) - normalSfStd(z);
  return Math.log(d);
}

const logNormalPdf = (z: f64): f64 => -LN_SQRT_2PI - 0.5 * z * z;

/** The logs of the distribution function, survival function and density of a normal range. */
function rangeKernels(k: number): Record<'cdf' | 'sf' | 'pdf', (w: f64) => f64> {
  const logK = Math.log(k);
  const integral = (f: (z: f64) => f64, guess: f64): f64 => logConcaveIntegral(f, guess, 0.4);
  return {
    cdf: (w) => logK + integral((z) => logNormalPdf(z) + (k - 1) * logWindow(z, w), w / 2),
    sf: (w) =>
      logK +
      integral(
        (z) => {
          // Phi(z)^(k-1) - (Phi(z) - Phi(z - w))^(k-1)
          const lp = normalLogCdfStd(z);
          const ratio = Math.exp(normalLogCdfStd(z - w) - lp);
          const gap = -Math.expm1((k - 1) * Math.log1p(-ratio));
          return logNormalPdf(z) + (k - 1) * lp + Math.log(gap);
        },
        w / 2 + 0.5
      ),
    pdf: (w) =>
      logK +
      Math.log(k - 1) +
      integral(
        (z) =>
          logNormalPdf(z) + logNormalPdf(z - w) + (k - 2 === 0 ? 0 : (k - 2) * logWindow(z, w)),
        w / 2
      ),
  };
}

/**
 * Studentized range distribution: the range of `k` independent standard normal variables, divided
 * by an independent `sqrt(chi2(df) / df)`. SciPy: `studentized_range(k, df)`.
 *
 * Every function is a quadrature with a relative error of about 1e-10, also in the far upper tail;
 * one value takes a few milliseconds, a quantile about ten times as much.
 *
 * @param k - Number of groups, a real number >= 2
 * @param df - Degrees of freedom > 0, or `Infinity` for the range itself
 * @returns A {@link Distribution} object on `[0, Infinity)`
 *
 * @example
 * ```ts
 * studentizedRangeDist(3, 10).quantile(0.95); // 3.8776...
 * ```
 */
export function studentizedRangeDist(k: number, df: number): Distribution {
  const fn = 'studentizedRangeDist';
  _noIgnoredOptions(fn, arguments, 2);
  k = _numberArg(fn, 'k', k);
  df = _numberArg(fn, 'df', df);
  if (!(k >= 2 && k < Infinity)) throw prefixedDomainError(fn, 'k must be finite and at least 2');
  if (df !== Infinity) requirePositive(fn, 'df', df);
  const range = rangeKernels(k);
  // u = ln(U) with U^2 = chi2(df) / df; its density is smooth and log-concave for every df.
  const logNorm = Math.LN2 + (df / 2) * Math.log(df / 2) - _lgamma(df / 2);
  const average = (kernel: (w: f64) => f64, q: f64, power: number): f64 =>
    df === Infinity
      ? kernel(q)
      : logConcaveIntegral(
          (u) => {
            const w = q * Math.exp(u);
            if (w < 1e-8 || w > 1e8) return -Infinity;
            return logNorm + (df + power) * u - (df / 2) * Math.exp(2 * u) + kernel(w);
          },
          Math.min(0, Math.log(5 / q)),
          0.12
        );
  const logpdf = (q: f64): f64 =>
    q === 0 ? (k === 2 ? logDensityAtZero() : -Infinity) : average(range.pdf, q, 1);
  // For k = 2 the law is sqrt(2) |T| with a Student t variable T.
  const logDensityAtZero = (): f64 =>
    Math.LN2 / 2 +
    (df === Infinity
      ? -LN_SQRT_2PI
      : _lgamma((df + 1) / 2) - _lgamma(df / 2) - 0.5 * Math.log(df * Math.PI));
  const logcdf = (q: f64): f64 => Math.min(0, average(range.cdf, q, 0));
  const logsf = (q: f64): f64 => Math.min(0, average(range.sf, q, 0));
  const rangeMoment = (n: number): f64 => {
    const f = (w: f64): f64 => (w === 0 ? 0 : n * w ** (n - 1) * Math.exp(range.sf(w)));
    const opts = { absTol: 0, relTol: 1e-11, maxSubdivisions: 60 };
    return quadGK(f, 0, 3, opts) + quadGK(f, 3, 12, opts) + quadGK(f, 12, 50, opts);
  };
  const raw = (n: number): f64 => {
    if (df === Infinity) return rangeMoment(n);
    if (!(n < df)) return Infinity;
    return (
      rangeMoment(n) *
      Math.exp((n / 2) * Math.log(df / 2) + _lgamma((df - n) / 2) - _lgamma(df / 2))
    );
  };
  const shape = shapeFromRawMoments(raw);
  const law: Distribution = defineContinuousFamily({
    support: [0, Infinity],
    logpdf,
    cdf: (q) => Math.exp(logcdf(q)),
    sf: (q) => Math.exp(logsf(q)),
    logcdf,
    logsf,
    bracket: [0, 4],
    ...shape,
    mode: k === 2 ? 0 : numericMode(logpdf, 0, 8, 16),
    rawMoment: raw,
    draw: (rng) => (Number.isInteger(k) ? drawRange(rng) : sampler(rng)),
  });
  const drawRange = (rng: () => number): f64 => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < k; i++) {
      const z = normalSampleRng(rng);
      if (z < lo) lo = z;
      if (z > hi) hi = z;
    }
    return df === Infinity
      ? hi - lo
      : (hi - lo) / Math.sqrt((2 * gammaSampleRng(df / 2, rng)) / df);
  };
  const sampler = tabulatedSampler({
    cdf: law.cdf,
    pdf: law.pdf,
    quantile: law.quantile,
    isf: law.isf,
    range: () => [0, law.isf(1e-3)],
    cells: 200,
  });
  return law;
}
