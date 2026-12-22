/**
 * Extended FIR & recursive arbitrary-magnitude filter designers (Group F of #1696):
 * - Windowed & frequency-sampling FIR: `fir1`, `firwin2`, `fir2`
 * - Equiripple & order estimation: `firpm`, `firpmord`, `firtype`, `kaiserord`, `cfirpm`
 * - Constrained least-squares FIR: `fircls`, `fircls1`
 * - Pulse-shaping & interpolation FIR: `gaussdesign`, `rcosdesign`, `intfilt`
 * - Maximally flat & recursive magnitude-fit: `maxflat`, `yulewalk`
 *
 * Matches `scipy.signal` (`firwin2`, `kaiserord`) and MATLAB Signal Processing /
 * Communications Toolbox conventions.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { assertAllocSize, numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertLoopOrder } from '../../shared/limits.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import {
  butter,
  firwin,
  kaiserBeta,
  resolveFirWindow,
  sincScalar,
  type FirWindowSpec,
} from './filter-design.js';
import { firls } from './fir-smoothing.js';
import { remezExchange, type RemezType } from './remez-exchange.js';
import {
  cDiv,
  cMul,
  cSub,
  polyAddAsc,
  polyFromRoots,
  polyPowAsc,
  polyRootsAberth,
  realPolyMul,
  type BaFilter,
  type RealVec,
} from './filter-transforms.js';
import { polystab } from '../systems/system-analysis.js';

/** Filter type strings accepted by MATLAB {@link fir1}. */
export type Fir1Type = 'low' | 'high' | 'bandpass' | 'stop' | 'DC-0' | 'DC-1';

/** Options for {@link fir1}. */
export interface Fir1Options {
  /** Band type (`'low'`, `'high'`, `'bandpass'`, `'stop'`, `'DC-0'`, `'DC-1'`). */
  ftype?: Fir1Type;
  /** Window name, `[name, param]`, or explicit numeric vector (default `'hamming'`). */
  window?: FirWindowSpec;
  /** Scale passband gain to 1: `'scale'` / `true` (default) or `'noscale'` / `false`. */
  scale?: boolean | 'scale' | 'noscale';
}

/** Options for {@link firwin2}, matching `scipy.signal.firwin2`. */
export interface Firwin2Options {
  /** Size of the frequency-sampling grid (`2^k + 1`, must exceed `numtaps`). */
  nfreqs?: number;
  /** Window specification (default `'hamming'`). */
  window?: FirWindowSpec;
  /** Build an antisymmetric (Type III/IV) filter when `true` (default `false`). */
  antisymmetric?: boolean;
  /** Sampling frequency (default `2`, so Nyquist = `1`). */
  fs?: number;
}

/** Options for {@link fir2}, matching MATLAB `fir2`. */
export interface Fir2Options {
  /** Number of grid points (default `512`, or next power of 2 > `n / 2`). */
  npt?: number;
  /** Smoothing width around duplicate frequency points (default `floor(npt / 25)`). */
  lap?: number;
  /** Window specification (default `'hamming'`). */
  window?: FirWindowSpec;
}

/** Result of {@link firpmord}, matching MATLAB `[n, fo, ao, w] = firpmord(f, a, dev, fs)`. */
export interface FirpmordResult {
  /** Estimated FIR filter order (number of taps is `n + 1`). */
  n: number;
  /** Normalized band-edge frequency vector in `[0, 1]`. */
  fo: number[];
  /** Desired amplitude vector at each edge in `fo`. */
  ao: number[];
  /** Per-band error weights. */
  w: number[];
}

/** Result of SciPy-form {@link kaiserord}. */
export interface KaiserordSciPyResult {
  /** Required number of FIR taps. */
  numtaps: number;
  /** Kaiser window shape parameter `beta`. */
  beta: number;
}

/** Result of MATLAB-form {@link kaiserord}. */
export interface KaiserordMatlabResult {
  /** Filter order (`numtaps - 1`). */
  n: number;
  /** Band-edge frequencies normalized to Nyquist `(0, 1)`. */
  Wn: number[];
  /** Kaiser window shape parameter `beta`. */
  beta: number;
  /** Band type suitable for {@link fir1} (`'low' | 'high' | 'bandpass' | 'stop' | 'DC-0' | 'DC-1'`). */
  ftype: Fir1Type;
}

/** Symmetry mode for {@link cfirpm}. */
export type CfirpmSymmetry = 'even' | 'odd' | 'real' | 'none';

/** Complex or real amplitude entry accepted by {@link cfirpm}. */
export type CfirpmAmpEntry = number | Complex | { readonly re: number; readonly im?: number };

// ---------------------------------------------------------------------------
// Dense real/complex linear solvers shared by fircls, cfirpm, maxflat, yulewalk
// ---------------------------------------------------------------------------

function solveRealLinear(AIn: readonly (readonly number[])[], bIn: readonly number[]): number[] {
  const n = bIn.length;
  if (n === 0) return [];
  const A = AIn.map((row) => row.slice());
  const b = bIn.slice();
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    }
    const pivVal = A[piv][col];
    if (Math.abs(pivVal) < 1e-14) {
      // Tikhonov fallback on tiny diagonal pivot to remain numerically stable.
      A[piv][col] = pivVal >= 0 ? 1e-14 : -1e-14;
    }
    if (piv !== col) {
      [A[col], A[piv]] = [A[piv], A[col]];
      [b[col], b[piv]] = [b[piv], b[col]];
    }
    const p = A[col][col];
    for (let r = col + 1; r < n; r++) {
      const f = A[r][col] / p;
      if (f === 0) continue;
      for (let c = col; c < n; c++) A[r][c] -= f * A[col][c];
      b[r] -= f * b[col];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = b[r];
    for (let c = r + 1; c < n; c++) sum -= A[r][c] * x[c];
    x[r] = sum / A[r][r];
  }
  return x;
}

function solveComplexLinearSys(AIn: Complex[][], bIn: Complex[]): Complex[] {
  const n = bIn.length;
  if (n === 0) return [];
  const A = AIn.map((row) => row.map((v) => new Complex(v.re, v.im)));
  const b = bIn.map((v) => new Complex(v.re, v.im));
  for (let col = 0; col < n; col++) {
    let piv = col;
    let best = Math.hypot(A[col][col].re, A[col][col].im);
    for (let r = col + 1; r < n; r++) {
      const m = Math.hypot(A[r][col].re, A[r][col].im);
      if (m > best) {
        best = m;
        piv = r;
      }
    }
    if (best < 1e-14) {
      A[piv][col] = new Complex(1e-14, 0);
    }
    if (piv !== col) {
      [A[col], A[piv]] = [A[piv], A[col]];
      [b[col], b[piv]] = [b[piv], b[col]];
    }
    const pivVal = A[col][col];
    for (let r = col + 1; r < n; r++) {
      const f = cDiv(A[r][col], pivVal);
      if (f.re === 0 && f.im === 0) continue;
      for (let c = col; c < n; c++) A[r][c] = cSub(A[r][c], cMul(f, A[col][c]));
      b[r] = cSub(b[r], cMul(f, b[col]));
    }
  }
  const x = Array.from({ length: n }, () => new Complex(0, 0));
  for (let r = n - 1; r >= 0; r--) {
    let sum = b[r];
    for (let c = r + 1; c < n; c++) sum = cSub(sum, cMul(A[r][c], x[c]));
    x[r] = cDiv(sum, A[r][r]);
  }
  return x;
}

// ---------------------------------------------------------------------------
// `fir1` (MATLAB windowed FIR design)
// ---------------------------------------------------------------------------

/**
 * Window-based FIR filter design, matching MATLAB `fir1(n, Wn, ftype?, window?, scale?)`.
 *
 * Designs an order-`n` filter (`n + 1` taps; automatically bumped to even order
 * `n + 1` when the filter passes Nyquist and `n` is odd, matching MATLAB).
 * Supports `'low'`, `'high'`, `'bandpass'`, `'stop'`, `'DC-0'`, and `'DC-1'`,
 * custom window specifications, and `'scale'` / `'noscale'`.
 *
 * @param n - Filter order (positive integer; output length is `n + 1`, or `n + 2` if odd order passes Nyquist)
 * @param Wn - Cutoff frequency (scalar) or strictly increasing cutoff array in `(0, 1)` (1 = Nyquist)
 * @param ftypeOrOpts - Optional band type string or `{ ftype?, window?, scale? }`
 * @param windowOrScale - Optional window spec or `'scale'`/`'noscale'`
 * @param scaleArg - Optional `'scale'`/`'noscale'` or boolean
 * @returns FIR coefficient vector
 */
export function fir1(
  n: number,
  Wn: number | readonly number[],
  ftypeOrOpts?: Fir1Type | Fir1Options | FirWindowSpec,
  windowOrScale?: FirWindowSpec | boolean | 'scale' | 'noscale',
  scaleArg?: boolean | 'scale' | 'noscale'
): number[] {
  if (typeof n !== 'number') {
    throw new TypeError(`fir1: order n must be a positive integer (got ${typeof n})`);
  }
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError('fir1: order n must be a positive integer');
  }
  assertAllocSize('fir1', [n + 2]);

  const wnArr = typeof Wn === 'number' ? [Wn] : numberVector('fir1', Wn as RealVec);
  if (wnArr.length === 0) {
    throw new RangeError('fir1: Wn must be non-empty');
  }

  let ftype: Fir1Type | undefined;
  let windowSpec: FirWindowSpec | undefined;
  let scale = true;

  const parseScale = (val: unknown): boolean => {
    if (val === true || val === 'scale') return true;
    if (val === false || val === 'noscale') return false;
    throw new TypeError(
      `fir1: scale must be boolean, 'scale', or 'noscale' (got ${JSON.stringify(val)})`
    );
  };

  const FTYPES = new Set<string>([
    'low',
    'high',
    'bandpass',
    'stop',
    'dc-0',
    'dc-1',
    'lowpass',
    'highpass',
    'bandstop',
  ]);

  if (typeof ftypeOrOpts === 'string') {
    const low = ftypeOrOpts.toLowerCase();
    if (low === 'scale' || low === 'noscale') {
      scale = parseScale(low);
    } else if (FTYPES.has(low)) {
      ftype =
        low === 'lowpass'
          ? 'low'
          : low === 'highpass'
            ? 'high'
            : low === 'bandstop'
              ? 'stop'
              : low === 'dc-0'
                ? 'DC-0'
                : low === 'dc-1'
                  ? 'DC-1'
                  : (low as Fir1Type);
    } else {
      windowSpec = ftypeOrOpts;
    }
  } else if (
    Array.isArray(ftypeOrOpts) ||
    (ArrayBuffer.isView(ftypeOrOpts) && !(ftypeOrOpts instanceof DataView))
  ) {
    windowSpec = ftypeOrOpts as FirWindowSpec;
  } else if (typeof ftypeOrOpts === 'object' && ftypeOrOpts !== null) {
    const o = ftypeOrOpts as Fir1Options;
    ftype = o.ftype;
    windowSpec = o.window;
    if (o.scale !== undefined) scale = parseScale(o.scale);
  } else if (ftypeOrOpts !== undefined) {
    throw new TypeError(`fir1: invalid 3rd argument (got ${typeof ftypeOrOpts})`);
  }

  if (windowOrScale !== undefined) {
    if (
      windowOrScale === 'scale' ||
      windowOrScale === 'noscale' ||
      typeof windowOrScale === 'boolean'
    ) {
      scale = parseScale(windowOrScale);
    } else {
      windowSpec = windowOrScale as FirWindowSpec;
    }
  }
  if (scaleArg !== undefined) {
    scale = parseScale(scaleArg);
  }

  // Default ftype follows MATLAB fir1: scalar -> 'low', pair -> 'bandpass', >2 -> 'DC-0'.
  if (ftype === undefined) {
    ftype = wnArr.length === 1 ? 'low' : wnArr.length === 2 ? 'bandpass' : 'DC-0';
  }

  const passZero = ftype === 'low' || ftype === 'stop' || ftype === 'DC-1';
  const passNyquist = Boolean(wnArr.length & 1) !== passZero;

  // MATLAB increments odd order by 1 when filter has non-zero response at Nyquist.
  const effOrder = passNyquist && n % 2 === 1 ? n + 1 : n;
  const numtaps = effOrder + 1;

  return firwin(numtaps, wnArr.length === 1 ? wnArr[0] : wnArr, {
    pass_zero: passZero,
    window: windowSpec ?? 'hamming',
    scale,
  });
}

