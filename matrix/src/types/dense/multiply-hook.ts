import type { Matrix } from '../Matrix.js';

/**
 * Backend acceleration hook for dense matrix multiplication (`a · b`).
 *
 * Returns a row-major `Float64Array` holding the product when an accelerated
 * backend handles the call, or `null` to fall through to `gemmF64` with zero
 * wrapper allocations.
 */
export type DenseMultiplyHook = (
  a: Matrix<number>,
  b: Matrix<number>,
  flops: number
) => Float64Array | null;

/**
 * Predicate reporting whether accelerated dense matrix multiplication is ready
 * to dispatch (WASM initialized, enabled in config, and deterministic mode off).
 */
export type DenseMultiplyReadyHook = () => boolean;

let denseMultiplyHook: DenseMultiplyHook | null = null;
let denseMultiplyReadyHook: DenseMultiplyReadyHook | null = null;

/**
 * Register the backend dispatch hook used by `dense/arithmetic.ts` (`multiply`).
 *
 * Internal registration seam: invoked at module load by `backends/register-backends.ts`
 * so `DenseMatrix.multiply` can dispatch to `wasmBackend.multiply` without introducing
 * a `DenseMatrix → BackendManager → DenseMatrix` import cycle. Not re-exported from
 * the package root.
 *
 * @param hook - Hook function to install, or `null` to clear.
 */
export function registerDenseMultiplyHook(hook: DenseMultiplyHook | null): void {
  denseMultiplyHook = hook;
}

/**
 * Register the readiness predicate paired with {@link registerDenseMultiplyHook}.
 *
 * Allows decomposition kernels (`lu`, `cholesky`, `qr`) to select their blocked
 * WASM-GEMM path only when the WASM backend is ready, enabled, and not in
 * deterministic mode — without importing `BackendManager` or `backends/`.
 *
 * @param hook - Predicate returning true when WASM GEMM is active, or `null` to clear.
 */
export function registerDenseMultiplyReadyHook(hook: DenseMultiplyReadyHook | null): void {
  denseMultiplyReadyHook = hook;
}

/**
 * Report whether accelerated dense matrix multiplication is currently active.
 *
 * @returns `true` when the WASM multiply backend is initialized, enabled, and
 *   deterministic mode is disabled; `false` otherwise.
 */
export function isDenseMultiplyReady(): boolean {
  return denseMultiplyReadyHook !== null && denseMultiplyReadyHook();
}

/**
 * Attempt accelerated dense matrix multiplication via the registered hook.
 *
 * Returns `null` when no hook is registered or when the hook declines (sub-threshold
 * flop count, backend not ready, deterministic mode enabled, or non-dense operand).
 *
 * @param a - Left matrix operand.
 * @param b - Right matrix operand.
 * @param flops - Multiply-add count `a.rows * a.cols * b.cols`.
 * @returns Row-major product buffer, or `null` to run `gemmF64`.
 */
export function tryDenseMultiply(
  a: Matrix<number>,
  b: Matrix<number>,
  flops: number
): Float64Array | null {
  return denseMultiplyHook === null ? null : denseMultiplyHook(a, b, flops);
}
