/**
 * Digital & analog filter design and direct-form filtering:
 * - `sinc`, `sincScalar` (normalized sinc)
 * - `firwin` (full `scipy.signal.firwin`: multiband, `window`, `pass_zero`, `width`, `scale`, `fs`)
 * - `lfilter` (direct-form II transposed with `zi`/`zf` and N-D `axis` support)
 * - `filtic` (initial delay state from past outputs/inputs, `scipy.signal.lfiltic` / MATLAB `filtic`)
 * - `buttap` and `butter` (analog/digital, `output: 'ba' | 'zpk' | 'sos'`, `fs`)
 *
 * @packageDocumentation
 */
import { Complex, mathTyped } from '@danielsimonjr/mathts-core';
import {
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '@danielsimonjr/mathts-geometry/internal';
import {
  assertAllocSize,
  numberVector,
  type VectorMatrix,
  vectorMatrixEntries,
} from '@danielsimonjr/mathts-matrix/internal';
import { sincUnnormalized } from '@danielsimonjr/mathts-trigonometry';
import { assertLoopOrder } from '../../shared/limits.js';
import { _onlyKeys } from '@danielsimonjr/mathts-core/internal';
import {
  axisStrides,
  normalizeSignalAxis,
  reshapeToNested,
  shapeSize,
  unwrapRealND,
} from '../nd-fft-core.js';
import { getWindow, kaiserWindow, type ExtraWindowName } from '../windows-waveforms/windows.js';
import {
  cAdd,
  cSub,
  cMul,
  cDiv,
  cScale,
  realPolyMul,
  polyFromRoots,
  zpkToTf,
  normalizeBtype,
  designFromAnalogProto,
  parseIirDesignArgs,
  validateIirOrder,
  type AnalogProto,
  type BaFilter,
  type FilterBtype,
  type FilterOutput,
  type IirDesignOptions,
  type IirDesignResult,
  type ZpkFilter,
} from './filter-transforms.js';

export {
  cAdd,
  cSub,
  cMul,
  cDiv,
  cScale,
  realPolyMul,
  polyFromRoots,
  zpkToTf,
  normalizeBtype,
  type AnalogProto,
  type BaFilter,
  type FilterBtype,
  type FilterOutput,
  type IirDesignOptions,
  type IirDesignResult,
  type ZpkFilter,
};

/** A real coefficient or sample vector. */
export type Vec = readonly number[] | Float64Array;

type FilterInput = Vec | VectorMatrix;

/**
 * Wraps a `(b, a, x)` filter kernel as a typed function that also takes a vector
 * matrix for any argument and returns a matrix of the shape of `x` when `x` is one.
 */
export function filterTransform<Options = undefined>(
  name: string,
  kernel: (b: Vec, a: Vec, x: Vec, opts?: Options) => number[],
  optionalOptions = false
) {
  const values = (input: FilterInput) =>
    matrixVector(input) ? (vectorMatrixEntries(name, input) as number[]) : input;
  const run = (b: FilterInput, a: FilterInput, x: FilterInput, opts?: Options) => {
    const filtered = kernel(values(b), values(a), values(x), opts);
    return matrixVector(x) ? vectorResult(x, filtered) : filtered;
  };
  const signatures: Record<string, typeof run> = { 'any, any, any': run };
  // A filter with an options object also accepts it as an optional fourth argument.
  if (optionalOptions) signatures['any, any, any, Object | undefined'] = run;
  return mathTyped(name, signatures) as {
    (b: FilterInput, a: FilterInput, x: Vec, opts?: Options): number[];
    (b: FilterInput, a: FilterInput, x: VectorMatrix, opts?: Options): OutputMatrix;
  };
}

/** Normalized sinc of one number: `sin(pi x) / (pi x)`, with `sinc(0) = 1` (`numpy.sinc`). */
export const sincScalar = (x: number): number =>
  x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);

/** Options of {@link sinc}. */
export interface SincOptions {
  /**
   * `true` (the default) gives `sin(pi x) / (pi x)` (`numpy.sinc`, MATLAB `sinc`); `false` gives
   * `sin(x) / x` (Wolfram `Sinc`, Mathcad `sinc`), as `sincUnnormalized`.
   */
  normalized?: boolean;
}

