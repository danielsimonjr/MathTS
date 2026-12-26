/**
 * Wolfram Language filter designers: the analog model `BiquadraticFilterModel`, the FIR kernels
 * `EquirippleFilterKernel` and `FrequencySamplingFilterKernel`, and the windowed-FIR signal
 * filters `DifferentiatorFilter` and `HilbertFilter`.
 *
 * As for {@link BesselFilterModel}, a filter model is a plain object that holds the
 * transfer-function and the zero-pole-gain forms.
 *
 * @packageDocumentation
 */
import type { Complex } from '@danielsimonjr/mathts-core';
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertAllocSize } from '../../shared/limits.js';
import { axisStrides, reshapeToNested, unwrapRealND } from '../nd-fft-core.js';
import { getWindow, type WindowSpec } from '../windows-waveforms/windows.js';
import { polyRootsAberth } from './filter-transforms.js';
import { remezExchange } from './remez-exchange.js';

function finiteNumber(fn: string, name: string, v: unknown): number {
  if (typeof v !== 'number')
    throw new TypeError(`${fn}: ${name} must be a number (got ${typeof v})`);
  if (!Number.isFinite(v)) throw new RangeError(`${fn}: ${name} must be finite (got ${v})`);
  return v;
}

function positiveNumber(fn: string, name: string, v: unknown): number {
  const x = finiteNumber(fn, name, v);
  if (x <= 0) throw new RangeError(`${fn}: ${name} must be positive (got ${x})`);
  return x;
}

// ---------------------------------------------------------------------------
// BiquadraticFilterModel
// ---------------------------------------------------------------------------

/** Biquadratic filter types that take `[omega, q]`. */
export type BiquadraticType = 'Lowpass' | 'Highpass' | 'Bandpass' | 'Bandstop' | 'Allpass';

/** Biquadratic filter types that also take a gain. */
export type BiquadraticGainType = 'Peaking' | 'LowShelf' | 'HighShelf';

/** Result of {@link BiquadraticFilterModel}. */
export interface BiquadraticFilterModelResult {
  /** Numerator coefficients (highest power of `s` first). */
  b: number[];
  /** Denominator coefficients (highest power of `s` first, monic). */
  a: number[];
  /** Analog zeros. */
  z: Complex[];
  /** Analog poles. */
  p: Complex[];
  /** Zero-pole gain. */
  k: number;
  /** Filter type. */
  type: BiquadraticType | BiquadraticGainType;
  /** Characteristic angular frequency (rad/s). */
  omega: number;
  /** Quality factor. */
  q: number;
  /** Amplitude gain of a peaking or shelving filter (`1` for the other types). */
  gain: number;
  /** Always `true` (continuous-time analog model). */
  analog: true;
}

/**
 * Second-order analog filter with characteristic frequency `omega` and quality factor `q`,
 * matching the Wolfram Language `BiquadraticFilterModel[{omega, q}]` and
 * `BiquadraticFilterModel[{type, spec}]`.
 *
 * With `D = s^2 + (omega / q) s + omega^2` the numerators are: `Lowpass` `omega^2`; `Highpass`
 * `s^2`; `Bandpass` `(omega / q) s`; `Bandstop` `s^2 + omega^2`; `Allpass`
 * `s^2 - (omega / q) s + omega^2`.
 *
 * `Peaking`, `LowShelf` and `HighShelf` take an amplitude gain `g`: the gain at `omega`, at zero
 * and at infinity respectively; the gain is 1 away from it. They use the audio equalizer
 * prototypes with `A = sqrt(g)`, for which gain `1 / g` gives the inverse filter. The Wolfram
 * documentation does not print its formulas for these three types.
 *
 * @param spec - `[omega, q]` (lowpass), or `[type, [omega, q]]`, or `[type, [omega, q], g]`
 * @returns Analog filter model
 * @example
 * BiquadraticFilterModel([2, 0.5]).a; // [1, 4, 4]
 * BiquadraticFilterModel(['Peaking', [100, 2], 4]);
 */
