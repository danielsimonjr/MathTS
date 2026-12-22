/**
 * Sample-array numerical integration rules matching NumPy 2.5.5 and SciPy 1.18.1:
 * - {@link trapezoid}: N-D trapezoidal integration along any `axis` with optional `x` or `dx`
 *   (mirrors `numpy.trapezoid`).
 * - {@link simpsonSamples}: N-D composite Simpson's 1/3 rule with Cartwright's parabolic
 *   last-interval rule for even sample counts and non-uniform grids (mirrors `scipy.integrate.simpson`).
 * - {@link cumulativeSimpson}: N-D cumulative Simpson integration with optional `x`, `dx`,
 *   `axis`, and `initial` (mirrors `scipy.integrate.cumulative_simpson`).
 * - {@link romb}: N-D Romberg integration over `2^k + 1` uniformly spaced samples along any
 *   `axis` (mirrors `scipy.integrate.romb`).
 *
 * @packageDocumentation
 */

import {
  assertAllowedKeys,
  fromFlatND,
  isNDArrayLike,
  isPlainObject,
  mapAlongAxis,
  mapPairedAlongAxis,
  normalizeAxis,
  reduceAlongAxis,
  reducePairedAlongAxis,
  toFlatND,
  type NDNumericArray,
  type NDNumericInput,
} from '../differentiation/nd-array-utils.js';

/** Options for {@link trapezoid} and {@link simpsonSamples}. */
export interface SampleIntegralOptions {
  /** Sample coordinates (1-D array matching `y`'s length along `axis`, or same shape as `y`). */
  x?: NDNumericInput;
  /** Uniform sample spacing used when `x` is omitted (default `1`). */
  dx?: number;
  /** Axis along which to integrate (supports negative indexing; default `-1`). */
  axis?: number;
}

/** Options for {@link cumulativeSimpson}. */
export interface CumulativeSimpsonOptions extends SampleIntegralOptions {
  /**
   * Optional initial value inserted at the start of the result along `axis` and added to all
   * subsequent cumulative values (default `undefined`, matching SciPy `initial=None`).
   */
  initial?: number;
}

/** Options for {@link romb}. */
export interface RombOptions {
  /** Uniform sample spacing along `axis` (default `1`). */
  dx?: number;
  /** Axis along which to integrate (supports negative indexing; default `-1`). */
  axis?: number;
}

const SAMPLE_INTEGRAL_KEYS: ReadonlySet<string> = new Set(['x', 'dx', 'axis']);
const CUM_SIMPSON_KEYS: ReadonlySet<string> = new Set(['x', 'dx', 'axis', 'initial']);
const ROMB_KEYS: ReadonlySet<string> = new Set(['dx', 'axis']);

