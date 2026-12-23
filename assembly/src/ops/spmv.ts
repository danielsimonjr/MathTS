/**
 * Import-free CSR sparse matrix-vector and centrality power-iteration kernels (Wave 3.2).
 *
 * Pointer ABI over linear memory; caller owns all buffers.
 */

import { checkMemRange, failBounds } from './bounds';

/**
 * CSR sparse matrix-vector multiply: `y = A * x`.
 * - `valPtr`: `nnz` f64 non-zero values
 * - `colPtr`: `nnz` i32 column indices
 * - `rowPtr`: `rows + 1` i32 row start offsets
 * - `xPtr`: `cols` f64 input vector
 * - `yPtr`: `rows` f64 output vector
 */
export function csr_matvec_ptr(
  valPtr: usize,
  colPtr: usize,
  rowPtr: usize,
  xPtr: usize,
  yPtr: usize,
  rows: i32
): void {
  if (rows <= 0) return;
  checkMemRange(rowPtr, rows + 1, 2);
  checkMemRange(yPtr, rows, 3);
  const nnz = load<i32>(rowPtr + ((<usize>rows) << 2));
  if (nnz < 0) failBounds();
  checkMemRange(valPtr, nnz, 3);
  checkMemRange(colPtr, nnz, 2);
  const memLimit: u64 = (<u64>memory.size()) << 16;
  const xBase: u64 = <u64>xPtr;
  for (let i = 0; i < rows; i++) {
    const start = load<i32>(rowPtr + ((<usize>i) << 2));
    const end = load<i32>(rowPtr + ((<usize>(i + 1)) << 2));
    if (start < 0 || end < start || end > nnz) failBounds();
    let sum: f64 = 0.0;
    for (let k = start; k < end; k++) {
      const col = load<i32>(colPtr + ((<usize>k) << 2));
      if (col < 0 || xBase + ((<u64>col) << 3) + 8 > memLimit) failBounds();
      sum += load<f64>(valPtr + ((<usize>k) << 3)) * load<f64>(xPtr + ((<usize>col) << 3));
    }
    store<f64>(yPtr + ((<usize>i) << 3), sum);
  }
}

/**
 * Full CSR PageRank power iteration inside WASM linear memory (zero per-iteration boundary copy).
 * `rankPtr` holds the initial rank vector on entry and receives the converged rank vector on exit.
 * `nextPtr` is an `n`-element f64 scratch buffer.
 * `outDegPtr` holds the positive out-degree sum per node (0 for dangling nodes).
 *
 * @returns Number of iterations executed.
 */
export function csr_pagerank_ptr(
  valPtr: usize,
  colPtr: usize,
  rowPtr: usize,
  outDegPtr: usize,
  rankPtr: usize,
  nextPtr: usize,
  n: i32,
  d: f64,
  maxIter: i32,
  tol: f64
): i32 {
  if (n <= 0 || maxIter <= 0) return 0;
  checkMemRange(rowPtr, n + 1, 2);
  checkMemRange(outDegPtr, n, 3);
  checkMemRange(rankPtr, n, 3);
  checkMemRange(nextPtr, n, 3);
  const nnz = load<i32>(rowPtr + ((<usize>n) << 2));
  if (nnz < 0) failBounds();
  checkMemRange(valPtr, nnz, 3);
  checkMemRange(colPtr, nnz, 2);
  const invN: f64 = 1.0 / <f64>n;
  const teleport: f64 = (1.0 - d) * invN;
  let iters: i32 = 0;

  for (let iter = 0; iter < maxIter; iter++) {
    iters = iter + 1;
    let danglingSum: f64 = 0.0;
    for (let i = 0; i < n; i++) {
      if (load<f64>(outDegPtr + ((<usize>i) << 3)) == 0.0) {
        danglingSum += load<f64>(rankPtr + ((<usize>i) << 3));
      }
    }
    const base: f64 = teleport + d * danglingSum * invN;
    for (let j = 0; j < n; j++) {
      store<f64>(nextPtr + ((<usize>j) << 3), base);
    }

    for (let i = 0; i < n; i++) {
      const deg = load<f64>(outDegPtr + ((<usize>i) << 3));
      if (deg > 0.0) {
        const scale = (d * load<f64>(rankPtr + ((<usize>i) << 3))) / deg;
        const start = load<i32>(rowPtr + ((<usize>i) << 2));
        const end = load<i32>(rowPtr + ((<usize>(i + 1)) << 2));
        if (start < 0 || end < start || end > nnz) failBounds();
        for (let k = start; k < end; k++) {
          const col = load<i32>(colPtr + ((<usize>k) << 2));
          if (col < 0 || col >= n) failBounds();
          const colOff = (<usize>col) << 3;
          store<f64>(
            nextPtr + colOff,
            load<f64>(nextPtr + colOff) + scale * load<f64>(valPtr + ((<usize>k) << 3))
          );
        }
      }
    }

    let delta: f64 = 0.0;
    for (let i = 0; i < n; i++) {
      const off = (<usize>i) << 3;
      const nv = load<f64>(nextPtr + off);
      const ov = load<f64>(rankPtr + off);
      delta += abs(nv - ov);
      store<f64>(rankPtr + off, nv);
    }
    if (delta < tol) break;
  }
  return iters;
}