/**
 * Normalized sinc function `sin(pi x) / (pi x)`, with `sinc(0) = 1`, as `numpy.sinc`.
 * With `{ normalized: false }` it is `sin(x) / x`, as Wolfram `Sinc` and Mathcad `sinc`.
 *
 * A number returns a number. An array, nested array, typed array or Matrix is mapped
 * element-wise and keeps its shape. `sinc` can be the callback of `Array.prototype.map`: a
 * second argument that is an array index is not an option.
 *
 * @param x - Number, array or Matrix
 * @param options - `normalized: false` for `sin(x) / x`
 * @returns sinc(x), element-wise for array and Matrix input
 *
 * @example
 * sinc(0.5); // 0.6366197723675814
 * sinc(0.5, { normalized: false }); // 0.958851077208406
 */
export function sinc(x: number, options?: SincOptions | number): number;
export function sinc(x: number[], options?: SincOptions): number[];
export function sinc(x: VectorMatrix, options?: SincOptions): OutputMatrix;
export function sinc(x: unknown, options?: SincOptions | number): unknown;
export function sinc(x: unknown, options?: SincOptions | number): unknown {
  if (typeof options === 'number') {
    if (Number.isNaN(options) && typeof x === 'number') return NaN;
    if (!Number.isInteger(options) || options < 0) {
      throw new TypeError('sinc: options must be an object');
    }
  } else if (options !== undefined) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('sinc: options must be an object');
    }
    _onlyKeys('sinc', options, ['normalized']);
    const { normalized = true } = options;
    if (typeof normalized !== 'boolean') {
      throw new TypeError('sinc: normalized must be a boolean');
    }
    if (!normalized) return sincUnnormalized(x);
  }
  if (typeof x === 'number') return sincScalar(x);
  if (Array.isArray(x)) return x.map((v: unknown) => sinc(v));
  if (matrixVector(x)) {
    return vectorResult(x, (vectorMatrixEntries('sinc', x) as number[]).map(sincScalar));
  }
  if (ArrayBuffer.isView(x) && !(x instanceof DataView)) {
    return Array.prototype.map.call(x, sincScalar) as number[];
  }
  throw new TypeError(`sinc: expected a number, array or Matrix (got ${typeof x})`);
}

// ---------------------------------------------------------------------------
// Window & Kaiser helpers for FIR design
// ---------------------------------------------------------------------------

/** Window specification accepted by `firwin`, `fir1`, `firwin2`, and `fir2`. */
export type FirWindowSpec =
  string | readonly [string, ...number[]] | readonly number[] | Float64Array;

