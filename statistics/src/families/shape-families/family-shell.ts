import { type Complex } from '@danielsimonjr/mathts-core';
import { type Distribution, type f64 } from '../types.js';
import { buildDistribution } from '../family-core/distribution-builder.js';
import { quadGK } from '../family-core/quadrature.js';
import { log1mexp } from '../family-core/tail-math.js';
import { samplersFromDraw } from '../parametric-families/family-helper.js';
import { logUnimodalIntegral, solveLogTail } from './unimodal-integral.js';

/**
 * A continuous family given by what is specific to it. The functions are called only with
 * finite arguments strictly inside the support; the shell handles NaN and the outside.
 */
export interface TailedFamilySpec {
  /** Support `[a, b]`. */
  support: readonly [f64, f64];
  /** Log density inside the support. */
  logpdf: (x: f64) => f64;
  /** Log density at a finite support end (default `-Infinity`). */
  logpdfAtEnd?: (x: f64) => f64;
  /** Log CDF, accurate where the CDF is small. */
  logcdf: (x: f64) => f64;
  /** Log survival function, accurate where the survival function is small. */
  logsf: (x: f64) => f64;
  /** Closed-form quantile on `(0, 1)`; solved from the tails when omitted. */
  quantile?: (p: f64) => f64;
  /** Closed-form inverse survival function on `(0, 1)`. */
  isf?: (q: f64) => f64;
  /** Point and length that start the quantile solver (default: mean and standard deviation). */
  solverStart?: readonly [f64, f64];
  mean: f64;
  variance: f64;
  skewness: f64;
  kurtosis: f64;
  mode: f64;
  entropy?: () => f64;
  rawMoment?: (order: number) => f64;
  characteristicFunction?: (t: f64) => Complex;
  mgf?: (t: f64) => f64;
  /** One draw from a uniform `[0, 1)` source. */
  draw: (rng: () => number) => f64;
}

/**
 * Build a {@link Distribution} from a {@link TailedFamilySpec}. `defineContinuousFamily` of
 * `parametric-families/family-helper.ts` does this for a family with closed-form tails; here the
 * log tails are the primary functions, and a safeguarded Newton solver inverts them.
 */
export function tailedFamily(spec: TailedFamilySpec): Distribution {
  const [a, b] = spec.support;
  const inside = (f: (x: f64) => f64, atLow: f64, atHigh: f64) => {
    return (x: f64): f64 => {
      if (Number.isNaN(x)) return NaN;
      if (x <= a) return atLow;
      if (x >= b) return atHigh;
      return f(x);
    };
  };
  const logpdf = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x < a || x > b || !Number.isFinite(x)) return -Infinity;
    if (x === a || x === b) return spec.logpdfAtEnd ? spec.logpdfAtEnd(x) : -Infinity;
    return spec.logpdf(x);
  };
  // Near 1 a log probability is -exp(log of the other tail), which keeps its digits.
  const pair = (own: (x: f64) => f64, other: (x: f64) => f64) => {
    return (x: f64): f64 => {
      const v = own(x);
      return v > -0.5 ? Math.log1p(-Math.exp(Math.min(0, other(x)))) : v;
    };
  };
  const logcdf = inside(pair(spec.logcdf, spec.logsf), -Infinity, 0);
  const logsf = inside(pair(spec.logsf, spec.logcdf), 0, -Infinity);

  const std = Math.sqrt(spec.variance);
  const [start, step] = spec.solverStart ?? [spec.mean, std];
  const invert = (target: f64, upper: boolean): f64 =>
    solveLogTail(target, upper ? logsf : logcdf, logpdf, upper, spec.support, start, step);
  const lnHalf = -Math.LN2;
  /** Quantile from the log of the lower-tail or upper-tail probability. */
  const fromLog = (logp: f64, upper: boolean): f64 => {
    if (Number.isNaN(logp) || logp > 0) return NaN;
    if (logp === 0) return upper ? a : b;
    if (logp === -Infinity) return upper ? b : a;
    return logp > lnHalf ? invert(log1mexp(-logp), !upper) : invert(logp, upper);
  };
  const closed = (f: ((p: f64) => f64) | undefined, atZero: f64, atOne: f64, upper: boolean) => {
    return (p: f64): f64 => {
      if (Number.isNaN(p)) return NaN;
      if (upper && (p < 0 || p > 1)) return NaN;
      if (p <= 0) return atZero;
      if (p >= 1) return atOne;
      return f ? f(p) : p > 0.5 ? invert(Math.log1p(-p), !upper) : invert(Math.log(p), upper);
    };
  };

  return buildDistribution({
    kind: 'continuous',
    support: spec.support,
    pdf: (x) => (Number.isNaN(x) ? NaN : Math.exp(logpdf(x))),
    logpdf,
    cdf: inside((x) => Math.exp(logcdf(x)), 0, 1),
    logcdf,
    sf: inside((x) => Math.exp(logsf(x)), 1, 0),
    logsf,
    quantile: closed(spec.quantile, a, b, false),
    isf: closed(spec.isf, b, a, true),
    ilogcdf: (logp) => fromLog(logp, false),
    ilogccdf: (logq) => fromLog(logq, true),
    mean: spec.mean,
    variance: spec.variance,
    skewness: spec.skewness,
    kurtosis: spec.kurtosis,
    mode: spec.mode,
    entropy: spec.entropy,
    rawMoment: spec.rawMoment,
    characteristicFunction: spec.characteristicFunction,
    mgf: spec.mgf,
    ...samplersFromDraw(spec.draw),
  });
}

/** The two log tails of a unimodal log density, by scaled quadrature on each side of `x`. */
export function tailsFromLogDensity(
  logpdf: (x: f64) => f64,
  support: readonly [f64, f64],
  mode: f64,
  step: f64
): { logcdf: (x: f64) => f64; logsf: (x: f64) => f64 } {
  return {
    logcdf: (x) => logUnimodalIntegral(logpdf, support[0], x, mode, step),
    logsf: (x) => logUnimodalIntegral(logpdf, x, support[1], mode, step),
  };
}

/** Mean, variance, skewness and excess kurtosis of a normalized log density, by quadrature. */
export function momentsFromLogDensity(
  logpdf: (x: f64) => f64,
  lo: f64,
  hi: f64,
  center: f64
): { mean: f64; variance: f64; skewness: f64; kurtosis: f64 } {
  const opts = { absTol: 0, relTol: 1e-13, maxSubdivisions: 64 };
  // Each half keeps one sign, so the relative tolerance is meaningful on it.
  const about = (c: f64, order: number): f64 => {
    const g = (x: f64): f64 => Math.pow(x - c, order) * Math.exp(logpdf(x));
    return quadGK(g, lo, c, opts) + quadGK(g, c, hi, opts);
  };
  const mean = center + about(center, 1);
  const variance = about(mean, 2);
  return {
    mean,
    variance,
    skewness: about(mean, 3) / Math.pow(variance, 1.5),
    kurtosis: about(mean, 4) / (variance * variance) - 3,
  };
}

/** Entropy of a density on `(0, Infinity)` by quadrature in `ln x`, exact for a pole at 0. */
export function entropyInLog(logpdf: (x: f64) => f64, center: f64): f64 {
  const g = (u: f64): f64 => {
    const x = Math.exp(u);
    if (x === 0 || x === Infinity) return 0;
    const l = logpdf(x);
    return l === -Infinity ? 0 : -l * Math.exp(l + u);
  };
  return quadGK(g, -Infinity, Infinity, { absTol: 1e-13, relTol: 1e-13 }, Math.log(center));
}
