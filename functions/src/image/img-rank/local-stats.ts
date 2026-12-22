/**
 * Local neighborhood statistics and adaptive/ROI 2-D filters:
 * MATLAB `rangefilt`, `stdfilt`, `entropyfilt`, `nlfilter`, `roifilt2`, and `wiener2`.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  flatTo2D,
  normalizeAxisParam,
} from '../img-core/types.js';
import { padIndex } from '../img-core/boundary.js';
import { imfilter } from '../img-spatial/nd-convolve.js';

/** Default 3x3 all-ones neighborhood. */
function ones2D(h: number, w: number): Image2D {
  return Array.from({ length: h }, () => new Array<number>(w).fill(1));
}

/** Extracts active `(dr, dc)` offsets for a 2-D binary neighborhood mask. */
function nhoodOffsets2D(fn: string, nhood: Image2D): { dr: Int32Array; dc: Int32Array } {
  const m = assert2DImage(fn, nhood);
  const cr = Math.floor((m.rows - 1) / 2);
  const cc = Math.floor((m.cols - 1) / 2);
  const drList: number[] = [];
  const dcList: number[] = [];
  for (let r = 0; r < m.rows; r++) {
    for (let c = 0; c < m.cols; c++) {
      if (m.data[r * m.cols + c]! !== 0) {
        drList.push(r - cr);
        dcList.push(c - cc);
      }
    }
  }
  if (drList.length === 0) {
    throw new RangeError(`${fn}: neighborhood must contain at least one non-zero entry`);
  }
  return { dr: new Int32Array(drList), dc: new Int32Array(dcList) };
}

/**
 * Computes the local range (`max - min`) of a 2-D image within a neighborhood
 * (MATLAB `rangefilt` parity).
 *
 * Uses symmetric boundary padding and defaults to a 3x3 all-ones neighborhood.
 *
 * @param image - 2-D grayscale image
 * @param nhood - Optional 2-D binary/numeric neighborhood mask (default 3x3 ones)
 * @returns 2-D local range image
 */
export function rangefilt(image: Image2D, nhood: Image2D = ones2D(3, 3)): Image2D {
  const { rows, cols, data } = assert2DImage('rangefilt', image);
  const { dr, dc } = nhoodOffsets2D('rangefilt', nhood);
  const kLen = dr.length;
  const out = new Float64Array(rows * cols);

  for (let r = 0; r < rows; r++) {
    const outBase = r * cols;
    for (let c = 0; c < cols; c++) {
      let lo = Infinity;
      let hi = -Infinity;
      let hasNaN = false;
      for (let k = 0; k < kLen; k++) {
        const mr = padIndex(r + dr[k]!, rows, 'reflect');
        const mc = padIndex(c + dc[k]!, cols, 'reflect');
        const v = data[mr * cols + mc]!;
        if (Number.isNaN(v)) {
          hasNaN = true;
          break;
        }
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      out[outBase + c] = hasNaN ? NaN : hi - lo;
    }
  }
  return flatTo2D(out, rows, cols);
}

/**
 * Computes the local sample standard deviation (`N - 1` denominator) of a 2-D image
 * within a neighborhood (MATLAB `stdfilt` parity).
 *
 * Uses symmetric boundary padding and defaults to a 3x3 all-ones neighborhood.
 *
 * @param image - 2-D grayscale image
 * @param nhood - Optional 2-D binary/numeric neighborhood mask (default 3x3 ones)
 * @returns 2-D local standard deviation image
 */
export function stdfilt(image: Image2D, nhood: Image2D = ones2D(3, 3)): Image2D {
  const { rows, cols, data } = assert2DImage('stdfilt', image);
  const { dr, dc } = nhoodOffsets2D('stdfilt', nhood);
  const kLen = dr.length;
  const denom = kLen > 1 ? kLen - 1 : 1;
  const out = new Float64Array(rows * cols);

  for (let r = 0; r < rows; r++) {
    const outBase = r * cols;
    for (let c = 0; c < cols; c++) {
      // Welford's single-pass algorithm for numerical stability
      let mean = 0;
      let m2 = 0;
      let hasNaN = false;
      for (let k = 0; k < kLen; k++) {
        const mr = padIndex(r + dr[k]!, rows, 'reflect');
        const mc = padIndex(c + dc[k]!, cols, 'reflect');
        const v = data[mr * cols + mc]!;
        if (Number.isNaN(v)) {
          hasNaN = true;
          break;
        }
        const delta = v - mean;
        mean += delta / (k + 1);
        m2 += delta * (v - mean);
      }
      out[outBase + c] = hasNaN ? NaN : kLen <= 1 ? 0 : Math.sqrt(Math.max(0, m2 / denom));
    }
  }
  return flatTo2D(out, rows, cols);
}

/**
 * Computes the local Shannon entropy (`-sum(p * log2(p))`) over a 256-bin histogram
 * within a neighborhood (MATLAB `entropyfilt` parity).
 *
 * Uses symmetric boundary padding and defaults to a 9x9 all-ones neighborhood.
 * Float values in `[0, 1]` are quantized into 256 bins (`round(clamp(v, 0, 1) * 255)`);
 * images whose max exceeds 1 are quantized directly as `round(clamp(v, 0, 255))`.
 *
 * @param image - 2-D grayscale image
 * @param nhood - Optional 2-D binary/numeric neighborhood mask (default 9x9 ones)
 * @returns 2-D local entropy image (in bits)
 */
export function entropyfilt(image: Image2D, nhood: Image2D = ones2D(9, 9)): Image2D {
  const { rows, cols, data } = assert2DImage('entropyfilt', image);
  const { dr, dc } = nhoodOffsets2D('entropyfilt', nhood);
  const kLen = dr.length;

  let maxVal = -Infinity;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (!Number.isNaN(v) && v > maxVal) {
      maxVal = v;
    }
  }
  const scale = maxVal > 1 ? 1 : 255;

  const bins = new Int16Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (Number.isNaN(v)) {
      bins[i] = -1;
    } else {
      const q = Math.round(v * scale);
      bins[i] = q < 0 ? 0 : q > 255 ? 255 : q;
    }
  }

  const out = new Float64Array(rows * cols);
  const hist = new Int32Array(256);
  const touched = new Int32Array(kLen);
  const invN = 1 / kLen;

  for (let r = 0; r < rows; r++) {
    const outBase = r * cols;
    for (let c = 0; c < cols; c++) {
      let touchedCount = 0;
      let localNaN = false;
      for (let k = 0; k < kLen; k++) {
        const mr = padIndex(r + dr[k]!, rows, 'reflect');
        const mc = padIndex(c + dc[k]!, cols, 'reflect');
        const b = bins[mr * cols + mc]!;
        if (b < 0) {
          localNaN = true;
          break;
        }
        if (hist[b] === 0) touched[touchedCount++] = b;
        hist[b] = hist[b]! + 1;
      }

      if (localNaN) {
        for (let t = 0; t < touchedCount; t++) hist[touched[t]!] = 0;
        out[outBase + c] = NaN;
        continue;
      }

      let ent = 0;
      for (let t = 0; t < touchedCount; t++) {
        const b = touched[t]!;
        const p = hist[b]! * invN;
        ent -= p * Math.log2(p);
        hist[b] = 0;
      }
      out[outBase + c] = ent;
    }
  }
  return flatTo2D(out, rows, cols);
}

