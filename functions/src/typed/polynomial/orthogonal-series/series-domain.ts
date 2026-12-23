/**
 * Linear maps between the domain of the data and the window of a polynomial family, as in
 * `numpy.polynomial.polyutils`.
 *
 * @packageDocumentation
 */

import type { OutputMatrix } from '../../../shared/vector-transform.js';
import { readRealVector, type RealVectorInput } from '../helpers.js';
import { readReal, writeLike, type SeriesOperand, type SeriesValue } from './split-array.js';

/** Two real numbers that bound a domain or a window; the first can be the larger one. */
export type SeriesDomain = readonly [number, number] | readonly number[] | Float64Array;

/** Read a domain or window of two finite numbers. */
export function readDomain(fn: string, name: string, value: unknown): [number, number] {
  const ends = readRealVector(`${fn}: ${name}`, value);
  if (ends.length !== 2) {
    throw new RangeError(`${fn}: ${name} must have two elements (got ${ends.length})`);
  }
  if (!Number.isFinite(ends[0]) || !Number.isFinite(ends[1])) {
    throw new RangeError(`${fn}: ${name} must be finite`);
  }
  return [ends[0], ends[1]];
}

/** Offset and scale of the map between two domains that {@link readDomain} accepted. */
export function lineBetween(
  fn: string,
  from: readonly [number, number],
  to: readonly [number, number]
): [number, number] {
  const length = from[1] - from[0];
  if (length === 0) throw new RangeError(`${fn}: the ends of a domain must differ`);
  return [(from[1] * to[0] - from[0] * to[1]) / length, (to[1] - to[0]) / length];
}

/**
 * Parameters `[offset, scale]` of the linear map `offset + scale·x` that sends the domain
 * `from` to the domain `to`, as `numpy.polynomial.polyutils.mapparms`.
 *
 * @param from - Domain to map from, two finite numbers that differ
 * @param to - Domain to map to, two finite numbers
 * @returns The tuple `[offset, scale]`
 * @throws RangeError when the ends of `from` are equal or a domain does not hold two finite numbers
 *
 * @example
 * ```typescript
 * mapparms([0, 4], [-1, 1]); // [-1, 0.5]
 * ```
 */
export function mapparms(from: SeriesDomain, to: SeriesDomain): [number, number] {
  return lineBetween(
    'mapparms',
    readDomain('mapparms', 'from', from),
    readDomain('mapparms', 'to', to)
  );
}

/**
 * Smallest interval `[min, max]` that holds the points `x`, as
 * `numpy.polynomial.polyutils.getdomain` for real points.
 *
 * @param x - Non-empty vector of finite real points
 * @returns The interval as `[min, max]`
 *
 * @example
 * ```typescript
 * getdomain([3, -5, 4]); // [-5, 4]
 * ```
 */
export function getdomain(x: RealVectorInput): [number, number] {
  const points = readRealVector('getdomain', x);
  if (points.length === 0) throw new RangeError('getdomain: x must not be empty');
  let low = Infinity;
  let high = -Infinity;
  for (const v of points) {
    if (!Number.isFinite(v)) throw new RangeError('getdomain: x must not contain NaN or Infinity');
    if (v < low) low = v;
    if (v > high) high = v;
  }
  return [low, high];
}

/** Call signatures of {@link mapdomain}. */
interface MapDomain {
  (x: number, from: SeriesDomain, to: SeriesDomain): number;
  (x: readonly number[] | Float64Array, from: SeriesDomain, to: SeriesDomain): number[];
  (x: SeriesOperand, from: SeriesDomain, to: SeriesDomain): SeriesValue | OutputMatrix;
}

/**
 * Apply the linear map that sends the domain `from` to the domain `to` to the points `x`, as
 * `numpy.polynomial.polyutils.mapdomain`.
 *
 * @param x - Real point, (nested) array or Matrix of real points
 * @param from - Domain to map from
 * @param to - Domain to map to
 * @returns The mapped points with the shape of `x`
 *
 * @example
 * ```typescript
 * mapdomain([0, 2, 4], [0, 4], [-1, 1]); // [-1, 0, 1]
 * ```
 */
export const mapdomain = ((x: SeriesOperand, from: SeriesDomain, to: SeriesDomain) => {
  const [off, scl] = lineBetween(
    'mapdomain',
    readDomain('mapdomain', 'from', from),
    readDomain('mapdomain', 'to', to)
  );
  const points = readReal('mapdomain', x);
  return writeLike({ ...points, re: points.re.map((v) => off + scl * v) }, x);
}) as MapDomain;