/** Validate and resolve `(x, dx, axis)` arguments shared by `trapezoid` and `simpsonSamples`. */
function parseSampleIntegralArgs(
  fnName: string,
  yShape: readonly number[],
  xOrDxOrOpts: NDNumericInput | number | SampleIntegralOptions | undefined,
  extraOpts: { axis?: number } | undefined
): {
  xFlat: Float64Array | null;
  xIs1D: boolean;
  dx: number;
  axis: number;
} {
  let xInput: NDNumericInput | undefined;
  let dx = 1;
  let rawAxis = -1;

  if (xOrDxOrOpts !== undefined) {
    if (typeof xOrDxOrOpts === 'number') {
      dx = xOrDxOrOpts;
    } else if (isNDArrayLike(xOrDxOrOpts)) {
      xInput = xOrDxOrOpts;
    } else if (isPlainObject(xOrDxOrOpts)) {
      assertAllowedKeys(fnName, xOrDxOrOpts, SAMPLE_INTEGRAL_KEYS);
      if (xOrDxOrOpts.x !== undefined) {
        if (!isNDArrayLike(xOrDxOrOpts.x)) {
          throw new TypeError(`${fnName}: x must be an array, TypedArray, or Matrix of numbers`);
        }
        xInput = xOrDxOrOpts.x;
      }
      if (xOrDxOrOpts.dx !== undefined) {
        if (typeof xOrDxOrOpts.dx !== 'number') {
          throw new TypeError(`${fnName}: dx must be a number`);
        }
        dx = xOrDxOrOpts.dx;
      }
      if (xOrDxOrOpts.axis !== undefined) {
        if (typeof xOrDxOrOpts.axis !== 'number') {
          throw new TypeError(`${fnName}: axis must be an integer`);
        }
        rawAxis = xOrDxOrOpts.axis;
      }
    } else {
      throw new TypeError(
        `${fnName}: second argument must be a coordinate array x, scalar dx, or options object`
      );
    }
  }

  if (extraOpts !== undefined) {
    assertAllowedKeys(fnName, extraOpts, new Set(['axis']));
    if (extraOpts.axis !== undefined) {
      if (typeof extraOpts.axis !== 'number') {
        throw new TypeError(`${fnName}: axis must be an integer`);
      }
      rawAxis = extraOpts.axis;
    }
  }

  const axis = normalizeAxis(fnName, rawAxis, yShape.length);
  const axisLen = yShape[axis];

  let xFlat: Float64Array | null = null;
  let xIs1D = true;
  if (xInput !== undefined) {
    const xf = toFlatND(fnName, xInput);
    if (xf.shape.length === 1) {
      if (xf.shape[0] !== axisLen) {
        throw new RangeError(
          `${fnName}: x and y arrays must have the same length along axis ${axis}`
        );
      }
      xFlat = xf.data;
      xIs1D = true;
    } else if (xf.shape.length === yShape.length) {
      for (let d = 0; d < yShape.length; d++) {
        if (xf.shape[d] !== yShape[d]) {
          throw new RangeError(`${fnName}: x and y arrays must have the same length and shape`);
        }
      }
      xFlat = xf.data;
      xIs1D = false;
    } else {
      throw new RangeError(`${fnName}: x must be 1-D or have the same shape as y`);
    }
  }

  return { xFlat, xIs1D, dx, axis };
}

/** 1-D trapezoidal integral on uniform spacing `dx`. */
function trapezoidLaneUniform(y: Float64Array, dx: number): number {
  const n = y.length;
  if (n < 2) return 0;
  let sum = 0.5 * (y[0] + y[n - 1]);
  for (let i = 1; i < n - 1; i++) {
    sum += y[i];
  }
  return sum * dx;
}

/** 1-D trapezoidal integral on explicit coordinates `x`. */
function trapezoidLaneUnequal(y: Float64Array, x: Float64Array): number {
  const n = y.length;
  if (n < 2) return 0;
  let sum = 0;
  for (let i = 1; i < n; i++) {
    sum += 0.5 * (y[i - 1] + y[i]) * (x[i] - x[i - 1]);
  }
  return sum;
}

/**
 * Integrate sampled values `y` along `axis` using the composite trapezoidal rule,
 * mirroring `numpy.trapezoid(y, x=None, dx=1.0, axis=-1)`.
 *
 * Supports 1-D and arbitrary N-D arrays, TypedArrays, and Matrix inputs. Empty or
 * single-element lanes integrate to `0`.
 *
 * @param y - Sampled values (1-D or N-D numeric array, TypedArray, or Matrix)
 * @param xOrDxOrOpts - Optional sample coordinates `x`, scalar spacing `dx`, or `{ x, dx, axis }`
 * @param opts - Optional `{ axis }` when `x` or `dx` is passed positionally
 * @returns Scalar integral for 1-D input, or N-D array with `axis` reduced out
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError on ragged arrays, mismatched `x` shape, or out-of-bounds `axis`
 *
 * @example
 * trapezoid([1, 2, 3], 0.5)                    // => 2
 * trapezoid([[1, 2, 3], [4, 5, 6]], { axis: 0 }) // => [2.5, 3.5, 4.5]
 */
export function trapezoid(
  y: readonly number[] | Float64Array,
  xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions,
  opts?: { axis?: number }
): number;
export function trapezoid(
  y: NDNumericInput,
  xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions,
  opts?: { axis?: number }
): NDNumericArray;
export function trapezoid(
  y: NDNumericInput,
  xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions,
  opts?: { axis?: number }
): NDNumericArray {
  const yf = toFlatND('trapezoid', y);
  const { xFlat, xIs1D, dx, axis } = parseSampleIntegralArgs(
    'trapezoid',
    yf.shape,
    xOrDxOrOpts,
    opts
  );
  const reduced =
    xFlat !== null
      ? reducePairedAlongAxis(yf.data, yf.shape, xFlat, xIs1D, axis, trapezoidLaneUnequal)
      : reduceAlongAxis(yf.data, yf.shape, axis, (lane) => trapezoidLaneUniform(lane, dx));
  return fromFlatND(reduced.data, reduced.shape);
}

