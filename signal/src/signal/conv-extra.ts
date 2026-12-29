/**
 * Convolution, correlation, and overlap-add FIR filtering completeness:
 * `convn`, `cconv`, `convmtx`, `corrmtx`, `filter2`, `xcorr2`, `fftfilt`,
 * `fftconvolve`, and `oaconvolve`.
 *
 * All FFT paths are built directly on {@link fftExactFloat64} (power-of-two radix-2
 * or exact Bluestein).
 *
 * @packageDocumentation
 */
import { assertAllocSize } from '../shared/limits.js';
import { conv2, type ConvMode } from './correlation/conv.js';
import { fftCoreFloat64, fftExactFloat64, fftRealCoreFloat64 } from './transforms/fft-core-f64.js';
import {
  axisStrides,
  checkNonNegInt,
  normalizeSignalAxis,
  reshapeToNested,
  shapeSize,
  transformAxisComplex,
  unwrapRealND,
  type NdComplexBuffer,
  type NdRealBuffer,
} from './nd-fft-core.js';

/** Correlation matrix estimation method for {@link corrmtx}, matching MATLAB. */
export type CorrmtxMethod =
  'autocorrelation' | 'prewindowed' | 'postwindowed' | 'covariance' | 'modified';

function validateConvMode(fn: string, mode: unknown): ConvMode {
  if (mode === 'full' || mode === 'same' || mode === 'valid') return mode;
  throw new RangeError(`${fn}: mode must be 'full', 'same', or 'valid' (got ${String(mode)})`);
}

