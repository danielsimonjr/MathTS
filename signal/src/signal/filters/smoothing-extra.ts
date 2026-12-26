/**
 * Smoothing, Savitzky-Golay filter design, symmetric IIR spline filters,
 * 2-D median filtering, polyphase resampling, and phase utilities:
 * `savgolCoeffs`, `savgolFilter`, `sgolay`, `hampel`, `medfilt1`, `medfilt2d`,
 * `symiirorder1`, `symiirorder2`, `resamplePoly`, `upsample`, `multirate`,
 * `unwrap`, `phase`, `phasecor`.
 *
 * @packageDocumentation
 */

import { assertAllocSize, numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertLoopOrder } from '../../shared/limits.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { getWindow, type WindowSpec } from '../windows-waveforms/windows.js';
import { unwrapPhase, type UnwrapPhaseOptions } from '../../typed/signal-processing/phase.js';
import { medfilt, type MedfiltOptions } from '../../typed/signal-processing/median.js';

type RealSeq = readonly number[] | Float64Array;

/** Constant `1 / (sqrt(2) * erfinv(0.5))` scaling MAD to Gaussian standard deviation. */
const HAMPEL_KAPPA = 1.482602218505602;

function assertFinite(fn: string, name: string, value: number): void {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite, got ${value}`);
  }
}

function factorial(k: number): number {
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return f;
}

/**
 * Thin QR decomposition of an `m × p` matrix `M` (`m >= p`, full column rank)
 * via modified Gram-Schmidt with re-orthogonalization.
 */
function thinQR(
  M: readonly Float64Array[],
  m: number,
  p: number
): {
  Q: Float64Array[];
  R: Float64Array[];
} {
  const Q: Float64Array[] = Array.from({ length: p }, () => new Float64Array(m));
  const R: Float64Array[] = Array.from({ length: p }, () => new Float64Array(p));

  for (let j = 0; j < p; j++) {
    const v = new Float64Array(m);
    for (let i = 0; i < m; i++) v[i] = M[j][i];

    // Two-pass modified Gram-Schmidt for full double-precision orthogonality.
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < j; k++) {
        const qk = Q[k];
        let dot = 0;
        for (let i = 0; i < m; i++) dot += qk[i] * v[i];
        R[k][j] += dot;
        for (let i = 0; i < m; i++) v[i] -= dot * qk[i];
      }
    }

    let normSq = 0;
    for (let i = 0; i < m; i++) normSq += v[i] * v[i];
    const norm = Math.sqrt(normSq);
    if (!(norm > 0)) {
      throw new RangeError('Savitzky-Golay design matrix is rank-deficient');
    }
    R[j][j] = norm;
    const inv = 1 / norm;
    for (let i = 0; i < m; i++) Q[j][i] = v[i] * inv;
  }
  return { Q, R };
}

/** Solve lower-triangular system `R^T z = y` where `R` is `p × p` upper triangular. */
function solveRT(R: readonly Float64Array[], y: readonly number[]): number[] {
  const p = y.length;
  const z = new Array<number>(p).fill(0);
  for (let i = 0; i < p; i++) {
    let s = y[i];
    for (let k = 0; k < i; k++) s -= R[k][i] * z[k];
    z[i] = s / R[i][i];
  }
  return z;
}

/** Solve upper-triangular system `R c = b`. */
function solveR(R: readonly Float64Array[], b: readonly number[]): number[] {
  const p = b.length;
  const c = new Array<number>(p).fill(0);
  for (let i = p - 1; i >= 0; i--) {
    let s = b[i];
    for (let k = i + 1; k < p; k++) s -= R[i][k] * c[k];
    c[i] = s / R[i][i];
  }
  return c;
}

// =============================================================================
// Savitzky-Golay Coefficients, Filter & MATLAB sgolay
// =============================================================================

/** Options for {@link savgolCoeffs}. */
export interface SavgolCoeffsOptions {
  /** Order of derivative to compute (non-negative integer, default `0`). */
  deriv?: number;
  /** Spacing of the samples (positive finite number, default `1`). */
  delta?: number;
  /** Evaluation position inside the window (`0 <= pos < windowLength`, default center). */
  pos?: number;
  /** Coefficient ordering: `'conv'` (default, reversed for convolution) or `'dot'`. */
  use?: 'conv' | 'dot';
}

/**
 * Compute Savitzky-Golay FIR filter coefficients, matching `scipy.signal.savgol_coeffs`.
 *
 * Uses QR-based minimum-norm least squares over the Vandermonde basis for high
 * numerical stability across polynomial orders and derivative orders.
 *
 * @param windowLength - Positive integer window length
 * @param polyorder - Polynomial degree (`0 <= polyorder < windowLength`)
 * @param opts - Optional `{ deriv?, delta?, pos?, use? }`
 * @returns Array of `windowLength` filter coefficients
 */
export function savgolCoeffs(
  windowLength: number,
  polyorder: number,
  opts?: SavgolCoeffsOptions
): number[] {
  if (typeof windowLength !== 'number' || !Number.isInteger(windowLength) || windowLength < 1) {
    throw new RangeError(
      `savgolCoeffs: windowLength must be a positive integer, got ${String(windowLength)}`
    );
  }
  if (
    typeof polyorder !== 'number' ||
    !Number.isInteger(polyorder) ||
    polyorder < 0 ||
    polyorder >= windowLength
  ) {
    throw new RangeError(
      `savgolCoeffs: polyorder must be an integer in [0, ${windowLength}), got ${String(polyorder)}`
    );
  }
  assertAllocSize('savgolCoeffs', [windowLength]);

  const deriv = opts?.deriv ?? 0;
  const delta = opts?.delta ?? 1;
  const use = opts?.use ?? 'conv';
  if (typeof deriv !== 'number' || !Number.isInteger(deriv) || deriv < 0) {
    throw new RangeError(
      `savgolCoeffs: deriv must be a non-negative integer, got ${String(deriv)}`
    );
  }
  assertFinite('savgolCoeffs', 'delta', delta);
  if (delta === 0) throw new RangeError('savgolCoeffs: delta must be non-zero');
  if (use !== 'conv' && use !== 'dot') {
    throw new RangeError(`savgolCoeffs: use must be 'conv' or 'dot', got '${String(use)}'`);
  }

  let pos: number;
  let rem: number;
  if (opts?.pos === undefined) {
    pos = Math.floor(windowLength / 2);
    rem = windowLength % 2;
  } else {
    if (typeof opts.pos !== 'number' || !Number.isInteger(opts.pos)) {
      throw new RangeError(`savgolCoeffs: pos must be an integer, got ${String(opts.pos)}`);
    }
    if (opts.pos < 0 || opts.pos >= windowLength) {
      throw new RangeError(`savgolCoeffs: pos must satisfy 0 <= pos < ${windowLength}`);
    }
    pos = opts.pos;
    rem = 1;
  }

  if (deriv > polyorder) {
    return new Array<number>(windowLength).fill(0);
  }

  // Build x offsets matching SciPy (half-integer centered when windowLength is even and pos omitted).
  const x = new Float64Array(windowLength);
  for (let i = 0; i < windowLength; i++) {
    const val = rem === 0 ? i - pos + 0.5 : i - pos;
    x[use === 'conv' ? windowLength - 1 - i : i] = val;
  }

  // Columns of A^T are powers x^0, x^1, ..., x^polyorder.
  const p = polyorder + 1;
  const cols: Float64Array[] = Array.from({ length: p }, () => new Float64Array(windowLength));
  for (let i = 0; i < windowLength; i++) {
    let xp = 1;
    for (let k = 0; k < p; k++) {
      cols[k][i] = xp;
      xp *= x[i];
    }
  }

  const { Q, R } = thinQR(cols, windowLength, p);
  const y = new Array<number>(p).fill(0);
  y[deriv] = factorial(deriv) / Math.pow(delta, deriv);
  const z = solveRT(R, y);

  const coeffs = new Array<number>(windowLength).fill(0);
  for (let i = 0; i < windowLength; i++) {
    let s = 0;
    for (let k = 0; k < p; k++) s += Q[k][i] * z[k];
    coeffs[i] = s;
  }
  return coeffs;
}

/** Edge extension mode for {@link savgolFilter} and `savgol`. */
export type SavgolMode = 'interp' | 'mirror' | 'constant' | 'nearest' | 'wrap';

/** Options for {@link savgolFilter} (and optional 4th argument of `savgol`). */
export interface SavgolFilterOptions {
  /** Order of the derivative to compute (non-negative integer, default `0`). */
  deriv?: number;
  /** Sample spacing for derivatives (default `1`). */
  delta?: number;
  /** Boundary extension mode: `'interp'` (default), `'mirror'`, `'constant'`, `'nearest'`, or `'wrap'`. */
  mode?: SavgolMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  cval?: number;
}

/** Read padded sample `x[idx]` under SciPy `ndimage.convolve1d` boundary modes. */
function sampleWithMode(
  x: readonly number[],
  idx: number,
  mode: Exclude<SavgolMode, 'interp'>,
  cval: number
): number {
  const n = x.length;
  if (idx >= 0 && idx < n) return x[idx];
  switch (mode) {
    case 'constant':
      return cval;
    case 'nearest':
      return idx < 0 ? x[0] : x[n - 1];
    case 'wrap': {
      const m = ((idx % n) + n) % n;
      return x[m];
    }
    case 'mirror': {
      if (n === 1) return x[0];
      const period = 2 * (n - 1);
      let m = ((idx % period) + period) % period;
      if (m >= n) m = period - m;
      return x[m];
    }
  }
}

/** Fit a degree-`polyorder` polynomial to `(0..len-1, values)` via QR and evaluate its `deriv`-th derivative. */
function fitEdgePoly(
  values: readonly number[],
  polyorder: number,
  deriv: number,
  delta: number
): (t: number) => number {
  const m = values.length;
  const p = polyorder + 1;
  const cols: Float64Array[] = Array.from({ length: p }, () => new Float64Array(m));
  for (let i = 0; i < m; i++) {
    let xp = 1;
    for (let k = 0; k < p; k++) {
      cols[k][i] = xp;
      xp *= i;
    }
  }
  const { Q, R } = thinQR(cols, m, p);
  const qtb = new Array<number>(p).fill(0);
  for (let k = 0; k < p; k++) {
    let s = 0;
    for (let i = 0; i < m; i++) s += Q[k][i] * values[i];
    qtb[k] = s;
  }
  const c = solveR(R, qtb); // ascending powers c[0] + c[1]*t + ... + c[polyorder]*t^polyorder
  const invDeltaPow = 1 / Math.pow(delta, deriv);
  return (t: number): number => {
    if (deriv > polyorder) return 0;
    let s = 0;
    let tp = 1;
    for (let k = deriv; k <= polyorder; k++) {
      // Falling factorial k * (k - 1) * ... * (k - deriv + 1)
      let mult = 1;
      for (let d = 0; d < deriv; d++) mult *= k - d;
      s += c[k] * mult * tp;
      tp *= t;
    }
    return s * invDeltaPow;
  };
}

/**
 * Apply a Savitzky-Golay filter to a 1-D signal, matching `scipy.signal.savgol_filter`.
 *
 * Supports `deriv`, `delta`, and all SciPy boundary modes (`'interp'`, `'mirror'`,
 * `'constant'`, `'nearest'`, `'wrap'`) with `cval`.
 *
 * @param x - Input 1-D real signal
 * @param windowLength - Positive integer window length (`windowLength <= x.length` for `'interp'`)
 * @param polyorder - Polynomial order (`0 <= polyorder < windowLength`)
 * @param opts - Optional `{ deriv?, delta?, mode?, cval? }`
 * @returns Filtered signal of length `x.length`
 */
export function savgolFilter(
  x: RealSeq,
  windowLength: number,
  polyorder: number,
  opts?: SavgolFilterOptions
): number[] {
  const xx = numberVector('savgolFilter', x);
  const n = xx.length;
  if (typeof windowLength !== 'number' || !Number.isInteger(windowLength) || windowLength < 1) {
    throw new RangeError('savgolFilter: windowLength must be a positive integer');
  }
  if (
    typeof polyorder !== 'number' ||
    !Number.isInteger(polyorder) ||
    polyorder < 0 ||
    polyorder >= windowLength
  ) {
    throw new RangeError('savgolFilter: polyorder must satisfy 0 <= polyorder < windowLength');
  }
  const mode: SavgolMode = opts?.mode ?? 'interp';
  if (
    mode !== 'interp' &&
    mode !== 'mirror' &&
    mode !== 'constant' &&
    mode !== 'nearest' &&
    mode !== 'wrap'
  ) {
    throw new RangeError(
      `savgolFilter: mode must be 'interp', 'mirror', 'constant', 'nearest', or 'wrap'`
    );
  }
  const deriv = opts?.deriv ?? 0;
  const delta = opts?.delta ?? 1;
  const cval = opts?.cval ?? 0;
  assertFinite('savgolFilter', 'cval', cval);

  if (n === 0) return [];
  if (mode === 'interp' && windowLength > n) {
    throw new RangeError('savgolFilter: windowLength must not exceed signal length in interp mode');
  }

  // SciPy convolve1d(x, coeffs, origin=0): for length L, origin offset is floor(L/2)
  // y[i] = sum_{j=0}^{L-1} coeffs[j] * x[i + floor(L/2) - j]
  const coeffs = savgolCoeffs(windowLength, polyorder, { deriv, delta, use: 'conv' });
  const half = Math.floor(windowLength / 2);
  const convMode: Exclude<SavgolMode, 'interp'> = mode === 'interp' ? 'constant' : mode;
  const fillVal = mode === 'interp' ? 0 : cval;

  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let j = 0; j < windowLength; j++) {
      acc += coeffs[j] * sampleWithMode(xx, i + half - j, convMode, fillVal);
    }
    out[i] = acc;
  }

  if (mode === 'interp' && windowLength > 1) {
    const leftStop = half;
    const rightStart = n - (windowLength - 1 - half);
    if (leftStop > 0) {
      const leftEval = fitEdgePoly(xx.slice(0, windowLength), polyorder, deriv, delta);
      for (let i = 0; i < leftStop; i++) out[i] = leftEval(i);
    }
    if (rightStart < n) {
      const rightSlice = xx.slice(n - windowLength, n);
      const rightEval = fitEdgePoly(rightSlice, polyorder, deriv, delta);
      for (let i = rightStart; i < n; i++) {
        out[i] = rightEval(i - (n - windowLength));
      }
    }
  }
  return out;
}

/** Result of MATLAB {@link sgolay}: smoothing matrix `b` and differentiation matrix `g`. */
export interface SgolayResult {
  /** `framelen × framelen` Savitzky-Golay projection/smoothing matrix `B = S * G^T`. */
  b: number[][];
  /** `framelen × (order + 1)` differentiation filter matrix `G = W * S * (S^T * W * S)^(-1)`. */
  g: number[][];
}

/**
 * Design a Savitzky-Golay FIR smoothing and differentiation filter, matching MATLAB
 * `[b, g] = sgolay(order, framelen, weights)`.
 *
 * @param order - Polynomial order (`0 <= order < framelen`)
 * @param framelen - Odd positive integer frame length
 * @param weights - Optional positive weight vector of length `framelen`
 * @returns `{ b, g }` smoothing and differentiation matrices
 */
export function sgolay(order: number, framelen: number, weights?: RealSeq): SgolayResult {
  if (
    typeof framelen !== 'number' ||
    !Number.isInteger(framelen) ||
    framelen < 1 ||
    framelen % 2 === 0
  ) {
    throw new RangeError(
      `sgolay: framelen must be a positive odd integer, got ${String(framelen)}`
    );
  }
  if (typeof order !== 'number' || !Number.isInteger(order) || order < 0 || order >= framelen) {
    throw new RangeError(
      `sgolay: order must be an integer in [0, ${framelen}), got ${String(order)}`
    );
  }
  assertAllocSize('sgolay', [framelen, framelen]);

  const w = new Float64Array(framelen);
  if (weights === undefined) {
    w.fill(1);
  } else {
    const wVec = numberVector('sgolay', weights);
    if (wVec.length !== framelen) {
      throw new RangeError(
        `sgolay: weights length (${wVec.length}) must equal framelen (${framelen})`
      );
    }
    for (let i = 0; i < framelen; i++) {
      if (!(wVec[i] > 0) || !Number.isFinite(wVec[i])) {
        throw new RangeError('sgolay: all weights must be finite positive numbers');
      }
      w[i] = wVec[i];
    }
  }

  const half = (framelen - 1) / 2;
  const p = order + 1;
  // Build raw Vandermonde S (framelen x p) and weighted W^(1/2) * S
  const S: Float64Array[] = Array.from({ length: p }, () => new Float64Array(framelen));
  const WS: Float64Array[] = Array.from({ length: p }, () => new Float64Array(framelen));
  const sqrtW = new Float64Array(framelen);
  for (let i = 0; i < framelen; i++) {
    sqrtW[i] = Math.sqrt(w[i]);
    const t = i - half;
    let tp = 1;
    for (let k = 0; k < p; k++) {
      S[k][i] = tp;
      WS[k][i] = sqrtW[i] * tp;
      tp *= t;
    }
  }

  const { Q, R } = thinQR(WS, framelen, p);
  // G = W^(1/2) * Q * (R^T)^(-1) -> column k of G solves R^T * z = e_k, then G[:, k] = sqrtW * Q * z
  const g: number[][] = Array.from({ length: framelen }, () => new Array<number>(p).fill(0));
  for (let k = 0; k < p; k++) {
    const ek = new Array<number>(p).fill(0);
    ek[k] = 1;
    const z = solveRT(R, ek);
    for (let i = 0; i < framelen; i++) {
      let s = 0;
      for (let j = 0; j < p; j++) s += Q[j][i] * z[j];
      g[i][k] = sqrtW[i] * s;
    }
  }

  // B = S * G^T (row i of B evaluates the fitted polynomial at offset t_i)
  const b: number[][] = Array.from({ length: framelen }, (_, i) => {
    const row = new Array<number>(framelen);
    for (let j = 0; j < framelen; j++) {
      let s = 0;
      for (let k = 0; k < p; k++) s += S[k][i] * g[j][k];
      row[j] = s;
    }
    return row;
  });

  return { b, g };
}

// =============================================================================
// Hampel Outlier Filter (MATLAB hampel)
// =============================================================================

/** Result of {@link hampel}, matching MATLAB `[y, j, xmedian, xsigma] = hampel(x, k, nsigma)`. */
export interface HampelResult {
  /** Filtered signal with outliers replaced by local medians. */
  y: number[];
  /** Boolean mask marking replaced outlier positions. */
  outliers: boolean[];
  /** Local window median at every sample. */
  xmedian: number[];
  /** Local scaled MAD standard-deviation estimate at every sample. */
  xsigma: number[];
}

function medianOfSorted(sorted: readonly number[]): number {
  const m = sorted.length;
  if (m === 0) return NaN;
  const mid = m >> 1;
  return m % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
}

/**
 * Outlier removal using the Hampel identifier, matching MATLAB
 * `[y, j, xmedian, xsigma] = hampel(x, k, nsigma)`.
 *
 * For each sample `i`, examines the window `[max(0, i-k), min(n-1, i+k)]`,
 * computes the local median `m_i` and scaled MAD `sigma_i = 1.482602218505602 * MAD`,
 * and replaces `x[i]` with `m_i` whenever `|x[i] - m_i| > nsigma * sigma_i`.
 *
 * @param x - Input 1-D real signal
 * @param k - Half-window width (non-negative integer, default `3`; full window `2*k + 1`)
 * @param nsigma - Outlier threshold in standard deviations (`>= 0`, default `3`)
 * @returns `{ y, outliers, xmedian, xsigma }`
 */
export function hampel(x: RealSeq, k: number = 3, nsigma: number = 3): HampelResult {
  const xx = numberVector('hampel', x);
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 0) {
    throw new RangeError(`hampel: k must be a non-negative integer, got ${String(k)}`);
  }
  assertFinite('hampel', 'nsigma', nsigma);
  if (nsigma < 0) throw new RangeError(`hampel: nsigma must be >= 0, got ${nsigma}`);

  const n = xx.length;
  const y = new Array<number>(n);
  const outliers = new Array<boolean>(n);
  const xmedian = new Array<number>(n);
  const xsigma = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - k);
    const hi = Math.min(n - 1, i + k);
    const vals: number[] = [];
    for (let j = lo; j <= hi; j++) {
      if (!Number.isNaN(xx[j])) vals.push(xx[j]);
    }
    vals.sort((a, b) => a - b);
    const med = medianOfSorted(vals);
    const devs = vals.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
    const sig = HAMPEL_KAPPA * medianOfSorted(devs);
    xmedian[i] = med;
    xsigma[i] = sig;

    const xi = xx[i];
    if (!Number.isNaN(xi) && !Number.isNaN(med) && Math.abs(xi - med) > nsigma * sig) {
      y[i] = med;
      outliers[i] = true;
    } else {
      y[i] = xi;
      outliers[i] = false;
    }
  }
  return { y, outliers, xmedian, xsigma };
}

// =============================================================================
// 1-D MATLAB medfilt1 & 2-D SciPy medfilt2d
// =============================================================================

/** Options for {@link medfilt1}, matching MATLAB `medfilt1`. */
export type Medfilt1Options = MedfiltOptions;

/**
 * 1-D median filter matching MATLAB `medfilt1(x, n, opts)`.
 *
 * Supports both odd and even window lengths `n` (even `n` averages the two middle
 * elements over `[i - n/2, i + n/2 - 1]`), `'zeropad'` or `'truncate'` edge
 * handling, and `'includenan'` or `'omitnan'` NaN policies.
 *
 * @param x - Input 1-D real signal
 * @param n - Positive integer filter order (default `3`)
 * @param opts - Optional `{ padding?: 'zeropad' | 'truncate'; nanFlag?: 'includenan' | 'omitnan' }`
 * @returns Median-filtered signal of length `x.length`
 */
export function medfilt1(x: RealSeq, n: number = 3, opts?: Medfilt1Options): number[] {
  const xx = numberVector('medfilt1', x);
  return medfilt(xx, n, opts ?? {});
}

/**
 * 2-D median filter matching `scipy.signal.medfilt2d(input, kernel_size)`.
 *
 * Applies a zero-padded 2-D sliding median window of size `kernelSize` (odd integer
 * or `[rows, cols]` pair of odd integers, default `[3, 3]`).
 *
 * @param input - Rectangular 2-D numeric matrix
 * @param kernelSize - Odd positive integer or `[kr, kc]` pair of odd positive integers (default `3`)
 * @returns Filtered 2-D matrix of the same shape as `input`
 */
export function medfilt2d(
  input: readonly (readonly number[])[],
  kernelSize: number | readonly [number, number] = 3
): number[][] {
  if (!Array.isArray(input)) {
    throw new TypeError('medfilt2d: input must be a 2-D numeric array');
  }
  let kr: number;
  let kc: number;
  if (typeof kernelSize === 'number') {
    kr = kernelSize;
    kc = kernelSize;
  } else if (Array.isArray(kernelSize) && kernelSize.length === 2) {
    [kr, kc] = kernelSize;
  } else {
    throw new TypeError('medfilt2d: kernelSize must be an odd integer or [kr, kc] pair');
  }
  if (
    typeof kr !== 'number' ||
    typeof kc !== 'number' ||
    !Number.isInteger(kr) ||
    !Number.isInteger(kc) ||
    kr < 1 ||
    kc < 1 ||
    kr % 2 === 0 ||
    kc % 2 === 0
  ) {
    throw new RangeError(
      `medfilt2d: kernelSize entries must be positive odd integers, got [${kr}, ${kc}]`
    );
  }

  const rows = input.length;
  if (rows === 0) return [];
  const cols = input[0].length;
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(input[r]) || input[r].length !== cols) {
      throw new RangeError('medfilt2d: input must be a rectangular 2-D array');
    }
    for (let c = 0; c < cols; c++) {
      if (typeof input[r][c] !== 'number') {
        throw new TypeError('medfilt2d: all entries must be numbers');
      }
    }
  }
  assertAllocSize('medfilt2d', [rows, cols]);

  const hr = (kr - 1) >> 1;
  const hc = (kc - 1) >> 1;
  const total = kr * kc;
  const mid = total >> 1;
  const buf = new Float64Array(total);
  const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let idx = 0;
      let hasNaN = false;
      for (let dr = -hr; dr <= hr; dr++) {
        const rr = r + dr;
        for (let dc = -hc; dc <= hc; dc++) {
          const cc = c + dc;
          const v = rr >= 0 && rr < rows && cc >= 0 && cc < cols ? input[rr][cc] : 0;
          if (Number.isNaN(v)) hasNaN = true;
          buf[idx++] = v;
        }
      }
      if (hasNaN) {
        out[r][c] = NaN;
      } else {
        buf.sort();
        out[r][c] = buf[mid];
      }
    }
  }
  return out;
}

// =============================================================================
// Symmetric Mirror-Boundary IIR Spline Filters (SciPy symiirorder1, symiirorder2)
// =============================================================================

function resolvePrecision(fn: string, precision: number): number {
  assertFinite(fn, 'precision', precision);
  if (precision <= 0 || precision > 1) return 1e-6;
  return precision;
}

function symiir1Row(sig: readonly number[], c0: number, z1: number, prec: number): number[] {
  const n = sig.length;
  if (n === 0) return [];
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(sig[i])) return new Array<number>(n).fill(NaN);
  }
  if (n === 1) {
    // Half-sample constant mirror extension: x[k] = sig[0] for all k -> DC gain c0 / (1 - z1)^2
    return [(c0 / ((1 - z1) * (1 - z1))) * sig[0]];
  }

  // Forward IC using half-sample mirror symmetry: y1[0] = sig[0] + sum_{k=0}^{K} z1^(k+1) * sig[k]
  let y0 = sig[0];
  let zp = z1;
  let converged = Math.abs(zp) <= prec;
  for (let k = 0; k < n; k++) {
    y0 += zp * sig[k];
    zp *= z1;
    if (Math.abs(zp) <= prec) {
      converged = true;
      break;
    }
  }
  if (!converged && Math.abs(zp) > prec) {
    // Continue mirror-periodic reflection for short signals so high precision never fails unexpectedly
    const period = 2 * n;
    for (let k = n; k < 10_000; k++) {
      const m = k % period;
      const idx = m < n ? m : period - 1 - m;
      y0 += zp * sig[idx];
      zp *= z1;
      if (Math.abs(zp) <= prec) break;
    }
  }

  // Forward causal pass: 1 / (1 - z1 * z^-1)
  const y1 = new Float64Array(n);
  y1[0] = y0;
  for (let i = 1; i < n; i++) {
    y1[i] = sig[i] + z1 * y1[i - 1];
  }

  // Backward anti-causal pass: c0 / (1 - z1 * z)
  const out = new Array<number>(n);
  out[n - 1] = (-c0 / (z1 - 1)) * y1[n - 1];
  for (let i = n - 2; i >= 0; i--) {
    out[i] = c0 * y1[i] + z1 * out[i + 1];
  }
  return out;
}

/**
 * First-order mirror-symmetric smoothing IIR filter (`scipy.signal.symiirorder1`).
 *
 * Implements transfer function `H(z) = c0 / ((1 - z1 * z^-1) * (1 - z1 * z))`
 * with half-sample mirror-symmetric boundary conditions (`|z1| < 1`).
 * Supports 1-D arrays and 2-D arrays (filtered along the last axis).
 *
 * @param signal - 1-D or 2-D real numeric array
 * @param c0 - Gain parameter
 * @param z1 - Pole location (`|z1| < 1`)
 * @param precision - Boundary-sum truncation precision (default `-1.0`, uses `1e-6`)
 * @returns Filtered 1-D or 2-D array matching input shape
 */
export function symiirorder1(signal: RealSeq, c0: number, z1: number, precision?: number): number[];
export function symiirorder1(
  signal: readonly (readonly number[])[],
  c0: number,
  z1: number,
  precision?: number
): number[][];
export function symiirorder1(
  signal: RealSeq | readonly (readonly number[])[],
  c0: number,
  z1: number,
  precision: number = -1.0
): number[] | number[][] {
  assertFinite('symiirorder1', 'c0', c0);
  assertFinite('symiirorder1', 'z1', z1);
  if (Math.abs(z1) >= 1) {
    throw new RangeError(`symiirorder1: |z1| must be < 1, got ${z1}`);
  }
  const prec = resolvePrecision('symiirorder1', precision);

  if (Array.isArray(signal) && signal.length > 0 && Array.isArray(signal[0])) {
    const rows = signal as readonly (readonly number[])[];
    return rows.map((row) => symiir1Row(numberVector('symiirorder1', row), c0, z1, prec));
  }
  return symiir1Row(numberVector('symiirorder1', signal as RealSeq), c0, z1, prec);
}

function symiir2Row(sig: readonly number[], r: number, omega: number, prec: number): number[] {
  const n = sig.length;
  if (n === 0) return [];
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(sig[i])) return new Array<number>(n).fill(NaN);
  }
  if (n === 1) return [sig[0]]; // DC gain of H(z) is 1

  const rsq = r * r;
  const cosW = Math.cos(omega);
  const sinW = Math.sin(omega);
  const a2 = 2 * r * cosW;
  const a3 = -rsq;
  const cs = 1 - a2 + rsq;
  const nearSinZero = Math.abs(sinW) < 1e-12;

  // Causal impulse response h[k] = cs * r^k * sin((k+1)*omega) / sin(omega)
  const hAt = (k: number): number => {
    const rk = Math.pow(r, k);
    if (nearSinZero) {
      const sign = cosW >= 0 ? 1 : k % 2 === 0 ? 1 : -1;
      return cs * rk * (k + 1) * sign;
    }
    return (cs * rk * Math.sin((k + 1) * omega)) / sinW;
  };

  // Two-sided autocorrelation g[k] = sum_{m>=0} h[m] * h[m + k]
  const oneMinusR2 = 1 - rsq;
  const denomRe = 1 - rsq * Math.cos(2 * omega);
  const denomIm = -rsq * Math.sin(2 * omega);
  const denomMag2 = denomRe * denomRe + denomIm * denomIm;
  const gAt = (k: number): number => {
    const ak = Math.abs(k);
    const rk = Math.pow(r, ak);
    if (nearSinZero) {
      const sign = cosW >= 0 ? 1 : ak % 2 === 0 ? 1 : -1;
      return (
        ((cs * cs * rk) / (oneMinusR2 * oneMinusR2 * oneMinusR2)) *
        (1 + rsq + ak * oneMinusR2) *
        sign
      );
    }
    const t1 = Math.cos(ak * omega) / oneMinusR2;
    const c2 = Math.cos((ak + 2) * omega);
    const s2 = Math.sin((ak + 2) * omega);
    const t2 = (c2 * denomRe + s2 * denomIm) / denomMag2;
    return ((cs * cs * rk) / (2 * sinW * sinW)) * (t1 - t2);
  };

  const mirrorSample = (idx: number): number => {
    const period = 2 * n;
    const m = ((idx % period) + period) % period;
    return m < n ? sig[m] : sig[period - 1 - m];
  };

  const maxK = Math.min(
    10_000,
    Math.max(n, Math.ceil(Math.log(prec) / Math.log(Math.max(Math.abs(r), 1e-15))) + 10)
  );

  // Forward IC: y_fwd[0] and y_fwd[1] under half-sample mirror extension around 0
  let y0 = hAt(0) * sig[0];
  let y1 = hAt(0) * sig[1] + hAt(1) * sig[0];
  for (let k = 0; k < maxK; k++) {
    const xk = k < n ? sig[k] : mirrorSample(k);
    const hk1 = hAt(k + 1);
    const hk2 = hAt(k + 2);
    y0 += hk1 * xk;
    y1 += hk2 * xk;
    if (k >= n - 1 && Math.abs(hk1) <= prec && Math.abs(hk2) <= prec) break;
  }

  const yFwd = new Float64Array(n);
  yFwd[0] = y0;
  yFwd[1] = y1;
  for (let i = 2; i < n; i++) {
    yFwd[i] = cs * sig[i] + a2 * yFwd[i - 1] + a3 * yFwd[i - 2];
  }

  // Backward IC directly from two-sided impulse response g on mirror-extended input around n - 1
  let bLast = 0;
  let bPrev = 0;
  for (let k = 0; k < maxK; k++) {
    const xk = k < n ? sig[n - 1 - k] : mirrorSample(n - 1 - k);
    const w0 = gAt(k) + gAt(k + 1);
    const w1 = gAt(k - 1) + gAt(k + 2);
    bLast += w0 * xk;
    bPrev += w1 * xk;
    if (k >= n - 1 && Math.abs(w0) <= prec && Math.abs(w1) <= prec) break;
  }

  const out = new Array<number>(n);
  out[n - 1] = bLast;
  out[n - 2] = bPrev;
  for (let i = n - 3; i >= 0; i--) {
    out[i] = cs * yFwd[i] + a2 * out[i + 1] + a3 * out[i + 2];
  }
  return out;
}

/**
 * Second-order mirror-symmetric smoothing IIR filter (`scipy.signal.symiirorder2`).
 *
 * Implements transfer function
 * `H(z) = cs^2 / ((1 - a2*z^-1 - a3*z^-2) * (1 - a2*z - a3*z^2))` with
 * `a2 = 2*r*cos(omega)`, `a3 = -r^2`, `cs = 1 - 2*r*cos(omega) + r^2` (`|r| < 1`).
 * Supports 1-D arrays and 2-D arrays (filtered along the last axis).
 *
 * @param input - 1-D or 2-D real numeric array
 * @param r - Pole radius (`|r| < 1`, non-negative in standard use)
 * @param omega - Pole angle in radians
 * @param precision - Boundary-sum truncation precision (default `-1.0`, uses `1e-6`)
 * @returns Filtered 1-D or 2-D array matching input shape
 */
export function symiirorder2(
  input: RealSeq,
  r: number,
  omega: number,
  precision?: number
): number[];
export function symiirorder2(
  input: readonly (readonly number[])[],
  r: number,
  omega: number,
  precision?: number
): number[][];
export function symiirorder2(
  input: RealSeq | readonly (readonly number[])[],
  r: number,
  omega: number,
  precision: number = -1.0
): number[] | number[][] {
  assertFinite('symiirorder2', 'r', r);
  assertFinite('symiirorder2', 'omega', omega);
  if (Math.abs(r) >= 1) {
    throw new RangeError(`symiirorder2: |r| must be < 1, got ${r}`);
  }
  const prec = resolvePrecision('symiirorder2', precision);

  if (Array.isArray(input) && input.length > 0 && Array.isArray(input[0])) {
    const rows = input as readonly (readonly number[])[];
    return rows.map((row) => symiir2Row(numberVector('symiirorder2', row), r, omega, prec));
  }
  return symiir2Row(numberVector('symiirorder2', input as RealSeq), r, omega, prec);
}

// =============================================================================
// Polyphase Resampling, Upsampling & Multirate (SciPy resample_poly, Mathcad upsample/multirate)
// =============================================================================

/** Padding mode for {@link resamplePoly}. */
export type ResamplePadType =
  | 'constant'
  | 'line'
  | 'mean'
  | 'median'
  | 'maximum'
  | 'minimum'
  | 'edge'
  | 'reflect'
  | 'symmetric'
  | 'wrap'
  | 'smooth'
  | 'antisymmetric'
  | 'antireflect';

/** All values of {@link ResamplePadType}. */
export const resamplePadTypes: readonly ResamplePadType[] = [
  'constant',
  'line',
  'mean',
  'median',
  'maximum',
  'minimum',
  'edge',
  'reflect',
  'symmetric',
  'wrap',
  'smooth',
  'antisymmetric',
  'antireflect',
];

/** Options for {@link resamplePoly}. */
export interface ResamplePolyOptions {
  /** Window specification (`['kaiser', 5.0]` by default) or explicit 1-D FIR filter taps. */
  window?: WindowSpec | RealSeq;
  /** Boundary extension policy (default `'constant'`). */
  padtype?: ResamplePadType;
  /** Constant pad value when `padtype === 'constant'` (default `0`). */
  cval?: number;
  /**
   * Number of neighbours of MATLAB `resample(x, p, q, n)` (default 10): the filter has
   * `2 n max(p, q) + 1` taps and uses `2 n` input samples around each output sample when it
   * upsamples. `0` takes the nearest input sample. Not with a `window`.
   */
  n?: number;
  /** Shape of the Kaiser window, MATLAB `resample(x, p, q, n, beta)` (default 5). Not with a `window`. */
  beta?: number;
}

function gcdInt(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function designResampleFir(numtaps: number, cutoff: number, winSpec: WindowSpec): number[] {
  const win = getWindow(winSpec, numtaps, { sym: true });
  const alpha = (numtaps - 1) / 2;
  const h = new Array<number>(numtaps);
  let sum = 0;
  for (let i = 0; i < numtaps; i++) {
    const m = i - alpha;
    const sincVal = m === 0 ? 1 : Math.sin(Math.PI * cutoff * m) / (Math.PI * cutoff * m);
    h[i] = cutoff * sincVal * win[i];
    sum += h[i];
  }
  if (sum !== 0) {
    for (let i = 0; i < numtaps; i++) h[i] /= sum;
  }
  return h;
}

/** Sample `idx` of `x`, extended beyond both ends by the rule `padtype`. */
export function extendSample(
  x: readonly number[],
  idx: number,
  padtype: ResamplePadType,
  cval: number
): number {
  const n = x.length;
  if (idx >= 0 && idx < n) return x[idx];
  switch (padtype) {
    case 'constant':
    case 'mean':
    case 'median':
    case 'maximum':
    case 'minimum':
      return cval;
    case 'edge':
      return idx < 0 ? x[0] : x[n - 1];
    case 'line': {
      // The line through the first and the last sample goes on beyond both ends.
      const slope = n === 1 ? 0 : (x[n - 1] - x[0]) / (n - 1);
      return idx < 0 ? x[0] + idx * slope : x[n - 1] + (idx - n + 1) * slope;
    }
    case 'smooth':
      // The slope of the two samples at each end goes on.
      if (n === 1) return x[0];
      return idx < 0
        ? x[0] + idx * (x[1] - x[0])
        : x[n - 1] + (idx - n + 1) * (x[n - 1] - x[n - 2]);
    case 'wrap':
      return x[((idx % n) + n) % n];
    case 'antisymmetric': {
      const block = Math.floor(idx / n);
      const m = idx - block * n;
      return block % 2 === 0 ? x[m] : -x[n - 1 - m];
    }
    case 'antireflect': {
      if (n === 1) return x[0];
      // Each reflection about an end sample is odd, so every second block is the signal again,
      // moved by twice the difference of the end samples.
      const block = Math.floor(idx / (n - 1));
      const m = idx - block * (n - 1);
      const [first, last] = [x[0], x[n - 1]];
      return block % 2 === 0
        ? x[m] + block * (last - first)
        : (block + 1) * last - (block - 1) * first - x[n - 1 - m];
    }
    case 'reflect': {
      if (n === 1) return x[0];
      const period = 2 * (n - 1);
      let m = ((idx % period) + period) % period;
      if (m >= n) m = period - m;
      return x[m];
    }
    case 'symmetric': {
      const period = 2 * n;
      const m = ((idx % period) + period) % period;
      return m < n ? x[m] : x[period - 1 - m];
    }
  }
}

/**
 * Polyphase rational resampling by `up / down`, matching `scipy.signal.resample_poly`.
 *
 * Designs a linear-phase Kaiser-windowed FIR anti-aliasing filter (default
 * `['kaiser', 5.0]`, or caller-supplied FIR coefficients) and applies polyphase
 * upsampling, filtering, and downsampling.
 *
 * @param x - Input 1-D real signal
 * @param up - Upsampling factor (positive integer)
 * @param down - Downsampling factor (positive integer)
 * @param opts - Optional `{ window?, padtype?, cval?, n?, beta? }`
 * @returns Resampled signal of length `ceil(x.length * (up / gcd) / (down / gcd))`
 */
export function resamplePoly(
  x: RealSeq,
  up: number,
  down: number,
  opts?: ResamplePolyOptions
): number[] {
  const xx = numberVector('resamplePoly', x);
  if (typeof up !== 'number' || !Number.isInteger(up) || up < 1) {
    throw new RangeError(`resamplePoly: up must be a positive integer, got ${String(up)}`);
  }
  if (typeof down !== 'number' || !Number.isInteger(down) || down < 1) {
    throw new RangeError(`resamplePoly: down must be a positive integer, got ${String(down)}`);
  }
  const padtype: ResamplePadType = opts?.padtype ?? 'constant';
  if (!resamplePadTypes.includes(padtype)) {
    throw new RangeError(
      `resamplePoly: padtype must be one of ${resamplePadTypes.join(', ')} (got ${String(padtype)})`
    );
  }
  const cval = opts?.cval ?? 0;
  assertFinite('resamplePoly', 'cval', cval);

  const neighbours = opts?.n ?? 10;
  const beta = opts?.beta ?? 5;
  if (opts?.window !== undefined && (opts.n !== undefined || opts.beta !== undefined)) {
    throw new RangeError('resamplePoly: give a window, or n and beta');
  }
  if (typeof neighbours !== 'number' || !Number.isInteger(neighbours) || neighbours < 0) {
    throw new RangeError(
      `resamplePoly: n must be a non-negative integer, got ${String(neighbours)}`
    );
  }
  assertFinite('resamplePoly', 'beta', beta);
  if (beta < 0) throw new RangeError(`resamplePoly: beta must not be negative, got ${beta}`);

  const nIn = xx.length;
  if (nIn === 0) return [];

  const g = gcdInt(up, down);
  const p = up / g;
  const q = down / g;
  if (p === 1 && q === 1) return xx.slice();

  const nOut = Math.ceil((nIn * p) / q);
  assertAllocSize('resamplePoly', [nOut]);
  assertLoopOrder('resamplePoly', 'nOut', nOut, 1_000_000);

  if (neighbours === 0) {
    // A sample halfway between two others takes the later one, as MATLAB does.
    return Array.from({ length: nOut }, (_, k) =>
      extendSample(xx, Math.floor((2 * k * q + p) / (2 * p)), padtype, cval)
    );
  }

  // Build or accept FIR prototype h.
  let hRaw: number[];
  let halfLen: number;
  const winOpt = opts?.window;
  const isCustomFilter =
    winOpt instanceof Float64Array ||
    (Array.isArray(winOpt) && winOpt.length > 0 && typeof winOpt[0] === 'number');
  if (isCustomFilter) {
    hRaw = numberVector('resamplePoly', winOpt as RealSeq).slice();
    if (hRaw.length === 0) throw new RangeError('resamplePoly: filter window must be non-empty');
    halfLen = Math.floor((hRaw.length - 1) / 2);
  } else {
    const maxRate = Math.max(p, q);
    const fc = 1 / maxRate;
    halfLen = neighbours * maxRate;
    assertLoopOrder('resamplePoly', 'filter length', 2 * halfLen + 1, 50_000_000);
    const spec: WindowSpec = (winOpt as WindowSpec | undefined) ?? ['kaiser', beta];
    hRaw = designResampleFir(2 * halfLen + 1, fc, spec);
  }
  for (let i = 0; i < hRaw.length; i++) hRaw[i] *= p;

  // Pre-pad filter to align output sample centers (exact SciPy formula).
  const nPrePad = q - (halfLen % q);
  const nPreRemove = Math.floor((halfLen + nPrePad) / q);
  const h = new Float64Array(nPrePad + hRaw.length);
  for (let i = 0; i < hRaw.length; i++) h[nPrePad + i] = hRaw[i];
  const hLen = h.length;

  // Background subtraction for mean/median/minimum/maximum padtypes (matches SciPy).
  let bg = 0;
  let useBg = false;
  if (padtype === 'mean') {
    bg = xx.reduce((a, b) => a + b, 0) / nIn;
    useBg = true;
  } else if (padtype === 'median') {
    bg = medianOfSorted(xx.slice().sort((a, b) => a - b));
    useBg = true;
  } else if (padtype === 'minimum') {
    bg = Math.min(...xx);
    useBg = true;
  } else if (padtype === 'maximum') {
    bg = Math.max(...xx);
    useBg = true;
  }

  const xWork = useBg ? xx.map((v) => v - bg) : xx;
  const effCval = useBg ? 0 : cval;

  // Direct polyphase evaluation: y[outIdx] = sum_{m} h[m] * x_up[idx - m]
  // where x_up[k] = xWork[k / p] if k % p === 0 else 0, at idx = (nPreRemove + outIdx) * q.
  const out = new Array<number>(nOut);
  for (let outIdx = 0; outIdx < nOut; outIdx++) {
    const target = (nPreRemove + outIdx) * q;
    // We need (target - m) % p === 0, so m = ((target % p) + p) % p + j * p.
    const mStart = ((target % p) + p) % p;
    let acc = 0;
    for (let m = mStart; m < hLen; m += p) {
      const srcIdx = (target - m) / p;
      const sample =
        srcIdx >= 0 && srcIdx < nIn ? xWork[srcIdx] : extendSample(xWork, srcIdx, padtype, effCval);
      acc += h[m] * sample;
    }
    out[outIdx] = useBg ? acc + bg : acc;
  }
  return out;
}

/** Options for {@link upsample}. */
export interface UpsampleOptions {
  /** Leading zero offset in `[0, n - 1]` for zero-insertion mode (default `0`). */
  phase?: number;
  /** Upsampling mode: `'zero'` (default, MATLAB zero-insertion) or `'fft'` (Mathcad bandlimited FFT). */
  method?: 'zero' | 'fft';
}

/**
 * Upsample a 1-D signal by integer factor `n`.
 *
 * - Default (`method: 'zero'`): inserts `n - 1` zeros between samples with optional
 *   phase offset `phase ∈ [0, n - 1]`, matching MATLAB `upsample(x, n, phase)`.
 * - `{ method: 'fft' }`: Fourier zero-padding interpolation to length `n * x.length`,
 *   matching PTC Mathcad `upsample(v, n)`.
 *
 * @param x - Input 1-D real signal
 * @param n - Positive integer upsampling factor
 * @param phaseOrOpts - Optional integer phase offset or {@link UpsampleOptions}
 * @returns Upsampled signal of length `x.length * n`
 */
export function upsample(x: RealSeq, n: number, phaseOrOpts?: number | UpsampleOptions): number[] {
  const xx = numberVector('upsample', x);
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) {
    throw new RangeError(`upsample: n must be a positive integer, got ${String(n)}`);
  }

  let phase = 0;
  let method: 'zero' | 'fft' = 'zero';
  if (typeof phaseOrOpts === 'number') {
    phase = phaseOrOpts;
  } else if (phaseOrOpts !== undefined) {
    if (typeof phaseOrOpts !== 'object' || phaseOrOpts === null || Array.isArray(phaseOrOpts)) {
      throw new TypeError('upsample: third argument must be a phase integer or options object');
    }
    phase = phaseOrOpts.phase ?? 0;
    method = phaseOrOpts.method ?? 'zero';
  }
  if (method !== 'zero' && method !== 'fft') {
    throw new RangeError(`upsample: method must be 'zero' or 'fft', got '${String(method)}'`);
  }
  if (!Number.isInteger(phase) || phase < 0 || phase >= n) {
    throw new RangeError(`upsample: phase must be an integer in [0, ${n}), got ${phase}`);
  }

  const len = xx.length;
  if (len === 0) return [];
  const outLen = len * n;
  assertAllocSize('upsample', [outLen]);

  if (method === 'zero') {
    const out = new Array<number>(outLen).fill(0);
    for (let i = 0; i < len; i++) {
      out[i * n + phase] = xx[i];
    }
    return out;
  }

  // Bandlimited Fourier interpolation (Mathcad upsample)
  if (n === 1) return xx.slice();
  const real = new Float64Array(xx);
  const spec = fftExactFloat64(real, undefined, false);
  const fullRe = new Float64Array(outLen);
  const fullIm = new Float64Array(outLen);
  const m2 = Math.floor(len / 2) + 1;
  for (let k = 0; k < m2; k++) {
    fullRe[k] = spec.real[k] * n;
    fullIm[k] = spec.imag[k] * n;
  }
  if (len % 2 === 0) {
    const nyq = len / 2;
    fullRe[nyq] *= 0.5;
    fullIm[nyq] *= 0.5;
    fullRe[outLen - nyq] = fullRe[nyq];
    fullIm[outLen - nyq] = -fullIm[nyq];
  }
  for (let k = 1; k < Math.floor((len + 1) / 2); k++) {
    fullRe[outLen - k] = fullRe[k];
    fullIm[outLen - k] = -fullIm[k];
  }
  return Array.from(fftExactFloat64(fullRe, fullIm, true).real);
}

/**
 * Polyphase rational multirate resampler, matching PTC Mathcad `multirate(v, n, m, [f])`.
 *
 * Resamples signal `x` by rational factor `n / m` using an optional linear-phase FIR
 * filter `filterCoeffs` (or an automatically designed anti-aliasing Kaiser-windowed FIR).
 *
 * @param x - Input 1-D real signal
 * @param n - Upsampling factor (positive integer)
 * @param m - Downsampling factor (positive integer)
 * @param filterCoeffs - Optional 1-D FIR filter coefficients
 * @returns Resampled signal of length `ceil(x.length * (n / gcd) / (m / gcd))`
 */
export function multirate(x: RealSeq, n: number, m: number, filterCoeffs?: RealSeq): number[] {
  if (filterCoeffs !== undefined) {
    return resamplePoly(x, n, m, { window: filterCoeffs });
  }
  return resamplePoly(x, n, m);
}

// =============================================================================
// Phase Extraction & Unwrapping (MATLAB unwrap, Mathcad phase / phasecor)
// =============================================================================

/** Complex-like value accepted by {@link phase}. */
export type PhaseValue = number | { readonly re: number; readonly im: number };

/**
 * Unwrap phase angles in radians (or custom `period`), matching MATLAB
 * `unwrap(p, tol, dim)` and `numpy.unwrap`.
 *
 * Accepts either positional `(p, tol?, dim?)` or options object `(p, opts)`.
 *
 * @param p - 1-D or 2-D array of phase angles
 * @param tolOrOpts - Jump tolerance `tol` (default `Math.PI`) or {@link UnwrapPhaseOptions}
 * @param dim - Optional 1-based dimension for 2-D arrays (`1` columns, `2` rows)
 * @returns Unwrapped phase array matching input shape
 */
export function unwrap(p: RealSeq, tolOrOpts?: number | UnwrapPhaseOptions, dim?: number): number[];
export function unwrap(
  p: readonly (readonly number[])[],
  tolOrOpts?: number | UnwrapPhaseOptions,
  dim?: number
): number[][];
export function unwrap(
  p: RealSeq | readonly (readonly number[])[],
  tolOrOpts?: number | UnwrapPhaseOptions,
  dim?: number
): number[] | number[][] {
  let opts: UnwrapPhaseOptions | undefined;
  if (typeof tolOrOpts === 'number') {
    opts = { tol: tolOrOpts };
    if (dim !== undefined) opts.dim = dim;
  } else if (tolOrOpts !== undefined) {
    if (typeof tolOrOpts !== 'object' || tolOrOpts === null || Array.isArray(tolOrOpts)) {
      throw new TypeError('unwrap: second argument must be a tolerance number or options object');
    }
    opts = dim !== undefined ? { ...tolOrOpts, dim } : tolOrOpts;
  } else if (dim !== undefined) {
    opts = { dim };
  }

  if (Array.isArray(p) && p.length > 0 && Array.isArray(p[0])) {
    // MATLAB defaults to unwrapping along columns (dim = 1 -> axis = 0) for 2-D matrices.
    const resolved: UnwrapPhaseOptions =
      opts?.axis === undefined && opts?.dim === undefined ? { ...opts, axis: 0 } : opts;
    return unwrapPhase(p as number[][], resolved);
  }
  return unwrapPhase(p as number[] | Float64Array, opts);
}

function scalarPhase(v: PhaseValue): number {
  if (typeof v === 'number') {
    if (Number.isNaN(v)) return NaN;
    return v < 0 ? Math.PI : 0;
  }
  if (typeof v === 'object' && v !== null && typeof v.re === 'number' && typeof v.im === 'number') {
    return Math.atan2(v.im, v.re);
  }
  throw new TypeError('phase: expected a number or complex { re, im } value');
}

/**
 * Elementwise phase angle in radians (`[-pi, pi]`), matching PTC Mathcad `phase(v)`.
 *
 * Accepts real or complex `{ re, im }` scalars, 1-D arrays, and 2-D matrices.
 *
 * @param v - Scalar, 1-D array, or 2-D matrix of real or `{ re, im }` values
 * @returns Phase angle(s) in radians with matching shape
 */
export function phase(v: PhaseValue): number;
export function phase(v: readonly PhaseValue[] | Float64Array): number[];
export function phase(v: readonly (readonly PhaseValue[])[]): number[][];
export function phase(
  v: PhaseValue | readonly PhaseValue[] | Float64Array | readonly (readonly PhaseValue[])[]
): number | number[] | number[][] {
  if (typeof v === 'number') return scalarPhase(v);
  if (v instanceof Float64Array) {
    const out = new Array<number>(v.length);
    for (let i = 0; i < v.length; i++) out[i] = scalarPhase(v[i]);
    return out;
  }
  if (Array.isArray(v)) {
    if (v.length > 0 && Array.isArray(v[0])) {
      return (v as readonly (readonly PhaseValue[])[]).map((row) => {
        if (!Array.isArray(row)) throw new TypeError('phase: ragged 2-D input');
        return row.map(scalarPhase);
      });
    }
    return (v as readonly PhaseValue[]).map(scalarPhase);
  }
  return scalarPhase(v as PhaseValue);
}

/**
 * Unwrap a vector of elementwise phases to remove `2*pi` jump discontinuities,
 * matching PTC Mathcad `phasecor(phasevec)`.
 *
 * @param phasevec - 1-D real array of wrapped phase angles in radians
 * @param opts - Optional {@link UnwrapPhaseOptions}
 * @returns Continuous unwrapped phase vector
 */
export function phasecor(phasevec: RealSeq, opts?: UnwrapPhaseOptions): number[] {
  return unwrapPhase(numberVector('phasecor', phasevec), opts);
}
