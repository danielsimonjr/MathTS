import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { normalSampleRng } from '../../probability-laws/gamma-sample.js';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { tailedFamily, momentsFromLogDensity, tailsFromLogDensity } from './family-shell.js';
import { besselIScaled } from './scaled-bessel.js';

/** Mode of the unit-scale Rice density: the root of `1/z - z + b I1(zb) / I0(zb)`. */
function riceMode(b: f64): f64 {
  let lo = 0;
  let hi = b + 1;
  for (let i = 0; i < 70; i++) {
    const z = 0.5 * (lo + hi);
    const ratio = besselIScaled(1, z * b) / besselIScaled(0, z * b);
    if (1 / z - z + b * ratio > 0) lo = z;
    else hi = z;
  }
  return 0.5 * (lo + hi);
}

/**
 * Rice (Rician) distribution: the length of a 2-D normal vector with standard deviation `sigma`
 * per axis and mean at distance `nu` from the origin.
 *
 * MATLAB: `makedist('Rician', nu, sigma)`. Wolfram: `RiceDistribution[nu, sigma]`.
 * SciPy: `rice(nu / sigma, scale=sigma)`. The density alone is {@link ricePDF}.
 *
 * @param nu - Noncentrality distance (non-negative)
 * @param sigma - Scale (positive), default 1
 * @returns Distribution object
 *
 * @example
 * riceDist(0, 1).mean // sqrt(pi / 2), the Rayleigh law
 */
export function riceDist(nu: f64, sigma: f64 = 1): Distribution {
  _noIgnoredOptions('riceDist', arguments, 2);
  nu = _numberArg('riceDist', 'nu', nu);
  sigma = _numberArg('riceDist', 'sigma', sigma);
  if (!(nu >= 0) || nu === Infinity) {
    throw prefixedDomainError('riceDist', 'nu must be a finite non-negative number');
  }
  if (!(sigma > 0) || sigma === Infinity) {
    throw prefixedDomainError('riceDist', 'sigma must be a finite positive number');
  }
  const b = nu / sigma;
  const support: readonly [f64, f64] = [0, Infinity];
  const logpdf = (z: f64): f64 =>
    Math.log(z) - 0.5 * (z - b) * (z - b) + Math.log(besselIScaled(0, z * b));
  // Mean: sqrt(pi / 2) L_{1/2}(-b^2 / 2) with scaled Bessel functions.
  const u = (b * b) / 4;
  const mean =
    Math.sqrt(Math.PI / 2) * ((1 + 2 * u) * besselIScaled(0, u) + 2 * u * besselIScaled(1, u));
  const m = momentsFromLogDensity(logpdf, Math.max(0, b - 11), b + 12, mean);
  const mode = riceMode(b);
  return tailedFamily({
    support,
    logpdf,
    ...tailsFromLogDensity(logpdf, support, mode, 0.5),
    mean,
    variance: m.variance,
    skewness: m.skewness,
    kurtosis: m.kurtosis,
    mode,
    draw: (rng) => Math.hypot(b + normalSampleRng(rng), normalSampleRng(rng)),
  }).withLocScale(0, sigma);
}
