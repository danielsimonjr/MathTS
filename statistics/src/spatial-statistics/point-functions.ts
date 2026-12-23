/**
 * Function objects for spatial point patterns: an intensity over space
 * (`PointDensityFunction`) and a summary statistic over distance (`PointStatisticFunction`).
 *
 * @packageDocumentation
 */

import {
  HistogramPointDensity,
  NearestNeighborG,
  PairCorrelationG,
  SmoothPointDensity,
} from '../statistical-models/descriptive-p2-smoothing.js';
import { BesagL, EmptySpaceF } from '../statistical-models/spatial-and-clustering.js';
import { pointDensity, ripleyK, type SpatialBounds } from './point-processes.js';

/** Options for {@link PointDensityFunction}. */
export interface PointDensityFunctionOptions {
  /**
   * `'smooth'` (default): Gaussian kernel estimate; `'histogram'`: counts per bin volume;
   * `'mean'`: the constant intensity of the window.
   */
  method?: 'smooth' | 'histogram' | 'mean';
  /** Kernel bandwidth for `'smooth'`. */
  bandwidth?: number;
  /** Bins per axis for `'histogram'`. */
  bins?: number | readonly number[];
  /** Observation window for `'mean'` (default: the bounding box of the points). */
  bounds?: SpatialBounds;
}

/** Point intensity over space, returned by {@link PointDensityFunction}. */
export interface PointDensityEstimate {
  /** Intensity at one point; a number is accepted for 1-D patterns. */
  (point: number | readonly number[]): number;
  /** Intensities at several points. */
  (points: readonly (readonly number[])[]): number[];
  /** Estimation method. */
  readonly method: 'smooth' | 'histogram' | 'mean';
  /** Number of points of the pattern. */
  readonly pointCount: number;
  /** Dimension of the points. */
  readonly dimension: number;
}

/** Statistic names accepted by {@link PointStatisticFunction}. */
export type PointStatisticName =
  'RipleyK' | 'BesagL' | 'NearestNeighborG' | 'EmptySpaceF' | 'PairCorrelationG';

/** Options for {@link PointStatisticFunction}; each statistic accepts only its own ones. */
export interface PointStatisticFunctionOptions {
  /**
   * Observation window, for every statistic but `'NearestNeighborG'` (default: the bounding
   * box of the points).
   */
  bounds?: SpatialBounds;
  /**
   * Edge correction: `'RipleyK'` accepts `'translation'` (default), `'border'`,
   * `'isotropic'` and `'none'`; `'BesagL'` accepts `'none'` (default), `'border'` and
   * `'translation'`; `'EmptySpaceF'` accepts `'border'` (default) and `'none'`.
   */
  correction?: 'none' | 'border' | 'translation' | 'isotropic';
  /** Smoothing bandwidth, for `'PairCorrelationG'`. */
  bandwidth?: number;
  /** Test points per axis, for `'EmptySpaceF'`. */
  gridSize?: number;
}

/** Point-pattern statistic over distance, returned by {@link PointStatisticFunction}. */
export interface PointStatistic {
  /** Statistic at one distance. */
  (r: number): number;
  /** Statistic at several distances. */
  (r: readonly number[]): number[];
  /** Name of the statistic. */
  readonly statistic: PointStatisticName;
  /** Number of points of the pattern. */
  readonly pointCount: number;
  /** Dimension of the points. */
  readonly dimension: number;
}

function checkKeys(fn: string, what: string, opts: object, allowed: readonly string[]): void {
  if (opts === null || typeof opts !== 'object')
    throw new TypeError(`${fn}: options must be an object`);
  for (const k of Object.keys(opts)) {
    if (!allowed.includes(k)) throw new TypeError(`${fn}: '${what}' has no option '${k}'`);
  }
}

