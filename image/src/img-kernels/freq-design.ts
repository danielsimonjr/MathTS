/**
 * 2-D FIR filter frequency response and design routines:
 * MATLAB `freqz2`, `fsamp2`, `ftrans2` (McClellan transform), `fwind1`, and `fwind2`.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  flatTo2D,
} from '../img-core/types.js';
import { fft2Flat, fftshift2Flat, ifftshift2Flat } from '../img-core/fft-nd.js';

/** Result returned by {@link freqz2}. */
export interface Freqz2Result {
  /** Real part of the 2-D frequency response `H(fx, fy)`. */
  real: Image2D;
  /** Imaginary part of the 2-D frequency response `H(fx, fy)`. */
  imag: Image2D;
  /** Magnitude `|H(fx, fy)|`. */
  magnitude: Image2D;
  /** Normalized horizontal frequencies in `[-1, 1)` (Nyquist = 1). */
  fx: number[];
  /** Normalized vertical frequencies in `[-1, 1)` (Nyquist = 1). */
  fy: number[];
}

/**
 * Computes the 2-D frequency response of a 2-D FIR filter `h` on a regular grid
 * of normalized frequencies `fx, fy in [-1, 1)` (MATLAB `freqz2` parity).
 *
 * Evaluates the zero-phase centered 2-D DTFT (matching MATLAB's centered `freqz2`):
 * `H(fx, fy) = sum_{r, c} h[r][c] * exp(-i * pi * (fy * (r - cy) + fx * (c - cx)))`
 * where `(cy, cx) = (floor(M / 2), floor(N / 2))`.
 *
 * @param h - 2-D FIR impulse response kernel
 * @param nOrDims - Grid size scalar, `[ny, nx]` pair (default `[64, 64]`), or explicit `fx` frequency vector
 * @param n2OrFy - Optional `nx` grid size or explicit `fy` frequency vector
 * @returns `{ real, imag, magnitude, fx, fy }`
 */
export function freqz2(
  h: Image2D,
  nOrDims?: number | readonly number[],
  n2OrFy?: number | readonly number[]
): Freqz2Result {
  const { rows: mh, cols: nh, data: hData } = assert2DImage('freqz2', h);
  const cy = Math.floor(mh / 2);
  const cx = Math.floor(nh / 2);

  // Explicit frequency-vector mode: freqz2(h, fxVec, fyVec)
  if (Array.isArray(nOrDims) && Array.isArray(n2OrFy)) {
    const fx = nOrDims.map((v, i) => assertImageFiniteNumber('freqz2', `fx[${i}]`, v));
    const fy = n2OrFy.map((v, i) => assertImageFiniteNumber('freqz2', `fy[${i}]`, v));
    const ny = fy.length;
    const nx = fx.length;
    const reOut = new Float64Array(ny * nx);
    const imOut = new Float64Array(ny * nx);
    const magOut = new Float64Array(ny * nx);

    for (let iy = 0; iy < ny; iy++) {
      const wy = Math.PI * fy[iy]!;
      for (let ix = 0; ix < nx; ix++) {
        const wx = Math.PI * fx[ix]!;
        let sumRe = 0;
        let sumIm = 0;
        for (let r = 0; r < mh; r++) {
          const dy = r - cy;
          for (let c = 0; c < nh; c++) {
            const dx = c - cx;
            const coeff = hData[r * nh + c]!;
            const angle = -(wy * dy + wx * dx);
            sumRe += coeff * Math.cos(angle);
            sumIm += coeff * Math.sin(angle);
          }
        }
        const idx = iy * nx + ix;
        reOut[idx] = sumRe;
        imOut[idx] = sumIm;
        magOut[idx] = Math.hypot(sumRe, sumIm);
      }
    }
    return {
      real: flatTo2D(reOut, ny, nx),
      imag: flatTo2D(imOut, ny, nx),
      magnitude: flatTo2D(magOut, ny, nx),
      fx,
      fy,
    };
  }

  let ny: number;
  let nx: number;
  if (nOrDims === undefined) {
    ny = 64;
    nx = 64;
  } else if (typeof nOrDims === 'number') {
    if (typeof n2OrFy === 'number') {
      ny = assertImagePositiveInt('freqz2', 'n1', nOrDims);
      nx = assertImagePositiveInt('freqz2', 'n2', n2OrFy);
    } else {
      ny = assertImagePositiveInt('freqz2', 'n', nOrDims);
      nx = ny;
    }
  } else if (Array.isArray(nOrDims) && nOrDims.length === 2) {
    ny = assertImagePositiveInt('freqz2', 'dims[0]', nOrDims[0]);
    nx = assertImagePositiveInt('freqz2', 'dims[1]', nOrDims[1]);
  } else {
    throw new TypeError('freqz2: invalid grid size specification');
  }

  // Build normalized frequency axes matching MATLAB: [-1, 1) with step 2/N
  const fx = new Array<number>(nx);
  const fy = new Array<number>(ny);
  const halfX = Math.floor(nx / 2);
  const halfY = Math.floor(ny / 2);
  for (let i = 0; i < nx; i++) fx[i] = ((i - halfX) * 2) / nx;
  for (let i = 0; i < ny; i++) fy[i] = ((i - halfY) * 2) / ny;

  // Use FFT when grid is at least as large as h; otherwise direct DTFT evaluation
  if (ny >= mh && nx >= nh) {
    const padded = new Float64Array(ny * nx);
    for (let r = 0; r < mh; r++) {
      const dstR = (((r - cy) % ny) + ny) % ny;
      for (let c = 0; c < nh; c++) {
        const dstC = (((c - cx) % nx) + nx) % nx;
        padded[dstR * nx + dstC] = hData[r * nh + c]!;
      }
    }
    const spec = fft2Flat(padded, undefined, ny, nx, false);
    const shiftRe = fftshift2Flat(spec.real, ny, nx);
    const shiftIm = fftshift2Flat(spec.imag, ny, nx);
    const mag = new Float64Array(ny * nx);
    for (let i = 0; i < mag.length; i++) {
      mag[i] = Math.hypot(shiftRe[i]!, shiftIm[i]!);
    }
    return {
      real: flatTo2D(shiftRe, ny, nx),
      imag: flatTo2D(shiftIm, ny, nx),
      magnitude: flatTo2D(mag, ny, nx),
      fx,
      fy,
    };
  }

  return freqz2(h, fx, fy);
}