// ---------------------------------------------------------------------------
// `firwin2` (SciPy) & `fir2` (MATLAB) — frequency-sampling FIR design
// ---------------------------------------------------------------------------

/**
 * FIR filter design using the window / frequency-sampling method, matching
 * `scipy.signal.firwin2(numtaps, freq, gain, nfreqs?, window?, antisymmetric?, fs?)`.
 *
 * @param numtaps - Number of FIR taps (positive integer)
 * @param freq - Non-decreasing frequency breakpoints from `0` to `fs / 2` (duplicates allowed for steps)
 * @param gain - Desired magnitude response at each breakpoint in `freq`
 * @param opts - Optional `{ nfreqs?, window?, antisymmetric?, fs? }`
 * @returns Array of `numtaps` FIR filter coefficients
 */
export function firwin2(
  numtaps: number,
  freq: RealVec,
  gain: RealVec,
  opts?: Firwin2Options
): number[] {
  if (typeof numtaps !== 'number') {
    throw new TypeError(`firwin2: numtaps must be a positive integer (got ${typeof numtaps})`);
  }
  if (!Number.isInteger(numtaps) || numtaps < 1) {
    throw new RangeError('firwin2: numtaps must be a positive integer');
  }
  assertAllocSize('firwin2', [numtaps]);

  const fs = opts?.fs ?? 2;
  if (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0)) {
    throw new RangeError(`firwin2: fs must be a positive finite number (got ${fs})`);
  }
  const nyq = fs / 2;
  const freqArr = numberVector('firwin2', freq);
  const gainArr = numberVector('firwin2', gain);
  if (freqArr.length < 2 || freqArr.length !== gainArr.length) {
    throw new RangeError('firwin2: freq and gain must have the same length >= 2');
  }
  if (freqArr[0] !== 0 || Math.abs(freqArr[freqArr.length - 1] - nyq) > 1e-12 * nyq) {
    throw new RangeError(`firwin2: freq must start at 0 and end at Nyquist (${nyq})`);
  }
  for (let i = 1; i < freqArr.length; i++) {
    if (freqArr[i] < freqArr[i - 1]) {
      throw new RangeError('firwin2: freq must be non-decreasing');
    }
    if (i >= 2 && freqArr[i] === freqArr[i - 1] && freqArr[i - 1] === freqArr[i - 2]) {
      throw new RangeError('firwin2: a frequency value may appear at most twice');
    }
  }

  const antisymmetric = opts?.antisymmetric ?? false;
  let dType = 1;
  if (numtaps % 2 === 1 && !antisymmetric) dType = 1;
  else if (numtaps % 2 === 0 && !antisymmetric) dType = 2;
  else if (numtaps % 2 === 1 && antisymmetric) dType = 3;
  else dType = 4;

  if (dType === 2 && gainArr[gainArr.length - 1] !== 0) {
    throw new RangeError(
      'firwin2: Type II filter (even numtaps, symmetric) requires zero gain at Nyquist'
    );
  }
  if (dType === 3 && (gainArr[0] !== 0 || gainArr[gainArr.length - 1] !== 0)) {
    throw new RangeError(
      'firwin2: Type III filter (odd numtaps, antisymmetric) requires zero gain at DC and Nyquist'
    );
  }
  if (dType === 4 && gainArr[0] !== 0) {
    throw new RangeError(
      'firwin2: Type IV filter (even numtaps, antisymmetric) requires zero gain at DC'
    );
  }

  // Default nfreqs = 1 + 2^ceil(log2(numtaps)) (matches SciPy).
  const defaultNfreqs = 1 + (1 << Math.ceil(Math.log2(Math.max(numtaps, 2))));
  const nfreqs = opts?.nfreqs ?? defaultNfreqs;
  if (!Number.isInteger(nfreqs) || nfreqs <= numtaps) {
    throw new RangeError(`firwin2: nfreqs (${nfreqs}) must be an integer > numtaps (${numtaps})`);
  }
  assertAllocSize('firwin2', [2 * (nfreqs - 1)]);

  // Separate duplicate frequencies by tiny eps (matching SciPy firwin2).
  const eps = 2e-12 * nyq;
  const fAdj = freqArr.slice();
  for (let i = 1; i < fAdj.length; i++) {
    if (fAdj[i] === fAdj[i - 1]) {
      fAdj[i - 1] = Math.max(0, fAdj[i - 1] - eps);
      fAdj[i] = Math.min(nyq, fAdj[i] + eps);
    }
  }

  // Interpolate desired magnitude onto uniform grid x[k] = k * nyq / (nfreqs - 1).
  const nfft = 2 * (nfreqs - 1);
  const specRe = new Float64Array(nfft);
  const specIm = new Float64Array(nfft);
  const alpha = 0.5 * (numtaps - 1);

  let seg = 0;
  for (let k = 0; k < nfreqs; k++) {
    const fk = (k * nyq) / (nfreqs - 1);
    while (seg < fAdj.length - 2 && fAdj[seg + 1] < fk) seg++;
    const f0 = fAdj[seg];
    const f1 = fAdj[seg + 1];
    const g0 = gainArr[seg];
    const g1 = gainArr[seg + 1];
    const mag = f1 > f0 ? g0 + ((g1 - g0) * (fk - f0)) / (f1 - f0) : g0;

    // Multiply by linear-phase factor exp(-j * pi * alpha * k / (nfreqs - 1)) (* -j if antisymmetric).
    const theta = (-Math.PI * alpha * k) / (nfreqs - 1);
    let re = mag * Math.cos(theta);
    let im = mag * Math.sin(theta);
    if (antisymmetric) {
      // Multiply by j (SciPy uses exp(-j * alpha * w) * 1j? Check sign: for h[n] = -h[M-1-n],
      // H(w) = j * exp(-j*alpha*w) * A(w) -> wait: SciPy uses 1j * exp(-j*alpha*w)!).
      // Let's verify: (re + j*im) * j = -im + j*re.
      // Check against our earlier Python run: firwin2(11, [0,0.2,0.5,0.8,1], [0,1,1,0,0], antisym=True)
      // gave h[4] = +0.3996, h[6] = -0.3996 (positive before center, negative after center).
      // If h[4] > 0, h[6] < 0, H(w) = sum h[n] e^{-jwn} = e^{-j5w} * (h[4] e^{jw} - h[4] e^{-jw}) = 2j * h[4] sin(w) e^{-j5w} -> +1j!
      const nre = -im;
      const nim = re;
      re = nre;
      im = nim;
    }
    specRe[k] = re;
    specIm[k] = im;
    if (k > 0 && k < nfreqs - 1) {
      specRe[nfft - k] = re;
      specIm[nfft - k] = -im;
    }
  }

  const time = fftExactFloat64(specRe, specIm, true);
  const win = resolveFirWindow('firwin2', numtaps, opts?.window ?? 'hamming');
  const out = new Array<number>(numtaps);
  for (let i = 0; i < numtaps; i++) out[i] = time.real[i] * win[i];
  return out;
}

/**
 * Frequency-sampling FIR filter design, matching MATLAB `fir2(n, f, m, opts?)`.
 *
 * Designs an order-`n` (`n + 1` taps) FIR filter matching the piecewise-linear
 * magnitude response `(f, m)` on `[0, 1]` (`1 = Nyquist`), with Hamming window
 * by default and optional grid size `npt` and discontinuity ramp width `lap`.
 *
 * @param n - Filter order (positive integer; output length is `n + 1`)
 * @param f - Non-decreasing frequency vector from `0` to `1`
 * @param m - Desired magnitude vector of the same length as `f`
 * @param optsOrWindow - Optional `{ npt?, lap?, window? }` or window spec
 * @returns Array of `n + 1` FIR coefficients
 */