/** Validated copy of a point pattern; plain numbers become 1-D points. */
function pattern(
  fn: string,
  points: readonly number[] | readonly (readonly number[])[]
): number[][] {
  if (!Array.isArray(points)) throw new TypeError(`${fn}: points must be an array`);
  if (points.length === 0) throw new RangeError(`${fn}: points must not be empty`);
  const pts = points.map((p: unknown): number[] => (Array.isArray(p) ? p.slice() : [p as number]));
  for (const p of pts) {
    if (p.length !== pts[0].length || p.length === 0) {
      throw new RangeError(`${fn}: all points must have the same dimension`);
    }
    for (const x of p) {
      if (typeof x !== 'number') throw new TypeError(`${fn}: coordinates must be numbers`);
      if (!Number.isFinite(x)) throw new RangeError(`${fn}: coordinates must be finite, got ${x}`);
    }
  }
  return pts;
}

/**
 * Estimated intensity (points per unit volume) of a point pattern as a function of the
 * position, the counterpart of the Wolfram `PointDensityFunction` object. It evaluates the
 * estimates of {@link SmoothPointDensity}, {@link HistogramPointDensity} or
 * {@link pointDensity}.
 *
 * @param points - Point pattern; a list of numbers is a 1-D pattern
 * @param opts - Method and its parameters
 * @returns Callable estimate
 */
export function PointDensityFunction(
  points: readonly number[] | readonly (readonly number[])[],
  opts: PointDensityFunctionOptions = {}
): PointDensityEstimate {
  const fn = 'PointDensityFunction';
  const method = opts?.method ?? 'smooth';
  const own: Record<string, string> = { smooth: 'bandwidth', histogram: 'bins', mean: 'bounds' };
  if (!Object.hasOwn(own, method))
    throw new RangeError(`${fn}: unknown method '${String(method)}'`);
  checkKeys(fn, method, opts, ['method', own[method]]);
  const pts = pattern(fn, points);
  const dimension = pts[0].length;
  let at: (p: number[]) => number;
  if (method === 'smooth') at = SmoothPointDensity(pts, opts.bandwidth).evaluate;
  else if (method === 'histogram') at = HistogramPointDensity(pts, opts.bins).evaluate;
  else {
    const mean = pointDensity(pts, opts.bounds);
    const box =
      opts.bounds ??
      pts[0].map((_, k): [number, number] => [
        Math.min(...pts.map((p) => p[k])),
        Math.max(...pts.map((p) => p[k])),
      ]);
    at = (p) => (p.every((x, k) => x >= box[k][0] && x <= box[k][1]) ? mean : 0);
  }
  const single = (p: unknown): number => {
    const q: unknown[] = Array.isArray(p) ? p : [p];
    if (!q.every((x): x is number => typeof x === 'number')) {
      throw new TypeError(`${fn}: expected a point with ${dimension} numeric coordinates`);
    }
    if (q.length !== dimension) {
      throw new RangeError(`${fn}: expected a point of dimension ${dimension}, got ${q.length}`);
    }
    return q.some(Number.isNaN) ? NaN : at(q);
  };
  function evaluate(p: number | readonly number[]): number;
  function evaluate(p: readonly (readonly number[])[]): number[];
  function evaluate(
    p: number | readonly number[] | readonly (readonly number[])[]
  ): number | number[] {
    return Array.isArray(p) && (p.length === 0 || Array.isArray(p[0])) ? p.map(single) : single(p);
  }
  return Object.assign(evaluate, { method, pointCount: pts.length, dimension });
}

/**
 * Summary statistic of a point pattern as a function of the distance, the counterpart of the
 * Wolfram `PointStatisticFunction` object. It evaluates {@link ripleyK}, {@link BesagL},
 * {@link NearestNeighborG}, {@link EmptySpaceF} or {@link PairCorrelationG}.
 *
 * @param points - Pattern of at least two points; a list of numbers is a 1-D pattern
 * @param statistic - Name of the statistic
 * @param opts - Window, edge correction and smoothing of the statistic
 * @returns Callable statistic
 */