function nextPow2Int(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

/** Trim a flat row-major full-convolution buffer to `'full' | 'same' | 'valid'` along `axes`. */
function trimConvND(
  full: NdRealBuffer,
  shapeA: readonly number[],
  shapeB: readonly number[],
  axes: readonly number[],
  mode: ConvMode
): NdRealBuffer {
  if (mode === 'full') return full;
  const ndim = full.shape.length;
  const starts = new Array<number>(ndim).fill(0);
  const outShape = full.shape.slice();

  if (mode === 'valid') {
    const aCoversB = axes.every((ax) => shapeA[ax] >= shapeB[ax]);
    const bCoversA = axes.every((ax) => shapeB[ax] >= shapeA[ax]);
    if (!aCoversB && !bCoversA) {
      return {
        shape: outShape.map((d, idx) => (axes.includes(idx) ? 0 : d)),
        data: new Float64Array(0),
      };
    }
    for (const ax of axes) {
      const hi = Math.max(shapeA[ax], shapeB[ax]);
      const lo = Math.min(shapeA[ax], shapeB[ax]);
      starts[ax] = lo - 1;
      outShape[ax] = hi - lo + 1;
    }
  } else {
    for (const ax of axes) {
      const la = shapeA[ax];
      const lb = shapeB[ax];
      starts[ax] = Math.floor((lb - 1) / 2);
      outShape[ax] = la;
    }
  }

  const total = shapeSize(outShape);
  const out = new Float64Array(total);
  if (total === 0) return { shape: outShape, data: out };

  const inStrides = new Array<number>(ndim);
  const outStrides = new Array<number>(ndim);
  let sIn = 1;
  let sOut = 1;
  for (let d = ndim - 1; d >= 0; d--) {
    inStrides[d] = sIn;
    outStrides[d] = sOut;
    sIn *= full.shape[d];
    sOut *= outShape[d];
  }

  const coords = new Array<number>(ndim).fill(0);
  for (let idx = 0; idx < total; idx++) {
    let rem = idx;
    let inIdx = 0;
    for (let d = 0; d < ndim; d++) {
      const c = Math.floor(rem / outStrides[d]);
      rem -= c * outStrides[d];
      coords[d] = c;
      inIdx += (c + starts[d]) * inStrides[d];
    }
    out[idx] = full.data[inIdx];
  }
  return { shape: outShape, data: out };
}

/** Validate and resolve convolution axes for `fftconvolve` / `oaconvolve` / `convn`. */
function resolveConvAxes(
  fn: string,
  shapeA: readonly number[],
  shapeB: readonly number[],
  axes?: readonly number[]
): number[] {
  const ndim = shapeA.length;
  if (shapeB.length !== ndim) {
    throw new RangeError(
      `${fn}: inputs must have the same number of dimensions (got ${ndim}-D and ${shapeB.length}-D)`
    );
  }
  const axList =
    axes === undefined
      ? Array.from({ length: ndim }, (_, i) => i)
      : axes.map((a) => normalizeSignalAxis(fn, a, ndim));
  const axSet = new Set(axList);
  if (axSet.size !== axList.length) {
    throw new RangeError(`${fn}: duplicate axis in axes`);
  }
  for (let d = 0; d < ndim; d++) {
    if (!axSet.has(d) && shapeA[d] !== shapeB[d]) {
      throw new RangeError(
        `${fn}: non-convolved axis ${d} lengths must match (got ${shapeA[d]} and ${shapeB[d]})`
      );
    }
  }
  return axList;
}

/** Core N-D FFT convolution over `axes`, returning the full buffer before trimming. */
function fullFftConvolveND(
  fn: string,
  bufA: NdRealBuffer,
  bufB: NdRealBuffer,
  axes: readonly number[]
): NdRealBuffer {
  const ndim = bufA.shape.length;
  const fullShape = bufA.shape.slice();
  const fftLens = new Array<number>(axes.length);
  for (let i = 0; i < axes.length; i++) {
    const ax = axes[i];
    const fullLen = bufA.shape[ax] + bufB.shape[ax] - 1;
    fullShape[ax] = fullLen;
    fftLens[i] = nextPow2Int(fullLen);
  }
  assertAllocSize(fn, fullShape);

  // Fast 1-D path: real-input radix-4 FFT + in-place frequency multiply + flat crop.
  if (ndim === 1 && axes.length === 1) {
    const fullLen = fullShape[0];
    const fftLen = fftLens[0];
    const padA = new Float64Array(fftLen);
    const padB = new Float64Array(fftLen);
    padA.set(bufA.data);
    padB.set(bufB.data);
    const fa1 = fftRealCoreFloat64(padA);
    const fb1 = fftRealCoreFloat64(padB);
    const aRe = fa1.real;
    const aIm = fa1.imag;
    const bRe = fb1.real;
    const bIm = fb1.imag;
    for (let i = 0; i < fftLen; i++) {
      const ar = aRe[i];
      const ai = aIm[i];
      const br = bRe[i];
      const bi = bIm[i];
      aRe[i] = ar * br - ai * bi;
      aIm[i] = ar * bi + ai * br;
    }
    const inv1 = fftCoreFloat64(aRe, aIm, true);
    return { shape: fullShape, data: inv1.real.subarray(0, fullLen) };
  }

  let fa: NdComplexBuffer = {
    shape: bufA.shape.slice(),
    re: bufA.data,
    im: new Float64Array(bufA.data.length),
  };
  let fb: NdComplexBuffer = {
    shape: bufB.shape.slice(),
    re: bufB.data,
    im: new Float64Array(bufB.data.length),
  };

  for (let i = 0; i < axes.length; i++) {
    fa = transformAxisComplex(fa, axes[i], fftLens[i], false, 'backward');
    fb = transformAxisComplex(fb, axes[i], fftLens[i], false, 'backward');
  }

  const totalFft = fa.re.length;
  const prodRe = new Float64Array(totalFft);
  const prodIm = new Float64Array(totalFft);
  for (let i = 0; i < totalFft; i++) {
    prodRe[i] = fa.re[i] * fb.re[i] - fa.im[i] * fb.im[i];
    prodIm[i] = fa.re[i] * fb.im[i] + fa.im[i] * fb.re[i];
  }

  let inv: NdComplexBuffer = { shape: fa.shape, re: prodRe, im: prodIm };
  for (let i = 0; i < axes.length; i++) {
    inv = transformAxisComplex(inv, axes[i], fftLens[i], true, 'backward');
  }

  // Crop from padded FFT shape to exact fullShape
  const fullTotal = shapeSize(fullShape);
  const out = new Float64Array(fullTotal);
  const inStrides = new Array<number>(ndim);
  const outStrides = new Array<number>(ndim);
  let sIn = 1;
  let sOut = 1;
  for (let d = ndim - 1; d >= 0; d--) {
    inStrides[d] = sIn;
    outStrides[d] = sOut;
    sIn *= inv.shape[d];
    sOut *= fullShape[d];
  }
  for (let idx = 0; idx < fullTotal; idx++) {
    let rem = idx;
    let inIdx = 0;
    for (let d = 0; d < ndim; d++) {
      const c = Math.floor(rem / outStrides[d]);
      rem -= c * outStrides[d];
      inIdx += c * inStrides[d];
    }
    out[idx] = inv.re[inIdx];
  }
  return { shape: fullShape, data: out };
}

/** Direct N-D linear convolution for small arrays. */
function fullDirectConvolveND(fn: string, bufA: NdRealBuffer, bufB: NdRealBuffer): NdRealBuffer {
  const ndim = bufA.shape.length;
  const fullShape = bufA.shape.map((d, i) => d + bufB.shape[i] - 1);
  assertAllocSize(fn, fullShape);
  const fullTotal = shapeSize(fullShape);
  const out = new Float64Array(fullTotal);

  const stridesA = new Array<number>(ndim);
  const stridesB = new Array<number>(ndim);
  const stridesOut = new Array<number>(ndim);
  let sA = 1;
  let sB = 1;
  let sO = 1;
  for (let d = ndim - 1; d >= 0; d--) {
    stridesA[d] = sA;
    stridesB[d] = sB;
    stridesOut[d] = sO;
    sA *= bufA.shape[d];
    sB *= bufB.shape[d];
    sO *= fullShape[d];
  }

  const totalA = bufA.data.length;
  const totalB = bufB.data.length;
  const coordA = new Array<number>(ndim);
  const coordB = new Array<number>(ndim);

  for (let ia = 0; ia < totalA; ia++) {
    let rem = ia;
    for (let d = 0; d < ndim; d++) {
      coordA[d] = Math.floor(rem / stridesA[d]);
      rem -= coordA[d] * stridesA[d];
    }
    const va = bufA.data[ia];
    for (let ib = 0; ib < totalB; ib++) {
      let remB = ib;
      let outIdx = 0;
      for (let d = 0; d < ndim; d++) {
        coordB[d] = Math.floor(remB / stridesB[d]);
        remB -= coordB[d] * stridesB[d];
        outIdx += (coordA[d] + coordB[d]) * stridesOut[d];
      }
      out[outIdx] += va * bufB.data[ib];
    }
  }
  return { shape: fullShape, data: out };
}

/**
 * N-dimensional discrete linear convolution, matching MATLAB `convn` and SciPy `convolve`.
 *
 * Uses direct summation for small inputs and exact FFT convolution for larger inputs.
 *
 * @param a - First N-D real array or Matrix
 * @param b - Second N-D real array or Matrix (same rank as `a`)
 * @param mode - Output size mode: `'full'` (default), `'same'`, or `'valid'`
 * @returns Convolved N-D nested array
 */
export function convn(a: number[], b: number[], mode?: ConvMode): number[];
export function convn(a: number[][], b: number[][], mode?: ConvMode): number[][];
export function convn(a: unknown, b: unknown, mode?: ConvMode): unknown;
export function convn(a: unknown, b: unknown, mode: ConvMode = 'full'): unknown {
  const validMode = validateConvMode('convn', mode);
  const bufA = unwrapRealND('convn', a);
  const bufB = unwrapRealND('convn', b);
  const axes = resolveConvAxes('convn', bufA.shape, bufB.shape);
  if (bufA.data.length === 0 || bufB.data.length === 0) return [];
  const full =
    bufA.data.length * bufB.data.length <= 4096
      ? fullDirectConvolveND('convn', bufA, bufB)
      : fullFftConvolveND('convn', bufA, bufB, axes);
  const trimmed = trimConvND(full, bufA.shape, bufB.shape, axes, validMode);
  return reshapeToNested(trimmed.data, trimmed.shape);
}

/**
 * N-dimensional FFT-based convolution, matching `scipy.signal.fftconvolve`.
 *
 * @param a - First N-D real array or Matrix
 * @param b - Second N-D real array or Matrix (same rank as `a`)
 * @param mode - Output size mode: `'full'` (default), `'same'`, or `'valid'`
 * @param axes - Optional axes over which to compute the convolution (default: all axes)
 * @returns Convolved N-D nested array
 */
export function fftconvolve(
  a: number[],
  b: number[],
  mode?: ConvMode,
  axes?: readonly number[]
): number[];
export function fftconvolve(
  a: number[][],
  b: number[][],
  mode?: ConvMode,
  axes?: readonly number[]
): number[][];
export function fftconvolve(
  a: unknown,
  b: unknown,
  mode?: ConvMode,
  axes?: readonly number[]
): unknown;
export function fftconvolve(
  a: unknown,
  b: unknown,
  mode: ConvMode = 'full',
  axes?: readonly number[]
): unknown {
  const validMode = validateConvMode('fftconvolve', mode);
  const bufA = unwrapRealND('fftconvolve', a);
  const bufB = unwrapRealND('fftconvolve', b);
  const axList = resolveConvAxes('fftconvolve', bufA.shape, bufB.shape, axes);
  if (bufA.data.length === 0 || bufB.data.length === 0) return [];
  const full = fullFftConvolveND('fftconvolve', bufA, bufB, axList);
  const trimmed = trimConvND(full, bufA.shape, bufB.shape, axList, validMode);
  return reshapeToNested(trimmed.data, trimmed.shape);
}

/** 1-D overlap-add full linear convolution along one axis. */
function oaConvolve1DFull(longVec: Float64Array, shortVec: Float64Array): Float64Array {
  const nLong = longVec.length;
  const nShort = shortVec.length;
  const fullLen = nLong + nShort - 1;
  const out = new Float64Array(fullLen);

  // Pick a power-of-two FFT block size >= 2 * nShort so step L = nfft - nShort + 1 >= nShort.
  const nfft = nextPow2Int(Math.max(2 * nShort, 64));
  const step = nfft - nShort + 1;

  const hPad = new Float64Array(nfft);
  hPad.set(shortVec);
  const H = fftExactFloat64(hPad, undefined, false);
  const block = new Float64Array(nfft);
  const prodRe = new Float64Array(nfft);
  const prodIm = new Float64Array(nfft);

  for (let start = 0; start < nLong; start += step) {
    const len = Math.min(step, nLong - start);
    block.fill(0);
    for (let i = 0; i < len; i++) block[i] = longVec[start + i];
    const X = fftExactFloat64(block, undefined, false);
    for (let k = 0; k < nfft; k++) {
      prodRe[k] = X.real[k] * H.real[k] - X.imag[k] * H.imag[k];
      prodIm[k] = X.real[k] * H.imag[k] + X.imag[k] * H.real[k];
    }
    const Y = fftExactFloat64(prodRe, prodIm, true);
    const writeLen = Math.min(nfft, fullLen - start);
    for (let i = 0; i < writeLen; i++) {
      out[start + i] += Y.real[i];
    }
  }
  return out;
}

/**
 * Overlap-add FFT convolution, matching `scipy.signal.oaconvolve`.
 *
 * Uses overlap-add block processing for 1-D (or single-axis) convolutions where one input
 * is substantially longer than the other, and N-D FFT convolution otherwise.
 *
 * @param a - First N-D real array or Matrix
 * @param b - Second N-D real array or Matrix (same rank as `a`)
 * @param mode - Output size mode: `'full'` (default), `'same'`, or `'valid'`
 * @param axes - Optional axes over which to compute the convolution (default: all axes)
 * @returns Convolved N-D nested array
 */
export function oaconvolve(
  a: number[],
  b: number[],
  mode?: ConvMode,
  axes?: readonly number[]
): number[];
export function oaconvolve(
  a: number[][],
  b: number[][],
  mode?: ConvMode,
  axes?: readonly number[]
): number[][];
export function oaconvolve(
  a: unknown,
  b: unknown,
  mode?: ConvMode,
  axes?: readonly number[]
): unknown;
export function oaconvolve(
  a: unknown,
  b: unknown,
  mode: ConvMode = 'full',
  axes?: readonly number[]
): unknown {
  const validMode = validateConvMode('oaconvolve', mode);
  const bufA = unwrapRealND('oaconvolve', a);
  const bufB = unwrapRealND('oaconvolve', b);
  const axList = resolveConvAxes('oaconvolve', bufA.shape, bufB.shape, axes);
  if (bufA.data.length === 0 || bufB.data.length === 0) return [];

  // Single-axis overlap-add path when one operand is significantly longer along that axis
  if (axList.length === 1) {
    const ax = axList[0];
    const la = bufA.shape[ax];
    const lb = bufB.shape[ax];
    if (Math.max(la, lb) >= 4 * Math.min(la, lb)) {
      const fullLen = la + lb - 1;
      const fullShape = bufA.shape.slice();
      fullShape[ax] = fullLen;
      const fullData = new Float64Array(shapeSize(fullShape));
      const { outer, inner } = axisStrides(bufA.shape, ax);
      const laneA = new Float64Array(la);
      const laneB = new Float64Array(lb);
      for (let o = 0; o < outer; o++) {
        for (let i = 0; i < inner; i++) {
          for (let k = 0; k < la; k++) laneA[k] = bufA.data[o * la * inner + k * inner + i];
          for (let k = 0; k < lb; k++) laneB[k] = bufB.data[o * lb * inner + k * inner + i];
          const convLane =
            la >= lb ? oaConvolve1DFull(laneA, laneB) : oaConvolve1DFull(laneB, laneA);
          for (let k = 0; k < fullLen; k++) {
            fullData[o * fullLen * inner + k * inner + i] = convLane[k];
          }
        }
      }
      const trimmed = trimConvND(
        { shape: fullShape, data: fullData },
        bufA.shape,
        bufB.shape,
        axList,
        validMode
      );
      return reshapeToNested(trimmed.data, trimmed.shape);
    }
  }

  const full = fullFftConvolveND('oaconvolve', bufA, bufB, axList);
  const trimmed = trimConvND(full, bufA.shape, bufB.shape, axList, validMode);
  return reshapeToNested(trimmed.data, trimmed.shape);
}

/**
 * Modulo-`n` circular convolution of two 1-D signals, matching MATLAB `cconv(a, b, n)`.
 *
 * When `n` is omitted, defaults to `a.length + b.length - 1` (equivalent to linear
 * convolution). Inputs longer than `n` are wrapped modulo `n` before transforming.
 *
 * @param a - First 1-D real vector
 * @param b - Second 1-D real vector
 * @param n - Circular convolution length (default `a.length + b.length - 1`)
 * @returns Circular convolution of length `n`
 */
export function cconv(a: unknown, b: unknown, n?: number): number[] {
  const bufA = unwrapRealND('cconv', a);
  const bufB = unwrapRealND('cconv', b);
  if (bufA.shape.length !== 1 || bufB.shape.length !== 1) {
    throw new RangeError('cconv: inputs must be 1-D vectors');
  }
  const la = bufA.shape[0];
  const lb = bufB.shape[0];
  const nChecked = checkNonNegInt('cconv', 'n', n);
  if (la === 0 || lb === 0) return [];
  const N = nChecked ?? la + lb - 1;
  if (N === 0) return [];

  const aMod = new Float64Array(N);
  const bMod = new Float64Array(N);
  for (let i = 0; i < la; i++) aMod[i % N] += bufA.data[i];
  for (let i = 0; i < lb; i++) bMod[i % N] += bufB.data[i];

  for (let i = 0; i < N; i++) {
    if (aMod[i] !== aMod[i] || bMod[i] !== bMod[i]) {
      return new Array<number>(N).fill(NaN);
    }
  }

  const A = fftExactFloat64(aMod, undefined, false);
  const B = fftExactFloat64(bMod, undefined, false);
  const prodRe = new Float64Array(N);
  const prodIm = new Float64Array(N);
  for (let k = 0; k < N; k++) {
    prodRe[k] = A.real[k] * B.real[k] - A.imag[k] * B.imag[k];
    prodIm[k] = A.real[k] * B.imag[k] + A.imag[k] * B.real[k];
  }
  const inv = fftExactFloat64(prodRe, prodIm, true);
  return Array.from(inv.real);
}

/**
 * Construct the `(h.length + n - 1) x n` Toeplitz convolution matrix for impulse response
 * `h` and signal length `n`, matching MATLAB `convmtx(h, n)` (column vector convention:
 * `convmtx(h, n) * x === conv(h, x)`).
 *
 * @param h - 1-D impulse response vector
 * @param n - Length of the signal to convolve with (non-negative integer)
 * @returns 2-D convolution matrix of shape `(h.length + n - 1) x n`
 */
export function convmtx(h: unknown, n: number): number[][] {
  const buf = unwrapRealND('convmtx', h);
  if (buf.shape.length !== 1) {
    throw new RangeError(`convmtx: h must be a 1-D vector (got ${buf.shape.length}-D)`);
  }
  const cols = checkNonNegInt('convmtx', 'n', n)!;
  const m = buf.shape[0];
  if (m === 0 || cols === 0) return [];
  const rows = m + cols - 1;
  assertAllocSize('convmtx', [rows, cols]);
  const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let j = 0; j < cols; j++) {
    for (let i = 0; i < m; i++) {
      out[i + j][j] = buf.data[i];
    }
  }
  return out;
}

