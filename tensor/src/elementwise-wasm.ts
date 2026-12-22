/**
 * Elementwise unary operations for `@danielsimonjr/mathts-tensor` (#1803 Wave 1.1b).
 *
 * Routes contiguous `'float64'` tensors through `@danielsimonjr/mathts-core/internal`'s
 * `wasmPolicyAllows` + `elementwiseUnaryDispatch` (`array_<op>_ptr` AssemblyScript
 * kernels) inside the measured `WASM_DISPATCH_POLICY` bands only:
 *
 * - `abs` (`array_abs_ptr`, `n >= 1024`; also in `DETERMINISTIC_WASM`)
 * - `log10` (`array_log10_ptr`, `n >= 1024`)
 * - `log1p` (`array_log1p_ptr`, `1024 <= n < 16384`)
 * - `sin` (`array_sin_ptr`, `16384 <= n < 65536`)
 * - `cos` (`array_cos_ptr`, `n >= 16384`)
 * - `atanh` (`array_atanh_ptr`, `n >= 16384`)
 * - `log` (`array_log_ptr`, `n >= 16384`)
 * - `sec` (`array_sec_ptr`, `16384 <= n < 1048576`)
 *
 * Guards:
 * - Never auto-loads the WASM binary (`elementwiseUnaryDispatch` returns `null`
 *   until a host explicitly loads it via `loadWasm()` or registers a module).
 * - Only dispatches when `dtype === 'float64'` and storage is C-contiguous
 *   (`isContiguous()`). Non-`'float64'` dtypes and strided/offset views stay on JS.
 * - Deterministic mode (`isDeterministic()`) is enforced by `wasmPolicyAllows`:
 *   non-bit-identical kernels fall back to JS while `array_abs_ptr` stays eligible.
 * - Any `null` return from `elementwiseUnaryDispatch` falls through cleanly to JS.
 *
 * Kept free of `Tensor.ts` imports via {@link TypedKernelConstructor}.
 */

import {
  elementwiseUnaryDispatch,
  wasmPolicyAllows,
  type WasmElementwiseOp,
} from '@danielsimonjr/mathts-core/internal';
import {
  DTYPE_META,
  allocTypedArray,
  copyStridedToContiguous,
  isComplexDtype,
  isRealFloatDtype,
  readLogicalElement,
  scalarToNumber,
  writeLogicalElement,
  type TensorDtype,
} from './dtype-core.js';
import type { TypedKernelConstructor, TypedOperand } from './kernel-types.js';

/**
 * Policy-banded `array_<op>_ptr` unary operations wired on {@link Tensor}.
 * Matches the elementwise keys present in `WASM_DISPATCH_POLICY`.
 */
export const TENSOR_WASM_UNARY_OPS = [
  'abs',
  'log10',
  'log1p',
  'sin',
  'cos',
  'atanh',
  'log',
  'sec',
] as const;

/** Name of a policy-banded elementwise unary operation wired on {@link Tensor}. */
export type TensorWasmUnaryOp = (typeof TENSOR_WASM_UNARY_OPS)[number];

/**
 * Mapping from standard built-in `Math.*` unary function references to their
 * `WasmElementwiseOp` identifiers, used by `Tensor.map` to accelerate calls
 * such as `tensor.map(Math.sin)` without overhead on custom user closures.
 */
const MATH_FN_TO_WASM_OP: ReadonlyMap<unknown, WasmElementwiseOp> = new Map<
  unknown,
  WasmElementwiseOp
>([
  [Math.abs, 'abs'],
  [Math.sin, 'sin'],
  [Math.cos, 'cos'],
  [Math.tan, 'tan'],
  [Math.exp, 'exp'],
  [Math.log, 'log'],
  [Math.atan, 'atan'],
  [Math.sinh, 'sinh'],
  [Math.tanh, 'tanh'],
  [Math.atanh, 'atanh'],
  [Math.expm1, 'expm1'],
  [Math.log1p, 'log1p'],
  [Math.log2, 'log2'],
  [Math.log10, 'log10'],
]);

