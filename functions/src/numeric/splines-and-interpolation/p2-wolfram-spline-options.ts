/**
 * Mathematica / Wolfram Language spline option constructors and accessors
 * for `#1642` (`FN-NUM-6-p2`).
 *
 * Implements:
 * - {@link SplineClosed} (Wolfram `SplineClosed`)
 * - {@link SplineDegree} (Wolfram `SplineDegree`)
 * - {@link SplineKnots} (Wolfram `SplineKnots`)
 * - {@link SplineWeights} (Wolfram `SplineWeights`)
 *
 * All four functions act both as Wolfram-style option constructors (when passed
 * option values or knot-generation parameters) and as structural accessors
 * (when passed any B-spline curve, surface, tuple, or MATLAB B-form object).
 *
 * @packageDocumentation
 */

import {
  p2AssertFinite,
  p2AssertIntRange,
  p2AssertNonDecreasing,
  p2ToMatrix,
  p2ToVector,
  type P2MatrixInput,
  type P2VectorInput,
} from './p2-core.js';

/** Named knot-vector convention accepted by Wolfram {@link SplineKnots}. */
export type SplineKnotMode = 'Clamped' | 'Unclamped' | 'Closed' | 'Automatic';

/** Option object returned by {@link SplineClosed} in constructor form. */
export interface SplineClosedOption {
  /** Whether the spline is closed (or `[closedU, closedV]` for surfaces). */
  readonly splineClosed: boolean | [boolean, boolean];
}

/** Option object returned by {@link SplineDegree} in constructor form. */
export interface SplineDegreeOption {
  /** Polynomial degree `d` (or `[du, dv]` for surfaces / N-D splines). */
  readonly splineDegree: number | number[];
}

/** Option object returned by {@link SplineKnots} in constructor form. */
export interface SplineKnotsOption {
  /** Knot specification: named mode, 1-D knot vector, or multi-axis knot vectors. */
  readonly splineKnots: SplineKnotMode | number[] | number[][];
}

/** Option object returned by {@link SplineWeights} in constructor form. */
export interface SplineWeightsOption {
  /** NURBS weights: `'Automatic'`, 1-D weight vector, or 2-D weight grid. */
  readonly splineWeights: 'Automatic' | number[] | number[][];
}

/** Structural interface covering spline curves, surfaces, B-forms, and tuples. */
export interface SplineInspectable {
  readonly splineClosed?: boolean | readonly [boolean, boolean];
  readonly closed?: boolean | readonly [boolean, boolean];
  readonly extrapolate?: boolean | 'periodic';
  readonly splineDegree?: number | readonly number[];
  readonly degree?: number | readonly number[];
  readonly k?: number | readonly number[];
  readonly kx?: number;
  readonly ky?: number;
  readonly order?: number | readonly number[];
  readonly splineKnots?: SplineKnotMode | readonly number[] | readonly (readonly number[])[];
  readonly knots?: readonly number[] | readonly (readonly number[])[];
  readonly t?: readonly number[] | readonly (readonly number[])[];
  readonly tx?: readonly number[];
  readonly ty?: readonly number[];
  readonly getKnots?: () => readonly number[] | readonly [readonly number[], readonly number[]];
  readonly splineWeights?: 'Automatic' | readonly number[] | readonly (readonly number[])[];
  readonly weights?: readonly number[] | readonly (readonly number[])[];
  readonly c?: readonly number[] | readonly (readonly number[])[];
  readonly coefs?: readonly number[] | readonly (readonly number[])[];
  readonly controlPoints?:
    readonly (readonly number[])[] | readonly (readonly (readonly number[])[])[];
}

function isInspectableObject(v: unknown): v is SplineInspectable {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Float64Array);
}

// =============================================================================
// Row 25: SplineClosed
// =============================================================================

/**
 * Mathematica `SplineClosed`: construct a `splineClosed` option spec or query
 * whether a B-spline curve or surface is closed (periodic).
 *
 * - `SplineClosed(true)` / `SplineClosed([true, false])` -> `{ splineClosed: ... }`
 * - `SplineClosed(spline)` -> `boolean` or `[boolean, boolean]`
 *
 * @param target - Boolean / boolean pair option value, or an inspectable spline object
 * @returns Option object `{ splineClosed }` or queried closedness flag(s)
 */
