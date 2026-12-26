import { windowFunctionCore } from '../../signal/spectral/spectral-segments.js';

/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Window Functions
// =============================================================================

/** Options for {@link windowFunction}. */
export interface WindowFunctionOptions {
  /** Use the DFT-periodic window (period `n`) instead of symmetric (period `n - 1`). Default `false`. */
  periodic?: boolean;
  /** Symmetric window flag (inverse of `periodic`). Default `true`. */
  sym?: boolean;
}

/**
 * Generate a window function of given type and length.
 *
 * Accepts `(length, type, opts?)` or SciPy-style `(type, length, opts?)`.
 *
 * Coefficients default to the **symmetric** window (`sym = true`, period `n - 1`), so the first
 * and last taps match. Pass `{ periodic: true }` or `{ sym: false }` for the DFT-periodic form
 * (period `n`).
 *
 * @param n - Window length (or window type string in SciPy argument order)
 * @param type - Window type: `'hamming' | 'hann' | 'blackman' | 'rectangular' | 'boxcar' | 'bartlett'` (or length when `n` is a string)
 * @param opts - Optional `{ periodic?, sym? }` window symmetry configuration
 * @returns Window coefficients
 */
export function windowFunction(
  n: i32 | string,
  type?: string | i32,
  opts?: WindowFunctionOptions
): number[] {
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
  let periodic = false;
  if (opts !== undefined) {
    if (typeof opts !== 'object' || opts === null || Array.isArray(opts)) {
      throw new TypeError('windowFunction: options must be a plain object');
    }
    if (opts.periodic !== undefined) {
      if (typeof opts.periodic !== 'boolean') {
        throw new TypeError('windowFunction: opts.periodic must be a boolean');
      }
      periodic = opts.periodic;
    } else if (opts.sym !== undefined) {
      if (typeof opts.sym !== 'boolean') {
        throw new TypeError('windowFunction: opts.sym must be a boolean');
      }
      periodic = !opts.sym;
    }
  }
  return windowFunctionCore(length, winType, periodic);
}