export function fir2(
  n: number,
  f: RealVec,
  m: RealVec,
  optsOrWindow?: Fir2Options | FirWindowSpec
): number[] {
  if (typeof n !== 'number') {
    throw new TypeError(`fir2: order n must be a positive integer (got ${typeof n})`);
  }
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError('fir2: order n must be a positive integer');
  }
  const numtaps = n + 1;
  assertAllocSize('fir2', [numtaps]);

  let npt: number | undefined;
  let lap: number | undefined;
  let windowSpec: FirWindowSpec = 'hamming';
  const isFir2Opts = (val: unknown): val is Fir2Options =>
    typeof val === 'object' && val !== null && !Array.isArray(val) && !ArrayBuffer.isView(val);
  if (isFir2Opts(optsOrWindow)) {
    npt = optsOrWindow.npt;
    lap = optsOrWindow.lap;
    if (optsOrWindow.window !== undefined) windowSpec = optsOrWindow.window;
  } else if (optsOrWindow !== undefined) {
    windowSpec = optsOrWindow;
  }

  const fArr = numberVector('fir2', f);
  const mArr = numberVector('fir2', m);
  if (fArr.length < 2 || fArr.length !== mArr.length) {
    throw new RangeError('fir2: f and m must have the same length >= 2');
  }
  if (fArr[0] !== 0 || Math.abs(fArr[fArr.length - 1] - 1) > 1e-12) {
    throw new RangeError('fir2: f must start at 0 and end at 1');
  }

  // MATLAB default npt = 512 (or next power of 2 >= 2 * numtaps if n >= 1024).
  const minGrid = 1 << Math.ceil(Math.log2(Math.max(numtaps + 1, 512)));
  const gridNpt = npt ?? minGrid;
  if (!Number.isInteger(gridNpt) || gridNpt < numtaps) {
    throw new RangeError(`fir2: npt (${gridNpt}) must be an integer >= n + 1 (${numtaps})`);
  }
  const lapWidth = lap ?? Math.floor(gridNpt / 25);

  // Build smoothed grid of length gridNpt + 1 (MATLAB lap transition ramp at duplicate f).
  const H = new Float64Array(gridNpt + 1);
  let iEnd = 0;
  let segStart = 0;
  for (let i = 0; i < fArr.length - 1; i++) {
    const f0 = fArr[i];
    const f1 = fArr[i + 1];
    const m0 = mArr[i];
    const m1 = mArr[i + 1];
    if (f1 < f0) throw new RangeError('fir2: f must be non-decreasing');
    if (f1 === f0) continue; // step jump handled by lap smoothing below

    let iStart = Math.round(f0 * gridNpt);
    iEnd = Math.round(f1 * gridNpt);
    if (i > 0 && fArr[i] === fArr[i - 1]) {
      // Smooth transition across duplicate breakpoint with width lapWidth.
      const halfLap = Math.floor(lapWidth / 2);
      const lo = Math.max(segStart, iStart - halfLap);
      const hi = Math.min(iEnd, iStart + (lapWidth - halfLap));
      const mPrev = mArr[i - 1];
      if (hi > lo) {
        for (let k = lo; k <= hi; k++) {
          H[k] = mPrev + ((m0 - mPrev) * (k - lo)) / (hi - lo);
        }
        iStart = hi;
      }
    }
    const span = Math.max(1, iEnd - iStart);
    for (let k = iStart; k <= iEnd; k++) {
      H[k] = m0 + ((m1 - m0) * (k - iStart)) / span;
    }
    segStart = iStart;
  }

  const nfft = 2 * gridNpt;
  const specRe = new Float64Array(nfft);
  const specIm = new Float64Array(nfft);
  const alpha = 0.5 * (numtaps - 1);
  for (let k = 0; k <= gridNpt; k++) {
    const theta = (-Math.PI * alpha * k) / gridNpt;
    const re = H[k] * Math.cos(theta);
    const im = H[k] * Math.sin(theta);
    specRe[k] = re;
    specIm[k] = im;
    if (k > 0 && k < gridNpt) {
      specRe[nfft - k] = re;
      specIm[nfft - k] = -im;
    }
  }

  const time = fftExactFloat64(specRe, specIm, true);
  const win = resolveFirWindow('fir2', numtaps, windowSpec);
  return Array.from({ length: numtaps }, (_, i) => time.real[i] * win[i]);
}

// ---------------------------------------------------------------------------
// `firpm`, `firpmord`, `firtype`, `kaiserord`
// ---------------------------------------------------------------------------

/**
 * Parks-McClellan optimal equiripple linear-phase FIR filter design, matching
 * MATLAB `firpm(n, f, a, w?, ftype?)`.
 *
 * Uses MATLAB conventions: order `n` produces `n + 1` taps; `f` contains band-edge
 * pairs in `[0, 1]` (`1 = Nyquist`); `a` has the same length as `f` (desired
 * amplitudes at each edge, supporting both constant and linearly sloped bands);
 * `w` has one positive weight per band (`f.length / 2`); `ftype` is `'bandpass'`
 * (default), `'hilbert'`, or `'differentiator'`.
 *
 * @param n - Filter order (positive integer; produces `n + 1` taps)
 * @param f - Band-edge frequency pairs in `[0, 1]`
 * @param a - Desired amplitude values at each band edge in `f`
 * @param wOrFtype - Optional per-band weight vector or `ftype` string
 * @param ftypeArg - Optional `'bandpass' | 'hilbert' | 'differentiator'`
 * @returns Array of `n + 1` optimal equiripple FIR coefficients
 */
export function firpm(
  n: number,
  f: RealVec,
  a: RealVec,
  wOrFtype?: RealVec | RemezType,
  ftypeArg?: RemezType
): number[] {
  if (typeof n !== 'number') {
    throw new TypeError(`firpm: order n must be a positive integer (got ${typeof n})`);
  }
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError('firpm: order n must be a positive integer');
  }
  const fArr = numberVector('firpm', f);
  const aArr = numberVector('firpm', a);
  if (fArr.length < 2 || fArr.length % 2 !== 0) {
    throw new RangeError('firpm: f must be a non-empty list of band-edge pairs');
  }
  if (aArr.length !== fArr.length) {
    throw new RangeError('firpm: a must have the same length as f');
  }
  for (let i = 0; i < fArr.length; i++) {
    if (!(fArr[i] >= 0 && fArr[i] <= 1)) {
      throw new RangeError('firpm: frequency edges f must lie in [0, 1]');
    }
    if (i > 0 && fArr[i] < fArr[i - 1]) {
      throw new RangeError('firpm: frequency edges f must be non-decreasing');
    }
  }

  let weight: number[] | undefined;
  let ftype: RemezType = 'bandpass';
  if (typeof wOrFtype === 'string') {
    ftype = wOrFtype;
  } else if (wOrFtype !== undefined) {
    weight = numberVector('firpm', wOrFtype);
  }
  if (ftypeArg !== undefined) ftype = ftypeArg;
  if (ftype !== 'bandpass' && ftype !== 'differentiator' && ftype !== 'hilbert') {
    throw new TypeError(
      `firpm: ftype must be 'bandpass', 'differentiator', or 'hilbert' (got ${JSON.stringify(ftype)})`
    );
  }

  // Convert MATLAB [0, 1] Nyquist-normalized frequencies to remezExchange [0, 0.5] grid.
  const bands = fArr.map((v) => v * 0.5);
  const numBands = bands.length / 2;
  let isConstantPerBand = true;
  const constDesired: number[] = [];
  for (let b = 0; b < numBands; b++) {
    if (aArr[2 * b] !== aArr[2 * b + 1]) isConstantPerBand = false;
    constDesired.push(aArr[2 * b]);
  }

  if (isConstantPerBand && ftype !== 'differentiator') {
    return remezExchange(n + 1, bands, constDesired, weight, ftype);
  }
  return remezExchange(n + 1, bands, constDesired, weight, ftype, 25, 16, aArr);
}

/**
 * Herrmann-Rabiner-Chan empirical order estimate for Parks-McClellan equiripple
 * FIR filters, matching MATLAB `firpmord(f, a, dev, fs?)`.
 *
 * @param f - Band-edge transition frequencies (length `2 * nbands - 2`)
 * @param a - Desired band amplitudes (length `nbands`)
 * @param dev - Maximum allowable ripple/deviation per band (length `nbands`)
 * @param fs - Sampling frequency (default `2`, so Nyquist = `1`)
 * @returns `{ n, fo, ao, w }` ready for {@link firpm}
 */
export function firpmord(f: RealVec, a: RealVec, dev: RealVec, fs = 2): FirpmordResult {
  const fArr = numberVector('firpmord', f);
  const aArr = numberVector('firpmord', a);
  const devArr = numberVector('firpmord', dev);
  if (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0)) {
    throw new RangeError(`firpmord: fs must be a positive finite number (got ${fs})`);
  }
  const nbands = aArr.length;
  if (nbands < 2) throw new RangeError('firpmord: at least 2 bands are required');
  if (devArr.length !== nbands) {
    throw new RangeError('firpmord: dev must have the same length as a');
  }
  if (fArr.length !== 2 * nbands - 2) {
    throw new RangeError(`firpmord: f must have length 2 * a.length - 2 = ${2 * nbands - 2}`);
  }
  for (const d of devArr) {
    if (!(d > 0) || !Number.isFinite(d)) {
      throw new RangeError('firpmord: all deviations in dev must be positive and finite');
    }
  }
  const fNorm = fArr.map((v) => v / fs); // normalized to [0, 0.5]
  for (let i = 0; i < fNorm.length; i++) {
    if (!(fNorm[i] > 0 && fNorm[i] < 0.5)) {
      throw new RangeError(`firpmord: band edges must lie strictly between 0 and fs/2 (${fs / 2})`);
    }
    if (i > 0 && !(fNorm[i] > fNorm[i - 1])) {
      throw new RangeError('firpmord: band edges f must be strictly increasing');
    }
  }

  // Herrmann-Rabiner-Chan empirical formula for each transition region.
  const estimateOrder = (df: number, d1: number, d2: number): number => {
    const l1 = Math.log10(d1);
    const l2 = Math.log10(d2);
    const dInf =
      (0.005309 * l1 * l1 + 0.07114 * l1 - 0.4761) * l2 -
      (0.00266 * l1 * l1 + 0.5941 * l1 + 0.4278);
    const fk = 11.01217 + 0.51244 * (l1 - l2);
    const taps = dInf / df - fk * df + 1;
    return Math.max(3, Math.ceil(taps) - 1);
  };

  let maxN = 3;
  for (let i = 0; i < nbands - 1; i++) {
    const df = fNorm[2 * i + 1] - fNorm[2 * i];
    // For highpass transition (a[i] < a[i+1]), swap d1/d2 per Rabiner-Herrmann symmetry.
    const d1 = aArr[i] >= aArr[i + 1] ? devArr[i] : devArr[i + 1];
    const d2 = aArr[i] >= aArr[i + 1] ? devArr[i + 1] : devArr[i];
    const nEst = estimateOrder(df, d1, d2);
    if (nEst > maxN) maxN = nEst;
  }

  // If gain at Nyquist is non-zero, order must be even (Type I).
  if (aArr[nbands - 1] !== 0 && maxN % 2 === 1) maxN += 1;

  const nyq = fs / 2;
  const fo = [0, ...fArr.map((v) => v / nyq), 1];
  const ao: number[] = [];
  for (const amp of aArr) ao.push(amp, amp);
  const maxDev = Math.max(...devArr);
  const w = devArr.map((d) => maxDev / d);

  return { n: maxN, fo, ao, w };
}

/**
 * Determine the linear-phase FIR filter type (`1`, `2`, `3`, or `4`), matching
 * MATLAB `firtype(b)`.
 *
 * - Type 1: odd length, symmetric (`b[k] == b[L-1-k]`)
 * - Type 2: even length, symmetric
 * - Type 3: odd length, antisymmetric (`b[k] == -b[L-1-k]`, center tap 0)
 * - Type 4: even length, antisymmetric
 *
 * @param b - FIR filter coefficient vector
 * @param tol - Relative symmetry tolerance (default `1e-12`)
 * @returns `1 | 2 | 3 | 4`
 * @throws RangeError if `b` is empty or is not linear phase
 */
export function firtype(b: RealVec, tol = 1e-12): 1 | 2 | 3 | 4 {
  const bv = numberVector('firtype', b);
  if (bv.length === 0) throw new RangeError('firtype: filter vector must be non-empty');
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`firtype: tol must be non-negative and finite (got ${tol})`);
  }
  const L = bv.length;
  const scale = Math.max(...bv.map(Math.abs), 1);
  let sym = true;
  let anti = true;
  for (let i = 0; i < L; i++) {
    if (Math.abs(bv[i] - bv[L - 1 - i]) > tol * scale) sym = false;
    if (Math.abs(bv[i] + bv[L - 1 - i]) > tol * scale) anti = false;
  }
  if (sym) return L % 2 === 1 ? 1 : 2;
  if (anti) return L % 2 === 1 ? 3 : 4;
  throw new RangeError('firtype: filter is not linear phase');
}

