/**
 * Pointer-ABI WASM dispatch bridge for Wave 3.2 CSR sparse matrix-vector and
 * centrality kernels (`csr_matvec_ptr`, `csr_pagerank_ptr`,
 * `csr_eigenvector_centrality_ptr`).
 *
 * Lives in `matrix` (beside `WASMBackend`) so both `SparseMatrix` (`matrix`)
 * and `pageRank` / `eigenvectorCentrality` (`functions`) share one bridge with
 * no `matrix -> functions` dependency edge. Checks `core`'s loaded WASM module
 * first, then any module registered by `WASMBackend.initialize()`. Never throws.
 */

import {
  ensureWasmScratch,
  getLoadedWasmModule,
  wasmPolicyAllows,
} from '@danielsimonjr/mathts-core/internal';

type CsrMatvecKernel = (
  valPtr: number,
  colPtr: number,
  rowPtr: number,
  xPtr: number,
  yPtr: number,
  rows: number
) => void;

type CsrPageRankKernel = (
  valPtr: number,
  colPtr: number,
  rowPtr: number,
  outDegPtr: number,
  rankPtr: number,
  nextPtr: number,
  n: number,
  d: number,
  maxIter: number,
  tol: number
) => number;

type CsrEigenvectorKernel = (
  valPtr: number,
  colPtr: number,
  rowPtr: number,
  vecPtr: number,
  nextPtr: number,
  n: number,
  maxIter: number,
  tol: number
) => number;

type MatrixWasmProvider = () => Record<string, unknown> | null;

let matrixWasmProvider: MatrixWasmProvider | null = null;

/**
 * Register a fallback provider for the loaded AssemblyScript module (installed by
 * `WASMBackend.initialize()` without creating a static import cycle).
 *
 * @param provider - Function returning the loaded WASM exports, or `null`.
 */
export function registerMatrixWasmModuleProvider(provider: MatrixWasmProvider | null): void {
  matrixWasmProvider = provider;
}

function getActiveWasmModule(): Record<string, unknown> | null {
  return getLoadedWasmModule() ?? matrixWasmProvider?.() ?? null;
}

function getMemory(wasm: Record<string, unknown>): WebAssembly.Memory | null {
  const mem = wasm.memory;
  if (typeof WebAssembly === 'undefined' || !(mem instanceof WebAssembly.Memory)) return null;
  return mem;
}

/** Maximum byte budget for one WASM32 scratch dispatch (fits within signed i32 offsets). */
const MAX_CSR_SCRATCH_BYTES = 0x7fffffff;

/**
 * Fast 4×-unrolled unsigned column-bound check for `csrMatvecWasm` (required because
 * `csr_matvec_ptr` does not take `x.length` as an argument; WASM validates `rowPointers`
 * monotonicity and linear-memory bounds directly).
 */
function hasValidMatvecCols(colIndices: Int32Array, nnz: number, colBound: number): boolean {
  if (colIndices.length !== nnz) return false;
  const lim = colBound >>> 0;
  let k = 0;
  const kEnd4 = nnz & ~3;
  for (; k < kEnd4; k += 4) {
    if (
      colIndices[k]! >>> 0 >= lim ||
      colIndices[k + 1]! >>> 0 >= lim ||
      colIndices[k + 2]! >>> 0 >= lim ||
      colIndices[k + 3]! >>> 0 >= lim
    ) {
      return false;
    }
  }
  for (; k < nnz; k++) {
    if (colIndices[k]! >>> 0 >= lim) return false;
  }
  return true;
}

/**
 * Compute CSR sparse matrix-vector product `y = A * x` via `csr_matvec_ptr`.
 * Returns `null` when below policy threshold, WASM is not loaded, deterministic mode
 * is active, inputs are invalid, or the export is unavailable. Never throws.
 */
export function csrMatvecWasm(
  values: Float64Array,
  colIndices: Int32Array,
  rowPointers: Int32Array,
  x: Float64Array,
  rows: number
): Float64Array | null {
  const nnz = values.length;
  if (
    !Number.isInteger(rows) ||
    rows <= 0 ||
    nnz === 0 ||
    !wasmPolicyAllows('csr_matvec_ptr', nnz)
  ) {
    return null;
  }
  if (rowPointers.length !== rows + 1 || rowPointers[rows] !== nnz) return null;
  if (!hasValidMatvecCols(colIndices, nnz, x.length)) return null;
  const valBytes = nnz * 8;
  const xBytes = x.length * 8;
  const yBytes = rows * 8;
  const colBytes = nnz * 4;
  const rowBytes = (rows + 1) * 4;
  const totalBytes = valBytes + xBytes + yBytes + colBytes + rowBytes + 16;
  if (totalBytes > MAX_CSR_SCRATCH_BYTES) return null;
  const wasm = getActiveWasmModule();
  if (!wasm) return null;
  const fn = wasm.csr_matvec_ptr;
  const mem = getMemory(wasm);
  if (typeof fn !== 'function' || !mem) return null;
  try {
    const base = ensureWasmScratch(mem, totalBytes);
    const valPtr = base;
    const xPtr = valPtr + valBytes;
    const yPtr = xPtr + xBytes;
    const colPtr = yPtr + yBytes;
    const rowPtr = colPtr + colBytes;
    new Float64Array(mem.buffer, valPtr, nnz).set(values);
    new Float64Array(mem.buffer, xPtr, x.length).set(x);
    new Int32Array(mem.buffer, colPtr, nnz).set(colIndices);
    new Int32Array(mem.buffer, rowPtr, rows + 1).set(rowPointers);
    (fn as CsrMatvecKernel)(valPtr, colPtr, rowPtr, xPtr, yPtr, rows);
    const y = new Float64Array(rows);
    y.set(new Float64Array(mem.buffer, yPtr, rows));
    return y;
  } catch {
    return null;
  }
}