function assertKaiserNumber(fn: string, name: string, v: unknown): void {
  if (typeof v !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number (got ${typeof v})`);
  }
  if (!Number.isFinite(v)) {
    throw new RangeError(`${fn}: ${name} must be finite (got ${v})`);
  }
}

/**
 * Attenuation in dB of a Kaiser-window FIR filter with `numtaps` taps and transition width
 * `width`, matching `scipy.signal.kaiser_atten(numtaps, width)` (Kaiser's formula
 * `2.285 (numtaps - 1) pi width + 7.95`).
 *
 * @param numtaps - Number of FIR taps
 * @param width - Transition width as a fraction of the Nyquist frequency
 * @returns Attenuation of the ripple (dB)
 * @example
 * kaiserAtten(211, 0.0375); // 64.48099630593983
 */
export function kaiserAtten(numtaps: number, width: number): number {
  if (Number.isNaN(numtaps) || Number.isNaN(width)) return NaN;
  assertKaiserNumber('kaiserAtten', 'numtaps', numtaps);
  assertKaiserNumber('kaiserAtten', 'width', width);
  return 2.285 * (numtaps - 1) * Math.PI * width + 7.95;
}

/**
 * Kaiser window shape parameter `beta` for the stopband attenuation `a` (positive, dB),
 * matching `scipy.signal.kaiser_beta(a)`. The result is `0` (a rectangular window) for `a <= 21`.
 *
 * @param a - Desired attenuation in the stopband and maximum ripple in the passband (dB)
 * @returns Shape parameter for a Kaiser window; `NaN` for a `NaN` argument
 * @example
 * kaiserBeta(65); // 6.20426
 */
export function kaiserBeta(a: number): number {
  if (Number.isNaN(a)) return NaN;
  assertKaiserNumber('kaiserBeta', 'a', a);
  if (a > 50) return 0.1102 * (a - 8.7);
  if (a > 21) return 0.5842 * Math.pow(a - 21, 0.4) + 0.07886 * (a - 21);
  return 0;
}

const KNOWN_WINDOWS = new Set<string>([
  'kaiser',
  'gaussian',
  'tukey',
  'blackmanharris',
  'nuttall',
  'flattop',
  'bohman',
  'parzen',
  'cosine',
  'exponential',
  'hamming',
  'hann',
  'blackman',
  'bartlett',
  'rectangular',
]);

/** Symmetric triangular window matching `scipy.signal.windows.triang(M)`. */
function triangWindow(M: number): number[] {
  if (M === 1) return [1];
  const half = Math.floor((M + 1) / 2);
  const out = new Array<number>(M);
  if (M % 2 === 1) {
    for (let i = 0; i < half; i++) out[i] = (2 * (i + 1)) / (M + 1);
    for (let i = half; i < M; i++) out[i] = out[M - 1 - i];
  } else {
    for (let i = 0; i < half; i++) out[i] = (2 * (i + 1) - 1) / M;
    for (let i = half; i < M; i++) out[i] = out[M - 1 - i];
  }
  return out;
}

/**
 * Evaluate a symmetric FIR window of length `numtaps` from a name, `[name, param]`
 * tuple, or explicit numeric vector.
 */
export function resolveFirWindow(fn: string, numtaps: number, window: FirWindowSpec): number[] {
  if (Array.isArray(window) || (ArrayBuffer.isView(window) && !(window instanceof DataView))) {
    if (Array.isArray(window) && typeof window[0] === 'string') {
      const wName = window[0].toLowerCase();
      const param = window.length > 1 ? Number(window[1]) : undefined;
      return resolveNamedWindow(fn, numtaps, wName, param);
    }
    const vals = Array.from(window as ArrayLike<unknown>, (v) => {
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: custom window entries must be numbers (got ${typeof v})`);
      }
      return v;
    });
    if (vals.length !== numtaps) {
      throw new RangeError(
        `${fn}: custom window length ${vals.length} must equal numtaps ${numtaps}`
      );
    }
    return vals;
  }
  if (typeof window === 'string') {
    return resolveNamedWindow(fn, numtaps, window.toLowerCase(), undefined);
  }
  throw new TypeError(`${fn}: window must be a string, [name, param] tuple, or numeric array`);
}

function resolveNamedWindow(
  fn: string,
  numtaps: number,
  rawName: string,
  param: number | undefined
): number[] {
  const aliases: Record<string, string> = {
    boxcar: 'rectangular',
    rect: 'rectangular',
    rectwin: 'rectangular',
    hanning: 'hann',
    triang: 'triang',
    triangular: 'triang',
    blackmanharris: 'blackmanharris',
    'blackman-harris': 'blackmanharris',
    gauss: 'gaussian',
  };
  const name = aliases[rawName] ?? rawName;
  if (name === 'triang') return triangWindow(numtaps);
  if (numtaps === 1) return [1];
  if (name === 'hamming') {
    const M = numtaps - 1;
    return Array.from({ length: numtaps }, (_, n) => 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / M));
  }
  if (name === 'hann') {
    const M = numtaps - 1;
    return Array.from({ length: numtaps }, (_, n) => 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / M));
  }
  if (name === 'blackman') {
    const M = numtaps - 1;
    return Array.from(
      { length: numtaps },
      (_, n) =>
        0.42 - 0.5 * Math.cos((2 * Math.PI * n) / M) + 0.08 * Math.cos((4 * Math.PI * n) / M)
    );
  }
  if (name === 'bartlett') {
    const M = numtaps - 1;
    return Array.from({ length: numtaps }, (_, n) => 1 - Math.abs((2 * n) / M - 1));
  }
  if (name === 'rectangular') return new Array<number>(numtaps).fill(1);
  if (KNOWN_WINDOWS.has(name)) {
    return getWindow(
      name as ExtraWindowName | 'hamming' | 'hann' | 'blackman' | 'bartlett' | 'rectangular',
      numtaps,
      param
    );
  }
  throw new RangeError(`${fn}: unknown window '${rawName}'`);
}

