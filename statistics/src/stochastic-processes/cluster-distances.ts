/**
 * Exact distance laws of the cluster point processes in R^d.
 *
 * Each `*PairCdf(r, scale, d)` is the distribution function of the distance between two points of
 * one cluster. Ripley's K function of a Neyman-Scott process with the parent density `mu` and
 * Poisson cluster sizes is `v_d r^d + pairCdf(r) / mu`.
 */

import { betaincScalar, gammaincScalar } from '@danielsimonjr/mathts-core/special';

/**
 * Thomas process: the difference of two displacements is normal with the variance `2 sigma^2` for
 * each coordinate, so `r^2 / (2 sigma^2)` has the chi-square law with `d` degrees of freedom.
 */
export function thomasPairCdf(r: number, sigma: number, d: number): number {
  const z = r / (2 * sigma);
  return gammaincScalar(d / 2, z * z);
}

/**
 * Cauchy process: the difference of two displacements has the d-dimensional Cauchy law with the
 * scale `2 b`, so `(r / (2 b))^2 = d F` with the F law of `(d, 1)` degrees of freedom.
 */
export function cauchyPairCdf(r: number, b: number, d: number): number {
  const z = r / (2 * b);
  // u / (1 + u) and 1 / (1 + u) without an overflow of u = z^2
  if (z <= 1) return betaincScalar(d / 2, 0.5, (z * z) / (1 + z * z));
  const w = 1 / z;
  return 1 - betaincScalar(0.5, d / 2, (w * w) / (1 + w * w));
}

/**
 * Matern process: distance of two independent uniform points in a ball with the radius `rm`. With
 * `s = r / (2 rm)` the law is `(2 s)^d I_(1 - s^2)((d + 1) / 2, 1 / 2) + I_(s^2)((d + 1) / 2, (d + 1) / 2)`.
 */
export function maternPairCdf(r: number, rm: number, d: number): number {
  const s = r / (2 * rm);
  if (s <= 0) return 0;
  if (s >= 1) return 1;
  const a = (d + 1) / 2;
  return Math.pow(2 * s, d) * ballOverlapFraction(r, rm, d) + betaincScalar(a, a, s * s);
}

/**
 * Volume of the intersection of two balls of the radius `rp` in R^d with the distance `r` between
 * their centers, as a fraction of the volume of one ball: `I_(1 - u^2)((d + 1) / 2, 1 / 2)` with
 * `u = r / (2 rp)`.
 */
export function ballOverlapFraction(r: number, rp: number, d: number): number {
  const u = r / (2 * rp);
  if (u >= 1) return 0;
  if (u <= 0) return 1;
  return betaincScalar((d + 1) / 2, 0.5, (1 - u) * (1 + u));
}