export function BiquadraticFilterModel(
  spec:
    | readonly [omega: number, q: number]
    | readonly [type: BiquadraticType, params: readonly [number, number]]
    | readonly [type: BiquadraticGainType, params: readonly [number, number], gain: number]
): BiquadraticFilterModelResult {
  const fn = 'BiquadraticFilterModel';
  if (!Array.isArray(spec) || spec.length < 2) {
    throw new TypeError(`${fn}: expected [omega, q] or [type, [omega, q], gain?]`);
  }
  const parts: readonly unknown[] = spec;
  const named = typeof parts[0] === 'string';
  const params: unknown = named ? parts[1] : parts;
  if (!Array.isArray(params) || params.length !== 2) {
    throw new TypeError(`${fn}: the filter parameters must be a pair [omega, q]`);
  }
  const type = (named ? parts[0] : 'Lowpass') as BiquadraticType | BiquadraticGainType;
  const omega = positiveNumber(fn, 'omega', params[0]);
  const q = positiveNumber(fn, 'q', params[1]);
  const w2 = omega * omega;
  const damp = omega / q;
  const hasGain = type === 'Peaking' || type === 'LowShelf' || type === 'HighShelf';
  if (!hasGain && named && parts.length > 2) {
    throw new RangeError(`${fn}: type '${type}' does not take a gain`);
  }
  const gain = hasGain ? positiveNumber(fn, 'gain', parts[2]) : 1;
  let b: number[];
  let a = [1, damp, w2];
  switch (type) {
    case 'Lowpass':
      b = [0, 0, w2];
      break;
    case 'Highpass':
      b = [1, 0, 0];
      break;
    case 'Bandpass':
      b = [0, damp, 0];
      break;
    case 'Bandstop':
      b = [1, 0, w2];
      break;
    case 'Allpass':
      b = [1, -damp, w2];
      break;
    case 'Peaking': {
      const A = Math.sqrt(gain);
      b = [1, damp * A, w2];
      a = [1, damp / A, w2];
      break;
    }
    case 'LowShelf': {
      // A (s^2 + sqrt(A) d s + A w^2) / (A s^2 + sqrt(A) d s + w^2)
      const A = Math.sqrt(gain);
      const r = Math.sqrt(A);
      b = [1, damp * r, A * w2];
      a = [1, damp / r, w2 / A];
      break;
    }
    case 'HighShelf': {
      // A (A s^2 + sqrt(A) d s + w^2) / (s^2 + sqrt(A) d s + A w^2)
      const A = Math.sqrt(gain);
      const r = Math.sqrt(A);
      b = [gain, damp * A * r, A * w2];
      a = [1, damp * r, A * w2];
      break;
    }
    default:
      throw new RangeError(`${fn}: unknown filter type '${String(type)}'`);
  }
  const lead = b.findIndex((v) => v !== 0);
  b = b.slice(lead);
  return {
    b,
    a,
    z: polyRootsAberth(b),
    p: polyRootsAberth(a),
    k: b[0],
    type,
    omega,
    q,
    gain,
    analog: true,
  };
}

// ---------------------------------------------------------------------------
// EquirippleFilterKernel, FrequencySamplingFilterKernel
// ---------------------------------------------------------------------------

/** Bands `[[left, right], ...]`, one amplitude per band, and optional weights. */
export type EquirippleSpec =
  | readonly [bands: readonly (readonly [number, number])[], amplitudes: readonly number[]]
  | readonly [
      bands: readonly (readonly [number, number])[],
      amplitudes: readonly number[],
      weights: readonly number[],
    ];

/** Kernel types of {@link EquirippleFilterKernel}. */
export type EquirippleType = 'Multiband' | 'Differentiator' | 'Hilbert';

/**
 * Optimal equiripple FIR kernel of length `n` (Parks-McClellan), matching the Wolfram Language
 * `EquirippleFilterKernel[{{{wl1, wr1}, ...}, {a1, ...}, {w1, ...}}, n]` and
 * `EquirippleFilterKernel[{type, spec}, n]`.
 *
 * Band edges are angular frequencies from 0 to pi. `'Multiband'` (default) approximates the
 * amplitude `a_i` in band `i`; `'Differentiator'` approximates `a_i w` with an error weight
 * proportional to `1 / w`; `'Hilbert'` approximates a 90 degree phase shift with amplitude `a_i`.
 * {@link remez} and {@link firpm} are the SciPy and MATLAB forms of the same algorithm.
 *
 * @param spec - `[bands, amplitudes, weights?]`, or `[type, [bands, amplitudes, weights?]]`
 * @param n - Kernel length
 * @returns `n` coefficients
 * @example
 * EquirippleFilterKernel([[[0, 1], [1.5, Math.PI]], [1, 0]], 21);
 */