/** Options for {@link firwin}, matching `scipy.signal.firwin`. */
export interface FirwinOptions {
  /** Approximate width of transition region (uses Kaiser window when given). */
  width?: number;
  /** Window name, `[name, param]` tuple, or explicit length-`numtaps` array (default `'hamming'`). */
  window?: FirWindowSpec;
  /** Whether DC is in the passband: boolean or `'lowpass' | 'highpass' | 'bandpass' | 'bandstop'` (default `true`). */
  pass_zero?: boolean | 'lowpass' | 'highpass' | 'bandpass' | 'bandstop';
  /** CamelCase alias for `pass_zero`. */
  passZero?: boolean | 'lowpass' | 'highpass' | 'bandpass' | 'bandstop';
  /** Scale taps so frequency response is unity at the center of the first passband (default `true`). */
  scale?: boolean;
  /** Sampling frequency of the signal (default `2`, so Nyquist = `1`). */
  fs?: number;
}

/**
 * FIR filter design by the window method, matching `scipy.signal.firwin`.
 *
 * Supports scalar or multiband `cutoff` arrays, arbitrary windows (name, `[name, param]`,
 * or numeric array), Kaiser `width`, `pass_zero` (`boolean` or band-type string),
 * `scale`, and `fs`. The 2-argument call `firwin(numtaps, cutoff)` designs a Hamming
 * lowpass filter with unit DC gain (identical to previous MathTS versions).
 *
 * @param numtaps - Length of the FIR filter (number of taps, integer >= 1)
 * @param cutoff - Cutoff frequency or strictly increasing array of band-edge frequencies in `(0, fs/2)`
 * @param opts - Optional `{ width?, window?, pass_zero?, passZero?, scale?, fs? }`
 * @returns Array of `numtaps` FIR filter coefficients
 */
export function firwin(
  numtaps: number,
  cutoff: number | readonly number[],
  opts?: FirwinOptions
): number[] {
  if (typeof numtaps !== 'number') {
    throw new TypeError(`firwin: numtaps must be a positive integer (got ${typeof numtaps})`);
  }
  if (!Number.isInteger(numtaps) || numtaps < 1) {
    throw new RangeError('firwin: numtaps must be an integer >= 1');
  }
  assertAllocSize('firwin', [numtaps]);

  const fs = opts?.fs ?? 2;
  if (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0)) {
    throw new RangeError(`firwin: fs must be a positive finite number (got ${fs})`);
  }
  const nyq = fs / 2;

  let cutoffArr: number[];
  if (typeof cutoff === 'number') {
    cutoffArr = [cutoff / nyq];
  } else if (
    Array.isArray(cutoff) ||
    (ArrayBuffer.isView(cutoff) && !(cutoff instanceof DataView))
  ) {
    cutoffArr = Array.from(cutoff as ArrayLike<unknown>, (v) => {
      if (typeof v !== 'number') {
        throw new TypeError(`firwin: cutoff entries must be numbers (got ${typeof v})`);
      }
      return v / nyq;
    });
  } else {
    throw new TypeError(`firwin: cutoff must be a number or numeric array (got ${typeof cutoff})`);
  }

  if (cutoffArr.length === 0) {
    throw new RangeError('firwin: at least one cutoff frequency is required');
  }
  for (let i = 0; i < cutoffArr.length; i++) {
    if (!Number.isFinite(cutoffArr[i]) || !(cutoffArr[i] > 0 && cutoffArr[i] < 1)) {
      throw new RangeError(
        `firwin: cutoff frequency must lie strictly between 0 and Nyquist (${nyq})`
      );
    }
    if (i > 0 && !(cutoffArr[i] > cutoffArr[i - 1])) {
      throw new RangeError('firwin: cutoff frequencies must be strictly increasing');
    }
  }

  const rawPassZero = opts?.pass_zero !== undefined ? opts.pass_zero : (opts?.passZero ?? true);
  let passZero: boolean;
  if (typeof rawPassZero === 'boolean') {
    passZero = rawPassZero;
  } else if (rawPassZero === 'lowpass' || rawPassZero === 'bandstop') {
    if (rawPassZero === 'lowpass' && cutoffArr.length !== 1) {
      throw new RangeError('firwin: pass_zero="lowpass" requires a single cutoff frequency');
    }
    if (rawPassZero === 'bandstop' && cutoffArr.length !== 2) {
      throw new RangeError('firwin: pass_zero="bandstop" requires two cutoff frequencies');
    }
    passZero = true;
  } else if (rawPassZero === 'highpass' || rawPassZero === 'bandpass') {
    if (rawPassZero === 'highpass' && cutoffArr.length !== 1) {
      throw new RangeError('firwin: pass_zero="highpass" requires a single cutoff frequency');
    }
    if (rawPassZero === 'bandpass' && cutoffArr.length !== 2) {
      throw new RangeError('firwin: pass_zero="bandpass" requires two cutoff frequencies');
    }
    passZero = false;
  } else {
    throw new TypeError(`firwin: invalid pass_zero value ${JSON.stringify(rawPassZero)}`);
  }

  const passNyquist = Boolean(cutoffArr.length & 1) !== passZero;
  if (passNyquist && numtaps % 2 === 0) {
    throw new RangeError(
      'firwin: a filter with an even number of coefficients must have zero response at the Nyquist frequency'
    );
  }

  // Build passband edge pairs [left, right] in normalized [0, 1].
  const edges: number[] = [];
  if (passZero) edges.push(0);
  edges.push(...cutoffArr);
  if (passNyquist) edges.push(1);

  // Resolve window: width selects Kaiser window unless custom window provided.
  let win: number[];
  if (opts?.width !== undefined) {
    if (typeof opts.width !== 'number' || !Number.isFinite(opts.width) || !(opts.width > 0)) {
      throw new RangeError(`firwin: width must be a positive finite number (got ${opts.width})`);
    }
    const atten = kaiserAtten(numtaps, opts.width / nyq);
    const beta = kaiserBeta(atten);
    win = kaiserWindow(numtaps, beta);
  } else {
    win = resolveFirWindow('firwin', numtaps, opts?.window ?? 'hamming');
  }

  const alpha = 0.5 * (numtaps - 1);
  const h = new Array<number>(numtaps).fill(0);
  for (let b = 0; b < edges.length; b += 2) {
    const left = edges[b];
    const right = edges[b + 1];
    for (let n = 0; n < numtaps; n++) {
      const m = n - alpha;
      h[n] += right * sincScalar(right * m) - left * sincScalar(left * m);
    }
  }
  for (let n = 0; n < numtaps; n++) h[n] *= win[n];

  const scale = opts?.scale ?? true;
  if (scale) {
    const left = edges[0];
    const right = edges[1];
    let scaleFreq: number;
    if (left === 0) scaleFreq = 0;
    else if (right === 1) scaleFreq = 1;
    else scaleFreq = 0.5 * (left + right);
    let s = 0;
    for (let n = 0; n < numtaps; n++) {
      s += h[n] * Math.cos(Math.PI * (n - alpha) * scaleFreq);
    }
    if (Math.abs(s) < 1e-12) {
      throw new RangeError('firwin: degenerate design — response at scaling frequency is ~0');
    }
    for (let n = 0; n < numtaps; n++) h[n] /= s;
  }

  return h;
}

