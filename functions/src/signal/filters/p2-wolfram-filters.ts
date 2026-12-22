/**
 * Mathematica / Wolfram Language filter models, kernels, wavelet banks, and
 * 1-D/2-D array filters (`#1697` / SIG-2-p2 — 13 rows):
 *
 * `BiquadraticFilterModel`, `KaiserBesselWindow`, `DifferentiatorFilter`,
 * `HilbertFilter`, `EquirippleFilterKernel`, `FrequencySamplingFilterKernel`,
 * `WaveletFilterCoefficients`, `MaxFilter`, `MinFilter`, `EntropyFilter`,
 * `KuwaharaFilter`, `CornerFilter`, `RidgeFilter`.
 *
 * Pure leaf module; does not import from domain barrels or `factories/`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { lfilter } from './filter-design.js';
import { remez } from './fir-smoothing.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import type { P2RealVec } from './p2-zpk-transforms.js';

/** Biquad filter type for {@link BiquadraticFilterModel}. */
export type BiquadModelType =
  'lowpass' | 'highpass' | 'bandpass' | 'notch' | 'allpass' | 'peaking' | 'lowshelf' | 'highshelf';

/** Configuration options for {@link BiquadraticFilterModel}. */
export interface BiquadraticFilterModelOptions {
  /** Filter response shape (default `'lowpass'`). */
  type?: BiquadModelType;
  /** Center/cutoff angular frequency `ω₀ > 0` (rad/s analog, or Hz when `fs` is provided). */
  w0?: number;
  /** Quality factor `Q > 0` (default `1 / Math.SQRT2`). */
  q?: number;
  /** Gain in dB for `'peaking'`, `'lowshelf'`, or `'highshelf'` (default `0`). */
  gainDb?: number;
  /** Explicit numerator coefficients `[b2, b1, b0]` (overrides parametric `type`). */
  b?: P2RealVec;
  /** Explicit denominator coefficients `[a2, a1, a0]` (overrides parametric `type`). */
  a?: P2RealVec;
  /** Optional sampling frequency `fs > 0` to discretize via bilinear transform. */
  fs?: number;
}

/** Biquadratic filter model object returned by {@link BiquadraticFilterModel}. */
export interface BiquadraticFilterModelObject {
  /** Discriminator tag. */
  readonly kind: 'BiquadraticFilterModel';
  /** Response type tag (or `'custom'`). */
  readonly type: BiquadModelType | 'custom';
  /** Numerator polynomial coefficients (highest power first). */
  readonly b: number[];
  /** Denominator polynomial coefficients (highest power first). */
  readonly a: number[];
  /** Domain (`'analog'` when `fs` omitted, `'digital'` when `fs` provided). */
  readonly domain: 'analog' | 'digital';
  /** Sampling frequency (undefined for analog models). */
  readonly fs: number | undefined;
  /** Evaluate frequency response `H(jω)` (analog) or `H(e^{jω})` (digital). */
  evaluate(w: number | P2RealVec): Complex | Complex[];
  /** Apply digital filter via `lfilter` (bilinear-discretizes analog models if `fs` passed). */
  filter(x: P2RealVec, fs?: number): number[];
}

/** Options for {@link DifferentiatorFilter} and {@link HilbertFilter}. */
export interface FirKernelFilterOptions {
  /** Cutoff angular frequency in `(0, π]` (default `Math.PI`). */
  wc?: number;
  /** Odd FIR kernel length `>= 3` (default `15`). */
  length?: number;
  /** Window type: `'hamming'` (default), `'hann'`, `'blackman'`, or `'rectangular'`. */
  window?: 'hamming' | 'hann' | 'blackman' | 'rectangular';
}

/** Options for {@link EquirippleFilterKernel}. */
export interface EquirippleKernelOptions {
  /** Per-band error weights (length `bands.length / 2`). */
  weights?: P2RealVec;
  /** Sampling frequency (default `2`, so bands are normalized in `[0, 1]`). */
  fs?: number;
  /** Filter symmetry type: `'bandpass'` (default), `'differentiator'`, or `'hilbert'`. */
  type?: 'bandpass' | 'differentiator' | 'hilbert';
}

/** Supported wavelet family identifiers for {@link WaveletFilterCoefficients}. */
export type WaveletFamilyName =
  | 'haar'
  | 'db1'
  | 'db2'
  | 'db3'
  | 'db4'
  | 'db5'
  | 'db6'
  | 'sym2'
  | 'sym3'
  | 'sym4'
  | 'coif1'
  | 'coif2'
  | 'bior1.3'
  | 'bior2.2';

/** Filter bank coefficients returned by {@link WaveletFilterCoefficients}. */
export interface WaveletFilterBank {
  /** Normalized family name. */
  readonly family: string;
  /** Decomposition lowpass (scaling) filter `h`. */
  readonly lowpass: number[];
  /** Decomposition highpass (wavelet) filter `g`. */
  readonly highpass: number[];
  /** Reconstruction lowpass filter `h̃`. */
  readonly recLowpass: number[];
  /** Reconstruction highpass filter `g̃`. */
  readonly recHighpass: number[];
}

/** Options for {@link EntropyFilter}. */
export interface EntropyFilterOptions {
  /** Logarithm base for Shannon entropy (default `2` bits). */
  base?: number;
  /** Optional quantization bin count for continuous floating-point data. */
  bins?: number;
}

/** Options for {@link CornerFilter}. */
export interface CornerFilterOptions {
  /** Gaussian integration scale `σ > 0` (default `1.0`). */
  sigma?: number;
  /** Harris sensitivity parameter `k` (default `0.04`). */
  k?: number;
}

/** Options for {@link RidgeFilter}. */
export interface RidgeFilterOptions {
  /** Scale or list of Gaussian scales `σ > 0` (default `[1.0, 2.0]`). */
  sigma?: number | readonly number[];
  /** Detect `'bright'` (default), `'dark'`, or `'both'` ridge polarities. */
  polarity?: 'bright' | 'dark' | 'both';
}

// ---------------------------------------------------------------------------
// Internal helpers (zero casts)
// ---------------------------------------------------------------------------