/**
 * Full CSR eigenvector centrality power iteration inside WASM linear memory (`next = A^T * x`, L2 norm).
 * `vecPtr` holds the initial vector on entry and receives the converged eigenvector on exit.
 * `nextPtr` is an `n`-element f64 scratch buffer.
 *
 * @returns Number of iterations executed.
 */
export function csr_eigenvector_centrality_ptr(
  valPtr: usize,
  colPtr: usize,
  rowPtr: usize,
  vecPtr: usize,
  nextPtr: usize,
  n: i32,
  maxIter: i32,
  tol: f64
): i32 {
  if (n <= 0 || maxIter <= 0) return 0;
  checkMemRange(rowPtr, n + 1, 2);
  checkMemRange(vecPtr, n, 3);
  checkMemRange(nextPtr, n, 3);
  const nnz = load<i32>(rowPtr + ((<usize>n) << 2));
  if (nnz < 0) failBounds();
  checkMemRange(valPtr, nnz, 3);
  checkMemRange(colPtr, nnz, 2);
  let iters: i32 = 0;

  for (let iter = 0; iter < maxIter; iter++) {
    iters = iter + 1;
    for (let i = 0; i < n; i++) {
      store<f64>(nextPtr + ((<usize>i) << 3), 0.0);
    }
    for (let j = 0; j < n; j++) {
      const xj = load<f64>(vecPtr + ((<usize>j) << 3));
      const start = load<i32>(rowPtr + ((<usize>j) << 2));
      const end = load<i32>(rowPtr + ((<usize>(j + 1)) << 2));
      if (start < 0 || end < start || end > nnz) failBounds();
      for (let k = start; k < end; k++) {
        const col = load<i32>(colPtr + ((<usize>k) << 2));
        if (col < 0 || col >= n) failBounds();
        const colOff = (<usize>col) << 3;
        store<f64>(
          nextPtr + colOff,
          load<f64>(nextPtr + colOff) + load<f64>(valPtr + ((<usize>k) << 3)) * xj
        );
      }
    }

    let normSq: f64 = 0.0;
    for (let i = 0; i < n; i++) {
      const v = load<f64>(nextPtr + ((<usize>i) << 3));
      normSq += v * v;
    }
    const norm = Math.sqrt(normSq);
    if (norm < 1e-15) break;

    const invNorm = 1.0 / norm;
    let delta: f64 = 0.0;
    for (let i = 0; i < n; i++) {
      const off = (<usize>i) << 3;
      const nv = load<f64>(nextPtr + off) * invNorm;
      const ov = load<f64>(vecPtr + off);
      const diff = abs(nv - ov);
      if (diff > delta) delta = diff;
      store<f64>(vecPtr + off, nv);
    }
    if (delta < tol) break;
  }
  return iters;
}
