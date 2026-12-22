/**
 * SciPy `scipy.ndimage` 1-D/N-D filtering, morphological black top-hat,
 * Gaussian/generic differential operators, extrema, and labeled histograms
 * (`#1672` / FN-IMG-1-p2).
 *
 * Matches SciPy 1.18.1 boundary modes (`reflect`, `constant`, `nearest`,
 * `mirror`, `wrap`, `grid-mirror`, `grid-constant`, `grid-wrap`), `origin`,
 * `cval`, and `axis` conventions across arbitrary N-D arrays.
 *
 * @packageDocumentation
 */
import {
  assertBoundaryMode,
  fromNdBuffer,
  gaussianKernel1d,
  normalizeNdAxis,
  offsetToCoords,
  padIndex,
  toNdBuffer,
  type BoundaryMode,
  type ImageObject,
  type NdBuffer,
  type NestedNumericArray,
} from './p2-nd-core.js';

/** Accepted N-D numeric input for `scipy.ndimage` parity functions. */
export type NdImageInput = NestedNumericArray | ImageObject;

/** Options object for 1-D `ndimage` filters (`correlate1d`, `convolve1d`, `generic_filter1d`). */
export interface Filter1DOptions {
  /** Axis along which to filter (default `-1`, the last axis). */
  axis?: number;
  /** Boundary extension mode (default `'reflect'`). */
  mode?: BoundaryMode;
  /** Constant fill value when `mode` is `'constant'` or `'grid-constant'` (default `0`). */
  cval?: number;
  /** Kernel origin shift (default `0`). */
  origin?: number;
}

/** Options for N-D footprint filters (`generic_filter`, `black_tophat`). */
export interface GenericFilterOptions {
  /** Box filter size (scalar or per-axis tuple). */
  size?: number | readonly number[];
  /** Boolean/numeric footprint mask (non-zero entries are included). */
  footprint?: NestedNumericArray;
  /** Non-flat structuring element values (for `black_tophat`). */
  structure?: NestedNumericArray;
  /** Boundary extension mode (default `'reflect'`). */
  mode?: BoundaryMode;
  /** Constant fill value for `'constant'` / `'grid-constant'` mode (default `0`). */
  cval?: number;
  /** Origin shift (scalar or per-axis tuple, default `0`). */
  origin?: number | readonly number[];
}

/** Options for Gaussian differential filters (`gaussian_gradient_magnitude`, `gaussian_laplace`). */
export interface GaussianFilterOptions {
  /** Boundary extension mode (default `'reflect'`). */
  mode?: BoundaryMode;
  /** Constant fill value for `'constant'` / `'grid-constant'` mode (default `0`). */
  cval?: number;
  /** Truncate the Gaussian kernel at this many standard deviations (default `4.0`). */
  truncate?: number;
}

/** Options for `generic_gradient_magnitude` and `generic_laplace`. */
export interface GenericDiffOptions {
  /** Boundary extension mode (default `'reflect'`). */
  mode?: BoundaryMode;
  /** Constant fill value (default `0`). */
  cval?: number;
}

/** Result of {@link extrema} for a single region or unlabeled array. */
export interface ExtremaSingleResult {
  /** Minimum value. */
  min: number;
  /** Maximum value. */
  max: number;
  /** Coordinates of the first minimum occurrence. */
  minPos: number[];
  /** Coordinates of the first maximum occurrence. */
  maxPos: number[];
}

/** Result of {@link extrema} when an array of label indices is provided. */
export interface ExtremaMultiResult {
  /** Minimum value per label in `index` order. */
  min: number[];
  /** Maximum value per label in `index` order. */
  max: number[];
  /** Coordinates of the first minimum occurrence per label. */
  minPos: number[][];
  /** Coordinates of the first maximum occurrence per label. */
  maxPos: number[][];
}

/** Callback signature for {@link generic_filter1d}. */
export type Filter1DCallback = (
  inputLine: Float64Array,
  outputLine: Float64Array
) => void | readonly number[] | Float64Array;

/** Callback signature for 1-D derivative in {@link generic_gradient_magnitude} / {@link generic_laplace}. */
export type AxisDerivativeCallback = (
  input: NestedNumericArray,
  axis: number,
  mode: BoundaryMode,
  cval: number
) => NestedNumericArray;

function checkOrigin(name: string, origin: number, filterLen: number): number {
  if (typeof origin !== 'number' || !Number.isInteger(origin)) {
    throw new TypeError(`${name}: origin must be an integer`);
  }
  const minOrigin = -Math.floor(filterLen / 2);
  const maxOrigin = Math.floor((filterLen - 1) / 2);
  if (origin < minOrigin || origin > maxOrigin) {
    throw new RangeError(
      `${name}: origin (${origin}) must satisfy ${minOrigin} <= origin <= ${maxOrigin} for length ${filterLen}`
    );
  }
  return origin;
}

