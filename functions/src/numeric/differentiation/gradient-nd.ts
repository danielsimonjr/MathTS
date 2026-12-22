/**
 * N-dimensional numerical gradient (`gradientND`, wired into `gradient`) and MATLAB-compatible
 * discrete Laplacian (`del2`).
 *
 * - {@link gradientND}: mirrors `numpy.gradient(f, *varargs, axis=None, edge_order=1)` with
 *   1st- and 2nd-order boundary differences on uniform or non-uniform coordinate grids across
 *   arbitrary N-D arrays.
 * - {@link del2}: mirrors MATLAB `del2(U, h)` / `del2(U, hx, hy, ...)`: discrete Laplacian
 *   `∇²U / (2 * max(2, ndim))` with non-uniform interior second differences and linear
 *   boundary extrapolation (exact on cubic polynomials).
 *
 * @packageDocumentation
 */

import {
  assertAllowedKeys,
  fromFlatND,
  isNDArrayLike,
  isPlainRecord,
  mapAlongAxis,
  normalizeAxis,
  toFlatND,
  type NDNumericArray,
  type NDNumericInput,
} from './nd-array-utils.js';

/** Spacing along one axis: either a scalar step `dx` or a 1-D coordinate array. */
export type AxisSpacing = number | NDNumericInput;

/** Options for N-D {@link gradient}. */
export interface GradientOptions {
  /** Order of boundary finite differences: `1` (default) or `2` (requires length >= 3 along axis). */
  edgeOrder?: 1 | 2;
  /** Axis or list of axes along which to compute the gradient (defaults to all axes). */
  axis?: number | readonly number[];
  /** Uniform scalar spacing, 1-D coordinate vector (1-D input), or per-axis array of spacings. */
  spacing?: AxisSpacing | readonly AxisSpacing[];
}

const GRADIENT_KEYS: ReadonlySet<string> = new Set(['edgeOrder', 'axis', 'spacing']);

/** Compute 1-D gradient along a single lane using coordinates `coord` and `edgeOrder` (`1` or `2`). */
function gradientLaneCoords(
  y: Float64Array,
  coord: Float64Array,
  out: Float64Array,
  edgeOrder: 1 | 2
): void {
  const n = y.length;
  // Interior: second-order central difference for possibly unequal spacing (numpy.gradient)
  for (let i = 1; i < n - 1; i++) {
    const hd = coord[i] - coord[i - 1];
    const hs = coord[i + 1] - coord[i];
    out[i] =
      (-hs / (hd * (hd + hs))) * y[i - 1] +
      ((hs - hd) / (hd * hs)) * y[i] +
      (hd / (hs * (hd + hs))) * y[i + 1];
  }
  if (edgeOrder === 1) {
    out[0] = (y[1] - y[0]) / (coord[1] - coord[0]);
    out[n - 1] = (y[n - 1] - y[n - 2]) / (coord[n - 1] - coord[n - 2]);
  } else {
    // 2nd-order one-sided differences on possibly non-uniform grid (exact numpy.gradient formula)
    const h0 = coord[1] - coord[0];
    const h1 = coord[2] - coord[1];
    const a0 = -(2 * h0 + h1) / (h0 * (h0 + h1));
    const b0 = (h0 + h1) / (h0 * h1);
    const c0 = -h0 / (h1 * (h0 + h1));
    out[0] = a0 * y[0] + b0 * y[1] + c0 * y[2];

    const hm2 = coord[n - 2] - coord[n - 3];
    const hm1 = coord[n - 1] - coord[n - 2];
    const an = hm1 / (hm2 * (hm2 + hm1));
    const bn = -(hm2 + hm1) / (hm2 * hm1);
    const cn = (hm2 + 2 * hm1) / (hm1 * (hm2 + hm1));
    out[n - 1] = an * y[n - 3] + bn * y[n - 2] + cn * y[n - 1];
  }
}

