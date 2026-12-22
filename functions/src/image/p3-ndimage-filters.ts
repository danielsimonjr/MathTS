/**
 * SciPy `scipy.ndimage`-compatible N-D filtering, morphological structure
 * iteration, top-hat filtering, and labeled array reductions (`#1673`).
 */

import {
  imgP3AssertBoundaryMode,
  imgP3AssertFiniteNumber,
  imgP3AssertImage2D,
  imgP3AssertPositiveInt,
  imgP3AssertVectorizedMode,
  imgP3BuildBoolND,
  imgP3BuildND,
  imgP3BuildOffsetSpec,
  imgP3ComputeStrides,
  imgP3Correlate1DND,
  imgP3GreyMorphND,
  imgP3NormalizeAxes,
  imgP3NormalizeAxis,
  imgP3NormalizeSequence,
  imgP3ParseBoolND,
  imgP3ParseND,
  imgP3SampleIndex,
  type ImgP3AxisFilterOptions,
  type ImgP3BoolNDArray,
  type ImgP3FilterOptions,
  type ImgP3MutBoolNDArray,
  type ImgP3MutNDArray,
  type ImgP3NDArray,
  type ImgP3PrewittOptions,
  type ImgP3RankFilterOptions,
  type ImgP3TophatOptions,
  type ImgP3VectorizedFilterOptions,
} from './p3-core.js';

/** Flat N-D binary dilation used internally by {@link iterateStructure}. */
function imgP3BinaryDilateOnce(
  src: Uint8Array,
  shape: readonly number[],
  strides: readonly number[],
  structData: Uint8Array,
  structShape: readonly number[],
  structStrides: readonly number[]
): Uint8Array {
  const ndim = shape.length;
  const total = src.length;
  const out = new Uint8Array(total);
  const offsets: number[][] = [];
  for (let flat = 0; flat < structData.length; flat += 1) {
    if ((structData[flat] ?? 0) === 0) continue;
    const off = new Array<number>(ndim);
    let rem = flat;
    for (let d = 0; d < ndim; d += 1) {
      const st = structStrides[d] ?? 1;
      const coord = Math.floor(rem / st);
      rem %= st;
      const center = Math.floor((structShape[d] ?? 1) / 2);
      off[d] = coord - center;
    }
    offsets.push(off);
  }
  const coords = new Array<number>(ndim);
  for (let idx = 0; idx < total; idx += 1) {
    let rem = idx;
    for (let d = 0; d < ndim; d += 1) {
      const st = strides[d] ?? 1;
      coords[d] = Math.floor(rem / st);
      rem %= st;
    }
    let hit = 0;
    for (let k = 0; k < offsets.length; k += 1) {
      const off = offsets[k] ?? [];
      let valid = true;
      let flatSrc = 0;
      for (let d = 0; d < ndim; d += 1) {
        const c = (coords[d] ?? 0) - (off[d] ?? 0);
        if (c < 0 || c >= (shape[d] ?? 0)) {
          valid = false;
          break;
        }
        flatSrc += c * (strides[d] ?? 1);
      }
      if (valid && (src[flatSrc] ?? 0) !== 0) {
        hit = 1;
        break;
      }
    }
    out[idx] = hit;
  }
  return out;
}

/**
 * Dilate a binary structuring element by itself `iterations - 1` times,
 * matching `scipy.ndimage.iterate_structure`.
 *
 * @param structure - Binary or numeric N-D structuring element.
 * @param iterations - Number of iterations (`>= 1`). Values `< 2` return a boolean copy.
 * @returns The iterated boolean N-D structuring element.
 * @throws TypeError if `structure` is invalid or `iterations` is not an integer.
 * @throws RangeError if `iterations < 1`.
 *
 * @example
 * ```ts
 * const cross = [[false, true, false], [true, true, true], [false, true, false]];
 * const dilated = iterateStructure(cross, 2);
 * ```
 */
export function iterateStructure(
  structure: ImgP3BoolNDArray | ImgP3NDArray,
  iterations: number
): ImgP3MutBoolNDArray;
/**
 * Dilate a binary structuring element by itself `iterations - 1` times and scale `origin`,
 * matching `scipy.ndimage.iterate_structure(structure, iterations, origin)`.
 *
 * @param structure - Binary or numeric N-D structuring element.
 * @param iterations - Number of iterations (`>= 1`).
 * @param origin - Scalar or per-axis origin shift to scale by `iterations`.
 * @returns A `[structure, scaledOrigin]` tuple.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `iterations < 1` or `origin` length mismatches `structure` dimensions.
 *
 * @example
 * ```ts
 * const cross = [[false, true, false], [true, true, true], [false, true, false]];
 * const [dilated, newOrigin] = iterateStructure(cross, 2, 0);
 * ```
 */