/**
 * Applies a general sliding-neighborhood nonlinear filter to a 2-D image
 * (MATLAB `nlfilter` parity).
 *
 * Extracts each zero-padded `m x n` block centered at `(r, c)` (with center
 * `(floor((m - 1) / 2), floor((n - 1) / 2))`) and sets output `(r, c)` to `fun(block)`.
 *
 * @param image - 2-D grayscale image
 * @param blockSize - Positive integer or `[m, n]` neighborhood dimensions
 * @param fun - Callback mapping an `m x n` neighborhood patch to a scalar number
 * @returns Filtered 2-D image
 */
export function nlfilter(
  image: Image2D,
  blockSize: number | readonly [number, number],
  fun: (block: Image2D) => number
): Image2D {
  const { rows, cols, data } = assert2DImage('nlfilter', image);
  if (typeof fun !== 'function') {
    throw new TypeError('nlfilter: fun must be a function');
  }
  const dims = normalizeAxisParam('nlfilter', 'blockSize', blockSize, 2);
  const bh = assertImagePositiveInt('nlfilter', 'blockSize[0]', dims[0]);
  const bw = assertImagePositiveInt('nlfilter', 'blockSize[1]', dims[1]);
  const cr = Math.floor((bh - 1) / 2);
  const cc = Math.floor((bw - 1) / 2);

  const out: Image2D = new Array<number[]>(rows);
  for (let r = 0; r < rows; r++) {
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c++) {
      const block: Image2D = new Array<number[]>(bh);
      for (let br = 0; br < bh; br++) {
        const sr = r + br - cr;
        const bRow = new Array<number>(bw);
        if (sr < 0 || sr >= rows) {
          bRow.fill(0);
        } else {
          const base = sr * cols;
          for (let bc = 0; bc < bw; bc++) {
            const sc = c + bc - cc;
            bRow[bc] = sc < 0 || sc >= cols ? 0 : data[base + sc]!;
          }
        }
        block[br] = bRow;
      }
      const val = fun(block);
      if (typeof val !== 'number') {
        throw new TypeError('nlfilter: callback must return a number');
      }
      outRow[c] = val;
    }
    out[r] = outRow;
  }
  return out;
}

