import { pairwiseSum } from '@danielsimonjr/mathts-core';
/**
 * Numerical integration using the trapezoidal rule over a Float64Array.
 *
 * Synchronous at every size. The trapezoidal terms are summed with `pairwiseSum`
 * (error O(log n) instead of O(n) for a naive loop).
 *
 * @param y  - Float64Array of function values (uniform spacing h=1 unless dx provided)
 * @param dx - Optional uniform step size (default 1)
 * @returns The approximate integral
 *
 * @example
 * trapzF64(new Float64Array([0, 1, 0])) // => 1
 */
export function trapzF64(y: Float64Array, dx = 1): number {
  const n = y.length;
  if (n < 2) {
    throw new Error('trapzF64 requires at least 2 data points');
  }

  // Build array of trapezoidal terms: (y[i-1] + y[i]) * dx / 2
  const terms = new Float64Array(n - 1);
  const halfDx = dx / 2;
  for (let i = 1; i < n; i++) {
    terms[i - 1] = (y[i - 1] + y[i]) * halfDx;
  }

  return pairwiseSum(terms);
}