function resolveFilter1DArgs(
  name: string,
  axisOrOpts: number | Filter1DOptions | undefined,
  modeArg: BoundaryMode | undefined,
  cvalArg: number | undefined,
  originArg: number | undefined
): { axis: number; mode: BoundaryMode; cval: number; origin: number } {
  if (typeof axisOrOpts === 'object' && axisOrOpts !== null) {
    return {
      axis: axisOrOpts.axis ?? -1,
      mode: assertBoundaryMode(name, axisOrOpts.mode),
      cval: axisOrOpts.cval ?? 0,
      origin: axisOrOpts.origin ?? 0,
    };
  }
  return {
    axis: axisOrOpts ?? -1,
    mode: assertBoundaryMode(name, modeArg),
    cval: cvalArg ?? 0,
    origin: originArg ?? 0,
  };
}

/** Internal 1-D correlation operating directly on flat {@link NdBuffer}. */
export function correlate1dBuffer(
  buf: NdBuffer,
  weights: Float64Array,
  axis: number,
  mode: BoundaryMode,
  cval: number,
  origin: number
): NdBuffer {
  const ndim = buf.shape.length;
  const ax = normalizeNdAxis('correlate1d', axis, ndim);
  const wLen = weights.length;
  if (wLen === 0) {
    throw new RangeError('correlate1d: weights must not be empty');
  }
  const orig = checkOrigin('correlate1d', origin, wLen);
  const size1 = Math.floor(wLen / 2) + orig;
  const axisLen = buf.shape[ax];
  const axisStride = buf.strides[ax];
  const out = new Float64Array(buf.data.length);
  if (buf.data.length === 0 || axisLen === 0) {
    return { data: out, shape: buf.shape.slice(), strides: buf.strides.slice() };
  }

  let outerCount = 1;
  for (let d = 0; d < ax; d++) outerCount *= buf.shape[d];
  const innerCount = axisStride;
  const outerStep = axisLen * axisStride;

  const lineIn = new Float64Array(axisLen + wLen - 1);

  for (let outer = 0; outer < outerCount; outer++) {
    const outerBase = outer * outerStep;
    for (let inner = 0; inner < innerCount; inner++) {
      const base = outerBase + inner;
      for (let k = 0; k < lineIn.length; k++) {
        const src = padIndex(k - size1, axisLen, mode);
        lineIn[k] = src === -1 ? cval : buf.data[base + src * axisStride];
      }
      for (let i = 0; i < axisLen; i++) {
        let acc = 0;
        for (let m = 0; m < wLen; m++) {
          acc += weights[m] * lineIn[i + m];
        }
        out[base + i * axisStride] = acc;
      }
    }
  }
  return { data: out, shape: buf.shape.slice(), strides: buf.strides.slice() };
}

/**
 * 1-D correlation along the given axis (`scipy.ndimage.correlate1d`).
 *
 * @param input - Input N-D array or `ImageObject`.
 * @param weights - 1-D kernel weights.
 * @param axisOrOpts - Axis index (default `-1`) or {@link Filter1DOptions}.
 * @param mode - Boundary mode (default `'reflect'`).
 * @param cval - Fill value for `'constant'` / `'grid-constant'` modes (default `0`).
 * @param origin - Kernel center offset (default `0`).
 */
export function correlate1d(
  input: NdImageInput,
  weights: readonly number[] | Float64Array,
  axisOrOpts?: number | Filter1DOptions,
  mode?: BoundaryMode,
  cval?: number,
  origin?: number
): NestedNumericArray {
  const buf = toNdBuffer('correlate1d', input);
  const wBuf = toNdBuffer('correlate1d', weights);
  if (wBuf.shape.length !== 1 || wBuf.data.length === 0) {
    throw new RangeError('correlate1d: weights must be a non-empty 1-D numeric sequence');
  }
  const cfg = resolveFilter1DArgs('correlate1d', axisOrOpts, mode, cval, origin);
  const res = correlate1dBuffer(buf, wBuf.data, cfg.axis, cfg.mode, cfg.cval, cfg.origin);
  return fromNdBuffer(res.data, res.shape);
}

/**
 * 1-D convolution along the given axis (`scipy.ndimage.convolve1d`).
 *
 * Reverses `weights` and adjusts `origin` to match SciPy 1.18.1 exact parity
 * for both odd and even kernel lengths across all boundary modes.
 *
 * @param input - Input N-D array or `ImageObject`.
 * @param weights - 1-D convolution kernel weights.
 * @param axisOrOpts - Axis index (default `-1`) or {@link Filter1DOptions}.
 * @param mode - Boundary mode (default `'reflect'`).
 * @param cval - Fill value for `'constant'` / `'grid-constant'` modes (default `0`).
 * @param origin - Kernel center offset (default `0`).
 */