export function EquirippleFilterKernel(
  spec: EquirippleSpec | readonly [type: EquirippleType, spec: EquirippleSpec],
  n: number
): number[] {
  const fn = 'EquirippleFilterKernel';
  if (!Array.isArray(spec) || spec.length < 2) {
    throw new TypeError(`${fn}: expected [bands, amplitudes, weights?] or [type, spec]`);
  }
  const outer: readonly unknown[] = spec;
  const type = typeof outer[0] === 'string' ? outer[0] : 'Multiband';
  if (type !== 'Multiband' && type !== 'Differentiator' && type !== 'Hilbert') {
    throw new RangeError(`${fn}: type must be 'Multiband', 'Differentiator' or 'Hilbert'`);
  }
  const inner = typeof outer[0] === 'string' ? outer[1] : outer;
  if (!Array.isArray(inner) || inner.length < 2 || !Array.isArray(inner[0])) {
    throw new TypeError(`${fn}: the specification must be [bands, amplitudes, weights?]`);
  }
  const length = finiteNumber(fn, 'n', n);
  if (!Number.isInteger(length) || length < 1) {
    throw new RangeError(`${fn}: n must be a positive integer (got ${length})`);
  }
  assertAllocSize(fn, [length]);
  const edges = (inner[0] as readonly unknown[]).flatMap((band) => {
    const pair = numberVector(fn, band);
    if (pair.length !== 2) throw new RangeError(`${fn}: each band must be a pair of edges`);
    return pair;
  });
  if (edges.some((w, i) => !(w >= 0 && w <= Math.PI) || (i > 0 && w < edges[i - 1]))) {
    throw new RangeError(`${fn}: band edges must be in ascending order between 0 and pi`);
  }
  const amplitudes = numberVector(fn, inner[1]);
  const weights = inner[2] === undefined ? undefined : numberVector(fn, inner[2]);
  const count = edges.length / 2;
  if (amplitudes.length !== count || (weights !== undefined && weights.length !== count)) {
    throw new RangeError(`${fn}: give one amplitude and one weight per band (${count})`);
  }
  if (!amplitudes.every(Number.isFinite)) throw new RangeError(`${fn}: amplitudes must be finite`);
  if (weights?.some((w) => !(w > 0) || !Number.isFinite(w))) {
    throw new RangeError(`${fn}: weights must be positive and finite`);
  }
  const bands = edges.map((w) => Math.min(0.5, w / (2 * Math.PI)));
  if (type === 'Multiband') return remezExchange(length, bands, amplitudes, weights);
  if (type === 'Hilbert') return remezExchange(length, bands, amplitudes, weights, 'hilbert');
  // The exchange differentiator has the slope per cycle, a w = (2 pi a) f.
  const slopes = amplitudes.map((v) => 2 * Math.PI * v);
  return remezExchange(length, bands, slopes, weights, 'differentiator');
}

/**
 * FIR kernel whose frequency response takes given amplitudes at equally spaced frequencies,
 * matching the Wolfram Language `FrequencySamplingFilterKernel[{a1, ..., ak}]` and
 * `FrequencySamplingFilterKernel[{a1, ..., ak}, m]`.
 *
 * `m` is the linear-phase type, and the `k` amplitudes fix the length `n`:
 *
 * | `m` | symmetry | length `n` | sampled frequencies `2 pi j / n` |
 * | --- | --- | --- | --- |
 * | 1 (default) | even | `2k - 1` | `j = 0 ... k - 1` |
 * | 2 | even | `2k` | `j = 0 ... k - 1` (the response is 0 at pi) |
 * | 3 | odd | `2k + 1` | `j = 1 ... k` (the response is 0 at 0) |
 * | 4 | odd | `2k` | `j = 1 ... k` (the response is 0 at 0) |
 *
 * For types 3 and 4 the response is `i a_j` times a linear phase, as for a differentiator.
 * The samples of each type leave out the frequency where its symmetry forces a zero.
 *
 * @param amplitudes - Amplitudes, in the order of the frequencies
 * @param type - Linear-phase type `1`, `2`, `3` or `4` (default `1`)
 * @returns Kernel of length `n`
 * @example
 * FrequencySamplingFilterKernel([1, 1, 0]); // length 5, sum 1
 */