/** Resolve one axis spacing (scalar step or 1-D coordinates) into a Float64Array of coordinates. */
function resolveAxisCoords(fnName: string, spacing: AxisSpacing, axisLen: number): Float64Array {
  if (typeof spacing === 'number') {
    const coords = new Float64Array(axisLen);
    for (let i = 0; i < axisLen; i++) coords[i] = i * spacing;
    return coords;
  }
  if (!isNDArrayLike(spacing)) {
    throw new TypeError(`${fnName}: spacing must be a number or 1-D coordinate array`);
  }
  const flat = toFlatND(fnName, spacing);
  if (flat.shape.length !== 1) {
    throw new RangeError(`${fnName}: coordinate array must be 1-D`);
  }
  if (flat.shape[0] !== axisLen) {
    throw new RangeError(
      `${fnName}: coordinate array length (${flat.shape[0]}) must match axis length (${axisLen})`
    );
  }
  return flat.data;
}

/**
 * Compute the N-dimensional numerical gradient of sampled data `y`, mirroring
 * `numpy.gradient(f, *varargs, axis=None, edge_order=1)`.
 *
 * - For 1-D input: returns a 1-D `number[]`.
 * - For N-D input with a single `axis` integer: returns one N-D array of the same shape.
 * - For N-D input with all axes (default) or an array of axes: returns an array of N-D arrays
 *   (one partial derivative per requested axis).
 *
 * @param y - Sampled 1-D or N-D numeric array, TypedArray, or Matrix
 * @param args - Optional spacing scalar(s)/coordinate vector(s) and/or trailing {@link GradientOptions}
 * @returns Gradient array (1-D or single axis) or array of partial derivative N-D arrays
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError when any axis has fewer than `edgeOrder + 1` elements or spacing mismatches
 */
export function gradientND(
  y: NDNumericInput,
  ...args: (AxisSpacing | GradientOptions | undefined)[]
): NDNumericArray | NDNumericArray[] {
  const yf = toFlatND('gradient', y);
  const ndim = yf.shape.length;

  // Separate optional trailing GradientOptions object from positional spacings
  let opts: GradientOptions = {};
  const rawSpacings: AxisSpacing[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === undefined) continue;
    if (i === args.length - 1 && isPlainRecord(arg)) {
      assertAllowedKeys('gradient', arg, GRADIENT_KEYS);
      opts = arg as GradientOptions;
    } else if (typeof arg === 'number' || isNDArrayLike(arg)) {
      rawSpacings.push(arg);
    } else {
      throw new TypeError(
        'gradient: spacing arguments must be numbers, coordinate arrays, or a trailing options object'
      );
    }
  }

  const edgeOrder: 1 | 2 = opts.edgeOrder ?? 1;
  if (edgeOrder !== 1 && edgeOrder !== 2) {
    throw new RangeError(`gradient: edgeOrder must be 1 or 2, got ${String(edgeOrder)}`);
  }

  // Resolve requested axes and whether return should be unwrapped (single axis or 1-D)
  let axes: number[];
  let singleReturn = false;
  if (opts.axis === undefined) {
    axes = Array.from({ length: ndim }, (_, d) => d);
    singleReturn = ndim === 1;
  } else if (typeof opts.axis === 'number') {
    axes = [normalizeAxis('gradient', opts.axis, ndim)];
    singleReturn = true;
  } else if (Array.isArray(opts.axis)) {
    if (opts.axis.length === 0) {
      throw new RangeError('gradient: axis array must not be empty');
    }
    axes = opts.axis.map((a) => normalizeAxis('gradient', a, ndim));
    singleReturn = false;
  } else {
    throw new TypeError('gradient: axis must be an integer or array of integers');
  }

  // Resolve spacings list
  let spacings: AxisSpacing[];
  if (opts.spacing !== undefined) {
    if (rawSpacings.length > 0) {
      throw new TypeError('gradient: specify spacing either positionally or in options, not both');
    }
    if (
      Array.isArray(opts.spacing) &&
      axes.length > 1 &&
      opts.spacing.length === axes.length &&
      opts.spacing.every((s) => typeof s === 'number' || isNDArrayLike(s))
    ) {
      spacings = opts.spacing.slice();
    } else {
      spacings = [opts.spacing as AxisSpacing];
    }
  } else {
    spacings = rawSpacings;
  }

  let axisSpacings: AxisSpacing[];
  if (spacings.length === 0) {
    axisSpacings = axes.map(() => 1);
  } else if (spacings.length === 1) {
    if (axes.length > 1 && typeof spacings[0] !== 'number') {
      throw new RangeError(
        'gradient: a single non-scalar coordinate array cannot be broadcast across multiple axes'
      );
    }
    axisSpacings = axes.map(() => spacings[0]);
  } else if (spacings.length === axes.length) {
    axisSpacings = spacings;
  } else {
    throw new RangeError(
      `gradient: expected 0, 1, or ${axes.length} spacing argument(s), got ${spacings.length}`
    );
  }

  const results: NDNumericArray[] = new Array<NDNumericArray>(axes.length);
  for (let idx = 0; idx < axes.length; idx++) {
    const axis = axes[idx];
    const axisLen = yf.shape[axis];
    if (axisLen < edgeOrder + 1) {
      throw new RangeError(
        `gradient: need at least ${edgeOrder + 1} samples along axis ${axis} for edgeOrder=${edgeOrder}`
      );
    }
    const coords = resolveAxisCoords('gradient', axisSpacings[idx], axisLen);
    const mapped = mapAlongAxis(yf.data, yf.shape, axis, axisLen, (lane, out) => {
      gradientLaneCoords(lane, coords, out, edgeOrder);
    });
    results[idx] = fromFlatND(mapped.data, mapped.shape);
  }

  return singleReturn ? results[0] : results;
}

