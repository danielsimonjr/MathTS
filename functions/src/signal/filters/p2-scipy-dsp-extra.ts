/**
 * Additional `scipy.signal` DSP utilities (`#1697` / SIG-2-p2 — 15 rows):
 *
 * `lfiltic`, `check_COLA`, `check_NOLA`, `kaiser_atten`, `kaiser_beta`,
 * `correlation_lags`, `correlate2d`, `sepfir2d`, `order_filter`, `firwin_2d`,
 * `gammatone`, `hilbert2`, `iircomb`, `max_len_seq`, `whittaker_henderson`.
 *
 * Pure leaf module; does not import from domain barrels or `factories/`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { kaiserWindow } from '../windows-waveforms/windows.js';
import type { P2RealVec } from './p2-zpk-transforms.js';

/** Window specification accepted by {@link check_COLA}, {@link check_NOLA}, and {@link firwin_2d}. */
export type P2WindowSpec = string | readonly [string, number] | P2RealVec;

/** Output sizing mode for {@link correlation_lags} and {@link correlate2d}. */
export type P2CorrelateMode = 'full' | 'same' | 'valid';

/** Boundary handling mode for {@link correlate2d}. */
export type P2Correlate2DBoundary = 'fill' | 'wrap' | 'symm';

/** Options for {@link correlate2d}. */
export interface Correlate2DOptions {
  /** Output size mode: `'full'` (default), `'same'`, or `'valid'`. */
  mode?: P2CorrelateMode;
  /** Boundary condition: `'fill'` (default), `'wrap'`, or `'symm'`. */
  boundary?: P2Correlate2DBoundary;
  /** Fill value when `boundary === 'fill'` (default `0`). */
  fillvalue?: number;
}

/** Options for {@link firwin_2d}. */
export interface Firwin2DOptions {
  /** Cutoff frequency (or sorted array of cutoff edges) in units of `fs / 2` (or Hz when `fs` is given). */
  fc?: number | P2RealVec;
  /** Sampling frequency (default `2`). */
  fs?: number;
  /** If `true`, design a circularly symmetric 2-D filter (default `false`). */
  circular?: boolean;
  /** Whether DC (`0 Hz`) is in the passband (default `true`). */
  passZero?: boolean;
  /** Normalize filter gain at band center to `1` (default `true`). */
  scale?: boolean;
}

/** Options for {@link gammatone}. */
export interface GammatoneOptions {
  /** Filter order for `'fir'` mode (`1..24`, default `4`). */
  order?: number;
  /** Number of taps for `'fir'` mode (default `max(floor(fs * 0.015), 15)`). */
  numtaps?: number;
  /** Sampling frequency in Hz (default `2` when `freq` is normalized, or explicit Hz). */
  fs?: number;
}

/** Options for {@link iircomb}. */
export interface IirCombOptions {
  /** Comb filter type: `'notch'` (default) or `'peak'`. */
  ftype?: 'notch' | 'peak';
  /** Sampling frequency (default `2.0`). */
  fs?: number;
  /** Whether DC (`0 Hz`) is passed (`true`) or notched (`false`, default `false`). */
  passZero?: boolean;
}

/** Options for {@link max_len_seq}. */
export interface MaxLenSeqOptions {
  /** Initial binary register state of length `nbits` (default all ones). */
  state?: readonly (number | boolean)[];
  /** Number of samples to generate (default `2^nbits - 1`). */
  length?: number;
  /** Custom feedback tap indices in `[0, nbits]`. */
  taps?: readonly number[];
}

/** Result of {@link max_len_seq}. */
export interface MaxLenSeqResult {
  /** Generated binary maximum-length sequence (`0` / `1`). */
  seq: number[];
  /** Final shift-register state of length `nbits`. */
  state: number[];
}

/** Options for {@link whittaker_henderson}. */
export interface WhittakerHendersonOptions {
  /** Smoothing penalty `λ >= 0` or `'reml'` (default `'reml'`, profiled REML selection). */
  lamb?: number | 'reml';
  /** Difference penalty order `>= 1` (default `2`). */
  order?: number;
  /** Optional non-negative observation weights (same length as `signal`). */
  weights?: P2RealVec;
}

/** Result of {@link whittaker_henderson}. */
export interface WhittakerHendersonResult {
  /** Smoothed signal vector. */
  x: number[];
  /** Applied smoothing parameter `λ`. */
  lamb: number;
}

// ---------------------------------------------------------------------------
// Internal validation & window helpers
// ---------------------------------------------------------------------------