export function iterateStructure(
  structure: ImgP3BoolNDArray | ImgP3NDArray,
  iterations: number,
  origin: number | readonly number[]
): [ImgP3MutBoolNDArray, number[]];
export function iterateStructure(
  structure: ImgP3BoolNDArray | ImgP3NDArray,
  iterations: number,
  origin?: number | readonly number[]
): ImgP3MutBoolNDArray | [ImgP3MutBoolNDArray, number[]] {
  const iters = imgP3AssertPositiveInt(iterations, 'iterations');
  const parsed = imgP3ParseBoolND(structure, 'structure');
  const ndim = parsed.shape.length;

  let outData: Uint8Array;
  let outShape: number[];

  if (iters < 2) {
    outData = new Uint8Array(parsed.data);
    outShape = [...parsed.shape];
  } else {
    const ni = iters - 1;
    outShape = parsed.shape.map((dim) => dim + ni * (dim - 1));
    const outStrides = imgP3ComputeStrides(outShape);
    const total = outShape.reduce((acc, d) => acc * d, 1);
    let cur: Uint8Array = new Uint8Array(total);
    const pos = parsed.shape.map((dim) => ni * Math.floor(dim / 2));

    // Place initial structure into center slice.
    const coords = new Array<number>(ndim);
    for (let flat = 0; flat < parsed.data.length; flat += 1) {
      if ((parsed.data[flat] ?? 0) === 0) continue;
      let rem = flat;
      let dstFlat = 0;
      for (let d = 0; d < ndim; d += 1) {
        const st = parsed.strides[d] ?? 1;
        coords[d] = Math.floor(rem / st);
        rem %= st;
        dstFlat += ((pos[d] ?? 0) + (coords[d] ?? 0)) * (outStrides[d] ?? 1);
      }
      cur[dstFlat] = 1;
    }

    for (let step = 0; step < ni; step += 1) {
      cur = imgP3BinaryDilateOnce(
        cur,
        outShape,
        outStrides,
        parsed.data,
        parsed.shape,
        parsed.strides
      );
    }
    outData = cur;
  }

  const built = imgP3BuildBoolND(outData, outShape);
  if (origin === undefined) {
    return built;
  }
  const normOrigin = imgP3NormalizeSequence(origin, ndim, 'origin').map((v) => {
    if (!Number.isInteger(v)) {
      throw new TypeError('origin entries must be integers');
    }
    return iters * v;
  });
  return [built, normOrigin];
}

/**
 * Compute the N-D discrete Laplace filter by summing second central differences
 * `[1, -2, 1]` along each selected axis, matching `scipy.ndimage.laplace`.
 *
 * Named `ndLaplace` to avoid clashing with the symbolic CAS `laplace` transform.
 *
 * @param input - Input N-D numeric array.
 * @param options - Optional boundary mode (`'reflect'`), `cval` (`0`), and `axes`.
 * @returns The filtered N-D numeric array with the same shape as `input`.
 * @throws TypeError if `input` or options have invalid types.
 * @throws RangeError if `input` is ragged/non-finite or `mode`/`axes` are invalid.
 *
 * @example
 * ```ts
 * ndLaplace([[1, 2, 1], [2, 5, 2], [1, 2, 1]]);
 * ```
 */
export function ndLaplace(input: ImgP3NDArray, options: ImgP3FilterOptions = {}): ImgP3MutNDArray {
  const flat = imgP3ParseND(input, 'input');
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const axes = imgP3NormalizeAxes(options.axes, flat.shape.length);
  const out = new Float64Array(flat.data.length);
  const kernel = [1, -2, 1];
  for (let i = 0; i < axes.length; i += 1) {
    const ax = axes[i] ?? 0;
    const part = imgP3Correlate1DND(flat.data, flat.shape, flat.strides, ax, kernel, mode, cval, 0);
    for (let k = 0; k < out.length; k += 1) {
      out[k] = (out[k] ?? 0) + (part[k] ?? 0);
    }
  }
  return imgP3BuildND(out, flat.shape);
}

/**
 * Compute the Prewitt edge filter.
 *
 * By default computes the directional N-D Prewitt derivative along `axis`
 * (correlating `[-1, 0, 1]` along `axis` and `[1, 1, 1]` along all other axes),
 * matching `scipy.ndimage.prewitt`. Set `options.magnitude = true` on a 2-D
 * image to compute the Mathcad Prewitt gradient magnitude `sqrt(Gx^2 + Gy^2)`.
 *
 * @param input - Input N-D numeric array (or 2-D image when `magnitude: true`).
 * @param options - Optional `axis` (`-1`), `mode` (`'reflect'`), `cval` (`0`), and `magnitude` (`false`).
 * @returns The Prewitt-filtered array with the same shape as `input`.
 * @throws TypeError if `input` or options have invalid types.
 * @throws RangeError if `axis` or `mode` is invalid, or `magnitude: true` is used on non-2-D input.
 *
 * @example
 * ```ts
 * prewitt([[1, 2, 4, 3], [5, 1, 2, 0], [3, 6, 1, 2]]);
 * ```
 */
export function prewitt(input: ImgP3NDArray, options: ImgP3PrewittOptions = {}): ImgP3MutNDArray {
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');

  if (options.magnitude === true) {
    const { rows, cols } = imgP3AssertImage2D(input, 'input');
    const flat = imgP3ParseND(input, 'input');
    let gx = imgP3Correlate1DND(flat.data, flat.shape, flat.strides, 1, [-1, 0, 1], mode, cval, 0);
    gx = imgP3Correlate1DND(gx, flat.shape, flat.strides, 0, [1, 1, 1], mode, cval, 0);
    let gy = imgP3Correlate1DND(flat.data, flat.shape, flat.strides, 0, [-1, 0, 1], mode, cval, 0);
    gy = imgP3Correlate1DND(gy, flat.shape, flat.strides, 1, [1, 1, 1], mode, cval, 0);
    const out = new Float64Array(rows * cols);
    for (let i = 0; i < out.length; i += 1) {
      out[i] = Math.hypot(gx[i] ?? 0, gy[i] ?? 0);
    }
    return imgP3BuildND(out, flat.shape);
  }

  const flat = imgP3ParseND(input, 'input');
  const ndim = flat.shape.length;
  if (ndim === 0) {
    throw new RangeError('prewitt requires at least a 1-D array');
  }
  const axis = imgP3NormalizeAxis(options.axis ?? -1, ndim);
  let cur = imgP3Correlate1DND(
    flat.data,
    flat.shape,
    flat.strides,
    axis,
    [-1, 0, 1],
    mode,
    cval,
    0
  );
  for (let d = 0; d < ndim; d += 1) {
    if (d !== axis) {
      cur = imgP3Correlate1DND(cur, flat.shape, flat.strides, d, [1, 1, 1], mode, cval, 0);
    }
  }
  return imgP3BuildND(cur, flat.shape);
}