export function convolve1d(
  input: NdImageInput,
  weights: readonly number[] | Float64Array,
  axisOrOpts?: number | Filter1DOptions,
  mode?: BoundaryMode,
  cval?: number,
  origin?: number
): NestedNumericArray {
  const buf = toNdBuffer('convolve1d', input);
  const wBuf = toNdBuffer('convolve1d', weights);
  if (wBuf.shape.length !== 1 || wBuf.data.length === 0) {
    throw new RangeError('convolve1d: weights must be a non-empty 1-D numeric sequence');
  }
  const cfg = resolveFilter1DArgs('convolve1d', axisOrOpts, mode, cval, origin);
  const wLen = wBuf.data.length;
  checkOrigin('convolve1d', cfg.origin, wLen);
  const reversed = new Float64Array(wLen);
  for (let i = 0; i < wLen; i++) reversed[i] = wBuf.data[wLen - 1 - i];
  let originCorr = -cfg.origin;
  if (wLen % 2 === 0) originCorr -= 1;
  const res = correlate1dBuffer(buf, reversed, cfg.axis, cfg.mode, cfg.cval, originCorr);
  return fromNdBuffer(res.data, res.shape);
}

/**
 * 1-D generic filter along an axis (`scipy.ndimage.generic_filter1d`).
 *
 * Extracts each padded 1-D line of length `axisLen + filterSize - 1` and invokes
 * `fn(inputLine, outputLine)`. Accepts either in-place mutation of `outputLine`
 * (SciPy convention) or a returned numeric array of length `axisLen`.
 *
 * @param input - Input N-D array or `ImageObject`.
 * @param fn - Callback `(inputLine, outputLine) => void | number[] | Float64Array`.
 * @param filterSize - Positive integer window length.
 * @param axisOrOpts - Axis index (default `-1`) or {@link Filter1DOptions}.
 * @param mode - Boundary mode (default `'reflect'`).
 * @param cval - Constant fill value (default `0`).
 * @param origin - Origin offset (default `0`).
 */
export function generic_filter1d(
  input: NdImageInput,
  fn: Filter1DCallback,
  filterSize: number,
  axisOrOpts?: number | Filter1DOptions,
  mode?: BoundaryMode,
  cval?: number,
  origin?: number
): NestedNumericArray {
  if (typeof fn !== 'function') {
    throw new TypeError('generic_filter1d: fn must be a function');
  }
  if (typeof filterSize !== 'number' || !Number.isInteger(filterSize) || filterSize < 1) {
    throw new RangeError('generic_filter1d: filterSize must be a positive integer');
  }
  const buf = toNdBuffer('generic_filter1d', input);
  const cfg = resolveFilter1DArgs('generic_filter1d', axisOrOpts, mode, cval, origin);
  const ndim = buf.shape.length;
  const ax = normalizeNdAxis('generic_filter1d', cfg.axis, ndim);
  const orig = checkOrigin('generic_filter1d', cfg.origin, filterSize);
  const size1 = Math.floor(filterSize / 2) + orig;
  const axisLen = buf.shape[ax];
  const axisStride = buf.strides[ax];
  const out = new Float64Array(buf.data.length);
  if (buf.data.length === 0 || axisLen === 0) {
    return fromNdBuffer(out, buf.shape);
  }

  let outerCount = 1;
  for (let d = 0; d < ax; d++) outerCount *= buf.shape[d];
  const innerCount = axisStride;
  const outerStep = axisLen * axisStride;

  const lineIn = new Float64Array(axisLen + filterSize - 1);
  const lineOut = new Float64Array(axisLen);

  for (let outer = 0; outer < outerCount; outer++) {
    const outerBase = outer * outerStep;
    for (let inner = 0; inner < innerCount; inner++) {
      const base = outerBase + inner;
      for (let k = 0; k < lineIn.length; k++) {
        const src = padIndex(k - size1, axisLen, cfg.mode);
        lineIn[k] = src === -1 ? cfg.cval : buf.data[base + src * axisStride];
      }
      lineOut.fill(0);
      const ret = fn(lineIn, lineOut);
      if (ret !== undefined && ret !== null) {
        if (ret.length !== axisLen) {
          throw new RangeError(
            `generic_filter1d: callback return length (${ret.length}) must match axis length (${axisLen})`
          );
        }
        for (let i = 0; i < axisLen; i++) out[base + i * axisStride] = ret[i];
      } else {
        for (let i = 0; i < axisLen; i++) out[base + i * axisStride] = lineOut[i];
      }
    }
  }
  return fromNdBuffer(out, buf.shape);
}

interface FootprintSpec {
  offsets: number[][];
  structValues: Float64Array | null;
}

