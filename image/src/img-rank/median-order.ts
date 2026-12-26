/**
 * Multidimensional rank, median, order-statistic, and mode filters:
 * SciPy `median_filter`, MATLAB `medfilt2`, `medfilt3`, `ordfilt2`, and `modefilt`.
 *
 * @packageDocumentation
 */

import {
  type BoundaryMode,
  type CanonicalBoundaryMode,
  type Image2D,
  type Image3D,
  type NDImage,
  assert2DImage,
  assert3DImage,
  assertImagePositiveInt,
  flatTo2D,
  flatTo3D,
  flattenND,
  normalizeAxisParam,
  unflattenND,
} from '../img-core/types.js';
import { normalizeBoundaryMode, padIndex } from '../img-core/boundary.js';
import { extractFootprintOffsets } from './minmax.js';

/** Options for {@link medianFilter}. */
export interface MedianFilterOptions {
  /** Box window size (scalar or per-axis integer array). Mutually exclusive with `footprint`. */
  size?: number | readonly number[];
  /** Boolean/numeric N-D neighborhood mask. */
  footprint?: NDImage;
  /** Boundary extension mode (default `'reflect'`, matching `scipy.ndimage`). */
  mode?: BoundaryMode;
  /** Constant fill value for `'constant'` mode (default `0`). */
  cval?: number;
  /** Filter center offset (scalar or per-axis integer array, default `0`). */
  origin?: number | readonly number[];
}

/** Padding options for MATLAB-compatible {@link medfilt2}, {@link medfilt3}, and {@link ordfilt2}. */
export type MatlabPadOption = 'zeros' | 'symmetric' | 'indexed' | 'replicate' | BoundaryMode;

/** Options for {@link ordfilt2}. */
export interface Ordfilt2Options {
  /** Optional additive offset matrix `S` with the same shape as `domain`. */
  offsets?: Image2D;
  /** Padding mode: `'zeros'` (default) or `'symmetric'`. */
  padding?: MatlabPadOption;
}

/** Options for {@link modefilt}. */
export interface ModefiltOptions {
  /** Boundary padding value (number) or mode (default `'replicate'`, matching MATLAB). */
  padding?: number | BoundaryMode;
}

/** Maps MATLAB padding keyword (`'zeros'`, `'symmetric'`, `'indexed'`, `'replicate'`) to canonical mode. */
function mapMatlabPad(
  fn: string,
  pad: MatlabPadOption
): { mode: CanonicalBoundaryMode; cval: number } {
  if (pad === 'zeros') return { mode: 'constant', cval: 0 };
  if (pad === 'indexed') return { mode: 'constant', cval: 1 };
  return { mode: normalizeBoundaryMode(fn, pad), cval: 0 };
}

/** Computes a sorted copy of `buf[0..len-1]` (returning `NaN` if any element is `NaN`). */
function sortWindow(buf: Float64Array, len: number): boolean {
  for (let i = 0; i < len; i++) {
    if (Number.isNaN(buf[i]!)) return true;
  }
  // Insertion sort for small windows (fast & allocation-free), Float64Array.sort for larger
  if (len <= 32) {
    for (let i = 1; i < len; i++) {
      const key = buf[i]!;
      let j = i - 1;
      while (j >= 0 && buf[j]! > key) {
        buf[j + 1] = buf[j]!;
        j--;
      }
      buf[j + 1] = key;
    }
  } else {
    buf.subarray(0, len).sort();
  }
  return false;
}

/** Builds flat offset tuples for a box window of `sizes` and `origins`. */
function buildBoxOffsets(sizes: readonly number[], origins: readonly number[]): Int32Array {
  const ndim = sizes.length;
  let count = 1;
  for (const s of sizes) count *= s;
  const centers = sizes.map((s, d) => Math.floor(s / 2) + origins[d]!);
  const offsets = new Int32Array(count * ndim);
  const boxStrides = new Int32Array(ndim);
  let st = 1;
  for (let d = ndim - 1; d >= 0; d--) {
    boxStrides[d] = st;
    st *= sizes[d]!;
  }
  for (let k = 0; k < count; k++) {
    let rem = k;
    for (let d = 0; d < ndim; d++) {
      const bs = boxStrides[d]!;
      const c = Math.floor(rem / bs);
      rem -= c * bs;
      offsets[k * ndim + d] = c - centers[d]!;
    }
  }
  return offsets;
}