/**
 * Resolve a callback passed to `Tensor.map` to a `WasmElementwiseOp` when it is
 * an exact built-in `Math.*` unary function reference, or `undefined` otherwise.
 *
 * @param fn - Callback function passed to `Tensor.map`.
 * @returns The matching `WasmElementwiseOp`, or `undefined` for custom callbacks.
 */
export function resolveMathWasmOp(fn: unknown): WasmElementwiseOp | undefined {
  return MATH_FN_TO_WASM_OP.get(fn);
}

/**
 * Attempt to execute a unary elementwise op on a contiguous `Float64Array` via
 * the loaded AssemblyScript `array_<op>_ptr` kernel inside its policy band.
 *
 * Never throws and never auto-loads the WASM binary. Returns `null` when
 * outside the op's policy band, blocked by deterministic mode, or when no WASM
 * module is loaded.
 *
 * @param op - Elementwise operation name in `WASM_ELEMENTWISE_OPS`.
 * @param input - Contiguous `Float64Array` input buffer (not mutated).
 * @returns Newly allocated `Float64Array` from WASM, or `null` to run JS.
 */
export function tryWasmUnaryFloat64(
  op: WasmElementwiseOp,
  input: Float64Array
): Float64Array | null {
  if (!wasmPolicyAllows(`array_${op}_ptr`, input.length)) {
    return null;
  }
  return elementwiseUnaryDispatch(op, input);
}

/** Scalar JavaScript fallback for secant (`1 / Math.cos(x)`). */
export function secScalar(x: number): number {
  return 1 / Math.cos(x);
}

/**
 * Elementwise absolute value kernel (`Tensor.abs`).
 *
 * Routes contiguous `'float64'` tensors through `array_abs_ptr` inside its
 * policy band (`n >= 1024`; also permitted in deterministic mode since
 * `array_abs_ptr` is bit-identical to `Math.abs`). Strided views and
 * non-`'float64'` dtypes stay on JS; complex tensors return real moduli
 * (`'complex64'` → `'float32'`, `'complex128'` → `'float64'`).
 *
 * @param TensorCtor - `Tensor` constructor for cycle-free instantiation.
 * @param input - Input tensor operand.
 * @returns New tensor containing elementwise absolute values.
 */
export function absTensorKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand
): T {
  const dtype = input.dtype;
  if (dtype === 'float64') {
    if (input.isContiguous()) {
      const src = input.rawBuffer as Float64Array;
      const wasmOut = tryWasmUnaryFloat64('abs', src);
      if (wasmOut !== null) {
        return new TensorCtor([...input.shape], wasmOut, input.axisLabels);
      }
      const out = new Float64Array(src.length);
      for (let i = 0; i < src.length; i++) out[i] = Math.abs(src[i]!);
      return new TensorCtor([...input.shape], out, input.axisLabels);
    }
    const out = copyStridedToContiguous(
      'float64',
      input.rawBuffer,
      input.shape,
      input.offset,
      input.strides
    ) as Float64Array;
    for (let i = 0; i < out.length; i++) out[i] = Math.abs(out[i]!);
    return new TensorCtor([...input.shape], out, input.axisLabels);
  }

  if (isComplexDtype(dtype)) {
    const outDtype: 'float32' | 'float64' = dtype === 'complex64' ? 'float32' : 'float64';
    const src = input.rawData as Float32Array | Float64Array;
    const size = input.size;
    const out = outDtype === 'float32' ? new Float32Array(size) : new Float64Array(size);
    for (let i = 0; i < size; i++) {
      out[i] = Math.hypot(src[i * 2]!, src[i * 2 + 1]!);
    }
    return new TensorCtor([...input.shape], out, input.axisLabels, { dtype: outDtype });
  }

  if (dtype === 'bool' || DTYPE_META[dtype].kind === 'u') {
    const out = copyStridedToContiguous(
      dtype,
      input.rawBuffer,
      input.shape,
      input.offset,
      input.strides
    );
    return new TensorCtor([...input.shape], out, input.axisLabels, { dtype });
  }

  const size = input.size;
  const src = input.rawData;
  if (dtype === 'int64') {
    const srcI64 = src as BigInt64Array;
    const out = new BigInt64Array(size);
    for (let i = 0; i < size; i++) {
      const v = srcI64[i]!;
      out[i] = v < 0n ? -v : v;
    }
    return new TensorCtor([...input.shape], out, input.axisLabels, { dtype });
  }

  const out = allocTypedArray(dtype, size);
  for (let i = 0; i < size; i++) {
    const v = scalarToNumber(readLogicalElement(dtype, src, i));
    writeLogicalElement(dtype, out, i, Math.abs(v));
  }
  return new TensorCtor([...input.shape], out, input.axisLabels, { dtype });
}

