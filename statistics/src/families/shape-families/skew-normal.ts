import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { normalSampleRng } from '../../probability-laws/gamma-sample.js';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { normalLogCdfStd } from '../family-core/tail-math.js';
import { tailedFamily, tailsFromLogDensity } from './family-shell.js';

const LOG_SQRT_2PI = 0.5 * Math.log(2 * Math.PI);

/** Mode of the standard skew-normal density for `alpha >= 0`: the root of `(ln f)'`. */
function skewNormalMode(alpha: f64): f64 {
  // (ln f)' = -x + alpha phi(alpha x) / Phi(alpha x), positive at 0 and negative at 1.
  let a = 0;
  let b = 1;
  for (let i = 0; i < 60; i++) {
    const x = 0.5 * (a + b);
    const t = alpha * x;
    const slope = -x + alpha * Math.exp(-0.5 * t * t - LOG_SQRT_2PI - normalLogCdfStd(t));
    if (slope > 0) a = x;
    else b = x;
  }
  return 0.5 * (a + b);
}

/** Log density and log tails of the standard skew-normal law with a finite shape. */
export function skewNormalParts(alpha: f64) {
  const mode = Math.sign(alpha) * skewNormalMode(Math.abs(alpha));
  const logpdf = (z: f64): f64 =>
    Math.LN2 - LOG_SQRT_2PI - 0.5 * z * z + normalLogCdfStd(alpha * z);
  return { mode, logpdf, ...tailsFromLogDensity(logpdf, [-Infinity, Infinity], mode, 0.5) };
}

/**
 * Skew-normal distribution with density `(2 / scale) phi(z) Phi(alpha z)`, `z = (x - loc) / scale`.
 *
 * SciPy: `scipy.stats.skewnorm(alpha, loc, scale)`. Wolfram: `SkewNormalDistribution`.
 * The tails are computed by scaled quadrature, so they do not cancel as `Phi(z) - 2 T(z, alpha)`
 * does. The density alone is {@link skewNormalPDF}.
 *
 * @param alpha - Shape (0 gives the normal law, a negative value mirrors the law)
 * @param loc - Location, default 0
 * @param scale - Scale (positive), default 1
 * @returns Distribution object
 *
 * @example
 * skewNormalDist(2).cdf(0) // 0.14758
 */
export function skewNormalDist(alpha: f64, loc: f64 = 0, scale: f64 = 1): Distribution {
  _noIgnoredOptions('skewNormalDist', arguments, 3);
  alpha = _numberArg('skewNormalDist', 'alpha', alpha);
  loc = _numberArg('skewNormalDist', 'loc', loc);
  scale = _numberArg('skewNormalDist', 'scale', scale);
  if (!Number.isFinite(alpha) || !Number.isFinite(loc)) {
    throw prefixedDomainError('skewNormalDist', 'alpha and loc must be finite');
  }
  if (!(scale > 0) || scale === Infinity) {
    throw prefixedDomainError('skewNormalDist', 'scale must be a finite positive number');
  }
  const support: readonly [f64, f64] = [-Infinity, Infinity];
  const delta = alpha / Math.hypot(1, alpha);
  const residual = 1 / Math.hypot(1, alpha);
  const mean = delta * Math.sqrt(2 / Math.PI);
  const variance = 1 - mean * mean;
  const r2 = (mean * mean) / variance;
  return tailedFamily({
    support,
    ...skewNormalParts(alpha),
    mean,
    variance,
    skewness: ((4 - Math.PI) / 2) * Math.sign(alpha) * Math.pow(r2, 1.5),
    kurtosis: 2 * (Math.PI - 3) * r2 * r2,
    mgf: (t) => 2 * Math.exp(0.5 * t * t + normalLogCdfStd(delta * t)),
    draw: (rng) => delta * Math.abs(normalSampleRng(rng)) + residual * normalSampleRng(rng),
  }).withLocScale(loc, scale);
}