export function FrequencySamplingFilterKernel(
  amplitudes: readonly number[] | Float64Array,
  type: 1 | 2 | 3 | 4 = 1
): number[] {
  const fn = 'FrequencySamplingFilterKernel';
  const amp = numberVector(fn, amplitudes);
  const k = amp.length;
  if (k === 0) throw new RangeError(`${fn}: give at least one amplitude`);
  if (!amp.every(Number.isFinite)) throw new RangeError(`${fn}: amplitudes must be finite`);
  if (type !== 1 && type !== 2 && type !== 3 && type !== 4) {
    throw new RangeError(`${fn}: type must be 1, 2, 3 or 4 (got ${String(type)})`);
  }
  const n = type === 1 ? 2 * k - 1 : type === 3 ? 2 * k + 1 : 2 * k;
  assertAllocSize(fn, [n]);
  const center = (n - 1) / 2;
  const odd = type >= 3;
  return Array.from({ length: n }, (_, i) => {
    let sum = 0;
    for (let s = 0; s < k; s++) {
      const j = odd ? s + 1 : s;
      const angle = (2 * Math.PI * j * (i - center)) / n;
      // The samples at 0 and pi stand alone; all others have a conjugate.
      const weight = j === 0 || 2 * j === n ? 1 : 2;
      sum += weight * amp[s] * (odd ? -Math.sin(angle) : Math.cos(angle));
    }
    return sum / n;
  });
}

// ---------------------------------------------------------------------------
// DifferentiatorFilter, HilbertFilter
// ---------------------------------------------------------------------------

/**
 * Smoothing window of {@link DifferentiatorFilter} and {@link HilbertFilter}: a window name or
 * `[name, ...params]`, the samples, or a function of the position in `[-1/2, 1/2]` such as
 * {@link KaiserBesselWindow}.
 */
export type FilterWindow = WindowSpec | readonly number[] | ((x: number) => number);

function windowSamples(fn: string, window: FilterWindow, n: number): number[] {
  let w: number[];
  if (typeof window === 'function') {
    w = Array.from({ length: n }, (_, i) => window(n === 1 ? 0 : i / (n - 1) - 0.5));
  } else if (typeof window === 'string' || typeof window[0] === 'string') {
    w = getWindow(window as WindowSpec, n);
  } else {
    w = numberVector(fn, window);
  }
  if (w.length !== n || !w.every(Number.isFinite)) {
    throw new RangeError(`${fn}: the window must give ${n} finite values`);
  }
  return w;
}

/** Odd kernel length for a transition band of `cutoff / 2` with a Hamming window. */
function automaticLength(cutoff: number, size: number): number {
  const wanted = 2 * Math.ceil((6.64 * Math.PI) / cutoff) + 1;
  return Math.min(wanted, size % 2 === 1 ? size : size - 1, 100_001);
}

/** Filter every axis of `data` with a windowed ideal kernel; samples past an edge repeat it. */
function windowedFilter(
  fn: string,
  data: unknown,
  cutoff: number | readonly number[],
  n: number | undefined,
  window: FilterWindow | undefined,
  ideal: (m: number, cutoff: number) => number
): unknown {
  const buf = unwrapRealND(fn, data);
  const ndim = buf.shape.length;
  const cutoffs = typeof cutoff === 'number' ? new Array<number>(ndim).fill(cutoff) : cutoff;
  if (!Array.isArray(cutoffs)) throw new TypeError(`${fn}: the cutoff must be a number or a list`);
  if (cutoffs.length !== ndim) {
    throw new RangeError(`${fn}: give one cutoff per dimension (${ndim})`);
  }
  for (const w of cutoffs) {
    if (positiveNumber(fn, 'the cutoff frequency', w) > Math.PI) {
      throw new RangeError(`${fn}: the cutoff frequency must not exceed pi (got ${w})`);
    }
  }
  if (n !== undefined && (!Number.isInteger(finiteNumber(fn, 'n', n)) || n < 1)) {
    throw new RangeError(`${fn}: n must be a positive integer (got ${n})`);
  }
  if (buf.data.length === 0) return [];
  let current = buf.data;
  for (let axis = 0; axis < ndim; axis++) {
    const wc = cutoffs[axis];
    const { outer, axisLen, inner } = axisStrides(buf.shape, axis);
    const length = n ?? Math.max(1, automaticLength(wc, axisLen));
    assertAllocSize(fn, [length]);
    const win = windowSamples(fn, window ?? 'hamming', length);
    const kernel = win.map((w, i) => w * ideal(i - (length - 1) / 2, wc));
    const center = length >> 1;
    const out = new Float64Array(current.length);
    for (let o = 0; o < outer; o++) {
      for (let c = 0; c < inner; c++) {
        const base = o * axisLen * inner + c;
        for (let i = 0; i < axisLen; i++) {
          let sum = 0;
          for (let k = 0; k < length; k++) {
            const at = Math.min(axisLen - 1, Math.max(0, i + center - k));
            sum += kernel[k] * current[base + at * inner];
          }
          out[base + i * inner] = sum;
        }
      }
    }
    current = out;
  }
  return reshapeToNested(current, buf.shape);
}

