import { moduleProvider } from '../../module.js';
import { makeUnaryArrayDispatch } from '../../bridges/common.js';
import { lgammaScalar } from '../scalars.js';
import { WASM_SPECIAL_THRESHOLD } from './threshold.js';

// ---------------------------------------------------------------------------
// lgamma array kernel (Slice 5.8)
//
// lgamma(x) = log Gamma(x).  Poles at non-positive integers → +Infinity.
// Negative non-integer: reflection formula already handled in both the AS
// kernel and the JS fallback.
// ---------------------------------------------------------------------------

/** JS fallback: lgamma(x) applied element-wise (`lgammaScalar`, the algorithm of the AS kernel, #1872). */
export function lgammaJS(xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i = 0; i < xs.length; i++) out[i] = lgammaScalar(xs[i]);
  return out;
}

/**
 * Dispatch lgamma over an array — bridge at WASM_SPECIAL_THRESHOLD, AS only when
 * `wasmPolicyAllows('lgamma_f64', n)` (n ≥ 131_072 per `policy.ts`), else `lgammaJS`.
 */
export const lgammaDispatch = makeUnaryArrayDispatch({
  threshold: WASM_SPECIAL_THRESHOLD,
  name: 'lgamma_f64',
  js: lgammaJS,
});

/**
 * Test-only alias for lgamma reset (uses same singleton).
 */
export function resetLgammaWasm(): void {
  moduleProvider?.reset();
}
