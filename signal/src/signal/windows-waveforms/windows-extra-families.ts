/**
 * Extended window families covering SciPy `scipy.signal.windows`, MATLAB Signal
 * Processing Toolbox, PTC Mathcad, and Wolfram Language / Mathematica windows.
 *
 * All discrete window constructors accept `opts.sym` (default `true`, symmetric).
 * Setting `opts.sym = false` builds the DFT-periodic variant (length `n + 1`,
 * last sample dropped), matching SciPy.
 *
 * @packageDocumentation
 */

import { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';
import { besselIScalar } from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import {
  symTridiagEigenvalue,
  symTridiagEigenvector,
} from '../../numeric/matrix-numerics/tridiagonal-eigen.js';

/** Options shared by the window constructors. */
export interface WindowOptions {
  /** Symmetric window (default `true`). `false` gives the periodic variant. */
  sym?: boolean;
}

/** Options for {@link taylorWindow}. */
export interface TaylorWindowOptions extends WindowOptions {
  /** Normalize the window so the peak (center) value is 1 (default `true`, matching SciPy). */
  norm?: boolean;
}

/** Normalization mode for {@link dpss}. */
export type DpssNorm = 2 | 'approximate' | 'subsample';

/** Options for {@link dpss}. */
export interface DpssOptions extends WindowOptions {
  /** Number of Slepian sequences to return (`1 <= kmax <= n`). When omitted, returns a single taper `number[]`. */
  kmax?: number;
  /** Normalization mode (`2` for unit L2 norm, `'approximate'`, or `'subsample'`). */
  norm?: DpssNorm;
  /** When `true`, also return the spectral concentration ratios `{ windows, ratios }`. */
  returnRatios?: boolean;
}

/** Result returned by {@link dpss} when `returnRatios: true`. */
export interface DpssResult {
  /** Single taper (`number[]`) when `kmax` is omitted, or `kmax × n` matrix (`number[][]`). */
  windows: number[] | number[][];
  /** Concentration ratio(s) in `[0, 1]` corresponding to `windows`. */
  ratios: number | number[];
}

/** Validate a non-negative integer window length and allocation guard. */
export function validateWindowLength(fn: string, n: number): void {
  if (typeof n !== 'number') {
    throw new TypeError(`${fn}: window length must be a number, got ${typeof n}`);
  }
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`${fn}: window length must be a non-negative integer, got ${n}`);
  }
  assertAllocSize('window', [n]);
}

/** Validate an optional `WindowOptions` object and extract `sym` (default `true`). */
export function resolveSymOption(fn: string, opts: WindowOptions | undefined): boolean {
  if (opts === undefined) return true;
  if (typeof opts !== 'object' || opts === null || Array.isArray(opts)) {
    throw new TypeError(`${fn}: options must be a plain object`);
  }
  if (opts.sym !== undefined && typeof opts.sym !== 'boolean') {
    throw new TypeError(`${fn}: opts.sym must be a boolean`);
  }
  return opts.sym ?? true;
}

/**
 * Run a window kernel over effective length `M` and return the first `n` samples.
 * The periodic variant is built at `M = n + 1` and truncated to `n`.
 */
export function buildWindowCore(
  fn: string,
  n: number,
  opts: WindowOptions | undefined,
  kernel: (M: number) => number[]
): number[] {
  validateWindowLength(fn, n);
  const sym = resolveSymOption(fn, opts);
  if (n === 0) return [];
  const M = sym || n <= 1 ? n : n + 1;
  if (M === 1) return [1];
  return kernel(M).slice(0, n);
}

/** Generalized cosine-sum window: `sum_k (-1)^k a[k] cos(2 pi k i / (M - 1))`. */
export function cosineSumCore(M: number, a: readonly number[]): number[] {
  const out = new Array<number>(M);
  for (let i = 0; i < M; i++) {
    const x = (2 * Math.PI * i) / (M - 1);
    let s = 0;
    for (let k = 0; k < a.length; k++) {
      s += (k % 2 === 0 ? 1 : -1) * a[k] * Math.cos(k * x);
    }
    out[i] = s;
  }
  return out;
}

/** Normalized sinc `sin(pi * x) / (pi * x)` with `sinc(0) = 1`. */
function normSinc(x: number): number {
  if (x === 0) return 1;
  const px = Math.PI * x;
  return Math.sin(px) / px;
}

