import { windowFunctionCore } from '../../signal/spectral/spectral-segments.js';

/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Window Functions
// =============================================================================

/**
 * Generate a window function of given type and length.
 *
 * Accepts `(length, type)` or SciPy-style `(type, length)`.
 *
 * Coefficients are the **symmetric** window (`scipy.signal.windows.*` with `sym=True`,
 * and `scipy.signal.get_window(type, n)`): the cosine period is `n - 1`, so the first
 * and last taps match. The periodic form (`sym=False`, period `n`) is not this function.
 *
 * @param n - Window length
 * @param type - Window type: 'hamming' | 'hann' | 'blackman' | 'rectangular' | 'bartlett'
 * @returns Window coefficients
 */
export function windowFunction(n: i32 | string, type?: string | i32): number[] {
  let length: i32;
  let winType: string;
  if (typeof n === 'string') {
    winType = n;
    if (typeof type !== 'number' || !Number.isInteger(type) || type < 1) {
      throw new TypeError(
        'windowFunction(type, length): length must be a positive integer (or call windowFunction(length, type))'
      );
    }
    length = type;
  } else {
    length = n;
    if (typeof type !== 'string' || type.length === 0) {
      throw new TypeError('windowFunction(length, type): type must be a non-empty string');
    }
    winType = type;
  }
  return windowFunctionCore(length, winType);
}
