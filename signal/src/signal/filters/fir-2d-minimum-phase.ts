/**
 * Two-dimensional window-method FIR design (`firwin2d`) and minimum-phase conversion of a
 * linear-phase FIR filter (`minimumPhase`), matching `scipy.signal.firwin_2d` and
 * `minimum_phase`.
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertAllocSize } from '../../shared/limits.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { firwin, type FirWindowSpec } from './filter-design.js';
import type { RealVec } from './filter-transforms.js';

/** Options for {@link firwin2d}. */
export interface Firwin2dOptions {
  /** Cutoff frequency in the units of `fs`, or the band edges, as `firwin` takes them. Required. */
  fc: number | readonly number[];
  /** Sampling frequency (default `2`). */
  fs?: number;
  /** Rotate one radial filter instead of taking an outer product (default `false`). */
  circular?: boolean;
  /** Gain at frequency zero is 1 (default `true`), or a `firwin` band type. */
  passZero?: boolean | 'bandpass' | 'lowpass' | 'highpass' | 'bandstop';
  /** Scale each 1-D filter to unit gain at the center of its first passband (default `true`). */
  scale?: boolean;
}

/**
 * Design a 2-D FIR filter with the window method, matching
 * `scipy.signal.firwin_2d(hsize, window, fc=None, fs=2, circular=False, pass_zero=True, scale=True)`.
 *
 * By default the result is the outer product of two {@link firwin} filters. With
 * `circular: true` it is a 1-D filter of eight times the length, read by linear interpolation at
 * the distance from the center. `passZero` and `scale` reach `firwin`; SciPy 1.18.1 documents them
 * but does not pass them on, so results agree for the default values.
 *
 * @param hsize - Size `[rows, columns]` of the filter
 * @param window - Two window specifications (rows, columns), or one for `circular: true`
 * @param opts - `{ fc, fs?, circular?, passZero?, scale? }`
 * @returns `rows x columns` filter coefficients
 * @example
 * firwin2d([5, 5], ['hamming', 'hamming'], { fc: 0.4 });
 */
export function firwin2d(
  hsize: readonly [number, number],
  window: readonly [FirWindowSpec, FirWindowSpec] | FirWindowSpec,
  opts: Firwin2dOptions
): number[][] {
  if (!Array.isArray(hsize) || hsize.length !== 2) {
    throw new RangeError('firwin2d: hsize must hold two sizes');
  }
  for (const n of hsize) {
    if (typeof n !== 'number')
      throw new TypeError(`firwin2d: hsize must be numeric (got ${typeof n})`);
    if (!Number.isInteger(n) || n < 1) {
      throw new RangeError(`firwin2d: hsize must hold positive integers (got ${n})`);
    }
  }
  if (typeof opts !== 'object' || opts === null || opts.fc === undefined) {
    throw new TypeError('firwin2d: the cutoff frequency fc is required');
  }
  const [rows, cols] = hsize as readonly [number, number];
  assertAllocSize('firwin2d', [rows, cols]);
  const design = (n: number, win: FirWindowSpec): number[] =>
    firwin(n, opts.fc, {
      window: win,
      fs: opts.fs ?? 2,
      pass_zero: opts.passZero ?? true,
      scale: opts.scale ?? true,
    });
  if (opts.circular !== true) {
    if (typeof window === 'string' || window.length !== 2) {
      throw new RangeError('firwin2d: window must hold two windows unless circular is true');
    }
    const [rowWindow, colWindow] = window as readonly [FirWindowSpec, FirWindowSpec];
    const row = design(rows, rowWindow);
    const col = design(cols, colWindow);
    return row.map((r) => col.map((c) => r * c));
  }
  const n = Math.max(rows, cols) * 8;
  const radial = design(n, window as FirWindowSpec);
  const coordinate = (i: number, size: number): number =>
    size === 1 ? -1 : -1 + (2 * i) / (size - 1);
  return Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => {
      const r = Math.hypot(coordinate(i, rows), coordinate(j, cols)) * (n - 1);
      if (r >= n - 1) return radial[n - 1];
      const lo = Math.floor(r);
      return radial[lo] + (radial[lo + 1] - radial[lo]) * (r - lo);
    })
  );
}

/** Options for {@link minimumPhase}. */
export interface MinimumPhaseOptions {
  /** `'homomorphic'` (default) or `'hilbert'` (for equiripple filters). */
  method?: 'homomorphic' | 'hilbert';
  /** FFT length (default: a power of two of at least `200 (h.length - 1)`). */
  nFft?: number;
  /**
   * `true` (default) gives half the length and the square root of the magnitude; `false` keeps
   * the length and the magnitude (`'homomorphic'` only).
   */
  half?: boolean;
}

/**
 * Convert a linear-phase FIR filter to minimum phase, matching
 * `scipy.signal.minimum_phase(h, method='homomorphic', n_fft=None, half=True)`.
 *
 * With `half: true` the result has `ceil(h.length / 2)` taps and the magnitude `sqrt(|H|)`; apply
 * the function to `conv(h, h.reverse())` to keep `|H|`. With `half: false` the length and the
 * magnitude stay.
 *
 * @param h - Linear-phase FIR coefficients (more than two)
 * @param methodOrOpts - Method, or `{ method?, nFft?, half? }`
 * @returns Minimum-phase FIR coefficients
 * @throws RangeError if `h` is not symmetric and the method is `'hilbert'`, which removes the
 *   linear phase; `'homomorphic'` uses only the magnitude and accepts any real filter
 */