/**
 * Designs a 2-D FIR filter by the frequency-sampling method (MATLAB `fsamp2` parity).
 *
 * Given a desired centered 2-D frequency response `Hd` (zero frequency at the center),
 * applies `ifftshift`, computes the 2-D inverse DFT, and applies `fftshift` to obtain
 * the real spatial FIR impulse response `h`.
 *
 * @param Hd - Desired 2-D frequency response sampled on a regular grid (zero-frequency centered)
 * @returns Real-valued 2-D FIR filter kernel `h` of the same shape as `Hd`
 */
export function fsamp2(Hd: Image2D): Image2D {
  const { rows, cols, data } = assert2DImage('fsamp2', Hd);
  const shifted = ifftshift2Flat(data, rows, cols);
  const spatial = fft2Flat(shifted, undefined, rows, cols, true);
  const centered = fftshift2Flat(spatial.real, rows, cols);
  return flatTo2D(centered, rows, cols);
}

/** Helper: full 2-D convolution of two flat matrices `A (ah x aw)` and `B (bh x bw)`. */
function fullConv2Flat(
  a: Float64Array,
  ah: number,
  aw: number,
  b: Float64Array,
  bh: number,
  bw: number
): { data: Float64Array; rows: number; cols: number } {
  const oh = ah + bh - 1;
  const ow = aw + bw - 1;
  const out = new Float64Array(oh * ow);
  for (let ar = 0; ar < ah; ar++) {
    for (let ac = 0; ac < aw; ac++) {
      const av = a[ar * aw + ac]!;
      if (av === 0) continue;
      for (let br = 0; br < bh; br++) {
        const dstBase = (ar + br) * ow + ac;
        const bBase = br * bw;
        for (let bc = 0; bc < bw; bc++) {
          out[dstBase + bc] = out[dstBase + bc]! + av * b[bBase + bc]!;
        }
      }
    }
  }
  return { data: out, rows: oh, cols: ow };
}