/**
 * Applies a multidimensional median filter (`scipy.ndimage.median_filter` parity).
 *
 * Matches SciPy 1.18.1 exact rank selection: selects the sorted element at index
 * `Math.floor(count / 2)` (exact middle for odd counts, upper-middle for even counts).
 *
 * @param input - Input N-D numeric array
 * @param sizeOrOptions - Box size (scalar or per-axis array) or options object (default `size = 3`)
 * @param options - Additional options when `size` is passed positionally
 * @returns Median-filtered N-D array with the same shape as `input`
 */
export function medianFilter(
  input: NDImage,
  sizeOrOptions?: number | readonly number[] | MedianFilterOptions,
  options?: MedianFilterOptions
): NDImage {
  const flat = flattenND('medianFilter', input);
  const ndim = flat.shape.length;

  let opts: MedianFilterOptions;
  if (
    sizeOrOptions !== undefined &&
    typeof sizeOrOptions === 'object' &&
    !Array.isArray(sizeOrOptions)
  ) {
    opts = sizeOrOptions as MedianFilterOptions;
  } else {
    opts = { ...options };
    if (sizeOrOptions !== undefined) {
      opts.size = sizeOrOptions as number | readonly number[];
    }
  }
  if (opts.size === undefined && opts.footprint === undefined) {
    opts.size = 3;
  }
  if (opts.size !== undefined && opts.footprint !== undefined) {
    throw new RangeError('medianFilter: specify either size or footprint, not both');
  }

  const mode = normalizeBoundaryMode('medianFilter', opts.mode ?? 'reflect');
  const cval = opts.cval ?? 0;
  if (typeof cval !== 'number') {
    throw new TypeError('medianFilter: cval must be a number');
  }
  const origins = normalizeAxisParam('medianFilter', 'origin', opts.origin ?? 0, ndim);

  if (flat.data.length === 0) {
    return unflattenND(flat.data, flat.shape);
  }

  let offsets: Int32Array;
  if (opts.footprint !== undefined) {
    offsets = extractFootprintOffsets('medianFilter', opts.footprint, ndim, origins);
  } else {
    const sizes = normalizeAxisParam('medianFilter', 'size', opts.size!, ndim);
    for (let d = 0; d < ndim; d++) {
      const s = sizes[d]!;
      if (!Number.isInteger(s) || s < 1) {
        throw new RangeError('medianFilter: size entries must be positive integers');
      }
      const o = origins[d]!;
      const minO = -Math.floor(s / 2);
      const maxO = Math.floor((s - 1) / 2);
      if (!Number.isInteger(o) || o < minO || o > maxO) {
        throw new RangeError(`medianFilter: origin[${d}] (${o}) must be in [${minO}, ${maxO}]`);
      }
    }
    offsets = buildBoxOffsets(sizes, origins);
  }

  const winLen = offsets.length / ndim;
  const rank = Math.floor(winLen / 2);
  const total = flat.data.length;
  const out = new Float64Array(total);
  const winBuf = new Float64Array(winLen);
  const coords = new Int32Array(ndim);

  for (let i = 0; i < total; i++) {
    let rem = i;
    for (let d = 0; d < ndim; d++) {
      const st = flat.strides[d]!;
      const c = Math.floor(rem / st);
      rem -= c * st;
      coords[d] = c;
    }

    for (let k = 0; k < winLen; k++) {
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
      winBuf[k] = oob ? cval : flat.data[idx]!;
    }
    out[i] = sortWindow(winBuf, winLen) ? NaN : winBuf[rank]!;
  }

  return unflattenND(out, flat.shape);
}