// ---------------------------------------------------------------------------
// Direct-form II transposed filtering (`lfilter`, `filtic`)
// ---------------------------------------------------------------------------

/** Normalize `(b, a)` by `a[0]` and zero-pad both to length `n = max(len a, len b)`. */
export function padCoeffs(b: number[], a: number[]): { b: number[]; a: number[]; n: number } {
  const n = Math.max(a.length, b.length);
  const invA0 = 1 / a[0];
  const bn = new Array<number>(n);
  const an = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    bn[i] = (i < b.length ? b[i] : 0) * invA0;
    an[i] = (i < a.length ? a[i] : 0) * invA0;
  }
  return { b: bn, a: an, n };
}

/**
 * Direct-form II transposed filter with optional initial state `zi` (length `n - 1`).
 * Returns the output and the final state — the building block for `lfilter`/`filtfilt`.
 */
export function lfilterState(
  b: number[],
  a: number[],
  x: number[],
  zi?: number[]
): { y: number[]; zf: number[] } {
  const { b: bb, a: aa, n } = padCoeffs(b, a);
  const xLen = x.length;
  const y = new Array<number>(xLen);
  if (n <= 1) {
    const b0 = bb[0];
    for (let m = 0; m < xLen; m++) y[m] = b0 * x[m];
    return { y, zf: [] };
  }
  const order = n - 1;
  const z = new Float64Array(order);
  if (zi) {
    for (let i = 0; i < order; i++) z[i] = zi[i];
  }
  const b0 = bb[0];
  const last = order - 1;
  const bLast = bb[order];
  const aLast = aa[order];
  for (let m = 0; m < xLen; m++) {
    const xm = x[m];
    const ym = b0 * xm + z[0];
    for (let i = 0; i < last; i++) z[i] = bb[i + 1] * xm + z[i + 1] - aa[i + 1] * ym;
    z[last] = bLast * xm - aLast * ym;
    y[m] = ym;
  }
  return { y, zf: Array.from(z) };
}

