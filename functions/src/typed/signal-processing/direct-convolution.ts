import { binaryVectorTransform } from '../../shared/vector-transform.js';
import { crossCorrelationValues } from './helpers.js';

// =============================================================================
// Convolution / Correlation Aliases (if not already exported as plain functions)
// =============================================================================

/**
 * Direct convolution of two signals (alias for sequential use).
 *
 * @param a - First signal
 * @param b - Second signal
 * @returns Convolution result (length a.length + b.length - 1)
 */
export const convolve = /* @__PURE__ */ binaryVectorTransform(
  'convolve',
  (a: number[], b: number[]): number[] => {
    const na: i32 = a.length;
    const nb: i32 = b.length;
    if (na === 0 || nb === 0) return [];
    const len: i32 = na + nb - 1;
    const result: number[] = new Array(len).fill(0);
    for (let i: i32 = 0; i < na; i++) {
      for (let j: i32 = 0; j < nb; j++) {
        result[i + j] += a[i] * b[j];
      }
    }
    return result;
  }
);

/**
 * Cross-correlation of two signals (alias).
 *
 * @param a - First signal
 * @param b - Second signal
 * @returns Cross-correlation result
 */
export const correlate = /* @__PURE__ */ binaryVectorTransform('correlate', crossCorrelationValues);