/** Basic Simpson's 1/3 rule on an odd-length prefix `y[0..stop]` (`stop` even, `>= 2`). */
function basicSimpsonUniform(y: Float64Array, stop: number, dx: number): number {
  let sum = y[0] + y[stop];
  for (let i = 1; i < stop; i += 2) sum += 4 * y[i];
  for (let i = 2; i < stop; i += 2) sum += 2 * y[i];
  return (dx / 3) * sum;
}

/** Basic non-uniform Simpson's 1/3 rule on an odd-length prefix `0..stop` (`stop` even, `>= 2`). */
function basicSimpsonUnequal(y: Float64Array, x: Float64Array, stop: number): number {
  let sum = 0;
  for (let i = 0; i < stop; i += 2) {
    const h0 = x[i + 1] - x[i];
    const h1 = x[i + 2] - x[i + 1];
    const hsum = h0 + h1;
    const hprod = h0 * h1;
    const h0divh1 = h1 === 0 ? 0 : h0 / h1;
    const h1divh0 = h0 === 0 ? 0 : h1 / h0;
    const midTerm = hprod === 0 ? 0 : (hsum * hsum) / hprod;
    sum += (hsum / 6) * ((2 - h1divh0) * y[i] + midTerm * y[i + 1] + (2 - h0divh1) * y[i + 2]);
  }
  return sum;
}

/** 1-D sample Simpson integration matching SciPy 1.18.1 (Cartwright last-interval rule for even N). */
function simpsonLaneUniform(y: Float64Array, dx: number): number {
  const n = y.length;
  if (n < 2) return 0;
  if (n === 2) return 0.5 * dx * (y[0] + y[1]);
  if (n % 2 === 1) return basicSimpsonUniform(y, n - 1, dx);
  // Even n >= 4: Simpson on [0..n-2] plus Cartwright parabolic last interval (5y_{n-1} + 8y_{n-2} - y_{n-3})*dx/12
  const main = basicSimpsonUniform(y, n - 2, dx);
  const last = (dx / 12) * (5 * y[n - 1] + 8 * y[n - 2] - y[n - 3]);
  return main + last;
}

/** 1-D non-uniform sample Simpson integration matching SciPy 1.18.1. */
function simpsonLaneUnequal(y: Float64Array, x: Float64Array): number {
  const n = y.length;
  if (n < 2) return 0;
  if (n === 2) return 0.5 * (x[1] - x[0]) * (y[0] + y[1]);
  if (n % 2 === 1) return basicSimpsonUnequal(y, x, n - 1);
  // Even n >= 4: Simpson on [0..n-2] plus Cartwright last-interval parabolic correction
  const main = basicSimpsonUnequal(y, x, n - 2);
  const h0 = x[n - 2] - x[n - 3];
  const h1 = x[n - 1] - x[n - 2];
  const hsum = h0 + h1;
  const alpha = hsum === 0 ? 0 : (2 * h1 * h1 + 3 * h0 * h1) / (6 * hsum);
  const beta = h0 === 0 ? 0 : (h1 * h1 + 3 * h0 * h1) / (6 * h0);
  const eta = h0 * hsum === 0 ? 0 : (h1 * h1 * h1) / (6 * h0 * hsum);
  return main + alpha * y[n - 1] + beta * y[n - 2] - eta * y[n - 3];
}

/**
 * Integrate sampled values `y` along `axis` using the composite Simpson's 1/3 rule,
 * mirroring `scipy.integrate.simpson(y, x=None, dx=1.0, axis=-1)`.
 *
 * Handles odd and even sample counts (using Cartwright's parabolic last-interval rule for
 * even `N >= 4`), uniform spacing `dx` and non-uniform coordinates `x`, and arbitrary N-D arrays.
 *
 * @param y - Sampled values (1-D or N-D numeric array, TypedArray, or Matrix)
 * @param xOrDxOrOpts - Optional sample coordinates `x`, scalar spacing `dx`, or `{ x, dx, axis }`
 * @param opts - Optional `{ axis }` when `x` or `dx` is passed positionally
 * @returns Scalar integral for 1-D input, or N-D array with `axis` reduced out
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError on ragged arrays, mismatched `x` shape, or out-of-bounds `axis`
 *
 * @example
 * simpsonSamples([0, 1, 4], [0, 1, 2]) // => 8/3
 * simpsonSamples([0, 1, 4, 9], 1)      // => 9 (exact for quadratic even with 4 samples)
 */
