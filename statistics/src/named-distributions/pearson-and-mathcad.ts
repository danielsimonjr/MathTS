import { pearsonDist } from '../families/shape-families/pearson.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { openUniform } from '../families/parametric-families/family-helper.js';
import { streamOf, type StreamOptions } from '../matlab-procedures/random-stream.js';
import { above0, real } from './family-definition.js';
import { distributionFunction, quantileFunction } from './family-functions.js';
import { MATLAB_FAMILIES } from './matlab-families.js';

/**
 * Quantile of the Pearson system (MATLAB `pearsinv`): `pearsinv(p, mu, sigma, skew, kurt)`. `kurt`
 * is the kurtosis (3 for the normal law), above `skew^2 + 1`; outside the parameter space the
 * result is `NaN`.
 *
 * @example
 * ```ts
 * pearsinv(0.975, 0, 1, 0, 3); // 1.959963984540054
 * ```
 */
export const pearsinv = /* @__PURE__ */ quantileFunction('pearsinv', () => ({
  name: 'Pearson',
  parameters: [real('mu', 0), above0('sigma', 1), real('skew', 0), real('kurt', 3)],
  jointlyValid: (_mu, _sigma, skew, kurt) => kurt > skew * skew + 1,
  make: pearsonDist,
}));

/**
 * Geometric distribution function (Mathcad `pgeom`): `pgeom(k, p)` is the probability of at most `k`
 * failures before the first success, `1 - (1 - p)^(k + 1)` for `k = 0, 1, ...`.
 *
 * @example
 * ```ts
 * pgeom(2, 0.5); // 0.875
 * ```
 */
export const pgeom = /* @__PURE__ */ distributionFunction('pgeom', () => MATLAB_FAMILIES.geometric);

/**
 * Geometric quantile (Mathcad `qgeom`): `qgeom(p, q)` is the least number `k` of failures with
 * `pgeom(k, q) >= p`, for the success probability `q`.
 *
 * @example
 * ```ts
 * qgeom(0.8, 0.5); // 2
 * ```
 */
export const qgeom = /* @__PURE__ */ quantileFunction('qgeom', () => MATLAB_FAMILIES.geometric);

/** Read a number, and the size of a vector of random numbers. */
function readArguments(fn: string, m: unknown, values: Record<string, unknown>): void {
  for (const [name, v] of Object.entries({ m, ...values })) {
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
    if (!Number.isFinite(v)) throw new RangeError(`${fn}: ${name} must be finite`);
  }
  if (!Number.isSafeInteger(m) || Number(m) < 0) {
    throw new RangeError(`${fn}: m must be a non-negative integer`);
  }
}

/** A vector of `m` values of `transform(u)` for uniform `u` in `(0, 1)`. */
function transformed(
  fn: string,
  m: number,
  options: StreamOptions,
  transform: (u: number) => number
): number[] {
  assertOptions(fn, options, ['stream', 'seed']);
  const gen = streamOf(fn, options);
  return Array.from({ length: m }, () => transform(openUniform(() => gen.random())));
}

/**
 * Vector of `m` geometric random numbers, the failures before a success (Mathcad `rgeom`).
 *
 * @param m - Length of the vector
 * @param p - Success probability in `(0, 1]`
 * @param options - `seed` or `stream`; without them the global MATLAB stream (`rng`)
 *
 * @example
 * ```ts
 * rgeom(3, 0.5, { seed: 1 }).length; // 3
 * ```
 */
export function rgeom(m: number, p: number, options: StreamOptions = {}): number[] {
  readArguments('rgeom', m, { p });
  if (!(p > 0 && p <= 1)) throw new RangeError('rgeom: p must be in (0, 1]');
  const scale = Math.log1p(-p);
  return transformed('rgeom', m, options, (u) => (p === 1 ? 0 : Math.floor(Math.log(u) / scale)));
}

/**
 * Vector of `m` Cauchy random numbers (Mathcad `rcauchy`).
 *
 * @param m - Length of the vector
 * @param l - Location
 * @param s - Scale > 0
 * @param options - `seed` or `stream`; without them the global MATLAB stream (`rng`)
 *
 * @example
 * ```ts
 * rcauchy(3, 0, 1, { seed: 1 }).length; // 3
 * ```
 */
export function rcauchy(m: number, l: number, s: number, options: StreamOptions = {}): number[] {
  readArguments('rcauchy', m, { l, s });
  if (!(s > 0)) throw new RangeError('rcauchy: s must be positive');
  return transformed('rcauchy', m, options, (u) =>
    // The cotangent form has no cancellation near u = 0 and u = 1.
    u < 0.5 ? l - s / Math.tan(Math.PI * u) : l + s / Math.tan(Math.PI * (1 - u))
  );
}

/**
 * Vector of `m` logistic random numbers (Mathcad `rlogis`).
 *
 * @param m - Length of the vector
 * @param l - Location
 * @param s - Scale > 0
 * @param options - `seed` or `stream`; without them the global MATLAB stream (`rng`)
 *
 * @example
 * ```ts
 * rlogis(3, 0, 1, { seed: 1 }).length; // 3
 * ```
 */
export function rlogis(m: number, l: number, s: number, options: StreamOptions = {}): number[] {
  readArguments('rlogis', m, { l, s });
  if (!(s > 0)) throw new RangeError('rlogis: s must be positive');
  return transformed('rlogis', m, options, (u) => l + s * Math.log(u / (1 - u)));
}
