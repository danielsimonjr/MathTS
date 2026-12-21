import { wasmLoader } from '../../WasmLoader.js';
import { makeUnaryArrayDispatch } from '../../bridges/common.js';

import { WASM_SPECIAL_THRESHOLD } from './threshold.js';

// ---------------------------------------------------------------------------
// lgamma array kernel (Slice 5.8)
//
// lgamma(x) = log Gamma(x).  Poles at non-positive integers → +Infinity.
// Negative non-integer: reflection formula already handled in both the AS
// kernel and the JS fallback.
// ---------------------------------------------------------------------------

import { lgammaJS } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { lgammaJS };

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
  wasmLoader.reset();
}