function buildFootprintSpec(
  name: string,
  ndim: number,
  size: number | readonly number[] | undefined,
  footprint: NestedNumericArray | undefined,
  structure: NestedNumericArray | undefined,
  origin: number | readonly number[] | undefined
): FootprintSpec {
  let maskShape: number[];
  let maskData: Float64Array | null = null;
  let structValues: Float64Array | null = null;

  if (structure !== undefined) {
    const sBuf = toNdBuffer(name, structure);
    if (sBuf.shape.length !== ndim) {
      throw new RangeError(
        `${name}: structure ndim (${sBuf.shape.length}) must match input ndim (${ndim})`
      );
    }
    maskShape = sBuf.shape;
    if (footprint !== undefined) {
      const fBuf = toNdBuffer(name, footprint);
      if (fBuf.shape.length !== ndim || fBuf.shape.some((v, d) => v !== maskShape[d])) {
        throw new RangeError(`${name}: footprint shape must match structure shape`);
      }
      maskData = fBuf.data;
    }
    structValues = sBuf.data;
  } else if (footprint !== undefined) {
    const fBuf = toNdBuffer(name, footprint);
    if (fBuf.shape.length !== ndim) {
      throw new RangeError(
        `${name}: footprint ndim (${fBuf.shape.length}) must match input ndim (${ndim})`
      );
    }
    maskShape = fBuf.shape;
    maskData = fBuf.data;
  } else {
    const rawSize = size ?? 3;
    if (typeof rawSize === 'number') {
      if (!Number.isInteger(rawSize) || rawSize < 1) {
        throw new RangeError(`${name}: size must be a positive integer`);
      }
      maskShape = new Array<number>(ndim).fill(rawSize);
    } else if (Array.isArray(rawSize)) {
      if (rawSize.length !== ndim) {
        throw new RangeError(`${name}: size length (${rawSize.length}) must match ndim (${ndim})`);
      }
      maskShape = rawSize.map((v) => {
        if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) {
          throw new RangeError(`${name}: size entries must be positive integers`);
        }
        return v;
      });
    } else {
      throw new TypeError(`${name}: size must be an integer or integer array`);
    }
  }

  let origins: number[];
  if (origin === undefined) {
    origins = new Array<number>(ndim).fill(0);
  } else if (typeof origin === 'number') {
    origins = maskShape.map((dim) => checkOrigin(name, origin, dim));
  } else if (Array.isArray(origin)) {
    if (origin.length !== ndim) {
      throw new RangeError(`${name}: origin length (${origin.length}) must match ndim (${ndim})`);
    }
    origins = origin.map((o, d) => checkOrigin(name, o, maskShape[d]));
  } else {
    throw new TypeError(`${name}: origin must be an integer or integer array`);
  }

  const centers = maskShape.map((dim, d) => Math.floor(dim / 2) + origins[d]);
  let totalMask = 1;
  for (let d = 0; d < ndim; d++) totalMask *= maskShape[d];

  const offsets: number[][] = [];
  const keptStruct: number[] = [];
  for (let idx = 0; idx < totalMask; idx++) {
    if (maskData !== null && maskData[idx] === 0) continue;
    const coords = offsetToCoords(idx, maskShape);
    const rel = new Array<number>(ndim);
    for (let d = 0; d < ndim; d++) rel[d] = coords[d] - centers[d];
    offsets.push(rel);
    if (structValues !== null) keptStruct.push(structValues[idx]);
  }
  if (offsets.length === 0) {
    throw new RangeError(`${name}: footprint must contain at least one non-zero element`);
  }
  return {
    offsets,
    structValues: structValues !== null ? Float64Array.from(keptStruct) : null,
  };
}