/**
 * Kaiser window FIR filter order and `beta` parameter estimation.
 *
 * Supports both conventions:
 * - **SciPy form** `kaiserord(ripple, width)`: `ripple` is stopband attenuation in dB
 *   and `width` is transition width normalized to Nyquist (`0 < width < 1`), returning
 *   `{ numtaps, beta }` (exact `scipy.signal.kaiserord`).
 * - **MATLAB form** `kaiserord(f, a, dev, fs?)`: band-edge vector `f`, band amplitudes `a`,
 *   deviations `dev`, and optional `fs` (default `2`), returning `{ n, Wn, beta, ftype }`.
 */
export function kaiserord(ripple: number, width: number): KaiserordSciPyResult;
export function kaiserord(f: RealVec, a: RealVec, dev: RealVec, fs?: number): KaiserordMatlabResult;
export function kaiserord(
  arg1: number | RealVec,
  arg2: number | RealVec,
  arg3?: RealVec,
  arg4 = 2
): KaiserordSciPyResult | KaiserordMatlabResult {
  // SciPy 2-argument form: kaiserord(ripple, width)
  if (typeof arg1 === 'number' && typeof arg2 === 'number' && arg3 === undefined) {
    const ripple = Math.abs(arg1);
    const width = arg2;
    if (!Number.isFinite(ripple) || !(ripple > 0)) {
      throw new RangeError(`kaiserord: ripple must be positive and finite (got ${arg1})`);
    }
    if (!Number.isFinite(width) || !(width > 0)) {
      throw new RangeError(`kaiserord: width must be positive and finite (got ${width})`);
    }
    const beta = kaiserBeta(ripple);
    let numtaps: number;
    if (ripple < 8) {
      throw new RangeError(`kaiserord: requested attenuation ${ripple} dB is too small (< 8 dB)`);
    }
    numtaps = Math.ceil((ripple - 7.95) / (2.285 * Math.PI * width)) + 1;
    return { numtaps, beta };
  }

  // MATLAB 3/4-argument form: kaiserord(f, a, dev, fs?)
  if (arg3 === undefined) {
    throw new TypeError('kaiserord: expected (ripple, width) or (f, a, dev, fs?)');
  }
  const fArr = numberVector('kaiserord', arg1 as RealVec);
  const aArr = numberVector('kaiserord', arg2 as RealVec);
  const devArr = numberVector('kaiserord', arg3);
  const fs = arg4;
  if (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0)) {
    throw new RangeError(`kaiserord: fs must be a positive finite number (got ${fs})`);
  }
  const nbands = aArr.length;
  if (nbands < 2 || fArr.length !== 2 * nbands - 2 || devArr.length !== nbands) {
    throw new RangeError('kaiserord: inconsistent lengths for f, a, dev');
  }
  const nyq = fs / 2;
  const minDev = Math.min(...devArr);
  if (!(minDev > 0 && minDev < 1)) {
    throw new RangeError('kaiserord: dev entries must lie in (0, 1)');
  }
  const ripple = -20 * Math.log10(minDev);
  let minWidth = Infinity;
  const Wn: number[] = [];
  for (let i = 0; i < nbands - 1; i++) {
    const w = (fArr[2 * i + 1] - fArr[2 * i]) / nyq;
    if (!(w > 0)) throw new RangeError('kaiserord: f must be strictly increasing');
    if (w < minWidth) minWidth = w;
    Wn.push((0.5 * (fArr[2 * i] + fArr[2 * i + 1])) / nyq);
  }
  const { numtaps, beta } = kaiserord(ripple, minWidth);
  let n = numtaps - 1;
  let ftype: Fir1Type;
  if (nbands === 2) {
    ftype = aArr[0] > aArr[1] ? 'low' : 'high';
  } else if (nbands === 3) {
    ftype = aArr[0] === 0 ? 'bandpass' : 'stop';
  } else {
    ftype = aArr[0] === 0 ? 'DC-0' : 'DC-1';
  }
  if (aArr[nbands - 1] !== 0 && n % 2 === 1) n += 1;
  return { n, Wn, beta, ftype };
}

// ---------------------------------------------------------------------------
// Constrained Least-Squares FIR design (`fircls`, `fircls1`)
// Selesnick, Lang & Burrus (IEEE TSP 1996) multiple-exchange KKT algorithm
// ---------------------------------------------------------------------------

/**
 * Multiband constrained least-squares linear-phase FIR filter design, matching
 * MATLAB `fircls(n, f, amp, up, lo)`.
 *
 * Minimizes `integral_0^1 (A(w) - D(w))^2 dw` over symmetric order-`n` (`n + 1` taps)
 * FIR filters subject to `lo[b] <= A(w) <= up[b]` on each band `b` defined by
 * `f = [0, f1, f2, ..., 1]`, solved via the Selesnick-Lang-Burrus active-set
 * Lagrange-multiplier exchange algorithm.
 *
 * @param n - Filter order (positive integer; produces `n + 1` taps)
 * @param f - Strictly increasing band edges starting at `0` and ending at `1` (`length = nbands + 1`)
 * @param amp - Desired piecewise-constant amplitude per band (`length = nbands`)
 * @param up - Upper constraint bound per band (`length = nbands`)
 * @param lo - Lower constraint bound per band (`length = nbands`)
 * @returns Array of `n + 1` constrained least-squares FIR coefficients
 */
export function fircls(n: number, f: RealVec, amp: RealVec, up: RealVec, lo: RealVec): number[] {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) {
    throw new RangeError('fircls: order n must be a positive integer');
  }
  assertLoopOrder('fircls', 'n', n, 1000);
  const fArr = numberVector('fircls', f);
  const ampArr = numberVector('fircls', amp);
  const upArr = numberVector('fircls', up);
  const loArr = numberVector('fircls', lo);
  const nbands = ampArr.length;
  if (
    nbands < 1 ||
    fArr.length !== nbands + 1 ||
    upArr.length !== nbands ||
    loArr.length !== nbands
  ) {
    throw new RangeError(
      'fircls: require f.length === amp.length + 1 and up/lo lengths equal to amp.length'
    );
  }
  if (fArr[0] !== 0 || Math.abs(fArr[nbands] - 1) > 1e-12) {
    throw new RangeError('fircls: f must start at 0 and end at 1');
  }
  for (let b = 0; b < nbands; b++) {
    if (!(fArr[b + 1] > fArr[b])) throw new RangeError('fircls: f must be strictly increasing');
    if (!(loArr[b] < upArr[b]))
      throw new RangeError('fircls: require lo[b] < up[b] for every band');
  }

  const numtaps = n + 1;
  const type1 = numtaps % 2 === 1;
  const M = type1 ? (numtaps - 1) / 2 : numtaps / 2;
  const nBasis = type1 ? M + 1 : M;
  const freqIdx = (k: number): number => (type1 ? k : k + 0.5);

  // Diagonal inverse of Q = integral_0^1 phi_k(w) phi_j(w) dw:
  // Q_{00} = 1 for Type I, Q_{kk} = 0.5 for all other k.
  const invQ = Array.from({ length: nBasis }, (_, k) => (type1 && k === 0 ? 1 : 2));

  // Unconstrained L2 optimal basis coefficients a0[k] = invQ[k] * integral_0^1 D(w) phi_k(w) dw.
  const a0 = new Array<number>(nBasis).fill(0);
  for (let b = 0; b < nbands; b++) {
    const w0 = fArr[b];
    const w1 = fArr[b + 1];
    const d = ampArr[b];
    if (d === 0) continue;
    for (let k = 0; k < nBasis; k++) {
      const fk = freqIdx(k);
      const integral =
        fk === 0
          ? w1 - w0
          : (Math.sin(fk * Math.PI * w1) - Math.sin(fk * Math.PI * w0)) / (fk * Math.PI);
      a0[k] += invQ[k] * d * integral;
    }
  }

  // Build dense grid over [0, 1] with upper/lower envelopes.
  const gridN = Math.max(512, 12 * numtaps);
  const wGrid = Array.from({ length: gridN + 1 }, (_, i) => i / gridN);
  const uGrid = new Float64Array(gridN + 1);
  const lGrid = new Float64Array(gridN + 1);
  for (let i = 0; i <= gridN; i++) {
    const w = wGrid[i];
    let b = nbands - 1;
    for (let k = 0; k < nbands; k++) {
      if (w <= fArr[k + 1] + 1e-15) {
        b = k;
        break;
      }
    }
    uGrid[i] = upArr[b];
    lGrid[i] = loArr[b];
  }

  const evalA = (coeffs: readonly number[], w: number): number => {
    let s = 0;
    for (let k = 0; k < nBasis; k++) s += coeffs[k] * Math.cos(freqIdx(k) * Math.PI * w);
    return s;
  };

  let coeffs = a0.slice();
  // Active constraint set: { idx: grid index, sign: +1 (upper A <= u) or -1 (lower A >= l), target: bound }
  interface Constraint {
    idx: number;
    sign: 1 | -1;
    target: number;
  }
  let active: Constraint[] = [];
  const tol = 1e-8;
  const snapRad = Math.max(2, Math.floor(gridN / (3 * Math.max(nBasis, 2))));

  for (let iter = 0; iter < 60; iter++) {
    const Avals = wGrid.map((w) => evalA(coeffs, w));

    // Selesnick-Lang-Burrus (1996): constrain ONLY true local extrema of the continuous
    // response A(w) (and endpoints 0, 1). Monotonic transition slopes across band-edge
    // jumps are never local extrema, so the transition region forms automatically.
    let maxViol = 0;
    const newExtrema: { c: Constraint; viol: number }[] = [];

    for (let i = 0; i <= gridN; i++) {
      const v = Avals[i];
      const isLocalMax =
        i === 0
          ? v >= Avals[1]
          : i === gridN
            ? v >= Avals[gridN - 1]
            : v >= Avals[i - 1] && v >= Avals[i + 1] && (v > Avals[i - 1] || v > Avals[i + 1]);
      const isLocalMin =
        i === 0
          ? v <= Avals[1]
          : i === gridN
            ? v <= Avals[gridN - 1]
            : v <= Avals[i - 1] && v <= Avals[i + 1] && (v < Avals[i - 1] || v < Avals[i + 1]);

      if (isLocalMax) {
        const uViol = v - uGrid[i];
        if (uViol > maxViol) maxViol = uViol;
        if (uViol > tol) {
          newExtrema.push({ c: { idx: i, sign: 1, target: uGrid[i] }, viol: uViol });
        }
      }
      if (isLocalMin) {
        const lViol = lGrid[i] - v;
        if (lViol > maxViol) maxViol = lViol;
        if (lViol > tol) {
          newExtrema.push({ c: { idx: i, sign: -1, target: lGrid[i] }, viol: lViol });
        }
      }
    }

    if (maxViol <= tol) break;

    // Multiple-exchange update: start with newly violating local extrema and retain any
    // previously active constraint that has not shifted onto a nearby new extremum.
    const merged: Constraint[] = newExtrema.map((e) => e.c);
    for (const prev of active) {
      const hasNearby = merged.some(
        (cur) => cur.sign === prev.sign && Math.abs(cur.idx - prev.idx) <= snapRad
      );
      if (!hasNearby) merged.push(prev);
    }

    // Deduplicate constraints within 2 grid steps (keeping the larger violation) to keep G well-conditioned.
    merged.sort((c1, c2) => c1.idx - c2.idx);
    const deduped: Constraint[] = [];
    for (const c of merged) {
      const last = deduped[deduped.length - 1];
      if (last !== undefined && Math.abs(c.idx - last.idx) <= 2) {
        const vCur = c.sign === 1 ? Avals[c.idx] - c.target : c.target - Avals[c.idx];
        const vLast =
          last.sign === 1 ? Avals[last.idx] - last.target : last.target - Avals[last.idx];
        if (vCur > vLast) deduped[deduped.length - 1] = c;
      } else {
        deduped.push(c);
      }
    }
    active = deduped;

    // Solve KKT system for Lagrange multipliers mu:
    // (C Q^{-1} C^T) mu = C a0 - d, then a = a0 - Q^{-1} C^T mu.
    // Drop any constraint with negative multiplier (dual feasibility: sign * mu < 0).
    for (let inner = 0; inner < 20 && active.length > 0; inner++) {
      // Limit active constraints to nBasis to keep system well-posed.
      if (active.length > nBasis) {
        active.sort((c1, c2) => {
          const v1 = c1.sign === 1 ? Avals[c1.idx] - c1.target : c1.target - Avals[c1.idx];
          const v2 = c2.sign === 1 ? Avals[c2.idx] - c2.target : c2.target - Avals[c2.idx];
          return v2 - v1;
        });
        active = active.slice(0, nBasis);
      }
      const m = active.length;
      const C: number[][] = active.map((c) => {
        const w = wGrid[c.idx];
        return Array.from({ length: nBasis }, (_, k) => Math.cos(freqIdx(k) * Math.PI * w));
      });
      const G: number[][] = Array.from({ length: m }, (_, i) =>
        Array.from({ length: m }, (_, j) => {
          let s = 0;
          for (let k = 0; k < nBasis; k++) s += C[i][k] * invQ[k] * C[j][k];
          return s + (i === j ? 1e-12 : 0);
        })
      );
      const rhs = active.map((c, i) => {
        let ca0 = 0;
        for (let k = 0; k < nBasis; k++) ca0 += C[i][k] * a0[k];
        return ca0 - c.target;
      });
      const mu = solveRealLinear(G, rhs);

      // Check dual feasibility: for upper constraint (sign=+1), mu >= 0; for lower (sign=-1), mu <= 0.
      let worstDualIdx = -1;
      let worstDual = -1e-12;
      for (let i = 0; i < m; i++) {
        const dual = active[i].sign * mu[i];
        if (dual < worstDual) {
          worstDual = dual;
          worstDualIdx = i;
        }
      }
      if (worstDualIdx !== -1) {
        active.splice(worstDualIdx, 1);
        continue;
      }
      // Update coefficients a = a0 - Q^{-1} C^T mu.
      coeffs = a0.map((v0, k) => {
        let corr = 0;
        for (let i = 0; i < m; i++) corr += C[i][k] * mu[i];
        return v0 - invQ[k] * corr;
      });
      break;
    }
  }

  // Convert cosine-basis coefficients back to symmetric FIR impulse response.
  const h = new Array<number>(numtaps).fill(0);
  if (type1) {
    h[M] = coeffs[0];
    for (let k = 1; k <= M; k++) {
      h[M - k] = coeffs[k] / 2;
      h[M + k] = coeffs[k] / 2;
    }
  } else {
    for (let k = 1; k <= M; k++) {
      const v = coeffs[k - 1] / 2;
      h[M - k] = v;
      h[M - 1 + k] = v;
    }
  }
  return h;
}

