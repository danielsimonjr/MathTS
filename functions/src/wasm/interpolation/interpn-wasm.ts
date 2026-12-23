/**
 * Pointer-ABI WASM dispatch bridge for Wave 3.3 N-D multilinear interpolation
 * (`interpn_linear_ptr`).
 *
 * Returns `null` whenever WASM is not loaded, `wasmPolicyAllows('interpn_linear_ptr', ...)`
 * declines, any query is out of bounds (so the JS caller produces the exact canonical
 * bounds error message), or any kernel export is missing. Never throws.
 */

import {
  ensureWasmScratch,
  getLoadedWasmModule,
  wasmPolicyAllows,
} from '@danielsimonjr/mathts-core/internal';

type InterpnLinearKernel = (
  gridsPtr: number,
  gridOffsetsPtr: number,
  gridLensPtr: number,
  stridesPtr: number,
  valsPtr: number,
  queryPtr: number,
  outPtr: number,
  dims: number,
  nQueries: number,
  locIdxPtr: number,
  locFracPtr: number
) => number;

/**
 * Evaluate regular-grid N-D multilinear interpolation via `interpn_linear_ptr`.
 *
 * @param grids - Strictly-increasing per-axis coordinate arrays.
 * @param strides - Row-major strides for `flat`.
 * @param flat - Flattened C-order grid values.
 * @param query - Query coordinate rows (`nQueries × dims`).
 * @returns Interpolated value per query point, or `null` to fall back to JS.
 */
export function interpnLinearWasm(
  grids: readonly (readonly number[])[],
  strides: readonly number[],
  flat: Float64Array,
  query: readonly (readonly number[])[]
): number[] | null {
  const dims = grids.length;
  const nQueries = query.length;
  if (dims === 0 || dims > 20 || nQueries === 0) return null;
  const work = nQueries * (1 << dims);
  if (!wasmPolicyAllows('interpn_linear_ptr', work)) return null;
  const wasm = getLoadedWasmModule();
  if (!wasm) return null;
  const fn = wasm.interpn_linear_ptr;
  const mem = wasm.memory;
  if (
    typeof fn !== 'function' ||
    typeof WebAssembly === 'undefined' ||
    !(mem instanceof WebAssembly.Memory)
  ) {
    return null;
  }
  // Verify grid, stride, and flat-value bounds before marshalling to pointer-ABI WASM.
  if (strides.length !== dims || flat.length === 0) return null;
  let gridTotal = 0;
  let maxFlatIndex = 0;
  for (let d = 0; d < dims; d++) {
    const gLen = grids[d].length;
    const stride = strides[d];
    if (gLen < 2 || !Number.isInteger(stride) || stride < 0 || stride > 0x7fffffff) {
      return null;
    }
    gridTotal += gLen;
    maxFlatIndex += (gLen - 1) * stride;
    if (!Number.isSafeInteger(maxFlatIndex) || maxFlatIndex >= flat.length) return null;
  }
  // Verify every query row has the expected dimensionality before copying.
  for (let q = 0; q < nQueries; q++) {
    if (query[q].length !== dims) return null;
  }
  const totalBytes =
    gridTotal * 8 +
    flat.length * 8 +
    nQueries * dims * 8 +
    nQueries * 8 +
    dims * 8 +
    dims * 4 * 4 +
    32;
  if (totalBytes > 0x7fffffff) return null;
  try {
    const base = ensureWasmScratch(mem, totalBytes);
    const gridsPtr = base;
    const valsPtr = gridsPtr + gridTotal * 8;
    const queryPtr = valsPtr + flat.length * 8;
    const outPtr = queryPtr + nQueries * dims * 8;
    const locFracPtr = outPtr + nQueries * 8;
    const gridOffPtr = locFracPtr + dims * 8;
    const gridLenPtr = gridOffPtr + dims * 4;
    const stridesPtr = gridLenPtr + dims * 4;
    const locIdxPtr = stridesPtr + dims * 4;

    const f64 = new Float64Array(mem.buffer);
    const i32 = new Int32Array(mem.buffer);
    let gPos = gridsPtr >>> 3;
    const gOffIdx = gridOffPtr >>> 2;
    const gLenIdx = gridLenPtr >>> 2;
    const strideIdx = stridesPtr >>> 2;
    let offset = 0;
    for (let d = 0; d < dims; d++) {
      const g = grids[d];
      i32[gOffIdx + d] = offset;
      i32[gLenIdx + d] = g.length;
      i32[strideIdx + d] = strides[d];
      for (let i = 0; i < g.length; i++) f64[gPos++] = g[i];
      offset += g.length;
    }
    f64.set(flat, valsPtr >>> 3);
    let qPos = queryPtr >>> 3;
    for (let qi = 0; qi < nQueries; qi++) {
      const row = query[qi];
      for (let d = 0; d < dims; d++) f64[qPos++] = row[d];
    }
    const status = (fn as InterpnLinearKernel)(
      gridsPtr,
      gridOffPtr,
      gridLenPtr,
      stridesPtr,
      valsPtr,
      queryPtr,
      outPtr,
      dims,
      nQueries,
      locIdxPtr,
      locFracPtr
    );
    // Out-of-bounds or NaN: fall through to JS for the exact canonical error message.
    if (status !== 0) return null;
    const outView = new Float64Array(mem.buffer, outPtr, nQueries);
    const result = new Array<number>(nQueries);
    for (let i = 0; i < nQueries; i++) result[i] = outView[i];
    return result;
  } catch {
    return null;
  }
}