/**
 * Construct the data matrix for autocorrelation/covariance spectral estimation,
 * matching MATLAB `corrmtx(x, m, method)`.
 *
 * The sample covariance estimate is `R = X^T * X` (scaled by `1 / (N - m)` for
 * `'autocorrelation'`, `'prewindowed'`, `'postwindowed'`, and `'covariance'`, and by
 * `1 / (2 * (N - m))` for `'modified'`).
 *
 * @param x - 1-D real data vector of length `N`
 * @param m - Prediction order (`0 <= m < N`)
 * @param method - Windowing method: `'autocorrelation'` (default), `'prewindowed'`,
 *   `'postwindowed'`, `'covariance'`, or `'modified'`
 * @returns Data matrix `X` with `m + 1` columns
 */
export function corrmtx(
  x: unknown,
  m: number,
  method: CorrmtxMethod = 'autocorrelation'
): number[][] {
  const buf = unwrapRealND('corrmtx', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`corrmtx: x must be a 1-D vector (got ${buf.shape.length}-D)`);
  }
  const N = buf.shape[0];
  const order = checkNonNegInt('corrmtx', 'm', m)!;
  if (N === 0) return [];
  if (order >= N) {
    throw new RangeError(`corrmtx: order m (${order}) must be less than signal length (${N})`);
  }
  if (
    method !== 'autocorrelation' &&
    method !== 'prewindowed' &&
    method !== 'postwindowed' &&
    method !== 'covariance' &&
    method !== 'modified'
  ) {
    throw new RangeError(`corrmtx: unknown method '${String(method)}'`);
  }

  const cols = order + 1;
  const totalRows = N + order;
  const scale = method === 'modified' ? 1 / Math.sqrt(2 * (N - order)) : 1 / Math.sqrt(N - order);

  const buildRow = (r: number): number[] => {
    const row = new Array<number>(cols);
    for (let j = 0; j < cols; j++) {
      const idx = r - j;
      row[j] = idx >= 0 && idx < N ? buf.data[idx] * scale : 0;
    }
    return row;
  };

  if (method === 'autocorrelation') {
    assertAllocSize('corrmtx', [totalRows, cols]);
    return Array.from({ length: totalRows }, (_, r) => buildRow(r));
  }
  if (method === 'prewindowed') {
    assertAllocSize('corrmtx', [N, cols]);
    return Array.from({ length: N }, (_, r) => buildRow(r));
  }
  if (method === 'postwindowed') {
    assertAllocSize('corrmtx', [N, cols]);
    return Array.from({ length: N }, (_, i) => buildRow(i + order));
  }
  if (method === 'covariance') {
    const rows = N - order;
    assertAllocSize('corrmtx', [rows, cols]);
    return Array.from({ length: rows }, (_, i) => buildRow(i + order));
  }

  // 'modified': forward covariance rows stacked over reversed (backward) covariance rows.
  const halfRows = N - order;
  assertAllocSize('corrmtx', [2 * halfRows, cols]);
  const forward = Array.from({ length: halfRows }, (_, i) => buildRow(i + order));
  const backward = forward.map((row) => row.slice().reverse());
  return [...forward, ...backward];
}

