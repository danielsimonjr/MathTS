/**
 * Point constructions matching Mathematica `Midpoint`, `PerpendicularBisector`,
 * `PositivelyOrientedPoints`, `NegativelyOrientedPoints` and `NearestFunction`.
 *
 * @packageDocumentation
 */

import { KDTree } from '../../spatial/kdtree.js';
import { InfiniteLine } from '../primitives.js';
import { hyperplane } from '../region-primitives.js';
import {
  assertIntRange,
  toPoint,
  toPoints,
  vecDist,
  vecDot,
  type GeometricRegionSpec,
} from '../region-types.js';
import { isRegionObject, type RegionObject } from '../region-base.js';
import { vecSub } from './cell-numerics.js';

function pointPair(fn: string, a: unknown, b: unknown): [number[], number[]] {
  if (b !== undefined) {
    const p = toPoint(fn, a);
    return [p, toPoint(fn, b, p.length)];
  }
  if (isRegionObject(a) && 'vertices' in a) return pointPair(fn, a.vertices, undefined);
  if (!Array.isArray(a) || a.length !== 2) {
    throw new TypeError(`${fn}: expected two points or a segment with two end points`);
  }
  return pointPair(fn, a[0], a[1]);
}

/**
 * Midpoint of two points or of a segment, matching Mathematica `Midpoint[{p1, p2}]` and
 * `Midpoint[Line[{p1, p2}]]`.
 *
 * @param a - First point, or the pair `[p1, p2]`, or a segment region
 * @param b - Second point
 */
export function midpoint(
  a: readonly number[] | readonly (readonly number[])[] | RegionObject,
  b?: readonly number[]
): number[] {
  const [p, q] = pointPair('midpoint', a, b);
  return p.map((x, i) => 0.5 * x + 0.5 * q[i]);
}

/**
 * Set of points at equal distance from two points, matching Mathematica
 * `PerpendicularBisector[{p1, p2}]`: an infinite line in 2-D, a hyperplane otherwise.
 *
 * @param a - First point, or the pair `[p1, p2]`, or a segment region
 * @param b - Second point
 */
export function perpendicularBisector(
  a: readonly number[] | readonly (readonly number[])[] | RegionObject,
  b?: readonly number[]
): RegionObject | GeometricRegionSpec {
  const fn = 'perpendicularBisector';
  const [p, q] = pointPair(fn, a, b);
  if (vecDist(p, q) === 0) throw new RangeError(`${fn}: the points coincide`);
  const m = midpoint(p, q);
  const n = vecSub(q, p);
  if (p.length === 2) return InfiniteLine(m, [-n[1], n[0]]);
  return hyperplane(n, vecDot(n, m));
}

/** Integer mantissa and binary exponent of a finite double. */
function dyadic(x: number): { m: bigint; e: number } {
  if (x === 0) return { m: 0n, e: 0 };
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  const bits = view.getBigUint64(0);
  const e = Number((bits >> 52n) & 0x7ffn);
  const f = bits & 0xfffffffffffffn;
  const m = e === 0 ? f : f | (1n << 52n);
  return { m: x < 0 ? -m : m, e: Math.max(e, 1) - 1075 };
}

