/**
 * Shared blocked-decomposition helper for routing trailing panel updates
 * through the Wave 0.1 synchronous WASM SIMD GEMM (`tryDenseMultiply`).
 *
 * Crossover measured on two independent Node v22.23.5 runs (2026-12-22, nb=64):
 * - n=192: LU 0.76x/0.81x (JS faster), Cholesky 1.26x/1.01x, QR 2.66x/1.10x
 * - n=256: LU 2.23x/1.95x, Cholesky 1.58x/1.80x, QR 4.22x/2.73x
 * - n=384: LU 4.08x/2.47x, Cholesky 2.03x/2.11x, QR 4.98x/4.93x
 * - n=768: LU 3.31x/4.39x, Cholesky 2.33x/1.74x, QR 6.86x/5.19x
 *
 * Below `BLOCKED_DECOMP_MIN_N` (or whenever WASM is not initialized, disabled,
 * or deterministic mode is active), callers run the unblocked JS factorization.
 */

import { DenseMatrix } from '../types/DenseMatrix.js';
import { gemmF64 } from '../types/dense/gemm-f64.js';
import { isDenseMultiplyReady, tryDenseMultiply } from '../types/dense/multiply-hook.js';

/** Minimum leading dimension to engage the blocked WASM-GEMM path. */
export const BLOCKED_DECOMP_MIN_N = 256;

/** Panel block width `nb` for right-looking blocked factorizations. */
export const BLOCKED_DECOMP_BLOCK_SIZE = 64;

/**
 * Determine whether a decomposition of dimension `minDim` should take the
 * blocked WASM-GEMM path.
 *
 * @param minDim - Factorization dimension (`n` for square LU/Cholesky, `min(m, n)` for QR).
 * @returns `true` when `minDim >= BLOCKED_DECOMP_MIN_N` and WASM GEMM is ready.
 */
export function shouldUseBlockedWasm(minDim: number): boolean {
  return minDim >= BLOCKED_DECOMP_MIN_N && isDenseMultiplyReady();
}

/**
 * Multiply row-major f64 panels `A (m × k)` and `B (k × n)`, routing through
 * the synchronous WASM SIMD GEMM hook when eligible and falling back to
 * `gemmF64` for small trailing blocks below the flop threshold.
 *
 * @param aData - Row-major left panel buffer of length `m * k`.
 * @param m - Rows of A / result.
 * @param k - Inner contraction dimension.
 * @param bData - Row-major right panel buffer of length `k * n`.
 * @param n - Columns of B / result.
 * @returns Row-major product buffer of length `m * n`.
 */
export function blockedGemmF64(
  aData: Float64Array,
  m: number,
  k: number,
  bData: Float64Array,
  n: number
): Float64Array {
  const flops = m * k * n;
  const accelerated = tryDenseMultiply(
    new DenseMatrix(m, k, aData),
    new DenseMatrix(k, n, bData),
    flops
  );
  return accelerated ?? gemmF64(aData, bData, m, k, n);
}