/**
 * Constrained least-squares lowpass or highpass FIR filter design, matching
 * MATLAB `fircls1(n, wo, dp, ds, wp?, ws?, ftype?)`.
 *
 * @param n - Filter order (positive integer; produces `n + 1` taps)
 * @param wo - Cutoff frequency normalized to Nyquist `(0 < wo < 1)`
 * @param dp - Maximum passband ripple (`dp > 0`)
 * @param ds - Maximum stopband ripple (`ds > 0`)
 * @param wpOrType - Optional passband edge `wp` (or `'high'` for highpass)
 * @param ws - Optional stopband edge `ws`
 * @param ftypeArg - Optional `'low'` (default) or `'high'`
 * @returns Array of `n + 1` FIR coefficients
 */
export function fircls1(
  n: number,
  wo: number,
  dp: number,
  ds: number,
  wpOrType?: number | 'low' | 'high',
  ws?: number,
  ftypeArg?: 'low' | 'high'
): number[] {
  if (typeof wo !== 'number' || !Number.isFinite(wo) || !(wo > 0 && wo < 1)) {
    throw new RangeError(`fircls1: cutoff wo must lie in (0, 1) (got ${wo})`);
  }
  if (typeof dp !== 'number' || !Number.isFinite(dp) || !(dp > 0)) {
    throw new RangeError(`fircls1: dp must be positive and finite (got ${dp})`);
  }
  if (typeof ds !== 'number' || !Number.isFinite(ds) || !(ds > 0)) {
    throw new RangeError(`fircls1: ds must be positive and finite (got ${ds})`);
  }
  const ftype: 'low' | 'high' =
    wpOrType === 'high' || wpOrType === 'low' ? wpOrType : (ftypeArg ?? 'low');

  const isHigh = ftype === 'high';
  // Enforce even order for highpass (non-zero response at Nyquist).
  const effOrder = isHigh && n % 2 === 1 ? n + 1 : n;

  // Build 2-band (or 3-band with unconstrained transition [wp, ws]) specification for fircls.
  const wp = typeof wpOrType === 'number' ? wpOrType : undefined;
  if (wp !== undefined && ws !== undefined) {
    if (isHigh) {
      if (!(ws > 0 && ws < wo && wo < wp && wp < 1)) {
        throw new RangeError('fircls1: highpass requires 0 < ws < wo < wp < 1');
      }
      return fircls(
        effOrder,
        [0, ws, wp, 1],
        [0, 0.5, 1],
        [ds, 1 + dp, 1 + dp],
        [-ds, -ds, 1 - dp]
      );
    }
    if (!(wp > 0 && wp < wo && wo < ws && ws < 1)) {
      throw new RangeError('fircls1: lowpass requires 0 < wp < wo < ws < 1');
    }
    return fircls(effOrder, [0, wp, ws, 1], [1, 0.5, 0], [1 + dp, 1 + dp, ds], [1 - dp, -ds, -ds]);
  }

  if (isHigh) {
    return fircls(effOrder, [0, wo, 1], [0, 1], [ds, 1 + dp], [-ds, 1 - dp]);
  }
  return fircls(effOrder, [0, wo, 1], [1, 0], [1 + dp, ds], [1 - dp, -ds]);
}

// ---------------------------------------------------------------------------
// Complex & nonlinear-phase equiripple FIR design (`cfirpm`)
// ---------------------------------------------------------------------------

/**
 * Complex and nonlinear-phase equiripple FIR filter design, matching MATLAB
 * `cfirpm(n, f, a, w?, sym?)`.
 *
 * - For symmetric/antisymmetric real responses (`sym: 'even' | 'odd'` on `[0, 1]`),
 *   delegates to exact Parks-McClellan ({@link firpm}).
 * - For asymmetric real (`sym: 'real'`) or general complex (`sym: 'none'`) responses
 *   on `[-1, 1]`, solves the minimax problem `min_h max_w W(w) |H(e^{j pi w}) - D(w)|`
 *   via Lawson's iteratively reweighted Chebyshev algorithm.
 *
 * @param n - Filter order (positive integer; produces `n + 1` taps)
 * @param f - Band-edge pairs in `[-1, 1]` (or `[0, 1]` for `'even'`/`'odd'`)
 * @param a - Desired amplitudes at each edge (real/complex array) or response callback `(f: number[]) => CfirpmAmpEntry[]`
 * @param w - Optional per-band positive weights (length `f.length / 2`)
 * @param sym - Symmetry constraint: `'even'`, `'odd'`, `'real'`, or `'none'` (auto-detected if omitted)
 * @returns `number[]` for real symmetries (`'even' | 'odd' | 'real'`) or `Complex[]` for `'none'`
 */