/** Exact sign of the orientation determinant of `d + 1` points in `R^d`. */
function orientationSign(fn: string, points: readonly (readonly number[])[]): number {
  const pts = toPoints(fn, points);
  const d = pts[0]?.length ?? 0;
  if (d < 1 || pts.length !== d + 1) {
    throw new RangeError(
      `${fn}: expected d + 1 points in d dimensions, got ${pts.length} in ${d}-D`
    );
  }
  const parts = pts.map((p) => p.map(dyadic));
  const low = Math.min(
    ...parts
      .flat()
      .filter((x) => x.m !== 0n)
      .map((x) => x.e),
    0
  );
  const ints = parts.map((p) => p.map((x) => x.m << BigInt(x.m === 0n ? 0 : x.e - low)));
  const a = ints.slice(1).map((r) => r.map((x, j) => x - ints[0][j]));
  // Fraction-free (Bareiss) elimination.
  let sign = 1;
  let prev = 1n;
  for (let k = 0; k < d; k++) {
    const p = a.findIndex((r, i) => i >= k && r[k] !== 0n);
    if (p < 0) return 0;
    if (p !== k) {
      [a[k], a[p]] = [a[p], a[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < d; i++) {
      for (let j = k + 1; j < d; j++) a[i][j] = (a[i][j] * a[k][k] - a[i][k] * a[k][j]) / prev;
    }
    prev = a[k][k];
  }
  return prev > 0n ? sign : -sign;
}

/**
 * Whether `d + 1` points of `R^d` are positively oriented, matching Mathematica
 * `PositivelyOrientedPoints`: `det[p1 - p0, ..., pd - p0] > 0`, which means
 * counterclockwise in 2-D. The determinant is evaluated exactly on the given doubles.
 *
 * @param points - `d + 1` points in `R^d`
 */
export function positivelyOrientedPoints(points: readonly (readonly number[])[]): boolean {
  return orientationSign('positivelyOrientedPoints', points) > 0;
}

/**
 * Whether `d + 1` points of `R^d` are negatively oriented, matching Mathematica
 * `NegativelyOrientedPoints`: `det[p1 - p0, ..., pd - p0] < 0`, which means clockwise in
 * 2-D. Degenerate points are neither positively nor negatively oriented.
 *
 * @param points - `d + 1` points in `R^d`
 */
export function negativelyOrientedPoints(points: readonly (readonly number[])[]): boolean {
  return orientationSign('negativelyOrientedPoints', points) < 0;
}

/** Options of {@link nearestFunction}. */
export interface NearestFunctionOptions<T> {
  /** Values to return in place of the points, one per point. */
  values?: readonly T[];
  /**
   * Minkowski order `p >= 1` (default 2; `Infinity` for the chessboard distance), or a
   * distance function, which is evaluated for every point.
   */
  distance?: number | ((a: readonly number[], b: readonly number[]) => number);
}

/** Reusable nearest-point query returned by {@link nearestFunction}. */
export interface NearestQuery<T> {
  /**
   * Nearest elements to `x`, closest first (ties in data order).
   *
   * @param x - Query point
   * @param n - Number of elements; when omitted, every element at the smallest distance
   * @param radius - Largest accepted distance (default `Infinity`)
   */
  (x: readonly number[], n?: number, radius?: number): T[];
  /** Number of data points. */
  readonly size: number;
  /** Dimension of the points. */
  readonly dimension: number;
}

/**
 * Prepares a reusable nearest-neighbour query, matching Mathematica `NearestFunction` (the
 * result of `Nearest[points]` or `Nearest[points -> values]`). Minkowski distances use a k-d
 * tree.
 *
 * @param points - Data points
 * @param opts - Values and distance
 * @returns Function `(x, n?, radius?)`; `n` may be `Infinity`
 */
export function nearestFunction<T>(
  points: readonly (readonly number[])[],
  opts: NearestFunctionOptions<T> & { values: readonly T[] }
): NearestQuery<T>;
export function nearestFunction(
  points: readonly (readonly number[])[],
  opts?: NearestFunctionOptions<number[]>
): NearestQuery<number[]>;
export function nearestFunction<T>(
  points: readonly (readonly number[])[],
  opts: NearestFunctionOptions<T> = {}
): NearestQuery<T | number[]> {
  const fn = 'nearestFunction';
  const pts = toPoints(fn, points);
  if (pts.length === 0) throw new RangeError(`${fn}: expected at least one point`);
  const d = pts[0].length;
  const { values, distance = 2 } = opts;
  if (values !== undefined && (!Array.isArray(values) || values.length !== pts.length)) {
    throw new RangeError(`${fn}: expected one value per point (${pts.length})`);
  }
  if (typeof distance !== 'function' && typeof distance !== 'number') {
    throw new TypeError(`${fn}: distance must be a number or a function`);
  }
  if (typeof distance === 'number' && !(distance >= 1)) {
    throw new RangeError(`${fn}: the Minkowski order must be >= 1, got ${distance}`);
  }
  const element = (i: number): T | number[] => (values === undefined ? pts[i].slice() : values[i]);
  const tree = typeof distance === 'number' ? new KDTree(pts) : null;
  const norm = (a: readonly number[], b: readonly number[]): number => {
    if (typeof distance === 'function') return distance(a, b);
    const v = a.map((x, i) => Math.abs(x - b[i]));
    if (distance === Infinity) return Math.max(...v);
    if (distance === 2) return Math.hypot(...v);
    return v.reduce((s, x) => s + x ** distance, 0) ** (1 / distance);
  };
  const query = (x: readonly number[], n?: number, radius = Infinity): (T | number[])[] => {
    const q = toPoint(fn, x, d);
    if (typeof radius !== 'number') throw new TypeError(`${fn}: radius must be a number`);
    if (!(radius >= 0)) throw new RangeError(`${fn}: radius must be >= 0, got ${radius}`);
    const count =
      n === undefined || n === Infinity
        ? pts.length
        : Math.min(assertIntRange(fn, 'n', n, 0, 2 ** 53 - 1), pts.length);
    if (count === 0) return [];
    let ids: number[];
    if (tree === null || (n !== undefined && count === pts.length)) ids = pts.map((_, i) => i);
    else {
      // The k-th distance bounds the candidates; the slack keeps exact ties.
      const kth = tree.query(q, n === undefined ? 1 : count, distance as number);
      const reach = Math.max(...('distance' in kth ? [kth.distance] : kth.distances).flat());
      ids = tree.query_ball_point(q, reach * (1 + 1e-12), distance as number) as number[];
    }
    const near = ids
      .map((i) => ({ i, r: norm(q, pts[i]) }))
      .filter((e) => e.r <= radius)
      .sort((a, b) => a.r - b.r || a.i - b.i);
    const keep = n === undefined ? near.filter((e) => e.r === near[0].r) : near.slice(0, count);
    return keep.map((e) => element(e.i));
  };
  return Object.assign(query, { size: pts.length, dimension: d });
}