/**
 * Run full CSR PageRank power iteration inside WASM linear memory via `csr_pagerank_ptr`.
 * Returns the converged rank vector, or `null` to fall back to JS. Never throws.
 */
export function csrPageRankWasm(
  values: Float64Array,
  colIndices: Int32Array,
  rowPointers: Int32Array,
  outDegree: Float64Array,
  initRank: Float64Array,
  n: number,
  d: number,
  maxIter: number,
  tol: number
): Float64Array | null {
  const nnz = values.length;
  if (
    !Number.isInteger(n) ||
    !Number.isInteger(maxIter) ||
    n <= 0 ||
    maxIter < 0 ||
    nnz === 0 ||
    !wasmPolicyAllows('csr_pagerank_ptr', nnz)
  ) {
    return null;
  }
  if (outDegree.length !== n || initRank.length !== n) return null;
  if (colIndices.length !== nnz || rowPointers.length !== n + 1 || rowPointers[n] !== nnz) {
    return null;
  }
  const valBytes = nnz * 8;
  const vecBytes = n * 8;
  const colBytes = nnz * 4;
  const rowBytes = (n + 1) * 4;
  const totalBytes = valBytes + vecBytes * 3 + colBytes + rowBytes + 16;
  if (totalBytes > MAX_CSR_SCRATCH_BYTES) return null;
  const wasm = getActiveWasmModule();
  if (!wasm) return null;
  const fn = wasm.csr_pagerank_ptr;
  const mem = getMemory(wasm);
  if (typeof fn !== 'function' || !mem) return null;
  try {
    const base = ensureWasmScratch(mem, totalBytes);
    const valPtr = base;
    const outDegPtr = valPtr + valBytes;
    const rankPtr = outDegPtr + vecBytes;
    const nextPtr = rankPtr + vecBytes;
    const colPtr = nextPtr + vecBytes;
    const rowPtr = colPtr + colBytes;
    new Float64Array(mem.buffer, valPtr, nnz).set(values);
    new Float64Array(mem.buffer, outDegPtr, n).set(outDegree);
    new Float64Array(mem.buffer, rankPtr, n).set(initRank);
    new Int32Array(mem.buffer, colPtr, nnz).set(colIndices);
    new Int32Array(mem.buffer, rowPtr, n + 1).set(rowPointers);
    (fn as CsrPageRankKernel)(
      valPtr,
      colPtr,
      rowPtr,
      outDegPtr,
      rankPtr,
      nextPtr,
      n,
      d,
      maxIter,
      tol
    );
    const out = new Float64Array(n);
    out.set(new Float64Array(mem.buffer, rankPtr, n));
    return out;
  } catch {
    return null;
  }
}

/**
 * Run full CSR eigenvector centrality power iteration inside WASM linear memory via
 * `csr_eigenvector_centrality_ptr`. Returns the converged eigenvector, or `null` to
 * fall back to JS. Never throws.
 */
export function csrEigenvectorCentralityWasm(
  values: Float64Array,
  colIndices: Int32Array,
  rowPointers: Int32Array,
  initVec: Float64Array,
  n: number,
  maxIter: number,
  tol: number
): Float64Array | null {
  const nnz = values.length;
  if (
    !Number.isInteger(n) ||
    !Number.isInteger(maxIter) ||
    n <= 0 ||
    maxIter < 0 ||
    nnz === 0 ||
    !wasmPolicyAllows('csr_eigenvector_centrality_ptr', nnz)
  ) {
    return null;
  }
  if (initVec.length !== n) return null;
  if (colIndices.length !== nnz || rowPointers.length !== n + 1 || rowPointers[n] !== nnz) {
    return null;
  }
  const valBytes = nnz * 8;
  const vecBytes = n * 8;
  const colBytes = nnz * 4;
  const rowBytes = (n + 1) * 4;
  const totalBytes = valBytes + vecBytes * 2 + colBytes + rowBytes + 16;
  if (totalBytes > MAX_CSR_SCRATCH_BYTES) return null;
  const wasm = getActiveWasmModule();
  if (!wasm) return null;
  const fn = wasm.csr_eigenvector_centrality_ptr;
  const mem = getMemory(wasm);
  if (typeof fn !== 'function' || !mem) return null;
  try {
    const base = ensureWasmScratch(mem, totalBytes);
    const valPtr = base;
    const vecPtr = valPtr + valBytes;
    const nextPtr = vecPtr + vecBytes;
    const colPtr = nextPtr + vecBytes;
    const rowPtr = colPtr + colBytes;
    new Float64Array(mem.buffer, valPtr, nnz).set(values);
    new Float64Array(mem.buffer, vecPtr, n).set(initVec);
    new Int32Array(mem.buffer, colPtr, nnz).set(colIndices);
    new Int32Array(mem.buffer, rowPtr, n + 1).set(rowPointers);
    (fn as CsrEigenvectorKernel)(valPtr, colPtr, rowPtr, vecPtr, nextPtr, n, maxIter, tol);
    const out = new Float64Array(n);
    out.set(new Float64Array(mem.buffer, vecPtr, n));
    return out;
  } catch {
    return null;
  }
}