/**
 * Designs a 2-D FIR filter from a 1-D Type-I zero-phase FIR filter `b` using the
 * McClellan transformation matrix `t` (MATLAB `ftrans2` parity).
 *
 * Uses the exact Chebyshev polynomial recursion `T_0 = [1]`, `T_1 = t`,
 * `T_k = 2 * conv2(t, T_{k-1}) - pad(T_{k-2})`, accumulating `h = sum_{k=0}^n a_k T_k`
 * where `a_0 = b[n]` and `a_k = 2 * b[n - k]` for `k >= 1` (`n = (b.length - 1) / 2`).
 *
 * @param b - 1-D symmetric odd-length Type-I FIR filter coefficients
 * @param t - Optional 2-D McClellan transformation matrix (default standard 3x3 McClellan kernel)
 * @returns 2-D FIR filter kernel
 */
export function ftrans2(
  b: readonly number[],
  t: Image2D = [
    [1 / 8, 1 / 4, 1 / 8],
    [1 / 4, -1 / 2, 1 / 4],
    [1 / 8, 1 / 4, 1 / 8],
  ]
): Image2D {
  if (!Array.isArray(b) || b.length === 0) {
    throw new TypeError('ftrans2: b must be a non-empty 1-D array of filter coefficients');
  }
  for (let i = 0; i < b.length; i++) {
    assertImageFiniteNumber('ftrans2', `b[${i}]`, b[i]);
  }
  if (b.length % 2 === 0) {
    throw new RangeError('ftrans2: 1-D filter b must have odd length (Type-I FIR)');
  }
  const tImg = assert2DImage('ftrans2', t);
  if (tImg.rows % 2 === 0 || tImg.cols % 2 === 0) {
    throw new RangeError('ftrans2: transformation matrix t must have odd dimensions');
  }

  const order = (b.length - 1) / 2;
  if (order === 0) {
    return [[b[0]!]];
  }

  // Convert symmetric Type-I filter b into cosine-series coefficients a[0..order]
  const a = new Float64Array(order + 1);
  a[0] = b[order]!;
  for (let k = 1; k <= order; k++) {
    a[k] = 2 * b[order - k]!;
  }

  const th = tImg.rows;
  const tw = tImg.cols;
  const outH = order * (th - 1) + 1;
  const outW = order * (tw - 1) + 1;
  const out = new Float64Array(outH * outW);

  const addCentered = (
    target: Float64Array,
    tRows: number,
    tCols: number,
    src: Float64Array,
    sRows: number,
    sCols: number,
    scale: number
  ): void => {
    const rOff = Math.floor((tRows - sRows) / 2);
    const cOff = Math.floor((tCols - sCols) / 2);
    for (let r = 0; r < sRows; r++) {
      for (let c = 0; c < sCols; c++) {
        const idx = (r + rOff) * tCols + (c + cOff);
        target[idx] = target[idx]! + scale * src[r * sCols + c]!;
      }
    }
  };

  let prev2: { data: Float64Array; rows: number; cols: number } = {
    data: new Float64Array([1]),
    rows: 1,
    cols: 1,
  };
  let prev1: { data: Float64Array; rows: number; cols: number } = {
    data: new Float64Array(tImg.data),
    rows: th,
    cols: tw,
  };

  addCentered(out, outH, outW, prev2.data, prev2.rows, prev2.cols, a[0]!);
  addCentered(out, outH, outW, prev1.data, prev1.rows, prev1.cols, a[1]!);

  for (let k = 2; k <= order; k++) {
    const conv = fullConv2Flat(tImg.data, th, tw, prev1.data, prev1.rows, prev1.cols);
    for (let i = 0; i < conv.data.length; i++) conv.data[i] = 2 * conv.data[i]!;
    addCentered(conv.data, conv.rows, conv.cols, prev2.data, prev2.rows, prev2.cols, -1);
    addCentered(out, outH, outW, conv.data, conv.rows, conv.cols, a[k]!);
    prev2 = prev1;
    prev1 = conv;
  }

  return flatTo2D(out, outH, outW);
}

/** Extracts or zero-pads the central `winH x winW` region of a centered 2-D impulse response. */
function cropOrPadCentered2D(
  src: Float64Array,
  sRows: number,
  sCols: number,
  tRows: number,
  tCols: number
): Float64Array {
  const out = new Float64Array(tRows * tCols);
  const srcCy = Math.floor(sRows / 2);
  const srcCx = Math.floor(sCols / 2);
  const dstCy = Math.floor(tRows / 2);
  const dstCx = Math.floor(tCols / 2);

  for (let r = 0; r < tRows; r++) {
    const sr = r - dstCy + srcCy;
    if (sr < 0 || sr >= sRows) continue;
    for (let c = 0; c < tCols; c++) {
      const sc = c - dstCx + srcCx;
      if (sc < 0 || sc >= sCols) continue;
      out[r * tCols + c] = src[sr * sCols + sc]!;
    }
  }
  return out;
}