/**
 * Compute a 1-D uniform (boxcar moving-average) filter along `axis` with
 * configurable boundary modes, matching `scipy.ndimage.uniform_filter1d`.
 *
 * @param input - Input N-D numeric array.
 * @param size - Positive integer window length along `axis`.
 * @param options - Optional `axis` (`-1`), `mode` (`'reflect'`), `cval` (`0`), and `origin` (`0`).
 * @returns The filtered N-D numeric array with the same shape as `input`.
 * @throws TypeError if `input`, `size`, or options have invalid types.
 * @throws RangeError if `size < 1` or `axis`/`origin`/`mode` are invalid.
 *
 * @example
 * ```ts
 * uniformFilter1d([1, 2, 4, 3, 7], 3, { mode: 'reflect' });
 * ```
 */
export function uniformFilter1d(
  input: ImgP3NDArray,
  size: number,
  options: ImgP3AxisFilterOptions = {}
): ImgP3MutNDArray {
  const flat = imgP3ParseND(input, 'input');
  const win = imgP3AssertPositiveInt(size, 'size');
  const ndim = flat.shape.length;
  if (ndim === 0) {
    throw new RangeError('uniformFilter1d requires at least a 1-D array');
  }
  const axis = imgP3NormalizeAxis(options.axis ?? -1, ndim);
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const origin = options.origin ?? 0;
  if (!Number.isInteger(origin)) {
    throw new TypeError('origin must be an integer');
  }
  const weights = new Array<number>(win).fill(1 / win);
  const out = imgP3Correlate1DND(
    flat.data,
    flat.shape,
    flat.strides,
    axis,
    weights,
    mode,
    cval,
    origin
  );
  return imgP3BuildND(out, flat.shape);
}

/** Shared 1-D sliding extremum filter (`isMax = true` for maximum, `false` for minimum). */
function imgP3ExtremumFilter1d(
  input: ImgP3NDArray,
  size: number,
  isMax: boolean,
  options: ImgP3AxisFilterOptions
): ImgP3MutNDArray {
  const flat = imgP3ParseND(input, 'input');
  const win = imgP3AssertPositiveInt(size, 'size');
  const ndim = flat.shape.length;
  if (ndim === 0) {
    throw new RangeError('Filter requires at least a 1-D array');
  }
  const axis = imgP3NormalizeAxis(options.axis ?? -1, ndim);
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const origin = options.origin ?? 0;
  if (!Number.isInteger(origin)) {
    throw new TypeError('origin must be an integer');
  }
  const center = Math.floor(win / 2) + origin;
  if (center < 0 || center >= win) {
    throw new RangeError(`invalid origin ${String(origin)} for filter size ${String(win)}`);
  }

  const out = new Float64Array(flat.data.length);
  const axisLen = flat.shape[axis] ?? 0;
  if (flat.data.length === 0 || axisLen === 0) {
    return imgP3BuildND(out, flat.shape);
  }
  const axisStride = flat.strides[axis] ?? 1;
  const blockStride = axisLen * axisStride;
  const outerCount = flat.data.length / blockStride;
  const line = new Float64Array(axisLen);

  for (let outer = 0; outer < outerCount; outer += 1) {
    const outerBase = outer * blockStride;
    for (let inner = 0; inner < axisStride; inner += 1) {
      const base = outerBase + inner;
      for (let i = 0; i < axisLen; i += 1) {
        line[i] = flat.data[base + i * axisStride] ?? 0;
      }
      for (let i = 0; i < axisLen; i += 1) {
        let best = isMax ? -Infinity : Infinity;
        for (let k = 0; k < win; k += 1) {
          const idx = imgP3SampleIndex(i + k - center, axisLen, mode);
          const val = idx < 0 ? cval : (line[idx] ?? 0);
          if (isMax ? val > best : val < best) {
            best = val;
          }
        }
        out[base + i * axisStride] = best;
      }
    }
  }
  return imgP3BuildND(out, flat.shape);
}

/**
 * Compute a 1-D sliding maximum filter along `axis`, matching
 * `scipy.ndimage.maximum_filter1d`.
 *
 * @param input - Input N-D numeric array.
 * @param size - Positive integer window length along `axis`.
 * @param options - Optional `axis` (`-1`), `mode` (`'reflect'`), `cval` (`0`), and `origin` (`0`).
 * @returns The filtered N-D numeric array with the same shape as `input`.
 * @throws TypeError if `input`, `size`, or options have invalid types.
 * @throws RangeError if `size < 1` or `axis`/`origin`/`mode` are invalid.
 *
 * @example
 * ```ts
 * maximumFilter1d([1, 5, 2, 8, 3], 3);
 * ```
 */
export function maximumFilter1d(
  input: ImgP3NDArray,
  size: number,
  options: ImgP3AxisFilterOptions = {}
): ImgP3MutNDArray {
  return imgP3ExtremumFilter1d(input, size, true, options);
}