export function PointStatisticFunction(
  points: readonly number[] | readonly (readonly number[])[],
  statistic: PointStatisticName,
  opts: PointStatisticFunctionOptions = {}
): PointStatistic {
  const fn = 'PointStatisticFunction';
  const allowed: Record<PointStatisticName, readonly string[]> = {
    RipleyK: ['bounds', 'correction'],
    BesagL: ['bounds', 'correction'],
    NearestNeighborG: [],
    EmptySpaceF: ['bounds', 'correction', 'gridSize'],
    PairCorrelationG: ['bounds', 'bandwidth'],
  };
  if (typeof statistic !== 'string' || !Object.hasOwn(allowed, statistic)) {
    throw new RangeError(`${fn}: unknown statistic '${String(statistic)}'`);
  }
  checkKeys(fn, statistic, opts, allowed[statistic]);
  const pts = pattern(fn, points);
  if (pts.length < 2) throw new RangeError(`${fn}: needs at least 2 points`);
  const { correction, bandwidth, gridSize } = opts;
  const dimension = pts[0].length;
  const bounds =
    opts.bounds ??
    pts[0].map((_, k): [number, number] => [
      Math.min(...pts.map((p) => p[k])),
      Math.max(...pts.map((p) => p[k])),
    ]);
  if (!Array.isArray(bounds) || bounds.length !== dimension) {
    throw new RangeError(`${fn}: bounds must have one [min, max] pair per axis`);
  }
  const volume = bounds.reduce(
    (v: number, [lo, hi]: readonly [number, number]) => v * (hi - lo),
    1
  );
  if (statistic !== 'NearestNeighborG' && !(volume > 0 && Number.isFinite(volume))) {
    throw new RangeError(`${fn}: the observation window must have a positive finite volume`);
  }
  const wrong = (): never => {
    throw new RangeError(`${fn}: '${statistic}' has no edge correction '${String(correction)}'`);
  };
  let at: (r: number[]) => number[];
  switch (statistic) {
    case 'RipleyK':
      if (
        correction !== undefined &&
        !['none', 'border', 'translation', 'isotropic'].includes(correction)
      )
        wrong();
      at = (r) => ripleyK(pts, r, bounds, { ...(correction ? { correction } : {}) }).k.slice();
      break;
    case 'BesagL': {
      const c = correction === 'isotropic' ? wrong() : correction;
      const { evaluate } = BesagL(pts, undefined, {
        bounds,
        ...(c ? { boundaryCorrection: c } : {}),
      });
      at = (r) => evaluate(r);
      break;
    }
    case 'EmptySpaceF': {
      const c = correction === 'isotropic' || correction === 'translation' ? wrong() : correction;
      const { evaluate } = EmptySpaceF(pts, undefined, {
        bounds,
        ...(c ? { boundaryCorrection: c } : {}),
        ...(gridSize !== undefined ? { gridSize } : {}),
      });
      at = (r) => evaluate(r);
      break;
    }
    case 'NearestNeighborG':
      at = (r) => NearestNeighborG(pts, r);
      break;
    default:
      at = (r) =>
        PairCorrelationG(pts, r, {
          regionVolume: volume,
          ...(bandwidth !== undefined ? { bandwidth } : {}),
        });
  }
  function evaluate(r: number): number;
  function evaluate(r: readonly number[]): number[];
  function evaluate(r: number | readonly number[]): number | number[] {
    const list: readonly number[] = typeof r === 'number' ? [r] : r;
    if (!Array.isArray(list)) throw new TypeError(`${fn}: distances must be numbers`);
    for (const x of list) {
      if (typeof x !== 'number') throw new TypeError(`${fn}: distances must be numbers`);
      if (!(x >= 0 && x < Infinity))
        throw new RangeError(`${fn}: distances must be finite and >= 0, got ${x}`);
    }
    if (list.length === 0) return [];
    const v = at(list.slice());
    return typeof r === 'number' ? v[0] : v;
  }
  return Object.assign(evaluate, { statistic, pointCount: pts.length, dimension });
}
