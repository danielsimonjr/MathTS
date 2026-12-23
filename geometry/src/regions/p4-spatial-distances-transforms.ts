/**
 * Squared Euclidean distance, Sokal-Sneath & Yule boolean dissimilarities,
 * homogeneous `TransformationFunction` & `TransformationMatrix`, spatial point
 * selection & boundary correction, unconstrained parameter specs, and offline
 * geodesic/circuity `TravelDistance` & `TravelTime` for #1658 (Mathematica parity).
 *
 * @packageDocumentation
 */

import { haversine } from '../transforms/geodesy.js';
import type { SpatialRegionObject } from './p4-shapes-winding.js';

// =============================================================================
// Public Types
// =============================================================================

/** Homogeneous projective/affine transformation object returned by {@link transformationFunction}. */
export interface TransformationFunctionObject {
  /** Runtime discriminator tag (`'TransformationFunction'`). */
  readonly _type: 'TransformationFunction';
  /** Euclidean point dimension `d >= 1`. */
  readonly dimension: number;
  /** Full `(d + 1) x (d + 1)` homogeneous matrix `[[A, b], [c^T, d]]`. */
  readonly matrix: number[][];
  /** Whether the transformation is affine (bottom row `[0, ..., 0, d]` with `d != 0`). */
  readonly affineQ: boolean;
  /** Apply the transformation to a single `d`-D vector or an array of `d`-D vectors. */
  apply(x: readonly number[]): number[];
  apply(x: readonly (readonly number[])[]): number[][];
  apply(x: readonly number[] | readonly (readonly number[])[]): number[] | number[][];
  /** Exact inverse transformation via homogeneous matrix inversion. */
  inverse(): TransformationFunctionObject;
  /** Composition `this ∘ other` via homogeneous matrix multiplication. */
  compose(other: TransformationFunctionObject): TransformationFunctionObject;
}

/** Named constructor spec accepted by {@link transformationMatrix}. */
export type NamedTransformSpec =
  | { readonly type: 'translation'; readonly vector: readonly number[] }
  | { readonly type: 'scaling'; readonly factors: readonly number[] }
  | { readonly type: 'rotation2d'; readonly angle: number }
  | {
      readonly type: 'rotation3d';
      readonly angle: number;
      readonly axis: readonly [number, number, number];
    }
  | {
      readonly type: 'shearing';
      readonly angle: number;
      readonly direction: readonly number[];
      readonly normal: readonly number[];
    }
  | { readonly type: 'reflection'; readonly normal: readonly number[] };

/** Structured spatial point collection accepted by {@link spatialPointSelect}. */
export interface SpatialPointCollection<
  A extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Spatial point coordinates `[[x, y, ...], ...]`. */
  readonly points: readonly (readonly number[])[];
  /** Optional observation region. */
  readonly region?: SpatialRegionObject;
  /** Optional per-point annotation records aligned by index with `points`. */
  readonly annotations?: readonly A[];
}

/** Edge-correction method for {@link spatialBoundaryCorrection}. */
export type SpatialBoundaryCorrectionMethod = 'BorderMargin' | 'Ripley' | 'Translation' | 'None';

/** Result returned by {@link spatialBoundaryCorrection}. */
export interface SpatialBoundaryCorrectionResult {
  /** Applied boundary correction method. */
  readonly method: SpatialBoundaryCorrectionMethod;
  /** Evaluation radius `r >= 0`. */
  readonly radius: number;
  /** Per-point weights (`BorderMargin`/`None`) or pairwise matrix weights (`Ripley`/`Translation`). */
  readonly weights: number[] | number[][];
  /** 0-based indices of points retained with non-zero weight. */
  readonly retainedIndices: number[];
  /** Sum of retained weights (`BorderMargin`/`None`) or count of retained points. */
  readonly effectiveCount: number;
}

/** Structured unconstrained-parameter descriptor returned by {@link unconstrainedParameters}. */
export interface UnconstrainedParametersObject {
  /** Runtime discriminator tag (`'UnconstrainedParameters'`). */
  readonly _type: 'UnconstrainedParameters';
  /** Deduplicated ordered list of unconstrained parameter names. */
  readonly parameters: readonly string[];
  /** Optional per-parameter initial values. */
  readonly initialValues: Readonly<Record<string, number>>;
  /** Optional per-parameter domain bounds `[min, max]`. */
  readonly bounds: Readonly<Record<string, readonly [number, number]>>;
  /** Check whether a parameter name is marked unconstrained. */
  has(name: string): boolean;
  /** Partition an input parameter list into `{ unconstrained, constrained }`. */
  partition(allParams: readonly string[]): {
    unconstrained: string[];
    constrained: string[];
  };
}

/** Waypoint coordinate accepted by {@link travelDistance} and {@link travelTime}. */
export type TravelWaypoint =
  readonly number[] | { readonly latitude: number; readonly longitude: number };

/** Travel mode for {@link travelDistance} and {@link travelTime}. */
export type TravelMode = 'geodesic' | 'driving' | 'walking' | 'biking' | 'flying' | 'euclidean';

/** Options for {@link travelDistance}. */
export interface TravelDistanceOptions {
  /** Travel mode controlling default circuity factor (default `'geodesic'`). */
  mode?: TravelMode;
  /** Output distance unit (`'km'` default, `'m'`, or `'mi'`). */
  units?: 'km' | 'm' | 'mi';
  /** Geodetic Earth model for lat/lon waypoints (`'WGS84'` default, or `'sphere'`). */
  model?: 'WGS84' | 'sphere';
  /** Explicit circuity / detour multiplier `>= 1` overriding mode default. */
  detourFactor?: number;
}

/** Options for {@link travelTime}. */
export interface TravelTimeOptions {
  /** Travel mode controlling default speed and circuity (default `'driving'`). */
  mode?: Exclude<TravelMode, 'geodesic' | 'euclidean'>;
  /** Output time unit (`'s'` default, `'min'`, or `'h'`). */
  units?: 's' | 'min' | 'h';
  /** Explicit average travel speed in km/h (`> 0`) overriding mode default. */
  speedKmh?: number;
  /** Geodetic Earth model (`'WGS84'` default, or `'sphere'`). */
  model?: 'WGS84' | 'sphere';
  /** Explicit circuity / detour multiplier `>= 1` overriding mode default. */
  detourFactor?: number;
}