export function SplineClosed(target: boolean | readonly [boolean, boolean]): SplineClosedOption;
export function SplineClosed(target: SplineInspectable): boolean | [boolean, boolean];
export function SplineClosed(
  target: boolean | readonly [boolean, boolean] | SplineInspectable
): SplineClosedOption | boolean | [boolean, boolean] {
  if (typeof target === 'boolean') {
    return { splineClosed: target };
  }
  if (Array.isArray(target)) {
    if (target.length !== 2 || typeof target[0] !== 'boolean' || typeof target[1] !== 'boolean') {
      throw new TypeError('SplineClosed: array argument must be a [boolean, boolean] pair');
    }
    return { splineClosed: [target[0], target[1]] };
  }
  if (!isInspectableObject(target)) {
    throw new TypeError('SplineClosed: expected a boolean, [boolean, boolean], or spline object');
  }
  if (target.splineClosed !== undefined) {
    const sc = target.splineClosed;
    return typeof sc === 'boolean' ? sc : [sc[0], sc[1]];
  }
  if (target.closed !== undefined) {
    const cl = target.closed;
    return typeof cl === 'boolean' ? cl : [cl[0], cl[1]];
  }
  if (target.extrapolate === 'periodic') return true;
  return false;
}

// =============================================================================
// Row 26: SplineDegree
// =============================================================================

/**
 * Mathematica `SplineDegree`: construct a `splineDegree` option spec or query
 * the polynomial degree(s) of a spline curve, surface, tuple, or B-form.
 *
 * - `SplineDegree(3)` / `SplineDegree([3, 2])` -> `{ splineDegree: ... }`
 * - `SplineDegree(spline)` / `SplineDegree([t, c, k])` -> `number` or `number[]`
 *
 * @param target - Non-negative integer degree(s), spline object, or `[t, c, k]` tuple
 * @returns Option object `{ splineDegree }` or extracted degree(s)
 */
export function SplineDegree(target: number | readonly number[]): SplineDegreeOption;
export function SplineDegree(
  target: SplineInspectable | readonly [P2VectorInput, P2VectorInput, number]
): number | number[];
export function SplineDegree(
  target:
    number | readonly number[] | SplineInspectable | readonly [P2VectorInput, P2VectorInput, number]
): SplineDegreeOption | number | number[] {
  if (typeof target === 'number') {
    return { splineDegree: p2AssertIntRange('SplineDegree', target, 0, 50, 'degree') };
  }
  if (Array.isArray(target)) {
    // Check if [t, c, k] FITPACK tuple
    if (
      target.length === 3 &&
      (Array.isArray(target[0]) || target[0] instanceof Float64Array) &&
      typeof target[2] === 'number'
    ) {
      return p2AssertIntRange('SplineDegree', target[2], 0, 50, 'k');
    }
    if (target.length === 0) {
      throw new RangeError('SplineDegree: degree array must not be empty');
    }
    const degs = (target as readonly number[]).map((d, i) =>
      p2AssertIntRange('SplineDegree', d, 0, 50, `degree[${i}]`)
    );
    return { splineDegree: degs };
  }
  if (!isInspectableObject(target)) {
    throw new TypeError(
      'SplineDegree: expected a non-negative integer, integer array, or spline object'
    );
  }
  if (target.splineDegree !== undefined) {
    const sd = target.splineDegree;
    return typeof sd === 'number' ? sd : [...sd];
  }
  if (target.degree !== undefined) {
    const deg = target.degree;
    return typeof deg === 'number' ? deg : [...deg];
  }
  if (target.k !== undefined) {
    const kVal = target.k;
    return typeof kVal === 'number' ? kVal : [...kVal];
  }
  if (typeof target.kx === 'number' && typeof target.ky === 'number') {
    return [target.kx, target.ky];
  }
  if (target.order !== undefined) {
    const ord = target.order;
    return typeof ord === 'number' ? ord - 1 : ord.map((o) => o - 1);
  }
  throw new TypeError('SplineDegree: object does not expose a spline degree or order');
}

// =============================================================================
// Row 27: SplineKnots
// =============================================================================

/**
 * Mathematica `SplineKnots`: generate canonical Wolfram Language knot vectors,
 * build a `splineKnots` option spec, or extract knot vector(s) from a spline.
 *
 * - `SplineKnots(n, degree, mode?)`: generate a normalized knot vector for `n`
 *   control points of polynomial degree `degree` (`'Clamped'` default, `'Unclamped'`, or `'Closed'`).
 * - `SplineKnots('Clamped' | 'Unclamped' | 'Closed' | 'Automatic')`: option spec `{ splineKnots }`.
 * - `SplineKnots(knotsVector)`: validated option spec `{ splineKnots: number[] }`.
 * - `SplineKnots(spline)`: extract knot vector(s) from a spline object or `[t, c, k]` tuple.
 *
 * @param first - Control-point count `n`, knot mode string, explicit knot vector, or spline object
 * @param degree - Spline degree (required when `first` is control-point count `n`)
 * @param mode - Knot spacing mode when generating knots (`'Clamped'` default, `'Unclamped'`, `'Closed'`)
 * @returns Generated knot vector, extracted knot vector(s), or `{ splineKnots }` option spec
 */
