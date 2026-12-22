/**
 * Pointer-ABI WASM dispatch bridge for orthogonal-polynomial array drivers
 * (`chebyshev_t_ptr`, `legendre_p_ptr`, Wave 1.2, #1803).
 *
 * Uses the shared zero-alloc pointer-ABI scratch region (`runUnaryPtr`) by
 * binding the integer order into a unary pointer wrapper. Falls back to the
 * JS implementation whenever the module is not loaded, `wasmPolicyAllows`
 * declines (size < 1024 or deterministic mode on), or `order` is outside
 * `[2, 2147483646]` where AS and JS match line-for-line.
 */

import { getWasm, runUnaryPtr } from '../../bridges/common.js';
import { wasmPolicyAllows } from '../../policy.js';
import { WASM_SPECIAL_THRESHOLD } from './threshold.js';

const ORDER_MAX_I32 = 2147483646;

function runOrderPtr(
  kernelName: 'chebyshev_t_ptr' | 'legendre_p_ptr',
  order: number,
  xs: Float64Array,
  jsFallback: (n: number, x: Float64Array) => Float64Array
): Float64Array {
  const len = xs.length;
  if (
    len >= WASM_SPECIAL_THRESHOLD &&
    Number.isFinite(order) &&
    wasmPolicyAllows(kernelName, len)
  ) {
    const ni = Math.round(order);
    if (ni >= 2 && ni <= ORDER_MAX_I32) {
      const wasm = getWasm();
      const orderFn = wasm?.[kernelName];
      if (wasm && typeof orderFn === 'function') {
        const out = runUnaryPtr(
          wasm.memory,
          (inPtr, outPtr, n) => orderFn(ni, inPtr, outPtr, n),
          xs
        );
        if (out !== null) return out;
      }
    }
  }
  return jsFallback(order, xs);
}

/**
 * Dispatch `chebyshevT(order, xs)` through `chebyshev_t_ptr` when
 * WASM is loaded and `wasmPolicyAllows('chebyshev_t_ptr', xs.length)`
 * holds (n >= 1024), falling back to `jsFallback` otherwise.
 *
 * @param order - Polynomial degree.
 * @param xs - Input vector.
 * @param jsFallback - Pure-JS fallback implementation.
 * @returns Evaluated `T_order(xs)` vector.
 */
export function chebyshevTDispatch(
  order: number,
  xs: Float64Array,
  jsFallback: (n: number, x: Float64Array) => Float64Array
): Float64Array {
  return runOrderPtr('chebyshev_t_ptr', order, xs, jsFallback);
}

/**
 * Dispatch `legendreP(order, xs)` through `legendre_p_ptr` when
 * WASM is loaded and `wasmPolicyAllows('legendre_p_ptr', xs.length)`
 * holds (n >= 1024), falling back to `jsFallback` otherwise.
 *
 * @param order - Polynomial degree.
 * @param xs - Input vector.
 * @param jsFallback - Pure-JS fallback implementation.
 * @returns Evaluated `P_order(xs)` vector.
 */
export function legendrePDispatch(
  order: number,
  xs: Float64Array,
  jsFallback: (n: number, x: Float64Array) => Float64Array
): Float64Array {
  return runOrderPtr('legendre_p_ptr', order, xs, jsFallback);
}
