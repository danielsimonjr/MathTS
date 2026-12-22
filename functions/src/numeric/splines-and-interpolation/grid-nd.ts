/**
 * Regular-grid N-D interpolation (`RegularGridInterpolator`, `griddedInterpolant`,
 * `interp2`, `interp3`, and the N-D multi-method kernel used by `interpn`).
 *
 * Supports multilinear, nearest, previous, next, PCHIP, Makima, and tensor-product
 * B-spline (`slinear`, `cubic`, `spline`, `quintic`) interpolation on arbitrary-dimension
 * rectilinear grids, matching SciPy `RegularGridInterpolator` / `interpn` and MATLAB
 * `griddedInterpolant` / `interp2` / `interp3`.
 *
 * @packageDocumentation
 */

import {
  assertFiniteArray,
  assertFiniteScalar,
  assertStrictIncreasing,
  bracketSegment,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';
import { buildCubicSplinePPoly } from './cubic-splines.js';
import { Akima1DInterpolator, PchipInterpolator } from './shape-preserving.js';
import { make_interp_spline } from './bspline-ops.js';
import { evalBSplineBasisOrder } from './knots.js';

/** Recursive N-D numeric array type. */
export type GridNDArray = number | readonly GridNDArray[];

/** Supported interpolation methods for {@link RegularGridInterpolator} and `interpn`. */
export type RegularGridMethod =
  | 'linear'
  | 'nearest'
  | 'slinear'
  | 'cubic'
  | 'quintic'
  | 'pchip'
  | 'spline'
  | 'makima'
  | 'previous'
  | 'next';

/** Options for {@link RegularGridInterpolator}. */
export interface RegularGridInterpolatorOptions {
  /** Interpolation method (default `'linear'`). */
  method?: RegularGridMethod;
  /** Throw on out-of-bounds queries (SciPy snake_case; default `true`). */
  bounds_error?: boolean;
  /** Throw on out-of-bounds queries (camelCase alias; default `true`). */
  boundsError?: boolean;
  /** Out-of-bounds value (`NaN` default; `null` enables extrapolation; SciPy snake_case). */
  fill_value?: number | null;
  /** Out-of-bounds value (`NaN` default; `null` enables extrapolation; camelCase alias). */
  fillValue?: number | null;
}

/** Supported interpolation methods for MATLAB {@link griddedInterpolant}. */
export type GriddedInterpolantMethod =
  'linear' | 'nearest' | 'next' | 'previous' | 'pchip' | 'cubic' | 'makima' | 'spline';

/** Supported extrapolation modes for MATLAB {@link griddedInterpolant}. */
export type GriddedExtrapolationMethod = GriddedInterpolantMethod | 'none';

/** Supported methods for MATLAB {@link interp2} and {@link interp3}. */
export type Interp23Method = 'linear' | 'nearest' | 'cubic' | 'spline' | 'makima';

/** Flatten an N-D nested array into a row-major `Float64Array`, checking shape at every depth. */
export function flattenGridValues(
  fnName: string,
  values: GridNDArray,
  shape: readonly number[]
): Float64Array {
  const total = shape.reduce((a, b) => a * b, 1);
  const flat = new Float64Array(total);
  let pos = 0;

  function walk(v: GridNDArray, depth: number): void {
    if (depth === shape.length) {
      if (typeof v !== 'number') {
        throw new TypeError(`${fnName}: values nested deeper than ${shape.length} dimensions`);
      }
      flat[pos++] = v;
      return;
    }
    if (!Array.isArray(v) || v.length !== shape[depth]) {
      const got = Array.isArray(v) ? v.length : 'scalar';
      throw new RangeError(
        `${fnName}: values shape mismatch at axis ${depth} (expected ${shape[depth]}, got ${got})`
      );
    }
    for (let i = 0; i < v.length; i++) {
      walk(v[i], depth + 1);
    }
  }
  walk(values, 0);
  return flat;
}

/** Compute row-major strides for an N-D shape. */
function computeStrides(shape: readonly number[]): number[] {
  const d = shape.length;
  const strides = new Array<number>(d);
  strides[d - 1] = 1;
  for (let i = d - 2; i >= 0; i--) {
    strides[i] = strides[i + 1] * shape[i + 1];
  }
  return strides;
}

/**
 * Normalize possibly strictly-decreasing grid axes into strictly-increasing order,
 * reversing the corresponding slices in `flat` so all downstream kernels assume ascending axes.
 */
function normalizeAscendingGrids(
  fnName: string,
  rawGrids: readonly SplineVectorInput[],
  flatIn: Float64Array
): { grids: number[][]; flat: Float64Array; shape: number[]; strides: number[] } {
  const dims = rawGrids.length;
  if (dims === 0) {
    throw new RangeError(`${fnName}: at least one grid axis is required`);
  }
  const grids: number[][] = [];
  const reversed: boolean[] = [];
  for (let d = 0; d < dims; d++) {
    const g = toNumericArray(fnName, rawGrids[d], `points[${d}]`);
    assertFiniteArray(fnName, g, `points[${d}]`);
    if (g.length === 0) {
      throw new RangeError(`${fnName}: grid axis ${d} must be non-empty`);
    }
    if (g.length === 1) {
      grids.push(g);
      reversed.push(false);
      continue;
    }
    const asc = g[1] > g[0];
    if (g[1] === g[0]) {
      throw new RangeError(`${fnName}: grid axis ${d} must be strictly monotonic`);
    }
    for (let i = 2; i < g.length; i++) {
      if (asc ? !(g[i] > g[i - 1]) : !(g[i] < g[i - 1])) {
        throw new RangeError(`${fnName}: grid axis ${d} must be strictly monotonic`);
      }
    }
    if (asc) {
      grids.push(g);
      reversed.push(false);
    } else {
      grids.push([...g].reverse());
      reversed.push(true);
    }
  }

  const shape = grids.map((g) => g.length);
  const strides = computeStrides(shape);
  if (!reversed.some(Boolean)) {
    return { grids, flat: flatIn, shape, strides };
  }

  const total = flatIn.length;
  const flatOut = new Float64Array(total);
  const idx = new Array<number>(dims).fill(0);
  for (let p = 0; p < total; p++) {
    let rem = p;
    let src = 0;
    for (let d = 0; d < dims; d++) {
      const c = Math.floor(rem / strides[d]);
      rem -= c * strides[d];
      idx[d] = reversed[d] ? shape[d] - 1 - c : c;
      src += idx[d] * strides[d];
    }
    flatOut[p] = flatIn[src];
  }
  return { grids, flat: flatOut, shape, strides };
}

/** Tensor-product B-spline representation precomputed for fast N-D spline evaluation. */
interface TensorBSplineCache {
  knots: number[][];
  degrees: number[];
  coefs: Float64Array;
  shape: number[];
  strides: number[];
}

/**
 * Fit an N-D tensor-product interpolating B-spline of target degree `targetK`
 * (clamped per axis to `min(targetK, shape[d] - 1)`) using `make_interp_spline` along each axis.
 */
function buildTensorBSpline(
  grids: readonly (readonly number[])[],
  flat: Float64Array,
  shape: readonly number[],
  strides: readonly number[],
  targetK: number
): TensorBSplineCache {
  const dims = grids.length;
  const degrees = shape.map((len) => Math.min(targetK, Math.max(0, len - 1)));
  const knots: number[][] = new Array(dims);
  let data = new Float64Array(flat);

  // Transform along each axis `d` independently
  for (let d = 0; d < dims; d++) {
    const n = shape[d];
    const k = degrees[d];
    if (n === 1 || k === 0) {
      knots[d] = [grids[d][0], grids[d][0] + 1];
      continue;
    }
    const stride = strides[d];
    const outerStride = stride * n;
    const total = data.length;
    const next = new Float64Array(total);
    let axisKnots: number[] | null = null;
    const sliceY = new Array<number>(n);

    for (let outer = 0; outer < total; outer += outerStride) {
      for (let inner = 0; inner < stride; inner++) {
        const base = outer + inner;
        for (let i = 0; i < n; i++) {
          sliceY[i] = data[base + i * stride];
        }
        const spl = make_interp_spline(grids[d], sliceY, k, { bc_type: 'not-a-knot' });
        if (axisKnots === null) axisKnots = [...spl.t];
        for (let i = 0; i < n; i++) {
          next[base + i * stride] = spl.c[i];
        }
      }
    }
    knots[d] = axisKnots ?? [];
    data = next;
  }

  return {
    knots,
    degrees,
    coefs: data,
    shape: [...shape],
    strides: [...strides],
  };
}

/** Evaluate a precomputed N-D tensor-product B-spline at a single point `q`. */
function evalTensorBSplinePoint(cache: TensorBSplineCache, q: readonly number[]): number {
  const dims = cache.shape.length;
  const spans = new Array<number>(dims);
  const basisVals: number[][] = new Array(dims);

  for (let d = 0; d < dims; d++) {
    if (Number.isNaN(q[d])) return NaN;
    const k = cache.degrees[d];
    const n = cache.shape[d];
    if (n === 1 || k === 0) {
      spans[d] = 0;
      basisVals[d] = [1];
    } else {
      const { span, values } = evalBSplineBasisOrder(cache.knots[d], k + 1, q[d]);
      spans[d] = span;
      basisVals[d] = values;
    }
  }

  // Recursive contraction over the `(k_0 + 1) * ... * (k_{d-1} + 1)` active tensor support
  function contract(axis: number, flatOffset: number): number {
    const k = cache.degrees[axis];
    const span = spans[axis];
    const vals = basisVals[axis];
    const stride = cache.strides[axis];
    const n = cache.shape[axis];
    if (axis === dims - 1) {
      let sum = 0;
      for (let j = 0; j <= k; j++) {
        const idx = span - k + j;
        if (idx >= 0 && idx < n) {
          sum += vals[j] * cache.coefs[flatOffset + idx * stride];
        }
      }
      return sum;
    }
    let sum = 0;
    for (let j = 0; j <= k; j++) {
      const idx = span - k + j;
      if (idx >= 0 && idx < n && vals[j] !== 0) {
        sum += vals[j] * contract(axis + 1, flatOffset + idx * stride);
      }
    }
    return sum;
  }

  return contract(0, 0);
}

/** Evaluate a 1-D vector using a specified local interpolation method at scalar `x`. */
function eval1DMethod(
  xs: readonly number[],
  ys: readonly number[],
  x: number,
  method: RegularGridMethod
): number {
  if (Number.isNaN(x)) return NaN;
  const n = xs.length;
  if (n === 1) return ys[0];

  if (method === 'nearest') {
    const idx = bracketSegment(xs, x);
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    const dLeft = x - xs[idx];
    const dRight = xs[idx + 1] - x;
    return dLeft <= dRight ? ys[idx] : ys[idx + 1];
  }
  if (method === 'previous') {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    const idx = bracketSegment(xs, x);
    return ys[idx];
  }
  if (method === 'next') {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    const idx = bracketSegment(xs, x);
    return x === xs[idx] ? ys[idx] : ys[idx + 1];
  }
  if (method === 'linear' || method === 'slinear') {
    const idx = bracketSegment(xs, x);
    const t = (x - xs[idx]) / (xs[idx + 1] - xs[idx]);
    return ys[idx] + t * (ys[idx + 1] - ys[idx]);
  }
  if (method === 'pchip') {
    return new PchipInterpolator(xs, ys, true).evaluate(x);
  }
  if (method === 'makima') {
    return new Akima1DInterpolator(xs, ys, { method: 'makima' }).evaluate(x);
  }
  if (method === 'spline' || method === 'cubic') {
    return buildCubicSplinePPoly(xs, ys, 'not-a-knot', true).evaluate(x);
  }
  if (method === 'quintic') {
    const k = Math.min(5, n - 1);
    return make_interp_spline(xs, ys, k, { bc_type: 'not-a-knot' }).evaluate(x);
  }
  throw new RangeError(`RegularGridInterpolator: unsupported method '${String(method)}'`);
}

/**
 * Separable N-D evaluation for methods without a single linear basis (`pchip`, `makima`):
 * recursively reduces dimensions from `dims - 1` down to `0`.
 */
function evalSeparableND(
  grids: readonly (readonly number[])[],
  flat: Float64Array,
  shape: readonly number[],
  strides: readonly number[],
  q: readonly number[],
  method: RegularGridMethod
): number {
  const dims = grids.length;
  function reduce(axis: number, offset: number): number {
    const n = shape[axis];
    const stride = strides[axis];
    const slice = new Array<number>(n);
    if (axis === dims - 1) {
      for (let i = 0; i < n; i++) slice[i] = flat[offset + i * stride];
    } else {
      for (let i = 0; i < n; i++) slice[i] = reduce(axis + 1, offset + i * stride);
    }
    return eval1DMethod(grids[axis], slice, q[axis], method);
  }
  return reduce(0, 0);
}

/** Fast multilinear N-D interpolation at point `q` (allowing linear extrapolation). */
function evalMultilinearND(
  grids: readonly (readonly number[])[],
  flat: Float64Array,
  shape: readonly number[],
  strides: readonly number[],
  q: readonly number[]
): number {
  const dims = grids.length;
  const idx = new Array<number>(dims);
  const frac = new Array<number>(dims);
  for (let d = 0; d < dims; d++) {
    if (Number.isNaN(q[d])) return NaN;
    if (shape[d] === 1) {
      idx[d] = 0;
      frac[d] = 0;
    } else {
      const i = bracketSegment(grids[d], q[d]);
      idx[d] = i;
      frac[d] = (q[d] - grids[d][i]) / (grids[d][i + 1] - grids[d][i]);
    }
  }
  const numCorners = 1 << dims;
  let acc = 0;
  for (let corner = 0; corner < numCorners; corner++) {
    let w = 1;
    let flatPos = 0;
    let valid = true;
    for (let d = 0; d < dims; d++) {
      const bit = (corner >> d) & 1;
      if (shape[d] === 1) {
        if (bit === 1) {
          valid = false;
          break;
        }
        flatPos += 0;
      } else {
        w *= bit ? frac[d] : 1 - frac[d];
        flatPos += (idx[d] + bit) * strides[d];
      }
    }
    if (valid && w !== 0) acc += w * flat[flatPos];
  }
  return acc;
}

/** Fast nearest / previous / next N-D evaluation at point `q`. */
function evalStepND(
  grids: readonly (readonly number[])[],
  flat: Float64Array,
  shape: readonly number[],
  strides: readonly number[],
  q: readonly number[],
  mode: 'nearest' | 'previous' | 'next'
): number {
  const dims = grids.length;
  let flatPos = 0;
  for (let d = 0; d < dims; d++) {
    const val = q[d];
    if (Number.isNaN(val)) return NaN;
    const g = grids[d];
    const n = shape[d];
    let k: number;
    if (n === 1 || val <= g[0]) {
      k = 0;
    } else if (val >= g[n - 1]) {
      k = n - 1;
    } else {
      const i = bracketSegment(g, val);
      if (mode === 'nearest') {
        // SciPy nearest rounds half-way ties downward (to i)
        k = val - g[i] <= g[i + 1] - val ? i : i + 1;
      } else if (mode === 'previous') {
        k = i;
      } else {
        k = val === g[i] ? i : i + 1;
      }
    }
    flatPos += k * strides[d];
  }
  return flat[flatPos];
}

/**
 * Regular-grid N-D interpolator (SciPy `scipy.interpolate.RegularGridInterpolator` parity).
 *
 * Supports `'linear'`, `'nearest'`, `'slinear'`, `'cubic'`, `'quintic'`, `'spline'`,
 * `'pchip'`, `'makima'`, `'previous'`, and `'next'` on rectilinear grids of arbitrary dimension.
 *
 * @example
 * const rgi = new RegularGridInterpolator([[0, 1, 2], [0, 1, 2]], [[0, 1, 2], [1, 2, 3], [2, 3, 4]]);
 * rgi.evaluate([[0.5, 0.5], [1.5, 1.5]]); // [1, 3]
 */
export class RegularGridInterpolator {
  /** Normalized strictly-increasing coordinate vectors per axis. */
  public readonly grid: number[][];
  /** Flattened grid values in row-major order. */
  public readonly valuesFlat: Float64Array;
  /** Grid shape along each axis. */
  public readonly shape: number[];
  /** Interpolation method. */
  public readonly method: RegularGridMethod;
  /** Whether out-of-bounds queries throw a RangeError. */
  public readonly boundsError: boolean;
  /** Fill value for out-of-bounds queries (`null` enables extrapolation). */
  public readonly fillValue: number | null;

  private readonly strides: number[];
  private readonly tensorCache: TensorBSplineCache | null;

  /**
   * Construct a `RegularGridInterpolator`.
   *
   * @param points - Coordinate arrays `[g_0, g_1, ..., g_{d-1}]` (strictly monotonic)
   * @param values - Nested N-D array of sampled values with shape `points.map(p => p.length)`
   * @param options - Optional `{ method, boundsError / bounds_error, fillValue / fill_value }`
   */
  public constructor(
    points: readonly SplineVectorInput[],
    values: GridNDArray,
    options: RegularGridInterpolatorOptions = {}
  ) {
    const method: RegularGridMethod = options.method ?? 'linear';
    const validMethods: readonly RegularGridMethod[] = [
      'linear',
      'nearest',
      'slinear',
      'cubic',
      'quintic',
      'pchip',
      'spline',
      'makima',
      'previous',
      'next',
    ];
    if (!validMethods.includes(method)) {
      throw new RangeError(`RegularGridInterpolator: unsupported method '${String(method)}'`);
    }

    const rawShape = points.map(
      (p, i) => toNumericArray('RegularGridInterpolator', p, `points[${i}]`).length
    );
    const rawFlat = flattenGridValues('RegularGridInterpolator', values, rawShape);
    const norm = normalizeAscendingGrids('RegularGridInterpolator', points, rawFlat);

    this.grid = norm.grids;
    this.valuesFlat = norm.flat;
    this.shape = norm.shape;
    this.strides = norm.strides;
    this.method = method;

    const rawFill = options.fillValue !== undefined ? options.fillValue : options.fill_value;
    this.fillValue = rawFill === undefined ? NaN : rawFill;

    const rawBounds =
      options.boundsError !== undefined ? options.boundsError : options.bounds_error;
    // SciPy rule: bounds_error defaults to true unless explicitly false (or fill_value=null without bounds_error=true)
    this.boundsError = rawBounds ?? (this.fillValue === null ? false : true);

    if (method === 'slinear') {
      this.tensorCache = buildTensorBSpline(
        this.grid,
        this.valuesFlat,
        this.shape,
        this.strides,
        1
      );
    } else if (method === 'cubic' || method === 'spline') {
      this.tensorCache = buildTensorBSpline(
        this.grid,
        this.valuesFlat,
        this.shape,
        this.strides,
        3
      );
    } else if (method === 'quintic') {
      this.tensorCache = buildTensorBSpline(
        this.grid,
        this.valuesFlat,
        this.shape,
        this.strides,
        5
      );
    } else {
      this.tensorCache = null;
    }
  }

  /**
   * Evaluate the interpolator at a single point `[x_0, ..., x_{d-1}]` or list of points `[[...], ...]`.
   *
   * @param xi - Query point (1-D array of length `dims`) or array of query points `[m, dims]`
   * @param method - Optional method override for this evaluation
   * @returns Scalar value (for single point) or array of values (for point list)
   */
  public evaluate(xi: SplineVectorInput, method?: RegularGridMethod): number;
  public evaluate(xi: readonly (readonly number[])[], method?: RegularGridMethod): number[];
  public evaluate(
    xi: SplineVectorInput | readonly (readonly number[])[],
    method?: RegularGridMethod
  ): number | number[] {
    const dims = this.grid.length;
    const activeMethod = method ?? this.method;

    // Detect single query point vs list of query points
    if (Array.isArray(xi) && xi.length > 0 && typeof xi[0] === 'number') {
      const pt = toNumericArray('RegularGridInterpolator.evaluate', xi, 'xi');
      if (dims === 1 && pt.length !== 1) {
        return pt.map((v) => this.evalPoint([v], activeMethod));
      }
      return this.evalPoint(pt, activeMethod);
    }
    if (xi instanceof Float64Array) {
      const pt = Array.from(xi);
      if (dims === 1 && pt.length !== 1) {
        return pt.map((v) => this.evalPoint([v], activeMethod));
      }
      return this.evalPoint(pt, activeMethod);
    }
    const pts = toNumericMatrix('RegularGridInterpolator.evaluate', xi, 'xi');
    return pts.map((pt) => this.evalPoint(pt, activeMethod));
  }

  /** Internal single-point evaluation with bounds checking. */
  private evalPoint(q: readonly number[], method: RegularGridMethod): number {
    const dims = this.grid.length;
    if (q.length !== dims) {
      throw new RangeError(
        `RegularGridInterpolator: query point has ${q.length} coordinates, expected ${dims}`
      );
    }
    let outOfBounds = false;
    for (let d = 0; d < dims; d++) {
      const v = q[d];
      if (Number.isNaN(v)) return NaN;
      const lo = this.grid[d][0];
      const hi = this.grid[d][this.shape[d] - 1];
      if (v < lo || v > hi) {
        if (this.boundsError) {
          throw new RangeError(
            `RegularGridInterpolator: query value ${v} on axis ${d} is out of bounds [${lo}, ${hi}]`
          );
        }
        outOfBounds = true;
      }
    }
    if (outOfBounds && this.fillValue !== null) {
      return this.fillValue;
    }

    if (method === 'linear') {
      return evalMultilinearND(this.grid, this.valuesFlat, this.shape, this.strides, q);
    }
    if (method === 'nearest' || method === 'previous' || method === 'next') {
      return evalStepND(this.grid, this.valuesFlat, this.shape, this.strides, q, method);
    }
    if (method === this.method && this.tensorCache !== null) {
      return evalTensorBSplinePoint(this.tensorCache, q);
    }
    if (method === 'slinear' || method === 'cubic' || method === 'spline' || method === 'quintic') {
      const deg = method === 'slinear' ? 1 : method === 'quintic' ? 5 : 3;
      const cache = buildTensorBSpline(this.grid, this.valuesFlat, this.shape, this.strides, deg);
      return evalTensorBSplinePoint(cache, q);
    }
    return evalSeparableND(this.grid, this.valuesFlat, this.shape, this.strides, q, method);
  }
}

/**
 * Reusable N-D gridded interpolator object (MATLAB `griddedInterpolant` parity).
 *
 * Exposes mutable `method` and `extrapolationMethod` properties and evaluates
 * queries via `.evaluate(pts)`. Supports `'linear'`, `'nearest'`, `'next'`,
 * `'previous'`, `'pchip'`, `'cubic'`, `'makima'`, and `'spline'`.
 *
 * @example
 * const F = new griddedInterpolant([[0, 1, 2], [0, 1, 2]], [[0, 1, 2], [1, 2, 3], [2, 3, 4]], 'linear');
 * F.evaluate([[0.5, 0.5]]); // [1]
 */
export class griddedInterpolant {
  /** Grid coordinate vectors along each dimension. */
  public readonly gridVectors: number[][];
  /** Original nested values array. */
  public readonly values: GridNDArray;
  /** Interpolation method inside the grid domain. */
  public method: GriddedInterpolantMethod;
  /** Extrapolation method outside the grid domain (`'none'` returns `NaN`). */
  public extrapolationMethod: GriddedExtrapolationMethod;

  private readonly shape: number[];
  private readonly strides: number[];
  private readonly flat: Float64Array;

  /**
   * Construct a MATLAB-compatible `griddedInterpolant`.
   *
   * @param gridVectors - Array of coordinate vectors `[g_0, g_1, ...]` (or single vector for 1-D)
   * @param values - Sampled values matching grid shape
   * @param method - Interpolation method (default `'linear'`)
   * @param extrapolationMethod - Extrapolation method (defaults to `method`, or `'none'` for `NaN`)
   */
  public constructor(
    gridVectors: readonly SplineVectorInput[] | SplineVectorInput,
    values: GridNDArray,
    method: GriddedInterpolantMethod = 'linear',
    extrapolationMethod?: GriddedExtrapolationMethod
  ) {
    const is1D =
      Array.isArray(gridVectors) && gridVectors.length > 0 && typeof gridVectors[0] === 'number';
    const rawGrids: readonly SplineVectorInput[] =
      is1D || gridVectors instanceof Float64Array
        ? [gridVectors as SplineVectorInput]
        : (gridVectors as readonly SplineVectorInput[]);

    const rawShape = rawGrids.map(
      (g, i) => toNumericArray('griddedInterpolant', g, `gridVectors[${i}]`).length
    );
    const rawFlat = flattenGridValues('griddedInterpolant', values, rawShape);
    const norm = normalizeAscendingGrids('griddedInterpolant', rawGrids, rawFlat);

    this.gridVectors = norm.grids;
    this.values = values;
    this.shape = norm.shape;
    this.strides = norm.strides;
    this.flat = norm.flat;
    this.method = method;
    this.extrapolationMethod = extrapolationMethod ?? method;
  }

  /**
   * Evaluate the gridded interpolant at query point(s).
   *
   * @param query - Scalar (1-D), single point `[x_0, ..., x_{d-1}]`, or array of points `[m, d]`
   * @returns Interpolated scalar or array
   */
  public evaluate(query: number): number;
  public evaluate(query: SplineVectorInput): number | number[];
  public evaluate(query: readonly (readonly number[])[]): number[];
  public evaluate(
    query: number | SplineVectorInput | readonly (readonly number[])[]
  ): number | number[] {
    const dims = this.gridVectors.length;
    const evalOne = (pt: readonly number[]): number => {
      if (pt.length !== dims) {
        throw new RangeError(
          `griddedInterpolant.evaluate: expected ${dims} coordinates, got ${pt.length}`
        );
      }
      let oob = false;
      for (let d = 0; d < dims; d++) {
        if (Number.isNaN(pt[d])) return NaN;
        if (pt[d] < this.gridVectors[d][0] || pt[d] > this.gridVectors[d][this.shape[d] - 1]) {
          oob = true;
        }
      }
      if (oob && this.extrapolationMethod === 'none') {
        return NaN;
      }
      const m: RegularGridMethod = oob
        ? (this.extrapolationMethod as RegularGridMethod)
        : this.method;
      if (m === 'linear') {
        return evalMultilinearND(this.gridVectors, this.flat, this.shape, this.strides, pt);
      }
      if (m === 'nearest' || m === 'previous' || m === 'next') {
        return evalStepND(this.gridVectors, this.flat, this.shape, this.strides, pt, m);
      }
      if (m === 'cubic' || m === 'spline') {
        const cache = buildTensorBSpline(this.gridVectors, this.flat, this.shape, this.strides, 3);
        return evalTensorBSplinePoint(cache, pt);
      }
      return evalSeparableND(this.gridVectors, this.flat, this.shape, this.strides, pt, m);
    };

    if (typeof query === 'number') {
      if (dims !== 1) {
        throw new RangeError(
          `griddedInterpolant.evaluate: scalar query requires 1-D grid, got ${dims}-D`
        );
      }
      return evalOne([query]);
    }
    if (Array.isArray(query) && query.length > 0 && typeof query[0] === 'number') {
      const vec = toNumericArray('griddedInterpolant.evaluate', query, 'query');
      if (dims === 1) return vec.map((v) => evalOne([v]));
      return evalOne(vec);
    }
    if (query instanceof Float64Array) {
      const vec = Array.from(query);
      if (dims === 1) return vec.map((v) => evalOne([v]));
      return evalOne(vec);
    }
    const pts = toNumericMatrix('griddedInterpolant.evaluate', query, 'query');
    return pts.map(evalOne);
  }
}

/**
 * 2-D gridded interpolation (`interp2`), matching MATLAB `interp2(X, Y, V, Xq, Yq, method, extrapval)`.
 *
 * Follows MATLAB's meshgrid indexing convention: `V` has shape `[Y.length, X.length]` where
 * `V[j][i] = f(X[i], Y[j])`. Accepts either 1-D grid vectors `(X, Y)` or 2-D meshgrid matrices.
 * Query coordinates `(Xq, Yq)` may be scalars, 1-D vectors (pointwise pairs), or 2-D matrices.
 *
 * @param x - 1-D x-grid vector (length `nx`) or 2-D meshgrid `X`
 * @param y - 1-D y-grid vector (length `ny`) or 2-D meshgrid `Y`
 * @param v - 2-D value matrix of shape `[ny, nx]`
 * @param xq - Query x-coordinate(s) (scalar, 1-D array, or 2-D matrix)
 * @param yq - Query y-coordinate(s) (same shape as `xq`)
 * @param method - `'linear'` (default), `'nearest'`, `'cubic'`, `'spline'`, or `'makima'`
 * @param extrapval - Out-of-bounds value (default `NaN`, except `'spline'`/`'makima'` extrapolate if omitted)
 * @returns Interpolated value(s) matching the shape of `xq` / `yq`
 *
 * @example
 * interp2([0, 1, 2], [0, 1, 2], [[0, 1, 2], [1, 2, 3], [2, 3, 4]], 0.5, 1.5); // 2
 */
export function interp2(
  x: SplineVectorInput | readonly (readonly number[])[],
  y: SplineVectorInput | readonly (readonly number[])[],
  v: readonly (readonly number[])[],
  xq: number,
  yq: number,
  method?: Interp23Method,
  extrapval?: number
): number;
export function interp2(
  x: SplineVectorInput | readonly (readonly number[])[],
  y: SplineVectorInput | readonly (readonly number[])[],
  v: readonly (readonly number[])[],
  xq: SplineVectorInput,
  yq: SplineVectorInput,
  method?: Interp23Method,
  extrapval?: number
): number[];
export function interp2(
  x: SplineVectorInput | readonly (readonly number[])[],
  y: SplineVectorInput | readonly (readonly number[])[],
  v: readonly (readonly number[])[],
  xq: readonly (readonly number[])[],
  yq: readonly (readonly number[])[],
  method?: Interp23Method,
  extrapval?: number
): number[][];
export function interp2(
  x: SplineVectorInput | readonly (readonly number[])[],
  y: SplineVectorInput | readonly (readonly number[])[],
  v: readonly (readonly number[])[],
  xq: number | SplineVectorInput | readonly (readonly number[])[],
  yq: number | SplineVectorInput | readonly (readonly number[])[],
  method: Interp23Method = 'linear',
  extrapval?: number
): number | number[] | number[][] {
  // Extract 1-D x and y grid vectors (handling both 1-D arrays and 2-D meshgrids)
  const gx =
    Array.isArray(x) && x.length > 0 && Array.isArray(x[0])
      ? toNumericArray('interp2', x[0], 'X[0]')
      : toNumericArray('interp2', x, 'X');
  const gy =
    Array.isArray(y) && y.length > 0 && Array.isArray(y[0])
      ? toNumericMatrix('interp2', y, 'Y').map((row) => row[0])
      : toNumericArray('interp2', y, 'Y');

  assertStrictIncreasing('interp2', gx, 2, 'X');
  assertStrictIncreasing('interp2', gy, 2, 'Y');
  const vMat = toNumericMatrix('interp2', v, 'V');
  if (vMat.length !== gy.length || vMat[0]?.length !== gx.length) {
    throw new RangeError(
      `interp2: V must have shape [${gy.length}, ${gx.length}] matching [Y.length, X.length]`
    );
  }

  // MATLAB default: spline and makima extrapolate unless extrapval is explicitly supplied
  const fillValue: number | null =
    extrapval !== undefined
      ? assertFiniteScalar('interp2', extrapval, 'extrapval')
      : method === 'spline' || method === 'makima'
        ? null
        : NaN;

  // Note: V has axis 0 = Y, axis 1 = X!
  const rgi = new RegularGridInterpolator([gy, gx], vMat, {
    method,
    boundsError: false,
    fillValue,
  });

  if (typeof xq === 'number' && typeof yq === 'number') {
    return rgi.evaluate([yq, xq]);
  }
  if (
    Array.isArray(xq) &&
    xq.length > 0 &&
    Array.isArray(xq[0]) &&
    Array.isArray(yq) &&
    yq.length > 0 &&
    Array.isArray(yq[0])
  ) {
    const xMat = toNumericMatrix('interp2', xq, 'Xq');
    const yMat = toNumericMatrix('interp2', yq, 'Yq');
    if (xMat.length !== yMat.length || xMat[0].length !== yMat[0].length) {
      throw new RangeError('interp2: Xq and Yq matrices must have the same shape');
    }
    return xMat.map((row, r) => row.map((xv, c) => rgi.evaluate([yMat[r][c], xv])));
  }
  const xArr = toNumericArray('interp2', xq, 'Xq');
  const yArr = toNumericArray('interp2', yq, 'Yq');
  if (xArr.length !== yArr.length) {
    throw new RangeError('interp2: Xq and Yq vectors must have the same length');
  }
  const pts: number[][] = xArr.map((xv, i) => [yArr[i], xv]);
  return rgi.evaluate(pts);
}

/**
 * 3-D gridded interpolation (`interp3`), matching MATLAB `interp3(X, Y, Z, V, Xq, Yq, Zq, method, extrapval)`.
 *
 * Follows MATLAB's 3-D meshgrid layout: `V` has shape `[Y.length, X.length, Z.length]`
 * (`V[iy][ix][iz] = f(X[ix], Y[iy], Z[iz])`).
 *
 * @param x - 1-D x-grid vector (length `nx`)
 * @param y - 1-D y-grid vector (length `ny`)
 * @param z - 1-D z-grid vector (length `nz`)
 * @param v - 3-D value array of shape `[ny, nx, nz]`
 * @param xq - Query x-coordinate(s) (scalar or 1-D vector)
 * @param yq - Query y-coordinate(s) (same shape as `xq`)
 * @param zq - Query z-coordinate(s) (same shape as `xq`)
 * @param method - `'linear'` (default), `'nearest'`, `'cubic'`, `'spline'`, or `'makima'`
 * @param extrapval - Out-of-bounds fill value (default `NaN`, except `'spline'`/`'makima'` extrapolate)
 * @returns Interpolated scalar or array
 *
 * @example
 * // f(x, y, z) = x + 2*y + 3*z on [0,1]^3
 * const v = [[[0,3],[1,4]],[[2,5],[3,6]]];
 * interp3([0, 1], [0, 1], [0, 1], v, 0.5, 0.5, 0.5); // 3
 */
export function interp3(
  x: SplineVectorInput,
  y: SplineVectorInput,
  z: SplineVectorInput,
  v: readonly (readonly (readonly number[])[])[],
  xq: number,
  yq: number,
  zq: number,
  method?: Interp23Method,
  extrapval?: number
): number;
export function interp3(
  x: SplineVectorInput,
  y: SplineVectorInput,
  z: SplineVectorInput,
  v: readonly (readonly (readonly number[])[])[],
  xq: SplineVectorInput,
  yq: SplineVectorInput,
  zq: SplineVectorInput,
  method?: Interp23Method,
  extrapval?: number
): number[];
export function interp3(
  x: SplineVectorInput,
  y: SplineVectorInput,
  z: SplineVectorInput,
  v: readonly (readonly (readonly number[])[])[],
  xq: number | SplineVectorInput,
  yq: number | SplineVectorInput,
  zq: number | SplineVectorInput,
  method: Interp23Method = 'linear',
  extrapval?: number
): number | number[] {
  const gx = toNumericArray('interp3', x, 'X');
  const gy = toNumericArray('interp3', y, 'Y');
  const gz = toNumericArray('interp3', z, 'Z');
  assertStrictIncreasing('interp3', gx, 2, 'X');
  assertStrictIncreasing('interp3', gy, 2, 'Y');
  assertStrictIncreasing('interp3', gz, 2, 'Z');

  const fillValue: number | null =
    extrapval !== undefined
      ? assertFiniteScalar('interp3', extrapval, 'extrapval')
      : method === 'spline' || method === 'makima'
        ? null
        : NaN;

  // Axis order of V in MATLAB interp3 is [Y, X, Z]
  const rgi = new RegularGridInterpolator([gy, gx, gz], v, {
    method,
    boundsError: false,
    fillValue,
  });

  if (typeof xq === 'number' && typeof yq === 'number' && typeof zq === 'number') {
    return rgi.evaluate([yq, xq, zq]);
  }
  const xArr = toNumericArray('interp3', xq, 'Xq');
  const yArr = toNumericArray('interp3', yq, 'Yq');
  const zArr = toNumericArray('interp3', zq, 'Zq');
  if (xArr.length !== yArr.length || xArr.length !== zArr.length) {
    throw new RangeError('interp3: Xq, Yq, and Zq must have the same length');
  }
  const pts: number[][] = xArr.map((xv, i) => [yArr[i], xv, zArr[i]]);
  return rgi.evaluate(pts);
}

/**
 * Multi-method helper invoked by upgraded `interpn` when options are provided.
 *
 * @param grids - Coordinate arrays along each axis
 * @param values - Nested N-D values
 * @param query - Query points `[m, dims]`
 * @param options - RegularGridInterpolator options (`method`, `boundsError`, `fillValue`)
 * @returns Interpolated values at `query`
 */
export function interpnWithOptions(
  grids: readonly SplineVectorInput[],
  values: GridNDArray,
  query: readonly (readonly number[])[],
  options: RegularGridInterpolatorOptions
): number[] {
  const rgi = new RegularGridInterpolator(grids, values, options);
  return rgi.evaluate(query);
}
