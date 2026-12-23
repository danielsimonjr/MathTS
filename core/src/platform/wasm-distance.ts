/**
 * Pointer-ABI WASM dispatch bridge for Wave 3.1 Euclidean distance & k-means kernels
 * (`pairwise_sq_dist_ptr`, `pairwise_sq_dist_self_ptr`, `kmeans_assign_ptr`).
 *
 * All functions are never-throw and return `null` whenever WASM is not loaded,
 * `wasmPolicyAllows` declines (size below measured band or deterministic mode on),
 * or any kernel export is missing — letting the caller run its exact JS path.
 */

import { getLoadedWasmModule } from './wasm-loader.js';
import { wasmPolicyAllows } from './wasm-policy.js';
import { ensureWasmScratch } from './wasm-elementwise.js';

type PairwiseSqDistKernel = (
  aPtr: number,
  bPtr: number,
  outPtr: number,
  nA: number,
  nB: number,
  d: number
) => void;

type PairwiseSqDistSelfKernel = (aPtr: number, outPtr: number, n: number, d: number) => void;

type KmeansAssignKernel = (
  xPtr: number,
  cPtr: number,
  labelsPtr: number,
  n: number,
  k: number,
  d: number
) => number;

/** Minimum feature dimension where pairwise squared-distance transfer amortizes. */
export const WASM_PAIRWISE_MIN_DIM = 16;

function getMemory(wasm: Record<string, unknown>): WebAssembly.Memory | null {
  const mem = wasm.memory;
  if (typeof WebAssembly === 'undefined' || !(mem instanceof WebAssembly.Memory)) return null;
  return mem;
}

/** Maximum byte budget for one WASM32 scratch dispatch (fits within signed i32 offsets). */
const MAX_SCRATCH_BYTES = 0x7fffffff;

/**
 * Compute `nA × nB` row-major squared Euclidean distance matrix between `aFlat` (`nA × d`)
 * and `bFlat` (`nB × d`) via `pairwise_sq_dist_ptr`. Returns `null` to fall back to JS.
 */
export function pairwiseSqDistWasm(
  aFlat: Float64Array,
  bFlat: Float64Array,
  nA: number,
  nB: number,
  d: number
): Float64Array | null {
  if (
    !Number.isInteger(nA) ||
    !Number.isInteger(nB) ||
    !Number.isInteger(d) ||
    nA <= 0 ||
    nB <= 0 ||
    d < WASM_PAIRWISE_MIN_DIM
  ) {
    return null;
  }
  const aElems = nA * d;
  const bElems = nB * d;
  const outElems = nA * nB;
  if (aFlat.length !== aElems || bFlat.length !== bElems) return null;
  const aBytes = aElems * 8;
  const bBytes = bElems * 8;
  const outBytes = outElems * 8;
  if (aBytes + bBytes + outBytes > MAX_SCRATCH_BYTES) return null;
  if (!wasmPolicyAllows('pairwise_sq_dist_ptr', nA * nB * d)) return null;
  const wasm = getLoadedWasmModule();
  if (!wasm) return null;
  const fn = wasm.pairwise_sq_dist_ptr;
  const mem = getMemory(wasm);
  if (typeof fn !== 'function' || !mem) return null;
  try {
    const base = ensureWasmScratch(mem, aBytes + bBytes + outBytes);
    const aPtr = base;
    const bPtr = aPtr + aBytes;
    const outPtr = bPtr + bBytes;
    new Float64Array(mem.buffer, aPtr, aElems).set(aFlat);
    new Float64Array(mem.buffer, bPtr, bElems).set(bFlat);
    (fn as PairwiseSqDistKernel)(aPtr, bPtr, outPtr, nA, nB, d);
    const out = new Float64Array(outElems);
    out.set(new Float64Array(mem.buffer, outPtr, outElems));
    return out;
  } catch {
    return null;
  }
}

/**
 * Compute symmetric `n × n` squared Euclidean distance matrix of `aFlat` (`n × d`)
 * against itself via `pairwise_sq_dist_self_ptr`. Returns `null` to fall back to JS.
 */
export function pairwiseSqDistSelfWasm(
  aFlat: Float64Array,
  n: number,
  d: number
): Float64Array | null {
  if (!Number.isInteger(n) || !Number.isInteger(d) || n <= 0 || d < WASM_PAIRWISE_MIN_DIM) {
    return null;
  }
  const aElems = n * d;
  const outElems = n * n;
  if (aFlat.length !== aElems) return null;
  const aBytes = aElems * 8;
  const outBytes = outElems * 8;
  if (aBytes + outBytes > MAX_SCRATCH_BYTES) return null;
  if (!wasmPolicyAllows('pairwise_sq_dist_ptr', n * n * d)) return null;
  const wasm = getLoadedWasmModule();
  if (!wasm) return null;
  const fn = wasm.pairwise_sq_dist_self_ptr;
  const mem = getMemory(wasm);
  if (typeof fn !== 'function' || !mem) return null;
  try {
    const base = ensureWasmScratch(mem, aBytes + outBytes);
    const aPtr = base;
    const outPtr = aPtr + aBytes;
    new Float64Array(mem.buffer, aPtr, aElems).set(aFlat);
    (fn as PairwiseSqDistSelfKernel)(aPtr, outPtr, n, d);
    const out = new Float64Array(outElems);
    out.set(new Float64Array(mem.buffer, outPtr, outElems));
    return out;
  } catch {
    return null;
  }
}

/**
 * Run one fused k-means assignment step in WASM via `kmeans_assign_ptr`, returning
 * per-point cluster labels and total squared-distance inertia, or `null` to fall back to JS.
 */
export function kmeansAssignWasm(
  xFlat: Float64Array,
  cFlat: Float64Array,
  n: number,
  k: number,
  d: number
): { labels: Int32Array; inertia: number } | null {
  if (
    !Number.isInteger(n) ||
    !Number.isInteger(k) ||
    !Number.isInteger(d) ||
    n <= 0 ||
    k <= 0 ||
    d <= 0
  ) {
    return null;
  }
  const xElems = n * d;
  const cElems = k * d;
  if (xFlat.length !== xElems || cFlat.length !== cElems) return null;
  const xBytes = xElems * 8;
  const cBytes = cElems * 8;
  const lBytes = n * 4;
  if (xBytes + cBytes + lBytes > MAX_SCRATCH_BYTES) return null;
  if (!wasmPolicyAllows('kmeans_assign_ptr', n * k * d)) return null;
  const wasm = getLoadedWasmModule();
  if (!wasm) return null;
  const fn = wasm.kmeans_assign_ptr;
  const mem = getMemory(wasm);
  if (typeof fn !== 'function' || !mem) return null;
  try {
    const base = ensureWasmScratch(mem, xBytes + cBytes + lBytes);
    const xPtr = base;
    const cPtr = xPtr + xBytes;
    const lPtr = cPtr + cBytes;
    new Float64Array(mem.buffer, xPtr, xElems).set(xFlat);
    new Float64Array(mem.buffer, cPtr, cElems).set(cFlat);
    const inertia = (fn as KmeansAssignKernel)(xPtr, cPtr, lPtr, n, k, d);
    const labels = new Int32Array(n);
    labels.set(new Int32Array(mem.buffer, lPtr, n));
    return { labels, inertia };
  } catch {
    return null;
  }
}