/**
 * 1-D discrete second derivative along a lane with MATLAB `del2` interior formula and
 * linear boundary extrapolation (exact for cubic polynomials).
 */
function secondDerivLaneDel2(y: Float64Array, coord: Float64Array, out: Float64Array): void {
  const n = y.length;
  if (n <= 2) {
    out.fill(0);
    return;
  }
  // Interior points i = 1..n-2: 2/(hd + hs) * ((y[i+1] - y[i])/hs - (y[i] - y[i-1])/hd)
  for (let i = 1; i < n - 1; i++) {
    const hd = coord[i] - coord[i - 1];
    const hs = coord[i + 1] - coord[i];
    out[i] = (2 / (hd + hs)) * ((y[i + 1] - y[i]) / hs - (y[i] - y[i - 1]) / hd);
  }
  if (n === 3) {
    out[0] = out[1];
    out[2] = out[1];
    return;
  }
  // Linear extrapolation of the second derivative to both endpoints (exact on cubics)
  out[0] = out[1] - ((coord[1] - coord[0]) / (coord[2] - coord[1])) * (out[2] - out[1]);
  out[n - 1] =
    out[n - 2] +
    ((coord[n - 1] - coord[n - 2]) / (coord[n - 2] - coord[n - 3])) * (out[n - 2] - out[n - 3]);
}