export function SplineKnots(
  n: number,
  degree: number,
  mode?: 'Clamped' | 'Unclamped' | 'Closed'
): number[];
export function SplineKnots(modeOrKnots: SplineKnotMode | P2VectorInput): SplineKnotsOption;
export function SplineKnots(
  spline: SplineInspectable | readonly [P2VectorInput, P2VectorInput, number]
): number[] | number[][];
export function SplineKnots(
  first:
    | number
    | SplineKnotMode
    | P2VectorInput
    | SplineInspectable
    | readonly [P2VectorInput, P2VectorInput, number],
  degree?: number,
  mode: 'Clamped' | 'Unclamped' | 'Closed' = 'Clamped'
): number[] | number[][] | SplineKnotsOption {
  // Form 1: Generate Wolfram canonical knot vector for `n` control points of degree `d`
  if (typeof first === 'number') {
    const n = p2AssertIntRange('SplineKnots', first, 2, 100_000, 'n');
    const d = p2AssertIntRange('SplineKnots', degree, 0, n - 1, 'degree');
    if (mode === 'Clamped') {
      const m = n + d + 1;
      const out = new Array<number>(m);
      const interiorCount = n - d - 1;
      for (let i = 0; i <= d; i++) out[i] = 0;
      for (let j = 1; j <= interiorCount; j++) out[d + j] = j / (interiorCount + 1);
      for (let i = 0; i <= d; i++) out[m - 1 - i] = 1;
      return out;
    }
    if (mode === 'Unclamped') {
      const m = n + d + 1;
      return Array.from({ length: m }, (_, j) => j / (m - 1));
    }
    if (mode === 'Closed') {
      // Closed periodic B-spline wrapping `d` control points: n + 2d + 1 uniform knots with active domain [0, 1]
      const m = n + 2 * d + 1;
      return Array.from({ length: m }, (_, j) => (j - d) / n);
    }
    throw new RangeError(`SplineKnots: unknown knot mode '${String(mode)}'`);
  }

  // Form 2: Named knot-mode option spec
  if (typeof first === 'string') {
    if (
      first !== 'Clamped' &&
      first !== 'Unclamped' &&
      first !== 'Closed' &&
      first !== 'Automatic'
    ) {
      throw new RangeError(
        `SplineKnots: mode must be 'Clamped', 'Unclamped', 'Closed', or 'Automatic' (got '${first}')`
      );
    }
    return { splineKnots: first };
  }

  // Form 3: [t, c, k] tuple or explicit knot vector
  if (Array.isArray(first)) {
    if (
      first.length === 3 &&
      (Array.isArray(first[0]) || first[0] instanceof Float64Array) &&
      typeof first[2] === 'number'
    ) {
      return p2ToVector('SplineKnots', first[0] as P2VectorInput, 't');
    }
    if (first.length > 0 && Array.isArray(first[0])) {
      const multi = (first as readonly P2VectorInput[]).map((row, idx) => {
        const vec = p2ToVector('SplineKnots', row, `knots[${idx}]`);
        p2AssertNonDecreasing('SplineKnots', vec, 2, `knots[${idx}]`);
        return vec;
      });
      return { splineKnots: multi };
    }
    const vec = p2ToVector('SplineKnots', first as P2VectorInput, 'knots');
    p2AssertNonDecreasing('SplineKnots', vec, 2, 'knots');
    return { splineKnots: vec };
  }

  if (first instanceof Float64Array) {
    const vec = Array.from(first);
    p2AssertNonDecreasing('SplineKnots', vec, 2, 'knots');
    return { splineKnots: vec };
  }

  // Form 4: Extract knot vector(s) from a spline object
  if (!isInspectableObject(first)) {
    throw new TypeError(
      'SplineKnots: expected (n, degree), knot mode, knot vector, or spline object'
    );
  }
  if (typeof first.getKnots === 'function') {
    const raw = first.getKnots();
    if (Array.isArray(raw) && raw.length > 0 && Array.isArray(raw[0])) {
      return (raw as readonly (readonly number[])[]).map((row) => [...row]);
    }
    return [...(raw as readonly number[])];
  }
  if (first.t !== undefined) {
    if (Array.isArray(first.t) && first.t.length > 0 && Array.isArray(first.t[0])) {
      return (first.t as readonly (readonly number[])[]).map((row) => [...row]);
    }
    return [...(first.t as readonly number[])];
  }
  if (first.knots !== undefined) {
    if (Array.isArray(first.knots) && first.knots.length > 0 && Array.isArray(first.knots[0])) {
      return (first.knots as readonly (readonly number[])[]).map((row) => [...row]);
    }
    return [...(first.knots as readonly number[])];
  }
  if (first.tx !== undefined && first.ty !== undefined) {
    return [[...first.tx], [...first.ty]];
  }
  if (first.splineKnots !== undefined && typeof first.splineKnots !== 'string') {
    if (Array.isArray(first.splineKnots[0])) {
      return (first.splineKnots as readonly (readonly number[])[]).map((row) => [...row]);
    }
    return [...(first.splineKnots as readonly number[])];
  }
  throw new TypeError('SplineKnots: object does not expose knot vectors');
}

