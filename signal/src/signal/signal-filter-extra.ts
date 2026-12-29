/**
 * Steady-state initial conditions (`lfilterZi`), zero-phase filtering (`filtfilt`,
 * `sosfiltfilt`), analytic signal (`hilbert`), and decimation (`decimate`).
 *
 * Matches `scipy.signal` (`lfilter_zi`, `filtfilt` with `padtype`/`padlen`/`method='gust'`/`axis`,
 * `sosfiltfilt`, `hilbert`) and MATLAB conventions.
 *
 * @packageDocumentation
 */
import { Complex, mathTyped } from '@danielsimonjr/mathts-core';
import { isNumberRows } from '../shared/is.js';
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import {
  binaryVectorTransform,
  matrixVector,
  signalVectorFunction,
  vectorResult,
  type OutputMatrix,
} from '@danielsimonjr/mathts-geometry/internal';
import {
  numberVector,
  vectorMatrixEntries,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { arithmeticFactories } from '@danielsimonjr/mathts-arithmetic/internal';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';

import { butter, firwin, lfilterState, padCoeffs, type Vec } from './filters/filter-design.js';
import { cheby1, sosfiltState, sosfiltZi } from './filters/iir-design.js';
import { resamplePoly } from './filters/smoothing-extra.js';
import { checkOptions, integerInRange, oneOf } from './spectral/spectral-options.js';
import { axisStrides, normalizeSignalAxis, reshapeToNested, unwrapRealND } from './nd-fft-core.js';
import { fftExactFloat64 } from './transforms/fft-core-f64.js';

type FilterInput = Vec | VectorMatrix;

/**
 * Steady-state initial conditions for `lfilter` so a constant input is unchanged at
 * the boundary — `scipy.signal.lfilter_zi`. Solves `(I - A^T) zi = B` where `A` is the
 * companion matrix of `a` and `B = b[1:] - a[1:] * b[0]`.
 */
export const lfilterZi = /* @__PURE__ */ binaryVectorTransform('lfilterZi', lfilterZiValue);

function lfilterZiValue(b: Vec, a: Vec): number[] {
  const { b: bb, a: aa, n } = padCoeffs(numberVector('lfilterZi', b), numberVector('lfilterZi', a));
  if (n < 2) return [];
  // Form I − Aᵀ directly from the normalized companion coefficients.
  const M = Array.from({ length: n - 1 }, (_, i) =>
    Array.from(
      { length: n - 1 },
      (_, j) => (i === j ? 1 : 0) + (j === 0 ? aa[i + 1] / aa[0] : j === i + 1 ? -1 : 0)
    )
  );
  const B = Array.from({ length: n - 1 }, (_, i) => bb[i + 1] - aa[i + 1] * bb[0]);
  let inverse: unknown;
  try {
    inverse = arithmeticFactories.inverse(M);
  } catch {
    throw new NumericError({
      reason: 'singular',
      fn: 'lfilterZi',
      message:
        'lfilterZi: filter has a pole at z=1 (singular I − Aᵀ); steady-state zi is undefined',
    });
  }
  if (!isNumberRows(inverse)) throw new TypeError('lfilterZi: inv returned a non-numeric matrix');
  const zi = inverse.map((row) => row.reduce((s, v, k) => s + v * B[k], 0));
  if (zi.some((v) => !Number.isFinite(v))) {
    throw new RangeError(
      'lfilterZi: non-finite steady state (unstable or marginally-stable filter)'
    );
  }
  return zi;
}

/** Boundary extension mode for {@link filtfilt} and {@link sosfiltfilt}. */
export type FiltfiltPadType = 'odd' | 'even' | 'constant' | null;

/** Boundary-condition method for {@link filtfilt}. */
export type FiltfiltMethod = 'pad' | 'gust';

/** Options for {@link filtfilt}. */
export interface PadlenOptions {
  /**
   * Boundary extension type (`'odd'` default, `'even'`, `'constant'`, or `null` for no padding),
   * matching `scipy.signal.filtfilt`.
   */
  padtype?: FiltfiltPadType;
  /**
   * Number of padding samples added at each end before filtering.
   * Default `3 * max(len a, len b)` (or `0` when `padtype === null`). Must satisfy
   * `0 <= padlen < x.length`.
   */
  padlen?: number | null;
  /**
   * Initial-condition method: `'pad'` (default, signal extension) or `'gust'`
   * (Gustafsson's method, no signal padding).
   */
  method?: FiltfiltMethod;
  /** Effective impulse-response length cap for `method: 'gust'` (optional). */
  irlen?: number | null;
  /** Axis along which to filter N-D nested arrays (default `-1`, last axis). */
  axis?: number;
}

/** Alias for {@link PadlenOptions}. */
export type FiltfiltOptions = PadlenOptions;

/** Options for {@link sosfiltfilt}. */
export interface SosFiltfiltOptions {
  /** Boundary extension type (`'odd'` default, `'even'`, `'constant'`, or `null`). */
  padtype?: FiltfiltPadType;
  /** Number of padding samples at each end (default `3 * (2 * nSections + 1 - minZeros)`). */
  padlen?: number | null;
  /** Axis along which to filter N-D nested arrays (default `-1`, last axis). */
  axis?: number;
}

/** Extend a 1-D signal `xx` at both ends by `pad` samples into a flat `Float64Array`. */
function extendSignalF64(
  xx: ArrayLike<number>,
  pad: number,
  padtype: FiltfiltPadType
): Float64Array {
  const n = xx.length;
  const total = pad === 0 || padtype === null ? n : n + 2 * pad;
  const ext = new Float64Array(total);
  if (n === 0) return ext;
  if (pad === 0 || padtype === null) {
    for (let i = 0; i < n; i++) ext[i] = xx[i];
    return ext;
  }
  const first = xx[0];
  const last = xx[n - 1];
  const rightOff = pad + n;
  if (padtype === 'odd') {
    const twoFirst = 2 * first;
    const twoLast = 2 * last;
    for (let i = 0; i < pad; i++) ext[i] = twoFirst - xx[pad - i];
    for (let i = 0; i < n; i++) ext[pad + i] = xx[i];
    for (let i = 0; i < pad; i++) ext[rightOff + i] = twoLast - xx[n - 2 - i];
  } else if (padtype === 'even') {
    for (let i = 0; i < pad; i++) ext[i] = xx[pad - i];
    for (let i = 0; i < n; i++) ext[pad + i] = xx[i];
    for (let i = 0; i < pad; i++) ext[rightOff + i] = xx[n - 2 - i];
  } else {
    // 'constant'
    for (let i = 0; i < pad; i++) ext[i] = first;
    for (let i = 0; i < n; i++) ext[pad + i] = xx[i];
    for (let i = 0; i < pad; i++) ext[rightOff + i] = last;
  }
  return ext;
}

/** Extend a 1-D signal `xx` at both ends by `pad` samples using `padtype`. */
function extendSignal(xx: readonly number[], pad: number, padtype: FiltfiltPadType): number[] {
  const ext = extendSignalF64(xx, pad, padtype);
  const out = new Array<number>(ext.length);
  for (let i = 0; i < ext.length; i++) out[i] = ext[i];
  return out;
}

/**
 * Solve tall linear least-squares `min ||W u - rhs||_2` via Householder QR
 * (for Gustafsson's `M x 2n` system with small `2n`).
 */
function solveLeastSquaresQR(W: number[][], rhs: readonly number[]): number[] {
  const m = W.length;
  const cols = m > 0 ? W[0].length : 0;
  if (cols === 0) return [];
  const R = W.map((row) => row.slice());
  const y = rhs.slice();

  for (let k = 0; k < cols && k < m; k++) {
    let norm2 = 0;
    for (let i = k; i < m; i++) norm2 += R[i][k] * R[i][k];
    const norm = Math.sqrt(norm2);
    if (norm === 0) continue;
    const sign = R[k][k] >= 0 ? 1 : -1;
    const u0 = R[k][k] + sign * norm;
    const v = new Float64Array(m - k);
    v[0] = u0;
    for (let i = k + 1; i < m; i++) v[i - k] = R[i][k];
    let vNorm2 = 0;
    for (let i = 0; i < v.length; i++) vNorm2 += v[i] * v[i];
    if (vNorm2 === 0) continue;
    const beta = 2 / vNorm2;

    for (let j = k; j < cols; j++) {
      let dot = 0;
      for (let i = k; i < m; i++) dot += v[i - k] * R[i][j];
      const s = beta * dot;
      for (let i = k; i < m; i++) R[i][j] -= s * v[i - k];
    }
    let yDot = 0;
    for (let i = k; i < m; i++) yDot += v[i - k] * y[i];
    const ys = beta * yDot;
    for (let i = k; i < m; i++) y[i] -= ys * v[i - k];
  }

  // Back-substitution on upper-triangular R[0..cols-1][0..cols-1].
  const sol = new Array<number>(cols).fill(0);
  for (let i = Math.min(cols, m) - 1; i >= 0; i--) {
    let sum = y[i];
    for (let j = i + 1; j < cols; j++) sum -= R[i][j] * sol[j];
    sol[i] = Math.abs(R[i][i]) > 1e-15 ? sum / R[i][i] : 0;
  }
  return sol;
}

/**
 * Gustafsson's method (1996) for zero-phase forward-backward filtering without
 * signal extension, matching `scipy.signal.filtfilt(..., method='gust')`.
 */
function filtfiltGust1D(bb: number[], aa: number[], xx: number[], irlen?: number | null): number[] {
  const M = xx.length;
  const n = Math.max(aa.length, bb.length) - 1;
  if (M === 0) return [];
  if (n === 0) {
    const g = (bb[0] / aa[0]) ** 2;
    return xx.map((v) => v * g);
  }

  // Zero-initial-state forward-backward and backward-forward responses.
  const yf0 = lfilterState(bb, aa, xx).y;
  const yfb0 = lfilterState(bb, aa, yf0.slice().reverse()).y.reverse();
  const yb0 = lfilterState(bb, aa, xx.slice().reverse()).y.reverse();
  const ybf0 = lfilterState(bb, aa, yb0).y;

  // Build observability matrices Of, Sf (length m = min(M, irlen) if specified, else M).
  const obsLen =
    irlen !== undefined && irlen !== null && Number.isInteger(irlen) && irlen > 0
      ? Math.min(M, irlen)
      : M;
  const zerosObs = new Array<number>(obsLen).fill(0);
  const Of: number[][] = [];
  const Sf: number[][] = [];
  for (let j = 0; j < n; j++) {
    const ej = new Array<number>(n).fill(0);
    ej[j] = 1;
    const colOf = lfilterState(bb, aa, zerosObs, ej).y;
    const colSf = lfilterState(bb, aa, colOf.slice().reverse()).y.reverse();
    Of.push(colOf);
    Sf.push(colSf);
  }

  // Assemble W = [Sf - Of, Ob - Sb] of shape obsLen x (2*n) and rhs = ybf0 - yfb0.
  // When obsLen === M, Ob[k] = Of[M-1-k] and Sb[k] = Sf[M-1-k].
  // When obsLen < M (truncated irlen), solve separately on start/end slices; here obsLen <= M.
  const W: number[][] = Array.from({ length: M }, (_, k) => {
    const row = new Array<number>(2 * n).fill(0);
    const kRev = M - 1 - k;
    for (let j = 0; j < n; j++) {
      const ofVal = k < obsLen ? Of[j][k] : 0;
      const sfVal = k < obsLen ? Sf[j][k] : 0;
      const obVal = kRev < obsLen ? Of[j][kRev] : 0;
      const sbVal = kRev < obsLen ? Sf[j][kRev] : 0;
      row[j] = sfVal - ofVal;
      row[n + j] = obVal - sbVal;
    }
    return row;
  });
  const rhs = Array.from({ length: M }, (_, k) => ybf0[k] - yfb0[k]);
  const sol = solveLeastSquaresQR(W, rhs);
  const xf = sol.slice(0, n);
  const xb = sol.slice(n, 2 * n);

  const yf = lfilterState(bb, aa, xx, xf).y;
  return lfilterState(bb, aa, yf.slice().reverse(), xb).y.reverse();
}

function filtfilt1D(bb: number[], aa: number[], xx: number[], opts?: PadlenOptions): number[] {
  const method = opts?.method ?? 'pad';
  if (method !== 'pad' && method !== 'gust') {
    throw new TypeError(`filtfilt: method must be 'pad' or 'gust' (got ${JSON.stringify(method)})`);
  }
  if (method === 'gust') {
    return filtfiltGust1D(bb, aa, xx, opts?.irlen);
  }

  const n = xx.length;
  const ntaps = Math.max(aa.length, bb.length);
  const padtype: FiltfiltPadType = opts?.padtype === undefined ? 'odd' : opts.padtype;
  if (padtype !== 'odd' && padtype !== 'even' && padtype !== 'constant' && padtype !== null) {
    throw new TypeError(
      `filtfilt: padtype must be 'odd', 'even', 'constant', or null (got ${JSON.stringify(padtype)})`
    );
  }

  let pad: number;
  if (padtype === null) {
    pad = 0;
  } else if (opts?.padlen === undefined || opts.padlen === null) {
    pad = 3 * ntaps;
    if (pad >= n) throw new RangeError(`filtfilt: signal length ${n} must exceed padlen ${pad}`);
  } else {
    pad = opts.padlen;
    if (!Number.isInteger(pad) || pad < 0 || pad >= n) {
      throw new RangeError(`filtfilt: padlen must be an integer in [0, ${n}), got ${pad}`);
    }
  }

  const ext = extendSignalF64(xx, pad, padtype);
  const extLen = ext.length;
  if (extLen === 0) return [];
  const { b: bn, a: an, n: coeffLen } = padCoeffs(bb, aa);
  const b0 = bn[0];
  const out = new Array<number>(n);

  if (coeffLen <= 1) {
    const g = b0 * b0;
    for (let i = 0; i < n; i++) out[i] = ext[pad + i] * g;
    return out;
  }

  const zi = lfilterZiValue(bb, aa);
  const order = coeffLen - 1;
  const last = order - 1;
  const bLast = bn[order];
  const aLast = an[order];
  const z = new Float64Array(order);

  // Forward pass in-place on `ext` (Direct-Form II transposed never re-reads ext[m]).
  const x0 = ext[0];
  for (let i = 0; i < order; i++) z[i] = zi[i] * x0;
  for (let m = 0; m < extLen; m++) {
    const xm = ext[m];
    const ym = b0 * xm + z[0];
    for (let i = 0; i < last; i++) z[i] = bn[i + 1] * xm + z[i + 1] - an[i + 1] * ym;
    z[last] = bLast * xm - aLast * ym;
    ext[m] = ym;
  }

  // Backward pass walking `ext` in reverse — no `.slice().reverse()` copies — writing
  // the interior slice [pad .. pad + n - 1] directly into `out`.
  const xEnd = ext[extLen - 1];
  for (let i = 0; i < order; i++) z[i] = zi[i] * xEnd;
  const hiIdx = pad + n;
  for (let m = extLen - 1; m >= 0; m--) {
    const xm = ext[m];
    const ym = b0 * xm + z[0];
    for (let i = 0; i < last; i++) z[i] = bn[i + 1] * xm + z[i + 1] - an[i + 1] * ym;
    z[last] = bLast * xm - aLast * ym;
    if (m >= pad && m < hiIdx) {
      out[m - pad] = ym;
    }
  }
  return out;
}

function filtfiltRun(
  b: FilterInput,
  a: FilterInput,
  x: FilterInput | readonly unknown[],
  opts?: PadlenOptions
): unknown {
  const bVec = matrixVector(b) ? (vectorMatrixEntries('filtfilt', b) as number[]) : b;
  const aVec = matrixVector(a) ? (vectorMatrixEntries('filtfilt', a) as number[]) : a;
  const bb = numberVector('filtfilt', bVec);
  const aa = numberVector('filtfilt', aVec);
  if (aa.length === 0 || aa[0] === 0) {
    throw new RangeError('filtfilt: denominator a must be non-empty with a[0] !== 0');
  }

  const isNested = Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
  if (isNested || (opts?.axis !== undefined && !matrixVector(x))) {
    const buf = unwrapRealND('filtfilt', x);
    const ndim = buf.shape.length;
    const ax = normalizeSignalAxis('filtfilt', opts?.axis ?? -1, ndim);
    const len = buf.shape[ax];
    const { outer, inner } = axisStrides(buf.shape, ax);
    const out = new Float64Array(buf.data.length);
    const lane = new Array<number>(len);
    for (let o = 0; o < outer; o++) {
      for (let i = 0; i < inner; i++) {
        for (let k = 0; k < len; k++) lane[k] = buf.data[o * len * inner + k * inner + i];
        const y = filtfilt1D(bb, aa, lane, opts);
        for (let k = 0; k < len; k++) out[o * len * inner + k * inner + i] = y[k];
      }
    }
    return reshapeToNested(out, buf.shape);
  }

  const xVec = matrixVector(x) ? (vectorMatrixEntries('filtfilt', x) as number[]) : (x as Vec);
  const xx = numberVector('filtfilt', xVec);
  const filtered = filtfilt1D(bb, aa, xx, opts);
  return matrixVector(x) ? vectorResult(x, filtered) : filtered;
}

/**
 * Zero-phase forward-backward digital filtering, matching `scipy.signal.filtfilt`
 * and MATLAB `filtfilt`.
 *
 * Supports boundary extension `padtype` (`'odd'`, `'even'`, `'constant'`, `null`),
 * explicit `padlen`, Gustafsson's method (`method: 'gust'`), and N-D `axis`.
 *
 * @param b - Numerator coefficients
 * @param a - Denominator coefficients (`a[0] !== 0`)
 * @param x - Input signal (1-D vector, Matrix, or N-D nested array)
 * @param opts - Optional `{ padtype?, padlen?, method?, irlen?, axis? }`
 * @returns Zero-phase filtered signal with the same shape as `x`
 */
export const filtfilt = /* @__PURE__ */ mathTyped('filtfilt', {
  'any, any, any': filtfiltRun,
  'any, any, any, Object | undefined': filtfiltRun,
}) as {
  (b: FilterInput, a: FilterInput, x: Vec, opts?: PadlenOptions): number[];
  (b: FilterInput, a: FilterInput, x: VectorMatrix, opts?: PadlenOptions): OutputMatrix;
  (b: FilterInput, a: FilterInput, x: number[][], opts?: PadlenOptions): number[][];
  (b: FilterInput, a: FilterInput, x: number[][][], opts?: PadlenOptions): number[][][];
};

// =============================================================================
// Zero-phase SOS filtering (`sosfiltfilt`)
// =============================================================================

function sosfiltfilt1D(
  sos: readonly (readonly number[])[],
  xx: number[],
  opts?: SosFiltfiltOptions
): number[] {
  const n = xx.length;
  const nSections = sos.length;
  if (nSections === 0) return xx.slice();
  for (const sec of sos) {
    if (sec.length !== 6) {
      throw new RangeError(
        'sosfiltfilt: each section must have 6 coefficients [b0,b1,b2,a0,a1,a2]'
      );
    }
  }
  const padtype: FiltfiltPadType = opts?.padtype === undefined ? 'odd' : opts.padtype;
  if (padtype !== 'odd' && padtype !== 'even' && padtype !== 'constant' && padtype !== null) {
    throw new TypeError(
      `sosfiltfilt: padtype must be 'odd', 'even', 'constant', or null (got ${JSON.stringify(padtype)})`
    );
  }

  let pad: number;
  if (padtype === null) {
    pad = 0;
  } else if (opts?.padlen === undefined || opts.padlen === null) {
    let b2Zeros = 0;
    let a2Zeros = 0;
    for (const sec of sos) {
      if (sec[2] === 0) b2Zeros++;
      if (sec[5] === 0) a2Zeros++;
    }
    const ntaps = 2 * nSections + 1 - Math.min(b2Zeros, a2Zeros);
    pad = 3 * ntaps;
    if (pad >= n) {
      throw new RangeError(`sosfiltfilt: signal length ${n} must exceed padlen ${pad}`);
    }
  } else {
    pad = opts.padlen;
    if (!Number.isInteger(pad) || pad < 0 || pad >= n) {
      throw new RangeError(`sosfiltfilt: padlen must be an integer in [0, ${n}), got ${pad}`);
    }
  }

  const ext = extendSignal(xx, pad, padtype);
  if (ext.length === 0) return [];
  const zi = sosfiltZi(sos);
  const fwdZi = zi.map((row) => [row[0] * ext[0], row[1] * ext[0]]);
  const fwd = sosfiltState(sos, ext, fwdZi).y;
  const rev = fwd.slice().reverse();
  const backZi = zi.map((row) => [row[0] * rev[0], row[1] * rev[0]]);
  const back = sosfiltState(sos, rev, backZi).y.reverse();
  return back.slice(pad, pad + n);
}

/**
 * Forward-backward zero-phase filtering using cascaded second-order sections,
 * matching `scipy.signal.sosfiltfilt(sos, x, axis, padtype, padlen)`.
 *
 * @param sosInput - `nSections x 6` array or Matrix of second-order sections
 * @param x - Input signal (1-D vector, Matrix, or N-D nested array)
 * @param opts - Optional `{ padtype?, padlen?, axis? }`
 * @returns Zero-phase filtered signal
 */
export function sosfiltfilt(
  sosInput: NativeMatrixInput<readonly (readonly number[])[]>,
  x: Vec,
  opts?: SosFiltfiltOptions
): number[];
export function sosfiltfilt(
  sosInput: NativeMatrixInput<readonly (readonly number[])[]>,
  x: number[][],
  opts?: SosFiltfiltOptions
): number[][];
export function sosfiltfilt(
  sosInput: NativeMatrixInput<readonly (readonly number[])[]>,
  x: number[][][],
  opts?: SosFiltfiltOptions
): number[][][];
export function sosfiltfilt(
  sosInput: NativeMatrixInput<readonly (readonly number[])[]>,
  x: VectorMatrix,
  opts?: SosFiltfiltOptions
): OutputMatrix;
export function sosfiltfilt(
  sosInput: NativeMatrixInput<readonly (readonly number[])[]>,
  x: unknown,
  opts?: SosFiltfiltOptions
): unknown {
  const sos: readonly (readonly number[])[] = nativeMatrixRows(sosInput);
  const isNested = Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
  if (isNested || (opts?.axis !== undefined && !matrixVector(x))) {
    const buf = unwrapRealND('sosfiltfilt', x);
    const ndim = buf.shape.length;
    const ax = normalizeSignalAxis('sosfiltfilt', opts?.axis ?? -1, ndim);
    const len = buf.shape[ax];
    const { outer, inner } = axisStrides(buf.shape, ax);
    const out = new Float64Array(buf.data.length);
    const lane = new Array<number>(len);
    for (let o = 0; o < outer; o++) {
      for (let i = 0; i < inner; i++) {
        for (let k = 0; k < len; k++) lane[k] = buf.data[o * len * inner + k * inner + i];
        const y = sosfiltfilt1D(sos, lane, opts);
        for (let k = 0; k < len; k++) out[o * len * inner + k * inner + i] = y[k];
      }
    }
    return reshapeToNested(out, buf.shape);
  }
  const xVec = matrixVector(x) ? (vectorMatrixEntries('sosfiltfilt', x) as number[]) : (x as Vec);
  const xx = numberVector('sosfiltfilt', xVec);
  const filtered = sosfiltfilt1D(sos, xx, opts);
  return matrixVector(x) ? vectorResult(x, filtered) : filtered;
}

// =============================================================================
// Analytic signal via Hilbert transform (`hilbert`)
// =============================================================================

/** Options for {@link hilbert}, matching `scipy.signal.hilbert`. */
export interface HilbertOptions {
  /** Number of Fourier components (zero-pads or truncates along `axis`; default length along `axis`). */
  N?: number;
  /** Axis along which to compute the analytic signal (default `-1`). */
  axis?: number;
}

function hilbert1D(samples: readonly number[], N?: number): Complex[] {
  const len = N ?? samples.length;
  if (!Number.isInteger(len) || len < 0) {
    throw new RangeError(`hilbert: N must be a non-negative integer (got ${len})`);
  }
  if (len === 0) return [];
  const padded = new Float64Array(len);
  const copyLen = Math.min(samples.length, len);
  for (let i = 0; i < copyLen; i++) padded[i] = samples[i];

  const spec = fftExactFloat64(padded, new Float64Array(len), false);
  const { real, imag } = spec;
  for (let i = 1; i < (len + 1) >> 1; i++) {
    real[i] *= 2;
    imag[i] *= 2;
  }
  for (let i = (len >> 1) + 1; i < len; i++) {
    real[i] = 0;
    imag[i] = 0;
  }
  const analytic = fftExactFloat64(real, imag, true);
  return Array.from({ length: len }, (_, i) => new Complex(analytic.real[i], analytic.imag[i]));
}

function reshapeComplexNested(data: Complex[], shape: readonly number[]): unknown {
  if (shape.length === 1) return data;
  const total = data.length;
  const build = (dim: number, offset: number, size: number): unknown[] => {
    const dimLen = shape[dim];
    const subSize = dimLen === 0 ? 0 : size / dimLen;
    if (dim === shape.length - 1) {
      return data.slice(offset, offset + dimLen);
    }
    const out = new Array<unknown>(dimLen);
    for (let i = 0; i < dimLen; i++) {
      out[i] = build(dim + 1, offset + i * subSize, subSize);
    }
    return out;
  };
  return build(0, 0, total);
}

/**
 * Compute the analytic signal `x_a = x + j * H(x)` using the Hilbert transform,
 * matching `scipy.signal.hilbert(x, N=None, axis=-1)` and MATLAB `hilbert(x, n)`.
 *
 * Unlike {@link hilbertTransform} (which returns only the imaginary part `H(x)`),
 * `hilbert` returns the full complex analytic signal (`Complex[]` for 1-D input,
 * or nested `Complex` arrays for N-D input).
 *
 * @param x - Real input signal (1-D array, TypedArray, Matrix, or N-D nested array)
 * @param nOrOpts - Optional Fourier length `N` or `{ N?, axis? }`
 * @param axis - Optional axis index (default `-1`)
 * @returns Complex analytic signal (`Complex[]` or nested `Complex` arrays)
 */
export function hilbert(x: Vec, nOrOpts?: number | HilbertOptions, axis?: number): Complex[];
export function hilbert(
  x: number[][],
  nOrOpts?: number | HilbertOptions,
  axis?: number
): Complex[][];
export function hilbert(x: unknown, nOrOpts?: number | HilbertOptions, axis?: number): unknown;
export function hilbert(x: unknown, nOrOpts?: number | HilbertOptions, axis?: number): unknown {
  let N: number | undefined;
  let resolvedAxis = axis;
  if (typeof nOrOpts === 'number') {
    N = nOrOpts;
  } else if (typeof nOrOpts === 'object' && nOrOpts !== null) {
    N = nOrOpts.N;
    if (nOrOpts.axis !== undefined) resolvedAxis = nOrOpts.axis;
  } else if (nOrOpts !== undefined) {
    throw new TypeError(`hilbert: expected length N or options object (got ${typeof nOrOpts})`);
  }

  if (N !== undefined && (typeof N !== 'number' || !Number.isInteger(N) || N < 0)) {
    throw new RangeError(`hilbert: N must be a non-negative integer (got ${N})`);
  }

  const isNested = Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
  if (isNested || (resolvedAxis !== undefined && !matrixVector(x))) {
    const buf = unwrapRealND('hilbert', x);
    const ndim = buf.shape.length;
    const ax = normalizeSignalAxis('hilbert', resolvedAxis ?? -1, ndim);
    const len = buf.shape[ax];
    const outLen = N ?? len;
    const outShape = buf.shape.slice();
    outShape[ax] = outLen;
    const { outer, inner } = axisStrides(buf.shape, ax);
    const totalOut = outShape.reduce((a, b) => a * b, 1);
    const out = new Array<Complex>(totalOut);
    const lane = new Array<number>(len);
    for (let o = 0; o < outer; o++) {
      for (let i = 0; i < inner; i++) {
        for (let k = 0; k < len; k++) lane[k] = buf.data[o * len * inner + k * inner + i];
        const res = hilbert1D(lane, outLen);
        for (let k = 0; k < outLen; k++) out[o * outLen * inner + k * inner + i] = res[k];
      }
    }
    return reshapeComplexNested(out, outShape);
  }

  const vec = matrixVector(x) ? (vectorMatrixEntries('hilbert', x) as number[]) : (x as Vec);
  const samples = numberVector('hilbert', vec);
  return hilbert1D(samples, N);
}

// =============================================================================
// Decimation (anti-aliased downsampling)
// =============================================================================

/** Options for {@link decimate}. */
export interface DecimateOptions extends PadlenOptions {
  /**
   * Anti-alias filter: `'butter'` (default), a Butterworth lowpass of order 4; `'iir'`, the
   * Chebyshev type I lowpass of SciPy and MATLAB (order 8, 0.05 dB ripple, cutoff `0.8 / q`);
   * `'fir'`, a Hamming-windowed FIR filter with cutoff `1 / q`.
   */
  ftype?: 'butter' | 'iir' | 'fir';
  /** Filter order (default 4, 8 and `20 q` for the three types, as SciPy). */
  n?: number;
  /** Filter without a phase shift (default `true`); `false` filters forward only. */
  zeroPhase?: boolean;
}

/**
 * Downsample `x` by an integer factor `q`: apply an anti-alias lowpass, then take every `q`-th
 * sample.
 *
 * The default filter is a Butterworth lowpass (order 4, cutoff `min(0.8/q, 0.99)` of Nyquist).
 * `{ ftype: 'iir' }` is the default of `scipy.signal.decimate` and MATLAB `decimate`.
 *
 * @param x - Input signal
 * @param q - Downsampling factor (positive integer)
 * @param opts - {@link DecimateOptions}; the padding options apply to a zero-phase IIR filter
 * @returns Downsampled signal, length `ceil(x.length / q)`
 */
export const decimate = /* @__PURE__ */ signalVectorFunction(
  'decimate',
  ['any, number', 'any, number, Object | undefined'],
  decimateValue
);

function decimateValue(x: readonly number[], q: number, options?: DecimateOptions): number[] {
  if (!Number.isInteger(q) || q < 1) {
    throw new RangeError('decimate: q must be a positive integer');
  }
  const {
    ftype: filterType = 'butter',
    n: requested,
    zeroPhase = true,
    ...padding
  } = checkOptions('decimate', options, [
    'ftype',
    'n',
    'zeroPhase',
    'padtype',
    'padlen',
    'method',
    'irlen',
    'axis',
  ]);
  const ftype = oneOf('decimate', 'ftype', filterType, ['butter', 'iir', 'fir']);
  if (q === 1 && options?.ftype === undefined) return x.slice();
  const samples = numberVector('decimate', x);
  const order = integerInRange(
    'decimate',
    'n',
    requested ?? { butter: 4, iir: 8, fir: 20 * q }[ftype],
    1
  );
  const paddingKeys = Object.keys(padding);
  if ((ftype === 'fir' || !zeroPhase) && paddingKeys.length > 0) {
    throw new RangeError(`decimate: ${paddingKeys[0]} applies to a zero-phase IIR filter only`);
  }

  if (ftype === 'fir') {
    const h = firwin(order + 1, 1 / q, { window: 'hamming' });
    if (zeroPhase) return resamplePoly(samples, 1, q, { window: h });
    return Array.from({ length: Math.ceil(samples.length / q) }, (_, k) => {
      let s = 0;
      for (let i = 0; i < h.length && i <= k * q; i++) s += h[i] * samples[k * q - i];
      return s;
    });
  }

  let filtered: number[];
  if (ftype === 'iir') {
    const sos = cheby1(order, 0.05, 0.8 / q, { output: 'sos' });
    const { padtype, padlen, method, irlen } = padding;
    if (method === 'gust' || irlen !== undefined) {
      throw new RangeError("decimate: method 'gust' and irlen need ftype 'butter'");
    }
    filtered = zeroPhase
      ? sosfiltfilt(sos, samples, { padtype, padlen })
      : sosfiltState(sos, samples).y;
  } else {
    const { b, a } = butter(order, Math.min(0.8 / q, 0.99));
    filtered = zeroPhase ? filtfilt1D(b, a, samples, padding) : lfilterState(b, a, samples).y;
  }
  return filtered.filter((_, i) => i % q === 0);
}
