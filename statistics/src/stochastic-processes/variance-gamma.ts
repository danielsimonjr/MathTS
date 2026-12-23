/**
 * Variance-gamma cluster point process (#1692), Wolfram `VarianceGammaPointProcess`.
 */

import { _lgamma, besselKReal } from '@danielsimonjr/mathts-core/special';
import {
  assertNonNegativeFinite,
  assertPositiveFinite,
  assertPositiveInteger,
  unitBallVolume,
} from './helpers.js';

/** Variance-gamma cluster point process in R^d. */
export interface VarianceGammaPointProcessSpec {
  readonly category: 'PointProcess';
  readonly kind: 'VarianceGammaPointProcess';
  readonly dimension: number;
  /** Density of the cluster centers. */
  readonly mu: number;
  /** Mean number of points of a cluster. */
  readonly lambda: number;
  /** Shape parameter of the displacement. */
  readonly alpha: number;
  /** Rate parameter of the displacement: the density decays as `exp(-beta r)`. */
  readonly beta: number;
  /** Density of the points, `mu * lambda`. */
  readonly intensity: () => number;
  /** Ripley's K function at the distance `r`. */
  readonly ripleyK: (r: number) => number;
}

/** Abscissas of the tanh-sinh rule on [0, 1]: `u`, and the weight `du`. */
const DE_NODES: readonly (readonly [number, number])[] = /* @__PURE__ */ (() => {
  const nodes: [number, number][] = [];
  const step = 1 / 16;
  for (let k = -56; k <= 56; k++) {
    const t = k * step;
    const s = (Math.PI / 2) * Math.sinh(t);
    const u = 1 / (1 + Math.exp(-2 * s));
    const weight = step * (Math.PI / 2) * Math.cosh(t) * 2 * u * (1 / (1 + Math.exp(2 * s)));
    if (u > 0 && weight > 0) nodes.push([u, weight]);
  }
  return nodes;
})();

/** `t^nu K_nu(t)` for `nu >= 0`, with its limit `2^(nu - 1) Gamma(nu)` where K_nu overflows. */
function scaledBesselK(nu: number, t: number, logScale: number): number {
  const log = nu * Math.log(t) + logScale;
  const value = besselKReal(nu, t, Math.exp(log));
  if (Number.isFinite(value) && value > 0) return value;
  if (t > 1) return 0;
  return Math.exp((nu - 1) * Math.LN2 + _lgamma(nu) + logScale);
}

/**
 * Distribution function of the length of a d-dimensional symmetric variance-gamma vector
 * `X = sqrt(G) Z`, with `G` of the gamma law with the shape `a` and the rate `beta^2 / 2` and `Z`
 * standard normal, at `z = beta r`:
 *
 * `F = 2^(2 - a - d/2) / (Gamma(d/2) Gamma(a)) * int_0^z t^(a + d/2 - 1) K_(a - d/2)(t) dt`.
 *
 * For an even `d` the integral has the closed form
 * `1 - F = sum_(m < d/2) 2^(1 - m - a) z^(a + m) K_(a - m)(z) / (Gamma(a) m!)`. The closed form
 * loses digits when F is small, so the integral is then evaluated by tanh-sinh quadrature.
 */
function radialCdf(z: number, a: number, d: number): number {
  if (z === 0) return 0;
  const half = d / 2;
  if (d % 2 === 0) {
    let survival = 0;
    for (let m = 0; m < half; m++) {
      const nu = Math.abs(a - m);
      // z^(a + m) K_nu(z) = z^(a + m - nu) (z^nu K_nu(z))
      const log = (1 - m - a) * Math.LN2 + (a + m - nu) * Math.log(z) - _lgamma(a) - _lgamma(m + 1);
      survival += scaledBesselK(nu, z, log);
    }
    if (survival < 0.99) return 1 - survival;
  }
  // Above this point the density is below the rounding error of the total mass.
  const mode = a + half;
  const upper = Math.min(z, mode + 12 * Math.sqrt(mode) + 60);
  const nu = Math.abs(a - half);
  // t^(a + d/2 - 1) K_nu(t) dt = t^(p - 1) (t^nu K_nu(t)) dt, p = 2 min(a, d/2); t = upper v^(1/p)
  // removes the algebraic singularity at 0.
  const p = 2 * Math.min(a, half);
  const logScale =
    (2 - a - half) * Math.LN2 - _lgamma(half) - _lgamma(a) + p * Math.log(upper) - Math.log(p);
  let sum = 0;
  for (const [v, weight] of DE_NODES) {
    sum += weight * scaledBesselK(nu, upper * Math.pow(v, 1 / p), logScale);
  }
  return Math.min(1, sum);
}

/**
 * Wolfram `VarianceGammaPointProcess[mu, lambda, alpha, beta, d]`: a Neyman-Scott process whose
 * cluster centers are a Poisson process with the density `mu`. Each center has a Poisson number
 * of points with the mean `lambda`, and the displacement of a point from its center is isotropic
 * with a variance-gamma law.
 *
 * The displacement is `sqrt(G) Z` with `Z` standard normal in R^d and `G` of the gamma law with the
 * shape `alpha` and the rate `beta^2 / 2`. So its projection on an axis is the law of Wolfram
 * `VarianceGammaDistribution[alpha, beta, 0, 0]`, its density at the distance `r` is proportional
 * to `(beta r)^(alpha - d/2) K_(alpha - d/2)(beta r)`, and its mean square is
 * `2 alpha d / beta^2`. In the parameters of the cluster models of spatstat (`rVarGamma`) this is
 * `nu = alpha - d/2` and `eta = 1 / beta`.
 *
 * `ripleyK(r)` is `v_d r^d + F(r) / mu`, where `v_d` is the volume of the unit ball and `F` the
 * distribution function of the distance between two points of one cluster.
 *
 * @param mu - Density of the cluster centers
 * @param lambda - Mean number of points of a cluster
 * @param alpha - Shape parameter of the displacement
 * @param beta - Rate parameter of the displacement
 * @param d - Dimension (default 2)
 * @returns A frozen process for `RandomFunction`, `FindPointProcessParameters` and the other
 *   point process functions
 * @throws RangeError when a parameter is not positive, or `d` is not a positive integer
 *
 * @example
 * VarianceGammaPointProcess(10, 5, 1.5, 20).intensity(); // 50
 */
export function VarianceGammaPointProcess(
  mu: number,
  lambda: number,
  alpha: number,
  beta: number,
  d = 2
): VarianceGammaPointProcessSpec {
  const fn = 'VarianceGammaPointProcess';
  const m = assertPositiveFinite(mu, 'mu', fn);
  const lam = assertPositiveFinite(lambda, 'lambda', fn);
  const a = assertPositiveFinite(alpha, 'alpha', fn);
  const b = assertPositiveFinite(beta, 'beta', fn);
  const dim = assertPositiveInteger(d, 'd', fn);
  const vd = unitBallVolume(dim);

  return Object.freeze({
    category: 'PointProcess',
    kind: 'VarianceGammaPointProcess',
    dimension: dim,
    mu: m,
    lambda: lam,
    alpha: a,
    beta: b,
    intensity: () => m * lam,
    ripleyK: (r: number) => {
      const rr = assertNonNegativeFinite(r, 'r', `${fn}.ripleyK`);
      // The difference of two displacements has the shape 2 alpha and the same rate.
      return vd * Math.pow(rr, dim) + radialCdf(b * rr, 2 * a, dim) / m;
    },
  });
}