function realUnaryOutputDtype(dtype: TensorDtype): 'float16' | 'float32' | 'float64' {
  return isRealFloatDtype(dtype) ? dtype : 'float64';
}

/**
 * Real-valued unary transcendental kernel (`sin`, `cos`, `log`, `log10`,
 * `log1p`, `atanh`, `sec`).
 *
 * Routes contiguous `'float64'` tensors through `array_<op>_ptr` inside the
 * op's `WASM_DISPATCH_POLICY` band when WASM is loaded and deterministic mode
 * is off. Non-`'float64'` dtypes and strided/offset views stay on JS; real
 * float dtypes preserve their precision (`'float16'` / `'float32'`), integer
 * and `'bool'` dtypes promote to `'float64'`, and complex dtypes throw a
 * `TypeError`.
 *
 * @param TensorCtor - `Tensor` constructor for cycle-free instantiation.
 * @param input - Input tensor operand.
 * @param op - Policy-banded transcendental op name.
 * @param jsFn - Exact JavaScript scalar reference function.
 * @returns New floating-point tensor with elementwise results.
 * @throws TypeError if `input.dtype` is `'complex64'` or `'complex128'`.
 */
export function realUnaryTensorKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  op: Exclude<TensorWasmUnaryOp, 'abs'>,
  jsFn: (x: number) => number
): T {
  const dtype = input.dtype;
  if (dtype === 'float64') {
    if (input.isContiguous()) {
      const src = input.rawBuffer as Float64Array;
      const wasmOut = tryWasmUnaryFloat64(op, src);
      if (wasmOut !== null) {
        return new TensorCtor([...input.shape], wasmOut, input.axisLabels);
      }
      const out = new Float64Array(src.length);
      for (let i = 0; i < src.length; i++) out[i] = jsFn(src[i]!);
      return new TensorCtor([...input.shape], out, input.axisLabels);
    }
    const out = copyStridedToContiguous(
      'float64',
      input.rawBuffer,
      input.shape,
      input.offset,
      input.strides
    ) as Float64Array;
    for (let i = 0; i < out.length; i++) out[i] = jsFn(out[i]!);
    return new TensorCtor([...input.shape], out, input.axisLabels);
  }

  if (isComplexDtype(dtype)) {
    throw new TypeError(`Tensor.${op}: complex dtype '${dtype}' is not supported`);
  }

  const outDtype = realUnaryOutputDtype(dtype);
  const size = input.size;
  const src = input.rawData;
  const out = allocTypedArray(outDtype, size);
  for (let i = 0; i < size; i++) {
    const v = scalarToNumber(readLogicalElement(dtype, src, i));
    writeLogicalElement(outDtype, out, i, jsFn(v));
  }
  return new TensorCtor([...input.shape], out, input.axisLabels, { dtype: outDtype });
}