/**
 * Compute a 1-D sliding minimum filter along `axis`, matching
 * `scipy.ndimage.minimum_filter1d`.
 *
 * @param input - Input N-D numeric array.
 * @param size - Positive integer window length along `axis`.
 * @param options - Optional `axis` (`-1`), `mode` (`'reflect'`), `cval` (`0`), and `origin` (`0`).
 * @returns The filtered N-D numeric array with the same shape as `input`.
 * @throws TypeError if `input`, `size`, or options have invalid types.
 * @throws RangeError if `size < 1` or `axis`/`origin`/`mode` are invalid.
 *
 * @example
 * ```ts
 * minimumFilter1d([1, 5, 2, 8, 3], 3);
 * ```
 */
export function minimumFilter1d(
  input: ImgP3NDArray,
  size: number,
  options: ImgP3AxisFilterOptions = {}
): ImgP3MutNDArray {
  return imgP3ExtremumFilter1d(input, size, false, options);
}

/**
 * Compute a multidimensional rank filter, matching `scipy.ndimage.rank_filter`.
 *
 * Supports negative `rank` values (`rank = -1` selects the maximum element in
 * the footprint).
 *
 * @param input - Input N-D numeric array.
 * @param rank - Integer rank index in `[-filterSize, filterSize - 1]`.
 * @param options - Filter window options (`size` or `footprint`, `mode`, `cval`, `origin`, `axes`).
 * @returns The rank-filtered N-D numeric array with the same shape as `input`.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `rank` is out of bounds or neither `size` nor `footprint` is provided.
 *
 * @example
 * ```ts
 * rankFilter([[1, 2, 3], [4, 5, 6], [7, 8, 9]], -1, { size: 3 });
 * ```
 */
export function rankFilter(
  input: ImgP3NDArray,
  rank: number,
  options: ImgP3RankFilterOptions
): ImgP3MutNDArray {
  if (typeof rank !== 'number' || !Number.isInteger(rank)) {
    throw new TypeError('rank must be an integer');
  }
  const flat = imgP3ParseND(input, 'input');
  const ndim = flat.shape.length;
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const axes = imgP3NormalizeAxes(options.axes, ndim);
  const spec = imgP3BuildOffsetSpec(
    ndim,
    axes,
    options.size,
    options.footprint,
    undefined,
    options.origin,
    false
  );
  const filterSize = spec.offsets.length;
  const resolvedRank = rank < 0 ? rank + filterSize : rank;
  if (resolvedRank < 0 || resolvedRank >= filterSize) {
    throw new RangeError(
      `rank ${String(rank)} is out of range for footprint of size ${String(filterSize)}`
    );
  }

  const total = flat.data.length;
  const out = new Float64Array(total);
  if (total === 0) {
    return imgP3BuildND(out, flat.shape);
  }
  const buf = new Float64Array(filterSize);
  const coords = new Array<number>(ndim).fill(0);

  for (let idx = 0; idx < total; idx += 1) {
    let rem = idx;
    for (let d = 0; d < ndim; d += 1) {
      const st = flat.strides[d] ?? 1;
      coords[d] = Math.floor(rem / st);
      rem %= st;
    }
    for (let k = 0; k < filterSize; k += 1) {
      const off = spec.offsets[k] ?? [];
      let inBounds = true;
      let flatSrc = 0;
      for (let d = 0; d < ndim; d += 1) {
        const mapped = imgP3SampleIndex((coords[d] ?? 0) + (off[d] ?? 0), flat.shape[d] ?? 0, mode);
        if (mapped < 0) {
          inBounds = false;
          break;
        }
        flatSrc += mapped * (flat.strides[d] ?? 1);
      }
      buf[k] = inBounds ? (flat.data[flatSrc] ?? 0) : cval;
    }
    buf.sort();
    out[idx] = buf[resolvedRank] ?? 0;
  }
  return imgP3BuildND(out, flat.shape);
}

/**
 * Compute a multidimensional percentile filter, matching
 * `scipy.ndimage.percentile_filter`.
 *
 * Uses SciPy's exact rank mapping: negative percentiles add `100`, `100` selects
 * the largest footprint element (`filterSize - 1`), and otherwise
 * `rank = floor(filterSize * percentile / 100)`.
 *
 * @param input - Input N-D numeric array.
 * @param percentile - Percentile in `[-100, 100]`.
 * @param options - Filter window options (`size` or `footprint`, `mode`, `cval`, `origin`, `axes`).
 * @returns The percentile-filtered N-D numeric array with the same shape as `input`.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `percentile` is outside `[-100, 100]` or window options are invalid.
 *
 * @example
 * ```ts
 * percentileFilter([[1, 2, 3], [4, 5, 6], [7, 8, 9]], 50, { size: 3 });
 * ```
 */
export function percentileFilter(
  input: ImgP3NDArray,
  percentile: number,
  options: ImgP3RankFilterOptions
): ImgP3MutNDArray {
  let p = imgP3AssertFiniteNumber(percentile, 'percentile');
  if (p < 0) {
    p += 100;
  }
  if (p < 0 || p > 100) {
    throw new RangeError('percentile must be in [-100, 100]');
  }
  const flat = imgP3ParseND(input, 'input');
  const axes = imgP3NormalizeAxes(options.axes, flat.shape.length);
  const spec = imgP3BuildOffsetSpec(
    flat.shape.length,
    axes,
    options.size,
    options.footprint,
    undefined,
    options.origin,
    false
  );
  const filterSize = spec.offsets.length;
  const rank = p === 100 ? filterSize - 1 : Math.floor((filterSize * p) / 100);
  return rankFilter(input, rank, options);
}