/**
 * Filters a region of interest (ROI) in a 2-D image (MATLAB `roifilt2` parity).
 *
 * Supports both MATLAB call forms:
 * - `roifilt2(kernel, image, mask)`: filters `image` with 2-D kernel `kernel` via `imfilter`
 *   and copies filtered pixels only where `mask[r][c] !== 0`.
 * - `roifilt2(image, mask, fun)`: applies custom transform `fun(image)` and copies filtered
 *   pixels only where `mask[r][c] !== 0`.
 *
 * @param first - 2-D filter kernel (kernel form) or 2-D image (callback form)
 * @param second - 2-D image (kernel form) or 2-D binary ROI mask (callback form)
 * @param third - 2-D binary ROI mask (kernel form) or image transform function (callback form)
 * @returns 2-D image filtered inside the ROI and unchanged outside
 */
export function roifilt2(kernel: Image2D, image: Image2D, mask: Image2D): Image2D;
export function roifilt2(image: Image2D, mask: Image2D, fun: (img: Image2D) => Image2D): Image2D;
export function roifilt2(
  first: Image2D,
  second: Image2D,
  third: Image2D | ((img: Image2D) => Image2D)
): Image2D {
  let img: Image2D;
  let maskImg: Image2D;
  let filtered: Image2D;

  if (typeof third === 'function') {
    img = first;
    maskImg = second;
    assert2DImage('roifilt2', img);
    filtered = third(img);
  } else {
    img = second;
    maskImg = third;
    assert2DImage('roifilt2', first);
    assert2DImage('roifilt2', img);
    filtered = imfilter(img, first) as Image2D;
  }

  const orig = assert2DImage('roifilt2', img);
  const m = assert2DImage('roifilt2', maskImg);
  const f = assert2DImage('roifilt2', filtered);
  if (m.rows !== orig.rows || m.cols !== orig.cols) {
    throw new RangeError('roifilt2: mask must have the same shape as image');
  }
  if (f.rows !== orig.rows || f.cols !== orig.cols) {
    throw new RangeError('roifilt2: filtered result must have the same shape as image');
  }

  const out = new Float64Array(orig.data.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = m.data[i]! !== 0 ? f.data[i]! : orig.data[i]!;
  }
  return flatTo2D(out, orig.rows, orig.cols);
}

/**
 * Applies a 2-D adaptive local Wiener noise-removal filter (MATLAB `wiener2` parity).
 *
 * Uses a zero-padded `m x n` neighborhood (default `[3, 3]`) to estimate local mean `mu`
 * and local variance `sigma2 = E[I^2] - mu^2`. When `noise` variance is omitted, estimates
 * it as the mean of all local variances across the image.
 *
 * @param image - 2-D grayscale image
 * @param nhood - Positive integer or `[m, n]` neighborhood size (default `[3, 3]`)
 * @param noise - Optional known additive noise variance (`>= 0`)
 * @returns Adaptively denoised 2-D image
 */
export function wiener2(
  image: Image2D,
  nhood: number | readonly [number, number] = [3, 3],
  noise?: number
): Image2D {
  const { rows, cols, data } = assert2DImage('wiener2', image);
  const dims = normalizeAxisParam('wiener2', 'nhood', nhood, 2);
  const mh = assertImagePositiveInt('wiener2', 'nhood[0]', dims[0]);
  const nw = assertImagePositiveInt('wiener2', 'nhood[1]', dims[1]);
  if (noise !== undefined) {
    const nv = assertImageFiniteNumber('wiener2', 'noise', noise);
    if (nv < 0) {
      throw new RangeError('wiener2: noise variance must be non-negative');
    }
  }

  const cr = Math.floor((mh - 1) / 2);
  const cc = Math.floor((nw - 1) / 2);
  const invN = 1 / (mh * nw);
  const total = rows * cols;
  const localMean = new Float64Array(total);
  const localVar = new Float64Array(total);

  let varSum = 0;
  for (let r = 0; r < rows; r++) {
    const outBase = r * cols;
    for (let c = 0; c < cols; c++) {
      let s1 = 0;
      let s2 = 0;
      for (let dr = 0; dr < mh; dr++) {
        const sr = r + dr - cr;
        if (sr < 0 || sr >= rows) continue;
        const inBase = sr * cols;
        for (let dc = 0; dc < nw; dc++) {
          const sc = c + dc - cc;
          if (sc < 0 || sc >= cols) continue;
          const v = data[inBase + sc]!;
          s1 += v;
          s2 += v * v;
        }
      }
      const mu = s1 * invN;
      const v2 = Math.max(0, s2 * invN - mu * mu);
      const idx = outBase + c;
      localMean[idx] = mu;
      localVar[idx] = v2;
      varSum += v2;
    }
  }

  const noiseVar = noise !== undefined ? noise : varSum / total;
  const out = new Float64Array(total);
  for (let i = 0; i < total; i++) {
    const mu = localMean[i]!;
    const v2 = localVar[i]!;
    if (Number.isNaN(mu) || Number.isNaN(v2) || Number.isNaN(data[i]!)) {
      out[i] = NaN;
      continue;
    }
    if (v2 <= noiseVar || v2 === 0) {
      out[i] = mu;
    } else {
      out[i] = mu + ((v2 - noiseVar) / v2) * (data[i]! - mu);
    }
  }
  return flatTo2D(out, rows, cols);
}
