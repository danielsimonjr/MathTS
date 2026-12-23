/**
 * Pointwise and integral queries on a region, matching Mathematica `RegionBounds`,
 * `RegionMoment`, `MomentOfInertia`, `RegionFarthestDistance`, `RegionQ`,
 * `RegionEmbeddingDimension` and the function objects `RegionMemberFunction`,
 * `RegionDistanceFunction` and `RegionNearestFunction`.
 *
 * @packageDocumentation
 */

import { assertIntRange, toPoint, vecDist, vecDot, vecNorm } from '../region-types.js';
import { affineImage } from './derived-region.js';
import {
  isRegionInput,
  modelCentroid,
  modelFarthest,
  modelMoment,
  modelNearest,
  modelPl,
  toRegionModel,
  type RegionInput,
  type RegionModel,
} from './region-model.js';
import { pointsBox } from './convex-cells.js';
import { plPoints } from './piecewise-linear.js';

/**
 * Whether a value is a region that the region functions accept, matching Mathematica
 * `RegionQ`.
 *
 * @param value - Any value
 */
export function regionQ(value: unknown): boolean {
  return isRegionInput(value);
}

/**
 * Dimension of the space that holds a region, matching Mathematica
 * `RegionEmbeddingDimension`.
 *
 * @param region - Region
 */
export function regionEmbeddingDimension(region: RegionInput): number {
  return toRegionModel('regionEmbeddingDimension', region).emb;
}

/**
 * Tight axis-aligned bounds `[[min, max], ...]`, matching Mathematica `RegionBounds`.
 *
 * Bounds of implicit regions and of Boolean combinations of curved regions come from a grid
 * mesh and are accurate to about `1e-3` of the size; every other kind is exact.
 *
 * @param region - Region (unbounded directions give infinite bounds)
 */
export function regionBounds(region: RegionInput): [number, number][] {
  const m = toRegionModel('regionBounds', region);
  if (m.dim === -Infinity) return [];
  const vague =
    m.pl === null && m.smooth === null && m.flat === null && m.bounded && m.dim === m.emb;
  const b = vague ? pointsBox(plPoints(modelPl(m))) : m.box();
  return b.min.map((lo, i): [number, number] => [lo, b.max[i]]);
}

/**
 * Polynomial moment `integral of x1^k1 ... xd^kd` over a region, matching Mathematica
 * `RegionMoment[reg, {k1, ..., kd}]`.
 *
 * Closed forms for piecewise-linear regions, balls, spheres and ellipsoids; Gauss-Legendre
 * quadrature on exact charts (close to machine precision) for the other curved kinds; a grid
 * mesh for implicit regions and Boolean combinations of curved regions.
 *
 * @param region - Bounded region in `R^d`
 * @param powers - Non-negative integer exponents, one per coordinate
 */
export function regionMoment(region: RegionInput, powers: readonly number[]): number {
  const fn = 'regionMoment';
  const m = toRegionModel(fn, region);
  if (!Array.isArray(powers)) throw new TypeError(`${fn}: powers must be an array of integers`);
  if (powers.length !== m.emb) {
    throw new RangeError(`${fn}: expected ${m.emb} exponents, got ${powers.length}`);
  }
  const k = powers.map((p) => assertIntRange(fn, 'exponent', p, 0, 60));
  if (!m.bounded) throw new RangeError(`${fn}: expected a bounded region`);
  return modelMoment(m, k);
}

/**
 * Moment of inertia of a region with unit density, matching Mathematica
 * `MomentOfInertia`.
 *
 * - `momentOfInertia(region)`: inertia matrix about the centroid
 * - `momentOfInertia(region, point)`: inertia matrix about `point`
 * - `momentOfInertia(region, point, axis)`: moment about the line through `point` along `axis`
 *
 * The matrix is `integral (|r|^2 I - r r^T)` with `r` measured from the reference point.
 *
 * @param region - Bounded region in 2-D or higher
 * @param point - Reference point (default: the centroid)
 * @param axis - Axis direction (any non-zero length)
 */