/**
 * Compute the multidimensional white top-hat morphological transform
 * (`input - grey_opening(input)`), matching `scipy.ndimage.white_tophat`.
 *
 * @param input - Input N-D numeric array.
 * @param options - Structuring element (`size`, `footprint`, or `structure`), `mode`, `cval`, `origin`, `axes`.
 * @returns The white top-hat filtered N-D array with the same shape as `input`.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if no structuring element is given or options are out of range.
 *
 * @example
 * ```ts
 * whiteTophat([[2, 3, 2], [3, 9, 3], [2, 3, 2]], { size: 3 });
 * ```
 */
export function whiteTophat(input: ImgP3NDArray, options: ImgP3TophatOptions): ImgP3MutNDArray {
  const flat = imgP3ParseND(input, 'input');
  const eroded = imgP3GreyMorphND(flat, true, options);
  const erodedFlat = { data: eroded, shape: flat.shape, strides: flat.strides };
  const opened = imgP3GreyMorphND(erodedFlat, false, options);
  const out = new Float64Array(flat.data.length);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = (flat.data[i] ?? 0) - (opened[i] ?? 0);
  }
  return imgP3BuildND(out, flat.shape);
}

/**
 * Apply a custom window callback over sliding neighborhoods of an N-D array,
 * matching `scipy.ndimage.vectorized_filter`.
 *
 * Supports all five SciPy boundary extension modes plus `'valid'`. Each call
 * receives the flat `number[]` of elements inside the window (restricted to
 * truthy positions if `footprint` is provided).
 *
 * @param input - Input N-D numeric array.
 * @param fn - Reduction function mapping each window's values to a scalar output.
 * @param options - Window options (`size` or `footprint`, `mode`, `cval`, `origin`, `axes`).
 * @returns The filtered N-D numeric array.
 * @throws TypeError if `fn` is not a function or arguments have invalid types.
 * @throws RangeError if window options are invalid or `'valid'` window exceeds array dimensions.
 *
 * @example
 * ```ts
 * vectorizedFilter([1, 2, 4, 3], (w) => w.reduce((a, b) => a + b, 0) / w.length, { size: 3 });
 * ```
 */
export function vectorizedFilter(
  input: ImgP3NDArray,
  fn: (windowValues: number[]) => number,
  options: ImgP3VectorizedFilterOptions
): ImgP3MutNDArray {
  if (typeof fn !== 'function') {
    throw new TypeError('fn must be a function');
  }
  const flat = imgP3ParseND(input, 'input');
  const ndim = flat.shape.length;
  const mode = imgP3AssertVectorizedMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const axes = imgP3NormalizeAxes(options.axes, ndim);
  const spec = imgP3BuildOffsetSpec(
    ndim,
    axes,
    options.size,
    options.footprint,
    undefined,
    options.origin,
    false
  );

  if (flat.data.length === 0) {
    return imgP3BuildND(new Float64Array(0), flat.shape);
  }

  const outShape = [...flat.shape];
  const validShift = new Array<number>(ndim).fill(0);
  if (mode === 'valid') {
    const normOrigin =
      options.origin === undefined
        ? new Array<number>(axes.length).fill(0)
        : imgP3NormalizeSequence(options.origin, axes.length, 'origin');
    for (let i = 0; i < axes.length; i += 1) {
      const ax = axes[i] ?? 0;
      const winSz = spec.footprintShape[i] ?? 1;
      const dim = flat.shape[ax] ?? 0;
      if (winSz > dim) {
        throw new RangeError(
          `Window size ${String(winSz)} exceeds dimension ${String(dim)} along axis ${String(ax)} in 'valid' mode`
        );
      }
      outShape[ax] = dim - winSz + 1;
      validShift[ax] = Math.floor(winSz / 2) + (normOrigin[i] ?? 0);
    }
  }

  const outStrides = imgP3ComputeStrides(outShape);
  const outTotal = outShape.reduce((acc, d) => acc * d, 1);
  const out = new Float64Array(outTotal);
  const coords = new Array<number>(ndim).fill(0);
  const winBuf = new Array<number>(spec.offsets.length);
  const sampleMode = mode === 'valid' ? 'constant' : mode;

  for (let idx = 0; idx < outTotal; idx += 1) {
    let rem = idx;
    for (let d = 0; d < ndim; d += 1) {
      const st = outStrides[d] ?? 1;
      coords[d] = Math.floor(rem / st);
      rem %= st;
    }
    for (let k = 0; k < spec.offsets.length; k += 1) {
      const off = spec.offsets[k] ?? [];
      let inBounds = true;
      let flatSrc = 0;
      for (let d = 0; d < ndim; d += 1) {
        const srcCoord = (coords[d] ?? 0) + (validShift[d] ?? 0) + (off[d] ?? 0);
        const mapped = imgP3SampleIndex(srcCoord, flat.shape[d] ?? 0, sampleMode);
        if (mapped < 0) {
          inBounds = false;
          break;
        }
        flatSrc += mapped * (flat.strides[d] ?? 1);
      }
      winBuf[k] = inBounds ? (flat.data[flatSrc] ?? 0) : cval;
    }
    const res = fn(winBuf);
    if (typeof res !== 'number') {
      throw new TypeError('vectorizedFilter callback must return a number');
    }
    out[idx] = res;
  }
  return imgP3BuildND(out, outShape);
}

/** Shared labeled group collector implementing the `Map<label, entries>` core for all 9 labeled reductions. */
interface ImgP3LabelGroup {
  readonly values: number[];
  readonly positions: number[][];
}

interface ImgP3LabeledContext {
  readonly flat: ReturnType<typeof imgP3ParseND>;
  readonly groups: Map<number, ImgP3LabelGroup>;
  readonly allValues: number[];
  readonly allPositions: number[][];
  readonly hasLabels: boolean;
}