// =============================================================================
// Internal Math & Validation Helpers
// =============================================================================

function assertFinite(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite, got ${value}`);
  }
  return value;
}

function parseBoolVector(fn: string, vec: unknown): boolean[] {
  if (!Array.isArray(vec)) {
    throw new TypeError(`${fn}: expected a boolean or {0, 1} array`);
  }
  const out = new Array<boolean>(vec.length);
  for (let i = 0; i < vec.length; i++) {
    const v = vec[i];
    if (typeof v === 'boolean') {
      out[i] = v;
    } else if (v === 0 || v === 1) {
      out[i] = v === 1;
    } else {
      throw new TypeError(`${fn}: element at index ${i} must be boolean or 0/1, got ${String(v)}`);
    }
  }
  return out;
}

function invertSquare(A: readonly (readonly number[])[]): number[][] | null {
  const n = A.length;
  const aug: number[][] = A.map((row, i) => {
    const ext = new Array<number>(2 * n).fill(0);
    for (let j = 0; j < n; j++) ext[j] = row[j];
    ext[n + i] = 1;
    return ext;
  });
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(aug[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(aug[r][col]);
      if (v > pivotAbs) {
        pivotAbs = v;
        pivotRow = r;
      }
    }
    if (pivotAbs <= 1e-13) return null;
    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }
    const piv = aug[col][col];
    for (let c = 0; c < 2 * n; c++) aug[col][c] /= piv;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      if (factor === 0) continue;
      for (let c = 0; c < 2 * n; c++) aug[r][c] -= factor * aug[col][c];
    }
  }
  return aug.map((row) => row.slice(n));
}

function matMulSq(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[]
): number[][] {
  const n = A.length;
  const out: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      const aik = A[i][k];
      if (aik === 0) continue;
      for (let j = 0; j < n; j++) out[i][j] += aik * B[k][j];
    }
  }
  return out;
}

function isRegionLike(val: unknown): val is SpatialRegionObject {
  if (typeof val !== 'object' || val === null) return false;
  if (!('_type' in val) || !('contains' in val) || !('bounds' in val)) return false;
  return (val as { _type: unknown })._type === 'Region';
}

function isTransformationFunctionObj(val: unknown): val is TransformationFunctionObject {
  if (typeof val !== 'object' || val === null) return false;
  if (!('_type' in val) || !('matrix' in val) || !('apply' in val)) return false;
  return (val as { _type: unknown })._type === 'TransformationFunction';
}

// =============================================================================
// SquaredEuclideanDistance, SokalSneathDissimilarity, YuleDissimilarity (Rows 9, 2, 26)
// =============================================================================

/**
 * Compute the squared Euclidean distance `sum((u_i - v_i)^2)` between two scalars
 * or equal-length numeric vectors, matching Mathematica `SquaredEuclideanDistance[u, v]`.
 *
 * @param u - First number or numeric vector
 * @param v - Second number or numeric vector
 * @returns Non-negative squared Euclidean distance (`NaN` if any element is `NaN`)
 */
export function squaredEuclideanDistance(
  u: number | readonly number[] | Float64Array,
  v: number | readonly number[] | Float64Array
): number {
  if (typeof u === 'number' && typeof v === 'number') {
    const d = u - v;
    return d * d;
  }
  const isSeqU = Array.isArray(u) || u instanceof Float64Array;
  const isSeqV = Array.isArray(v) || v instanceof Float64Array;
  if (!isSeqU || !isSeqV) {
    throw new TypeError(
      'squaredEuclideanDistance: both arguments must be numbers or equal-length numeric arrays'
    );
  }
  if (u.length !== v.length) {
    throw new RangeError(
      `squaredEuclideanDistance: vectors must have equal length (${u.length} vs ${v.length})`
    );
  }
  let sum = 0;
  for (let i = 0; i < u.length; i++) {
    const ui = u[i];
    const vi = v[i];
    if (typeof ui !== 'number' || typeof vi !== 'number') {
      throw new TypeError(
        `squaredEuclideanDistance: vector elements must be numbers at index ${i}`
      );
    }
    const d = ui - vi;
    sum += d * d;
  }
  return sum;
}

/**
 * Compute the Sokal-Sneath dissimilarity between two equal-length boolean or `{0, 1}`
 * vectors, matching Mathematica `SokalSneathDissimilarity[u, v]` and
 * `scipy.spatial.distance.sokalsneath`.
 *
 * Defined as `2 * (n10 + n01) / (n11 + 2 * (n10 + n01))` (returns `0` when all entries
 * are `false`/`0` or empty).
 *
 * @param u - First boolean or `{0, 1}` vector
 * @param v - Second boolean or `{0, 1}` vector
 * @returns Sokal-Sneath dissimilarity in `[0, 1]`
 */
export function sokalSneathDissimilarity(
  u: readonly (boolean | number)[],
  v: readonly (boolean | number)[]
): number {
  const a = parseBoolVector('sokalSneathDissimilarity', u);
  const b = parseBoolVector('sokalSneathDissimilarity', v);
  if (a.length !== b.length) {
    throw new RangeError(
      `sokalSneathDissimilarity: vectors must have equal length (${a.length} vs ${b.length})`
    );
  }
  let n11 = 0;
  let n10 = 0;
  let n01 = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] && b[i]) n11++;
    else if (a[i] && !b[i]) n10++;
    else if (!a[i] && b[i]) n01++;
  }
  const r = n10 + n01;
  const denom = n11 + 2 * r;
  return denom === 0 ? 0 : (2 * r) / denom;
}

/**
 * Compute the Yule dissimilarity between two equal-length boolean or `{0, 1}`
 * vectors, matching Mathematica `YuleDissimilarity[u, v]` and
 * `scipy.spatial.distance.yule`.
 *
 * Defined as `2 * n10 * n01 / (n11 * n00 + n10 * n01)` (returns `0` when `n10 * n01 === 0`).
 *
 * @param u - First boolean or `{0, 1}` vector
 * @param v - Second boolean or `{0, 1}` vector
 * @returns Yule dissimilarity in `[0, 2]`
 */
export function yuleDissimilarity(
  u: readonly (boolean | number)[],
  v: readonly (boolean | number)[]
): number {
  const a = parseBoolVector('yuleDissimilarity', u);
  const b = parseBoolVector('yuleDissimilarity', v);
  if (a.length !== b.length) {
    throw new RangeError(
      `yuleDissimilarity: vectors must have equal length (${a.length} vs ${b.length})`
    );
  }
  let n11 = 0;
  let n10 = 0;
  let n01 = 0;
  let n00 = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] && b[i]) n11++;
    else if (a[i] && !b[i]) n10++;
    else if (!a[i] && b[i]) n01++;
    else n00++;
  }
  const halfR = n10 * n01;
  if (halfR === 0) return 0;
  return (2 * halfR) / (n11 * n00 + halfR);
}

// =============================================================================
// TransformationFunction & TransformationMatrix (Rows 14 & 15)
// =============================================================================

/**
 * Create a homogeneous geometric transformation object from a `(d + 1) x (d + 1)`
 * matrix, matching Mathematica `TransformationFunction[m]`.
 *
 * Maps a vector `x in R^d` to `(A x + b) / (c^T x + d)` where `m = [[A, b], [c^T, d]]`.
 * Supports applying to single vectors or lists of vectors, `.inverse()`, and `.compose()`.
 *
 * @param matrix - Square `(d + 1) x (d + 1)` homogeneous matrix (`size >= 2`)
 * @returns Resulting {@link TransformationFunctionObject}
 */
export function transformationFunction(
  matrix: readonly (readonly number[])[]
): TransformationFunctionObject {
  if (!Array.isArray(matrix) || matrix.length < 2) {
    throw new TypeError(
      'transformationFunction: expected a square (d+1)x(d+1) matrix with size >= 2'
    );
  }
  const size = matrix.length;
  const dim = size - 1;
  const M: number[][] = [];
  for (let i = 0; i < size; i++) {
    const row = matrix[i];
    if (!Array.isArray(row) || row.length !== size) {
      throw new RangeError(`transformationFunction: matrix must be square (${size}x${size})`);
    }
    M.push(row.map((v, j) => assertFinite('transformationFunction', `m[${i}][${j}]`, v)));
  }

  const last = M[dim];
  const affineQ =
    Math.abs(last[dim]) > 1e-13 && last.slice(0, dim).every((v) => Math.abs(v) <= 1e-13);

  const applyOne = (pt: readonly number[]): number[] => {
    if (!Array.isArray(pt) || pt.length !== dim) {
      throw new RangeError(`transformationFunction.apply: expected ${dim}-D point`);
    }
    for (let j = 0; j < dim; j++) {
      assertFinite('transformationFunction.apply', `x[${j}]`, pt[j]);
    }
    let den = M[dim][dim];
    for (let j = 0; j < dim; j++) den += M[dim][j] * pt[j];
    const out = new Array<number>(dim);
    for (let i = 0; i < dim; i++) {
      let num = M[i][dim];
      for (let j = 0; j < dim; j++) num += M[i][j] * pt[j];
      out[i] = num / den;
    }
    return out;
  };

  function applyImpl(x: readonly number[]): number[];
  function applyImpl(x: readonly (readonly number[])[]): number[][];
  function applyImpl(x: readonly number[] | readonly (readonly number[])[]): number[] | number[][];
  function applyImpl(x: readonly number[] | readonly (readonly number[])[]): number[] | number[][] {
    if (!Array.isArray(x)) {
      throw new TypeError('transformationFunction.apply: expected a point or array of points');
    }
    if (x.length === 0) return [];
    if (Array.isArray(x[0])) {
      return (x as readonly (readonly number[])[]).map((pt) => applyOne(pt));
    }
    return applyOne(x as readonly number[]);
  }

  return {
    _type: 'TransformationFunction',
    dimension: dim,
    matrix: M.map((r) => r.slice()),
    affineQ,
    apply: applyImpl,
    inverse(): TransformationFunctionObject {
      const inv = invertSquare(M);
      if (inv === null) {
        throw new RangeError('transformationFunction.inverse: homogeneous matrix is singular');
      }
      return transformationFunction(inv);
    },
    compose(other: TransformationFunctionObject): TransformationFunctionObject {
      if (!isTransformationFunctionObj(other)) {
        throw new TypeError('transformationFunction.compose: expected a TransformationFunction');
      }
      if (other.dimension !== dim) {
        throw new RangeError(
          `transformationFunction.compose: dimension mismatch (${dim} vs ${other.dimension})`
        );
      }
      return transformationFunction(matMulSq(M, other.matrix));
    },
  };
}

/**
 * Extract or construct the `(d + 1) x (d + 1)` homogeneous transformation matrix,
 * matching Mathematica `TransformationMatrix[tfun]`.
 *
 * Accepts a {@link TransformationFunctionObject}, any object with a homogeneous `.matrix`
 * (such as `LinearFractionalTransform`), an affine `{ matrix, translation }` pair,
 * a named {@link NamedTransformSpec} (`translation`, `scaling`, `rotation2d`,
 * `rotation3d`, `shearing`, `reflection`), or a `d x d` linear matrix.
 *
 * @param input - Transformation object, affine/named spec, or linear matrix
 * @returns Homogeneous `(d + 1) x (d + 1)` matrix
 */
export function transformationMatrix(
  input:
    | TransformationFunctionObject
    | { readonly matrix: readonly (readonly number[])[]; readonly translation?: readonly number[] }
    | NamedTransformSpec
    | readonly (readonly number[])[]
): number[][] {
  if (Array.isArray(input)) {
    const d = input.length;
    if (d === 0) throw new RangeError('transformationMatrix: matrix must be non-empty');
    const out: number[][] = [];
    for (let i = 0; i < d; i++) {
      const row = input[i];
      if (!Array.isArray(row) || row.length !== d) {
        throw new RangeError(`transformationMatrix: linear matrix must be square (${d}x${d})`);
      }
      out.push([...row.map((v, j) => assertFinite('transformationMatrix', `m[${i}][${j}]`, v)), 0]);
    }
    const bottom = new Array<number>(d + 1).fill(0);
    bottom[d] = 1;
    out.push(bottom);
    return out;
  }

  if (typeof input !== 'object' || input === null) {
    throw new TypeError('transformationMatrix: expected a transformation object, spec, or matrix');
  }

  if ('matrix' in input && Array.isArray(input.matrix)) {
    const M = input.matrix;
    if ('translation' in input && input.translation !== undefined) {
      const d = M.length;
      if (input.translation.length !== d) {
        throw new RangeError(`transformationMatrix: translation must have length ${d}`);
      }
      const out: number[][] = [];
      for (let i = 0; i < d; i++) {
        if (!Array.isArray(M[i]) || M[i].length !== d) {
          throw new RangeError(`transformationMatrix: matrix must be ${d}x${d}`);
        }
        out.push([
          ...M[i].map((v, j) => assertFinite('transformationMatrix', `matrix[${i}][${j}]`, v)),
          assertFinite('transformationMatrix', `translation[${i}]`, input.translation[i]),
        ]);
      }
      const bottom = new Array<number>(d + 1).fill(0);
      bottom[d] = 1;
      out.push(bottom);
      return out;
    }
    return M.map((row, i) =>
      row.map((v, j) => assertFinite('transformationMatrix', `matrix[${i}][${j}]`, v))
    );
  }

  if ('type' in input) {
    const spec = input as NamedTransformSpec;
    if (spec.type === 'translation') {
      const v = spec.vector.map((x, i) => assertFinite('transformationMatrix', `vector[${i}]`, x));
      const d = v.length;
      if (d === 0)
        throw new RangeError('transformationMatrix(translation): vector must be non-empty');
      return Array.from({ length: d + 1 }, (_, i) =>
        Array.from({ length: d + 1 }, (_, j) => (i === j ? 1 : j === d && i < d ? v[i] : 0))
      );
    }
    if (spec.type === 'scaling') {
      const f = spec.factors.map((x, i) =>
        assertFinite('transformationMatrix', `factors[${i}]`, x)
      );
      const d = f.length;
      if (d === 0) throw new RangeError('transformationMatrix(scaling): factors must be non-empty');
      return Array.from({ length: d + 1 }, (_, i) =>
        Array.from({ length: d + 1 }, (_, j) => (i === j ? (i < d ? f[i] : 1) : 0))
      );
    }
    if (spec.type === 'rotation2d') {
      const th = assertFinite('transformationMatrix', 'angle', spec.angle);
      const c = Math.cos(th);
      const s = Math.sin(th);
      return [
        [c, -s, 0],
        [s, c, 0],
        [0, 0, 1],
      ];
    }
    if (spec.type === 'rotation3d') {
      const th = assertFinite('transformationMatrix', 'angle', spec.angle);
      const ax = spec.axis.map((x, i) => assertFinite('transformationMatrix', `axis[${i}]`, x));
      const len = Math.hypot(ax[0], ax[1], ax[2]);
      if (len <= 1e-14) throw new RangeError('transformationMatrix(rotation3d): zero axis');
      const ux = ax[0] / len;
      const uy = ax[1] / len;
      const uz = ax[2] / len;
      const c = Math.cos(th);
      const s = Math.sin(th);
      const t = 1 - c;
      return [
        [c + ux * ux * t, ux * uy * t - uz * s, ux * uz * t + uy * s, 0],
        [uy * ux * t + uz * s, c + uy * uy * t, uy * uz * t - ux * s, 0],
        [uz * ux * t - uy * s, uz * uy * t + ux * s, c + uz * uz * t, 0],
        [0, 0, 0, 1],
      ];
    }
    if (spec.type === 'reflection') {
      const n = spec.normal.map((x, i) => assertFinite('transformationMatrix', `normal[${i}]`, x));
      const d = n.length;
      let nSq = 0;
      for (const v of n) nSq += v * v;
      if (nSq <= 1e-24) throw new RangeError('transformationMatrix(reflection): zero normal');
      const out = Array.from({ length: d + 1 }, (_, i) =>
        Array.from({ length: d + 1 }, (_, j) => {
          if (i === d && j === d) return 1;
          if (i === d || j === d) return 0;
          return (i === j ? 1 : 0) - (2 * n[i] * n[j]) / nSq;
        })
      );
      return out;
    }
    if (spec.type === 'shearing') {
      const th = assertFinite('transformationMatrix', 'angle', spec.angle);
      const dir = spec.direction.map((x, i) =>
        assertFinite('transformationMatrix', `direction[${i}]`, x)
      );
      const norm = spec.normal.map((x, i) =>
        assertFinite('transformationMatrix', `normal[${i}]`, x)
      );
      const d = dir.length;
      if (d === 0 || norm.length !== d) {
        throw new RangeError('transformationMatrix(shearing): direction and normal must match');
      }
      const dLen = Math.hypot(...dir);
      const nLen = Math.hypot(...norm);
      if (dLen <= 1e-14 || nLen <= 1e-14) {
        throw new RangeError(
          'transformationMatrix(shearing): non-zero direction and normal required'
        );
      }
      const sh = Math.tan(th);
      return Array.from({ length: d + 1 }, (_, i) =>
        Array.from({ length: d + 1 }, (_, j) => {
          if (i === d && j === d) return 1;
          if (i === d || j === d) return 0;
          return (i === j ? 1 : 0) + sh * (dir[i] / dLen) * (norm[j] / nLen);
        })
      );
    }
  }
  throw new TypeError('transformationMatrix: unrecognized transformation input');
}

// =============================================================================
// SpatialPointSelect & SpatialBoundaryCorrection (Rows 6 & 4)
// =============================================================================

/**
 * Filter a spatial point collection or raw point array by a region, predicate, or
 * annotation filter object, matching Mathematica `SpatialPointSelect[spdata, crit]`.
 *
 * @param data - Raw point array `number[][]` or {@link SpatialPointCollection}
 * @param criterion - Predicate `(pt, ann, idx) => boolean`, a {@link SpatialRegionObject}, or key/value annotation matcher
 * @returns Filtered array or {@link SpatialPointCollection} preserving the input shape
 */
export function spatialPointSelect<A extends Record<string, unknown>>(
  data: SpatialPointCollection<A>,
  criterion:
    | SpatialRegionObject
    | ((point: readonly number[], annotation: A | undefined, index: number) => boolean)
    | Readonly<Record<string, unknown>>
): SpatialPointCollection<A>;
export function spatialPointSelect(
  data: readonly (readonly number[])[],
  criterion:
    | SpatialRegionObject
    | ((point: readonly number[], annotation: undefined, index: number) => boolean)
): number[][];
export function spatialPointSelect<A extends Record<string, unknown>>(
  data: readonly (readonly number[])[] | SpatialPointCollection<A>,
  criterion:
    | SpatialRegionObject
    | ((point: readonly number[], annotation: A | undefined, index: number) => boolean)
    | Readonly<Record<string, unknown>>
): number[][] | SpatialPointCollection<A> {
  const collection: SpatialPointCollection<A> | null =
    typeof data === 'object' && data !== null && 'points' in data ? data : null;
  const points = collection !== null ? collection.points : data;
  if (!Array.isArray(points)) {
    throw new TypeError('spatialPointSelect: expected a point array or SpatialPointCollection');
  }
  const anns = collection !== null ? collection.annotations : undefined;
  if (anns !== undefined && anns.length !== points.length) {
    throw new RangeError(
      `spatialPointSelect: annotations length (${anns.length}) must match points length (${points.length})`
    );
  }

  let matchFn: (pt: readonly number[], ann: A | undefined, idx: number) => boolean;
  if (isRegionLike(criterion)) {
    matchFn = (pt) => criterion.contains(pt);
  } else if (typeof criterion === 'function') {
    matchFn = criterion;
  } else if (typeof criterion === 'object' && criterion !== null) {
    const entries = Object.entries(criterion);
    matchFn = (_pt, ann) => {
      if (ann === undefined) return false;
      for (const [k, cond] of entries) {
        const val = ann[k];
        if (typeof cond === 'function') {
          if (!(cond as (v: unknown) => boolean)(val)) return false;
        } else if (!Object.is(val, cond)) {
          return false;
        }
      }
      return true;
    };
  } else {
    throw new TypeError(
      'spatialPointSelect: criterion must be a Region, predicate function, or annotation filter object'
    );
  }

  const keptPts: number[][] = [];
  const keptAnns: A[] = [];
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    const ann = anns?.[i];
    if (matchFn(pt, ann, i)) {
      keptPts.push(pt.slice());
      if (anns !== undefined && ann !== undefined) keptAnns.push(ann);
    }
  }

  if (collection === null) return keptPts;
  const out: SpatialPointCollection<A> = {
    points: keptPts,
    ...(collection.region !== undefined ? { region: collection.region } : {}),
    ...(anns !== undefined ? { annotations: keptAnns } : {}),
  };
  return out;
}

/** Approximate distance from an interior point `p` to the boundary of `region`. */
function distToRegionBoundary(p: readonly number[], region: SpatialRegionObject): number {
  const b = region.bounds();
  const d = region.embeddingDimension;
  // Fast exact path for axis-aligned boxes/cuboids
  if (region.kind === 'cuboid' && b.length === d) {
    let minD = Infinity;
    for (let k = 0; k < d; k++) {
      minD = Math.min(minD, p[k] - b[k][0], b[k][1] - p[k]);
    }
    return Math.max(0, minD);
  }
  // General region: radial bisection along uniform directions to find minimum exit distance
  if (!region.contains(p)) return 0;
  let diag = 0;
  for (let k = 0; k < b.length; k++) {
    const span = b[k][1] - b[k][0];
    if (Number.isFinite(span)) diag += span * span;
  }
  const maxStep = Math.sqrt(Math.max(diag, 1)) * 1.1;
  const dirs: number[][] = [];
  if (d === 2) {
    const M = 64;
    for (let i = 0; i < M; i++) {
      const th = (2 * Math.PI * i) / M;
      dirs.push([Math.cos(th), Math.sin(th)]);
    }
  } else {
    // 26 principal/face/corner directions in 3-D (or axis directions in d-D)
    for (let k = 0; k < d; k++) {
      const pos = new Array<number>(d).fill(0);
      const neg = new Array<number>(d).fill(0);
      pos[k] = 1;
      neg[k] = -1;
      dirs.push(pos, neg);
    }
    if (d === 3) {
      const inv3 = 1 / Math.sqrt(3);
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          for (const sz of [-1, 1]) {
            dirs.push([sx * inv3, sy * inv3, sz * inv3]);
          }
        }
      }
    }
  }
  let best = Infinity;
  for (const dir of dirs) {
    let lo = 0;
    let hi = maxStep;
    for (let it = 0; it < 28; it++) {
      const mid = 0.5 * (lo + hi);
      const q = p.map((c, k) => c + mid * dir[k]);
      if (region.contains(q)) lo = mid;
      else hi = mid;
    }
    if (lo < best) best = lo;
  }
  return best;
}

/**
 * Compute spatial point-pattern boundary/edge-correction weights for an observation
 * window, matching Mathematica `SpatialBoundaryCorrection` methods
 * (`'BorderMargin'`, `'Ripley'`, `'Translation'`, `'None'`).
 *
 * @param points - Observed spatial point coordinates `[[x, y, ...], ...]`
 * @param region - Bounded full-dimensional observation {@link SpatialRegionObject}
 * @param radius - Interaction radius `r >= 0`
 * @param method - Boundary correction method (default `'BorderMargin'`)
 * @returns Resulting {@link SpatialBoundaryCorrectionResult}
 */
export function spatialBoundaryCorrection(
  points: readonly (readonly number[])[],
  region: SpatialRegionObject,
  radius: number,
  method: SpatialBoundaryCorrectionMethod = 'BorderMargin'
): SpatialBoundaryCorrectionResult {
  if (!Array.isArray(points)) {
    throw new TypeError('spatialBoundaryCorrection: points must be an array');
  }
  if (!isRegionLike(region)) {
    throw new TypeError('spatialBoundaryCorrection: region must be a Region');
  }
  const r = assertFinite('spatialBoundaryCorrection', 'radius', radius);
  if (r < 0) {
    throw new RangeError(`spatialBoundaryCorrection: radius must be >= 0, got ${r}`);
  }
  const d = region.embeddingDimension;
  const pts = points.map((pt, i) => {
    if (!Array.isArray(pt) || pt.length !== d) {
      throw new RangeError(`spatialBoundaryCorrection: point at index ${i} must be ${d}-D`);
    }
    return pt.map((v, j) => assertFinite('spatialBoundaryCorrection', `points[${i}][${j}]`, v));
  });
  const n = pts.length;

  if (method === 'None') {
    const weights = new Array<number>(n).fill(1);
    const retainedIndices = Array.from({ length: n }, (_, i) => i);
    return { method, radius: r, weights, retainedIndices, effectiveCount: n };
  }

  if (method === 'BorderMargin') {
    const weights = new Array<number>(n).fill(0);
    const retainedIndices: number[] = [];
    for (let i = 0; i < n; i++) {
      if (distToRegionBoundary(pts[i], region) >= r - 1e-12) {
        weights[i] = 1;
        retainedIndices.push(i);
      }
    }
    return {
      method,
      radius: r,
      weights,
      retainedIndices,
      effectiveCount: retainedIndices.length,
    };
  }

  if (method === 'Ripley') {
    const weights: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const retainedIndices: number[] = [];
    const M = 180;
    for (let i = 0; i < n; i++) {
      let hasPair = false;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        let dSq = 0;
        for (let k = 0; k < d; k++) {
          const diff = pts[i][k] - pts[j][k];
          dSq += diff * diff;
        }
        const dij = Math.sqrt(dSq);
        if (dij > r + 1e-12 || dij <= 1e-14) continue;
        // Fraction of circle (2-D) / Fibonacci sphere (3-D) around pts[i] of radius dij inside region
        let insideCnt = 0;
        if (d === 2) {
          for (let s = 0; s < M; s++) {
            const th = (2 * Math.PI * (s + 0.5)) / M;
            if (region.contains([pts[i][0] + dij * Math.cos(th), pts[i][1] + dij * Math.sin(th)])) {
              insideCnt++;
            }
          }
        } else if (d === 3) {
          const golden = Math.PI * (3 - Math.sqrt(5));
          for (let s = 0; s < M; s++) {
            const z = 1 - (2 * (s + 0.5)) / M;
            const rad = Math.sqrt(Math.max(0, 1 - z * z));
            const phi = golden * s;
            if (
              region.contains([
                pts[i][0] + dij * rad * Math.cos(phi),
                pts[i][1] + dij * rad * Math.sin(phi),
                pts[i][2] + dij * z,
              ])
            ) {
              insideCnt++;
            }
          }
        } else {
          insideCnt = M;
        }
        if (insideCnt > 0) {
          weights[i][j] = M / insideCnt;
          hasPair = true;
        }
      }
      if (hasPair) retainedIndices.push(i);
    }
    return {
      method,
      radius: r,
      weights,
      retainedIndices,
      effectiveCount: retainedIndices.length,
    };
  }

  if (method === 'Translation') {
    const b = region.bounds();
    const lens = b.map(([lo, hi]) => hi - lo);
    const weights: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const retainedIndices: number[] = [];
    for (let i = 0; i < n; i++) {
      let hasPair = false;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        let dSq = 0;
        for (let k = 0; k < d; k++) {
          const diff = pts[i][k] - pts[j][k];
          dSq += diff * diff;
        }
        const dij = Math.sqrt(dSq);
        if (dij > r + 1e-12) continue;
        // Ohser-Stoyan box translation weight: prod_k (L_k / (L_k - |dx_k|))
        let frac = 1;
        for (let k = 0; k < d; k++) {
          const overlap = lens[k] - Math.abs(pts[i][k] - pts[j][k]);
          if (overlap <= 1e-14) {
            frac = 0;
            break;
          }
          frac *= overlap / lens[k];
        }
        if (frac > 0) {
          weights[i][j] = 1 / frac;
          hasPair = true;
        }
      }
      if (hasPair) retainedIndices.push(i);
    }
    return {
      method,
      radius: r,
      weights,
      retainedIndices,
      effectiveCount: retainedIndices.length,
    };
  }

  throw new RangeError(`spatialBoundaryCorrection: unsupported method '${String(method)}'`);
}

// =============================================================================
// UnconstrainedParameters (Row 22)
// =============================================================================

/**
 * Construct a structured unconstrained-parameter specification for geometric scenes
 * and solvers, matching Mathematica `UnconstrainedParameters -> {p1, p2, ...}`.
 *
 * @param params - Array of unique parameter names to treat as unconstrained
 * @param opts - Optional `{ initialValues?, bounds? }` metadata
 * @returns Frozen {@link UnconstrainedParametersObject}
 */
export function unconstrainedParameters(
  params: readonly string[],
  opts?: {
    initialValues?: Readonly<Record<string, number>>;
    bounds?: Readonly<Record<string, readonly [number, number]>>;
  }
): UnconstrainedParametersObject {
  if (!Array.isArray(params)) {
    throw new TypeError('unconstrainedParameters: params must be an array of parameter names');
  }
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (let i = 0; i < params.length; i++) {
    const name = params[i];
    if (typeof name !== 'string' || name.length === 0) {
      throw new TypeError(
        `unconstrainedParameters: parameter at index ${i} must be a non-empty string`
      );
    }
    if (!seen.has(name)) {
      seen.add(name);
      ordered.push(name);
    }
  }

  const initialValues: Record<string, number> = {};
  if (opts?.initialValues !== undefined) {
    for (const [k, v] of Object.entries(opts.initialValues)) {
      initialValues[k] = assertFinite('unconstrainedParameters', `initialValues.${k}`, v);
    }
  }
  const bounds: Record<string, [number, number]> = {};
  if (opts?.bounds !== undefined) {
    for (const [k, pair] of Object.entries(opts.bounds)) {
      if (!Array.isArray(pair) || pair.length !== 2) {
        throw new TypeError(`unconstrainedParameters: bounds.${k} must be [min, max]`);
      }
      const lo = assertFinite('unconstrainedParameters', `bounds.${k}[0]`, pair[0]);
      const hi = assertFinite('unconstrainedParameters', `bounds.${k}[1]`, pair[1]);
      if (lo > hi) {
        throw new RangeError(`unconstrainedParameters: bounds.${k} requires min <= max`);
      }
      bounds[k] = [lo, hi];
    }
  }

  const frozenParams = Object.freeze(ordered);
  return Object.freeze({
    _type: 'UnconstrainedParameters',
    parameters: frozenParams,
    initialValues: Object.freeze(initialValues),
    bounds: Object.freeze(bounds),
    has(name: string): boolean {
      return seen.has(name);
    },
    partition(allParams: readonly string[]): {
      unconstrained: string[];
      constrained: string[];
    } {
      if (!Array.isArray(allParams)) {
        throw new TypeError('unconstrainedParameters.partition: allParams must be an array');
      }
      const unconstrained: string[] = [];
      const constrained: string[] = [];
      for (const p of allParams) {
        if (seen.has(p)) unconstrained.push(p);
        else constrained.push(p);
      }
      return { unconstrained, constrained };
    },
  });
}

// =============================================================================
// TravelDistance & TravelTime (Rows 16 & 17 — deterministic offline geodesic/circuity)
// =============================================================================

const WGS84_A = 6378137.0;
const WGS84_F = 1 / 298.257223563;
const WGS84_B = WGS84_A * (1 - WGS84_F);
const DEG2RAD = Math.PI / 180;

/** WGS-84 Vincenty inverse distance in kilometres. */
function vincentyDistanceKm(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number
): number {
  const phi1 = lat1Deg * DEG2RAD;
  const phi2 = lat2Deg * DEG2RAD;
  const L = (lon2Deg - lon1Deg) * DEG2RAD;
  const U1 = Math.atan((1 - WGS84_F) * Math.tan(phi1));
  const U2 = Math.atan((1 - WGS84_F) * Math.tan(phi2));
  const sinU1 = Math.sin(U1);
  const cosU1 = Math.cos(U1);
  const sinU2 = Math.sin(U2);
  const cosU2 = Math.cos(U2);

  let lam = L;
  let sinSigma = 0;
  let cosSigma = 0;
  let sigma = 0;
  let cos2Alpha = 0;
  let cos2SigmaM = 0;
  let converged = false;

  for (let iter = 0; iter < 200; iter++) {
    const sinLam = Math.sin(lam);
    const cosLam = Math.cos(lam);
    sinSigma = Math.hypot(cosU2 * sinLam, cosU1 * sinU2 - sinU1 * cosU2 * cosLam);
    if (sinSigma === 0) return 0;
    cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosLam;
    sigma = Math.atan2(sinSigma, cosSigma);
    const sinAlpha = (cosU1 * cosU2 * sinLam) / sinSigma;
    cos2Alpha = 1 - sinAlpha * sinAlpha;
    cos2SigmaM = cos2Alpha === 0 ? 0 : cosSigma - (2 * sinU1 * sinU2) / cos2Alpha;
    const C = (WGS84_F / 16) * cos2Alpha * (4 + WGS84_F * (4 - 3 * cos2Alpha));
    const prevLam = lam;
    lam =
      L +
      (1 - C) *
        WGS84_F *
        sinAlpha *
        (sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM)));
    if (Math.abs(lam - prevLam) < 1e-12) {
      converged = true;
      break;
    }
  }
  if (!converged) return haversine(lat1Deg, lon1Deg, lat2Deg, lon2Deg);

  const u2 = (cos2Alpha * (WGS84_A * WGS84_A - WGS84_B * WGS84_B)) / (WGS84_B * WGS84_B);
  const A = 1 + (u2 / 16384) * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)));
  const B = (u2 / 1024) * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
  const deltaSigma =
    B *
    sinSigma *
    (cos2SigmaM +
      (B / 4) *
        (cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM) -
          (B / 6) *
            cos2SigmaM *
            (-3 + 4 * sinSigma * sinSigma) *
            (-3 + 4 * cos2SigmaM * cos2SigmaM)));
  return (WGS84_B * A * (sigma - deltaSigma)) / 1000;
}

function parseGeoWaypoint(fn: string, wp: TravelWaypoint, idx: number): [number, number] {
  let lat: number;
  let lon: number;
  if (Array.isArray(wp)) {
    if (wp.length < 2) {
      throw new RangeError(`${fn}: waypoint at index ${idx} must have [lat, lon]`);
    }
    lat = assertFinite(fn, `waypoints[${idx}][0]`, wp[0]);
    lon = assertFinite(fn, `waypoints[${idx}][1]`, wp[1]);
  } else if (typeof wp === 'object' && wp !== null && 'latitude' in wp && 'longitude' in wp) {
    lat = assertFinite(fn, `waypoints[${idx}].latitude`, wp.latitude);
    lon = assertFinite(fn, `waypoints[${idx}].longitude`, wp.longitude);
  } else {
    throw new TypeError(
      `${fn}: waypoint at index ${idx} must be [lat, lon] or { latitude, longitude }`
    );
  }
  if (lat < -90 || lat > 90) {
    throw new RangeError(`${fn}: latitude at index ${idx} must lie in [-90, 90], got ${lat}`);
  }
  return [lat, lon];
}

const MODE_DETOUR_DEFAULTS: Record<TravelMode, number> = {
  geodesic: 1.0,
  flying: 1.0,
  euclidean: 1.0,
  driving: 1.2,
  walking: 1.15,
  biking: 1.18,
};

const MODE_SPEED_KMH: Record<Exclude<TravelMode, 'geodesic' | 'euclidean'>, number> = {
  driving: 60,
  walking: 5,
  biking: 15,
  flying: 850,
};

/**
 * Compute offline cumulative route distance through a sequence of waypoints,
 * matching Mathematica `TravelDistance[{p1, p2, ...}]`.
 *
 * Uses exact WGS-84 Vincenty geodesics (or spherical {@link haversine} with
 * `model: 'sphere'`) scaled by a deterministic mode circuity factor (`geodesic`/`flying`:
 * `1.0`, `driving`: `1.2`, `walking`: `1.15`, `biking`: `1.18`, or custom `detourFactor`),
 * or exact Euclidean polyline distance for `mode: 'euclidean'`. Runs completely offline.
 *
 * @param waypoints - Array of `>= 2` waypoints (`[lat, lon]`, `{ latitude, longitude }`, or Euclidean points)
 * @param opts - Optional {@link TravelDistanceOptions}
 * @returns Total travel distance in `opts.units` (`'km'` default, `'m'`, or `'mi'`)
 */
export function travelDistance(
  waypoints: readonly TravelWaypoint[],
  opts?: TravelDistanceOptions
): number {
  if (!Array.isArray(waypoints)) {
    throw new TypeError('travelDistance: waypoints must be an array');
  }
  if (waypoints.length < 2) {
    throw new RangeError(`travelDistance: expected at least 2 waypoints, got ${waypoints.length}`);
  }
  const mode: TravelMode = opts?.mode ?? 'geodesic';
  if (!Object.hasOwn(MODE_DETOUR_DEFAULTS, mode)) {
    throw new RangeError(`travelDistance: unsupported mode '${String(mode)}'`);
  }
  const detour = opts?.detourFactor ?? MODE_DETOUR_DEFAULTS[mode];
  assertFinite('travelDistance', 'detourFactor', detour);
  if (detour < 1) {
    throw new RangeError(`travelDistance: detourFactor must be >= 1, got ${detour}`);
  }

  let totalKm = 0;
  if (mode === 'euclidean') {
    const pts = waypoints.map((wp, i) => {
      if (!Array.isArray(wp) || wp.length === 0) {
        throw new TypeError(
          `travelDistance(euclidean): waypoint at index ${i} must be a numeric array`
        );
      }
      return wp.map((v, j) => assertFinite('travelDistance', `waypoints[${i}][${j}]`, v));
    });
    const d = pts[0].length;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].length !== d) {
        throw new RangeError(
          'travelDistance(euclidean): all waypoints must have the same dimension'
        );
      }
      let s = 0;
      for (let k = 0; k < d; k++) {
        const diff = pts[i][k] - pts[i - 1][k];
        s += diff * diff;
      }
      totalKm += Math.sqrt(s);
    }
    return totalKm * detour;
  }

  const geoPts = waypoints.map((wp, i) => parseGeoWaypoint('travelDistance', wp, i));
  const useSphere = opts?.model === 'sphere';
  for (let i = 1; i < geoPts.length; i++) {
    const [lat1, lon1] = geoPts[i - 1];
    const [lat2, lon2] = geoPts[i];
    totalKm += useSphere
      ? haversine(lat1, lon1, lat2, lon2)
      : vincentyDistanceKm(lat1, lon1, lat2, lon2);
  }
  const distKm = totalKm * detour;
  const units = opts?.units ?? 'km';
  if (units === 'km') return distKm;
  if (units === 'm') return distKm * 1000;
  if (units === 'mi') return distKm / 1.609344;
  throw new RangeError(`travelDistance: unsupported units '${String(units)}'`);
}

/**
 * Estimate offline cumulative travel time through a sequence of geographic waypoints,
 * matching Mathematica `TravelTime[{p1, p2, ...}]`.
 *
 * Computes {@link travelDistance} (in kilometres) divided by the travel speed
 * (defaults: `driving` = `60 km/h`, `walking` = `5 km/h`, `biking` = `15 km/h`,
 * `flying` = `850 km/h`, or explicit `speedKmh`). Runs completely offline.
 *
 * @param waypoints - Array of `>= 2` geographic waypoints (`[lat, lon]` or `{ latitude, longitude }`)
 * @param opts - Optional {@link TravelTimeOptions}
 * @returns Estimated travel time in `opts.units` (`'s'` default, `'min'`, or `'h'`)
 */
export function travelTime(waypoints: readonly TravelWaypoint[], opts?: TravelTimeOptions): number {
  const mode = opts?.mode ?? 'driving';
  if (!Object.hasOwn(MODE_SPEED_KMH, mode)) {
    throw new RangeError(`travelTime: unsupported mode '${String(mode)}'`);
  }
  const speedKmh = opts?.speedKmh ?? MODE_SPEED_KMH[mode];
  assertFinite('travelTime', 'speedKmh', speedKmh);
  if (!(speedKmh > 0)) {
    throw new RangeError(`travelTime: speedKmh must be > 0, got ${speedKmh}`);
  }
  const distKm = travelDistance(waypoints, {
    mode,
    units: 'km',
    model: opts?.model,
    detourFactor: opts?.detourFactor,
  });
  const hours = distKm / speedKmh;
  const units = opts?.units ?? 's';
  if (units === 's') return hours * 3600;
  if (units === 'min') return hours * 60;
  if (units === 'h') return hours;
  throw new RangeError(`travelTime: unsupported units '${String(units)}'`);
}