/**
 * Designs a 2-D FIR filter from a desired 2-D frequency response `Hd` using a
 * 2-D window `win` (MATLAB `fwind2` parity).
 *
 * Computes the ideal 2-D impulse response via inverse 2-D DFT of `Hd`, centers and
 * crops it to the size of `win`, and multiplies elementwise by `win`.
 *
 * @param Hd - Desired centered 2-D frequency response
 * @param win - 2-D spatial window matrix
 * @returns Windowed 2-D FIR filter kernel of the same shape as `win`
 */
export function fwind2(Hd: Image2D, win: Image2D): Image2D {
  const hd = assert2DImage('fwind2', Hd);
  const w = assert2DImage('fwind2', win);

  const shifted = ifftshift2Flat(hd.data, hd.rows, hd.cols);
  const spatial = fft2Flat(shifted, undefined, hd.rows, hd.cols, true);
  const hIdeal = fftshift2Flat(spatial.real, hd.rows, hd.cols);

  const cropped = cropOrPadCentered2D(hIdeal, hd.rows, hd.cols, w.rows, w.cols);
  for (let i = 0; i < cropped.length; i++) {
    cropped[i] = cropped[i]! * w.data[i]!;
  }
  return flatTo2D(cropped, w.rows, w.cols);
}

/**
 * Designs a 2-D FIR filter from a desired 2-D frequency response `Hd` using one
 * radially rotated 1-D window `win1` or two separable 1-D windows `(win1, win2)`
 * (MATLAB `fwind1` parity).
 *
 * @param Hd - Desired centered 2-D frequency response
 * @param win1 - 1-D window along rows (or radial 1-D window when `win2` is omitted)
 * @param win2 - Optional second 1-D window along columns for separable outer-product windowing
 * @returns Windowed 2-D FIR filter kernel
 */
export function fwind1(Hd: Image2D, win1: readonly number[], win2?: readonly number[]): Image2D {
  assert2DImage('fwind1', Hd);
  if (!Array.isArray(win1) || win1.length === 0) {
    throw new TypeError('fwind1: win1 must be a non-empty 1-D numeric array');
  }
  for (let i = 0; i < win1.length; i++) {
    assertImageFiniteNumber('fwind1', `win1[${i}]`, win1[i]);
  }

  let win2D: Image2D;
  if (win2 !== undefined) {
    if (!Array.isArray(win2) || win2.length === 0) {
      throw new TypeError('fwind1: win2 must be a non-empty 1-D numeric array');
    }
    for (let i = 0; i < win2.length; i++) {
      assertImageFiniteNumber('fwind1', `win2[${i}]`, win2[i]);
    }
    // Separable outer product win1 (rows) * win2 (cols)
    const m = win1.length;
    const n = win2.length;
    const wBuf = new Float64Array(m * n);
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < n; c++) {
        wBuf[r * n + c] = win1[r]! * win2[c]!;
      }
    }
    win2D = flatTo2D(wBuf, m, n);
  } else {
    // Radially symmetric 2-D window interpolated from 1-D window win1
    const m = win1.length;
    const half = (m - 1) / 2;
    const wBuf = new Float64Array(m * m);
    for (let r = 0; r < m; r++) {
      const dy = r - half;
      for (let c = 0; c < m; c++) {
        const dx = c - half;
        const rad = Math.hypot(dx, dy);
        if (rad > half) {
          wBuf[r * m + c] = 0;
        } else {
          // Linear interpolation in win1 centered at `half`
          const pos = half + rad;
          const lo = Math.floor(pos);
          const hi = Math.min(m - 1, lo + 1);
          const frac = pos - lo;
          wBuf[r * m + c] = win1[lo]! * (1 - frac) + win1[hi]! * frac;
        }
      }
    }
    win2D = flatTo2D(wBuf, m, m);
  }

  return fwind2(Hd, win2D);
}
