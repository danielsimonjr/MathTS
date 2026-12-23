import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { quadGK } from '../family-core/quadrature.js';
import {
  log1mexp,
  logSumExp2,
  normalIlogcdfStd,
  normalLogCdfStd,
} from '../family-core/tail-math.js';
import { tailedFamily, momentsFromLogDensity } from './family-shell.js';
import { openUniform } from '../parametric-families/family-helper.js';

const LOG_SQRT_2PI = 0.5 * Math.log(2 * Math.PI);

/** `ln(Phi(v) - Phi(u))` for `u < v`, accurate in both tails and for a narrow interval. */
function logNormalMass(u: f64, v: f64): f64 {
  if (u > 0) return logNormalMass(-v, -u);
  const far = Math.min(Math.abs(u), Math.abs(v));
  if (v - u < 0.5 / (1 + far)) {
    // The interval is narrow: the density varies by a small factor, so one rule is exact.
    const c = 0.5 * (u + v);
    const integral = quadGK((x) => Math.exp(-0.5 * (x - c) * (x + c)), u, v, { relTol: 1e-13 });
    return Math.log(integral) - 0.5 * c * c - LOG_SQRT_2PI;
  }
  if (v <= 0) {
    const top = normalLogCdfStd(v);
    return top + log1mexp(top - normalLogCdfStd(u));
  }
  // u <= 0 < v: subtract both tails from 1.
  return Math.log1p(-Math.exp(normalLogCdfStd(u)) - Math.exp(normalLogCdfStd(-v)));
}

/**
 * Normal distribution `N(mu, sigma^2)` conditioned on the interval `[a, b]`.
 *
 * SciPy: `truncnorm((a - mu) / sigma, (b - mu) / sigma, mu, sigma)`; the bounds here are on the
 * scale of the data, in the order of {@link truncatedNormalPDF}. Either bound may be infinite.
 * Intervals far in one tail keep full relative precision.
 *
 * @param a - Lower bound
 * @param b - Upper bound (`b > a`)
 * @param mu - Mean of the parent normal, default 0
 * @param sigma - Standard deviation of the parent normal (positive), default 1
 * @returns Distribution object
 *
 * @example
 * truncatedNormalDist(0, Infinity).mean // sqrt(2 / pi)
 */
export function truncatedNormalDist(a: f64, b: f64, mu: f64 = 0, sigma: f64 = 1): Distribution {
  _noIgnoredOptions('truncatedNormalDist', arguments, 4);
  a = _numberArg('truncatedNormalDist', 'a', a);
  b = _numberArg('truncatedNormalDist', 'b', b);
  mu = _numberArg('truncatedNormalDist', 'mu', mu);
  sigma = _numberArg('truncatedNormalDist', 'sigma', sigma);
  if (!(a < b)) throw prefixedDomainError('truncatedNormalDist', 'requires a < b');
  if (!Number.isFinite(mu)) throw prefixedDomainError('truncatedNormalDist', 'mu must be finite');
  if (!(sigma > 0) || sigma === Infinity) {
    throw prefixedDomainError('truncatedNormalDist', 'sigma must be a finite positive number');
  }
  const lo = (a - mu) / sigma;
  const hi = (b - mu) / sigma;
  const logMass = logNormalMass(lo, hi);
  const logpdf = (z: f64): f64 => -0.5 * z * z - LOG_SQRT_2PI - logMass;
  const mode = Math.min(hi, Math.max(lo, 0));
  // The density falls at least as fast as exp(-|mode| t - t^2 / 2) away from the mode.
  const reach = 90 / (Math.abs(mode) + Math.sqrt(mode * mode + 90));
  const left = Math.max(lo, mode - reach);
  const right = Math.min(hi, mode + reach);
  const m = momentsFromLogDensity(logpdf, left, right, 0.5 * (left + right));
  const lowTail = normalLogCdfStd(lo);
  const highTail = normalLogCdfStd(-hi);
  /** Quantile from both masses, inverted on the side where the cumulative mass is below 1/2. */
  const invert = (p: f64, q: f64): f64 => {
    const below = logSumExp2(lowTail, Math.log(p) + logMass);
    const z =
      below <= -Math.LN2
        ? normalIlogcdfStd(below)
        : -normalIlogcdfStd(logSumExp2(highTail, Math.log(q) + logMass));
    return Math.min(hi, Math.max(lo, z));
  };
  return tailedFamily({
    support: [lo, hi],
    logpdf,
    logpdfAtEnd: logpdf,
    logcdf: (z) => logNormalMass(lo, z) - logMass,
    logsf: (z) => logNormalMass(z, hi) - logMass,
    solverStart: [m.mean, Math.sqrt(m.variance)],
    mean: m.mean,
    variance: m.variance,
    skewness: m.skewness,
    kurtosis: m.kurtosis,
    mode,
    entropy: () => {
      const second = m.variance + m.mean * m.mean;
      return LOG_SQRT_2PI + logMass + 0.5 * second;
    },
    draw: (rng) => {
      const u = openUniform(rng);
      return invert(u, 1 - u);
    },
  }).withLocScale(mu, sigma);
}