export function cfirpm(
  n: number,
  f: RealVec,
  a: readonly CfirpmAmpEntry[] | ((freqs: number[]) => readonly CfirpmAmpEntry[]),
  w?: RealVec,
  sym?: CfirpmSymmetry
): number[] | Complex[] {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) {
    throw new RangeError('cfirpm: order n must be a positive integer');
  }
  assertLoopOrder('cfirpm', 'n', n, 256);
  const fArr = numberVector('cfirpm', f);
  if (fArr.length < 2 || fArr.length % 2 !== 0) {
    throw new RangeError('cfirpm: f must be a non-empty list of band-edge pairs');
  }
  for (let i = 0; i < fArr.length; i++) {
    if (!(fArr[i] >= -1 && fArr[i] <= 1)) {
      throw new RangeError('cfirpm: frequency edges f must lie in [-1, 1]');
    }
    if (i > 0 && fArr[i] < fArr[i - 1]) {
      throw new RangeError('cfirpm: frequency edges f must be non-decreasing');
    }
  }
  const numBands = fArr.length / 2;
  const wArr = w === undefined ? new Array<number>(numBands).fill(1) : numberVector('cfirpm', w);
  if (wArr.length !== numBands) {
    throw new RangeError(`cfirpm: w must have length f.length / 2 = ${numBands}`);
  }
  for (const wt of wArr) {
    if (!(wt > 0) || !Number.isFinite(wt)) {
      throw new RangeError('cfirpm: weights must be positive and finite');
    }
  }

  const toC = (v: CfirpmAmpEntry): Complex => {
    if (typeof v === 'number') return new Complex(v, 0);
    return new Complex(v.re, v.im ?? 0);
  };

  // Detect default symmetry when omitted.
  const allNonNegFreq = fArr[0] >= 0;
  const isCallback = typeof a === 'function';
  let resolvedSym = sym;
  if (resolvedSym === undefined) {
    if (!isCallback && allNonNegFreq && a.every((v) => toC(v).im === 0)) {
      resolvedSym = 'even';
    } else {
      resolvedSym = 'none';
    }
  }

  // Fast exact Parks-McClellan path for real linear-phase 'even' / 'odd' on [0, 1].
  if ((resolvedSym === 'even' || resolvedSym === 'odd') && allNonNegFreq && !isCallback) {
    const aReal = a.map((v) => toC(v).re);
    return firpm(n, fArr, aReal, wArr, resolvedSym === 'even' ? 'bandpass' : 'hilbert');
  }

  // General complex / nonlinear-phase Lawson Chebyshev IRLS over dense grid on f bands.
  const L = n + 1;
  const ptsPerBand = Math.max(24, Math.ceil((16 * L) / numBands));
  const gridF: number[] = [];
  const gridD: Complex[] = [];
  const gridW: number[] = [];

  if (!isCallback && a.length !== fArr.length) {
    throw new RangeError('cfirpm: amplitude vector a must have the same length as f');
  }

  for (let b = 0; b < numBands; b++) {
    const f0 = fArr[2 * b];
    const f1 = fArr[2 * b + 1];
    const bandFreqs: number[] = [];
    for (let k = 0; k < ptsPerBand; k++) {
      bandFreqs.push(f0 + ((f1 - f0) * k) / Math.max(1, ptsPerBand - 1));
    }
    const bandDes: Complex[] = isCallback
      ? a(bandFreqs).map(toC)
      : bandFreqs.map((fk) => {
          const d0 = toC(a[2 * b]);
          const d1 = toC(a[2 * b + 1]);
          const t = f1 > f0 ? (fk - f0) / (f1 - f0) : 0;
          return new Complex(d0.re + t * (d1.re - d0.re), d0.im + t * (d1.im - d0.im));
        });
    for (let k = 0; k < bandFreqs.length; k++) {
      gridF.push(bandFreqs[k]);
      gridD.push(bandDes[k]);
      gridW.push(wArr[b]);
    }
  }

  // If 'real' symmetry with non-negative frequencies only, enforce conjugate symmetry on [-1, 0].
  if (resolvedSym === 'real' && allNonNegFreq) {
    const origLen = gridF.length;
    for (let i = 0; i < origLen; i++) {
      if (gridF[i] > 0 && gridF[i] < 1) {
        gridF.push(-gridF[i]);
        gridD.push(new Complex(gridD[i].re, -gridD[i].im));
        gridW.push(gridW[i]);
      }
    }
  }

  const G = gridF.length;
  // Precompute DFT basis E[g][k] = exp(-j * pi * gridF[g] * k).
  const cosE = Array.from({ length: G }, (_, g) => {
    const row = new Float64Array(L);
    const wpi = Math.PI * gridF[g];
    for (let k = 0; k < L; k++) row[k] = Math.cos(wpi * k);
    return row;
  });
  const sinE = Array.from({ length: G }, (_, g) => {
    const row = new Float64Array(L);
    const wpi = Math.PI * gridF[g];
    for (let k = 0; k < L; k++) row[k] = -Math.sin(wpi * k);
    return row;
  });

  // Lawson weights initialized uniformly.
  const lawson = new Float64Array(G).fill(1 / G);
  let h = Array.from({ length: L }, () => new Complex(0, 0));

  for (let iter = 0; iter < 45; iter++) {
    if (resolvedSym === 'real') {
      // Real normal equations: Re(E^H diag(wt) E) h = Re(E^H diag(wt) D).
      const A = Array.from({ length: L }, () => new Array<number>(L).fill(0));
      const rhs = new Array<number>(L).fill(0);
      for (let g = 0; g < G; g++) {
        const wt = lawson[g] * gridW[g] * gridW[g];
        const c = cosE[g];
        const s = sinE[g];
        const dr = gridD[g].re;
        const di = gridD[g].im;
        for (let i = 0; i < L; i++) {
          rhs[i] += wt * (c[i] * dr + s[i] * di);
          for (let j = i; j < L; j++) {
            A[i][j] += wt * (c[i] * c[j] + s[i] * s[j]);
          }
        }
      }
      for (let i = 0; i < L; i++) {
        A[i][i] += 1e-13;
        for (let j = 0; j < i; j++) A[i][j] = A[j][i];
      }
      const hReal = solveRealLinear(A, rhs);
      h = hReal.map((v) => new Complex(v, 0));
    } else {
      // Complex Hermitian normal equations: (E^H diag(wt) E) h = E^H diag(wt) D.
      const A: Complex[][] = Array.from({ length: L }, () =>
        Array.from({ length: L }, () => new Complex(0, 0))
      );
      const rhs: Complex[] = Array.from({ length: L }, () => new Complex(0, 0));
      for (let g = 0; g < G; g++) {
        const wt = lawson[g] * gridW[g] * gridW[g];
        const c = cosE[g];
        const s = sinE[g];
        const dr = gridD[g].re;
        const di = gridD[g].im;
        for (let i = 0; i < L; i++) {
          // conj(E[g][i]) * D[g] = (c[i] - j s[i]) * (dr + j di)
          rhs[i] = new Complex(
            rhs[i].re + wt * (c[i] * dr + s[i] * di),
            rhs[i].im + wt * (c[i] * di - s[i] * dr)
          );
          for (let j = i; j < L; j++) {
            const re = wt * (c[i] * c[j] + s[i] * s[j]);
            const im = wt * (c[i] * s[j] - s[i] * c[j]);
            A[i][j] = new Complex(A[i][j].re + re, A[i][j].im + im);
          }
        }
      }
      for (let i = 0; i < L; i++) {
        A[i][i] = new Complex(A[i][i].re + 1e-13, 0);
        for (let j = 0; j < i; j++) A[i][j] = new Complex(A[j][i].re, -A[j][i].im);
      }
      h = solveComplexLinearSys(A, rhs);
    }

    // Update Lawson weights: w_{k+1} proportional to w_k * |err_k|^0.6 (damped for fast convergence).
    let maxErr = 0;
    let wSum = 0;
    const errs = new Float64Array(G);
    for (let g = 0; g < G; g++) {
      let hr = 0;
      let hi = 0;
      const c = cosE[g];
      const s = sinE[g];
      for (let k = 0; k < L; k++) {
        hr += h[k].re * c[k] - h[k].im * s[k];
        hi += h[k].re * s[k] + h[k].im * c[k];
      }
      const err = gridW[g] * Math.hypot(hr - gridD[g].re, hi - gridD[g].im);
      errs[g] = err;
      if (err > maxErr) maxErr = err;
    }
    if (maxErr < 1e-12) break;
    const floor = 1e-6 * maxErr;
    for (let g = 0; g < G; g++) {
      lawson[g] *= Math.pow(Math.max(errs[g], floor), 0.6);
      wSum += lawson[g];
    }
    if (wSum > 0) {
      for (let g = 0; g < G; g++) lawson[g] /= wSum;
    }
  }

  return resolvedSym === 'real' ? h.map((v) => v.re) : h;
}

// ---------------------------------------------------------------------------
// Pulse-shaping & interpolation FIR: `gaussdesign`, `rcosdesign`, `intfilt`
// ---------------------------------------------------------------------------

/**
 * Gaussian pulse-shaping FIR filter design, matching MATLAB `gaussdesign(bt, span, sps)`.
 *
 * Returns `span * sps + 1` symmetric unit-energy (`sum(h^2) == 1`) filter taps for
 * 3-dB bandwidth-symbol time product `bt > 0`.
 *
 * @param bt - 3-dB bandwidth-symbol time product (`bt > 0`)
 * @param span - Filter span in symbols (positive integer, default `3`)
 * @param sps - Samples per symbol (positive integer, default `2`)
 * @returns Unit-energy Gaussian FIR taps of length `span * sps + 1`
 */
export function gaussdesign(bt: number, span = 3, sps = 2): number[] {
  if (typeof bt !== 'number' || !Number.isFinite(bt) || !(bt > 0)) {
    throw new RangeError(`gaussdesign: bt must be positive and finite (got ${bt})`);
  }
  if (!Number.isInteger(span) || span < 1) {
    throw new RangeError(`gaussdesign: span must be a positive integer (got ${span})`);
  }
  if (!Number.isInteger(sps) || sps < 1) {
    throw new RangeError(`gaussdesign: sps must be a positive integer (got ${sps})`);
  }
  const N = span * sps + 1;
  assertAllocSize('gaussdesign', [N]);
  const alpha = Math.sqrt(Math.LN2 / 2) / bt;
  const half = (N - 1) / 2;
  const h = new Array<number>(N);
  let energy = 0;
  for (let i = 0; i < N; i++) {
    const t = (i - half) / sps;
    const v = (Math.sqrt(Math.PI) / alpha) * Math.exp(-Math.pow((Math.PI * t) / alpha, 2));
    h[i] = v;
    energy += v * v;
  }
  const norm = Math.sqrt(energy);
  return h.map((v) => v / norm);
}

/**
 * Raised-cosine or square-root raised-cosine FIR pulse-shaping filter design,
 * matching MATLAB `rcosdesign(beta, span, sps, shape?)`.
 *
 * Returns `span * sps + 1` symmetric unit-energy (`sum(h^2) == 1`) filter taps
 * (`span * sps` must be even so the filter is Type I with odd length).
 *
 * @param beta - Roll-off factor in `[0, 1]`
 * @param span - Filter span in symbols (positive integer)
 * @param sps - Samples per symbol (positive integer; `span * sps` must be even)
 * @param shape - `'sqrt'` (default, root-raised-cosine) or `'normal'` (raised-cosine)
 * @returns Unit-energy FIR taps of length `span * sps + 1`
 */
export function rcosdesign(
  beta: number,
  span: number,
  sps: number,
  shape: 'sqrt' | 'normal' = 'sqrt'
): number[] {
  if (typeof beta !== 'number' || !Number.isFinite(beta) || !(beta >= 0 && beta <= 1)) {
    throw new RangeError(`rcosdesign: beta must lie in [0, 1] (got ${beta})`);
  }
  if (!Number.isInteger(span) || span < 1) {
    throw new RangeError(`rcosdesign: span must be a positive integer (got ${span})`);
  }
  if (!Number.isInteger(sps) || sps < 1) {
    throw new RangeError(`rcosdesign: sps must be a positive integer (got ${sps})`);
  }
  if ((span * sps) % 2 !== 0) {
    throw new RangeError('rcosdesign: span * sps must be even');
  }
  if (shape !== 'sqrt' && shape !== 'normal') {
    throw new TypeError(
      `rcosdesign: shape must be 'sqrt' or 'normal' (got ${JSON.stringify(shape)})`
    );
  }

  const N = span * sps + 1;
  assertAllocSize('rcosdesign', [N]);
  const delay = (span * sps) / 2;
  const h = new Array<number>(N);
  let energy = 0;

  for (let i = 0; i < N; i++) {
    const t = (i - delay) / sps;
    let v: number;
    if (shape === 'normal') {
      if (t === 0) {
        v = 1;
      } else if (beta > 0 && Math.abs(Math.abs(2 * beta * t) - 1) < 1e-12) {
        v = (Math.PI / 4) * sincScalar(1 / (2 * beta));
      } else {
        v = (sincScalar(t) * Math.cos(Math.PI * beta * t)) / (1 - 4 * beta * beta * t * t);
      }
    } else {
      // Square-root raised cosine.
      if (t === 0) {
        v = 1 + beta * (4 / Math.PI - 1);
      } else if (beta > 0 && Math.abs(Math.abs(4 * beta * t) - 1) < 1e-12) {
        v =
          (beta / Math.SQRT2) *
          ((1 + 2 / Math.PI) * Math.sin(Math.PI / (4 * beta)) +
            (1 - 2 / Math.PI) * Math.cos(Math.PI / (4 * beta)));
      } else {
        const num =
          Math.sin(Math.PI * t * (1 - beta)) + 4 * beta * t * Math.cos(Math.PI * t * (1 + beta));
        const den = Math.PI * t * (1 - 16 * beta * beta * t * t);
        v = num / den;
      }
    }
    h[i] = v;
    energy += v * v;
  }

  const norm = Math.sqrt(energy);
  return h.map((v) => v / norm);
}