function imgP3CollectLabeled(input: ImgP3NDArray, labels?: ImgP3NDArray): ImgP3LabeledContext {
  const flat = imgP3ParseND(input, 'input', true);
  const ndim = flat.shape.length;
  const groups = new Map<number, ImgP3LabelGroup>();
  const allValues: number[] = [];
  const allPositions: number[][] = [];

  if (labels === undefined) {
    for (let idx = 0; idx < flat.data.length; idx += 1) {
      let rem = idx;
      const pos = new Array<number>(ndim);
      for (let d = 0; d < ndim; d += 1) {
        const st = flat.strides[d] ?? 1;
        pos[d] = Math.floor(rem / st);
        rem %= st;
      }
      allValues.push(flat.data[idx] ?? 0);
      allPositions.push(pos);
    }
    return { flat, groups, allValues, allPositions, hasLabels: false };
  }

  const labelFlat = imgP3ParseND(labels, 'labels');
  if (
    labelFlat.shape.length !== flat.shape.length ||
    labelFlat.shape.some((d, i) => d !== flat.shape[i])
  ) {
    throw new RangeError('labels shape must match input shape');
  }

  for (let idx = 0; idx < flat.data.length; idx += 1) {
    const lbl = labelFlat.data[idx] ?? 0;
    let rem = idx;
    const pos = new Array<number>(ndim);
    for (let d = 0; d < ndim; d += 1) {
      const st = flat.strides[d] ?? 1;
      pos[d] = Math.floor(rem / st);
      rem %= st;
    }
    const val = flat.data[idx] ?? 0;
    if (lbl !== 0) {
      allValues.push(val);
      allPositions.push(pos);
    }
    let grp = groups.get(lbl);
    if (!grp) {
      grp = { values: [], positions: [] };
      groups.set(lbl, grp);
    }
    grp.values.push(val);
    grp.positions.push(pos);
  }
  return { flat, groups, allValues, allPositions, hasLabels: true };
}

function imgP3ReduceScalarLabeled<T>(
  input: ImgP3NDArray,
  labels: ImgP3NDArray | undefined,
  index: number | readonly number[] | undefined,
  reduceGroup: (values: readonly number[], positions: readonly number[][]) => T
): T | T[] {
  const ctx = imgP3CollectLabeled(input, labels);
  if (index === undefined) {
    return reduceGroup(ctx.allValues, ctx.allPositions);
  }
  if (!ctx.hasLabels) {
    throw new RangeError('index cannot be specified when labels is omitted');
  }
  if (typeof index === 'number') {
    imgP3AssertFiniteNumber(index, 'index');
    const grp = ctx.groups.get(index);
    return reduceGroup(grp?.values ?? [], grp?.positions ?? []);
  }
  if (!Array.isArray(index)) {
    throw new TypeError('index must be a number or array of numbers');
  }
  return index.map((lbl, i) => {
    const num = imgP3AssertFiniteNumber(lbl, `index[${String(i)}]`);
    const grp = ctx.groups.get(num);
    return reduceGroup(grp?.values ?? [], grp?.positions ?? []);
  });
}

function imgP3SumValues(values: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) {
    sum += values[i] ?? 0;
  }
  return sum;
}

function imgP3MeanValues(values: readonly number[]): number {
  if (values.length === 0) {
    return Number.NaN;
  }
  return imgP3SumValues(values) / values.length;
}

function imgP3MedianValues(values: readonly number[]): number {
  if (values.length === 0) {
    return 0;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid] ?? 0;
  }
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

function imgP3VarianceValues(values: readonly number[]): number {
  if (values.length === 0) {
    return Number.NaN;
  }
  const mu = imgP3MeanValues(values);
  let acc = 0;
  for (let i = 0; i < values.length; i += 1) {
    const diff = (values[i] ?? 0) - mu;
    acc += diff * diff;
  }
  return acc / values.length;
}

function imgP3MinValues(values: readonly number[]): number {
  if (values.length === 0) {
    throw new RangeError('Cannot compute labeled minimum of an empty region');
  }
  let best = values[0] ?? Infinity;
  for (let i = 1; i < values.length; i += 1) {
    const v = values[i] ?? Infinity;
    if (v < best) best = v;
  }
  return best;
}

function imgP3MaxValues(values: readonly number[]): number {
  if (values.length === 0) {
    throw new RangeError('Cannot compute labeled maximum of an empty region');
  }
  let best = values[0] ?? -Infinity;
  for (let i = 1; i < values.length; i += 1) {
    const v = values[i] ?? -Infinity;
    if (v > best) best = v;
  }
  return best;
}

function imgP3MinPosition(values: readonly number[], positions: readonly number[][]): number[] {
  if (values.length === 0) {
    throw new RangeError('Cannot compute labeled minimum position of an empty region');
  }
  let bestIdx = 0;
  let bestVal = values[0] ?? Infinity;
  for (let i = 1; i < values.length; i += 1) {
    const v = values[i] ?? Infinity;
    if (v < bestVal) {
      bestVal = v;
      bestIdx = i;
    }
  }
  return [...(positions[bestIdx] ?? [])];
}

function imgP3MaxPosition(values: readonly number[], positions: readonly number[][]): number[] {
  if (values.length === 0) {
    throw new RangeError('Cannot compute labeled maximum position of an empty region');
  }
  let bestIdx = 0;
  let bestVal = values[0] ?? -Infinity;
  for (let i = 1; i < values.length; i += 1) {
    const v = values[i] ?? -Infinity;
    if (v > bestVal) {
      bestVal = v;
      bestIdx = i;
    }
  }
  return [...(positions[bestIdx] ?? [])];
}