/** Validate a finite number parameter. */
function assertFiniteNumber(fn: string, name: string, value: number): void {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite, got ${value}`);
  }
}

// =============================================================================
// SciPy / MATLAB Window Functions
// =============================================================================

/**
 * Modified Bartlett-Hann window (`scipy.signal.windows.barthann`).
 *
 * `w[i] = 0.62 - 0.48 * |i/(M-1) - 0.5| + 0.38 * cos(2*pi*(i/(M-1) - 0.5))`.
 *
 * @param n - Number of points in the output window
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function barthann(n: number, opts?: WindowOptions): number[] {
  return buildWindowCore('barthann', n, opts, (M) => {
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      const fac = Math.abs(i / (M - 1) - 0.5);
      out[i] = 0.62 - 0.48 * fac + 0.38 * Math.cos(2 * Math.PI * fac);
    }
    return out;
  });
}

/**
 * Modified Bartlett-Hann window (MATLAB `barthannwin` alias for {@link barthann}).
 *
 * @param n - Number of points in the output window
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function barthannwin(n: number, opts?: WindowOptions): number[] {
  return barthann(n, opts);
}

/**
 * Bartlett-Hann window (Mathematica `BartlettHannWindow` sampled on `[-1/2, 1/2]`).
 *
 * @param n - Number of points in the output window
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function bartlettHannWindow(n: number, opts?: WindowOptions): number[] {
  return barthann(n, opts);
}

/**
 * Triangular window (`scipy.signal.windows.triang` / MATLAB `triang`).
 *
 * Unlike the Bartlett window, endpoints are non-zero (`2/(M+1)` for odd `M`,
 * `1/M` for even `M`).
 *
 * @param n - Number of points in the output window
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function triang(n: number, opts?: WindowOptions): number[] {
  return buildWindowCore('triang', n, opts, (M) => {
    const out = new Array<number>(M);
    const half = Math.floor((M + 1) / 2);
    if (M % 2 === 0) {
      for (let i = 0; i < half; i++) {
        const val = (2 * (i + 1) - 1) / M;
        out[i] = val;
        out[M - 1 - i] = val;
      }
    } else {
      for (let i = 0; i < half; i++) {
        const val = (2 * (i + 1)) / (M + 1);
        out[i] = val;
        out[M - 1 - i] = val;
      }
    }
    return out;
  });
}

/**
 * Dolph-Chebyshev window (`scipy.signal.windows.chebwin` / MATLAB `chebwin`).
 *
 * Computes the Chebyshev polynomial samples analytically in frequency space and
 * transforms back via exact arbitrary-length DFT ({@link fftExactFloat64}),
 * normalized so the peak value is `1`.
 *
 * @param n - Number of points in the output window
 * @param at - Sidelobe attenuation in dB (default `100`, matching MATLAB `chebwin(L)`)
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function chebwin(n: number, at: number = 100, opts?: WindowOptions): number[] {
  assertFiniteNumber('chebwin', 'at', at);
  assertLoopOrder('chebwin', 'n', n, 1_000_000);
  return buildWindowCore('chebwin', n, opts, (M) => {
    const order = M - 1;
    const val = Math.pow(10, Math.abs(at) / 20);
    const beta = Math.cosh(Math.acosh(val) / order);
    const pRe = new Float64Array(M);
    const pIm = new Float64Array(M);
    const signNeg = M % 2 === 1 ? 1 : -1;

    for (let k = 0; k < M; k++) {
      const x = beta * Math.cos((Math.PI * k) / M);
      let pk: number;
      if (x > 1) {
        pk = Math.cosh(order * Math.acosh(x));
      } else if (x < -1) {
        pk = signNeg * Math.cosh(order * Math.acosh(-x));
      } else {
        pk = Math.cos(order * Math.acos(x));
      }
      if (M % 2 === 1) {
        pRe[k] = pk;
      } else {
        const angle = (Math.PI * k) / M;
        pRe[k] = pk * Math.cos(angle);
        pIm[k] = pk * Math.sin(angle);
      }
    }

    const spec = fftExactFloat64(pRe, M % 2 === 1 ? undefined : pIm, false);
    const out = new Array<number>(M);
    if (M % 2 === 1) {
      const half = (M + 1) / 2;
      // [w[half-1], ..., w[1], w[0], w[1], ..., w[half-1]]
      for (let i = 0; i < half - 1; i++) {
        out[i] = spec.real[half - 1 - i];
      }
      for (let i = 0; i < half; i++) {
        out[half - 1 + i] = spec.real[i];
      }
    } else {
      const half = M / 2;
      // [w[half], ..., w[1], w[1], ..., w[half]]
      for (let i = 0; i < half; i++) {
        out[i] = spec.real[half - i];
        out[half + i] = spec.real[i + 1];
      }
    }

    let maxVal = -Infinity;
    for (let i = 0; i < M; i++) {
      if (out[i] > maxVal) maxVal = out[i];
    }
    if (maxVal !== 0) {
      for (let i = 0; i < M; i++) out[i] /= maxVal;
    }
    return out;
  });
}

/**
 * Taylor window (`scipy.signal.windows.taylor`).
 *
 * Named `taylorWindow` to avoid colliding with the CAS series expander `taylor`.
 * Produces a window with `nbar - 1` approximately constant-level sidelobes
 * adjacent to the mainlobe at level `-sll` dB (`sll > 0`).
 *
 * @param n - Number of points in the output window
 * @param nbar - Number of nearly constant-level sidelobes (integer `>= 1`, default `4`)
 * @param sll - Positive sidelobe suppression in dB (default `30`)
 * @param opts - Optional `{ norm?: boolean; sym?: boolean }` (both default `true`)
 * @returns Window samples of length `n`
 */
export function taylorWindow(
  n: number,
  nbar: number = 4,
  sll: number = 30,
  opts?: TaylorWindowOptions
): number[] {
  if (typeof nbar !== 'number' || !Number.isInteger(nbar) || nbar < 1) {
    throw new RangeError(`taylorWindow: nbar must be a positive integer, got ${String(nbar)}`);
  }
  assertFiniteNumber('taylorWindow', 'sll', sll);
  if (sll < 0) {
    throw new RangeError(`taylorWindow: sll must be >= 0 dB, got ${sll}`);
  }
  const norm = opts?.norm ?? true;
  if (typeof norm !== 'boolean') {
    throw new TypeError('taylorWindow: opts.norm must be a boolean');
  }
  return buildWindowCore('taylorWindow', n, opts, (M) => {
    const B = Math.pow(10, sll / 20);
    const A = Math.acosh(B) / Math.PI;
    const s2 = (nbar * nbar) / (A * A + (nbar - 0.5) * (nbar - 0.5));
    const count = nbar - 1;
    const Fm = new Float64Array(count);

    for (let mi = 0; mi < count; mi++) {
      const m = mi + 1;
      const m2 = m * m;
      let numer = mi % 2 === 0 ? 1 : -1;
      let denom = 2;
      for (let j = 0; j < count; j++) {
        const k = j + 1;
        numer *= 1 - m2 / s2 / (A * A + (k - 0.5) * (k - 0.5));
        if (j !== mi) {
          denom *= 1 - m2 / (k * k);
        }
      }
      Fm[mi] = numer / denom;
    }

    const evalW = (pos: number): number => {
      let sum = 0;
      const base = (2 * Math.PI * (pos - M / 2 + 0.5)) / M;
      for (let mi = 0; mi < count; mi++) {
        sum += Fm[mi] * Math.cos((mi + 1) * base);
      }
      return 1 + 2 * sum;
    };

    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      out[i] = evalW(i);
    }
    if (norm) {
      const scale = 1 / evalW((M - 1) / 2);
      for (let i = 0; i < M; i++) out[i] *= scale;
    }
    return out;
  });
}

/**
 * Taylor window matching MATLAB `taylorwin(L, nbar, sll)`.
 *
 * Follows MATLAB conventions: `sll` is specified as a non-positive dB level
 * relative to the mainlobe peak (default `-30`), and coefficients are unnormalized
 * (`norm = false`).
 *
 * @param n - Window length `L`
 * @param nbar - Number of nearly constant-level sidelobes (default `4`)
 * @param sll - Maximum sidelobe level in dB (`<= 0`, default `-30`)
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function taylorwin(
  n: number,
  nbar: number = 4,
  sll: number = -30,
  opts?: WindowOptions
): number[] {
  assertFiniteNumber('taylorwin', 'sll', sll);
  if (sll > 0) {
    throw new RangeError(`taylorwin: MATLAB sll must be <= 0 dB, got ${sll}`);
  }
  return taylorWindow(n, nbar, -sll, { norm: false, sym: opts?.sym });
}

/**
 * Discrete Prolate Spheroidal Sequences (DPSS / Slepian tapers), matching
 * `scipy.signal.windows.dpss` and MATLAB `dpss`.
 *
 * Solves Slepian's commuting symmetric tridiagonal eigenproblem for the
 * `kmax` largest eigenvalues, enforces the Percival–Walden sign convention,
 * and optionally returns the exact spectral concentration ratios.
 *
 * @param n - Window length `M`
 * @param nw - Standardized half-bandwidth `NW = M * W` (`0 < NW < M / 2`)
 * @param kmaxOrOpts - Optional integer `Kmax` or options object `{ kmax?, sym?, norm?, returnRatios? }`
 * @param opts - Optional options object when `kmax` is passed positionally
 * @returns Single taper `number[]`, matrix `number[][]` of `kmax` tapers, or `{ windows, ratios }`
 */
export function dpss(
  n: number,
  nw: number,
  kmaxOrOpts?: number | DpssOptions,
  opts?: DpssOptions
): number[] | number[][] | DpssResult {
  validateWindowLength('dpss', n);
  assertLoopOrder('dpss', 'n', n, 16_384);
  assertFiniteNumber('dpss', 'nw', nw);

  let merged: DpssOptions;
  if (typeof kmaxOrOpts === 'number') {
    if (opts !== undefined && (typeof opts !== 'object' || opts === null || Array.isArray(opts))) {
      throw new TypeError('dpss: opts must be a plain object');
    }
    merged = { ...opts, kmax: kmaxOrOpts };
  } else if (kmaxOrOpts === undefined) {
    merged = opts ?? {};
  } else if (typeof kmaxOrOpts === 'object' && kmaxOrOpts !== null && !Array.isArray(kmaxOrOpts)) {
    merged = kmaxOrOpts;
  } else {
    throw new TypeError('dpss: third argument must be an integer kmax or an options object');
  }

  const sym = resolveSymOption('dpss', merged);
  const singleton = merged.kmax === undefined;
  const kmax = singleton ? 1 : merged.kmax!;
  const returnRatios = merged.returnRatios ?? false;
  if (typeof returnRatios !== 'boolean') {
    throw new TypeError('dpss: returnRatios must be a boolean');
  }
  const norm: DpssNorm = merged.norm ?? (singleton ? 'approximate' : 2);
  if (norm !== 2 && norm !== 'approximate' && norm !== 'subsample') {
    throw new RangeError(`dpss: norm must be 2, 'approximate', or 'subsample'`);
  }

  if (n === 0) {
    const emptyWin = singleton ? [] : [];
    return returnRatios ? { windows: emptyWin, ratios: singleton ? 1 : [] } : emptyWin;
  }
  if (n === 1) {
    const ones = [1];
    if (!returnRatios) return singleton ? ones : [ones];
    return { windows: singleton ? ones : [ones], ratios: singleton ? 1 : [1] };
  }
  if (!Number.isInteger(kmax) || kmax < 1 || kmax > n) {
    throw new RangeError(`dpss: kmax must be an integer in [1, ${n}], got ${kmax}`);
  }
  if (!(nw > 0 && nw < n / 2)) {
    throw new RangeError(`dpss: nw must satisfy 0 < nw < n / 2 (${n / 2}), got ${nw}`);
  }

  const needsTrunc = !sym;
  const M = needsTrunc ? n + 1 : n;
  const W = nw / M;

  // Build Slepian's symmetric tridiagonal matrix B (Percival & Walden 1993).
  const diag = new Float64Array(M);
  const off = new Float64Array(M - 1);
  const cos2piW = Math.cos(2 * Math.PI * W);
  for (let i = 0; i < M; i++) {
    const c = (M - 1 - 2 * i) / 2;
    diag[i] = c * c * cos2piW;
    if (i < M - 1) {
      const t = i + 1;
      off[i] = (t * (M - t)) / 2;
    }
  }

  // Extract the kmax largest eigenvalues and unit eigenvectors (descending eigenvalue order).
  const windows: Float64Array[] = [];
  for (let k = 0; k < kmax; k++) {
    const eigIdx = M - 1 - k;
    const lambda = symTridiagEigenvalue(diag, off, eigIdx);
    const vec = symTridiagEigenvector(diag, off, lambda);
    // Modified Gram-Schmidt against previously extracted tapers to maintain tight orthogonality.
    for (let prev = 0; prev < windows.length; prev++) {
      const u = windows[prev];
      let dot = 0;
      for (let i = 0; i < M; i++) dot += vec[i] * u[i];
      for (let i = 0; i < M; i++) vec[i] -= dot * u[i];
    }
    let normSq = 0;
    for (let i = 0; i < M; i++) normSq += vec[i] * vec[i];
    const invNorm = 1 / Math.sqrt(normSq);
    for (let i = 0; i < M; i++) vec[i] *= invNorm;
    windows.push(vec);
  }

  // Percival & Walden (1993) sign conventions:
  // - Even-order tapers (k = 0, 2, ...): non-negative sum.
  // - Odd-order tapers (k = 1, 3, ...): first significant lobe is positive.
  const thresh = Math.max(1e-7, 1 / M);
  for (let k = 0; k < kmax; k++) {
    const w = windows[k];
    if (k % 2 === 0) {
      let s = 0;
      for (let i = 0; i < M; i++) s += w[i];
      if (s < 0) {
        for (let i = 0; i < M; i++) w[i] = -w[i];
      }
    } else {
      for (let i = 0; i < M; i++) {
        if (w[i] * w[i] > thresh) {
          if (w[i] < 0) {
            for (let j = 0; j < M; j++) w[j] = -w[j];
          }
          break;
        }
      }
    }
  }

  // Compute exact spectral concentration ratios before any non-L2 rescaling.
  let ratiosArr: number[] | undefined;
  if (returnRatios) {
    const nfft = 1 << Math.ceil(Math.log2(2 * M));
    const r = new Float64Array(M);
    r[0] = 2 * W;
    for (let lag = 1; lag < M; lag++) {
      r[lag] = 4 * W * normSinc(2 * W * lag);
    }
    ratiosArr = new Array<number>(kmax);
    const padded = new Float64Array(nfft);
    for (let k = 0; k < kmax; k++) {
      padded.fill(0);
      padded.set(windows[k]);
      const spec = fftExactFloat64(padded, undefined, false);
      const pow = new Float64Array(nfft);
      for (let i = 0; i < nfft; i++) {
        pow[i] = spec.real[i] * spec.real[i] + spec.imag[i] * spec.imag[i];
      }
      const acf = fftExactFloat64(pow, undefined, true).real;
      let ratio = 0;
      for (let lag = 0; lag < M; lag++) {
        ratio += acf[lag] * r[lag];
      }
      ratiosArr[k] = ratio;
    }
  }

  // Apply non-L2 normalization when requested (matches SciPy).
  if (norm !== 2) {
    let maxAll = -Infinity;
    for (let k = 0; k < kmax; k++) {
      const w = windows[k];
      for (let i = 0; i < M; i++) {
        if (w[i] > maxAll) maxAll = w[i];
      }
    }
    if (maxAll !== 0) {
      for (let k = 0; k < kmax; k++) {
        const w = windows[k];
        for (let i = 0; i < M; i++) w[i] /= maxAll;
      }
    }
    if (M % 2 === 0) {
      let correction: number;
      if (norm === 'approximate') {
        correction = (M * M) / (M * M + nw);
      } else {
        const spec = fftExactFloat64(windows[0], undefined, false);
        const half = M / 2;
        let realSum = spec.real[0];
        for (let k = 1; k <= half; k++) {
          const shift = -(1 - 1 / M) * k;
          const angle = -Math.PI * shift;
          const re = 2 * (spec.real[k] * Math.cos(angle) - spec.imag[k] * Math.sin(angle));
          realSum += re;
        }
        correction = M / realSum;
      }
      for (let k = 0; k < kmax; k++) {
        const w = windows[k];
        for (let i = 0; i < M; i++) w[i] *= correction;
      }
    }
  }

  const outLen = needsTrunc ? n : M;
  const rows: number[][] = windows.map((w) => {
    const arr = new Array<number>(outLen);
    for (let i = 0; i < outLen; i++) arr[i] = w[i];
    return arr;
  });

  const outWindows: number[] | number[][] = singleton ? rows[0] : rows;
  if (!returnRatios) return outWindows;
  return {
    windows: outWindows,
    ratios: singleton ? ratiosArr![0] : ratiosArr!,
  };
}

/**
 * Gaussian window parameterized by MATLAB's width factor `alpha` (`gausswin(L, alpha)`).
 *
 * `w[i] = exp(-0.5 * (alpha * (i - (M-1)/2) / ((M-1)/2))^2)`, equivalent to
 * `gaussianWindow(n, (M - 1) / (2 * alpha))`. Default `alpha = 2.5`.
 *
 * @param n - Window length `L`
 * @param alpha - Reciprocal of standard deviation (default `2.5`, must be `>= 0`)
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function gausswin(n: number, alpha: number = 2.5, opts?: WindowOptions): number[] {
  assertFiniteNumber('gausswin', 'alpha', alpha);
  if (alpha < 0) {
    throw new RangeError(`gausswin: alpha must be >= 0, got ${alpha}`);
  }
  return buildWindowCore('gausswin', n, opts, (M) => {
    if (alpha === 0) return new Array<number>(M).fill(1);
    const half = (M - 1) / 2;
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      const z = (alpha * (i - half)) / half;
      out[i] = Math.exp(-0.5 * z * z);
    }
    return out;
  });
}

/**
 * Generalized cosine window (`scipy.signal.windows.general_cosine`).
 *
 * Evaluates `w[i] = sum_{k=0}^{K-1} (-1)^k a[k] cos(2*pi*k*i / (M - 1))`.
 *
 * @param n - Number of points in the output window
 * @param a - Sequence of weighting coefficients
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function generalCosine(n: number, a: readonly number[], opts?: WindowOptions): number[] {
  if (!Array.isArray(a) || a.length === 0) {
    throw new TypeError('generalCosine: a must be a non-empty array of finite numbers');
  }
  for (let k = 0; k < a.length; k++) {
    assertFiniteNumber('generalCosine', `a[${k}]`, a[k]);
  }
  return buildWindowCore('generalCosine', n, opts, (M) => cosineSumCore(M, a));
}

/**
 * Generalized Gaussian window (`scipy.signal.windows.general_gaussian`).
 *
 * Evaluates `w[i] = exp(-0.5 * |((i - (M-1)/2) / sig)|^(2*p))`.
 *
 * @param n - Number of points in the output window
 * @param p - Shape parameter (`p = 1` gives standard Gaussian)
 * @param sig - Standard deviation (must be `> 0`)
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function generalGaussian(n: number, p: number, sig: number, opts?: WindowOptions): number[] {
  assertFiniteNumber('generalGaussian', 'p', p);
  assertFiniteNumber('generalGaussian', 'sig', sig);
  if (!(sig > 0)) {
    throw new RangeError(`generalGaussian: sig must be > 0, got ${sig}`);
  }
  return buildWindowCore('generalGaussian', n, opts, (M) => {
    const center = (M - 1) / 2;
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      const r = Math.abs((i - center) / sig);
      out[i] = Math.exp(-0.5 * Math.pow(r, 2 * p));
    }
    return out;
  });
}

/**
 * Generalized Hamming window (`scipy.signal.windows.general_hamming`).
 *
 * Equivalent to `generalCosine(n, [alpha, 1 - alpha], opts)`.
 *
 * @param n - Number of points in the output window
 * @param alpha - Window coefficient (`0.5` gives Hann, `0.54` gives Hamming)
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function generalHamming(n: number, alpha: number, opts?: WindowOptions): number[] {
  assertFiniteNumber('generalHamming', 'alpha', alpha);
  return buildWindowCore('generalHamming', n, opts, (M) => cosineSumCore(M, [alpha, 1 - alpha]));
}

/**
 * Kaiser-Bessel Derived (KBD) window (`scipy.signal.windows.kaiser_bessel_derived`).
 *
 * Defined only for even `n >= 0` and symmetric windows (`sym = true`).
 *
 * @param n - Even non-negative integer window length
 * @param beta - Kaiser shape parameter
 * @param opts - Optional `{ sym?: boolean }` (must be `true`)
 * @returns KBD window samples of length `n`
 */
export function kaiserBesselDerived(n: number, beta: number, opts?: WindowOptions): number[] {
  validateWindowLength('kaiserBesselDerived', n);
  assertFiniteNumber('kaiserBesselDerived', 'beta', beta);
  const sym = resolveSymOption('kaiserBesselDerived', opts);
  if (!sym) {
    throw new RangeError('kaiserBesselDerived: KBD windows are only defined for symmetric shapes');
  }
  if (n === 0) return [];
  if (n % 2 !== 0) {
    throw new RangeError(`kaiserBesselDerived: window length must be even, got ${n}`);
  }
  const halfLen = n / 2;
  const kLen = halfLen + 1;
  // Build Kaiser window of length n/2 + 1 directly.
  const alpha = (kLen - 1) / 2;
  const denom = besselIScalar(0, beta);
  const kaiserHalf = new Float64Array(kLen);
  if (kLen === 1) {
    kaiserHalf[0] = 1;
  } else {
    for (let i = 0; i < kLen; i++) {
      const r = (i - alpha) / alpha;
      kaiserHalf[i] = besselIScalar(0, beta * Math.sqrt(Math.max(0, 1 - r * r))) / denom;
    }
  }
  const csum = new Float64Array(kLen);
  let acc = 0;
  for (let i = 0; i < kLen; i++) {
    acc += kaiserHalf[i];
    csum[i] = acc;
  }
  const total = csum[kLen - 1];
  const out = new Array<number>(n);
  for (let i = 0; i < halfLen; i++) {
    const val = Math.sqrt(csum[i] / total);
    out[i] = val;
    out[n - 1 - i] = val;
  }
  return out;
}

/**
 * Lanczos (sinc) window (`scipy.signal.windows.lanczos`).
 *
 * Evaluates `sinc(2*i / (M - 1) - 1)` symmetrically across `[0, M - 1]`.
 *
 * @param n - Number of points in the output window
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function lanczos(n: number, opts?: WindowOptions): number[] {
  return buildWindowCore('lanczos', n, opts, (M) => {
    const out = new Array<number>(M);
    if (M % 2 === 0) {
      const half = M / 2;
      for (let i = half; i < M; i++) {
        const val = normSinc((2 * i) / (M - 1) - 1);
        out[i] = val;
        out[M - 1 - i] = val;
      }
    } else {
      const mid = (M - 1) / 2;
      out[mid] = 1;
      for (let i = mid + 1; i < M; i++) {
        const val = normSinc((2 * i) / (M - 1) - 1);
        out[i] = val;
        out[M - 1 - i] = val;
      }
    }
    return out;
  });
}

/**
 * Lanczos window (Mathematica `LanczosWindow` sampled on `[-1/2, 1/2]`).
 *
 * @param n - Number of points in the output window
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function lanczosWindow(n: number, opts?: WindowOptions): number[] {
  return lanczos(n, opts);
}

// =============================================================================
// Mathcad & Mathematica Window Families
// =============================================================================

/**
 * Cosine taper window (Mathcad `costaper(n, p)`).
 *
 * Raised-cosine taper over fraction `p ∈ [0, 1]` of the window length (equivalent to
 * the Tukey window with parameter `alpha = p`).
 *
 * @param n - Number of points in the output window
 * @param p - Taper fraction in `[0, 1]` (default `0.5`)
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function costaper(n: number, p: number = 0.5, opts?: WindowOptions): number[] {
  assertFiniteNumber('costaper', 'p', p);
  if (!(p >= 0 && p <= 1)) {
    throw new RangeError(`costaper: p must be in [0, 1], got ${p}`);
  }
  return buildWindowCore('costaper', n, opts, (M) => {
    if (p <= 0) return new Array<number>(M).fill(1);
    if (p >= 1) {
      return Array.from({ length: M }, (_, i) => 0.5 * (1 - Math.cos((2 * Math.PI * i) / (M - 1))));
    }
    const width = Math.floor((p * (M - 1)) / 2) + 1;
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      if (i < width) {
        out[i] = 0.5 * (1 + Math.cos(Math.PI * (-1 + (2 * i) / (p * (M - 1)))));
      } else if (i >= M - width) {
        out[i] = 0.5 * (1 + Math.cos(Math.PI * (-2 / p + 1 + (2 * i) / (p * (M - 1)))));
      } else {
        out[i] = 1;
      }
    }
    return out;
  });
}

/**
 * Tapered rectangular window (Mathcad `taprect(n)`).
 *
 * Applies a 20% raised-cosine taper (10% at each end, equivalent to `costaper(n, 0.2)`).
 *
 * @param n - Number of points in the output window
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function taprect(n: number, opts?: WindowOptions): number[] {
  return costaper(n, 0.2, opts);
}

/**
 * 4-term Blackman-Nuttall window (Mathematica `BlackmanNuttallWindow` sampled on `[-1/2, 1/2]`).
 *
 * Uses coefficients `[0.3635819, 0.4891775, 0.1365995, 0.0106411]`.
 *
 * @param n - Number of points in the output window
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function blackmanNuttallWindow(n: number, opts?: WindowOptions): number[] {
  return buildWindowCore('blackmanNuttallWindow', n, opts, (M) =>
    cosineSumCore(M, [0.3635819, 0.4891775, 0.1365995, 0.0106411])
  );
}

/**
 * Cauchy (Abel) window (Mathematica `CauchyWindow[x, alpha]` sampled on `[-1/2, 1/2]`).
 *
 * `w(x) = 1 / (1 + (2 * alpha * x)^2)` with default `alpha = 3`.
 *
 * @param n - Number of points in the output window
 * @param alpha - Shape parameter (default `3`, finite)
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function cauchyWindow(n: number, alpha: number = 3, opts?: WindowOptions): number[] {
  assertFiniteNumber('cauchyWindow', 'alpha', alpha);
  return buildWindowCore('cauchyWindow', n, opts, (M) => {
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      const u = (2 * i) / (M - 1) - 1; // 2 * x in [-1, 1]
      const au = alpha * u;
      out[i] = 1 / (1 + au * au);
    }
    return out;
  });
}

/**
 * Connes window (Mathematica `ConnesWindow[x]` sampled on `[-1/2, 1/2]`).
 *
 * `w(x) = (1 - 4*x^2)^2`.
 *
 * @param n - Number of points in the output window
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function connesWindow(n: number, opts?: WindowOptions): number[] {
  return buildWindowCore('connesWindow', n, opts, (M) => {
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      const u = (2 * i) / (M - 1) - 1;
      const t = 1 - u * u;
      out[i] = t * t;
    }
    return out;
  });
}

/**
 * Dirichlet (rectangular) window (Mathematica `DirichletWindow` sampled on `[-1/2, 1/2]`).
 *
 * @param n - Number of points in the output window
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Array of `n` ones
 */
export function dirichletWindow(n: number, opts?: WindowOptions): number[] {
  return buildWindowCore('dirichletWindow', n, opts, (M) => new Array<number>(M).fill(1));
}

/**
 * Hann-Poisson window (Mathematica `HannPoissonWindow[x, alpha]` sampled on `[-1/2, 1/2]`).
 *
 * `w(x) = 0.5 * (1 + cos(2*pi*x)) * exp(-2*alpha*|x|)` with default `alpha = 1`.
 *
 * @param n - Number of points in the output window
 * @param alpha - Exponential decay parameter (default `1`, finite)
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function hannPoissonWindow(n: number, alpha: number = 1, opts?: WindowOptions): number[] {
  assertFiniteNumber('hannPoissonWindow', 'alpha', alpha);
  return buildWindowCore('hannPoissonWindow', n, opts, (M) => {
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      const x = i / (M - 1) - 0.5;
      const hann = 0.5 * (1 + Math.cos(2 * Math.PI * x));
      out[i] = hann * Math.exp(-2 * alpha * Math.abs(x));
    }
    return out;
  });
}

/**
 * Poisson (exponential) window (Mathematica `PoissonWindow[x, alpha]` sampled on `[-1/2, 1/2]`).
 *
 * `w(x) = exp(-2*alpha*|x|)` with default `alpha = 3`.
 *
 * @param n - Number of points in the output window
 * @param alpha - Exponential decay parameter (default `3`, finite)
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function poissonWindow(n: number, alpha: number = 3, opts?: WindowOptions): number[] {
  assertFiniteNumber('poissonWindow', 'alpha', alpha);
  return buildWindowCore('poissonWindow', n, opts, (M) => {
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      const u = Math.abs((2 * i) / (M - 1) - 1); // 2 * |x| in [0, 1]
      out[i] = Math.exp(-alpha * u);
    }
    return out;
  });
}

/**
 * Welch parabolic window (Mathematica `WelchWindow[x, alpha]` sampled on `[-1/2, 1/2]`).
 *
 * `w(x) = (alpha^2 - 4*x^2) / alpha^2 = 1 - (2*x / alpha)^2` with default `alpha = 1`.
 *
 * @param n - Number of points in the output window
 * @param alpha - Scale parameter (`> 0`, default `1`)
 * @param opts - Optional `{ sym?: boolean }` (default `true`)
 * @returns Window samples of length `n`
 */
export function welchWindow(n: number, alpha: number = 1, opts?: WindowOptions): number[] {
  assertFiniteNumber('welchWindow', 'alpha', alpha);
  if (!(alpha > 0)) {
    throw new RangeError(`welchWindow: alpha must be > 0, got ${alpha}`);
  }
  return buildWindowCore('welchWindow', n, opts, (M) => {
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      const u = ((2 * i) / (M - 1) - 1) / alpha;
      out[i] = 1 - u * u;
    }
    return out;
  });
}
