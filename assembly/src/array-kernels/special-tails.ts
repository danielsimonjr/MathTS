/**
 * Pointer-ABI array drivers for winning import-free orthogonal polynomial
 * kernels from `ops/special.ts` (Wave 1.2, #1803).
 *
 * Two-run Node v22.23.5 ABBA benchmark (2026-12-22, 1K / 16K / 131K):
 * - `chebyshev_t_ptr`: 0.22/0.40 · 0.29/0.39 · 0.30/0.29 (ships)
 * - `legendre_p_ptr`:  0.76/0.78 · 0.65/0.65 · 0.53/0.54 (ships)
 *
 * Non-winning Wave 1.2 candidates (`hermiteH`, `laguerreL`, `erfi`,
 * `expIntegralEi`, `logIntegral`) are intentionally omitted; their JS paths
 * remain the default.
 */

import { checkPairPtr } from '../ops/bounds';
import { chebyshevT, legendreP } from '../ops/special';

export function chebyshev_t_ptr(order: f64, inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, chebyshevT(order, load<f64>(inPtr + off)));
  }
}

export function legendre_p_ptr(order: f64, inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, legendreP(order, load<f64>(inPtr + off)));
  }
}
