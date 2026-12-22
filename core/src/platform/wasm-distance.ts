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
  if (nA <= 0 || nB <= 0 || d < WASM_PAIRWISE_MIN_DIM) return null;
  if (!wasmPolicyAllows('pairwise_sq_dist_ptr', nA * nB * d)) return null;
  const wasm = getLoadedWasmModule();
  if (!wasm) return null;
  const fn = wasm.pairwise_sq_dist_ptr;
  const mem = getMemory(wasm);
  if (typeof fn !== 'function' || !mem) return null;
  try {
    const aBytes = nA * d * 8;
    const bBytes = nB * d * 8;
    const outBytes = nA * nB * 8;
    const base = ensureWasmScratch(mem, aBytes + bBytes + outBytes);
    const aPtr = base;
    const bPtr = aPtr + aBytes;
    const outPtr = bPtr + bBytes;
    new Float64Array(mem.buffer, aPtr, nA * d).set(aFlat);
    new Float64Array(mem.buffer, bPtr, nB * d).set(bFlat);
    (fn as PairwiseSqDistKernel)(aPtr, bPtr, outPtr, nA, nB, d);
    const out = new Float64Array(nA * nB);
    out.set(new Float64Array(mem.buffer, outPtr, nA * nB));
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
  if (n <= 0 || d < WASM_PAIRWISE_MIN_DIM) return null;
  if (!wasmPolicyAllows('pairwise_sq_dist_ptr', n * n * d)) return null;
  const wasm = getLoadedWasmModule();
  if (!wasm) return null;
  const fn = wasm.pairwise_sq_dist_self_ptr;
  const mem = getMemory(wasm);
  if (typeof fn !== 'function' || !mem) return null;
  try {
    const aBytes = n * d * 8;
    const outBytes = n * n * 8;
    const base = ensureWasmScratch(mem, aBytes + outBytes);
    const aPtr = base;
    const outPtr = aPtr + aBytes;
    new Float64Array(mem.buffer, aPtr, n * d).set(aFlat);
    (fn as PairwiseSqDistSelfKernel)(aPtr, outPtr, n, d);
    const out = new Float64Array(n * n);
    out.set(new Float64Array(mem.buffer, outPtr, n * n));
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
  if (n <= 0 || k <= 0 || d <= 0) return null;
  if (!wasmPolicyAllows('kmeans_assign_ptr', n * k * d)) return null;
  const wasm = getLoadedWasmModule();
  if (!wasm) return null;
  const fn = wasm.kmeans_assign_ptr;
  const mem = getMemory(wasm);
  if (typeof fn !== 'function' || !mem) return null;
  try {
    const xBytes = n * d * 8;
    const cBytes = k * d * 8;
    const lBytes = n * 4;
    const base = ensureWasmScratch(mem, xBytes + cBytes + lBytes);
    const xPtr = base;
    const cPtr = xPtr + xBytes;
    const lPtr = cPtr + cBytes;
    new Float64Array(mem.buffer, xPtr, n * d).set(xFlat);
    new Float64Array(mem.buffer, cPtr, k * d).set(cFlat);
    const inertia = (fn as KmeansAssignKernel)(xPtr, cPtr, lPtr, n, k, d);
    const labels = new Int32Array(n);
    labels.set(new Int32Array(mem.buffer, lPtr, n));
    return { labels, inertia };
  } catch {
    return null;
  }
}