function toNumVec(vec: unknown, fn: string, label: string, allowNonFinite = false): number[] {
  if (vec instanceof Float64Array) {
    const arr = Array.from(vec);
    if (!allowNonFinite && arr.some((v) => !Number.isFinite(v))) {
      throw new RangeError(`${fn}: ${label} must contain finite numbers`);
    }
    return arr;
  }
  if (!Array.isArray(vec)) {
    throw new TypeError(`${fn}: ${label} must be an array`);
  }
  const out = new Array<number>(vec.length);
  for (let i = 0; i < vec.length; i++) {
    const v = vec[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: ${label} elements must be numbers`);
    }
    if (!allowNonFinite && !Number.isFinite(v)) {
      throw new RangeError(`${fn}: ${label} elements must be finite`);
    }
    out[i] = v;
  }
  return out;
}

function toMatrix2D(mat: unknown, fn: string, label: string): number[][] {
  if (!Array.isArray(mat)) {
    throw new TypeError(`${fn}: ${label} must be a 2-D array`);
  }
  if (mat.length === 0) {
    throw new RangeError(`${fn}: ${label} must not be empty`);
  }
  const first = toNumVec(mat[0], fn, `${label}[0]`);
  if (first.length === 0) {
    throw new RangeError(`${fn}: ${label} rows must not be empty`);
  }
  const cols = first.length;
  const out: number[][] = new Array(mat.length);
  out[0] = first;
  for (let r = 1; r < mat.length; r++) {
    const row = toNumVec(mat[r], fn, `${label}[${r}]`);
    if (row.length !== cols) {
      throw new RangeError(`${fn}: ${label} rows must all have equal length (${cols})`);
    }
    out[r] = row;
  }
  return out;
}

function sincNorm(x: number): number {
  return x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
}

/** Generate a 1-D SciPy-compatible window of length `M` (`fftbins = true` periodic, `false` symmetric). */
function evalScipyWindow(spec: P2WindowSpec, M: number, fftbins: boolean, fn: string): number[] {
  if (spec instanceof Float64Array || (Array.isArray(spec) && typeof spec[0] === 'number')) {
    const arr = toNumVec(spec, fn, 'window');
    if (arr.length !== M) {
      throw new RangeError(`${fn}: window array length (${arr.length}) must equal ${M}`);
    }
    return arr;
  }
  if (M <= 0) return [];
  if (M === 1) return [1];

  let name: string;
  let param: number | undefined;
  if (typeof spec === 'string') {
    name = spec.toLowerCase();
  } else if (Array.isArray(spec) && spec.length === 2 && typeof spec[0] === 'string') {
    name = spec[0].toLowerCase();
    const rawParam = spec[1];
    if (typeof rawParam !== 'number' || !Number.isFinite(rawParam)) {
      throw new TypeError(`${fn}: window parameter must be a finite number`);
    }
    param = rawParam;
  } else {
    throw new TypeError(`${fn}: invalid window specification`);
  }

  const N = fftbins ? M + 1 : M;
  const denom = N - 1;
  const full = new Array<number>(N);

  if (name === 'boxcar' || name === 'rect' || name === 'rectangular') {
    return new Array<number>(M).fill(1);
  }
  if (name === 'hann' || name === 'hanning') {
    for (let i = 0; i < N; i++) full[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / denom);
    return full.slice(0, M);
  }
  if (name === 'hamming') {
    for (let i = 0; i < N; i++) full[i] = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / denom);
    return full.slice(0, M);
  }
  if (name === 'blackman') {
    for (let i = 0; i < N; i++) {
      const t = (2 * Math.PI * i) / denom;
      full[i] = 0.42 - 0.5 * Math.cos(t) + 0.08 * Math.cos(2 * t);
    }
    return full.slice(0, M);
  }
  if (name === 'bartlett') {
    const half = denom / 2;
    for (let i = 0; i < N; i++) full[i] = 1 - Math.abs((i - half) / half);
    return full.slice(0, M);
  }
  if (name === 'triang') {
    for (let i = 0; i < N; i++) {
      if (N % 2 === 1) {
        const half = (N + 1) / 2;
        full[i] = i < half ? (i + 1) / half : (N - i) / half;
      } else {
        const half = N / 2;
        full[i] = i < half ? (2 * i + 1) / N : (2 * (N - i) - 1) / N;
      }
    }
    return full.slice(0, M);
  }
  if (name === 'kaiser') {
    const beta = param ?? 8.6;
    const kw = kaiserWindow(N, beta);
    return kw.slice(0, M);
  }
  if (name === 'tukey') {
    const alpha = param ?? 0.5;
    if (alpha <= 0) return new Array<number>(M).fill(1);
    if (alpha >= 1) return evalScipyWindow('hann', M, fftbins, fn);
    const width = Math.floor((alpha * denom) / 2);
    for (let i = 0; i < N; i++) {
      if (i < width + 1) {
        full[i] = 0.5 * (1 + Math.cos(Math.PI * (-1 + (2 * i) / (alpha * denom))));
      } else if (i < N - width - 1) {
        full[i] = 1;
      } else {
        full[i] = 0.5 * (1 + Math.cos(Math.PI * (-2 / alpha + 1 + (2 * i) / (alpha * denom))));
      }
    }
    return full.slice(0, M);
  }
  if (name === 'flattop') {
    for (let i = 0; i < N; i++) {
      const t = (2 * Math.PI * i) / denom;
      full[i] =
        0.21557895 -
        0.41663158 * Math.cos(t) +
        0.277263158 * Math.cos(2 * t) -
        0.083578947 * Math.cos(3 * t) +
        0.006947368 * Math.cos(4 * t);
    }
    return full.slice(0, M);
  }
  throw new RangeError(`${fn}: unsupported window name "${name}"`);
}

// ===========================================================================
// Row 38: lfiltic (scipy.signal.lfiltic)
// ===========================================================================

/**
 * Construct Direct-Form II transposed initial state `zi` for `lfilter` given
 * past outputs `y` and optional past inputs `x` (`scipy.signal.lfiltic`).
 *
 * `y` is ordered `[y[-1], y[-2], ...]` and `x` is ordered `[x[-1], x[-2], ...]`.
 *
 * @param b - Numerator filter coefficients.
 * @param a - Denominator filter coefficients (`a[0] !== 0`).
 * @param y - Past output samples `[y[-1], y[-2], ...]`.
 * @param x - Optional past input samples `[x[-1], x[-2], ...]` (defaults to zeros).
 */
export function lfiltic(b: P2RealVec, a: P2RealVec, y: P2RealVec, x?: P2RealVec): number[] {
  const bArr = toNumVec(b, 'lfiltic', 'b');
  const aArr = toNumVec(a, 'lfiltic', 'a');
  const yArr = toNumVec(y, 'lfiltic', 'y');
  if (aArr.length === 0) {
    throw new RangeError('lfiltic: there must be at least one a coefficient');
  }
  if (aArr[0] === 0) {
    throw new RangeError('lfiltic: first a filter coefficient must be nonzero');
  }
  const N = aArr.length - 1;
  const M = bArr.length - 1;
  const K = Math.max(M, N);
  const xPad = new Array<number>(Math.max(0, M)).fill(0);
  if (x !== undefined) {
    const xIn = toNumVec(x, 'lfiltic', 'x');
    for (let i = 0; i < Math.min(xIn.length, M); i++) xPad[i] = xIn[i];
  }
  const yPad = new Array<number>(Math.max(0, N)).fill(0);
  for (let i = 0; i < Math.min(yArr.length, N); i++) yPad[i] = yArr[i];

  const zi = new Array<number>(K).fill(0);
  for (let m = 0; m < M; m++) {
    let s = 0;
    for (let j = 0; j < M - m; j++) s += bArr[m + 1 + j] * xPad[j];
    zi[m] = s;
  }
  for (let m = 0; m < N; m++) {
    let s = 0;
    for (let j = 0; j < N - m; j++) s += aArr[m + 1 + j] * yPad[j];
    zi[m] -= s;
  }
  if (aArr[0] !== 1) {
    for (let i = 0; i < K; i++) zi[i] /= aArr[0];
  }
  return zi;
}

// ===========================================================================
// Rows 8, 9: check_COLA, check_NOLA (scipy.signal.check_COLA / check_NOLA)
// ===========================================================================

function validateOverlapArgs(fn: string, nperseg: number, noverlap: number, tol: number): number {
  if (typeof nperseg !== 'number' || !Number.isInteger(nperseg) || nperseg < 1) {
    throw new RangeError(`${fn}: nperseg must be a positive integer`);
  }
  if (
    typeof noverlap !== 'number' ||
    !Number.isInteger(noverlap) ||
    noverlap < 0 ||
    noverlap >= nperseg
  ) {
    throw new RangeError(`${fn}: noverlap must be an integer with 0 <= noverlap < nperseg`);
  }
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`${fn}: tol must be finite and >= 0`);
  }
  return nperseg - noverlap;
}

/**
 * Check whether the Constant Overlap-Add (COLA) constraint is satisfied for
 * STFT synthesis (`scipy.signal.check_COLA`).
 *
 * @param window - Window name, `[name, param]`, or length-`nperseg` sample vector.
 * @param nperseg - Segment length (`>= 1`).
 * @param noverlap - Overlap between adjacent segments (`0 <= noverlap < nperseg`).
 * @param tol - Relative variance tolerance (default `1e-10`).
 */
export function check_COLA(
  window: P2WindowSpec,
  nperseg: number,
  noverlap: number,
  tol = 1e-10
): boolean {
  const step = validateOverlapArgs('check_COLA', nperseg, noverlap, tol);
  const w = evalScipyWindow(window, nperseg, true, 'check_COLA');
  const bins = new Float64Array(step);
  for (let i = 0; i < nperseg; i++) {
    bins[i % step] += w[i];
  }
  let mean = 0;
  for (let i = 0; i < step; i++) mean += bins[i];
  mean /= step;
  if (Math.abs(mean) <= tol) return false;
  let maxDev = 0;
  for (let i = 0; i < step; i++) {
    const d = Math.abs(bins[i] - mean);
    if (d > maxDev) maxDev = d;
  }
  return maxDev / Math.abs(mean) < tol;
}

/**
 * Check whether the Nonzero Overlap-Add (NOLA) constraint is satisfied for
 * least-squares STFT inversion (`scipy.signal.check_NOLA`).
 *
 * @param window - Window name, `[name, param]`, or length-`nperseg` sample vector.
 * @param nperseg - Segment length (`>= 1`).
 * @param noverlap - Overlap between adjacent segments (`0 <= noverlap < nperseg`).
 * @param tol - Minimum squared-sum threshold (default `1e-10`).
 */
export function check_NOLA(
  window: P2WindowSpec,
  nperseg: number,
  noverlap: number,
  tol = 1e-10
): boolean {
  const step = validateOverlapArgs('check_NOLA', nperseg, noverlap, tol);
  const w = evalScipyWindow(window, nperseg, true, 'check_NOLA');
  const bins = new Float64Array(step);
  for (let i = 0; i < nperseg; i++) {
    bins[i % step] += w[i] * w[i];
  }
  let minVal = Infinity;
  for (let i = 0; i < step; i++) {
    if (bins[i] < minVal) minVal = bins[i];
  }
  return minVal > tol;
}

// ===========================================================================
// Rows 34, 35: kaiser_atten, kaiser_beta
// ===========================================================================

/**
 * Compute stopband attenuation (dB) of a Kaiser-windowed FIR filter
 * (`scipy.signal.kaiser_atten`).
 *
 * @param numtaps - Number of filter taps (`>= 1`).
 * @param width - Normalized transition width (fraction of Nyquist).
 */
export function kaiser_atten(numtaps: number, width: number): number {
  if (typeof numtaps !== 'number' || !Number.isFinite(numtaps)) {
    throw new TypeError('kaiser_atten: numtaps must be a finite number');
  }
  if (typeof width !== 'number' || !Number.isFinite(width)) {
    throw new TypeError('kaiser_atten: width must be a finite number');
  }
  return 2.285 * (numtaps - 1) * Math.PI * width + 7.95;
}

/**
 * Compute the Kaiser window shape parameter `beta` for a desired stopband
 * attenuation `a` in dB (`scipy.signal.kaiser_beta`).
 *
 * @param a - Desired stopband attenuation in dB.
 */
export function kaiser_beta(a: number): number {
  if (typeof a !== 'number' || !Number.isFinite(a)) {
    throw new TypeError('kaiser_beta: a must be a finite number');
  }
  if (a > 50) return 0.1102 * (a - 8.7);
  if (a > 21) return 0.5842 * (a - 21) ** 0.4 + 0.07886 * (a - 21);
  return 0.0;
}

// ===========================================================================
// Rows 12, 11, 51, 49: correlation_lags, correlate2d, sepfir2d, order_filter
// ===========================================================================

/**
 * Compute integer lag indices for 1-D cross-correlation of sequences of lengths
 * `in1Len` and `in2Len` (`scipy.signal.correlation_lags`).
 *
 * @param in1Len - Length of first input (`>= 0`).
 * @param in2Len - Length of second input (`>= 0`).
 * @param mode - `'full'` (default), `'same'`, or `'valid'`.
 */
export function correlation_lags(
  in1Len: number,
  in2Len: number,
  mode: P2CorrelateMode = 'full'
): number[] {
  if (typeof in1Len !== 'number' || !Number.isInteger(in1Len) || in1Len < 0) {
    throw new RangeError('correlation_lags: in1Len must be a non-negative integer');
  }
  if (typeof in2Len !== 'number' || !Number.isInteger(in2Len) || in2Len < 0) {
    throw new RangeError('correlation_lags: in2Len must be a non-negative integer');
  }
  if (mode !== 'full' && mode !== 'same' && mode !== 'valid') {
    throw new RangeError("correlation_lags: mode must be 'full', 'same', or 'valid'");
  }
  const fullLen = in1Len + in2Len - 1;
  if (in1Len === 0 || in2Len === 0) return [];
  const full = new Array<number>(fullLen);
  for (let i = 0; i < fullLen; i++) full[i] = i - (in2Len - 1);
  if (mode === 'full') return full;
  if (mode === 'same') {
    const start = Math.floor((in2Len - 1) / 2);
    return full.slice(start, start + in1Len);
  }
  // mode === 'valid'
  const minLen = Math.min(in1Len, in2Len);
  const outLen = Math.max(in1Len, in2Len) - minLen + 1;
  const start = minLen - 1;
  return full.slice(start, start + outLen);
}

function sample2DBoundary(
  A: readonly (readonly number[])[],
  r: number,
  c: number,
  boundary: P2Correlate2DBoundary,
  fillvalue: number
): number {
  const h = A.length;
  const w = A[0].length;
  if (r >= 0 && r < h && c >= 0 && c < w) return A[r][c];
  if (boundary === 'fill') return fillvalue;
  const resolveAxis = (idx: number, len: number): number => {
    if (boundary === 'wrap') {
      const m = idx % len;
      return m < 0 ? m + len : m;
    }
    // boundary === 'symm' (half-sample reflect: d c b a | a b c d | d c b a)
    if (len === 1) return 0;
    const period = 2 * len;
    let m = idx % period;
    if (m < 0) m += period;
    return m < len ? m : period - 1 - m;
  };
  return A[resolveAxis(r, h)][resolveAxis(c, w)];
}

/**
 * 2-D discrete cross-correlation of two matrices (`scipy.signal.correlate2d`).
 *
 * Supports `mode: 'full' | 'same' | 'valid'` and `boundary: 'fill' | 'wrap' | 'symm'`
 * matching SciPy 1.18.1 conventions.
 *
 * @param in1 - First 2-D numeric array.
 * @param in2 - Second 2-D numeric array (kernel).
 * @param opts - Optional `{ mode, boundary, fillvalue }`.
 */
export function correlate2d(
  in1: readonly P2RealVec[],
  in2: readonly P2RealVec[],
  opts?: Correlate2DOptions
): number[][] {
  const A = toMatrix2D(in1, 'correlate2d', 'in1');
  const B = toMatrix2D(in2, 'correlate2d', 'in2');
  const mode = opts?.mode ?? 'full';
  const boundary = opts?.boundary ?? 'fill';
  const fillvalue = opts?.fillvalue ?? 0;
  if (mode !== 'full' && mode !== 'same' && mode !== 'valid') {
    throw new RangeError("correlate2d: mode must be 'full', 'same', or 'valid'");
  }
  if (boundary !== 'fill' && boundary !== 'wrap' && boundary !== 'symm') {
    throw new RangeError("correlate2d: boundary must be 'fill', 'wrap', or 'symm'");
  }
  if (typeof fillvalue !== 'number' || !Number.isFinite(fillvalue)) {
    throw new TypeError('correlate2d: fillvalue must be a finite number');
  }

  const ha = A.length;
  const wa = A[0].length;
  const hb = B.length;
  const wb = B[0].length;

  let outH: number;
  let outW: number;
  let rOff: number;
  let cOff: number;

  if (mode === 'full') {
    outH = ha + hb - 1;
    outW = wa + wb - 1;
    rOff = 0;
    cOff = 0;
  } else if (mode === 'same') {
    outH = ha;
    outW = wa;
    rOff = Math.floor(hb / 2);
    cOff = Math.floor(wb / 2);
  } else {
    // valid
    if (ha < hb || wa < wb) {
      throw new RangeError('correlate2d: valid mode requires in1 dimensions >= in2 dimensions');
    }
    outH = ha - hb + 1;
    outW = wa - wb + 1;
    rOff = hb - 1;
    cOff = wb - 1;
  }

  const out: number[][] = Array.from({ length: outH }, () => new Array<number>(outW));
  for (let r = 0; r < outH; r++) {
    const rBase = r + rOff - (hb - 1);
    for (let c = 0; c < outW; c++) {
      const cBase = c + cOff - (wb - 1);
      let acc = 0;
      for (let i = 0; i < hb; i++) {
        for (let j = 0; j < wb; j++) {
          acc += sample2DBoundary(A, rBase + i, cBase + j, boundary, fillvalue) * B[i][j];
        }
      }
      out[r][c] = acc;
    }
  }
  return out;
}

/**
 * Separable 2-D FIR convolution with odd-length row and column kernels using
 * symmetric boundary reflection (`scipy.signal.sepfir2d`).
 *
 * Convolves each row with `hrow` (horizontal) and each column with `hcol`
 * (vertical) with half-sample symmetric boundary reflection matching SciPy 1.18.1.
 *
 * @param input - Input 2-D numeric array.
 * @param hrow - Odd-length 1-D horizontal filter kernel.
 * @param hcol - Odd-length 1-D vertical filter kernel.
 */
export function sepfir2d(
  input: readonly P2RealVec[],
  hrow: P2RealVec,
  hcol: P2RealVec
): number[][] {
  const A = toMatrix2D(input, 'sepfir2d', 'input');
  const hr = toNumVec(hrow, 'sepfir2d', 'hrow');
  const hc = toNumVec(hcol, 'sepfir2d', 'hcol');
  if (hr.length === 0 || hr.length % 2 === 0 || hc.length === 0 || hc.length % 2 === 0) {
    throw new RangeError('sepfir2d: hrow and hcol must have odd positive lengths');
  }
  const h = A.length;
  const w = A[0].length;
  const radC = (hr.length - 1) >> 1;
  const radR = (hc.length - 1) >> 1;

  const reflectIdx = (idx: number, len: number): number => {
    if (idx >= 0 && idx < len) return idx;
    if (len === 1) return 0;
    const period = 2 * len;
    let m = idx % period;
    if (m < 0) m += period;
    return m < len ? m : period - 1 - m;
  };

  // Horizontal convolution along columns with hrow
  const tmp: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      let acc = 0;
      for (let k = -radC; k <= radC; k++) {
        // Convolution: A[r, c - k] * hr[radC + k]
        acc += A[r][reflectIdx(c - k, w)] * hr[radC + k];
      }
      tmp[r][c] = acc;
    }
  }

  // Vertical convolution along rows with hcol
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      let acc = 0;
      for (let k = -radR; k <= radR; k++) {
        acc += tmp[reflectIdx(r - k, h)][c] * hc[radR + k];
      }
      out[r][c] = acc;
    }
  }
  return out;
}

/**
 * 1-D or 2-D order-statistic filter over an odd-shaped binary `domain` mask
 * (`scipy.signal.order_filter`).
 *
 * Out-of-bounds entries are zero-padded and the `rank`-th smallest value
 * (0-based) within the nonzero mask entries is selected at every position.
 *
 * @param a - 1-D or 2-D numeric input array.
 * @param domain - Odd-shaped mask (same rank as `a`) whose nonzero entries define the neighborhood.
 * @param rank - 0-based order statistic index (`0 <= rank < countNonzero(domain)`).
 */
export function order_filter(a: P2RealVec, domain: P2RealVec, rank: number): number[];
export function order_filter(
  a: readonly P2RealVec[],
  domain: readonly P2RealVec[],
  rank: number
): number[][];
export function order_filter(
  a: P2RealVec | readonly P2RealVec[],
  domain: P2RealVec | readonly P2RealVec[],
  rank: number
): number[] | number[][] {
  if (typeof rank !== 'number' || !Number.isInteger(rank) || rank < 0) {
    throw new RangeError('order_filter: rank must be a non-negative integer');
  }
  if (a instanceof Float64Array || (Array.isArray(a) && a.length > 0 && typeof a[0] === 'number')) {
    const arr = toNumVec(a, 'order_filter', 'a');
    const dom = toNumVec(domain, 'order_filter', 'domain');
    if (dom.length === 0 || dom.length % 2 === 0) {
      throw new RangeError('order_filter: each dimension of domain must have odd length');
    }
    const rad = (dom.length - 1) >> 1;
    const offsets: number[] = [];
    for (let k = 0; k < dom.length; k++) {
      if (dom[k] !== 0) offsets.push(k - rad);
    }
    if (rank >= offsets.length) {
      throw new RangeError(
        `order_filter: rank ${rank} out of bounds for ${offsets.length} nonzero domain entries`
      );
    }
    const out = new Array<number>(arr.length);
    const buf = new Array<number>(offsets.length);
    for (let i = 0; i < arr.length; i++) {
      for (let j = 0; j < offsets.length; j++) {
        const idx = i + offsets[j];
        buf[j] = idx >= 0 && idx < arr.length ? arr[idx] : 0;
      }
      buf.sort((u, v) => u - v);
      out[i] = buf[rank];
    }
    return out;
  }

  const mat = toMatrix2D(a, 'order_filter', 'a');
  const dom = toMatrix2D(domain, 'order_filter', 'domain');
  const dh = dom.length;
  const dw = dom[0].length;
  if (dh % 2 === 0 || dw % 2 === 0) {
    throw new RangeError('order_filter: each dimension of domain must have odd length');
  }
  const radR = (dh - 1) >> 1;
  const radC = (dw - 1) >> 1;
  const offsets: [number, number][] = [];
  for (let r = 0; r < dh; r++) {
    for (let c = 0; c < dw; c++) {
      if (dom[r][c] !== 0) offsets.push([r - radR, c - radC]);
    }
  }
  if (rank >= offsets.length) {
    throw new RangeError(
      `order_filter: rank ${rank} out of bounds for ${offsets.length} nonzero domain entries`
    );
  }
  const h = mat.length;
  const w = mat[0].length;
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  const buf = new Array<number>(offsets.length);
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      for (let j = 0; j < offsets.length; j++) {
        const nr = r + offsets[j][0];
        const nc = c + offsets[j][1];
        buf[j] = nr >= 0 && nr < h && nc >= 0 && nc < w ? mat[nr][nc] : 0;
      }
      buf.sort((u, v) => u - v);
      out[r][c] = buf[rank];
    }
  }
  return out;
}

// ===========================================================================
// Row 20: firwin_2d (scipy.signal.firwin_2d)
// ===========================================================================

function firwin1DGeneral(
  numtaps: number,
  cutoffIn: number | P2RealVec,
  window: P2WindowSpec,
  fs: number,
  passZero: boolean,
  scale: boolean,
  fn: string
): number[] {
  if (!Number.isInteger(numtaps) || numtaps < 1) {
    throw new RangeError(`${fn}: numtaps must be a positive integer`);
  }
  const nyq = 0.5 * fs;
  const rawCutoffs = typeof cutoffIn === 'number' ? [cutoffIn] : toNumVec(cutoffIn, fn, 'fc');
  if (rawCutoffs.length === 0) {
    throw new RangeError(`${fn}: cutoff fc must not be empty`);
  }
  const cutoffs = rawCutoffs.map((c) => c / nyq);
  for (let i = 0; i < cutoffs.length; i++) {
    if (cutoffs[i] <= 0 || cutoffs[i] >= 1) {
      throw new RangeError(`${fn}: cutoff frequencies must lie strictly in (0, fs/2)`);
    }
    if (i > 0 && cutoffs[i] <= cutoffs[i - 1]) {
      throw new RangeError(`${fn}: cutoff frequencies must be strictly increasing`);
    }
  }

  const passNyquist = (cutoffs.length % 2 === 1) !== passZero;
  if (passNyquist && numtaps % 2 === 0) {
    throw new RangeError(`${fn}: filter with passband at Nyquist requires odd numtaps`);
  }

  const edges: number[] = [];
  if (passZero) edges.push(0);
  for (let i = 0; i < cutoffs.length; i++) edges.push(cutoffs[i]);
  if (passNyquist) edges.push(1);

  const alpha = 0.5 * (numtaps - 1);
  const h = new Array<number>(numtaps).fill(0);
  for (let b = 0; b < edges.length; b += 2) {
    const left = edges[b];
    const right = edges[b + 1];
    for (let n = 0; n < numtaps; n++) {
      const m = n - alpha;
      h[n] += right * sincNorm(right * m) - left * sincNorm(left * m);
    }
  }

  const win = evalScipyWindow(window, numtaps, false, fn);
  for (let n = 0; n < numtaps; n++) h[n] *= win[n];

  if (scale) {
    const left = edges[0];
    const right = edges[1];
    const scaleFreq = left === 0 ? 0 : right === 1 ? 1 : 0.5 * (left + right);
    let s = 0;
    for (let n = 0; n < numtaps; n++) {
      s += h[n] * Math.cos(Math.PI * (n - alpha) * scaleFreq);
    }
    if (Math.abs(s) > 1e-15) {
      for (let n = 0; n < numtaps; n++) h[n] /= s;
    }
  }
  return h;
}

/**
 * 2-D FIR filter design using the window method (`scipy.signal.firwin_2d`).
 *
 * Designs either a separable outer-product 2-D kernel (`circular: false`, default,
 * returning shape `[hsize[0], hsize[1]]`) or a circularly symmetric 2-D kernel
 * (`circular: true`, returning shape `[hsize[1], hsize[0]]` matching SciPy 1.18.1).
 *
 * @param hsize - Two-element kernel size `[h0, h1]`.
 * @param window - Single window spec (when `circular: true`) or `[winRow, winCol]` pair.
 * @param opts - `{ fc, fs, circular, passZero, scale }`.
 */
export function firwin_2d(
  hsize: readonly [number, number],
  window: P2WindowSpec | readonly [P2WindowSpec, P2WindowSpec],
  opts?: Firwin2DOptions
): number[][] {
  if (!Array.isArray(hsize) || hsize.length !== 2) {
    throw new RangeError('firwin_2d: hsize must be a 2-element tuple [h0, h1]');
  }
  const [h0, h1] = hsize;
  if (!Number.isInteger(h0) || h0 < 1 || !Number.isInteger(h1) || h1 < 1) {
    throw new RangeError('firwin_2d: hsize entries must be positive integers');
  }
  const fs = opts?.fs ?? 2;
  const circular = opts?.circular ?? false;
  const passZero = opts?.passZero ?? true;
  const scale = opts?.scale ?? true;
  const fc = opts?.fc;
  if (fc === undefined) {
    throw new RangeError('firwin_2d: cutoff frequency fc must be provided');
  }

  if (circular) {
    const winSpec: P2WindowSpec =
      Array.isArray(window) && typeof window[0] === 'string' && typeof window[1] === 'number'
        ? [window[0], window[1]]
        : typeof window === 'string' || window instanceof Float64Array
          ? window
          : toNumVec(window, 'firwin_2d', 'window');
    const nR = Math.max(h0, h1) * 8;
    const winR = firwin1DGeneral(nR, fc, winSpec, fs, passZero, scale, 'firwin_2d');
    const stepX = h0 === 1 ? 0 : 2 / (h0 - 1);
    const stepY = h1 === 1 ? 0 : 2 / (h1 - 1);
    const out: number[][] = Array.from({ length: h1 }, () => new Array<number>(h0));
    for (let r = 0; r < h1; r++) {
      const y = h1 === 1 ? -1 : -1 + r * stepY;
      for (let c = 0; c < h0; c++) {
        const x = h0 === 1 ? -1 : -1 + c * stepX;
        const rad = Math.hypot(x, y);
        if (rad <= 0) {
          out[r][c] = winR[0];
        } else if (rad >= 1) {
          out[r][c] = winR[nR - 1];
        } else {
          const pos = rad * (nR - 1);
          const idx = Math.floor(pos);
          const frac = pos - idx;
          out[r][c] = winR[idx] * (1 - frac) + winR[Math.min(nR - 1, idx + 1)] * frac;
        }
      }
    }
    return out;
  }

  if (!Array.isArray(window) || window.length !== 2) {
    throw new RangeError(
      'firwin_2d: separable mode requires window to be a 2-element [rowWin, colWin] tuple'
    );
  }
  const rowFilter = firwin1DGeneral(h0, fc, window[0], fs, passZero, scale, 'firwin_2d');
  const colFilter = firwin1DGeneral(h1, fc, window[1], fs, passZero, scale, 'firwin_2d');
  const out: number[][] = Array.from({ length: h0 }, (_, r) =>
    Array.from({ length: h1 }, (_, c) => rowFilter[r] * colFilter[c])
  );
  return out;
}

// ===========================================================================
// Row 24: gammatone (scipy.signal.gammatone)
// ===========================================================================

function hzToErb(hz: number): number {
  return hz / 9.26449 + 24.7;
}

function factorialFloat(n: number): number {
  let acc = 1;
  for (let i = 2; i <= n; i++) acc *= i;
  return acc;
}

/**
 * Design an auditory FIR or 4th-order IIR gammatone filter
 * (`scipy.signal.gammatone`).
 *
 * Matches SciPy 1.18.1 exact ERB bandwidth (`1.019 * (freq / 9.26449 + 24.7)`)
 * and center-frequency unity normalization.
 *
 * @param freq - Center frequency (`0 < freq < fs / 2`).
 * @param ftype - `'fir'` or `'iir'`.
 * @param opts - Optional `{ order, numtaps, fs }`.
 */
export function gammatone(
  freq: number,
  ftype: 'fir' | 'iir',
  opts?: GammatoneOptions
): { b: number[]; a: number[] } {
  if (typeof freq !== 'number' || !Number.isFinite(freq)) {
    throw new TypeError('gammatone: freq must be a finite number');
  }
  if (ftype !== 'fir' && ftype !== 'iir') {
    throw new RangeError("gammatone: ftype must be 'fir' or 'iir'");
  }
  const fs = opts?.fs ?? 2.0;
  if (typeof fs !== 'number' || !Number.isFinite(fs) || fs <= 0) {
    throw new RangeError('gammatone: fs must be finite and > 0');
  }
  if (!(freq > 0 && freq < fs / 2)) {
    throw new RangeError(`gammatone: freq must lie in (0, fs/2) = (0, ${fs / 2})`);
  }

  if (ftype === 'fir') {
    const order = opts?.order ?? 4;
    if (!Number.isInteger(order) || order <= 0 || order > 24) {
      throw new RangeError('gammatone: order must be an integer in 1..24');
    }
    const numtaps = opts?.numtaps ?? Math.max(Math.floor(fs * 0.015), 15);
    if (!Number.isInteger(numtaps) || numtaps < 1) {
      throw new RangeError('gammatone: numtaps must be a positive integer');
    }
    const bw = 1.019 * hzToErb(freq);
    const scaleFactor = (2 * (2 * Math.PI * bw) ** order) / factorialFloat(order - 1) / fs;
    const b = new Array<number>(numtaps);
    for (let i = 0; i < numtaps; i++) {
      const t = i / fs;
      b[i] =
        t ** (order - 1) *
        Math.exp(-2 * Math.PI * bw * t) *
        Math.cos(2 * Math.PI * freq * t) *
        scaleFactor;
    }
    return { b, a: [1.0] };
  }

  // ftype === 'iir' (Slaney 4th-order IIR gammatone)
  const T = 1 / fs;
  const bw = 2 * Math.PI * 1.019 * hzToErb(freq);
  const fr = 2 * freq * Math.PI * T;
  const bwT = bw * T;
  const eNeg = Math.exp(-bwT);
  const cosFr = Math.cos(fr);
  const sinFr = Math.sin(fr);

  const cMulL = (a: [number, number], b: [number, number]): [number, number] => [
    a[0] * b[0] - a[1] * b[1],
    a[0] * b[1] + a[1] * b[0],
  ];
  const cAddL = (a: [number, number], b: [number, number]): [number, number] => [
    a[0] + b[0],
    a[1] + b[1],
  ];
  const cDivL = (a: [number, number], b: [number, number]): [number, number] => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  };

  const g5: [number, number] = [Math.cos(2 * fr), Math.sin(2 * fr)];
  const g1: [number, number] = [-2 * T * g5[0], -2 * T * g5[1]];
  const g2: [number, number] = [2 * T * eNeg * cosFr, 2 * T * eNeg * sinFr];
  const g3 = Math.sqrt(3 + 2 ** 1.5) * sinFr;
  const g4 = Math.sqrt(3 - 2 ** 1.5) * sinFr;

  const scaleC = (v: [number, number], s: number): [number, number] => [v[0] * s, v[1] * s];
  let gNum = cAddL(g1, scaleC(g2, cosFr - g4));
  gNum = cMulL(gNum, cAddL(g1, scaleC(g2, cosFr + g4)));
  gNum = cMulL(gNum, cAddL(g1, scaleC(g2, cosFr - g3)));
  gNum = cMulL(gNum, cAddL(g1, scaleC(g2, cosFr + g3)));

  const baseDen: [number, number] = [
    -2 * Math.exp(-2 * bwT) - 2 * g5[0] + 2 * (1 + g5[0]) * eNeg,
    -2 * g5[1] + 2 * g5[1] * eNeg,
  ];
  const d2 = cMulL(baseDen, baseDen);
  const d4 = cMulL(d2, d2);
  const gComplex = cDivL(gNum, d4);
  const g = Math.hypot(gComplex[0], gComplex[1]);

  const T4 = T ** 4;
  const b = [
    T4 / g,
    (-4 * T4 * Math.cos(fr)) / Math.exp(bwT) / g,
    (6 * T4 * Math.cos(2 * fr)) / Math.exp(2 * bwT) / g,
    (-4 * T4 * Math.cos(3 * fr)) / Math.exp(3 * bwT) / g,
    (T4 * Math.cos(4 * fr)) / Math.exp(4 * bwT) / g,
  ];
  const a = [
    1,
    (-8 * Math.cos(fr)) / Math.exp(bwT),
    (4 * (4 + 3 * Math.cos(2 * fr))) / Math.exp(2 * bwT),
    (-8 * (6 * Math.cos(fr) + Math.cos(3 * fr))) / Math.exp(3 * bwT),
    (2 * (18 + 16 * Math.cos(2 * fr) + Math.cos(4 * fr))) / Math.exp(4 * bwT),
    (-8 * (6 * Math.cos(fr) + Math.cos(3 * fr))) / Math.exp(5 * bwT),
    (4 * (4 + 3 * Math.cos(2 * fr))) / Math.exp(6 * bwT),
    (-8 * Math.cos(fr)) / Math.exp(7 * bwT),
    Math.exp(-8 * bwT),
  ];
  return { b, a };
}

// ===========================================================================
// Row 25: hilbert2 (scipy.signal.hilbert2)
// ===========================================================================

/**
 * Compute the 2-D single-orthant analytic signal of a real 2-D array
 * (`scipy.signal.hilbert2`).
 *
 * Returns a `[N0][N1]` matrix of `Complex` values matching SciPy 1.18.1.
 *
 * @param x - Real 2-D input array.
 * @param N - Optional FFT size `n` (square) or `[n0, n1]`.
 */
export function hilbert2(
  x: readonly P2RealVec[],
  N?: number | readonly [number, number]
): Complex[][] {
  const mat = toMatrix2D(x, 'hilbert2', 'x');
  const h = mat.length;
  const w = mat[0].length;
  let n0 = h;
  let n1 = w;
  if (N !== undefined) {
    if (typeof N === 'number') {
      if (!Number.isInteger(N) || N < 1)
        throw new RangeError('hilbert2: N must be a positive integer');
      n0 = N;
      n1 = N;
    } else if (Array.isArray(N) && N.length === 2) {
      [n0, n1] = N;
      if (!Number.isInteger(n0) || n0 < 1 || !Number.isInteger(n1) || n1 < 1) {
        throw new RangeError('hilbert2: N tuple entries must be positive integers');
      }
    } else {
      throw new TypeError('hilbert2: N must be a positive integer or [n0, n1] tuple');
    }
  }

  // 2-D forward FFT (row-wise then column-wise)
  const re = Array.from({ length: n0 }, () => new Float64Array(n1));
  const im = Array.from({ length: n0 }, () => new Float64Array(n1));
  const copyH = Math.min(h, n0);
  const copyW = Math.min(w, n1);
  for (let r = 0; r < copyH; r++) {
    const row = new Float64Array(n1);
    for (let c = 0; c < copyW; c++) row[c] = mat[r][c];
    const f = fftExactFloat64(row, undefined, false);
    re[r].set(f.real);
    im[r].set(f.imag);
  }
  const colRe = new Float64Array(n0);
  const colIm = new Float64Array(n0);
  for (let c = 0; c < n1; c++) {
    for (let r = 0; r < n0; r++) {
      colRe[r] = re[r][c];
      colIm[r] = im[r][c];
    }
    const f = fftExactFloat64(colRe, colIm, false);
    for (let r = 0; r < n0; r++) {
      re[r][c] = f.real[r];
      im[r][c] = f.imag[r];
    }
  }

  // Exact SciPy 1.18.1 hilbert2 frequency multipliers
  const k0 = Math.floor((n0 + 1) / 2);
  const k1 = Math.floor((n1 + 1) / 2);
  for (let r = 0; r < n0; r++) {
    const m0 = r === 0 ? 1 : r < k0 ? 2 : 0;
    for (let c = 0; c < n1; c++) {
      const m1 = c === 0 ? 1 : c < k1 ? 2 : 0;
      const mult = m0 * m1;
      re[r][c] *= mult;
      im[r][c] *= mult;
    }
  }

  // 2-D inverse FFT (column-wise then row-wise)
  for (let c = 0; c < n1; c++) {
    for (let r = 0; r < n0; r++) {
      colRe[r] = re[r][c];
      colIm[r] = im[r][c];
    }
    const f = fftExactFloat64(colRe, colIm, true);
    for (let r = 0; r < n0; r++) {
      re[r][c] = f.real[r];
      im[r][c] = f.imag[r];
    }
  }
  const out: Complex[][] = new Array(n0);
  for (let r = 0; r < n0; r++) {
    const f = fftExactFloat64(re[r], im[r], true);
    const row = new Array<Complex>(n1);
    for (let c = 0; c < n1; c++) row[c] = new Complex(f.real[c], f.imag[c]);
    out[r] = row;
  }
  return out;
}

// ===========================================================================
// Row 27: iircomb (scipy.signal.iircomb)
// ===========================================================================

/**
 * Design an IIR notching or peaking comb filter (`scipy.signal.iircomb`).
 *
 * @param w0 - Fundamental notch/peak frequency (`0 < w0 < fs / 2`; `fs` must be divisible by `w0`).
 * @param Q - Quality factor (`> 0`).
 * @param opts - Optional `{ ftype: 'notch' | 'peak', fs, passZero }`.
 */
export function iircomb(
  w0: number,
  Q: number,
  opts?: IirCombOptions
): { b: number[]; a: number[] } {
  if (typeof w0 !== 'number' || !Number.isFinite(w0)) {
    throw new TypeError('iircomb: w0 must be a finite number');
  }
  if (typeof Q !== 'number' || !Number.isFinite(Q) || Q <= 0) {
    throw new RangeError('iircomb: Q must be finite and > 0');
  }
  const ftype = opts?.ftype ?? 'notch';
  if (ftype !== 'notch' && ftype !== 'peak') {
    throw new RangeError("iircomb: ftype must be 'notch' or 'peak'");
  }
  const fs = opts?.fs ?? 2.0;
  if (typeof fs !== 'number' || !Number.isFinite(fs) || fs <= 0) {
    throw new RangeError('iircomb: fs must be finite and > 0');
  }
  if (!(w0 > 0 && w0 < fs / 2)) {
    throw new RangeError(`iircomb: w0 must lie in (0, fs/2) = (0, ${fs / 2})`);
  }
  const passZero = opts?.passZero ?? false;

  const N = Math.round(fs / w0);
  if (Math.abs(w0 - fs / N) / fs > 1e-14) {
    throw new RangeError('iircomb: fs must be divisible by w0');
  }

  const wRad = (2 * Math.PI * w0) / fs;
  const wDelta = wRad / Q;
  const G0 = ftype === 'notch' ? 1 : 0;
  const G = ftype === 'notch' ? 0 : 1;
  const beta = Math.tan((N * wDelta) / 4);

  const ax = (1 - beta) / (1 + beta);
  const bx = (G0 + G * beta) / (1 + beta);
  const cx = (G0 - G * beta) / (1 + beta);

  const negCoef = (ftype === 'peak' && passZero) || (ftype === 'notch' && !passZero);
  const sgn = negCoef ? -1 : 1;

  const b = new Array<number>(N + 1).fill(0);
  const a = new Array<number>(N + 1).fill(0);
  b[0] = bx;
  b[N] = sgn * cx;
  a[0] = 1;
  a[N] = sgn * ax;
  return { b, a };
}

// ===========================================================================
// Row 43: max_len_seq (scipy.signal.max_len_seq)
// ===========================================================================

const MLS_TAPS: Readonly<Record<number, readonly number[]>> = {
  2: [1],
  3: [2],
  4: [3],
  5: [3],
  6: [5],
  7: [6],
  8: [7, 6, 1],
  9: [5],
  10: [7],
  11: [9],
  12: [11, 10, 4],
  13: [12, 11, 8],
  14: [13, 12, 2],
  15: [14],
  16: [15, 13, 4],
  17: [14],
  18: [11],
  19: [18, 17, 14],
  20: [17],
  21: [19],
  22: [21],
  23: [18],
  24: [23, 22, 17],
  25: [22],
  26: [25, 24, 20],
  27: [26, 25, 22],
  28: [25],
  29: [27],
  30: [29, 28, 7],
  31: [28],
  32: [31, 30, 10],
};

/**
 * Generate a binary Maximum Length Sequence (MLS) via a linear-feedback shift
 * register (`scipy.signal.max_len_seq`).
 *
 * @param nbits - Number of shift-register bits (`2..32` with default taps).
 * @param opts - Optional `{ state, length, taps }`.
 */
export function max_len_seq(nbits: number, opts?: MaxLenSeqOptions): MaxLenSeqResult {
  if (typeof nbits !== 'number' || !Number.isInteger(nbits) || nbits < 1) {
    throw new RangeError('max_len_seq: nbits must be a positive integer');
  }
  let taps: number[];
  if (opts?.taps === undefined) {
    const def = MLS_TAPS[nbits];
    if (!def) {
      throw new RangeError('max_len_seq: nbits must be between 2 and 32 when taps is omitted');
    }
    taps = def.slice();
  } else {
    if (!Array.isArray(opts.taps) || opts.taps.length === 0) {
      throw new RangeError('max_len_seq: taps must be a non-empty array');
    }
    const uniq = new Set<number>();
    for (let i = 0; i < opts.taps.length; i++) {
      const t = opts.taps[i];
      if (!Number.isInteger(t) || t < 0 || t > nbits) {
        throw new RangeError(`max_len_seq: tap ${t} must be an integer in [0, ${nbits}]`);
      }
      uniq.add(t);
    }
    taps = Array.from(uniq).sort((a, b) => b - a);
  }

  const nMax = 2 ** nbits - 1;
  const length = opts?.length ?? nMax;
  if (typeof length !== 'number' || !Number.isInteger(length) || length < 0) {
    throw new RangeError('max_len_seq: length must be a non-negative integer');
  }

  const state = new Uint8Array(nbits);
  if (opts?.state === undefined) {
    state.fill(1);
  } else {
    if (!Array.isArray(opts.state) || opts.state.length !== nbits) {
      throw new RangeError(`max_len_seq: state must be an array of length ${nbits}`);
    }
    let anyOne = false;
    for (let i = 0; i < nbits; i++) {
      const bit = opts.state[i] ? 1 : 0;
      state[i] = bit;
      if (bit === 1) anyOne = true;
    }
    if (!anyOne) {
      throw new RangeError('max_len_seq: state must not be all zeros');
    }
  }

  const seq = new Array<number>(length);
  let idx = 0;
  for (let i = 0; i < length; i++) {
    let feedback = state[idx];
    seq[i] = feedback;
    for (let t = 0; t < taps.length; t++) {
      feedback ^= state[(idx + taps[t]) % nbits];
    }
    state[idx] = feedback;
    idx = (idx + 1) % nbits;
  }

  const finalState = new Array<number>(nbits);
  for (let i = 0; i < nbits; i++) {
    finalState[i] = state[(idx + i) % nbits];
  }
  return { seq, state: finalState };
}

// ===========================================================================
// Row 58: whittaker_henderson (scipy.signal.whittaker_henderson)
// ===========================================================================

function differenceCoeffs(order: number): number[] {
  let coeffs = [1];
  for (let k = 0; k < order; k++) {
    const next = new Array<number>(coeffs.length + 1).fill(0);
    for (let i = 0; i < coeffs.length; i++) {
      next[i] -= coeffs[i];
      next[i + 1] += coeffs[i];
    }
    coeffs = next;
  }
  return coeffs;
}

/**
 * Factorize and solve symmetric positive-definite banded system `A x = rhs`
 * stored in lower band format `band[j * n + i] = A_{i + j, i}` for `0 <= j <= bw`.
 */
function solveSpdBanded(
  band: Float64Array,
  n: number,
  bw: number,
  rhs: Float64Array
): { x: Float64Array; logdet: number } {
  const L = new Float64Array(band);
  let logdet = 0;
  for (let i = 0; i < n; i++) {
    const diag = L[i];
    if (!(diag > 0)) {
      throw new RangeError('whittaker_henderson: penalty matrix is not positive definite');
    }
    const lii = Math.sqrt(diag);
    L[i] = lii;
    logdet += 2 * Math.log(lii);
    const maxJ = Math.min(bw, n - 1 - i);
    for (let j = 1; j <= maxJ; j++) {
      L[j * n + i] /= lii;
    }
    for (let j = 1; j <= maxJ; j++) {
      const lji = L[j * n + i];
      const col = i + j;
      const maxK = Math.min(bw - j, n - 1 - col);
      for (let k = 0; k <= maxK; k++) {
        L[k * n + col] -= L[(j + k) * n + i] * lji;
      }
    }
  }

  // Forward substitution L y = rhs
  const y = new Float64Array(rhs);
  for (let i = 0; i < n; i++) {
    const yi = y[i] / L[i];
    y[i] = yi;
    const maxJ = Math.min(bw, n - 1 - i);
    for (let j = 1; j <= maxJ; j++) {
      y[i + j] -= L[j * n + i] * yi;
    }
  }

  // Backward substitution L^T x = y
  const x = new Float64Array(y);
  for (let i = n - 1; i >= 0; i--) {
    let sum = x[i];
    const maxJ = Math.min(bw, n - 1 - i);
    for (let j = 1; j <= maxJ; j++) {
      sum -= L[j * n + i] * x[i + j];
    }
    x[i] = sum / L[i];
  }
  return { x, logdet };
}

function buildDtDBand(n: number, order: number): Float64Array {
  const d = differenceCoeffs(order);
  const band = new Float64Array((order + 1) * n);
  const rows = n - order;
  for (let r = 0; r < rows; r++) {
    for (let a = 0; a <= order; a++) {
      const col = r + a;
      for (let b = a; b <= order; b++) {
        band[(b - a) * n + col] += d[a] * d[b];
      }
    }
  }
  return band;
}

function logdetDDt(n: number, order: number): number {
  // D D^T is symmetric positive definite banded of size m = n - order with bandwidth `order`
  const m = n - order;
  const d = differenceCoeffs(order);
  const band = new Float64Array((order + 1) * m);
  for (let j = 0; j <= order; j++) {
    let dot = 0;
    for (let k = 0; k <= order - j; k++) dot += d[k] * d[k + j];
    for (let i = 0; i < m - j; i++) {
      band[j * m + i] = dot;
    }
  }
  const zeros = new Float64Array(m);
  return solveSpdBanded(band, m, order, zeros).logdet;
}

/**
 * Whittaker–Henderson penalized least-squares graduation / smoothing filter
 * (`scipy.signal.whittaker_henderson`).
 *
 * Solves `(W + λ D_d^T D_d) x = W y` using exact banded Cholesky factorization
 * and supports automatic profiled REML selection when `lamb === 'reml'` (default),
 * matching SciPy 1.18.1.
 *
 * @param signal - 1-D data vector of length `>= order + 1`.
 * @param opts - Optional `{ lamb, order, weights }`.
 */
export function whittaker_henderson(
  signal: P2RealVec,
  opts?: WhittakerHendersonOptions
): WhittakerHendersonResult {
  const order = opts?.order ?? 2;
  if (typeof order !== 'number' || !Number.isInteger(order) || order < 1) {
    throw new RangeError('whittaker_henderson: order must be an integer >= 1');
  }
  const hasWeights = opts?.weights !== undefined;
  const yRaw = toNumVec(signal, 'whittaker_henderson', 'signal', hasWeights);
  const n = yRaw.length;
  if (n < order + 1) {
    throw new RangeError(
      `whittaker_henderson: signal length (${n}) must be >= order + 1 (${order + 1})`
    );
  }

  let wVec: Float64Array | null = null;
  const y = new Float64Array(n);
  if (hasWeights && opts?.weights !== undefined) {
    const wArr = toNumVec(opts.weights, 'whittaker_henderson', 'weights');
    if (wArr.length !== n) {
      throw new RangeError('whittaker_henderson: weights length must match signal length');
    }
    wVec = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      if (wArr[i] < 0) throw new RangeError('whittaker_henderson: weights must be non-negative');
      wVec[i] = wArr[i];
      if (!Number.isFinite(yRaw[i])) {
        if (wArr[i] !== 0) {
          throw new RangeError('whittaker_henderson: weights must be 0 where signal is non-finite');
        }
        y[i] = 0;
      } else {
        y[i] = yRaw[i];
      }
    }
  } else {
    for (let i = 0; i < n; i++) y[i] = yRaw[i];
  }

  const lambOpt = opts?.lamb ?? 'reml';
  const dtd = buildDtDBand(n, order);
  const rhs = new Float64Array(n);
  for (let i = 0; i < n; i++) rhs[i] = wVec !== null ? wVec[i] * y[i] : y[i];

  const solveForLamb = (lam: number): { x: Float64Array; logdet: number } => {
    const band = new Float64Array((order + 1) * n);
    for (let i = 0; i < band.length; i++) band[i] = lam * dtd[i];
    for (let i = 0; i < n; i++) band[i] += wVec !== null ? wVec[i] : 1;
    return solveSpdBanded(band, n, order, rhs);
  };

  if (typeof lambOpt === 'number') {
    if (!Number.isFinite(lambOpt) || lambOpt < 0) {
      throw new RangeError('whittaker_henderson: lamb must be finite and >= 0 or "reml"');
    }
    if (lambOpt === 0) {
      return { x: Array.from(y), lamb: 0 };
    }
    const { x } = solveForLamb(lambOpt);
    return { x: Array.from(x), lamb: lambOpt };
  }

  if (lambOpt !== 'reml') {
    throw new RangeError('whittaker_henderson: lamb must be "reml" or a non-negative number');
  }

  // Profiled REML maximization via Brent minimization of -REML(exp(logLamb))
  const ldDtD = logdetDDt(n, order);
  const dCoefs = differenceCoeffs(order);
  const negReml = (logLam: number): number => {
    const lam = Math.exp(logLam);
    const { x, logdet } = solveForLamb(lam);
    let r2 = 0;
    for (let i = 0; i < n; i++) {
      const res = y[i] - x[i];
      r2 += wVec !== null ? wVec[i] * res * res : res * res;
    }
    let pen = 0;
    for (let r = 0; r < n - order; r++) {
      let diff = 0;
      for (let k = 0; k <= order; k++) diff += dCoefs[k] * x[r + k];
      pen += diff * diff;
    }
    r2 += lam * pen;
    if (!(r2 > 0)) return 1e300;
    const m = n - order;
    const val = m * (1 + Math.log(r2 / m)) - m * logLam - ldDtD + logdet;
    return 0.5 * val;
  };

  // Coarse grid bracket in [-15, 25] then Brent's method for tight optimum
  let bestT = 0;
  let bestF = Infinity;
  for (let t = -14; t <= 24; t += 1) {
    const f = negReml(t);
    if (f < bestF) {
      bestF = f;
      bestT = t;
    }
  }
  let a = bestT - 2;
  let b = bestT + 2;
  let xB = bestT;
  let wB = xB;
  let vB = xB;
  let fx = negReml(xB);
  let fw = fx;
  let fv = fx;
  const cg = 0.3819660112501051;
  let dStep = 0;
  let eStep = 0;
  for (let iter = 0; iter < 80; iter++) {
    const xm = 0.5 * (a + b);
    const tol1 = 1e-8 * Math.abs(xB) + 1e-10;
    const tol2 = 2 * tol1;
    if (Math.abs(xB - xm) <= tol2 - 0.5 * (b - a)) break;
    let useGolden = true;
    if (Math.abs(eStep) > tol1) {
      const r = (xB - wB) * (fx - fv);
      let q = (xB - vB) * (fx - fw);
      let p = (xB - vB) * q - (xB - wB) * r;
      q = 2 * (q - r);
      if (q > 0) p = -p;
      q = Math.abs(q);
      const etemp = eStep;
      eStep = dStep;
      if (Math.abs(p) < Math.abs(0.5 * q * etemp) && p > q * (a - xB) && p < q * (b - xB)) {
        dStep = p / q;
        const u = xB + dStep;
        if (u - a < tol2 || b - u < tol2) dStep = xm >= xB ? tol1 : -tol1;
        useGolden = false;
      }
    }
    if (useGolden) {
      eStep = xB >= xm ? a - xB : b - xB;
      dStep = cg * eStep;
    }
    const u = Math.abs(dStep) >= tol1 ? xB + dStep : xB + (dStep >= 0 ? tol1 : -tol1);
    const fu = negReml(u);
    if (fu <= fx) {
      if (u >= xB) a = xB;
      else b = xB;
      vB = wB;
      fv = fw;
      wB = xB;
      fw = fx;
      xB = u;
      fx = fu;
    } else {
      if (u < xB) a = u;
      else b = u;
      if (fu <= fw || wB === xB) {
        vB = wB;
        fv = fw;
        wB = u;
        fw = fu;
      } else if (fu <= fv || vB === xB || vB === wB) {
        vB = u;
        fv = fu;
      }
    }
  }

  const optLamb = Math.exp(xB);
  const { x } = solveForLamb(optLamb);
  return { x: Array.from(x), lamb: optLamb };
}
