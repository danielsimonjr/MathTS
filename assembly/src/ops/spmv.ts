/**
 * Import-free CSR sparse matrix-vector and centrality power-iteration kernels (Wave 3.2).
 *
 * Pointer ABI over linear memory; caller owns all buffers.
 */

import { checkMemRange, failBounds } from './bounds';

/**
 * Validate CSR row pointers and column indices once up front so iterative kernels
 * can run with zero per-iteration bounds branches while keeping full memory safety.
 */
@inline
function validateCsrGraph(rowPtr: usize, colPtr: usize, n: i32, nnz: i32): void {
  let prev: i32 = load<i32>(rowPtr);
  if (prev < 0 || prev > nnz) failBounds();
  for (let i: i32 = 1; i <= n; i++) {
    const cur: i32 = load<i32>(rowPtr + ((<usize>i) << 2));
    if (cur < prev || cur > nnz) failBounds();
    prev = cur;
  }
  const lim: u32 = <u32>n;
  let k: i32 = 0;
  const kEnd4: i32 = nnz & ~3;
  for (; k < kEnd4; k += 4) {
    const off: usize = (<usize>k) << 2;
    const c0: u32 = <u32>load<i32>(colPtr + off);
    const c1: u32 = <u32>load<i32>(colPtr + off + 4);
    const c2: u32 = <u32>load<i32>(colPtr + off + 8);
    const c3: u32 = <u32>load<i32>(colPtr + off + 12);
    if ((<i32>(c0 >= lim) | <i32>(c1 >= lim) | <i32>(c2 >= lim) | <i32>(c3 >= lim)) != 0) {
      failBounds();
    }
  }
  for (; k < nnz; k++) {
    if ((<u32>load<i32>(colPtr + ((<usize>k) << 2))) >= lim) failBounds();
  }
}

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
  const nnz: i32 = load<i32>(rowPtr + ((<usize>rows) << 2));
  if (nnz < 0) failBounds();
  checkMemRange(valPtr, nnz, 3);
  checkMemRange(colPtr, nnz, 2);

  const memLimit: u64 = (<u64>memory.size()) << 16;
  const xBase: u64 = <u64>xPtr;
  if (xBase > memLimit) failBounds();
  const availElems64: u64 = (memLimit - xBase) >> 3;
  const maxCols: u32 = availElems64 > 0x7FFFFFFF ? 0x7FFFFFFF : <u32>availElems64;

  for (let i: i32 = 0; i < rows; i++) {
    const start: i32 = load<i32>(rowPtr + ((<usize>i) << 2));
    const end: i32 = load<i32>(rowPtr + ((<usize>(i + 1)) << 2));
    if (start < 0 || end < start || end > nnz) failBounds();

    // Keep CSR order even in the unrolled loop. Independent partial sums can
    // overflow before a cancelling term reaches the same accumulator.
    let sum: f64 = 0.0;
    let k: i32 = start;
    const end4: i32 = start + ((end - start) & ~3);
    for (; k < end4; k += 4) {
      const cOff: usize = (<usize>k) << 2;
      const vOff: usize = (<usize>k) << 3;
      const c0: u32 = <u32>load<i32>(colPtr + cOff);
      const c1: u32 = <u32>load<i32>(colPtr + cOff + 4);
      const c2: u32 = <u32>load<i32>(colPtr + cOff + 8);
      const c3: u32 = <u32>load<i32>(colPtr + cOff + 12);
      if (
        (<i32>(c0 >= maxCols) |
          <i32>(c1 >= maxCols) |
          <i32>(c2 >= maxCols) |
          <i32>(c3 >= maxCols)) != 0
      ) {
        failBounds();
      }
      sum += load<f64>(valPtr + vOff) * load<f64>(xPtr + ((<usize>c0) << 3));
      sum += load<f64>(valPtr + vOff + 8) * load<f64>(xPtr + ((<usize>c1) << 3));
      sum += load<f64>(valPtr + vOff + 16) * load<f64>(xPtr + ((<usize>c2) << 3));
      sum += load<f64>(valPtr + vOff + 24) * load<f64>(xPtr + ((<usize>c3) << 3));
    }
    for (; k < end; k++) {
      const col: u32 = <u32>load<i32>(colPtr + ((<usize>k) << 2));
      if (col >= maxCols) failBounds();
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
  const nnz: i32 = load<i32>(rowPtr + ((<usize>n) << 2));
  if (nnz < 0) failBounds();
  checkMemRange(valPtr, nnz, 3);
  checkMemRange(colPtr, nnz, 2);
  // Validate all CSR pointers and column indices ONCE before the iteration loop.
  validateCsrGraph(rowPtr, colPtr, n, nnz);

  const invN: f64 = 1.0 / <f64>n;
  const teleport: f64 = (1.0 - d) * invN;
  const nEnd4: i32 = n & ~3;
  const nEnd2: i32 = n & ~1;
  let iters: i32 = 0;

  for (let iter: i32 = 0; iter < maxIter; iter++) {
    iters = iter + 1;
    let danglingSum: f64 = 0.0;
    for (let i: i32 = 0; i < n; i++) {
      const off: usize = (<usize>i) << 3;
      if (load<f64>(outDegPtr + off) == 0.0) {
        danglingSum += load<f64>(rankPtr + off);
      }
    }
    const base: f64 = teleport + d * danglingSum * invN;
    const vBase = f64x2.splat(base);
    let j: i32 = 0;
    for (; j < nEnd4; j += 4) {
      const off: usize = (<usize>j) << 3;
      v128.store(nextPtr + off, vBase);
      v128.store(nextPtr + off + 16, vBase);
    }
    for (; j < nEnd2; j += 2) {
      v128.store(nextPtr + ((<usize>j) << 3), vBase);
    }
    if (j < n) store<f64>(nextPtr + ((<usize>j) << 3), base);

    for (let i: i32 = 0; i < n; i++) {
      const deg: f64 = load<f64>(outDegPtr + ((<usize>i) << 3));
      if (deg > 0.0) {
        const scale: f64 = (d * load<f64>(rankPtr + ((<usize>i) << 3))) / deg;
        const start: i32 = load<i32>(rowPtr + ((<usize>i) << 2));
        const end: i32 = load<i32>(rowPtr + ((<usize>(i + 1)) << 2));
        let k: i32 = start;
        const end2: i32 = start + ((end - start) & ~1);
        for (; k < end2; k += 2) {
          const cOff: usize = (<usize>k) << 2;
          const vOff: usize = (<usize>k) << 3;
          const col0: usize = (<usize>load<i32>(colPtr + cOff)) << 3;
          const col1: usize = (<usize>load<i32>(colPtr + cOff + 4)) << 3;
          store<f64>(nextPtr + col0, load<f64>(nextPtr + col0) + scale * load<f64>(valPtr + vOff));
          store<f64>(
            nextPtr + col1,
            load<f64>(nextPtr + col1) + scale * load<f64>(valPtr + vOff + 8)
          );
        }
        if (k < end) {
          const col0: usize = (<usize>load<i32>(colPtr + ((<usize>k) << 2))) << 3;
          store<f64>(
            nextPtr + col0,
            load<f64>(nextPtr + col0) + scale * load<f64>(valPtr + ((<usize>k) << 3))
          );
        }
      }
    }

    // SIMD L1 convergence check + rank = next copy.
    let vDelta0 = f64x2.splat(0.0);
    let vDelta1 = f64x2.splat(0.0);
    let i: i32 = 0;
    for (; i < nEnd4; i += 4) {
      const off: usize = (<usize>i) << 3;
      const nv0 = v128.load(nextPtr + off);
      const nv1 = v128.load(nextPtr + off + 16);
      const ov0 = v128.load(rankPtr + off);
      const ov1 = v128.load(rankPtr + off + 16);
      vDelta0 = f64x2.add(vDelta0, f64x2.abs(f64x2.sub(nv0, ov0)));
      vDelta1 = f64x2.add(vDelta1, f64x2.abs(f64x2.sub(nv1, ov1)));
      v128.store(rankPtr + off, nv0);
      v128.store(rankPtr + off + 16, nv1);
    }
    for (; i < nEnd2; i += 2) {
      const off: usize = (<usize>i) << 3;
      const nv0 = v128.load(nextPtr + off);
      const ov0 = v128.load(rankPtr + off);
      vDelta0 = f64x2.add(vDelta0, f64x2.abs(f64x2.sub(nv0, ov0)));
      v128.store(rankPtr + off, nv0);
    }
    const vd = f64x2.add(vDelta0, vDelta1);
    let delta: f64 = f64x2.extract_lane(vd, 0) + f64x2.extract_lane(vd, 1);
    if (i < n) {
      const off: usize = (<usize>i) << 3;
      const nv: f64 = load<f64>(nextPtr + off);
      delta += abs(nv - load<f64>(rankPtr + off));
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
  const nnz: i32 = load<i32>(rowPtr + ((<usize>n) << 2));
  if (nnz < 0) failBounds();
  checkMemRange(valPtr, nnz, 3);
  checkMemRange(colPtr, nnz, 2);
  validateCsrGraph(rowPtr, colPtr, n, nnz);

  const nEnd4: i32 = n & ~3;
  const nEnd2: i32 = n & ~1;
  const vecBytes: usize = (<usize>n) << 3;
  let iters: i32 = 0;

  for (let iter: i32 = 0; iter < maxIter; iter++) {
    iters = iter + 1;
    memory.fill(nextPtr, 0, vecBytes);

    for (let j: i32 = 0; j < n; j++) {
      const xj: f64 = load<f64>(vecPtr + ((<usize>j) << 3));
      const start: i32 = load<i32>(rowPtr + ((<usize>j) << 2));
      const end: i32 = load<i32>(rowPtr + ((<usize>(j + 1)) << 2));
      let k: i32 = start;
      const end2: i32 = start + ((end - start) & ~1);
      for (; k < end2; k += 2) {
        const cOff: usize = (<usize>k) << 2;
        const vOff: usize = (<usize>k) << 3;
        const col0: usize = (<usize>load<i32>(colPtr + cOff)) << 3;
        const col1: usize = (<usize>load<i32>(colPtr + cOff + 4)) << 3;
        store<f64>(nextPtr + col0, load<f64>(nextPtr + col0) + load<f64>(valPtr + vOff) * xj);
        store<f64>(
          nextPtr + col1,
          load<f64>(nextPtr + col1) + load<f64>(valPtr + vOff + 8) * xj
        );
      }
      if (k < end) {
        const col0: usize = (<usize>load<i32>(colPtr + ((<usize>k) << 2))) << 3;
        store<f64>(
          nextPtr + col0,
          load<f64>(nextPtr + col0) + load<f64>(valPtr + ((<usize>k) << 3)) * xj
        );
      }
    }

    // SIMD L2 norm.
    let vNorm0 = f64x2.splat(0.0);
    let vNorm1 = f64x2.splat(0.0);
    let i: i32 = 0;
    for (; i < nEnd4; i += 4) {
      const off: usize = (<usize>i) << 3;
      const a0 = v128.load(nextPtr + off);
      const a1 = v128.load(nextPtr + off + 16);
      vNorm0 = f64x2.add(vNorm0, f64x2.mul(a0, a0));
      vNorm1 = f64x2.add(vNorm1, f64x2.mul(a1, a1));
    }
    for (; i < nEnd2; i += 2) {
      const a0 = v128.load(nextPtr + ((<usize>i) << 3));
      vNorm0 = f64x2.add(vNorm0, f64x2.mul(a0, a0));
    }
    const vn = f64x2.add(vNorm0, vNorm1);
    let normSq: f64 = f64x2.extract_lane(vn, 0) + f64x2.extract_lane(vn, 1);
    if (i < n) {
      const v: f64 = load<f64>(nextPtr + ((<usize>i) << 3));
      normSq += v * v;
    }
    const norm: f64 = sqrt(normSq);
    if (norm < 1e-15) break;

    const invNorm: f64 = 1.0 / norm;
    const vInv = f64x2.splat(invNorm);
    let vMax0 = f64x2.splat(0.0);
    let vMax1 = f64x2.splat(0.0);
    i = 0;
    for (; i < nEnd4; i += 4) {
      const off: usize = (<usize>i) << 3;
      const nv0 = f64x2.mul(v128.load(nextPtr + off), vInv);
      const nv1 = f64x2.mul(v128.load(nextPtr + off + 16), vInv);
      const ov0 = v128.load(vecPtr + off);
      const ov1 = v128.load(vecPtr + off + 16);
      vMax0 = f64x2.max(vMax0, f64x2.abs(f64x2.sub(nv0, ov0)));
      vMax1 = f64x2.max(vMax1, f64x2.abs(f64x2.sub(nv1, ov1)));
      v128.store(vecPtr + off, nv0);
      v128.store(vecPtr + off + 16, nv1);
    }
    for (; i < nEnd2; i += 2) {
      const off: usize = (<usize>i) << 3;
      const nv0 = f64x2.mul(v128.load(nextPtr + off), vInv);
      const ov0 = v128.load(vecPtr + off);
      vMax0 = f64x2.max(vMax0, f64x2.abs(f64x2.sub(nv0, ov0)));
      v128.store(vecPtr + off, nv0);
    }
    const vm = f64x2.max(vMax0, vMax1);
    let delta: f64 = max(f64x2.extract_lane(vm, 0), f64x2.extract_lane(vm, 1));
    if (i < n) {
      const off: usize = (<usize>i) << 3;
      const nv: f64 = load<f64>(nextPtr + off) * invNorm;
      const diff: f64 = abs(nv - load<f64>(vecPtr + off));
      if (diff > delta) delta = diff;
      store<f64>(vecPtr + off, nv);
    }
    if (delta < tol) break;
  }
  return iters;
}
