/**
 * Delay between two signals: `finddelay` and `alignsignals` (MATLAB Signal Processing Toolbox).
 *
 * @packageDocumentation
 */
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';

/** Cross-correlation `sum_n x[n] y[n + d]` for `d = -maxLag .. maxLag`. */
function correlationAtDelays(x: readonly number[], y: readonly number[], maxLag: number): number[] {
  const delays = Array.from({ length: 2 * maxLag + 1 }, (_, i) => i - maxLag);
  if (Math.min(x.length, y.length) * delays.length < 1 << 20) {
    return delays.map((d) => {
      let s = 0;
      const to = Math.min(x.length, y.length - d);
      for (let n = Math.max(0, -d); n < to; n++) s += x[n] * y[n + d];
      return s;
    });
  }
  const size = 2 ** Math.ceil(Math.log2(x.length + y.length));
  const a = new Float64Array(size);
  const b = new Float64Array(size);
  a.set(x);
  b.set(y);
  const X = fftExactFloat64(a, undefined, false);
  const Y = fftExactFloat64(b, undefined, false);
  const re = X.real.map((v, k) => v * Y.real[k] + X.imag[k] * Y.imag[k]);
  const im = X.real.map((v, k) => v * Y.imag[k] - X.imag[k] * Y.real[k]);
  const c = fftExactFloat64(re, im, true).real;
  return delays.map((d) => (d >= y.length || -d >= x.length ? 0 : c[((d % size) + size) % size]));
}

/**
 * Delay of `y` relative to `x` — MATLAB `finddelay`: the shift with the largest absolute
 * normalized cross-correlation. It is positive when `y` lags `x`.
 *
 * @param x - Reference signal
 * @param y - Delayed signal
 * @param maxLag - Largest delay to consider (default `max(x.length, y.length) - 1`)
 * @returns Delay in samples; of several equal maxima the one closest to 0, and 0 when the signals
 *   are not correlated
 * @example
 * finddelay([1, 2, 3], [0, 0, 1, 2, 3]); // 2
 */
export function finddelay(x: SignalInput, y: SignalInput, maxLag?: number): number {
  const fn = 'finddelay';
  const a = finiteSignal(fn, x, 'x');
  const b = finiteSignal(fn, y, 'y');
  const limit = integerInRange(
    fn,
    'maxLag',
    maxLag ?? Math.max(a.length, b.length) - 1,
    0,
    2 ** 31
  );
  const scale = norm(a) * norm(b);
  if (scale === 0) return 0;
  const c = correlationAtDelays(a, b, limit).map((v) => Math.abs(v) / scale);
  const top = c.reduce((m, v) => Math.max(m, v), 0);
  if (top < 1e-8) return 0;
  let best = Infinity;
  c.forEach((v, i) => {
    const d = i - limit;
    // Equal maxima differ by rounding. Between +d and -d the positive delay wins.
    if (v >= top * (1 - 1e-10) && Math.abs(d) <= Math.abs(best)) best = d;
  });
  return best;
}

/** Euclidean norm without overflow. */
function norm(v: readonly number[]): number {
  const top = v.reduce((m, e) => Math.max(m, Math.abs(e)), 0);
  if (top === 0) return 0;
  return top * Math.sqrt(v.reduce((s, e) => s + (e / top) ** 2, 0));
}

/** Options for {@link alignsignals}. */
export interface AlignsignalsOptions {
  /** Largest delay to consider (default `max(x.length, y.length) - 1`). */
  maxLag?: number;
  /** Keep the length of the signal that is delayed: drop the samples that shift out of it. */
  truncate?: boolean;
}

/** Result of {@link alignsignals}. */
export interface AlignsignalsResult {
  /** First signal, with leading zeros when `delay` is positive. */
  x: number[];
  /** Second signal, with leading zeros when `delay` is negative. */
  y: number[];
  /** Delay of `y` relative to `x`, as {@link finddelay} gives it. */
  delay: number;
}

/**
 * Align two signals by delaying the earlier one — MATLAB `alignsignals`.
 *
 * @param x - First signal
 * @param y - Second signal
 * @param opts - {@link AlignsignalsOptions}
 * @returns `{ x, y, delay }`
 * @example
 * alignsignals([1, 2, 3], [0, 0, 1, 2, 3]).x; // [0, 0, 1, 2, 3]
 */
export function alignsignals(
  x: SignalInput,
  y: SignalInput,
  opts?: AlignsignalsOptions
): AlignsignalsResult {
  const fn = 'alignsignals';
  const o = checkOptions(fn, opts, ['maxLag', 'truncate']);
  const a = finiteSignal(fn, x, 'x');
  const b = finiteSignal(fn, y, 'y');
  const delay = finddelay(a, b, o.maxLag);
  const shift = (v: number[], d: number): number[] => {
    if (d <= 0) return v;
    const out = [...new Array<number>(d).fill(0), ...v];
    return o.truncate === true ? out.slice(0, v.length) : out;
  };
  return { x: shift(a, delay), y: shift(b, -delay), delay };
}