export function minimumPhase(
  h: RealVec,
  methodOrOpts?: 'homomorphic' | 'hilbert' | MinimumPhaseOptions
): number[] {
  const opts: MinimumPhaseOptions =
    typeof methodOrOpts === 'object' && methodOrOpts !== null
      ? methodOrOpts
      : { method: methodOrOpts };
  const method = opts.method ?? 'homomorphic';
  if (method !== 'homomorphic' && method !== 'hilbert') {
    throw new RangeError(
      `minimumPhase: method must be 'homomorphic' or 'hilbert' (got ${String(method)})`
    );
  }
  const half = opts.half ?? true;
  if (method === 'hilbert' && !half) {
    throw new RangeError("minimumPhase: half: false needs method 'homomorphic'");
  }
  const taps = numberVector('minimumPhase', h);
  const n = taps.length;
  if (n <= 2) throw new RangeError('minimumPhase: h must have more than two samples');
  if (!taps.every(Number.isFinite)) throw new RangeError('minimumPhase: h must be finite');
  if (taps.every((v) => v === 0)) throw new RangeError('minimumPhase: h must not be all zeros');
  const nHalf = n >> 1;
  if (method === 'hilbert') {
    for (let i = 0; i < nHalf; i++) {
      if (Math.abs(taps[n - 1 - i] - taps[i]) > 1e-8 + 1e-6 * Math.abs(taps[i])) {
        throw new RangeError("minimumPhase: method 'hilbert' needs a symmetric filter h");
      }
    }
  }
  const nFft = opts.nFft ?? 2 ** Math.ceil(Math.log2((2 * (n - 1)) / 0.01));
  if (typeof nFft !== 'number' || !Number.isInteger(nFft) || nFft < n) {
    throw new RangeError(
      `minimumPhase: nFft must be an integer of at least h.length = ${n} (got ${String(nFft)})`
    );
  }
  assertAllocSize('minimumPhase', [nFft]);
  const padded = new Float64Array(nFft);
  padded.set(taps);
  const spectrum = fftExactFloat64(padded, undefined, false);
  const nOut = half ? nHalf + (n % 2) : n;
  const mid = nFft >> 1;

  if (method === 'hilbert') {
    const H = new Float64Array(nFft);
    let max = -Infinity;
    let min = Infinity;
    // The amplitude is even, so the upper half of the grid is an exact copy.
    for (let i = 0; i <= mid; i++) {
      const w = i * ((2 * Math.PI) / nFft) * nHalf;
      H[i] = spectrum.real[i] * Math.cos(w) - spectrum.imag[i] * Math.sin(w);
      if (i > 0) H[nFft - i] = H[i];
      max = Math.max(max, H[i]);
      min = Math.min(min, H[i]);
    }
    const dp = max - 1;
    const ds = -min;
    const S = 4 / (Math.sqrt(1 + dp + ds) + Math.sqrt(1 - dp + ds)) ** 2;
    if (!Number.isFinite(S)) {
      throw new RangeError("minimumPhase: method 'hilbert' needs a passband gain near 1");
    }
    // The small offset keeps the logarithm finite.
    for (let i = 0; i < nFft; i++) H[i] = Math.sqrt(Math.max(0, (H[i] + ds) * S)) + 1e-10;
    const cep = fftExactFloat64(H.map(Math.log), undefined, true);
    const re = new Float64Array(nFft);
    const im = new Float64Array(nFft);
    for (let i = 1; i < nFft; i++) {
      const sign = i < mid ? 1 : i > mid ? -1 : 0;
      re[i] = sign * cep.real[i];
      im[i] = sign * cep.imag[i];
    }
    return exponentialResponse(re, im, H, nOut);
  }

  const mag = new Float64Array(nFft);
  let smallest = Infinity;
  for (let i = 0; i < nFft; i++) {
    mag[i] = Math.hypot(spectrum.real[i], spectrum.imag[i]);
    if (mag[i] > 0 && mag[i] < smallest) smallest = mag[i];
  }
  for (let i = 0; i < nFft; i++) mag[i] = Math.log(mag[i] + 1e-7 * smallest) * (half ? 0.5 : 1);
  const cep = fftExactFloat64(mag, undefined, true).real;
  // Fold the cepstrum: double the positive quefrencies and clear the negative ones.
  const folded = new Float64Array(nFft);
  folded[0] = cep[0];
  for (let i = 1; i < mid; i++) folded[i] = 2 * cep[i];
  folded[mid] = cep[mid] * (1 + (nFft % 2));
  return exponentialResponse(folded, undefined, undefined, nOut);
}

/** First `count` real samples of `ifft(magnitude * exp(fft(re + i im)))`. */
function exponentialResponse(
  re: Float64Array,
  im: Float64Array | undefined,
  magnitude: Float64Array | undefined,
  count: number
): number[] {
  const log = fftExactFloat64(re, im, false);
  const outRe = new Float64Array(re.length);
  const outIm = new Float64Array(re.length);
  for (let i = 0; i < re.length; i++) {
    const r = Math.exp(log.real[i]) * (magnitude === undefined ? 1 : magnitude[i]);
    outRe[i] = r * Math.cos(log.imag[i]);
    outIm[i] = r * Math.sin(log.imag[i]);
  }
  return Array.from(fftExactFloat64(outRe, outIm, true).real.subarray(0, count));
}