export function simpsonSamples(
  y: readonly number[] | Float64Array,
  xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions,
  opts?: { axis?: number }
): number;
export function simpsonSamples(
  y: NDNumericInput,
  xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions,
  opts?: { axis?: number }
): NDNumericArray;
export function simpsonSamples(
  y: NDNumericInput,
  xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions,
  opts?: { axis?: number }
): NDNumericArray {
  const yf = toFlatND('simpson', y);
  const { xFlat, xIs1D, dx, axis } = parseSampleIntegralArgs(
    'simpson',
    yf.shape,
    xOrDxOrOpts,
    opts
  );
  const reduced =
    xFlat !== null
      ? reducePairedAlongAxis(yf.data, yf.shape, xFlat, xIs1D, axis, simpsonLaneUnequal)
      : reduceAlongAxis(yf.data, yf.shape, axis, (lane) => simpsonLaneUniform(lane, dx));
  return fromFlatND(reduced.data, reduced.shape);
}

/** First-subinterval quadratic integral (Cartwright eq. 8) for all consecutive triples. */
function cumSimpsonH1(y: Float64Array, dxArr: Float64Array): Float64Array {
  const m = y.length - 2;
  const out = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    const x21 = dxArr[i];
    const x32 = dxArr[i + 1];
    const x31 = x21 + x32;
    const r31 = x21 / x31;
    const r32 = x21 / x32;
    const sq = r31 * r32;
    const c1 = 3 - r31;
    const c2 = 3 + sq + r31;
    const c3 = -sq;
    out[i] = (x21 / 6) * (c1 * y[i] + c2 * y[i + 1] + c3 * y[i + 2]);
  }
  return out;
}

/** Compute cumulative Simpson values along a single 1-D lane with spacing array `dxArr` (`len = n - 1`). */
function cumulativeSimpsonLane(
  y: Float64Array,
  dxArr: Float64Array,
  out: Float64Array,
  initial: number | undefined
): void {
  const n = y.length;
  const subCount = n - 1;
  const writeOffset = initial !== undefined ? 1 : 0;
  if (initial !== undefined) {
    out[0] = initial;
  }
  if (subCount <= 0) return;

  if (n === 2) {
    const val = 0.5 * dxArr[0] * (y[0] + y[1]);
    out[writeOffset] = initial !== undefined ? initial + val : val;
    return;
  }

  const h1 = cumSimpsonH1(y, dxArr);
  const yRev = new Float64Array(n);
  const dxRev = new Float64Array(subCount);
  for (let i = 0; i < n; i++) yRev[i] = y[n - 1 - i];
  for (let i = 0; i < subCount; i++) dxRev[i] = dxArr[subCount - 1 - i];
  const h2Rev = cumSimpsonH1(yRev, dxRev);
  const h2 = new Float64Array(h2Rev.length);
  for (let i = 0; i < h2.length; i++) h2[i] = h2Rev[h2.length - 1 - i];

  const sub = new Float64Array(subCount);
  for (let i = 0; i < subCount - 1; i += 2) {
    sub[i] = h1[i];
  }
  for (let i = 1; i < subCount; i += 2) {
    sub[i] = h2[i - 1];
  }
  sub[subCount - 1] = h2[subCount - 2];

  let running = initial ?? 0;
  for (let i = 0; i < subCount; i++) {
    running += sub[i];
    out[writeOffset + i] = running;
  }
}

/**
 * Cumulatively integrate sampled values `y` along `axis` using the composite Simpson's 1/3
 * rule, mirroring `scipy.integrate.cumulative_simpson(y, *, x=None, dx=1.0, axis=-1, initial=None)`.
 *
 * When `initial` is omitted (`undefined`), the output has length `N - 1` along `axis`; when
 * `initial` is provided, `initial` is prepended and added to all subsequent values so the
 * output has the same shape as `y`. Falls back to cumulative trapezoid when `N <= 2`.
 *
 * @param y - Sampled values (1-D or N-D numeric array, TypedArray, or Matrix)
 * @param opts - Optional `{ x, dx, axis, initial }` (or positional `x` array)
 * @returns Cumulative integral array
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError when `y` is empty along `axis`, `x` is not strictly increasing, or `axis` is out of bounds
 *
 * @example
 * cumulativeSimpson([0, 1, 4, 9], { x: [0, 1, 2, 3], initial: 0 }) // => [0, 1/3, 8/3, 9]
 */
