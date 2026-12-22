/**
 * WASM bridge for unary elementwise transcendental array ops — canonical
 * implementation lives in `@danielsimonjr/mathts-core/internal`
 * (`core/src/platform/wasm-elementwise.ts`) so both `@danielsimonjr/mathts-functions`
 * and `@danielsimonjr/mathts-tensor` share one bridge, dispatch policy, and loaded
 * WASM module singleton.
 */
export {
  WASM_ELEMENTWISE_THRESHOLD,
  WASM_ELEMENTWISE_OPS,
  elementwiseUnaryDispatch,
  elementwiseChainDispatch,
  type WasmElementwiseOp,
} from '@danielsimonjr/mathts-core/internal';