/**
 * Differentiate data with a band-limited FIR filter, matching the Wolfram Language
 * `DifferentiatorFilter[data, wc]`, `[data, wc, n]` and `[data, wc, n, wfun]`.
 *
 * The ideal response `i w` for `|w| < wc` (0 above) is truncated to `n` samples and multiplied by
 * a smoothing window. The output has the shape of the data, is centered (for even `n` it is
 * half a sample early), and samples past an edge repeat the edge value. An array of rank
 * two or more is filtered along each dimension in turn, starting at the first.
 *
 * @param data - Real array of any rank
 * @param cutoff - Cutoff frequency `wc` in `(0, pi]`, or one per dimension
 * @param n - Kernel length (default: odd, about `42 / wc`, at most the data length)
 * @param window - Smoothing window (default Hamming)
 * @returns Filtered array of the shape of `data`
 * @example
 * DifferentiatorFilter([0, 1, 2, 3, 4, 5, 6], Math.PI / 2);
 */
export function DifferentiatorFilter(
  data: readonly number[] | Float64Array,
  cutoff: number | readonly number[],
  n?: number,
  window?: FilterWindow
): number[];
export function DifferentiatorFilter(
  data: readonly (readonly number[])[],
  cutoff: number | readonly number[],
  n?: number,
  window?: FilterWindow
): number[][];
export function DifferentiatorFilter(
  data: unknown,
  cutoff: number | readonly number[],
  n?: number,
  window?: FilterWindow
): unknown;
export function DifferentiatorFilter(
  data: unknown,
  cutoff: number | readonly number[],
  n?: number,
  window?: FilterWindow
): unknown {
  return windowedFilter('DifferentiatorFilter', data, cutoff, n, window, (m, wc) =>
    m === 0 ? 0 : (wc * m * Math.cos(wc * m) - Math.sin(wc * m)) / (Math.PI * m * m)
  );
}

/**
 * Apply a band-limited Hilbert transform with an FIR filter, matching the Wolfram Language
 * `HilbertFilter[data, wc]`, `[data, wc, n]` and `[data, wc, n, wfun]`.
 *
 * The ideal response is `-i sign(w)` for `|w| < wc` and 0 above: a cosine in the band becomes a
 * sine. Kernel length, window, alignment, edges and arrays of higher rank follow
 * {@link DifferentiatorFilter}. {@link hilbert} is the FFT-based analytic signal.
 *
 * @param data - Real array of any rank
 * @param cutoff - Cutoff frequency `wc` in `(0, pi]`, or one per dimension
 * @param n - Kernel length (default: odd, about `42 / wc`, at most the data length)
 * @param window - Smoothing window (default Hamming)
 * @returns Filtered array of the shape of `data`
 */
export function HilbertFilter(
  data: readonly number[] | Float64Array,
  cutoff: number | readonly number[],
  n?: number,
  window?: FilterWindow
): number[];
export function HilbertFilter(
  data: readonly (readonly number[])[],
  cutoff: number | readonly number[],
  n?: number,
  window?: FilterWindow
): number[][];
export function HilbertFilter(
  data: unknown,
  cutoff: number | readonly number[],
  n?: number,
  window?: FilterWindow
): unknown;
export function HilbertFilter(
  data: unknown,
  cutoff: number | readonly number[],
  n?: number,
  window?: FilterWindow
): unknown {
  return windowedFilter('HilbertFilter', data, cutoff, n, window, (m, wc) =>
    m === 0 ? 0 : (1 - Math.cos(wc * m)) / (Math.PI * m)
  );
}