function toVec1D(x: unknown, fn: string, label: string): number[] {
  if (x instanceof Float64Array) {
    const out = Array.from(x);
    if (out.some((v) => !Number.isFinite(v))) {
      throw new RangeError(`${fn}: ${label} must contain finite numbers`);
    }
    return out;
  }
  if (!Array.isArray(x)) {
    throw new TypeError(`${fn}: ${label} must be a numeric array`);
  }
  const out = new Array<number>(x.length);
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${label} elements must be numbers`);
    if (!Number.isFinite(v)) throw new RangeError(`${fn}: ${label} elements must be finite`);
    out[i] = v;
  }
  return out;
}

function isVec1D(x: unknown): x is readonly number[] | Float64Array {
  return (
    x instanceof Float64Array || (Array.isArray(x) && (x.length === 0 || typeof x[0] === 'number'))
  );
}

function toMat2D(x: unknown, fn: string, label: string): number[][] {
  if (!Array.isArray(x)) throw new TypeError(`${fn}: ${label} must be a 2-D numeric array`);
  if (x.length === 0) throw new RangeError(`${fn}: ${label} must not be empty`);
  const first = toVec1D(x[0], fn, `${label}[0]`);
  if (first.length === 0) throw new RangeError(`${fn}: ${label} rows must not be empty`);
  const cols = first.length;
  const out: number[][] = new Array(x.length);
  out[0] = first;
  for (let r = 1; r < x.length; r++) {
    const row = toVec1D(x[r], fn, `${label}[${r}]`);
    if (row.length !== cols) {
      throw new RangeError(`${fn}: ${label} rows must all have length ${cols}`);
    }
    out[r] = row;
  }
  return out;
}

/** Modified Bessel function I0(x) accurate to < 1e-15 across all real x. */
function besselI0(xIn: number): number {
  const ax = Math.abs(xIn);
  if (ax === 0) return 1;
  if (ax <= 24) {
    const t = 0.25 * ax * ax;
    let sum = 1;
    let term = 1;
    for (let k = 1; k <= 80; k++) {
      term *= t / (k * k);
      sum += term;
      if (term <= sum * 1e-16) break;
    }
    return sum;
  }
  // Asymptotic expansion for large |x| > 24: accuracy < 1e-16
  const inv8x = 1 / (8 * ax);
  let sum = 1;
  let term = 1;
  for (let k = 1; k <= 20; k++) {
    const m = 2 * k - 1;
    term *= (m * m * inv8x) / k;
    sum += term;
    if (Math.abs(term) <= Math.abs(sum) * 1e-16) break;
  }
  return (Math.exp(ax) / Math.sqrt(2 * Math.PI * ax)) * sum;
}

function makeWindow1D(n: number, name: 'hamming' | 'hann' | 'blackman' | 'rectangular'): number[] {
  if (n <= 1 || name === 'rectangular') return new Array<number>(n).fill(1);
  const out = new Array<number>(n);
  const d = n - 1;
  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * i) / d;
    if (name === 'hann') out[i] = 0.5 - 0.5 * Math.cos(t);
    else if (name === 'blackman') out[i] = 0.42 - 0.5 * Math.cos(t) + 0.08 * Math.cos(2 * t);
    else out[i] = 0.54 - 0.46 * Math.cos(t);
  }
  return out;
}

function reflectIdx(i: number, len: number): number {
  if (i >= 0 && i < len) return i;
  if (len <= 1) return 0;
  const period = 2 * len;
  let m = i % period;
  if (m < 0) m += period;
  return m < len ? m : period - 1 - m;
}

function convolve1DSameReflect(x: readonly number[], h: readonly number[]): number[] {
  const n = x.length;
  const L = h.length;
  const half = (L - 1) >> 1;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let k = 0; k < L; k++) {
      // Standard convolution sum_k h[k] x[i - (k - half)]
      const src = reflectIdx(i - (k - half), n);
      acc += h[k] * x[src];
    }
    out[i] = acc;
  }
  return out;
}

function cDivLocal(a: Complex, b: Complex): Complex {
  const d = b.re * b.re + b.im * b.im;
  if (d === 0) throw new RangeError('division by zero in frequency evaluation');
  return new Complex((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}

/** Exact bilinear discretization of a 2nd-order analog biquad `(b, a)` at rate `fs`. */
function bilinearBiquad(
  b: readonly number[],
  a: readonly number[],
  fs: number
): { b: number[]; a: number[] } {
  const c = 2 * fs;
  const c2 = c * c;
  const [b2, b1, b0] = [b[0] ?? 0, b[1] ?? 0, b[2] ?? 0];
  const [a2, a1, a0] = [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0];
  const d0 = a2 * c2 + a1 * c + a0;
  if (Math.abs(d0) < 1e-30) {
    throw new RangeError('BiquadraticFilterModel: singular bilinear denominator');
  }
  const bz = [
    (b2 * c2 + b1 * c + b0) / d0,
    (2 * b0 - 2 * b2 * c2) / d0,
    (b2 * c2 - b1 * c + b0) / d0,
  ];
  const az = [1, (2 * a0 - 2 * a2 * c2) / d0, (a2 * c2 - a1 * c + a0) / d0];
  return { b: bz, a: az };
}

// ===========================================================================
// Row 5: BiquadraticFilterModel (Wolfram: BiquadraticFilterModel)
// ===========================================================================

/**
 * Construct a continuous- or discrete-time biquadratic transfer function model
 * (`Wolfram: BiquadraticFilterModel`).
 *
 * Accepts either a parametric configuration `{ type, w0, q, gainDb, fs }` (or
 * positional `(type, w0, q, opts)`) or explicit coefficients `{ b, a, fs }`.
 */
export function BiquadraticFilterModel(
  specOrType?: BiquadraticFilterModelOptions | BiquadModelType,
  w0Arg?: number,
  qArg?: number,
  optsArg?: BiquadraticFilterModelOptions
): BiquadraticFilterModelObject {
  let cfg: BiquadraticFilterModelOptions;
  if (specOrType === undefined) {
    cfg = {};
  } else if (typeof specOrType === 'string') {
    cfg = { ...(optsArg ?? {}), type: specOrType, w0: w0Arg ?? optsArg?.w0, q: qArg ?? optsArg?.q };
  } else if (typeof specOrType === 'object' && specOrType !== null) {
    cfg = specOrType;
  } else {
    throw new TypeError('BiquadraticFilterModel: expected options object or filter type string');
  }

  let bAnalog: number[];
  let aAnalog: number[];
  let modelType: BiquadModelType | 'custom' = cfg.type ?? 'lowpass';

  if (cfg.b !== undefined && cfg.a !== undefined) {
    bAnalog = toVec1D(cfg.b, 'BiquadraticFilterModel', 'b');
    aAnalog = toVec1D(cfg.a, 'BiquadraticFilterModel', 'a');
    if (bAnalog.length === 0 || aAnalog.length === 0 || aAnalog[0] === 0) {
      throw new RangeError('BiquadraticFilterModel: b and a must be non-empty with a[0] !== 0');
    }
    modelType = 'custom';
  } else {
    const w0 = cfg.w0 ?? 1.0;
    const q = cfg.q ?? Math.SQRT1_2;
    const gainDb = cfg.gainDb ?? 0;
    if (typeof w0 !== 'number' || !Number.isFinite(w0) || w0 <= 0) {
      throw new RangeError('BiquadraticFilterModel: w0 must be finite and > 0');
    }
    if (typeof q !== 'number' || !Number.isFinite(q) || q <= 0) {
      throw new RangeError('BiquadraticFilterModel: q must be finite and > 0');
    }
    if (typeof gainDb !== 'number' || !Number.isFinite(gainDb)) {
      throw new RangeError('BiquadraticFilterModel: gainDb must be finite');
    }
    const w02 = w0 * w0;
    const A = 10 ** (gainDb / 40);
    aAnalog = [1, w0 / q, w02];
    switch (modelType) {
      case 'lowpass':
        bAnalog = [0, 0, w02];
        break;
      case 'highpass':
        bAnalog = [1, 0, 0];
        break;
      case 'bandpass':
        bAnalog = [0, w0 / q, 0];
        break;
      case 'notch':
        bAnalog = [1, 0, w02];
        break;
      case 'allpass':
        bAnalog = [1, -w0 / q, w02];
        break;
      case 'peaking':
        bAnalog = [1, (w0 * A) / q, w02];
        aAnalog = [1, w0 / (q * A), w02];
        break;
      case 'lowshelf': {
        const sqA = Math.sqrt(A);
        bAnalog = [A, (A * sqA * w0) / q, A * A * w02];
        aAnalog = [A, (sqA * w0) / q, w02];
        break;
      }
      case 'highshelf': {
        const sqA = Math.sqrt(A);
        bAnalog = [A * A, (A * sqA * w0) / q, A * w02];
        aAnalog = [1, (sqA * w0) / q, A * w02];
        break;
      }
      default:
        throw new RangeError(`BiquadraticFilterModel: unknown type "${String(modelType)}"`);
    }
  }

  const fs = cfg.fs;
  let bOut = bAnalog;
  let aOut = aAnalog;
  let domain: 'analog' | 'digital' = 'analog';
  if (fs !== undefined) {
    if (typeof fs !== 'number' || !Number.isFinite(fs) || fs <= 0) {
      throw new RangeError('BiquadraticFilterModel: fs must be finite and > 0');
    }
    if (bAnalog.length === 3 && aAnalog.length === 3) {
      const dig = bilinearBiquad(bAnalog, aAnalog, fs);
      bOut = dig.b;
      aOut = dig.a;
      domain = 'digital';
    } else {
      domain = 'digital';
    }
  }

  const evalSingle = (omega: number): Complex => {
    if (domain === 'analog') {
      // Evaluate sum b[k] (j omega)^(deg - k) / sum a[k] (j omega)^(deg - k)
      const evalPolyJw = (p: readonly number[]): Complex => {
        let acc = new Complex(0, 0);
        for (let i = 0; i < p.length; i++) {
          // acc = acc * (j*omega) + p[i]
          acc = new Complex(-acc.im * omega + p[i], acc.re * omega);
        }
        return acc;
      };
      return cDivLocal(evalPolyJw(bOut), evalPolyJw(aOut));
    }
    // Digital: H(e^{j omega})
    let nRe = 0;
    let nIm = 0;
    for (let k = 0; k < bOut.length; k++) {
      nRe += bOut[k] * Math.cos(-omega * k);
      nIm += bOut[k] * Math.sin(-omega * k);
    }
    let dRe = 0;
    let dIm = 0;
    for (let k = 0; k < aOut.length; k++) {
      dRe += aOut[k] * Math.cos(-omega * k);
      dIm += aOut[k] * Math.sin(-omega * k);
    }
    return cDivLocal(new Complex(nRe, nIm), new Complex(dRe, dIm));
  };

  return {
    kind: 'BiquadraticFilterModel',
    type: modelType,
    b: bOut,
    a: aOut,
    domain,
    fs,
    evaluate(w: number | P2RealVec): Complex | Complex[] {
      if (typeof w === 'number') return evalSingle(w);
      return toVec1D(w, 'BiquadraticFilterModel.evaluate', 'w').map(evalSingle);
    },
    filter(x: P2RealVec, fsOverride?: number): number[] {
      const sig = toVec1D(x, 'BiquadraticFilterModel.filter', 'x');
      if (domain === 'digital') return lfilter(bOut, aOut, sig);
      const rate = fsOverride ?? 2 * Math.PI;
      if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        throw new RangeError('BiquadraticFilterModel.filter: fs must be finite and > 0');
      }
      const dig = bilinearBiquad(bOut, aOut, rate);
      return lfilter(dig.b, dig.a, sig);
    },
  };
}

// ===========================================================================
// Row 36: KaiserBesselWindow (Wolfram: KaiserBesselWindow)
// ===========================================================================

/**
 * Evaluate the continuous Kaiser–Bessel window function on `[-1/2, 1/2]`
 * (`Wolfram: KaiserBesselWindow[x, alpha]`).
 *
 * Defined as `I₀(α √(1 − 4x²)) / I₀(α)` for `|x| <= 1/2`, and `0` outside,
 * with default shape parameter `α = 3`. Accepts either a scalar `x` or a
 * numeric array `x[]`.
 *
 * @param x - Evaluation point(s).
 * @param alpha - Non-negative shape parameter (default `3`).
 */
export function KaiserBesselWindow(x: number, alpha?: number): number;
export function KaiserBesselWindow(x: P2RealVec, alpha?: number): number[];
export function KaiserBesselWindow(x: number | P2RealVec, alpha = 3): number | number[] {
  if (typeof alpha !== 'number' || !Number.isFinite(alpha) || alpha < 0) {
    throw new RangeError('KaiserBesselWindow: alpha must be a finite non-negative number');
  }
  const denom = besselI0(alpha);
  const evalOne = (v: number): number => {
    if (!Number.isFinite(v)) throw new RangeError('KaiserBesselWindow: x must be finite');
    if (Math.abs(v) > 0.5) return 0;
    const arg = 1 - 4 * v * v;
    return besselI0(alpha * Math.sqrt(Math.max(0, arg))) / denom;
  };
  if (typeof x === 'number') return evalOne(x);
  return toVec1D(x, 'KaiserBesselWindow', 'x').map(evalOne);
}

// ===========================================================================
// Rows 16, 26: DifferentiatorFilter, HilbertFilter
// ===========================================================================

/**
 * Bandlimited linear-phase FIR differentiator filter (`Wolfram: DifferentiatorFilter`).
 *
 * Applies a windowed ideal differentiator kernel of cutoff `wc` (rad/sample,
 * default `π`) and odd length `length` (default `15`) to 1-D input `data`.
 *
 * @param data - 1-D input signal array.
 * @param wcOrOpts - Cutoff angular frequency `wc` in `(0, π]` or {@link FirKernelFilterOptions}.
 * @param lengthMaybe - Optional odd tap count when passing `(data, wc, length)`.
 */
export function DifferentiatorFilter(
  data: P2RealVec,
  wcOrOpts?: number | FirKernelFilterOptions,
  lengthMaybe?: number
): number[] {
  const sig = toVec1D(data, 'DifferentiatorFilter', 'data');
  if (sig.length === 0) return [];
  let wc = Math.PI;
  let length = 15;
  let winName: 'hamming' | 'hann' | 'blackman' | 'rectangular' = 'hamming';
  if (typeof wcOrOpts === 'number') {
    wc = wcOrOpts;
    if (lengthMaybe !== undefined) length = lengthMaybe;
  } else if (typeof wcOrOpts === 'object' && wcOrOpts !== null) {
    wc = wcOrOpts.wc ?? Math.PI;
    length = wcOrOpts.length ?? 15;
    winName = wcOrOpts.window ?? 'hamming';
  }
  if (!Number.isFinite(wc) || wc <= 0 || wc > Math.PI + 1e-12) {
    throw new RangeError('DifferentiatorFilter: wc must lie in (0, pi]');
  }
  if (!Number.isInteger(length) || length < 3 || length % 2 === 0) {
    throw new RangeError('DifferentiatorFilter: length must be an odd integer >= 3');
  }
  const half = (length - 1) >> 1;
  const win = makeWindow1D(length, winName);
  const h = new Array<number>(length);
  for (let k = 0; k < length; k++) {
    const m = k - half;
    if (m === 0) {
      h[k] = 0;
    } else {
      // Ideal differentiator impulse response (inverse DTFT of j*w on [-wc, wc]):
      // h[m] = (wc*m*cos(wc*m) - sin(wc*m)) / (pi * m^2)
      h[k] = ((wc * m * Math.cos(wc * m) - Math.sin(wc * m)) / (Math.PI * m * m)) * win[k];
    }
  }
  return convolve1DSameReflect(sig, h);
}

/**
 * Bandlimited linear-phase FIR Hilbert transformer (`Wolfram: HilbertFilter`).
 *
 * Applies a windowed Type-III ideal Hilbert kernel `h[m] = (1 − cos(ωc m)) / (π m)`
 * to 1-D input `data`, shifting positive frequencies by `-π/2`.
 *
 * @param data - 1-D input signal array.
 * @param wcOrOpts - Cutoff angular frequency `wc` in `(0, π]` or {@link FirKernelFilterOptions}.
 * @param lengthMaybe - Optional odd tap count when passing `(data, wc, length)`.
 */
export function HilbertFilter(
  data: P2RealVec,
  wcOrOpts?: number | FirKernelFilterOptions,
  lengthMaybe?: number
): number[] {
  const sig = toVec1D(data, 'HilbertFilter', 'data');
  if (sig.length === 0) return [];
  let wc = Math.PI;
  let length = 21;
  let winName: 'hamming' | 'hann' | 'blackman' | 'rectangular' = 'hamming';
  if (typeof wcOrOpts === 'number') {
    wc = wcOrOpts;
    if (lengthMaybe !== undefined) length = lengthMaybe;
  } else if (typeof wcOrOpts === 'object' && wcOrOpts !== null) {
    wc = wcOrOpts.wc ?? Math.PI;
    length = wcOrOpts.length ?? 21;
    winName = wcOrOpts.window ?? 'hamming';
  }
  if (!Number.isFinite(wc) || wc <= 0 || wc > Math.PI + 1e-12) {
    throw new RangeError('HilbertFilter: wc must lie in (0, pi]');
  }
  if (!Number.isInteger(length) || length < 3 || length % 2 === 0) {
    throw new RangeError('HilbertFilter: length must be an odd integer >= 3');
  }
  const half = (length - 1) >> 1;
  const win = makeWindow1D(length, winName);
  const h = new Array<number>(length);
  for (let k = 0; k < length; k++) {
    const m = k - half;
    h[k] = m === 0 ? 0 : ((1 - Math.cos(wc * m)) / (Math.PI * m)) * win[k];
  }
  return convolve1DSameReflect(sig, h);
}

// ===========================================================================
// Rows 18, 22: EquirippleFilterKernel, FrequencySamplingFilterKernel
// ===========================================================================

/**
 * Design an optimal Parks–McClellan equiripple linear-phase FIR filter kernel
 * (`Wolfram: EquirippleFilterKernel`).
 *
 * Delegates to MathTS's Remez exchange implementation (`remez`).
 *
 * @param bands - Monotonic band edges `[f0, f1, f2, f3, ...]` in `[0, fs/2]`.
 * @param desired - Desired gain for each band (length `bands.length / 2`).
 * @param numtaps - Number of FIR taps (`>= 3`).
 * @param opts - Optional `{ weights, fs, type }`.
 */
export function EquirippleFilterKernel(
  bands: P2RealVec,
  desired: P2RealVec,
  numtaps: number,
  opts?: EquirippleKernelOptions
): number[] {
  const b = toVec1D(bands, 'EquirippleFilterKernel', 'bands');
  const d = toVec1D(desired, 'EquirippleFilterKernel', 'desired');
  if (typeof numtaps !== 'number' || !Number.isInteger(numtaps) || numtaps < 3) {
    throw new RangeError('EquirippleFilterKernel: numtaps must be an integer >= 3');
  }
  const fs = opts?.fs ?? 2;
  if (typeof fs !== 'number' || !Number.isFinite(fs) || fs <= 0) {
    throw new RangeError('EquirippleFilterKernel: fs must be finite and > 0');
  }
  const bNorm = b.map((f) => f / fs);
  const weights = opts?.weights
    ? toVec1D(opts.weights, 'EquirippleFilterKernel', 'weights')
    : new Array<number>(d.length).fill(1);
  const filterType = opts?.type ?? 'bandpass';
  return remez(numtaps, bNorm, d, weights, filterType);
}

/**
 * Design a real linear-phase FIR filter kernel by frequency sampling
 * (`Wolfram: FrequencySamplingFilterKernel`).
 *
 * Takes either a uniform grid of desired half-band magnitude samples `amps`
 * (covering `[0, π]`) or explicit `(freqs, amps, numtaps)` normalized to `[0, 1]`
 * and returns a centered symmetric linear-phase FIR kernel of length `numtaps`.
 *
 * @param ampsOrFreqs - Uniform half-band amplitudes, or normalized frequency breakpoints in `[0, 1]`.
 * @param numtapsOrAmps - Kernel length `N` (1-array form) or breakpoint amplitudes (2-array form).
 * @param numtapsMaybe - Kernel length `N` for the `(freqs, amps, numtaps)` form.
 */
export function FrequencySamplingFilterKernel(amps: P2RealVec, numtaps?: number): number[];
export function FrequencySamplingFilterKernel(
  freqs: P2RealVec,
  amps: P2RealVec,
  numtaps: number
): number[];
export function FrequencySamplingFilterKernel(
  ampsOrFreqs: P2RealVec,
  numtapsOrAmps?: number | P2RealVec,
  numtapsMaybe?: number
): number[] {
  let N: number;
  let magAt: (wNorm: number) => number;

  if (typeof numtapsOrAmps === 'number' || numtapsOrAmps === undefined) {
    const amps = toVec1D(ampsOrFreqs, 'FrequencySamplingFilterKernel', 'amps');
    if (amps.length === 0) {
      throw new RangeError('FrequencySamplingFilterKernel: amps must not be empty');
    }
    N = numtapsOrAmps ?? 2 * amps.length - 1;
    if (!Number.isInteger(N) || N < 1) {
      throw new RangeError('FrequencySamplingFilterKernel: numtaps must be a positive integer');
    }
    magAt = (wNorm: number): number => {
      if (amps.length === 1) return amps[0];
      const pos = Math.max(0, Math.min(1, wNorm)) * (amps.length - 1);
      const idx = Math.floor(pos);
      const frac = pos - idx;
      return amps[idx] * (1 - frac) + amps[Math.min(amps.length - 1, idx + 1)] * frac;
    };
  } else {
    const freqs = toVec1D(ampsOrFreqs, 'FrequencySamplingFilterKernel', 'freqs');
    const amps = toVec1D(numtapsOrAmps, 'FrequencySamplingFilterKernel', 'amps');
    if (freqs.length !== amps.length || freqs.length < 2) {
      throw new RangeError(
        'FrequencySamplingFilterKernel: freqs and amps must have equal length >= 2'
      );
    }
    for (let i = 1; i < freqs.length; i++) {
      if (freqs[i] < freqs[i - 1]) {
        throw new RangeError('FrequencySamplingFilterKernel: freqs must be non-decreasing');
      }
    }
    if (typeof numtapsMaybe !== 'number' || !Number.isInteger(numtapsMaybe) || numtapsMaybe < 1) {
      throw new RangeError('FrequencySamplingFilterKernel: numtaps must be a positive integer');
    }
    N = numtapsMaybe;
    magAt = (wNorm: number): number => {
      if (wNorm <= freqs[0]) return amps[0];
      if (wNorm >= freqs[freqs.length - 1]) return amps[amps.length - 1];
      for (let i = 0; i < freqs.length - 1; i++) {
        if (wNorm >= freqs[i] && wNorm <= freqs[i + 1]) {
          const span = freqs[i + 1] - freqs[i];
          const t = span > 0 ? (wNorm - freqs[i]) / span : 0;
          return amps[i] * (1 - t) + amps[i + 1] * t;
        }
      }
      return amps[amps.length - 1];
    };
  }

  // Construct Hermitian-symmetric linear-phase spectrum H[k] = A(w_k) * exp(-j * w_k * (N-1)/2)
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  const delay = 0.5 * (N - 1);
  const half = Math.floor(N / 2);
  for (let k = 0; k <= half; k++) {
    const wNorm = (2 * k) / N; // 0 at DC, 1 at Nyquist
    const amp = magAt(Math.min(1, wNorm));
    const phase = -((2 * Math.PI * k) / N) * delay;
    if (k === 0) {
      re[0] = amp;
      im[0] = 0;
    } else if (N % 2 === 0 && k === half) {
      // Type-II linear phase must be 0 at Nyquist for real symmetric kernel
      re[k] = 0;
      im[k] = 0;
    } else {
      re[k] = amp * Math.cos(phase);
      im[k] = amp * Math.sin(phase);
      re[N - k] = re[k];
      im[N - k] = -im[k];
    }
  }
  const h = fftExactFloat64(re, im, true).real;
  return Array.from(h);
}

// ===========================================================================
// Row 57: WaveletFilterCoefficients (Wolfram: WaveletFilterCoefficients)
// ===========================================================================

const ORTHO_LOWPASS: Readonly<Record<string, readonly number[]>> = {
  haar: [Math.SQRT1_2, Math.SQRT1_2],
  db1: [Math.SQRT1_2, Math.SQRT1_2],
  db2: [
    (1 + Math.sqrt(3)) / (4 * Math.SQRT2),
    (3 + Math.sqrt(3)) / (4 * Math.SQRT2),
    (3 - Math.sqrt(3)) / (4 * Math.SQRT2),
    (1 - Math.sqrt(3)) / (4 * Math.SQRT2),
  ],
  db3: [
    0.33267055295008263, 0.8068915093110925, 0.45987750211849154, -0.13501102001025458,
    -0.08544127388202666, 0.03522629188570953,
  ],
  db4: [
    0.2303778133088965, 0.7148465705529157, 0.6308807679298589, -0.027983769416859854,
    -0.18703481171909309, 0.030841381835560764, 0.0328830116668852, -0.010597401785069032,
  ],
  db5: [
    0.16010239797419293, 0.6038292697971896, 0.7243085284377729, 0.13842814590132074,
    -0.24229488706638203, -0.032244869584638375, 0.07757149384004572, -0.006241490212798274,
    -0.012580751999081999, 0.0033357252854737712,
  ],
  db6: [
    0.11154074335010947, 0.49462389039845306, 0.7511339080210954, 0.31525035170919763,
    -0.22626469396543983, -0.12976686756726194, 0.09750160558732304, 0.027522865530305727,
    -0.03158203931748603, 0.0005538422011614961, 0.004777257510945511, -0.0010773010853084796,
  ],
  sym2: [
    (1 + Math.sqrt(3)) / (4 * Math.SQRT2),
    (3 + Math.sqrt(3)) / (4 * Math.SQRT2),
    (3 - Math.sqrt(3)) / (4 * Math.SQRT2),
    (1 - Math.sqrt(3)) / (4 * Math.SQRT2),
  ],
  sym3: [
    0.33267055295008263, 0.8068915093110925, 0.45987750211849154, -0.13501102001025458,
    -0.08544127388202666, 0.03522629188570953,
  ],
  sym4: [
    -0.07576571478934066, -0.029635527645954108, 0.4976186676324578, 0.8037387518052163,
    0.2978577956055422, -0.09921954357693542, -0.012603967262261248, 0.0322231006040713,
  ],
  coif1: [
    -0.01565572813546454, -0.0727326195128539, 0.38486484686420286, 0.8525720202122554,
    0.3378976624578092, -0.0727326195128539,
  ],
  coif2: [
    -0.0007205494453645122, -0.0018232088707029932, 0.0056114348193944995, 0.023680171946334084,
    -0.0594344186464569, -0.0764885990783114, 0.41700518442169254, 0.8127236354455423,
    0.3861100668211622, -0.06737255472196302, -0.04146493678195912, 0.016387336463522112,
  ],
};

/**
 * Retrieve scaling (lowpass) and wavelet (highpass) filter bank coefficients
 * for standard orthogonal and biorthogonal wavelet families
 * (`Wolfram: WaveletFilterCoefficients`).
 *
 * All orthogonal banks satisfy `∑ h = √2`, `∑ h² = 1`, and QMF orthogonality
 * `g[k] = (−1)^k h[L − 1 − k]`.
 *
 * @param family - Wavelet name (e.g., `'haar'`, `'db2'`, `'db4'`, `'sym4'`, `'coif1'`, `'bior2.2'`).
 */
export function WaveletFilterCoefficients(family: WaveletFamilyName | string): WaveletFilterBank {
  if (typeof family !== 'string' || family.trim().length === 0) {
    throw new TypeError('WaveletFilterCoefficients: family must be a non-empty string');
  }
  const key = family.trim().toLowerCase();
  if (key === 'bior1.3') {
    const decLo = [
      -1 / (16 * Math.SQRT2),
      1 / (16 * Math.SQRT2),
      1 / Math.SQRT2,
      1 / Math.SQRT2,
      1 / (16 * Math.SQRT2),
      -1 / (16 * Math.SQRT2),
    ];
    const decHi = [0, 0, -Math.SQRT1_2, Math.SQRT1_2, 0, 0];
    const recLo = [0, 0, Math.SQRT1_2, Math.SQRT1_2, 0, 0];
    const recHi = [
      -1 / (16 * Math.SQRT2),
      -1 / (16 * Math.SQRT2),
      1 / Math.SQRT2,
      -1 / Math.SQRT2,
      1 / (16 * Math.SQRT2),
      1 / (16 * Math.SQRT2),
    ];
    return { family: key, lowpass: decLo, highpass: decHi, recLowpass: recLo, recHighpass: recHi };
  }
  if (key === 'bior2.2') {
    const s = Math.SQRT2;
    const decLo = [-1 / (8 * s), 1 / (4 * s), (3 * s) / 4, 1 / (4 * s), -1 / (8 * s)];
    const decHi = [0, -1 / (2 * s), 1 / s, -1 / (2 * s), 0];
    const recLo = [0, 1 / (2 * s), 1 / s, 1 / (2 * s), 0];
    const recHi = [-1 / (8 * s), -1 / (4 * s), (3 * s) / 4, -1 / (4 * s), -1 / (8 * s)];
    return { family: key, lowpass: decLo, highpass: decHi, recLowpass: recLo, recHighpass: recHi };
  }
  const h = ORTHO_LOWPASS[key];
  if (!h) {
    throw new RangeError(`WaveletFilterCoefficients: unsupported wavelet family "${family}"`);
  }
  const L = h.length;
  const lowpass = h.slice();
  const highpass = new Array<number>(L);
  const recLowpass = new Array<number>(L);
  const recHighpass = new Array<number>(L);
  for (let k = 0; k < L; k++) {
    highpass[k] = (k % 2 === 0 ? 1 : -1) * h[L - 1 - k];
    recLowpass[k] = h[L - 1 - k];
    recHighpass[k] = (k % 2 === 0 ? -1 : 1) * h[k];
  }
  return { family: key, lowpass, highpass, recLowpass, recHighpass };
}

// ===========================================================================
// Rows 44, 45, 17, 37, 10, 50: MaxFilter, MinFilter, EntropyFilter, KuwaharaFilter, CornerFilter, RidgeFilter
// ===========================================================================

function validateRadius(fn: string, r: number): number {
  if (typeof r !== 'number' || !Number.isInteger(r) || r < 0) {
    throw new RangeError(`${fn}: radius r must be a non-negative integer`);
  }
  return r;
}

/**
 * 1-D or 2-D sliding-window maximum filter (`Wolfram: MaxFilter`).
 *
 * @param data - 1-D vector or 2-D matrix.
 * @param r - Non-negative integer neighborhood radius (default `1`).
 */
export function MaxFilter(data: P2RealVec, r?: number): number[];
export function MaxFilter(data: readonly P2RealVec[], r?: number): number[][];
export function MaxFilter(data: P2RealVec | readonly P2RealVec[], r = 1): number[] | number[][] {
  const rad = validateRadius('MaxFilter', r);
  if (isVec1D(data)) {
    const arr = toVec1D(data, 'MaxFilter', 'data');
    const n = arr.length;
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      let best = -Infinity;
      const lo = Math.max(0, i - rad);
      const hi = Math.min(n - 1, i + rad);
      for (let k = lo; k <= hi; k++) if (arr[k] > best) best = arr[k];
      out[i] = best;
    }
    return out;
  }
  const mat = toMat2D(data, 'MaxFilter', 'data');
  const h = mat.length;
  const w = mat[0].length;
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let row = 0; row < h; row++) {
    const r0 = Math.max(0, row - rad);
    const r1 = Math.min(h - 1, row + rad);
    for (let col = 0; col < w; col++) {
      const c0 = Math.max(0, col - rad);
      const c1 = Math.min(w - 1, col + rad);
      let best = -Infinity;
      for (let rr = r0; rr <= r1; rr++) {
        for (let cc = c0; cc <= c1; cc++) {
          if (mat[rr][cc] > best) best = mat[rr][cc];
        }
      }
      out[row][col] = best;
    }
  }
  return out;
}

/**
 * 1-D or 2-D sliding-window minimum filter (`Wolfram: MinFilter`).
 *
 * @param data - 1-D vector or 2-D matrix.
 * @param r - Non-negative integer neighborhood radius (default `1`).
 */
export function MinFilter(data: P2RealVec, r?: number): number[];
export function MinFilter(data: readonly P2RealVec[], r?: number): number[][];
export function MinFilter(data: P2RealVec | readonly P2RealVec[], r = 1): number[] | number[][] {
  const rad = validateRadius('MinFilter', r);
  if (isVec1D(data)) {
    const arr = toVec1D(data, 'MinFilter', 'data');
    const n = arr.length;
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      let best = Infinity;
      const lo = Math.max(0, i - rad);
      const hi = Math.min(n - 1, i + rad);
      for (let k = lo; k <= hi; k++) if (arr[k] < best) best = arr[k];
      out[i] = best;
    }
    return out;
  }
  const mat = toMat2D(data, 'MinFilter', 'data');
  const h = mat.length;
  const w = mat[0].length;
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let row = 0; row < h; row++) {
    const r0 = Math.max(0, row - rad);
    const r1 = Math.min(h - 1, row + rad);
    for (let col = 0; col < w; col++) {
      const c0 = Math.max(0, col - rad);
      const c1 = Math.min(w - 1, col + rad);
      let best = Infinity;
      for (let rr = r0; rr <= r1; rr++) {
        for (let cc = c0; cc <= c1; cc++) {
          if (mat[rr][cc] < best) best = mat[rr][cc];
        }
      }
      out[row][col] = best;
    }
  }
  return out;
}

function windowEntropy(values: readonly number[], invLogBase: number): number {
  const n = values.length;
  if (n <= 1) return 0;
  const counts = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    counts.set(values[i], (counts.get(values[i]) ?? 0) + 1);
  }
  let ent = 0;
  for (const c of counts.values()) {
    const p = c / n;
    ent -= p * Math.log(p) * invLogBase;
  }
  return ent;
}

/**
 * 1-D or 2-D local Shannon entropy filter (`Wolfram: EntropyFilter`).
 *
 * Replaces each sample with the Shannon entropy `-∑ p_i log_b(p_i)` of values
 * in its radius-`r` neighborhood.
 *
 * @param data - 1-D vector or 2-D matrix.
 * @param r - Non-negative integer neighborhood radius (default `1`).
 * @param opts - Optional `{ base, bins }`.
 */
export function EntropyFilter(data: P2RealVec, r?: number, opts?: EntropyFilterOptions): number[];
export function EntropyFilter(
  data: readonly P2RealVec[],
  r?: number,
  opts?: EntropyFilterOptions
): number[][];
export function EntropyFilter(
  data: P2RealVec | readonly P2RealVec[],
  r = 1,
  opts?: EntropyFilterOptions
): number[] | number[][] {
  const rad = validateRadius('EntropyFilter', r);
  const base = opts?.base ?? 2;
  if (typeof base !== 'number' || !Number.isFinite(base) || base <= 0 || base === 1) {
    throw new RangeError('EntropyFilter: base must be finite, > 0, and !== 1');
  }
  const invLogBase = 1 / Math.log(base);
  const bins = opts?.bins;
  if (bins !== undefined && (!Number.isInteger(bins) || bins < 2)) {
    throw new RangeError('EntropyFilter: bins must be an integer >= 2');
  }

  const quantize = (vals: number[]): number[] => {
    if (bins === undefined) return vals;
    let mn = Infinity;
    let mx = -Infinity;
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] < mn) mn = vals[i];
      if (vals[i] > mx) mx = vals[i];
    }
    if (mx === mn) return vals.map(() => 0);
    const scale = (bins - 1) / (mx - mn);
    return vals.map((v) => Math.round((v - mn) * scale));
  };

  if (isVec1D(data)) {
    const arr = quantize(toVec1D(data, 'EntropyFilter', 'data'));
    const n = arr.length;
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const lo = Math.max(0, i - rad);
      const hi = Math.min(n - 1, i + rad);
      const win: number[] = [];
      for (let k = lo; k <= hi; k++) win.push(arr[k]);
      out[i] = windowEntropy(win, invLogBase);
    }
    return out;
  }

  const mat = toMat2D(data, 'EntropyFilter', 'data');
  const h = mat.length;
  const w = mat[0].length;
  const flat = quantize(mat.flat());
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let row = 0; row < h; row++) {
    const r0 = Math.max(0, row - rad);
    const r1 = Math.min(h - 1, row + rad);
    for (let col = 0; col < w; col++) {
      const c0 = Math.max(0, col - rad);
      const c1 = Math.min(w - 1, col + rad);
      const win: number[] = [];
      for (let rr = r0; rr <= r1; rr++) {
        for (let cc = c0; cc <= c1; cc++) win.push(flat[rr * w + cc]);
      }
      out[row][col] = windowEntropy(win, invLogBase);
    }
  }
  return out;
}

/**
 * 2-D edge-preserving Kuwahara filter (`Wolfram: KuwaharaFilter`).
 *
 * Splits each `(2r + 1) × (2r + 1)` neighborhood into four overlapping
 * `(r + 1) × (r + 1)` quadrants and assigns the mean of the minimum-variance
 * quadrant.
 *
 * @param data - 2-D numeric image/array.
 * @param r - Positive integer quadrant radius (default `1`).
 */
export function KuwaharaFilter(data: readonly P2RealVec[], r = 1): number[][] {
  const rad = validateRadius('KuwaharaFilter', r);
  const mat = toMat2D(data, 'KuwaharaFilter', 'data');
  const h = mat.length;
  const w = mat[0].length;
  if (rad === 0) return mat.map((row) => row.slice());

  const quadBounds: readonly [number, number, number, number][] = [
    [-rad, 0, -rad, 0],
    [-rad, 0, 0, rad],
    [0, rad, -rad, 0],
    [0, rad, 0, rad],
  ];

  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < w; col++) {
      let bestVar = Infinity;
      let bestMean = mat[row][col];
      for (let q = 0; q < 4; q++) {
        const [dr0, dr1, dc0, dc1] = quadBounds[q];
        let sum = 0;
        let sumSq = 0;
        let cnt = 0;
        for (let dr = dr0; dr <= dr1; dr++) {
          const rr = Math.max(0, Math.min(h - 1, row + dr));
          for (let dc = dc0; dc <= dc1; dc++) {
            const cc = Math.max(0, Math.min(w - 1, col + dc));
            const v = mat[rr][cc];
            sum += v;
            sumSq += v * v;
            cnt++;
          }
        }
        const mean = sum / cnt;
        const variance = Math.max(0, sumSq / cnt - mean * mean);
        if (variance < bestVar) {
          bestVar = variance;
          bestMean = mean;
        }
      }
      out[row][col] = bestMean;
    }
  }
  return out;
}

function gaussian1DKernel(sigma: number, order: 0 | 1 | 2): number[] {
  const rad = Math.max(1, Math.floor(3 * sigma + 0.5));
  const len = 2 * rad + 1;
  const s2 = sigma * sigma;
  const out = new Array<number>(len);
  let sum = 0;
  for (let i = -rad; i <= rad; i++) {
    const g = Math.exp(-(i * i) / (2 * s2));
    out[i + rad] = g;
    sum += g;
  }
  for (let i = 0; i < len; i++) out[i] /= sum;
  if (order === 0) return out;
  for (let i = -rad; i <= rad; i++) {
    if (order === 1) out[i + rad] *= -i / s2;
    else out[i + rad] *= (i * i - s2) / (s2 * s2);
  }
  return out;
}

function sepConv2DReflect(
  mat: readonly (readonly number[])[],
  kRow: readonly number[],
  kCol: readonly number[]
): number[][] {
  const h = mat.length;
  const w = mat[0].length;
  const rC = (kRow.length - 1) >> 1;
  const rR = (kCol.length - 1) >> 1;
  const tmp: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      let acc = 0;
      for (let k = -rC; k <= rC; k++) {
        acc += mat[r][reflectIdx(c - k, w)] * kRow[k + rC];
      }
      tmp[r][c] = acc;
    }
  }
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      let acc = 0;
      for (let k = -rR; k <= rR; k++) {
        acc += tmp[reflectIdx(r - k, h)][c] * kCol[k + rR];
      }
      out[r][c] = acc;
    }
  }
  return out;
}

/**
 * 2-D Harris–Stephens cornerness response filter (`Wolfram: CornerFilter`).
 *
 * Computes the structure-tensor corner response `R = det(M) − k · tr(M)²` at
 * every pixel of a 2-D image or array.
 *
 * @param data - 2-D numeric image/array.
 * @param opts - Optional `{ sigma, k }`.
 */
export function CornerFilter(data: readonly P2RealVec[], opts?: CornerFilterOptions): number[][] {
  const mat = toMat2D(data, 'CornerFilter', 'data');
  const sigma = opts?.sigma ?? 1.0;
  const kParam = opts?.k ?? 0.04;
  if (typeof sigma !== 'number' || !Number.isFinite(sigma) || sigma <= 0) {
    throw new RangeError('CornerFilter: sigma must be finite and > 0');
  }
  if (typeof kParam !== 'number' || !Number.isFinite(kParam)) {
    throw new TypeError('CornerFilter: k must be a finite number');
  }

  const g0 = gaussian1DKernel(Math.max(0.5, sigma * 0.5), 0);
  const g1 = gaussian1DKernel(Math.max(0.5, sigma * 0.5), 1);
  const ix = sepConv2DReflect(mat, g1, g0);
  const iy = sepConv2DReflect(mat, g0, g1);

  const h = mat.length;
  const w = mat[0].length;
  const ixx: number[][] = Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, (_, c) => ix[r][c] * ix[r][c])
  );
  const iyy: number[][] = Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, (_, c) => iy[r][c] * iy[r][c])
  );
  const ixy: number[][] = Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, (_, c) => ix[r][c] * iy[r][c])
  );

  const gw = gaussian1DKernel(sigma, 0);
  const sxx = sepConv2DReflect(ixx, gw, gw);
  const syy = sepConv2DReflect(iyy, gw, gw);
  const sxy = sepConv2DReflect(ixy, gw, gw);

  return Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, (_, c) => {
      const det = sxx[r][c] * syy[r][c] - sxy[r][c] * sxy[r][c];
      const tr = sxx[r][c] + syy[r][c];
      return det - kParam * tr * tr;
    })
  );
}

function isRidgeFilterOptions(
  x: number | readonly number[] | RidgeFilterOptions | undefined
): x is RidgeFilterOptions {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/**
 * 2-D multiscale Hessian-eigenvalue ridge detector (`Wolfram: RidgeFilter`).
 *
 * Evaluates scale-normalized second-order Gaussian derivatives `σ² H(I)` across
 * one or more scales `sigma` and returns the maximum ridge-strength response at
 * every pixel.
 *
 * @param data - 2-D numeric image/array.
 * @param sigmaOrOpts - Scale `σ`, scale array `σ[]`, or {@link RidgeFilterOptions}.
 */
export function RidgeFilter(
  data: readonly P2RealVec[],
  sigmaOrOpts?: number | readonly number[] | RidgeFilterOptions
): number[][] {
  const mat = toMat2D(data, 'RidgeFilter', 'data');
  let scales: number[];
  let polarity: 'bright' | 'dark' | 'both' = 'bright';

  if (sigmaOrOpts === undefined) {
    scales = [1.0, 2.0];
  } else if (typeof sigmaOrOpts === 'number') {
    scales = [sigmaOrOpts];
  } else if (isRidgeFilterOptions(sigmaOrOpts)) {
    const sOpt = sigmaOrOpts.sigma;
    scales =
      sOpt === undefined
        ? [1.0, 2.0]
        : typeof sOpt === 'number'
          ? [sOpt]
          : toVec1D(sOpt, 'RidgeFilter', 'sigma');
    polarity = sigmaOrOpts.polarity ?? 'bright';
  } else {
    scales = toVec1D(sigmaOrOpts, 'RidgeFilter', 'sigma');
  }
  if (scales.length === 0 || scales.some((s) => !(s > 0) || !Number.isFinite(s))) {
    throw new RangeError('RidgeFilter: sigma values must be finite and > 0');
  }
  if (polarity !== 'bright' && polarity !== 'dark' && polarity !== 'both') {
    throw new RangeError("RidgeFilter: polarity must be 'bright', 'dark', or 'both'");
  }

  const h = mat.length;
  const w = mat[0].length;
  const best: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(0));

  for (let sIdx = 0; sIdx < scales.length; sIdx++) {
    const sig = scales[sIdx];
    const sig2 = sig * sig;
    const g0 = gaussian1DKernel(sig, 0);
    const g1 = gaussian1DKernel(sig, 1);
    const g2 = gaussian1DKernel(sig, 2);

    const hxx = sepConv2DReflect(mat, g2, g0);
    const hyy = sepConv2DReflect(mat, g0, g2);
    const hxy = sepConv2DReflect(mat, g1, g1);

    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const a = sig2 * hxx[r][c];
        const b = sig2 * hxy[r][c];
        const d = sig2 * hyy[r][c];
        const halfTr = 0.5 * (a + d);
        const disc = Math.hypot(0.5 * (a - d), b);
        const l1 = halfTr + disc;
        const l2 = halfTr - disc;
        // Principal eigenvalue (largest magnitude)
        const lamPrincipal = Math.abs(l1) >= Math.abs(l2) ? l1 : l2;
        let resp = 0;
        if (polarity === 'bright') {
          resp = lamPrincipal < 0 ? -lamPrincipal : 0;
        } else if (polarity === 'dark') {
          resp = lamPrincipal > 0 ? lamPrincipal : 0;
        } else {
          resp = Math.abs(lamPrincipal);
        }
        if (resp > best[r][c]) best[r][c] = resp;
      }
    }
  }
  return best;
}
