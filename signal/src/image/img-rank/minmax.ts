/**
 * Multidimensional minimum and maximum filters (`scipy.ndimage.minimum_filter`
 * and `scipy.ndimage.maximum_filter` parity) using an O(1)-amortized separable
 * monotone deque for rectangular windows and exact general N-D footprint traversal.
 *
 * @packageDocumentation
 */

import {
  type BoundaryMode,
  type CanonicalBoundaryMode,
  type NDImage,
  computeImgStrides,
  flattenND,
  normalizeAxisParam,
  unflattenND,
} from '../img-core/types.js';
import { normalizeBoundaryMode, padIndex } from '../img-core/boundary.js';

/** Options for {@link minimumFilter} and {@link maximumFilter}. */
export interface RankExtremumOptions {
  /** Box window size (scalar or per-axis integer array). Mutually exclusive with `footprint`. */
  size?: number | readonly number[];
  /** Boolean/numeric N-D neighborhood mask (nonzero entries are included). */
  footprint?: NDImage;
  /** Boundary extension mode (default `'reflect'`, matching `scipy.ndimage`). */
  mode?: BoundaryMode;
  /** Constant fill value for `'constant'` mode (default `0`). */
  cval?: number;
  /** Filter center offset (scalar or per-axis integer array, default `0`). */
  origin?: number | readonly number[];
  /** Subset of axes to filter when using `size` (default all axes). */
  axes?: readonly number[];
}

/**
 * Separable 1-D sliding min or max along `axis` in O(N) total time via a monotone deque.
 * Falls back to direct scan on lines containing `NaN` so NaN propagates strictly per window.
 */
export function extremum1dFlat(
  src: Float64Array,
  shape: readonly number[],
  axis: number,
  size: number,
  mode: CanonicalBoundaryMode,
  cval: number,
  origin: number,
  isMax: boolean
): Float64Array {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError(
      `${isMax ? 'maximumFilter' : 'minimumFilter'}: size must be a positive integer`
    );
  }
  const minOrigin = -Math.floor(size / 2);
  const maxOrigin = Math.floor((size - 1) / 2);
  if (!Number.isInteger(origin) || origin < minOrigin || origin > maxOrigin) {
    throw new RangeError(
      `${isMax ? 'maximumFilter' : 'minimumFilter'}: origin (${origin}) must be in [${minOrigin}, ${maxOrigin}]`
    );
  }

  const total = src.length;
  const out = new Float64Array(total);
  if (total === 0) return out;
  if (size === 1) {
    out.set(src);
    return out;
  }

  const n = shape[axis]!;
  const strides = computeImgStrides(shape);
  const stride = strides[axis]!;
  const outerStride = stride * n;
  const center = Math.floor(size / 2) + origin;
  const leftPad = center;
  const rightPad = size - 1 - center;
  const bufLen = n + leftPad + rightPad;

  const idxMap = new Int32Array(bufLen);
  for (let i = 0; i < bufLen; i++) {
    idxMap[i] = padIndex(i - leftPad, n, mode);
  }
  const line = new Float64Array(bufLen);
  const deque = new Int32Array(bufLen);

  for (let outer = 0; outer < total; outer += outerStride) {
    for (let inner = 0; inner < stride; inner++) {
      const base = outer + inner;
      let hasNaN = false;
      for (let i = 0; i < bufLen; i++) {
        const mapped = idxMap[i]!;
        const v = mapped < 0 ? cval : src[base + mapped * stride]!;
        line[i] = v;
        if (Number.isNaN(v)) hasNaN = true;
      }

      if (hasNaN) {
        for (let i = 0; i < n; i++) {
          let best = line[i]!;
          for (let k = 1; k < size; k++) {
            const v = line[i + k]!;
            if (Number.isNaN(v) || Number.isNaN(best)) {
              best = NaN;
              break;
            }
            if (isMax ? v > best : v < best) best = v;
          }
          out[base + i * stride] = best;
        }
        continue;
      }

      // Monotone deque: O(1) amortized per element
      let head = 0;
      let tail = 0;
      for (let i = 0; i < bufLen; i++) {
        const v = line[i]!;
        while (tail > head) {
          const backVal = line[deque[tail - 1]!]!;
          if (isMax ? backVal <= v : backVal >= v) {
            tail--;
          } else {
            break;
          }
        }
        deque[tail++] = i;
        const winStart = i - size + 1;
        if (winStart >= 0) {
          while (deque[head]! < winStart) head++;
          out[base + winStart * stride] = line[deque[head]!]!;
        }
      }
    }
  }
  return out;
}

/** Extracts active relative offsets from a general N-D footprint mask. */
export function extractFootprintOffsets(
  fn: string,
  footprint: NDImage,
  ndim: number,
  origins: readonly number[]
): Int32Array {
  const fFlat = flattenND(fn, footprint);
  if (fFlat.shape.length !== ndim) {
    throw new RangeError(
      `${fn}: footprint rank (${fFlat.shape.length}) must match input rank (${ndim})`
    );
  }
  const centers = new Int32Array(ndim);
  for (let d = 0; d < ndim; d++) {
    const k = fFlat.shape[d]!;
    const o = origins[d]!;
    const minO = -Math.floor(k / 2);
    const maxO = Math.floor((k - 1) / 2);
    if (!Number.isInteger(o) || o < minO || o > maxO) {
      throw new RangeError(`${fn}: origin[${d}] (${o}) must be in [${minO}, ${maxO}]`);
    }
    centers[d] = Math.floor(k / 2) + o;
  }

  const active: number[] = [];
  for (let i = 0; i < fFlat.data.length; i++) {
    if (fFlat.data[i]! !== 0) {
      let rem = i;
      for (let d = 0; d < ndim; d++) {
        const st = fFlat.strides[d]!;
        const c = Math.floor(rem / st);
        rem -= c * st;
        active.push(c - centers[d]!);
      }
    }
  }
  if (active.length === 0) {
    throw new RangeError(`${fn}: footprint must contain at least one non-zero element`);
  }
  return new Int32Array(active);
}