/**
 * Interpolation FIR filter design, matching MATLAB `intfilt(r, l, alpha)` (bandlimited
 * least-squares interpolation) and `intfilt(r, n, 'Lagrange')` (Lagrange polynomial
 * interpolation).
 *
 * @param r - Upsampling / interpolation factor (integer >= 1)
 * @param l - Filter half-length (bandlimited) or polynomial order (Lagrange)
 * @param alphaOrType - Bandlimitedness factor `alpha` in `(0, 1]` (default `0.5`) or `'Lagrange'`
 * @returns Interpolation FIR filter coefficients
 */
export function intfilt(
  r: number,
  l: number,
  alphaOrType: number | 'Lagrange' | 'lagrange' = 0.5
): number[] {
  if (!Number.isInteger(r) || r < 1) {
    throw new RangeError(`intfilt: interpolation factor r must be a positive integer (got ${r})`);
  }
  if (!Number.isInteger(l) || l < 1) {
    throw new RangeError(`intfilt: parameter l must be a positive integer (got ${l})`);
  }

  if (typeof alphaOrType === 'string') {
    if (alphaOrType.toLowerCase() !== 'lagrange') {
      throw new TypeError(
        `intfilt: expected numeric alpha or 'Lagrange' (got ${JSON.stringify(alphaOrType)})`
      );
    }
    // Lagrange polynomial interpolation of order n = l over (l + 1) sample knots.
    const order = l;
    const isOdd = order % 2 === 1;
    const len = isOdd ? (order + 1) * r - 1 : (order + 1) * r;
    assertAllocSize('intfilt', [len]);
    const h = new Array<number>(len).fill(0);
    const kMin = isOdd ? -(order - 1) / 2 : -order / 2;
    const center = isOdd ? ((order + 1) / 2) * r - 1 : (order / 2) * r;
    const knots = Array.from({ length: order + 1 }, (_, i) => kMin + i);

    // Evaluate Lagrange basis polynomials L_k(m / r) for each polyphase branch m = 0..r-1.
    for (let m = 0; m < r; m++) {
      const x = m / r;
      for (let i = 0; i <= order; i++) {
        let lk = 1;
        for (let j = 0; j <= order; j++) {
          if (j === i) continue;
          lk *= (x - knots[j]) / (knots[i] - knots[j]);
        }
        const idx = center + m - knots[i] * r;
        if (idx >= 0 && idx < len) h[idx] = lk;
      }
    }
    return h;
  }

  const alpha = alphaOrType;
  if (typeof alpha !== 'number' || !Number.isFinite(alpha) || !(alpha > 0 && alpha <= 1)) {
    throw new RangeError(`intfilt: alpha must lie in (0, 1] (got ${alpha})`);
  }
  if (r === 1) return [1];

  // Bandlimited least-squares FIR via firls (exact MATLAB intfilt construction):
  // Passband [0, alpha / r] with gain r; stopbands [(2k - alpha)/r, min((2k + alpha)/r, 1)] with gain 0.
  const numtaps = 2 * r * l - 1;
  assertAllocSize('intfilt', [numtaps]);
  const bands: number[] = [0, alpha / r];
  const desired: number[] = [r, r];
  const maxK = Math.floor(r / 2);
  for (let k = 1; k <= maxK; k++) {
    const lo = (2 * k - alpha) / r;
    const hi = Math.min((2 * k + alpha) / r, 1);
    if (lo < hi && lo < 1) {
      bands.push(lo, hi);
      desired.push(0, 0);
    }
  }
  return firls(numtaps, bands, desired);
}

// ---------------------------------------------------------------------------
// Generalized maximally flat digital Butterworth (`maxflat`, Selesnick-Burrus 1998)
// ---------------------------------------------------------------------------

/**
 * Convert a symmetric polynomial `P(x) = sum_{k=0}^d c_k x^k` in
 * `x = (2 - z - z^{-1}) / 4 = -0.25 z^{-1} (1 - z)^2` into a symmetric Laurent
 * polynomial in `z` of length `2*d + 1` (`z^d ... z^{-d}`).
 */
function xPolyToZPoly(c: readonly number[]): number[] {
  const d = c.length - 1;
  // Base polynomials in ascending z: 4 * x * z = -1 + 2z - z^2, and z = [0, 1].
  const xm = [-0.25, 0.5, -0.25];
  const zPoly = [0, 1];
  let acc: number[] = [0];
  for (let k = 0; k <= d; k++) {
    const term = realPolyMul(polyPowAsc(xm, k), polyPowAsc(zPoly, d - k)).map((v) => v * c[k]);
    acc = polyAddAsc(acc, term);
  }
  return acc;
}

/** Extract minimum-phase factor (roots with |r| <= 1) of a symmetric reciprocal polynomial in z. */
function spectralFactorMinPhase(symPoly: readonly number[], deg: number): number[] {
  if (deg === 0) return [1];
  const roots = polyRootsAberth(symPoly);
  // Keep `deg` roots with smallest modulus (strictly inside unit circle, half of any on unit circle).
  roots.sort((a, b) => Math.hypot(a.re, a.im) - Math.hypot(b.re, b.im));
  const inside = roots.slice(0, deg);
  return polyFromRoots(inside);
}

/**
 * Generalized digital Butterworth (maximally flat) FIR or IIR lowpass filter
 * design (Selesnick & Burrus 1998), matching MATLAB `maxflat(nb, na, wn)`.
 *
 * - `na === 0`: maximally flat linear-phase FIR lowpass filter (`a = [1]`)
 * - `na === nb`: standard digital Butterworth filter ({@link butter})
 * - `na > 0, nb !== na`: generalized Butterworth IIR with `nb` numerator zeros
 *   and `na` denominator poles, unity DC gain, zero Nyquist gain, and exact
 *   half-power (`|H(pi * wn)|^2 = 0.5`) at `wn`.
 *
 * @param nb - Numerator order (non-negative integer)
 * @param na - Denominator order (non-negative integer; `nb + na >= 1`)
 * @param wn - Half-power (-3 dB) cutoff frequency normalized to Nyquist `(0 < wn < 1)`
 * @returns `{ b, a }` normalized so `a[0] = 1`
 */
