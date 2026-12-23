import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { tailedFamily, momentsFromLogDensity, tailsFromLogDensity } from './family-shell.js';
import { openUniform } from '../parametric-families/family-helper.js';
import { normalSampleRng } from '../../probability-laws/gamma-sample.js';
import { besselIScaled } from './scaled-bessel.js';

/** Limit of a rejection loop whose acceptance rate is above 0.6: only a bad source reaches it. */
const MAX_REJECTIONS = 10000;

/** One draw on `[-pi, pi]` by the wrapped-Cauchy rejection method of Best and Fisher (1979). */
function drawVonMises(kappa: f64, rng: () => number): f64 {
  if (kappa < 1e-8) return Math.PI * (2 * rng() - 1);
  // `r - f` below loses its digits for a large kappa, where the law is normal up to O(1 / kappa).
  // NumPy has the same limit.
  if (kappa > 1e6) return normalSampleRng(rng) / Math.sqrt(kappa);
  const tau = 1 + Math.sqrt(1 + 4 * kappa * kappa);
  const rho = (tau - Math.sqrt(2 * tau)) / (2 * kappa);
  // For small kappa rho cancels; the expansion is exact to 1e-10 there.
  const r = kappa < 1e-5 ? 1 / kappa + kappa : (1 + rho * rho) / (2 * rho);
  for (let i = 0; i < MAX_REJECTIONS; i++) {
    const z = Math.cos(Math.PI * openUniform(rng));
    const f = (1 + r * z) / (r + z);
    const c = kappa * (r - f);
    const u = openUniform(rng);
    if (c * (2 - c) - u > 0 || Math.log(c / u) + 1 - c >= 0) {
      const angle = Math.acos(Math.max(-1, Math.min(1, f)));
      return rng() < 0.5 ? -angle : angle;
    }
  }
  throw new RangeError('vonMisesDist: no draw was accepted; the random source is not uniform');
}

/**
 * Von Mises (circular normal) distribution with density
 * `exp(kappa cos(x - mu)) / (2 pi I0(kappa))` on `[mu - pi, mu + pi]`.
 *
 * Wolfram: `VonMisesDistribution[mu, kappa]`. SciPy: `vonmises(kappa, mu)`; as in SciPy the
 * `variance` is the variance on the line, not the circular variance `1 - I1(kappa) / I0(kappa)`.
 *
 * @param mu - Mean direction in radians
 * @param kappa - Concentration (`>= 0`; 0 gives the uniform law on the circle), default 1
 * @returns Distribution object
 *
 * @example
 * vonMisesDist(0, 2).cdf(0) // 0.5
 */
export function vonMisesDist(mu: f64 = 0, kappa: f64 = 1): Distribution {
  _noIgnoredOptions('vonMisesDist', arguments, 2);
  mu = _numberArg('vonMisesDist', 'mu', mu);
  kappa = _numberArg('vonMisesDist', 'kappa', kappa);
  if (!Number.isFinite(mu)) throw prefixedDomainError('vonMisesDist', 'mu must be finite');
  if (!(kappa >= 0) || kappa === Infinity) {
    throw prefixedDomainError('vonMisesDist', 'kappa must be a finite non-negative number');
  }
  const support: readonly [f64, f64] = [-Math.PI, Math.PI];
  const i0 = besselIScaled(0, kappa);
  const logNorm = Math.log(2 * Math.PI * i0);
  // cos(z) - 1 written as -2 sin^2(z / 2) keeps its digits near the mode.
  const logpdf = (z: f64): f64 => {
    const s = Math.sin(0.5 * z);
    return -2 * kappa * s * s - logNorm;
  };
  const width = Math.min(Math.PI, 1 / Math.sqrt(kappa));
  const reach = Math.min(Math.PI, 14 * width);
  const m = momentsFromLogDensity(logpdf, -reach, reach, 0);
  return tailedFamily({
    support,
    logpdf,
    logpdfAtEnd: logpdf,
    ...tailsFromLogDensity(logpdf, support, 0, width / 2),
    solverStart: [0, width / 2],
    mean: 0,
    variance: m.variance,
    skewness: 0,
    kurtosis: m.kurtosis,
    mode: 0,
    entropy: () => logNorm + kappa * (1 - besselIScaled(1, kappa) / i0),
    draw: (rng) => drawVonMises(kappa, rng),
  }).withLocScale(mu, 1);
}