/** Rotate a 2-D matrix by 180 degrees (`rot90(h, 2)`). */
function rot180(mat: readonly (readonly number[])[]): number[][] {
  const rows = mat.length;
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r++) {
    const src = mat[rows - 1 - r];
    const cols = src.length;
    const dst = new Array<number>(cols);
    for (let c = 0; c < cols; c++) dst[c] = src[cols - 1 - c];
    out[r] = dst;
  }
  return out;
}

/**
 * 2-D digital FIR filter, matching MATLAB `filter2(H, X, shape)`.
 *
 * Rotates the filter kernel `h` by 180 degrees and applies 2-D convolution (`conv2(x, rot180(h), mode)`).
 * Defaults to `mode = 'same'`.
 *
 * @param h - 2-D filter kernel
 * @param x - 2-D input matrix
 * @param mode - Output size mode: `'same'` (default), `'full'`, or `'valid'`
 * @returns Filtered 2-D array
 */
export function filter2(h: unknown, x: unknown, mode: ConvMode = 'same'): number[][] {
  const validMode = validateConvMode('filter2', mode);
  const bufH = unwrapRealND('filter2', h);
  const bufX = unwrapRealND('filter2', x);
  if (bufH.shape.length !== 2 || bufX.shape.length !== 2) {
    throw new RangeError('filter2: h and x must be 2-D arrays');
  }
  if (bufH.data.length === 0 || bufX.data.length === 0) return [];
  const hMat = reshapeToNested(bufH.data, bufH.shape) as number[][];
  const xMat = reshapeToNested(bufX.data, bufX.shape) as number[][];
  return conv2(xMat, rot180(hMat), validMode);
}

