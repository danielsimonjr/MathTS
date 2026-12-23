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
import { getLoadedWasmModule, getWasmScratchAllocator } from './wasm-loader.js';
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
// For AssemblyScript memories (which expose `__new`), scratch is allocated
// through `__new` so the stub bump allocator advances past it and cannot
// place managed headers/buffers inside the scratch region. For raw mock
// memories without an allocator, scratch starts past the initial byteLength
// and grows via `mem.grow`. Cached per `WebAssembly.Memory` instance via a
// WeakMap so reloading a module never reuses a stale pointer.
// ---------------------------------------------------------------------------

/** Maximum byte count accepted by `ensureWasmScratch` (fits within WASM32 signed i32). */
const MAX_WASM_SCRATCH_BYTES = 0x7fffffff;

interface ScratchRegion {
  ptr: number;
  capacity: number;
  managed: boolean;
  release?: () => void;
}

let scratchRegions = new WeakMap<WebAssembly.Memory, ScratchRegion>();
const scratchReleases = new Set<() => void>();

function releaseScratchRegion(region: ScratchRegion | undefined): void {
  if (!region?.release) return;
  const release = region.release;
  region.release = undefined;
  scratchReleases.delete(release);
  release();
}

function ensureScratch(mem: WebAssembly.Memory, need: number): number {
  if (!Number.isInteger(need) || need < 0 || need > MAX_WASM_SCRATCH_BYTES) {
    throw new RangeError(
      `ensureWasmScratch: need must be an integer in [0, ${MAX_WASM_SCRATCH_BYTES}] (got ${need})`
    );
  }
  const alloc = getWasmScratchAllocator(mem);
  const existing = scratchRegions.get(mem);

  if (alloc) {
    if (
      existing &&
      existing.managed &&
      existing.capacity >= need &&
      existing.ptr + need <= mem.buffer.byteLength
    ) {
      return existing.ptr;
    }
    // Allocate through AS `__new` (id=1 = ArrayBuffer, 16-byte aligned) so the stub
    // bump allocator advances past this scratch region and never overlaps it with
    // pooled managed buffers or headers.
    const allocBytes = Math.max(16, need);
    const rawPtr = alloc.__new(allocBytes, 1) >>> 0;
    const ptr = alloc.__pin ? alloc.__pin(rawPtr) >>> 0 : rawPtr;
    if (ptr + need > mem.buffer.byteLength) {
      if (alloc.__unpin) alloc.__unpin(ptr);
      throw new RangeError('ensureWasmScratch: allocated scratch exceeds linear memory');
    }
    releaseScratchRegion(existing);
    const release = alloc.__unpin
      ? () => {
          alloc.__unpin?.(ptr);
        }
      : undefined;
    if (release) scratchReleases.add(release);
    scratchRegions.set(mem, { ptr, capacity: allocBytes, managed: true, release });
    return ptr;
  }

  let base: number;
  if (existing && !existing.managed) {
    base = existing.ptr;
  } else {
    base = (mem.buffer.byteLength + 7) & ~7;
    scratchRegions.set(mem, { ptr: base, capacity: 0, managed: false });
  }
  if (base + need > MAX_WASM_SCRATCH_BYTES) {
    throw new RangeError('ensureWasmScratch: requested scratch exceeds 32-bit linear memory');
  }
  if (base + need > mem.buffer.byteLength) {
    mem.grow(Math.ceil((base + need - mem.buffer.byteLength) / 65536));
  }
  return base;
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
  for (const release of scratchReleases) release();
  scratchReleases.clear();
  scratchRegions = new WeakMap();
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