function runExtremumFilter(
  fn: string,
  input: NDImage,
  sizeOrOptions: number | readonly number[] | RankExtremumOptions | undefined,
  extraOptions: RankExtremumOptions | undefined,
  isMax: boolean
): NDImage {
  const flat = flattenND(fn, input);
  const ndim = flat.shape.length;

  let opts: RankExtremumOptions;
  if (
    sizeOrOptions !== undefined &&
    typeof sizeOrOptions === 'object' &&
    !Array.isArray(sizeOrOptions)
  ) {
    opts = sizeOrOptions as RankExtremumOptions;
  } else {
    opts = { ...extraOptions };
    if (sizeOrOptions !== undefined) {
      opts.size = sizeOrOptions as number | readonly number[];
    }
  }

  if (opts.size === undefined && opts.footprint === undefined) {
    opts.size = 3;
  }
  if (opts.size !== undefined && opts.footprint !== undefined) {
    throw new RangeError(`${fn}: specify either size or footprint, not both`);
  }

  const mode = normalizeBoundaryMode(fn, opts.mode ?? 'reflect');
  const cval = opts.cval ?? 0;
  if (typeof cval !== 'number') {
    throw new TypeError(`${fn}: cval must be a number`);
  }

  if (flat.data.length === 0) {
    return unflattenND(flat.data, flat.shape);
  }

  if (opts.footprint === undefined) {
    let axes: number[];
    if (opts.axes !== undefined) {
      axes = opts.axes.map((ax) => {
        if (!Number.isInteger(ax)) throw new TypeError(`${fn}: axes entries must be integers`);
        const norm = ax < 0 ? ax + ndim : ax;
        if (norm < 0 || norm >= ndim) {
          throw new RangeError(`${fn}: axis ${ax} out of bounds for ${ndim}-D array`);
        }
        return norm;
      });
    } else {
      axes = Array.from({ length: ndim }, (_, d) => d);
    }
    const numAxes = axes.length;
    const sizes = normalizeAxisParam(fn, 'size', opts.size!, numAxes);
    const origins = normalizeAxisParam(fn, 'origin', opts.origin ?? 0, numAxes);

    let buf: Float64Array = new Float64Array(flat.data);
    for (let i = 0; i < numAxes; i++) {
      buf = extremum1dFlat(buf, flat.shape, axes[i]!, sizes[i]!, mode, cval, origins[i]!, isMax);
    }
    return unflattenND(buf, flat.shape);
  }

  // General N-D footprint traversal
  const origins = normalizeAxisParam(fn, 'origin', opts.origin ?? 0, ndim);
  const offsets = extractFootprintOffsets(fn, opts.footprint, ndim, origins);
  const numOffsets = offsets.length / ndim;
  const total = flat.data.length;
  const out = new Float64Array(total);
  const coords = new Int32Array(ndim);

  for (let i = 0; i < total; i++) {
    let rem = i;
    for (let d = 0; d < ndim; d++) {
      const st = flat.strides[d]!;
      const c = Math.floor(rem / st);
      rem -= c * st;
      coords[d] = c;
    }

    let best = isMax ? -Infinity : Infinity;
    let sawNaN = false;
    for (let k = 0; k < numOffsets; k++) {
      const base = k * ndim;
      let idx = 0;
      let oob = false;
      for (let d = 0; d < ndim; d++) {
        const m = padIndex(coords[d]! + offsets[base + d]!, flat.shape[d]!, mode);
        if (m < 0) {
          oob = true;
          break;
        }
        idx += m * flat.strides[d]!;
      }
      const val = oob ? cval : flat.data[idx]!;
      if (Number.isNaN(val)) {
        sawNaN = true;
        break;
      }
      if (isMax ? val > best : val < best) best = val;
    }
    out[i] = sawNaN ? NaN : best;
  }

  return unflattenND(out, flat.shape);
}

/**
 * Applies a multidimensional minimum filter (`scipy.ndimage.minimum_filter` parity).
 *
 * Uses an O(1)-amortized separable monotone deque when given a rectangular `size`,
 * or exact neighborhood scanning when given an arbitrary `footprint`.
 *
 * @param input - Input N-D numeric array
 * @param sizeOrOptions - Window size (scalar or per-axis array) or options object (default `size = 3`)
 * @param options - Additional options when `size` is passed positionally
 * @returns Minimum-filtered N-D array with the same shape as `input`
 */
export function minimumFilter(
  input: NDImage,
  sizeOrOptions?: number | readonly number[] | RankExtremumOptions,
  options?: RankExtremumOptions
): NDImage {
  return runExtremumFilter('minimumFilter', input, sizeOrOptions, options, false);
}

/**
 * Applies a multidimensional maximum filter (`scipy.ndimage.maximum_filter` parity).
 *
 * Uses an O(1)-amortized separable monotone deque when given a rectangular `size`,
 * or exact neighborhood scanning when given an arbitrary `footprint`.
 *
 * @param input - Input N-D numeric array
 * @param sizeOrOptions - Window size (scalar or per-axis array) or options object (default `size = 3`)
 * @param options - Additional options when `size` is passed positionally
 * @returns Maximum-filtered N-D array with the same shape as `input`
 */
export function maximumFilter(
  input: NDImage,
  sizeOrOptions?: number | readonly number[] | RankExtremumOptions,
  options?: RankExtremumOptions
): NDImage {
  return runExtremumFilter('maximumFilter', input, sizeOrOptions, options, true);
}
