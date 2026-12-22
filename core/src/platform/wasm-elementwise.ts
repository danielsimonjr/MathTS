/**
 * WASM bridge for unary elementwise transcendental array ops.
 *
 * The AssemblyScript pointer-ABI kernels `array_<op>_ptr(inPtr, outPtr, n)` are
 * the WASM elementwise path: a single signature with self-managed scratch-region
 * marshalling. They remain net-faster than V8's `Math.*` over a `Float64Array`
 * — even including the JS→wasm copy-in and wasm→JS copy-out — for the expensive
 * transcendentals.
 * Benchmarked (`tools/benchmark/wasm/elementwise.bench.mjs`,
 * `npm run bench:elementwise`), n >= 1024, vs plain JS (the current path: these
 * ops have threshold `'never'` in ComputePool, so they run synchronously in JS):
 *
 *   abs 2.7–5.1x · sin 1.6–2.4x · cos 1.6–2.2x · exp 1.4–2.1x · log 1.5–2.2x · tan 1.35–1.9x
 *
 * `sqrt` is NOT included — JS hardware `Math.sqrt` beats wasm+copy (0.5–0.66x).
 *
 * Dispatch order: AS WASM pointer kernel (above threshold and allowed by
 * {@link wasmPolicyAllows}) → JS fallback (returns null so the caller uses its
 * existing JS/parallel path).
 */

import type { WasmMemoryHandle } from './platform-types.js';
import { getLoadedWasmModule } from './wasm-loader.js';
import { wasmPolicyAllows } from './wasm-policy.js';

/** Element-count threshold above which the WASM kernel beats JS. */
export const WASM_ELEMENTWISE_THRESHOLD = 1024;

/**
 * Unary ops with an `array_<op>_ptr` kernel that is benchmark-confirmed
 * net-faster than JS (see tools/benchmark/wasm/{elementwise,transcendental}.bench.mjs).
 * Excluded after measuring (JS wins): sqrt, cbrt, asin, acos, cosh, asinh, acosh.
 */
export const WASM_ELEMENTWISE_OPS = [
  'abs',
  'sin',
  'cos',
  'tan',
  'exp',
  'log',
  // extended transcendentals (Tier 1, all win at every benchmarked size)
  'atan',
  'sinh',
  'tanh',
  'atanh',
  'expm1',
  'log1p',
  'log2',
  'log10',
  'sec',
  'csc',
  'cot',
  // expensive special with an existing libm kernel (Tier 2, ~5–7× — its JS is a
  // continued-fraction scalar, far costlier than Math.*)
  'erfc',
] as const;

/** Name of an element-wise operation that has a WebAssembly kernel. */
export type WasmElementwiseOp = (typeof WASM_ELEMENTWISE_OPS)[number];

/** Pointer-ABI unary kernel: `fn(inPtr, outPtr, n)` writes `n` results to `outPtr`. */
type ElementwisePtrKernel = (inPtr: number, outPtr: number, n: number) => void;

/** AS pointer kernel export name for an op, e.g. `array_sin_ptr`. */
const kernelName = (op: WasmElementwiseOp): string => `array_${op}_ptr`;

// ---------------------------------------------------------------------------
// Self-managed scratch region (pointer-ABI elementwise + fusion path).
//
// Keyed by `(scratchMem, scratchBase)` so reloading a fresh WebAssembly.Memory
// instance after `wasmLoader.reset()` automatically re-captures the base past
// static data + heap instead of reusing a detached memory's stale byteLength.
// ---------------------------------------------------------------------------

let scratchMem: WebAssembly.Memory | null = null;
let scratchBase = -1;

function ensureScratch(mem: WebAssembly.Memory, need: number): number {
  if (scratchMem !== mem || scratchBase < 0) {
    scratchMem = mem;
    scratchBase = (mem.buffer.byteLength + 7) & ~7;
  }
  if (scratchBase + need > mem.buffer.byteLength) {
    mem.grow(Math.ceil((scratchBase + need - mem.buffer.byteLength) / 65536));
  }
  return scratchBase;
}

/**
 * Reserve at least `need` bytes in the shared pointer-ABI scratch region past static data + heap.
 * Grows linear memory only when a larger request arrives; resets automatically on new `Memory`.
 *
 * The parameter is typed {@link WasmMemoryHandle} so the published declaration does not name the
 * `WebAssembly` namespace (consumers without the DOM lib or `@types/node` must still compile it).
 * Inside this repository that alias is the real `WebAssembly.Memory`.
 */
