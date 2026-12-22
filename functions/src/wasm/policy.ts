/**
 * WASM dispatch policy — canonical implementation lives in
 * `@danielsimonjr/mathts-core/internal` (`core/src/platform/wasm-policy.ts`)
 * so both `@danielsimonjr/mathts-functions` and `@danielsimonjr/mathts-tensor`
 * share one policy table, override stack, and deterministic-mode gate.
 */
export {
  DETERMINISTIC_WASM,
  wasmPolicyAllows,
  overrideWasmPolicy,
  wasmDispatchPolicy,
  type WasmBand,
} from '@danielsimonjr/mathts-core/internal';