/**
 * Discrete Laplacian `del2(U, ...spacings)`, matching MATLAB's `del2`.
 *
 * Computes:
 * - 1-D vector `U`: `L = (1 / 4) * d²U / dx²` (matching MATLAB's 4-factor vector convention)
 * - 2-D matrix `U`: `L = (1 / 4) * (∂²U/∂x² + ∂²U/∂y²)`
 * - N-D array `U` (`N >= 2`): `L = (1 / (2N)) * Σ_d ∂²U / ∂x_d²`
 *
 * On interior points uses second-order central differences for uniform or non-uniform grids;
 * on boundaries linearly extrapolates the second derivative from interior neighbors (cubic
 * extrapolation, exact on polynomials of degree <= 3).
 *
 * Spacing arguments follow MATLAB conventions:
 * - Omitted: unit spacing `1` in all dimensions.
 * - Single scalar `h`: spacing `h` in all dimensions (for 1-D, a coordinate vector is also accepted).
 * - Multiple arguments `hx, hy, ...` (length `ndim`): for 2-D and higher, `hx` corresponds to
 *   columns (axis 1), `hy` corresponds to rows (axis 0), and any further arguments match axes `2, 3, ...`.
 *
 * @param u - 1-D, 2-D, or N-D numeric array, TypedArray, or Matrix
 * @param spacings - Optional uniform spacing `h` or per-dimension spacings `hx, hy, ...`
 * @returns Discrete Laplacian array of the same shape as `u`
 * @throws TypeError on invalid argument types
 * @throws RangeError on mismatched spacing counts or coordinate vector lengths
 *
 * @example
 * del2([1, 3, 6, 10, 16, 18, 29]) // => [0.25, 0.25, 0.25, 0.5, -1, 2.25, 5.5]
 */
export function del2(u: readonly number[] | Float64Array, spacing?: AxisSpacing): number[];
export function del2(u: NDNumericInput, ...spacings: (AxisSpacing | undefined)[]): NDNumericArray;
export function del2(u: NDNumericInput, ...spacings: (AxisSpacing | undefined)[]): NDNumericArray {
  const uf = toFlatND('del2', u);
  const ndim = uf.shape.length;
  const definedSpacings: AxisSpacing[] = spacings.filter((s): s is AxisSpacing => s !== undefined);

  // Map MATLAB spacing argument order to row-major axis indices (axis 0, axis 1, ...).
  // In MATLAB: for 1-D -> [s0]; for N >= 2 with N spacings -> [hy (axis 0), hx (axis 1), hz (axis 2), ...].
  let axisSpacings: AxisSpacing[];
  if (definedSpacings.length === 0) {
    axisSpacings = Array.from({ length: ndim }, () => 1);
  } else if (definedSpacings.length === 1) {
    if (ndim === 1) {
      axisSpacings = [definedSpacings[0]];
    } else if (typeof definedSpacings[0] === 'number') {
      axisSpacings = Array.from({ length: ndim }, () => definedSpacings[0]);
    } else {
      throw new RangeError(
        `del2: for ${ndim}-D input provide either a single scalar spacing or ${ndim} per-dimension spacings`
      );
    }
  } else if (definedSpacings.length === ndim) {
    axisSpacings = definedSpacings.slice();
    // MATLAB convention: first arg is hx (columns = axis 1), second arg is hy (rows = axis 0).
    if (ndim >= 2) {
      const hx = axisSpacings[0];
      const hy = axisSpacings[1];
      axisSpacings[0] = hy;
      axisSpacings[1] = hx;
    }
  } else {
    throw new RangeError(
      `del2: expected 0, 1, or ${ndim} spacing argument(s), got ${definedSpacings.length}`
    );
  }

  const total = uf.data.length;
  const accum = new Float64Array(total);
  const divisor = 2 * Math.max(2, ndim);

  for (let axis = 0; axis < ndim; axis++) {
    const axisLen = uf.shape[axis];
    if (axisLen <= 2) continue;
    const coords = resolveAxisCoords('del2', axisSpacings[axis], axisLen);
    const d2 = mapAlongAxis(uf.data, uf.shape, axis, axisLen, (lane, out) => {
      secondDerivLaneDel2(lane, coords, out);
    });
    for (let i = 0; i < total; i++) {
      accum[i] += d2.data[i];
    }
  }

  for (let i = 0; i < total; i++) {
    accum[i] /= divisor;
  }
  return fromFlatND(accum, uf.shape);
}
