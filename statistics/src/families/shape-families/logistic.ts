import { Complex } from '@danielsimonjr/mathts-core';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { tailedFamily } from './family-shell.js';
import { openUniform } from '../parametric-families/family-helper.js';

/** `-ln(1 + exp(-z))`, the log CDF of the standard logistic law. */
function logSigmoid(z: f64): f64 {
  return z >= 0 ? -Math.log1p(Math.exp(-z)) : z - Math.log1p(Math.exp(z));
}

/** `ln(p / (1 - p))`. */
function logit(p: f64): f64 {
  return Math.log(p) - Math.log1p(-p);
}

/**
 * Logistic distribution with CDF `1 / (1 + exp(-(x - mu) / s))`.
 *
 * SciPy: `scipy.stats.logistic(mu, s)`. Wolfram: `LogisticDistribution[mu, s]`.
 *
 * @param mu - Location (mean), default 0
 * @param s - Scale (positive), default 1
 * @returns Distribution object
 *
 * @example
 * logisticDist(0, 1).quantile(0.9) // ln 9
 */
export function logisticDist(mu: f64 = 0, s: f64 = 1): Distribution {
  _noIgnoredOptions('logisticDist', arguments, 2);
  mu = _numberArg('logisticDist', 'mu', mu);
  s = _numberArg('logisticDist', 's', s);
  if (!Number.isFinite(mu)) throw prefixedDomainError('logisticDist', 'mu must be finite');
  if (!(s > 0) || s === Infinity) {
    throw prefixedDomainError('logisticDist', 's must be a finite positive number');
  }
  return tailedFamily({
    support: [-Infinity, Infinity],
    logpdf: (z) => -Math.abs(z) - 2 * Math.log1p(Math.exp(-Math.abs(z))),
    logcdf: logSigmoid,
    logsf: (z) => logSigmoid(-z),
    quantile: logit,
    isf: (q) => -logit(q),
    mean: 0,
    variance: (Math.PI * Math.PI) / 3,
    skewness: 0,
    kurtosis: 1.2,
    mode: 0,
    entropy: () => 2,
    characteristicFunction: (t) => {
      const u = Math.PI * Math.abs(t);
      return new Complex(u === 0 ? 1 : (2 * u * Math.exp(-u)) / -Math.expm1(-2 * u), 0);
    },
    mgf: (t) => {
      if (Number.isNaN(t)) return NaN;
      if (Math.abs(t) >= 1) return Infinity;
      return t === 0 ? 1 : (Math.PI * t) / Math.sin(Math.PI * t);
    },
    draw: (rng) => logit(openUniform(rng)),
  }).withLocScale(mu, s);
}

/**
 * Log-logistic (Fisk) distribution with CDF `1 / (1 + (x / scale)^(-shape))` for `x > 0`.
 *
 * Wolfram: `LogLogisticDistribution[shape, scale]`. SciPy: `fisk(shape, scale=scale)`.
 * MATLAB `LoglogisticDistribution(mu, sigma)` is `logLogisticDist(1 / sigma, exp(mu))`;
 * `makedist('Loglogistic', { mu, sigma })` takes the MATLAB parameters.
 *
 * The mean is infinite for `shape <= 1`, the variance for `shape <= 2`; moments that do not
 * exist beyond that are NaN.
 *
 * @param shape - Shape exponent (positive)
 * @param scale - Scale, which is also the median (positive), default 1
 * @returns Distribution object
 *
 * @example
 * logLogisticDist(2, 3).median() // 3
 */
export function logLogisticDist(shape: f64, scale: f64 = 1): Distribution {
  _noIgnoredOptions('logLogisticDist', arguments, 2);
  shape = _numberArg('logLogisticDist', 'shape', shape);
  scale = _numberArg('logLogisticDist', 'scale', scale);
  if (!(shape > 0) || !(scale > 0) || shape === Infinity || scale === Infinity) {
    throw prefixedDomainError('logLogisticDist', 'shape and scale must be finite and positive');
  }
  const c = shape;
  const logC = Math.log(c);
  /** `E[X^n]` of the unit-scale law. */
  const raw = (n: number): f64 => {
    if (n >= c) return Infinity;
    const u = (n * Math.PI) / c;
    return u / Math.sin(u);
  };
  const m1 = raw(1);
  const m2 = raw(2);
  const m3 = raw(3);
  const m4 = raw(4);
  const variance = c > 2 ? m2 - m1 * m1 : c > 1 ? Infinity : NaN;
  const c3 = m3 - 3 * m1 * m2 + 2 * m1 * m1 * m1;
  const c4 = m4 - 4 * m1 * m3 + 6 * m1 * m1 * m2 - 3 * m1 ** 4;
  return tailedFamily({
    support: [0, Infinity],
    logpdf: (x) => {
      const y = c * Math.log(x);
      return logC - Math.log(x) + logSigmoid(y) + logSigmoid(-y);
    },
    logpdfAtEnd: () => (c < 1 ? Infinity : c === 1 ? 0 : -Infinity),
    logcdf: (x) => logSigmoid(c * Math.log(x)),
    logsf: (x) => logSigmoid(-c * Math.log(x)),
    quantile: (p) => Math.exp(logit(p) / c),
    isf: (q) => Math.exp(-logit(q) / c),
    mean: m1,
    variance,
    skewness: c > 3 ? c3 / Math.pow(variance, 1.5) : NaN,
    kurtosis: c > 4 ? c4 / (variance * variance) - 3 : NaN,
    mode: c > 1 ? Math.pow((c - 1) / (c + 1), 1 / c) : 0,
    entropy: () => 2 - logC,
    rawMoment: raw,
    solverStart: [1, 1],
    draw: (rng) => Math.exp(logit(openUniform(rng)) / c),
  }).withLocScale(0, scale);
}