/**
 * Applies a 2-D median filter with MATLAB `medfilt2` conventions.
 *
 * Defaults to a `[3, 3]` neighborhood with zero padding (`'zeros'`).
 * For even neighborhood sizes `m * n`, returns the average of the two middle
 * sorted values (matching MATLAB `medfilt2`).
 *
 * @param image - 2-D grayscale image
 * @param windowSize - Positive integer or `[m, n]` pair (default `[3, 3]`)
 * @param padding - `'zeros'` (default), `'symmetric'`, `'indexed'`, or `'replicate'`
 * @returns Median-filtered 2-D image
 */
export function medfilt2(
  image: Image2D,
  windowSize: number | readonly [number, number] = [3, 3],
  padding: MatlabPadOption = 'zeros'
): Image2D {
  const { rows, cols, data } = assert2DImage('medfilt2', image);
  const dims = normalizeAxisParam('medfilt2', 'windowSize', windowSize, 2);
  const mh = assertImagePositiveInt('medfilt2', 'windowSize[0]', dims[0]);
  const nw = assertImagePositiveInt('medfilt2', 'windowSize[1]', dims[1]);
  const { mode, cval } = mapMatlabPad('medfilt2', padding);

  // MATLAB medfilt2 center: floor((m + 1) / 2) - 1 (0-based = floor((m - 1) / 2))
  const cr = Math.floor((mh - 1) / 2);
  const cc = Math.floor((nw - 1) / 2);
  const winLen = mh * nw;
  const winBuf = new Float64Array(winLen);
  const out = new Float64Array(rows * cols);

  const rowMap = new Int32Array(rows + mh - 1);
  for (let i = 0; i < rowMap.length; i++) rowMap[i] = padIndex(i - cr, rows, mode);
  const colMap = new Int32Array(cols + nw - 1);
  for (let j = 0; j < colMap.length; j++) colMap[j] = padIndex(j - cc, cols, mode);

  const half = Math.floor(winLen / 2);
  const isEven = winLen % 2 === 0;

  for (let r = 0; r < rows; r++) {
    const outBase = r * cols;
    for (let c = 0; c < cols; c++) {
      let k = 0;
      for (let dr = 0; dr < mh; dr++) {
        const mr = rowMap[r + dr]!;
        if (mr < 0) {
          for (let dc = 0; dc < nw; dc++) winBuf[k++] = cval;
        } else {
          const inBase = mr * cols;
          for (let dc = 0; dc < nw; dc++) {
            const mc = colMap[c + dc]!;
            winBuf[k++] = mc < 0 ? cval : data[inBase + mc]!;
          }
        }
      }
      if (sortWindow(winBuf, winLen)) {
        out[outBase + c] = NaN;
      } else {
        out[outBase + c] = isEven ? 0.5 * (winBuf[half - 1]! + winBuf[half]!) : winBuf[half]!;
      }
    }
  }
  return flatTo2D(out, rows, cols);
}

/**
 * Applies a 3-D median filter with MATLAB `medfilt3` conventions.
 *
 * Defaults to a `[3, 3, 3]` neighborhood with `'replicate'` padding.
 *
 * @param volume - 3-D numeric volume (`D x H x W`)
 * @param windowSize - Positive odd integer or `[m, n, p]` triple (default `[3, 3, 3]`)
 * @param padding - `'replicate'` (default), `'zeros'`, or `'symmetric'`
 * @returns Median-filtered 3-D volume
 */