// =============================================================================
// Row 28: SplineWeights
// =============================================================================

/**
 * Mathematica `SplineWeights`: construct a validated NURBS `splineWeights` option
 * spec or extract (or synthesize uniform) weights from a spline curve or surface.
 *
 * - `SplineWeights('Automatic')` -> `{ splineWeights: 'Automatic' }`
 * - `SplineWeights([1, 2, 1])` / `SplineWeights([[1, 1], [1, 2]])` -> validated `{ splineWeights }`
 * - `SplineWeights(spline)` -> extracted weights (`number[]` or `number[][]`), defaulting to
 *   uniform `1`s matching the spline's control-point count/grid when unweighted.
 *
 * @param target - `'Automatic'`, positive weight vector/matrix, or inspectable spline object
 * @returns Option object `{ splineWeights }` or extracted weights
 */
export function SplineWeights(
  target: 'Automatic' | P2VectorInput | P2MatrixInput
): SplineWeightsOption;
export function SplineWeights(target: SplineInspectable): number[] | number[][];
export function SplineWeights(
  target: 'Automatic' | P2VectorInput | P2MatrixInput | SplineInspectable
): SplineWeightsOption | number[] | number[][] {
  if (target === 'Automatic') {
    return { splineWeights: 'Automatic' };
  }
  if (typeof target === 'string') {
    throw new RangeError(`SplineWeights: string mode must be 'Automatic' (got '${target}')`);
  }
  if (Array.isArray(target)) {
    if (target.length === 0) {
      throw new RangeError('SplineWeights: weight array must not be empty');
    }
    if (Array.isArray(target[0])) {
      const mat = p2ToMatrix('SplineWeights', target as P2MatrixInput, 'weights');
      for (let i = 0; i < mat.length; i++) {
        p2AssertFinite('SplineWeights', mat[i], `weights[${i}]`);
        for (let j = 0; j < mat[i].length; j++) {
          if (!(mat[i][j] > 0)) {
            throw new RangeError(
              `SplineWeights: weights must be strictly positive (got ${mat[i][j]})`
            );
          }
        }
      }
      return { splineWeights: mat };
    }
    const vec = p2ToVector('SplineWeights', target as P2VectorInput, 'weights');
    p2AssertFinite('SplineWeights', vec, 'weights');
    for (let i = 0; i < vec.length; i++) {
      if (!(vec[i] > 0)) {
        throw new RangeError(`SplineWeights: weights must be strictly positive (got ${vec[i]})`);
      }
    }
    return { splineWeights: vec };
  }
  if (target instanceof Float64Array) {
    if (target.length === 0) {
      throw new RangeError('SplineWeights: weight array must not be empty');
    }
    const vec = Array.from(target);
    p2AssertFinite('SplineWeights', vec, 'weights');
    for (let i = 0; i < vec.length; i++) {
      if (!(vec[i] > 0)) {
        throw new RangeError(`SplineWeights: weights must be strictly positive (got ${vec[i]})`);
      }
    }
    return { splineWeights: vec };
  }

  if (!isInspectableObject(target)) {
    throw new TypeError('SplineWeights: expected weights array, "Automatic", or spline object');
  }

  const rawW = target.splineWeights ?? target.weights;
  if (rawW !== undefined && rawW !== 'Automatic') {
    if (Array.isArray(rawW) && rawW.length > 0 && Array.isArray(rawW[0])) {
      return (rawW as readonly (readonly number[])[]).map((row) => [...row]);
    }
    return [...(rawW as readonly number[])];
  }

  // Synthesize uniform unit weights matching control-point / coefficient structure
  if (target.controlPoints !== undefined && Array.isArray(target.controlPoints)) {
    const cp = target.controlPoints;
    if (cp.length > 0 && Array.isArray(cp[0]) && cp[0].length > 0 && Array.isArray(cp[0][0])) {
      const grid = cp as readonly (readonly (readonly number[])[])[];
      return grid.map((row) => new Array<number>(row.length).fill(1));
    }
    return new Array<number>(cp.length).fill(1);
  }
  const coefs = target.c ?? target.coefs;
  if (coefs !== undefined && Array.isArray(coefs)) {
    return new Array<number>(coefs.length).fill(1);
  }
  throw new TypeError(
    'SplineWeights: object does not expose weights, controlPoints, or coefficients'
  );
}