function isGenericFilterOptions(
  x: number | readonly number[] | GenericFilterOptions | undefined
): x is GenericFilterOptions {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/**
 * Multi-dimensional generic filter (`scipy.ndimage.generic_filter`).
 *
 * Applies `fn(window)` to the flattened neighborhood gathered around every
 * element using either a box `size` or an explicit N-D `footprint`.
 *
 * @param input - Input N-D array or `ImageObject`.
 * @param fn - Reduction function mapping a window `Float64Array` to a scalar number.
 * @param sizeOrOpts - Box size (number or per-axis tuple) or {@link GenericFilterOptions}.
 * @param opts - Optional {@link GenericFilterOptions} when `sizeOrOpts` is a size.
 */
export function generic_filter(
  input: NdImageInput,
  fn: (window: Float64Array) => number,
  sizeOrOpts?: number | readonly number[] | GenericFilterOptions,
  opts?: GenericFilterOptions
): NestedNumericArray {
  if (typeof fn !== 'function') {
    throw new TypeError('generic_filter: fn must be a function');
  }
  const buf = toNdBuffer('generic_filter', input);
  const ndim = buf.shape.length;
  const cfg: GenericFilterOptions = isGenericFilterOptions(sizeOrOpts)
    ? sizeOrOpts
    : { ...(opts ?? {}), ...(sizeOrOpts !== undefined ? { size: sizeOrOpts } : {}) };

  const mode = assertBoundaryMode('generic_filter', cfg.mode);
  const cval = cfg.cval ?? 0;
  const spec = buildFootprintSpec(
    'generic_filter',
    ndim,
    cfg.size,
    cfg.footprint,
    undefined,
    cfg.origin
  );

  const total = buf.data.length;
  const out = new Float64Array(total);
  const win = new Float64Array(spec.offsets.length);
  const nOff = spec.offsets.length;

  for (let idx = 0; idx < total; idx++) {
    const coords = offsetToCoords(idx, buf.shape);
    for (let k = 0; k < nOff; k++) {
      const rel = spec.offsets[k];
      let flat = 0;
      let oob = false;
      for (let d = 0; d < ndim; d++) {
        const p = padIndex(coords[d] + rel[d], buf.shape[d], mode);
        if (p === -1) {
          oob = true;
          break;
        }
        flat += p * buf.strides[d];
      }
      win[k] = oob ? cval : buf.data[flat];
    }
    out[idx] = fn(win);
  }
  return fromNdBuffer(out, buf.shape);
}

/** Internal grayscale dilation or erosion on {@link NdBuffer}. */
function greyMorphBuffer(
  buf: NdBuffer,
  spec: FootprintSpec,
  isDilation: boolean,
  mode: BoundaryMode,
  cval: number
): NdBuffer {
  const ndim = buf.shape.length;
  const total = buf.data.length;
  const out = new Float64Array(total);
  const nOff = spec.offsets.length;
  const st = spec.structValues;
  const sign = isDilation ? -1 : 1;

  for (let idx = 0; idx < total; idx++) {
    const coords = offsetToCoords(idx, buf.shape);
    let best = isDilation ? -Infinity : Infinity;
    for (let k = 0; k < nOff; k++) {
      const rel = spec.offsets[k];
      let flat = 0;
      let oob = false;
      for (let d = 0; d < ndim; d++) {
        const p = padIndex(coords[d] + sign * rel[d], buf.shape[d], mode);
        if (p === -1) {
          oob = true;
          break;
        }
        flat += p * buf.strides[d];
      }
      const base = oob ? cval : buf.data[flat];
      const val = st !== null ? (isDilation ? base + st[k] : base - st[k]) : base;
      if (Number.isNaN(val)) {
        best = NaN;
        break;
      }
      if (isDilation ? val > best : val < best) best = val;
    }
    out[idx] = best;
  }
  return { data: out, shape: buf.shape.slice(), strides: buf.strides.slice() };
}

/**
 * Multi-dimensional grayscale black top-hat filter (`scipy.ndimage.black_tophat`).
 *
 * Defined as the morphological closing of `input` minus `input`:
 * `black_tophat(x) = grey_erosion(grey_dilation(x)) − x`. Highlights dark
 * structures smaller than the structuring element on a bright background.
 *
 * @param input - Input N-D array or `ImageObject`.
 * @param sizeOrOpts - Box size (default `3`) or {@link GenericFilterOptions}.
 * @param opts - Optional {@link GenericFilterOptions}.
 */
export function black_tophat(
  input: NdImageInput,
  sizeOrOpts?: number | readonly number[] | GenericFilterOptions,
  opts?: GenericFilterOptions
): NestedNumericArray {
  const buf = toNdBuffer('black_tophat', input);
  const ndim = buf.shape.length;
  const cfg: GenericFilterOptions = isGenericFilterOptions(sizeOrOpts)
    ? sizeOrOpts
    : { ...(opts ?? {}), ...(sizeOrOpts !== undefined ? { size: sizeOrOpts } : {}) };

  const mode = assertBoundaryMode('black_tophat', cfg.mode);
  const cval = cfg.cval ?? 0;
  const spec = buildFootprintSpec(
    'black_tophat',
    ndim,
    cfg.size,
    cfg.footprint,
    cfg.structure,
    cfg.origin
  );

  const dilated = greyMorphBuffer(buf, spec, true, mode, cval);
  const closed = greyMorphBuffer(dilated, spec, false, mode, cval);
  const out = new Float64Array(buf.data.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = closed.data[i] - buf.data[i];
  }
  return fromNdBuffer(out, buf.shape);
}

/**
 * Multi-dimensional gradient magnitude using a supplied 1-D first-derivative
 * operator (`scipy.ndimage.generic_gradient_magnitude`).
 *
 * Computes `sqrt(Σ_axis derivative(input, axis, mode, cval)²)` across all axes.
 *
 * @param input - Input N-D array or `ImageObject`.
 * @param derivative - Callback `(input, axis, mode, cval) => NestedNumericArray`.
 * @param modeOrOpts - Boundary mode (default `'reflect'`) or {@link GenericDiffOptions}.
 * @param cval - Fill value for constant mode (default `0`).
 */
export function generic_gradient_magnitude(
  input: NdImageInput,
  derivative: AxisDerivativeCallback,
  modeOrOpts?: BoundaryMode | GenericDiffOptions,
  cval?: number
): NestedNumericArray {
  if (typeof derivative !== 'function') {
    throw new TypeError('generic_gradient_magnitude: derivative must be a function');
  }
  const buf = toNdBuffer('generic_gradient_magnitude', input);
  const ndim = buf.shape.length;
  const mode =
    typeof modeOrOpts === 'object' && modeOrOpts !== null
      ? assertBoundaryMode('generic_gradient_magnitude', modeOrOpts.mode)
      : assertBoundaryMode('generic_gradient_magnitude', modeOrOpts);
  const fill =
    typeof modeOrOpts === 'object' && modeOrOpts !== null ? (modeOrOpts.cval ?? 0) : (cval ?? 0);
  const rawInput = fromNdBuffer(buf.data, buf.shape);
  const sumSq = new Float64Array(buf.data.length);
  for (let axis = 0; axis < ndim; axis++) {
    const dBuf = toNdBuffer('generic_gradient_magnitude', derivative(rawInput, axis, mode, fill));
    if (dBuf.data.length !== sumSq.length) {
      throw new RangeError('generic_gradient_magnitude: derivative output shape mismatch');
    }
    for (let i = 0; i < sumSq.length; i++) {
      const v = dBuf.data[i];
      sumSq[i] += v * v;
    }
  }
  for (let i = 0; i < sumSq.length; i++) sumSq[i] = Math.sqrt(sumSq[i]);
  return fromNdBuffer(sumSq, buf.shape);
}

/**
 * Multi-dimensional Laplace filter using a supplied 1-D second-derivative
 * operator (`scipy.ndimage.generic_laplace`).
 *
 * Computes `Σ_axis derivative2(input, axis, mode, cval)` across all axes.
 *
 * @param input - Input N-D array or `ImageObject`.
 * @param derivative2 - Callback `(input, axis, mode, cval) => NestedNumericArray`.
 * @param modeOrOpts - Boundary mode (default `'reflect'`) or {@link GenericDiffOptions}.
 * @param cval - Fill value for constant mode (default `0`).
 */
export function generic_laplace(
  input: NdImageInput,
  derivative2: AxisDerivativeCallback,
  modeOrOpts?: BoundaryMode | GenericDiffOptions,
  cval?: number
): NestedNumericArray {
  if (typeof derivative2 !== 'function') {
    throw new TypeError('generic_laplace: derivative2 must be a function');
  }
  const buf = toNdBuffer('generic_laplace', input);
  const ndim = buf.shape.length;
  const mode =
    typeof modeOrOpts === 'object' && modeOrOpts !== null
      ? assertBoundaryMode('generic_laplace', modeOrOpts.mode)
      : assertBoundaryMode('generic_laplace', modeOrOpts);
  const fill =
    typeof modeOrOpts === 'object' && modeOrOpts !== null ? (modeOrOpts.cval ?? 0) : (cval ?? 0);
  const rawInput = fromNdBuffer(buf.data, buf.shape);
  const acc = new Float64Array(buf.data.length);
  for (let axis = 0; axis < ndim; axis++) {
    const dBuf = toNdBuffer('generic_laplace', derivative2(rawInput, axis, mode, fill));
    if (dBuf.data.length !== acc.length) {
      throw new RangeError('generic_laplace: derivative2 output shape mismatch');
    }
    for (let i = 0; i < acc.length; i++) acc[i] += dBuf.data[i];
  }
  return fromNdBuffer(acc, buf.shape);
}

function resolveSigmas(name: string, sigma: number | readonly number[], ndim: number): number[] {
  if (typeof sigma === 'number') {
    if (!Number.isFinite(sigma) || !(sigma > 0)) {
      throw new RangeError(`${name}: sigma must be a finite positive number`);
    }
    return new Array<number>(ndim).fill(sigma);
  }
  if (Array.isArray(sigma)) {
    if (sigma.length !== ndim) {
      throw new RangeError(`${name}: sigma length (${sigma.length}) must match ndim (${ndim})`);
    }
    return sigma.map((s) => {
      if (typeof s !== 'number' || !Number.isFinite(s) || !(s > 0)) {
        throw new RangeError(`${name}: sigma entries must be finite positive numbers`);
      }
      return s;
    });
  }
  throw new TypeError(`${name}: sigma must be a positive number or array of numbers`);
}

function gaussianPartialDerivativeBuffer(
  buf: NdBuffer,
  sigmas: readonly number[],
  derivAxis: number,
  derivOrder: number,
  mode: BoundaryMode,
  cval: number,
  truncate: number
): NdBuffer {
  let cur = buf;
  const ndim = buf.shape.length;
  for (let ax = 0; ax < ndim; ax++) {
    const order = ax === derivAxis ? derivOrder : 0;
    const sigma = sigmas[ax];
    const radius = Math.floor(truncate * sigma + 0.5);
    const kernel = gaussianKernel1d(sigma, order, radius);
    cur = correlate1dBuffer(cur, kernel, ax, mode, cval, 0);
  }
  return cur;
}

/**
 * Multi-dimensional gradient magnitude using Gaussian first derivatives
 * (`scipy.ndimage.gaussian_gradient_magnitude`).
 *
 * @param input - Input N-D array or `ImageObject`.
 * @param sigma - Standard deviation(s) of the Gaussian kernel (scalar or per-axis).
 * @param modeOrOpts - Boundary mode (default `'reflect'`) or {@link GaussianFilterOptions}.
 * @param cval - Fill value for constant mode (default `0`).
 * @param truncate - Kernel truncation radius in sigmas (default `4.0`).
 */
export function gaussian_gradient_magnitude(
  input: NdImageInput,
  sigma: number | readonly number[],
  modeOrOpts?: BoundaryMode | GaussianFilterOptions,
  cval?: number,
  truncate?: number
): NestedNumericArray {
  const buf = toNdBuffer('gaussian_gradient_magnitude', input);
  const ndim = buf.shape.length;
  const sigmas = resolveSigmas('gaussian_gradient_magnitude', sigma, ndim);
  const isObj = typeof modeOrOpts === 'object' && modeOrOpts !== null;
  const mode = assertBoundaryMode(
    'gaussian_gradient_magnitude',
    isObj ? modeOrOpts.mode : modeOrOpts
  );
  const fill = isObj ? (modeOrOpts.cval ?? 0) : (cval ?? 0);
  const trunc = isObj ? (modeOrOpts.truncate ?? 4.0) : (truncate ?? 4.0);
  if (typeof trunc !== 'number' || !Number.isFinite(trunc) || !(trunc > 0)) {
    throw new RangeError('gaussian_gradient_magnitude: truncate must be a finite positive number');
  }

  const sumSq = new Float64Array(buf.data.length);
  for (let axis = 0; axis < ndim; axis++) {
    const part = gaussianPartialDerivativeBuffer(buf, sigmas, axis, 1, mode, fill, trunc);
    for (let i = 0; i < sumSq.length; i++) {
      const v = part.data[i];
      sumSq[i] += v * v;
    }
  }
  for (let i = 0; i < sumSq.length; i++) sumSq[i] = Math.sqrt(sumSq[i]);
  return fromNdBuffer(sumSq, buf.shape);
}

/**
 * Multi-dimensional Laplacian-of-Gaussian filter (`scipy.ndimage.gaussian_laplace`).
 *
 * @param input - Input N-D array or `ImageObject`.
 * @param sigma - Standard deviation(s) of the Gaussian kernel (scalar or per-axis).
 * @param modeOrOpts - Boundary mode (default `'reflect'`) or {@link GaussianFilterOptions}.
 * @param cval - Fill value for constant mode (default `0`).
 * @param truncate - Kernel truncation radius in sigmas (default `4.0`).
 */
export function gaussian_laplace(
  input: NdImageInput,
  sigma: number | readonly number[],
  modeOrOpts?: BoundaryMode | GaussianFilterOptions,
  cval?: number,
  truncate?: number
): NestedNumericArray {
  const buf = toNdBuffer('gaussian_laplace', input);
  const ndim = buf.shape.length;
  const sigmas = resolveSigmas('gaussian_laplace', sigma, ndim);
  const isObj = typeof modeOrOpts === 'object' && modeOrOpts !== null;
  const mode = assertBoundaryMode('gaussian_laplace', isObj ? modeOrOpts.mode : modeOrOpts);
  const fill = isObj ? (modeOrOpts.cval ?? 0) : (cval ?? 0);
  const trunc = isObj ? (modeOrOpts.truncate ?? 4.0) : (truncate ?? 4.0);
  if (typeof trunc !== 'number' || !Number.isFinite(trunc) || !(trunc > 0)) {
    throw new RangeError('gaussian_laplace: truncate must be a finite positive number');
  }

  const acc = new Float64Array(buf.data.length);
  for (let axis = 0; axis < ndim; axis++) {
    const part = gaussianPartialDerivativeBuffer(buf, sigmas, axis, 2, mode, fill, trunc);
    for (let i = 0; i < acc.length; i++) acc[i] += part.data[i];
  }
  return fromNdBuffer(acc, buf.shape);
}

/**
 * Minimum, maximum, and their first N-D positions in an array, optionally
 * partitioned by region `labels` (`scipy.ndimage.extrema`).
 *
 * @param input - Input N-D array or `ImageObject`.
 * @param labels - Optional same-shape integer label array.
 * @param index - Label value or list of label values to measure.
 */
export function extrema(
  input: NdImageInput,
  labels?: NestedNumericArray | null,
  index?: number | null
): ExtremaSingleResult;
/**
 * Minimum, maximum, and positions per label in `index` (`scipy.ndimage.extrema`).
 */
export function extrema(
  input: NdImageInput,
  labels: NestedNumericArray,
  index: readonly number[]
): ExtremaMultiResult;
/**
 * Minimum, maximum, and positions in an N-D array (`scipy.ndimage.extrema`).
 */
export function extrema(
  input: NdImageInput,
  labels?: NestedNumericArray | null,
  index?: number | readonly number[] | null
): ExtremaSingleResult | ExtremaMultiResult {
  const buf = toNdBuffer('extrema', input);
  if (buf.data.length === 0) {
    throw new RangeError('extrema: input array must not be empty');
  }

  let lBuf: NdBuffer | null = null;
  if (labels !== undefined && labels !== null) {
    lBuf = toNdBuffer('extrema', labels);
    if (lBuf.shape.length !== buf.shape.length || lBuf.shape.some((v, d) => v !== buf.shape[d])) {
      throw new RangeError('extrema: labels shape must match input shape');
    }
  }

  const computeOne = (predicate: (i: number) => boolean): ExtremaSingleResult => {
    let minVal = Infinity;
    let maxVal = -Infinity;
    let minIdx = -1;
    let maxIdx = -1;
    for (let i = 0; i < buf.data.length; i++) {
      if (!predicate(i)) continue;
      const v = buf.data[i];
      if (minIdx === -1) {
        minVal = v;
        maxVal = v;
        minIdx = i;
        maxIdx = i;
      } else {
        if (v < minVal) {
          minVal = v;
          minIdx = i;
        }
        if (v > maxVal) {
          maxVal = v;
          maxIdx = i;
        }
      }
    }
    if (minIdx === -1) {
      return { min: NaN, max: NaN, minPos: [], maxPos: [] };
    }
    return {
      min: minVal,
      max: maxVal,
      minPos: offsetToCoords(minIdx, buf.shape),
      maxPos: offsetToCoords(maxIdx, buf.shape),
    };
  };

  if (lBuf === null) {
    return computeOne(() => true);
  }
  const lData = lBuf.data;
  if (index === undefined || index === null) {
    return computeOne((i) => lData[i] !== 0);
  }
  if (typeof index === 'number') {
    return computeOne((i) => lData[i] === index);
  }
  if (!Array.isArray(index)) {
    throw new TypeError('extrema: index must be a number or array of numbers');
  }
  const mins: number[] = [];
  const maxs: number[] = [];
  const minPos: number[][] = [];
  const maxPos: number[][] = [];
  for (let k = 0; k < index.length; k++) {
    const target = index[k];
    const res = computeOne((i) => lData[i] === target);
    mins.push(res.min);
    maxs.push(res.max);
    minPos.push(res.minPos);
    maxPos.push(res.maxPos);
  }
  return { min: mins, max: maxs, minPos, maxPos };
}

/**
 * Labeled N-D intensity histogram (`scipy.ndimage.histogram`).
 *
 * Named `ndimageHistogram` to avoid colliding with the flat 1-D statistics
 * `histogram(data, bins)` export. Computes integer counts in `bins` equal-width
 * bins spanning `[min, max]` (with `max` included in the final bin).
 *
 * @param input - Input N-D array or `ImageObject`.
 * @param min - Minimum value of the histogram range.
 * @param max - Maximum value of the histogram range (`max > min`).
 * @param bins - Positive integer number of bins.
 * @param labels - Optional same-shape region label array.
 * @param index - Optional single label or array of labels to histogram.
 */
export function ndimageHistogram(
  input: NdImageInput,
  min: number,
  max: number,
  bins: number,
  labels?: NestedNumericArray | null,
  index?: number | null
): number[];
/**
 * Labeled N-D intensity histograms for multiple label indices (`scipy.ndimage.histogram`).
 */
export function ndimageHistogram(
  input: NdImageInput,
  min: number,
  max: number,
  bins: number,
  labels: NestedNumericArray,
  index: readonly number[]
): number[][];
/**
 * Labeled N-D intensity histogram (`scipy.ndimage.histogram`).
 */
export function ndimageHistogram(
  input: NdImageInput,
  min: number,
  max: number,
  bins: number,
  labels?: NestedNumericArray | null,
  index?: number | readonly number[] | null
): number[] | number[][] {
  const buf = toNdBuffer('ndimageHistogram', input);
  if (
    typeof min !== 'number' ||
    typeof max !== 'number' ||
    !Number.isFinite(min) ||
    !Number.isFinite(max)
  ) {
    throw new TypeError('ndimageHistogram: min and max must be finite numbers');
  }
  if (!(max > min)) {
    throw new RangeError('ndimageHistogram: max must be strictly greater than min');
  }
  if (typeof bins !== 'number' || !Number.isInteger(bins) || bins < 1) {
    throw new RangeError('ndimageHistogram: bins must be a positive integer');
  }

  let lBuf: NdBuffer | null = null;
  if (labels !== undefined && labels !== null) {
    lBuf = toNdBuffer('ndimageHistogram', labels);
    if (lBuf.shape.length !== buf.shape.length || lBuf.shape.some((v, d) => v !== buf.shape[d])) {
      throw new RangeError('ndimageHistogram: labels shape must match input shape');
    }
  }

  const scale = bins / (max - min);
  const histOne = (predicate: (i: number) => boolean): number[] => {
    const counts = new Array<number>(bins).fill(0);
    for (let i = 0; i < buf.data.length; i++) {
      if (!predicate(i)) continue;
      const v = buf.data[i];
      if (!(v >= min && v <= max)) continue;
      let b = Math.floor((v - min) * scale);
      if (b >= bins) b = bins - 1;
      counts[b]++;
    }
    return counts;
  };

  if (lBuf === null) return histOne(() => true);
  const lData = lBuf.data;
  if (index === undefined || index === null) return histOne((i) => lData[i] !== 0);
  if (typeof index === 'number') return histOne((i) => lData[i] === index);
  if (!Array.isArray(index)) {
    throw new TypeError('ndimageHistogram: index must be a number or array of numbers');
  }
  return index.map((target) => histOne((i) => lData[i] === target));
}