/**
 * 2-D cross-correlation of two matrices, matching MATLAB `xcorr2(A, B)`.
 *
 * Computed as `conv2(a, rot180(b), 'full')`, returning a matrix of shape
 * `(rows(a) + rows(b) - 1) x (cols(a) + cols(b) - 1)`.
 *
 * @param a - First 2-D real matrix
 * @param b - Second 2-D real matrix
 * @returns 2-D cross-correlation matrix
 */
export function xcorr2(a: unknown, b: unknown): number[][] {
  const bufA = unwrapRealND('xcorr2', a);
  const bufB = unwrapRealND('xcorr2', b);
  if (bufA.shape.length !== 2 || bufB.shape.length !== 2) {
    throw new RangeError('xcorr2: a and b must be 2-D arrays');
  }
  if (bufA.data.length === 0 || bufB.data.length === 0) return [];
  const aMat = reshapeToNested(bufA.data, bufA.shape) as number[][];
  const bMat = reshapeToNested(bufB.data, bufB.shape) as number[][];
  return conv2(aMat, rot180(bMat), 'full');
}

/**
 * Overlap-add FFT-based FIR filtering, matching MATLAB / Mathcad `fftfilt(b, x, n)`.
 *
 * Filters `x` with FIR coefficients `b` in FFT blocks, producing the same length-`x.length`
 * output as `lfilter(b, [1], x)` in O(N log M) time for long signals.
 *
 * @param b - 1-D FIR filter numerator coefficients
 * @param x - 1-D real input signal
 * @param n - Optional FFT block size hint (rounded up to a power of 2 >= `b.length`)
 * @returns Filtered signal of length `x.length`
 */