/**
 * Compute initial conditions for {@link lfilter} (direct-form II transposed) given
 * past outputs `y` and optional past inputs `x`, matching MATLAB `filtic` and
 * `scipy.signal.lfiltic`.
 *
 * Past samples are ordered most-recent first: `y = [y[-1], y[-2], ...]`,
 * `x = [x[-1], x[-2], ...]`.
 *
 * @param b - Numerator filter coefficients
 * @param a - Denominator filter coefficients (`a[0] !== 0`)
 * @param y - Past output samples `[y[-1], y[-2], ...]`
 * @param x - Optional past input samples `[x[-1], x[-2], ...]` (defaults to zeros)
 * @returns Initial delay state `zi` of length `max(a.length, b.length) - 1`
 */
export function filtic(b: Vec, a: Vec, y: Vec, x?: Vec): number[] {
  const bb = numberVector('filtic', b);
  const aa = numberVector('filtic', a);
  const yy = numberVector('filtic', y);
  const xx = x === undefined ? [] : numberVector('filtic', x);
  if (aa.length === 0 || aa[0] === 0) {
    throw new RangeError('filtic: denominator a must be non-empty with a[0] !== 0');
  }
  const a0 = aa[0];
  const bn = bb.map((v) => v / a0);
  const an = aa.map((v) => v / a0);
  const N = an.length - 1;
  const M = bn.length - 1;
  const K = Math.max(N, M);
  const zi = new Array<number>(K).fill(0);

  for (let m = K - 1; m >= 0; m--) {
    let sum = 0;
    for (let k = 0; k < M - m; k++) {
      if (k < xx.length) sum += bn[m + 1 + k] * xx[k];
    }
    for (let k = 0; k < N - m; k++) {
      if (k < yy.length) sum -= an[m + 1 + k] * yy[k];
    }
    zi[m] = sum;
  }
  return zi;
}

/**
 * SciPy name of {@link filtic}: initial conditions for {@link lfilter} from past outputs `y` and
 * past inputs `x`, most recent first (`scipy.signal.lfiltic(b, a, y, x=None)`).
 *
 * This is not {@link lfilterZi}, which gives the steady state of a unit step.
 */
export const lfiltic = filtic;

/** Result of {@link lfilter} when initial filter state `zi` is supplied. */
export interface LfilterStateResult {
  /** Filtered output samples. */
  y: number[];
  /** Final filter delay state of length `max(a.length, b.length) - 1`. */
  zf: number[];
}

/** Options object form for the fourth argument of {@link lfilter}. */
export interface LfilterOptions {
  /** Initial filter delay state of length `max(a.length, b.length) - 1` along `axis`. */
  zi?: FilterInput | readonly unknown[];
  /** Axis along which to filter N-D arrays (default `-1`, last axis). */
  axis?: number;
}

function lfilterExtractVec(input: FilterInput): Vec {
  return matrixVector(input) ? (vectorMatrixEntries('lfilter', input) as number[]) : input;
}

function isNestedNumericArray(x: unknown): boolean {
  return Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
}

function lfilterND(bb: number[], aa: number[], x: unknown, axis: number, ziRaw?: unknown): unknown {
  const buf = unwrapRealND('lfilter', x);
  const ndim = buf.shape.length;
  const ax = normalizeSignalAxis('lfilter', axis, ndim);
  const len = buf.shape[ax];
  const { outer, inner } = axisStrides(buf.shape, ax);
  const stateLen = Math.max(aa.length, bb.length) - 1;

  let ziBuf: ReturnType<typeof unwrapRealND> | undefined;
  if (ziRaw !== undefined) {
    ziBuf = unwrapRealND('lfilter', ziRaw);
    const expectedShape = buf.shape.slice();
    expectedShape[ax] = stateLen;
    if (ziBuf.shape.length !== ndim || ziBuf.shape.some((d, idx) => d !== expectedShape[idx])) {
      throw new RangeError(
        `lfilter: zi shape [${ziBuf.shape.join(', ')}] must match [${expectedShape.join(', ')}]`
      );
    }
  }

  const outData = new Float64Array(buf.data.length);
  const zfShape = buf.shape.slice();
  zfShape[ax] = stateLen;
  const zfData = ziBuf ? new Float64Array(shapeSize(zfShape)) : undefined;

  const lane = new Array<number>(len);
  const laneZi = ziBuf ? new Array<number>(stateLen) : undefined;
  for (let o = 0; o < outer; o++) {
    for (let i = 0; i < inner; i++) {
      for (let k = 0; k < len; k++) {
        lane[k] = buf.data[o * len * inner + k * inner + i];
      }
      if (ziBuf && laneZi) {
        for (let k = 0; k < stateLen; k++) {
          laneZi[k] = ziBuf.data[o * stateLen * inner + k * inner + i];
        }
      }
      const { y, zf } = lfilterState(bb, aa, lane, laneZi);
      for (let k = 0; k < len; k++) {
        outData[o * len * inner + k * inner + i] = y[k];
      }
      if (zfData) {
        for (let k = 0; k < stateLen; k++) {
          zfData[o * stateLen * inner + k * inner + i] = zf[k];
        }
      }
    }
  }

  const yNested = reshapeToNested(outData, buf.shape);
  if (zfData) {
    return { y: yNested, zf: reshapeToNested(zfData, zfShape) };
  }
  return yNested;
}