export function medfilt3(
  volume: Image3D,
  windowSize: number | readonly [number, number, number] = [3, 3, 3],
  padding: MatlabPadOption = 'replicate'
): Image3D {
  const { depth, rows, cols, data } = assert3DImage('medfilt3', volume);
  const dims = normalizeAxisParam('medfilt3', 'windowSize', windowSize, 3);
  const fd = assertImagePositiveInt('medfilt3', 'windowSize[0]', dims[0]);
  const fh = assertImagePositiveInt('medfilt3', 'windowSize[1]', dims[1]);
  const fw = assertImagePositiveInt('medfilt3', 'windowSize[2]', dims[2]);
  const { mode, cval } = mapMatlabPad('medfilt3', padding);

  const cd = Math.floor((fd - 1) / 2);
  const cr = Math.floor((fh - 1) / 2);
  const cc = Math.floor((fw - 1) / 2);
  const winLen = fd * fh * fw;
  const winBuf = new Float64Array(winLen);
  const out = new Float64Array(depth * rows * cols);

  const dMap = new Int32Array(depth + fd - 1);
  for (let i = 0; i < dMap.length; i++) dMap[i] = padIndex(i - cd, depth, mode);
  const rMap = new Int32Array(rows + fh - 1);
  for (let i = 0; i < rMap.length; i++) rMap[i] = padIndex(i - cr, rows, mode);
  const cMap = new Int32Array(cols + fw - 1);
  for (let i = 0; i < cMap.length; i++) cMap[i] = padIndex(i - cc, cols, mode);

  const half = Math.floor(winLen / 2);
  const isEven = winLen % 2 === 0;
  const sliceStride = rows * cols;
  let outIdx = 0;

  for (let d = 0; d < depth; d++) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let k = 0;
        for (let dd = 0; dd < fd; dd++) {
          const md = dMap[d + dd]!;
          if (md < 0) {
            for (let x = 0; x < fh * fw; x++) winBuf[k++] = cval;
            continue;
          }
          const dBase = md * sliceStride;
          for (let dr = 0; dr < fh; dr++) {
            const mr = rMap[r + dr]!;
            if (mr < 0) {
              for (let x = 0; x < fw; x++) winBuf[k++] = cval;
              continue;
            }
            const rBase = dBase + mr * cols;
            for (let dc = 0; dc < fw; dc++) {
              const mc = cMap[c + dc]!;
              winBuf[k++] = mc < 0 ? cval : data[rBase + mc]!;
            }
          }
        }
        if (sortWindow(winBuf, winLen)) {
          out[outIdx++] = NaN;
        } else {
          out[outIdx++] = isEven ? 0.5 * (winBuf[half - 1]! + winBuf[half]!) : winBuf[half]!;
        }
      }
    }
  }
  return flatTo3D(out, depth, rows, cols);
}

/**
 * Applies a 2-D order-statistic filter (MATLAB `ordfilt2` parity).
 *
 * Replaces each pixel with the `order`-th smallest value (1-based) among the pixels
 * selected by the non-zero elements of `domain`, optionally adding corresponding values
 * from `options.offsets`.
 *
 * @param image - 2-D grayscale image
 * @param order - 1-based rank in `[1, nnz(domain)]`
 * @param domain - 2-D binary/numeric neighborhood mask
 * @param options - Optional additive `offsets` matrix and `padding` (`'zeros'` default or `'symmetric'`)
 * @returns Order-statistic filtered 2-D image
 */
export function ordfilt2(
  image: Image2D,
  order: number,
  domain: Image2D,
  options: Ordfilt2Options = {}
): Image2D {
  const { rows, cols, data } = assert2DImage('ordfilt2', image);
  const dom = assert2DImage('ordfilt2', domain);
  const { mode, cval } = mapMatlabPad('ordfilt2', options.padding ?? 'zeros');

  let addData: Float64Array | undefined;
  if (options.offsets !== undefined) {
    const off = assert2DImage('ordfilt2', options.offsets);
    if (off.rows !== dom.rows || off.cols !== dom.cols) {
      throw new RangeError('ordfilt2: offsets matrix must have the same shape as domain');
    }
    addData = off.data;
  }

  const cr = Math.floor((dom.rows - 1) / 2);
  const cc = Math.floor((dom.cols - 1) / 2);
  const drList: number[] = [];
  const dcList: number[] = [];
  const sList: number[] = [];
  for (let r = 0; r < dom.rows; r++) {
    for (let c = 0; c < dom.cols; c++) {
      const idx = r * dom.cols + c;
      if (dom.data[idx]! !== 0) {
        drList.push(r - cr);
        dcList.push(c - cc);
        sList.push(addData ? addData[idx]! : 0);
      }
    }
  }
  const winLen = drList.length;
  if (winLen === 0) {
    throw new RangeError('ordfilt2: domain must contain at least one non-zero entry');
  }
  const ord = assertImagePositiveInt('ordfilt2', 'order', order);
  if (ord > winLen) {
    throw new RangeError(`ordfilt2: order (${ord}) exceeds active neighborhood size (${winLen})`);
  }

  const out = new Float64Array(rows * cols);
  const winBuf = new Float64Array(winLen);
  const rankIdx = ord - 1;

  for (let r = 0; r < rows; r++) {
    const outBase = r * cols;
    for (let c = 0; c < cols; c++) {
      for (let k = 0; k < winLen; k++) {
        const mr = padIndex(r + drList[k]!, rows, mode);
        const mc = padIndex(c + dcList[k]!, cols, mode);
        const v = mr < 0 || mc < 0 ? cval : data[mr * cols + mc]!;
        winBuf[k] = v + sList[k]!;
      }
      out[outBase + c] = sortWindow(winBuf, winLen) ? NaN : winBuf[rankIdx]!;
    }
  }
  return flatTo2D(out, rows, cols);
}