export function fftfilt(b: unknown, x: unknown, n?: number): number[] {
  const bufB = unwrapRealND('fftfilt', b);
  const bufX = unwrapRealND('fftfilt', x);
  if (bufB.shape.length !== 1 || bufX.shape.length !== 1) {
    throw new RangeError('fftfilt: b and x must be 1-D vectors');
  }
  const nb = bufB.shape[0];
  const nx = bufX.shape[0];
  if (nx === 0) return [];
  if (nb === 0) return new Array<number>(nx).fill(0);

  if (n !== undefined) {
    if (typeof n !== 'number') {
      throw new TypeError(`fftfilt: n must be a positive integer (got ${typeof n})`);
    }
    if (!Number.isInteger(n) || n < 1) {
      throw new RangeError(`fftfilt: n must be a positive integer (got ${n})`);
    }
    assertAllocSize('fftfilt', [n]);
  }

  for (let i = 0; i < nb; i++) {
    if (bufB.data[i] !== bufB.data[i]) return new Array<number>(nx).fill(NaN);
  }
  for (let i = 0; i < nx; i++) {
    if (bufX.data[i] !== bufX.data[i]) return new Array<number>(nx).fill(NaN);
  }

  let nfft: number;
  if (n === undefined) {
    nfft = nb >= nx ? nextPow2Int(nx + nb - 1) : nextPow2Int(Math.max(2 * nb, 64));
  } else {
    nfft = nextPow2Int(Math.max(n, nb));
    if (nfft === nb) nfft *= 2;
  }
  const step = Math.max(1, nfft - nb + 1);

  const bPad = new Float64Array(nfft);
  bPad.set(bufB.data);
  const B = fftExactFloat64(bPad, undefined, false);

  const out = new Float64Array(nx);
  const block = new Float64Array(nfft);
  const prodRe = new Float64Array(nfft);
  const prodIm = new Float64Array(nfft);

  for (let start = 0; start < nx; start += step) {
    const len = Math.min(step, nx - start);
    block.fill(0);
    for (let i = 0; i < len; i++) block[i] = bufX.data[start + i];
    const X = fftExactFloat64(block, undefined, false);
    for (let k = 0; k < nfft; k++) {
      prodRe[k] = X.real[k] * B.real[k] - X.imag[k] * B.imag[k];
      prodIm[k] = X.real[k] * B.imag[k] + X.imag[k] * B.real[k];
    }
    const Y = fftExactFloat64(prodRe, prodIm, true);
    const writeLen = Math.min(nfft, nx - start);
    for (let i = 0; i < writeLen; i++) {
      out[start + i] += Y.real[i];
    }
  }
  return Array.from(out);
}
