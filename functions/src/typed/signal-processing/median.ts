import { optionalVectorTransform } from '../../shared/vector-transform.js';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';

/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Median Filter
// =============================================================================

/**
 * Apply a median filter to a signal, as `scipy.signal.medfilt` does.
 *
 * The signal is padded with zeros at both ends, so every window holds `n` values. A window
 * longer than the signal is allowed; its padded values are zeros.
 *
 * @param x - Input signal
 * @param n - Window size (default 3). An even size is increased by one.
 * @returns Filtered signal
 * @throws TypeError if `x` has an unsupported shape or contains an invalid sample
 * @throws RangeError if `n` is not a positive integer
 */
export const medfilt = /* @__PURE__ */ optionalVectorTransform('medfilt', 'number', medfiltArray);

function medfiltArray(x: readonly number[], n: i32 = 3): number[] {
  if (!Array.isArray(x)) x = Array.from(toSamples('medfilt', x, 'x'));
  if (!(Number.isInteger(n) && n >= 1)) {
    throw new RangeError(`medfilt: n must be a positive integer (got ${n})`);
  }
  if (n % 2 === 0) n += 1;
  const half: i32 = Math.floor(n / 2);
  const len: i32 = x.length;
  const result: number[] = new Array(len);

  for (let i: i32 = 0; i < len; i++) {
    // The in-range values of the window. The other n - window.length values are zero padding,
    // which is counted and never stored, so a huge n allocates nothing more.
    const lo: i32 = Math.max(0, i - half);
    const hi: i32 = Math.min(len - 1, i + half);
    const window: number[] = x.slice(lo, hi + 1);
    window.sort((a, b) => a - b);
    const zeros: i32 = n - window.length;
    // The sorted window with the zeros in place: the negative values, the zeros, the rest.
    let negatives: i32 = 0;
    while (negatives < window.length && window[negatives] < 0) negatives++;
    if (half < negatives) result[i] = window[half];
    else if (half < negatives + zeros) result[i] = 0;
    else result[i] = window[half - zeros];
  }

  return result;
}