export function cumulativeSimpson(
  y: readonly number[] | Float64Array,
  opts?: CumulativeSimpsonOptions | NDNumericInput
): number[];
export function cumulativeSimpson(
  y: NDNumericInput,
  opts?: CumulativeSimpsonOptions | NDNumericInput
): NDNumericArray;
export function cumulativeSimpson(
  y: NDNumericInput,
  opts?: CumulativeSimpsonOptions | NDNumericInput
): NDNumericArray {
  const yf = toFlatND('cumulativeSimpson', y);
  let xInput: NDNumericInput | undefined;
  let dx = 1;
  let rawAxis = -1;
  let initial: number | undefined;

  if (opts !== undefined) {
    if (isNDArrayLike(opts)) {
      xInput = opts;
    } else if (isPlainObject(opts)) {
      assertAllowedKeys('cumulativeSimpson', opts, CUM_SIMPSON_KEYS);
      if (opts.x !== undefined) {
        if (!isNDArrayLike(opts.x)) {
          throw new TypeError('cumulativeSimpson: x must be an array, TypedArray, or Matrix');
        }
        xInput = opts.x;
      }
      if (opts.dx !== undefined) {
        if (typeof opts.dx !== 'number') {
          throw new TypeError('cumulativeSimpson: dx must be a number');
        }
        dx = opts.dx;
      }
      if (opts.axis !== undefined) {
        if (typeof opts.axis !== 'number') {
          throw new TypeError('cumulativeSimpson: axis must be an integer');
        }
        rawAxis = opts.axis;
      }
      if (opts.initial !== undefined) {
        if (typeof opts.initial !== 'number') {
          throw new TypeError('cumulativeSimpson: initial must be a number');
        }
        initial = opts.initial;
      }
    } else {
      throw new TypeError('cumulativeSimpson: options must be an object or coordinate array x');
    }
  }

  const axis = normalizeAxis('cumulativeSimpson', rawAxis, yf.shape.length);
  const n = yf.shape[axis];
  if (n < 1) {
    throw new RangeError('cumulativeSimpson: y must have at least 1 point along axis');
  }
  const outAxisLen = initial !== undefined ? n : n - 1;

  if (xInput !== undefined) {
    const xf = toFlatND('cumulativeSimpson', xInput);
    let xIs1D = true;
    if (xf.shape.length === 1) {
      if (xf.shape[0] !== n) {
        throw new RangeError('cumulativeSimpson: x and y must have the same length along axis');
      }
    } else if (xf.shape.length === yf.shape.length) {
      for (let d = 0; d < yf.shape.length; d++) {
        if (xf.shape[d] !== yf.shape[d]) {
          throw new RangeError('cumulativeSimpson: x must be 1-D or match y shape');
        }
      }
      xIs1D = false;
    } else {
      throw new RangeError('cumulativeSimpson: x must be 1-D or match y shape');
    }

    const dxScratch = new Float64Array(Math.max(0, n - 1));
    const mapped = mapPairedAlongAxis(
      yf.data,
      yf.shape,
      xf.data,
      xIs1D,
      axis,
      outAxisLen,
      (yLane, xLane, outLane) => {
        for (let i = 0; i < n - 1; i++) {
          const step = xLane[i + 1] - xLane[i];
          if (!(step > 0)) {
            throw new RangeError('cumulativeSimpson: input x must be strictly increasing');
          }
          dxScratch[i] = step;
        }
        cumulativeSimpsonLane(yLane, dxScratch, outLane, initial);
      }
    );
    return fromFlatND(mapped.data, mapped.shape);
  }

  const uniformDx = new Float64Array(Math.max(0, n - 1));
  uniformDx.fill(dx);
  const mapped = mapAlongAxis(yf.data, yf.shape, axis, outAxisLen, (yLane, outLane) => {
    cumulativeSimpsonLane(yLane, uniformDx, outLane, initial);
  });
  return fromFlatND(mapped.data, mapped.shape);
}