function lfilterRun(
  b: FilterInput,
  a: FilterInput,
  x: FilterInput | readonly unknown[],
  ziOrOpts?: FilterInput | LfilterOptions
): unknown {
  const bb = numberVector('lfilter', lfilterExtractVec(b));
  const aa = numberVector('lfilter', lfilterExtractVec(a));
  if (aa.length === 0 || aa[0] === 0) {
    throw new RangeError('lfilter: denominator a must be non-empty with a[0] !== 0');
  }

  const isOpts =
    typeof ziOrOpts === 'object' &&
    ziOrOpts !== null &&
    !Array.isArray(ziOrOpts) &&
    !ArrayBuffer.isView(ziOrOpts) &&
    !matrixVector(ziOrOpts) &&
    ('zi' in ziOrOpts || 'axis' in ziOrOpts);

  const axis = isOpts ? (ziOrOpts as LfilterOptions).axis : undefined;
  const ziInput = isOpts ? (ziOrOpts as LfilterOptions).zi : ziOrOpts;

  // N-D nested array or explicit axis path.
  if (isNestedNumericArray(x) || (axis !== undefined && !matrixVector(x))) {
    return lfilterND(bb, aa, x, axis ?? -1, ziInput);
  }

  const xx = numberVector('lfilter', lfilterExtractVec(x as FilterInput));
  if (ziInput === undefined) {
    const y = lfilterState(bb, aa, xx).y;
    return matrixVector(x) ? vectorResult(x, y) : y;
  }

  const ziVec = numberVector('lfilter', lfilterExtractVec(ziInput as FilterInput));
  const expectedLen = Math.max(aa.length, bb.length) - 1;
  if (ziVec.length !== expectedLen) {
    throw new RangeError(
      `lfilter: zi must have length max(len(a), len(b)) - 1 = ${expectedLen} (got ${ziVec.length})`
    );
  }
  const { y, zf } = lfilterState(bb, aa, xx, ziVec);
  return matrixVector(x) ? { y: vectorResult(x, y), zf } : { y, zf };
}

/**
 * Apply an IIR/FIR filter with coefficients `b` (numerator), `a` (denominator) to
 * `x` (direct form II transposed). `a[0]` normalizes. Matches `scipy.signal.lfilter`.
 *
 * When the optional 4th argument `zi` (or `{ zi, axis? }`) is provided, returns `{ y, zf }`
 * with the final filter state `zf` for streaming continuity. Supports N-D nested arrays
 * along any `axis` (default `-1`).
 *
 * @param b - Numerator filter coefficients
 * @param a - Denominator filter coefficients (`a[0] !== 0`)
 * @param x - Input signal (1-D vector, Matrix, or N-D nested array)
 * @param ziOrOpts - Optional initial state `zi` or `{ zi?, axis? }`
 * @returns Filtered signal `y`, or `{ y, zf }` when `zi` is supplied
 */
