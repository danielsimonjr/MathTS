/**
 * Constant overlap-add test of a window (`iscola`).
 *
 * @packageDocumentation
 */
import {
  finiteSignal,
  integerInRange,
  oneOf,
  type SignalInput,
} from '../spectral/spectral-options.js';

/** Result of {@link iscola}. */
export interface IscolaResult {
  /** Whether the overlapped windows have a constant sum. */
  isCola: boolean;
  /** Median of the sum over one hop. */
  median: number;
  /** Largest deviation of the sum from the median. */
  maxDeviation: number;
}

/**
 * Whether a window meets the constant overlap-add (COLA) condition, matching MATLAB
 * `[tf, m, maxDeviation] = iscola(window, noverlap, method)`.
 *
 * With `'ola'` the shifted windows must have a constant sum, with `'wola'` (weighted overlap-add)
 * their squares. The inverse short-time Fourier transform then is exact without a division by the
 * sum. {@link checkCOLA} is the SciPy form of the `'ola'` test.
 *
 * @param window - Window samples
 * @param noverlap - Number of samples that two adjacent segments share, less than the window length
 * @param method - `'ola'` (default) or `'wola'`
 * @param tol - Largest deviation that passes, relative to the median (default `1e-10`)
 */
export function iscola(
  window: SignalInput,
  noverlap: number,
  method: 'ola' | 'wola' = 'ola',
  tol = 1e-10
): IscolaResult {
  const fn = 'iscola';
  const w = finiteSignal(fn, window, 'window');
  integerInRange(fn, 'noverlap', noverlap, 0, w.length - 1);
  const power = oneOf(fn, 'method', method, ['ola', 'wola']) === 'ola' ? 1 : 2;
  if (typeof tol !== 'number' || !(tol >= 0)) {
    throw new RangeError(`${fn}: tol must be a non-negative number (got ${String(tol)})`);
  }
  const hop = w.length - noverlap;
  const sums = new Array<number>(hop).fill(0);
  w.forEach((v, i) => (sums[i % hop] += v ** power));
  const sorted = sums.slice().sort((a, b) => a - b);
  const median = (sorted[(hop - 1) >> 1] + sorted[hop >> 1]) / 2;
  const maxDeviation = Math.max(...sums.map((v) => Math.abs(v - median)));
  return { isCola: maxDeviation <= tol * Math.max(Math.abs(median), 1e-300), median, maxDeviation };
}