export function ensureWasmScratch(mem: WasmMemoryHandle, need: number): number {
  return ensureScratch(mem, need);
}

/**
 * Reset the cached elementwise scratch base. Primarily useful in tests that reuse the
 * same `WebAssembly.Memory` instance; switching to a new `WebAssembly.Memory` resets
 * automatically.
 */
export function resetElementwiseScratch(): void {
  scratchMem = null;
  scratchBase = -1;
}

function runElementwiseChainPtr(
  mem: WebAssembly.Memory,
  fns: ElementwisePtrKernel[],
  xs: Float64Array
): Float64Array | null {
  const n = xs.length;
  try {
    const need = 2 * n * 8; // two ping-pong buffers
    const base = ensureScratch(mem, need);
    const bufA = base;
    const bufB = base + n * 8;
    new Float64Array(mem.buffer, bufA, n).set(xs);
    let cur = bufA;
    let other = bufB;
    for (const fn of fns) {
      fn(cur, other, n);
      const t = cur;
      cur = other;
      other = t;
    }
    const result = new Float64Array(n);
    result.set(new Float64Array(mem.buffer, cur, n));
    return result;
  } catch {
    return null;
  }
}

/**
 * Apply a unary elementwise op over `xs` via the AS `array_<op>_ptr` kernel.
 * Returns the result, or `null` (below threshold, wasm unavailable, kernel
 * missing, or any failure) — in which case the caller uses its JS/parallel path.
 * Never throws.
 *
 * @param op - Elementwise operation name in {@link WASM_ELEMENTWISE_OPS}.
 * @param xs - Input `Float64Array` (not mutated).
 * @returns A new `Float64Array` with the kernel output, or `null` to fall back to JS.
 */
export function elementwiseUnaryDispatch(
  op: WasmElementwiseOp,
  xs: Float64Array
): Float64Array | null {
  const n = xs.length;
  if (n < WASM_ELEMENTWISE_THRESHOLD || !wasmPolicyAllows(kernelName(op), n)) return null;
  const wasm = getLoadedWasmModule();
  if (!wasm) return null;
  const fn = wasm[kernelName(op)];
  const mem = wasm.memory;
  if (
    typeof fn !== 'function' ||
    typeof WebAssembly === 'undefined' ||
    !(mem instanceof WebAssembly.Memory)
  ) {
    return null;
  }
  return runElementwiseChainPtr(mem, [fn as ElementwisePtrKernel], xs);
}

/**
 * Op-fusion (Tier 3): apply a *chain* of unary ops with the data resident in
 * wasm memory the whole time — one copy-in, one copy-out, regardless of chain
 * length. `fuseUnaryChain([sin, exp])` computes `exp(sin(x))` paying the JS↔wasm
 * transfer once instead of once per op. Returns null (caller applies the chain
 * in JS) below threshold, when wasm is unavailable, or any kernel is missing.
 * Never throws.
 *
 * @param ops - Ordered list of elementwise operations to apply left-to-right.
 * @param xs - Input `Float64Array` (not mutated).
 * @returns A new `Float64Array` with the fused result, or `null` to fall back to JS.
 */
export function elementwiseChainDispatch(
  ops: WasmElementwiseOp[],
  xs: Float64Array
): Float64Array | null {
  const n = xs.length;
  if (ops.length === 0 || n < WASM_ELEMENTWISE_THRESHOLD) return null;
  // A chain keeps its data in WASM memory between kernels, so it is measured and allowed
  // as a whole (`fused_chain`), not op by op.
  if (!wasmPolicyAllows('fused_chain', n)) return null;
  const wasm = getLoadedWasmModule();
  if (!wasm) return null;
  const mem = wasm.memory;
  if (typeof WebAssembly === 'undefined' || !(mem instanceof WebAssembly.Memory)) return null;
  const kernels: ElementwisePtrKernel[] = [];
  for (const op of ops) {
    const fn = wasm[kernelName(op)];
    if (typeof fn !== 'function') return null;
    kernels.push(fn as ElementwisePtrKernel);
  }
  return runElementwiseChainPtr(mem, kernels, xs);
}
