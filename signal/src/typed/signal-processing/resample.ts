import { signalVectorFunction } from '@danielsimonjr/mathts-geometry/internal';
import { assertAllocSize } from '../../shared/limits.js';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import { fftExactFloat64 } from '../../signal/transforms/fft-core-f64.js';
import { resamplePoly, type ResamplePolyOptions } from '../../signal/filters/smoothing-extra.js';

/** 64-bit float (default for decimals) */
type f64 = number;
/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Resample
// =============================================================================

/** Options for {@link resample} when passing `(x, up, down, opts)`. */
export interface ResampleOptions extends ResamplePolyOptions {
  /** Resampling method: `'linear'` (default for 3-arg call) or `'poly'` (anti-aliased polyphase FIR). */
  method?: 'linear' | 'poly';
}

/**
 * Fourier resample to a target length (SciPy `signal.resample` for real inputs).
 *
 * @param x - Input signal (treated as one period)
 * @param num - Target number of samples
 */
function resampleFftToLength(x: number[], num: i32): number[] {
  const n_x: i32 = x.length;
  if (n_x === 0) return [];
  if (num === n_x) return x.slice();
  if (num < 1 || !Number.isInteger(num)) {
    throw new TypeError('resample(x, num): num must be a positive integer');
  }

  const s_fac: f64 = n_x / num;
  const m: i32 = Math.min(num, n_x);
  const m2: i32 = Math.floor(m / 2) + 1;

  const realIn = new Float64Array(n_x);
  const imagIn = new Float64Array(n_x);
  for (let i: i32 = 0; i < n_x; i++) realIn[i] = x[i]!;
  const spec = fftExactFloat64(realIn, imagIn, false);

  const halfRe = new Float64Array(m2);
  const halfIm = new Float64Array(m2);
  for (let k: i32 = 0; k < m2; k++) {
    halfRe[k] = spec.real[k]! / s_fac;
    halfIm[k] = spec.imag[k]! / s_fac;
  }
  if (m % 2 === 0 && num !== n_x) {
    const k: i32 = Math.floor(m / 2);
    halfRe[k] = halfRe[k]! * (num < n_x ? 2 : 0.5);
    halfIm[k] = halfIm[k]! * (num < n_x ? 2 : 0.5);
  }

  const fullRe = new Float64Array(num);
  const fullIm = new Float64Array(num);
  for (let k: i32 = 0; k < m2; k++) {
    fullRe[k] = halfRe[k]!;
    fullIm[k] = halfIm[k]!;
  }
  for (let k: i32 = 1; k <= Math.floor((num - 1) / 2); k++) {
    fullRe[num - k] = fullRe[k]!;
    fullIm[num - k] = -fullIm[k]!;
  }

  const outSpec = fftExactFloat64(fullRe, fullIm, true);
  const result: number[] = new Array(num);
  for (let i: i32 = 0; i < num; i++) result[i] = outSpec.real[i];
  return result;
}

/**
 * Linear resample by changing sample rate (not SciPy `signal.resample`).
 */
function resampleLinear(x: number[], newRate: f64, oldRate: f64): number[] {
  const ratio: f64 = oldRate / newRate;
  const newLen: i32 = Math.round(x.length / ratio);
  assertAllocSize('resample', [newLen]);
  const result: number[] = new Array(newLen);

  for (let i: i32 = 0; i < newLen; i++) {
    const srcIdx: f64 = i * ratio;
    const lo: i32 = Math.floor(srcIdx);
    const hi: i32 = Math.min(lo + 1, x.length - 1);
    const frac: f64 = srcIdx - lo;
    result[i] = x[lo] * (1 - frac) + x[hi] * frac;
  }

  return result;
}

/**
 * Resample a signal.
 *
 * - `resample(x, num)` — SciPy Fourier method to `num` samples (real input).
 * - `resample(x, newRate, oldRate)` — linear interpolation between sample rates.
 * - `resample(x, up, down, { method: 'poly', ... })` — anti-aliased polyphase FIR resampling
 *   (delegating to {@link resamplePoly}).
 *
 * @param x - Input signal
 * @param newRate - Target length (2-arg), target sample rate (3-arg), or upsampling factor (`method: 'poly'`)
 * @param oldRate - Original sample rate (linear mode) or downsampling factor (`method: 'poly'`)
 * @param opts - Optional {@link ResampleOptions}
 * @returns Resampled signal
 */
export const resample = /* @__PURE__ */ signalVectorFunction(
  'resample',
  ['any, number', 'any, number, number | undefined', 'any, number, number, Object | undefined'],
  resampleArray
);

function resampleArray(x: number[], newRate: f64, oldRate?: f64, opts?: ResampleOptions): number[] {
  toSamples('resample', x, 'x');
  if (oldRate === undefined) {
    if (!Number.isFinite(newRate) || !Number.isInteger(newRate) || newRate < 1) {
      throw new TypeError(
        'resample(x, num): num must be a positive integer (SciPy Fourier resample), or pass resample(x, newRate, oldRate) for linear rate interpolation'
      );
    }
    assertAllocSize('resample', [newRate]);
    return resampleFftToLength(x, newRate);
  }
  if (opts?.method === 'poly') {
    return resamplePoly(x, newRate, oldRate, opts);
  }
  if (opts?.method !== undefined && opts.method !== 'linear') {
    throw new RangeError(
      `resample: method must be 'linear' or 'poly', got '${String(opts.method)}'`
    );
  }
  if (!Number.isFinite(oldRate) || oldRate <= 0 || !Number.isFinite(newRate) || newRate <= 0) {
    throw new TypeError(
      'resample(x, newRate, oldRate): both rates must be finite positive numbers'
    );
  }
  return resampleLinear(x, newRate, oldRate);
}