export const lfilter = /* @__PURE__ */ mathTyped('lfilter', {
  'any, any, any': lfilterRun,
  'any, any, any, any': lfilterRun,
}) as {
  (b: FilterInput, a: FilterInput, x: Vec): number[];
  (b: FilterInput, a: FilterInput, x: VectorMatrix): OutputMatrix;
  (b: FilterInput, a: FilterInput, x: number[][], opts?: { axis?: number }): number[][];
  (
    b: FilterInput,
    a: FilterInput,
    x: Vec,
    zi: FilterInput | { zi: FilterInput; axis?: number }
  ): LfilterStateResult;
  (b: FilterInput, a: FilterInput, x: Vec, opts: { zi?: undefined; axis?: number }): number[];
  (
    b: FilterInput,
    a: FilterInput,
    x: VectorMatrix,
    zi: FilterInput | LfilterOptions
  ): { y: OutputMatrix; zf: number[] };
  (b: FilterInput, a: FilterInput, x: unknown, ziOrOpts?: unknown): unknown;
};

// ---------------------------------------------------------------------------
// Butterworth analog prototype & filter design
// ---------------------------------------------------------------------------

/**
 * Digital IIR filter design pipeline shared by butter/cheby1/cheby2/ellip
 * (backward-compatible helper returning `{ b, a }`).
 */
export function analogToDigital(
  proto: AnalogProto,
  Wn: number | readonly number[],
  btype: FilterBtype
): BaFilter {
  return designFromAnalogProto('iir', proto, Wn, {
    btype: normalizeBtype(btype),
    analog: false,
    output: 'ba',
  }) as BaFilter;
}

/**
 * Analog lowpass Butterworth filter prototype of order `N` (normalized cutoff 1 rad/s),
 * matching `scipy.signal.buttap(N)` and MATLAB `buttap(N)`.
 *
 * @param N - Filter order (non-negative integer)
 * @returns `{ z, p, k }` with `z = []`, `N` unit-circle left-half-plane poles, and `k = 1`
 */
export function buttap(N: number): ZpkFilter {
  if (typeof N !== 'number') {
    throw new TypeError(`buttap: order N must be a non-negative integer (got ${typeof N})`);
  }
  if (!Number.isInteger(N) || N < 0) {
    throw new RangeError('buttap: order N must be a non-negative integer');
  }
  assertLoopOrder('buttap', 'N', N, 1000);
  const p: Complex[] = [];
  for (let k = 0; k < N; k++) {
    const m = -N + 1 + 2 * k;
    const theta = (Math.PI * m) / (2 * N);
    p.push(new Complex(-Math.cos(theta), -Math.sin(theta)));
  }
  return { z: [], p, k: 1 };
}

/**
 * Butterworth digital and analog IIR filter design, matching `scipy.signal.butter`
 * and MATLAB `butter`.
 *
 * Supports `btype` (`'low'`, `'high'`, `'bandpass'`, `'bandstop'` and aliases),
 * `analog` (`true` or MATLAB `'s'`), `output` (`'ba'` | `'zpk'` | `'sos'`), and `fs`.
 *
 * @param N - Filter order (positive integer)
 * @param Wn - Critical frequency (scalar) or `[low, high]` band edges
 * @param btypeOrOpts - Optional band type string, `'s'`, or `{ btype?, analog?, output?, fs? }`
 * @param optsOrDomain - Optional `{ analog?, output?, fs? }` or MATLAB `'s'`/`'z'` flag
 * @returns `{ b, a }` (default), `{ z, p, k }` (`output: 'zpk'`), or `number[][]` (`output: 'sos'`)
 */
export function butter(
  N: number,
  Wn: number | readonly number[],
  btype?: FilterBtype | string,
  opts?: (Omit<IirDesignOptions, 'output'> & { output?: 'ba' }) | 's' | 'z'
): BaFilter;
export function butter(
  N: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output?: 'ba' }
): BaFilter;
export function butter(
  N: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function butter(
  N: number,
  Wn: number | readonly number[],
  btype: FilterBtype | string,
  opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function butter(
  N: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }
): number[][];
export function butter(
  N: number,
  Wn: number | readonly number[],
  btype: FilterBtype | string,
  opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }
): number[][];
export function butter(
  N: number,
  Wn: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | IirDesignOptions,
  optsOrDomain?: IirDesignOptions | 's' | 'z'
): IirDesignResult;
export function butter(
  N: number,
  Wn: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | IirDesignOptions,
  optsOrDomain?: IirDesignOptions | 's' | 'z'
): IirDesignResult {
  validateIirOrder('butter', N);
  const resolved = parseIirDesignArgs('butter', btypeOrOpts, optsOrDomain);
  return designFromAnalogProto('butter', buttap(N), Wn, resolved);
}