/**
 * Sum the values of an N-D array over labeled regions, matching
 * `scipy.ndimage.sum` / `scipy.ndimage.sum_labels`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Optional label array of identical shape (elements with label `0` are background when `index` is omitted).
 * @param index - Optional single label (returns scalar) or list of labels (returns `number[]`). Missing labels sum to `0`.
 * @returns The scalar sum or per-label array of sums.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `labels` shape mismatches `input` or `index` is passed without `labels`.
 *
 * @example
 * ```ts
 * labeledSum([[1, 2], [3, 4]], [[1, 1], [2, 2]], [1, 2]); // [3, 7]
 * ```
 */
export function labeledSum(input: ImgP3NDArray, labels?: ImgP3NDArray, index?: number): number;
/**
 * Sum the values of an N-D array over each label in `index`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Label array of identical shape.
 * @param index - Array of label values to reduce.
 * @returns An array of sums corresponding to each label in `index`.
 */
export function labeledSum(
  input: ImgP3NDArray,
  labels: ImgP3NDArray,
  index: readonly number[]
): number[];
export function labeledSum(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number | readonly number[]
): number | number[] {
  return imgP3ReduceScalarLabeled(input, labels, index, (vals) => imgP3SumValues(vals));
}

/**
 * Compute the arithmetic mean of an N-D array over labeled regions, matching
 * `scipy.ndimage.mean`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Optional label array of identical shape.
 * @param index - Optional single label (returns scalar) or list of labels (returns `number[]`). Missing labels return `NaN`.
 * @returns The scalar mean or per-label array of means.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `labels` shape mismatches `input` or `index` is passed without `labels`.
 *
 * @example
 * ```ts
 * labeledMean([[1, 2], [3, 4]], [[1, 1], [2, 2]], [1, 2]); // [1.5, 3.5]
 * ```
 */
export function labeledMean(input: ImgP3NDArray, labels?: ImgP3NDArray, index?: number): number;
/**
 * Compute the arithmetic mean over each label in `index`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Label array of identical shape.
 * @param index - Array of label values to reduce.
 * @returns An array of means corresponding to each label in `index`.
 */
export function labeledMean(
  input: ImgP3NDArray,
  labels: ImgP3NDArray,
  index: readonly number[]
): number[];
export function labeledMean(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number | readonly number[]
): number | number[] {
  return imgP3ReduceScalarLabeled(input, labels, index, (vals) => imgP3MeanValues(vals));
}

/**
 * Compute the median of an N-D array over labeled regions, matching
 * `scipy.ndimage.median`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Optional label array of identical shape.
 * @param index - Optional single label (returns scalar) or list of labels (returns `number[]`). Missing labels return `0`.
 * @returns The scalar median or per-label array of medians.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `labels` shape mismatches `input` or `index` is passed without `labels`.
 *
 * @example
 * ```ts
 * labeledMedian([[1, 2, 6], [4, 5, 0]], [[1, 1, 1], [2, 2, 0]], [1, 2]); // [2, 4.5]
 * ```
 */
export function labeledMedian(input: ImgP3NDArray, labels?: ImgP3NDArray, index?: number): number;
/**
 * Compute the median over each label in `index`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Label array of identical shape.
 * @param index - Array of label values to reduce.
 * @returns An array of medians corresponding to each label in `index`.
 */
export function labeledMedian(
  input: ImgP3NDArray,
  labels: ImgP3NDArray,
  index: readonly number[]
): number[];
export function labeledMedian(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number | readonly number[]
): number | number[] {
  return imgP3ReduceScalarLabeled(input, labels, index, (vals) => imgP3MedianValues(vals));
}

/**
 * Compute the population variance (`ddof = 0`) of an N-D array over labeled
 * regions, matching `scipy.ndimage.variance`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Optional label array of identical shape.
 * @param index - Optional single label (returns scalar) or list of labels (returns `number[]`). Missing labels return `NaN`.
 * @returns The scalar variance or per-label array of variances.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `labels` shape mismatches `input` or `index` is passed without `labels`.
 *
 * @example
 * ```ts
 * labeledVariance([[1, 2], [4, 5]], [[1, 1], [2, 2]], [1, 2]); // [0.25, 0.25]
 * ```
 */
export function labeledVariance(input: ImgP3NDArray, labels?: ImgP3NDArray, index?: number): number;
/**
 * Compute the population variance over each label in `index`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Label array of identical shape.
 * @param index - Array of label values to reduce.
 * @returns An array of variances corresponding to each label in `index`.
 */
export function labeledVariance(
  input: ImgP3NDArray,
  labels: ImgP3NDArray,
  index: readonly number[]
): number[];
export function labeledVariance(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number | readonly number[]
): number | number[] {
  return imgP3ReduceScalarLabeled(input, labels, index, (vals) => imgP3VarianceValues(vals));
}

/**
 * Compute the population standard deviation (`ddof = 0`) of an N-D array over
 * labeled regions, matching `scipy.ndimage.standard_deviation`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Optional label array of identical shape.
 * @param index - Optional single label (returns scalar) or list of labels (returns `number[]`). Missing labels return `NaN`.
 * @returns The scalar standard deviation or per-label array of standard deviations.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `labels` shape mismatches `input` or `index` is passed without `labels`.
 *
 * @example
 * ```ts
 * labeledStandardDeviation([[1, 2], [4, 5]], [[1, 1], [2, 2]], [1, 2]); // [0.5, 0.5]
 * ```
 */