export function momentOfInertia(
  region: RegionInput,
  point: readonly number[] | undefined,
  axis: readonly number[]
): number;
export function momentOfInertia(region: RegionInput, point?: readonly number[]): number[][];
export function momentOfInertia(
  region: RegionInput,
  point?: readonly number[],
  axis?: readonly number[]
): number | number[][] {
  const fn = 'momentOfInertia';
  const m = toRegionModel(fn, region);
  const d = m.emb;
  if (d < 2) throw new RangeError(`${fn}: expected a region in at least 2 dimensions`);
  if (!m.bounded) throw new RangeError(`${fn}: expected a bounded region`);
  const c = point === undefined ? modelCentroid(m).centroid : toPoint(fn, point, d);
  const id = c.map((_, i) => c.map((_u, j) => (i === j ? 1 : 0)));
  const shifted = affineImage(
    m,
    id,
    c.map((x) => -x)
  );
  const second = id.map((_, i) =>
    id.map((_u, j) => {
      if (j < i) return 0;
      return modelMoment(
        shifted,
        c.map((_v, k) => (k === i ? 1 : 0) + (k === j ? 1 : 0))
      );
    })
  );
  const trace = second.reduce((s, r, i) => s + r[i], 0);
  const matrix = id.map((_, i) =>
    id.map((_u, j) => (i === j ? trace - second[i][i] : 0 - (i < j ? second[i][j] : second[j][i])))
  );
  if (axis === undefined) return matrix;
  const v = toPoint(fn, axis, d);
  const n = vecNorm(v);
  if (n === 0) throw new RangeError(`${fn}: the axis must be non-zero`);
  const u = v.map((x) => x / n);
  return u.reduce((s, x, i) => s + x * vecDot(matrix[i], u), 0);
}

/**
 * Largest distance from a point to a region, matching Mathematica
 * `RegionFarthestDistance[reg, p]`.
 *
 * @param region - Non-empty region (`Infinity` for an unbounded one)
 * @param point - Query point
 */
export function regionFarthestDistance(region: RegionInput, point: readonly number[]): number {
  const fn = 'regionFarthestDistance';
  const m = toRegionModel(fn, region);
  const p = toPoint(fn, point, m.emb);
  if (m.dim === -Infinity) throw new RangeError(`${fn}: the empty region has no farthest point`);
  return m.bounded ? vecDist(p, modelFarthest(m, p)) : Infinity;
}

/** Function of a point, or of a list of points. */
export interface PointQuery<T> {
  (point: readonly number[]): T;
  (points: readonly (readonly number[])[]): T[];
}

function pointQuery<T>(name: string, m: RegionModel, f: (p: number[]) => T): PointQuery<T> {
  function query(arg: readonly number[]): T;
  function query(arg: readonly (readonly number[])[]): T[];
  function query(arg: readonly number[] | readonly (readonly number[])[]): T | T[] {
    if (!Array.isArray(arg)) throw new TypeError(`${name}: expected a point or a list of points`);
    if (Array.isArray(arg[0]) || arg.length === 0)
      return arg.map((p) => f(toPoint(name, p, m.emb)));
    return f(toPoint(name, arg, m.emb));
  }
  return query;
}

/**
 * Reusable membership test, matching Mathematica `RegionMemberFunction` (the result of
 * `RegionMember[reg]`).
 *
 * @param region - Region
 * @returns Function of a point (`boolean`) or a list of points (`boolean[]`)
 */
export function regionMemberFunction(region: RegionInput): PointQuery<boolean> {
  const m = toRegionModel('regionMemberFunction', region);
  return pointQuery('regionMemberFunction', m, (p) => m.contains(p));
}

/** Rejects regions without a nearest point. */
function nonEmpty(fn: string, region: RegionInput): RegionModel {
  const m = toRegionModel(fn, region);
  if (m.dim === -Infinity) throw new RangeError(`${fn}: the empty region has no nearest point`);
  return m;
}

/**
 * Reusable distance function, matching Mathematica `RegionDistanceFunction` (the result of
 * `RegionDistance[reg]`).
 *
 * @param region - Non-empty region
 * @returns Function that gives the distance from a point, or from each point of a list
 */
export function regionDistanceFunction(region: RegionInput): PointQuery<number> {
  const m = nonEmpty('regionDistanceFunction', region);
  return pointQuery('regionDistanceFunction', m, (p) => vecDist(p, modelNearest(m, p)));
}

/**
 * Reusable nearest-point function, matching Mathematica `RegionNearestFunction` (the
 * result of `RegionNearest[reg]`).
 *
 * @param region - Non-empty region
 * @returns Function that gives the nearest region point of a point, or of each point of a list
 */
export function regionNearestFunction(region: RegionInput): PointQuery<number[]> {
  const m = nonEmpty('regionNearestFunction', region);
  return pointQuery('regionNearestFunction', m, (p) => modelNearest(m, p));
}