export function maxflat(nb: number, na: number, wn: number): BaFilter {
  if (!Number.isInteger(nb) || nb < 0) {
    throw new RangeError(`maxflat: nb must be a non-negative integer (got ${nb})`);
  }
  if (!Number.isInteger(na) || na < 0) {
    throw new RangeError(`maxflat: na must be a non-negative integer (got ${na})`);
  }
  if (nb === 0 && na === 0) {
    throw new RangeError('maxflat: at least one of nb or na must be positive');
  }
  if (typeof wn !== 'number' || !Number.isFinite(wn) || !(wn > 0 && wn < 1)) {
    throw new RangeError(`maxflat: cutoff wn must lie in (0, 1) (got ${wn})`);
  }
  assertLoopOrder('maxflat', 'nb + na', nb + na, 100);

  // Classical Butterworth case.
  if (nb === na) {
    return butter(nb, wn);
  }

  const x0 = Math.pow(Math.sin((Math.PI * wn) / 2), 2);

  // Case 1: Maximally flat FIR (na === 0, Herrmann 1971).
  if (na === 0) {
    const M = Math.floor(nb / 2);
    const hasOddFactor = nb % 2 === 1;
    // Choose K zeros at x = 1 so that P(x) = (1 - x)^K * U(x) hits 0.5 at x0 (or 0.5 / (1 - x0) if odd factor).
    const target0 = hasOddFactor ? 0.5 / Math.sqrt(1 - x0) : 0.5;
    if (M === 0) {
      return { b: [0.5, 0.5], a: [1] };
    }
    const evalHerrmann = (K: number): { val: number; polyX: number[] } => {
      const L = M - K;
      const u = new Array<number>(L + 1).fill(0);
      let binom = 1;
      for (let k = 0; k <= L; k++) {
        u[k] = binom;
        binom = (binom * (K + k)) / (k + 1);
      }
      const pX = realPolyMul(polyPowAsc([1, -1], K), u);
      let val = 0;
      let xp = 1;
      for (let k = 0; k < pX.length; k++) {
        val += pX[k] * xp;
        xp *= x0;
      }
      return { val, polyX: pX };
    };

    // Find K in [1..M] bracketing target0 and blend linearly to hit exact half-power at x0.
    let bestK = Math.min(M, Math.max(1, Math.round((1 - x0) * (M + 1))));
    let cur = evalHerrmann(bestK);
    while (bestK > 1 && cur.val < target0) {
      const prev = evalHerrmann(bestK - 1);
      if (prev.val >= target0) {
        const t = (target0 - cur.val) / (prev.val - cur.val);
        const blended = cur.polyX.map((v, i) => v + t * ((prev.polyX[i] ?? 0) - v));
        cur = { val: target0, polyX: blended };
        break;
      }
      bestK--;
      cur = prev;
    }
    while (bestK < M && cur.val > target0) {
      const next = evalHerrmann(bestK + 1);
      if (next.val <= target0) {
        const t = (target0 - cur.val) / (next.val - cur.val);
        const blended = cur.polyX.map((v, i) => v + t * ((next.polyX[i] ?? 0) - v));
        cur = { val: target0, polyX: blended };
        break;
      }
      bestK++;
      cur = next;
    }

    let b = xPolyToZPoly(cur.polyX);
    if (hasOddFactor) b = realPolyMul(b, [0.5, 0.5]);
    const sumB = b.reduce((s, v) => s + v, 0);
    if (Math.abs(sumB) > 1e-14) b = b.map((v) => v / sumB);
    return { b, a: [1] };
  }

  // Case 2: IIR with nb <= na: P(x) = (1 - x)^nb, Q(x) = (1 - x)^nb + c * x^na.
  if (nb < na) {
    const c = Math.pow(1 - x0, nb) / Math.pow(x0, na);
    const pX = polyPowAsc([1, -1], nb);
    const qX = new Array<number>(na + 1).fill(0);
    for (let k = 0; k < pX.length; k++) qX[k] = pX[k];
    qX[na] += c;

    const qZ = xPolyToZPoly(qX);
    const a = spectralFactorMinPhase(qZ, na);
    const bRaw = polyPowAsc([1, 1], nb); // (1 + z^{-1})^nb
    const sumA = a.reduce((s, v) => s + v, 0);
    const sumB = bRaw.reduce((s, v) => s + v, 0);
    const gain = sumA / sumB;
    return { b: bRaw.map((v) => v * gain), a };
  }

  // Case 3: IIR with nb > na: P(x) = (1 - x)^K * U(x), deg(U) = nb - K, deg(Q) = na.
  // Pick K = max(1, nb - na) zeros at z = -1? Actually maximize K subject to positive U and Q.
  // Try K from nb down to 1 until Q(x) > 0 and U(x) >= 0 on [0, 1] (Selesnick-Burrus valid degree split).
  let chosenB: number[] | undefined;
  let chosenA: number[] | undefined;

  for (let K = nb; K >= 1; K--) {
    const degU = nb - K;
    const nUnknowns = degU + na;
    const pBinom = polyPowAsc([1, -1], K); // (1 - x)^K

    // Unknown vector: [u_1, ..., u_{degU}, q_1, ..., q_{na}] with u_0 = 1, q_0 = 1.
    // Equations 0..nUnknowns-2: coeff of x^m in Q(x) - (1-x)^K U(x) = 0 for m = 1..nUnknowns-1.
    // Equation nUnknowns-1: Q(x0) - 2 * (1 - x0)^K * U(x0) = 0.
    const mat = Array.from({ length: nUnknowns }, () => new Array<number>(nUnknowns).fill(0));
    const rhs = new Array<number>(nUnknowns).fill(0);

    for (let m = 1; m < nUnknowns; m++) {
      const row = m - 1;
      // Contribution of Q_m * x^m (if m <= na)
      if (m <= na) mat[row][degU + m - 1] = 1;
      // Contribution of -(1 - x)^K * U(x) = -sum_{j=0}^{degU} u_j * pBinom[m - j]
      // j = 0 moves to rhs: rhs[row] += pBinom[m]
      if (m < pBinom.length) rhs[row] += pBinom[m];
      for (let j = 1; j <= degU; j++) {
        if (m - j >= 0 && m - j < pBinom.length) {
          mat[row][j - 1] -= pBinom[m - j];
        }
      }
    }

    // Half-power equation at x0: 1 + sum q_j x0^j = 2 (1 - x0)^K (1 + sum u_j x0^j).
    const p0Val = Math.pow(1 - x0, K);
    const lastRow = nUnknowns - 1;
    rhs[lastRow] = 2 * p0Val - 1;
    for (let j = 1; j <= degU; j++) mat[lastRow][j - 1] = -2 * p0Val * Math.pow(x0, j);
    for (let j = 1; j <= na; j++) mat[lastRow][degU + j - 1] = Math.pow(x0, j);

    const sol = solveRealLinear(mat, rhs);
    const uX = [1, ...sol.slice(0, degU)];
    const qX = [1, ...sol.slice(degU)];

    // Verify Q(x) > 0 and U(x) > -1e-10 across [0, 1] so spectral factorization is real.
    let valid = true;
    for (let s = 0; s <= 100; s++) {
      const x = s / 100;
      let qv = 0;
      let uv = 0;
      let xp = 1;
      for (let j = 0; j < Math.max(qX.length, uX.length); j++) {
        if (j < qX.length) qv += qX[j] * xp;
        if (j < uX.length) uv += uX[j] * xp;
        xp *= x;
      }
      if (qv <= 1e-12 || uv < -1e-9) {
        valid = false;
        break;
      }
    }
    if (!valid) continue;

    const a = spectralFactorMinPhase(xPolyToZPoly(qX), na);
    const bZeros = polyPowAsc([1, 1], K);
    const bExtra = degU > 0 ? spectralFactorMinPhase(xPolyToZPoly(uX), degU) : [1];
    const bRaw = realPolyMul(bZeros, bExtra);
    const sumA = a.reduce((s, v) => s + v, 0);
    const sumB = bRaw.reduce((s, v) => s + v, 0);
    const gain = sumA / sumB;
    chosenB = bRaw.map((v) => v * gain);
    chosenA = a;
    break;
  }

  if (chosenB && chosenA) return { b: chosenB, a: chosenA };
  // Fallback: standard Butterworth of order max(nb, na) if extreme spec has no split.
  return butter(Math.max(nb, na), wn);
}

// ---------------------------------------------------------------------------
// Recursive IIR arbitrary-magnitude design (`yulewalk`, Friedlander-Porat)
// ---------------------------------------------------------------------------

/**
 * Recursive IIR digital filter design to match an arbitrary piecewise-linear
 * magnitude response `(f, m)`, matching MATLAB `yulewalk(n, f, m)`.
 *
 * Uses cepstral minimum-phase spectral factorization followed by modified
 * Yule-Walker / Prony denominator estimation, stabilization via {@link polystab},
 * and least-squares numerator fitting.
 *
 * @param n - Filter order (positive integer)
 * @param f - Non-decreasing frequency vector from `0` to `1` (`1 = Nyquist`)
 * @param m - Desired non-negative magnitude vector of the same length as `f`
 * @returns Stable minimum-phase IIR filter `{ b, a }` of order `n`
 */
export function yulewalk(n: number, f: RealVec, m: RealVec): BaFilter {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) {
    throw new RangeError(`yulewalk: order n must be a positive integer (got ${n})`);
  }
  assertLoopOrder('yulewalk', 'n', n, 100);
  const fArr = numberVector('yulewalk', f);
  const mArr = numberVector('yulewalk', m);
  if (fArr.length < 2 || fArr.length !== mArr.length) {
    throw new RangeError('yulewalk: f and m must have the same length >= 2');
  }
  if (fArr[0] !== 0 || Math.abs(fArr[fArr.length - 1] - 1) > 1e-12) {
    throw new RangeError('yulewalk: f must start at 0 and end at 1');
  }
  for (let i = 0; i < fArr.length; i++) {
    if (i > 0 && fArr[i] < fArr[i - 1]) {
      throw new RangeError('yulewalk: f must be non-decreasing');
    }
    if (!Number.isFinite(mArr[i]) || mArr[i] < 0) {
      throw new RangeError('yulewalk: magnitudes m must be non-negative and finite');
    }
  }

  // 1. Interpolate desired magnitude onto a dense power-of-2 grid on [0, 1].
  const half = Math.max(512, 1 << Math.ceil(Math.log2(8 * n)));
  const nfft = 2 * half;
  const magFull = new Float64Array(nfft);
  let seg = 0;
  for (let k = 0; k <= half; k++) {
    const fk = k / half;
    while (seg < fArr.length - 2 && fArr[seg + 1] < fk) seg++;
    const f0 = fArr[seg];
    const f1 = fArr[seg + 1];
    const mv =
      f1 > f0 ? mArr[seg] + ((mArr[seg + 1] - mArr[seg]) * (fk - f0)) / (f1 - f0) : mArr[seg];
    magFull[k] = mv;
    if (k > 0 && k < half) magFull[nfft - k] = mv;
  }

  const maxM = Math.max(...mArr);
  if (maxM === 0) {
    return { b: new Array<number>(n + 1).fill(0), a: [1, ...new Array<number>(n).fill(0)] };
  }

  // 2. Exact Friedlander-Porat (1984) modified Yule-Walker algorithm:
  //    Compute autocorrelation R[k] of the desired squared magnitude |M(w)|^2.
  const magSq = new Float64Array(nfft);
  for (let k = 0; k < nfft; k++) magSq[k] = magFull[k] * magFull[k];
  const R = fftExactFloat64(magSq, new Float64Array(nfft), true).real;

  // 3. Overdetermined modified Yule-Walker normal equations for denominator a[1..n]:
  //    sum_{j=1}^n a[j] * R[k - j] = -R[k]  for k = n + 1 .. K.
  const K = Math.min(half - 1, Math.max(4 * n, n + 12));
  const G = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const rhs = new Array<number>(n).fill(0);
  for (let k = n + 1; k <= K; k++) {
    for (let i = 0; i < n; i++) {
      const ri = R[k - 1 - i];
      rhs[i] -= ri * R[k];
      for (let j = i; j < n; j++) {
        G[i][j] += ri * R[k - 1 - j];
      }
    }
  }
  for (let i = 0; i < n; i++) {
    G[i][i] += 1e-12;
    for (let j = 0; j < i; j++) G[i][j] = G[j][i];
  }
  const aTail = solveRealLinear(G, rhs);
  const a = polystab([1, ...aTail]);

  // 4. Numerator autocorrelation r_B[0..n] = ifft(|A(w)|^2 * |M(w)|^2)[0..n],
  //    lifted if needed to satisfy Fejer-Riesz positivity, then minimum-phase factored.
  const aPad = new Float64Array(nfft);
  for (let i = 0; i <= n; i++) aPad[i] = a[i];
  const aSpec = fftExactFloat64(aPad, new Float64Array(nfft), false);
  const sB = new Float64Array(nfft);
  for (let k = 0; k < nfft; k++) {
    sB[k] = (aSpec.real[k] * aSpec.real[k] + aSpec.imag[k] * aSpec.imag[k]) * magSq[k];
  }
  const rBFull = fftExactFloat64(sB, new Float64Array(nfft), true).real;
  const rB = Array.from({ length: n + 1 }, (_, k) => rBFull[k]);

  // Ensure truncated cosine polynomial rB[0] + 2 sum_{k=1}^n rB[k] cos(kw) > 0 on the unit circle.
  const trigIn = new Float64Array(nfft);
  trigIn[0] = rB[0];
  for (let k = 1; k <= n; k++) {
    trigIn[k] = rB[k];
    trigIn[nfft - k] = rB[k];
  }
  const trigSpec = fftExactFloat64(trigIn, new Float64Array(nfft), false).real;
  let minTrig = Infinity;
  for (let k = 0; k < nfft; k++) {
    if (trigSpec[k] < minTrig) minTrig = trigSpec[k];
  }
  if (minTrig <= 0) {
    rB[0] += -minTrig + 1e-10 * Math.max(1, Math.abs(rB[0]));
  }

  // Symmetric reciprocal polynomial: rB[n] z^{2n} + ... + rB[0] z^n + ... + rB[n].
  const symPoly = new Array<number>(2 * n + 1);
  for (let k = 0; k <= n; k++) {
    symPoly[n - k] = rB[k];
    symPoly[n + k] = rB[k];
  }
  let leadIdx = 0;
  while (leadIdx < n && Math.abs(symPoly[leadIdx]) <= 1e-15 * Math.max(1, rB[0])) leadIdx++;
  const degEff = n - leadIdx;
  const bCore =
    degEff > 0 ? spectralFactorMinPhase(symPoly.slice(leadIdx, 2 * n + 1 - leadIdx), degEff) : [1];
  const sumB2 = bCore.reduce((s, v) => s + v * v, 0);
  const scale = sumB2 > 0 && rB[0] > 0 ? Math.sqrt(rB[0] / sumB2) : 0;
  const b = new Array<number>(n + 1).fill(0);
  for (let i = 0; i < bCore.length; i++) b[i] = bCore[i] * scale;

  return { b, a };
}