export function labeledStandardDeviation(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number
): number;
/**
 * Compute the population standard deviation over each label in `index`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Label array of identical shape.
 * @param index - Array of label values to reduce.
 * @returns An array of standard deviations corresponding to each label in `index`.
 */
export function labeledStandardDeviation(
  input: ImgP3NDArray,
  labels: ImgP3NDArray,
  index: readonly number[]
): number[];
export function labeledStandardDeviation(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number | readonly number[]
): number | number[] {
  return imgP3ReduceScalarLabeled(input, labels, index, (vals) =>
    Math.sqrt(imgP3VarianceValues(vals))
  );
}

/**
 * Compute the minimum value of an N-D array over labeled regions, matching
 * `scipy.ndimage.minimum`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Optional label array of identical shape.
 * @param index - Optional single label (returns scalar) or list of labels (returns `number[]`).
 * @returns The scalar minimum or per-label array of minima.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if a requested label region is empty or `labels` shape mismatches `input`.
 *
 * @example
 * ```ts
 * labeledMinimum([[1, 2], [4, 5]], [[1, 1], [2, 2]], [1, 2]); // [1, 4]
 * ```
 */
export function labeledMinimum(input: ImgP3NDArray, labels?: ImgP3NDArray, index?: number): number;
/**
 * Compute the minimum value over each label in `index`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Label array of identical shape.
 * @param index - Array of label values to reduce.
 * @returns An array of minima corresponding to each label in `index`.
 */
export function labeledMinimum(
  input: ImgP3NDArray,
  labels: ImgP3NDArray,
  index: readonly number[]
): number[];
export function labeledMinimum(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number | readonly number[]
): number | number[] {
  return imgP3ReduceScalarLabeled(input, labels, index, (vals) => imgP3MinValues(vals));
}

/**
 * Compute the maximum value of an N-D array over labeled regions, matching
 * `scipy.ndimage.maximum`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Optional label array of identical shape.
 * @param index - Optional single label (returns scalar) or list of labels (returns `number[]`).
 * @returns The scalar maximum or per-label array of maxima.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if a requested label region is empty or `labels` shape mismatches `input`.
 *
 * @example
 * ```ts
 * labeledMaximum([[1, 2], [4, 5]], [[1, 1], [2, 2]], [1, 2]); // [2, 5]
 * ```
 */
export function labeledMaximum(input: ImgP3NDArray, labels?: ImgP3NDArray, index?: number): number;
/**
 * Compute the maximum value over each label in `index`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Label array of identical shape.
 * @param index - Array of label values to reduce.
 * @returns An array of maxima corresponding to each label in `index`.
 */
export function labeledMaximum(
  input: ImgP3NDArray,
  labels: ImgP3NDArray,
  index: readonly number[]
): number[];
export function labeledMaximum(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number | readonly number[]
): number | number[] {
  return imgP3ReduceScalarLabeled(input, labels, index, (vals) => imgP3MaxValues(vals));
}

/**
 * Find the N-D coordinate of the minimum value over labeled regions, matching
 * `scipy.ndimage.minimum_position`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Optional label array of identical shape.
 * @param index - Optional single label (returns coordinate tuple) or list of labels (returns list of coordinates).
 * @returns The `[i0, i1, ...]` index tuple or array of index tuples.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if a requested label region is empty or `labels` shape mismatches `input`.
 *
 * @example
 * ```ts
 * labeledMinimumPosition([[1, 2], [4, 5]], [[1, 1], [2, 2]], [1, 2]); // [[0, 0], [1, 0]]
 * ```
 */
export function labeledMinimumPosition(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number
): number[];
/**
 * Find the coordinate of the minimum value for each label in `index`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Label array of identical shape.
 * @param index - Array of label values to inspect.
 * @returns An array of coordinate tuples corresponding to each label in `index`.
 */
export function labeledMinimumPosition(
  input: ImgP3NDArray,
  labels: ImgP3NDArray,
  index: readonly number[]
): number[][];
export function labeledMinimumPosition(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number | readonly number[]
): number[] | number[][] {
  return imgP3ReduceScalarLabeled(input, labels, index, (vals, pos) => imgP3MinPosition(vals, pos));
}

/**
 * Find the N-D coordinate of the maximum value over labeled regions, matching
 * `scipy.ndimage.maximum_position`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Optional label array of identical shape.
 * @param index - Optional single label (returns coordinate tuple) or list of labels (returns list of coordinates).
 * @returns The `[i0, i1, ...]` index tuple or array of index tuples.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if a requested label region is empty or `labels` shape mismatches `input`.
 *
 * @example
 * ```ts
 * labeledMaximumPosition([[1, 2], [4, 5]], [[1, 1], [2, 2]], [1, 2]); // [[0, 1], [1, 1]]
 * ```
 */
export function labeledMaximumPosition(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number
): number[];
/**
 * Find the coordinate of the maximum value for each label in `index`.
 *
 * @param input - Input N-D numeric array.
 * @param labels - Label array of identical shape.
 * @param index - Array of label values to inspect.
 * @returns An array of coordinate tuples corresponding to each label in `index`.
 */
export function labeledMaximumPosition(
  input: ImgP3NDArray,
  labels: ImgP3NDArray,
  index: readonly number[]
): number[][];
export function labeledMaximumPosition(
  input: ImgP3NDArray,
  labels?: ImgP3NDArray,
  index?: number | readonly number[]
): number[] | number[][] {
  return imgP3ReduceScalarLabeled(input, labels, index, (vals, pos) => imgP3MaxPosition(vals, pos));
}