/**
 * Applies a 2-D or 3-D statistical mode filter (MATLAB `modefilt` parity).
 *
 * Replaces each pixel with the most frequent value in its local window, breaking ties
 * in favor of the smallest value (matching MATLAB `mode`).
 *
 * @param image - 2-D or 3-D numeric image
 * @param filterSize - Positive odd integer or per-axis array (default `3`)
 * @param options - Optional boundary `padding` (default `'replicate'`)
 * @returns Mode-filtered image with the same shape as `image`
 */
export function modefilt(
  image: Image2D,
  filterSize?: number | readonly [number, number],
  options?: ModefiltOptions
): Image2D;
export function modefilt(
  image: Image3D,
  filterSize?: number | readonly [number, number, number],
  options?: ModefiltOptions
): Image3D;
export function modefilt(
  image: NDImage,
  filterSize: number | readonly number[] = 3,
  options: ModefiltOptions = {}
): NDImage {
  const flat = flattenND('modefilt', image);
  const ndim = flat.shape.length;
  if (ndim < 1 || ndim > 3) {
    throw new RangeError(`modefilt: expected a 1-D, 2-D, or 3-D array (got ${ndim}-D)`);
  }
  const sizes = normalizeAxisParam('modefilt', 'filterSize', filterSize, ndim);
  for (let d = 0; d < ndim; d++) {
    const s = sizes[d]!;
    if (!Number.isInteger(s) || s < 1 || s % 2 === 0) {
      throw new RangeError('modefilt: filterSize entries must be positive odd integers');
    }
  }
  const padOpt = options.padding ?? 'replicate';
  let mode: CanonicalBoundaryMode;
  let cval = 0;
  if (typeof padOpt === 'number') {
    mode = 'constant';
    cval = padOpt;
  } else {
    mode = normalizeBoundaryMode('modefilt', padOpt);
  }

  if (flat.data.length === 0) {
    return unflattenND(flat.data, flat.shape);
  }

  const origins = new Array<number>(ndim).fill(0);
  const offsets = buildBoxOffsets(sizes, origins);
  const winLen = offsets.length / ndim;
  const winBuf = new Float64Array(winLen);
  const out = new Float64Array(flat.data.length);
  const coords = new Int32Array(ndim);

  for (let i = 0; i < flat.data.length; i++) {
    let rem = i;
    for (let d = 0; d < ndim; d++) {
      const st = flat.strides[d]!;
      const c = Math.floor(rem / st);
      rem -= c * st;
      coords[d] = c;
    }

    for (let k = 0; k < winLen; k++) {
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
      winBuf[k] = oob ? cval : flat.data[idx]!;
    }

    if (sortWindow(winBuf, winLen)) {
      out[i] = NaN;
      continue;
    }

    // Sorted buffer -> single linear pass finds the mode (tie-break = smallest value!)
    let bestVal = winBuf[0]!;
    let bestCount = 1;
    let curVal = bestVal;
    let curCount = 1;
    for (let k = 1; k < winLen; k++) {
      const v = winBuf[k]!;
      if (v === curVal) {
        curCount++;
        if (curCount > bestCount) {
          bestCount = curCount;
          bestVal = curVal;
        }
      } else {
        curVal = v;
        curCount = 1;
      }
    }
    out[i] = bestVal;
  }

  return unflattenND(out, flat.shape);
}