/** 1-D Romberg integration on `2^k + 1` uniformly spaced samples. */
function rombLane(y: Float64Array, dx: number): number {
  const n = y.length;
  const intervals = n - 1;
  if (intervals === 0) return 0;
  // Number of halving levels k where 2^k = intervals
  let k = 0;
  let tmp = intervals;
  while (tmp > 1) {
    tmp >>= 1;
    k++;
  }
  const R = new Float64Array(k + 1);
  // Step 0: single trapezoid over [0, intervals]
  let h = intervals * dx;
  R[0] = 0.5 * h * (y[0] + y[intervals]);

  let stepIdx = intervals;
  for (let i = 1; i <= k; i++) {
    stepIdx >>= 1;
    h *= 0.5;
    let oddSum = 0;
    for (let j = stepIdx; j < intervals; j += stepIdx << 1) {
      oddSum += y[j];
    }
    let prevDiag = R[0];
    R[0] = 0.5 * R[0] + h * oddSum;
    let factor = 4;
    for (let m = 1; m <= i; m++) {
      const next = (factor * R[m - 1] - prevDiag) / (factor - 1);
      prevDiag = R[m];
      R[m] = next;
      factor *= 4;
    }
  }
  return R[k];
}

/**
 * Romberg integration using `2^k + 1` evenly spaced samples along `axis`,
 * mirroring `scipy.integrate.romb(y, dx=1.0, axis=-1)`.
 *
 * @param y - Sampled values whose length along `axis` is `2^k + 1` (`k >= 0`)
 * @param dxOrOpts - Optional uniform sample spacing `dx` (default `1`) or `{ dx, axis }`
 * @param opts - Optional `{ axis }` when `dx` is passed positionally
 * @returns Scalar integral for 1-D input, or N-D array with `axis` reduced out
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError when the length along `axis` is not `2^k + 1` or `axis` is out of bounds
 *
 * @example
 * romb([0, 1, 4, 9, 16], 1) // => 64/3 (exact for polynomials up to degree 7)
 */
export function romb(
  y: readonly number[] | Float64Array,
  dxOrOpts?: number | RombOptions,
  opts?: { axis?: number }
): number;
export function romb(
  y: NDNumericInput,
  dxOrOpts?: number | RombOptions,
  opts?: { axis?: number }
): NDNumericArray;
export function romb(
  y: NDNumericInput,
  dxOrOpts?: number | RombOptions,
  opts?: { axis?: number }
): NDNumericArray {
  const yf = toFlatND('romb', y);
  let dx = 1;
  let rawAxis = -1;

  if (dxOrOpts !== undefined) {
    if (typeof dxOrOpts === 'number') {
      dx = dxOrOpts;
    } else if (isPlainObject(dxOrOpts)) {
      assertAllowedKeys('romb', dxOrOpts, ROMB_KEYS);
      if (dxOrOpts.dx !== undefined) {
        if (typeof dxOrOpts.dx !== 'number') throw new TypeError('romb: dx must be a number');
        dx = dxOrOpts.dx;
      }
      if (dxOrOpts.axis !== undefined) {
        if (typeof dxOrOpts.axis !== 'number') throw new TypeError('romb: axis must be an integer');
        rawAxis = dxOrOpts.axis;
      }
    } else {
      throw new TypeError('romb: second argument must be a numeric dx or options object');
    }
  }
  if (opts !== undefined) {
    assertAllowedKeys('romb', opts, new Set(['axis']));
    if (opts.axis !== undefined) {
      if (typeof opts.axis !== 'number') throw new TypeError('romb: axis must be an integer');
      rawAxis = opts.axis;
    }
  }

  const axis = normalizeAxis('romb', rawAxis, yf.shape.length);
  const n = yf.shape[axis];
  const intervals = n - 1;
  if (n < 1 || (intervals > 0 && (intervals & (intervals - 1)) !== 0)) {
    throw new RangeError(`romb: number of samples along axis must be 2^k + 1 (got ${n})`);
  }
  const reduced = reduceAlongAxis(yf.data, yf.shape, axis, (lane) => rombLane(lane, dx));
  return fromFlatND(reduced.data, reduced.shape);
}
