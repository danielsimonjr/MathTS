/**
 * Import-free SIMD Euclidean distance kernels for Wave 3.1 (`kmeans`, `dbscan`, `knn`).
 *
 * Pointer ABI over linear memory; caller owns all scratch buffers so zero managed
 * allocations occur during execution.
 */

import { checkedMul, checkMemRange } from './bounds';

/**
 * Compute squared Euclidean distance between two `d`-element f64 vectors at
 * byte pointers `aRow` and `bRow` using f64x2 SIMD.
 */
@inline
function sqDistRow(aRow: usize, bRow: usize, d: i32): f64 {
  const kSimd = d & ~1;
  let acc = f64x2.splat(0.0);
  let k = 0;
  for (; k < kSimd; k += 2) {
    const off = (<usize>k) << 3;
    const diff = f64x2.sub(v128.load(aRow + off), v128.load(bRow + off));
    acc = f64x2.add(acc, f64x2.mul(diff, diff));
  }
  let sum = f64x2.extract_lane(acc, 0) + f64x2.extract_lane(acc, 1);
  if (k < d) {
    const off = (<usize>k) << 3;
    const diff = load<f64>(aRow + off) - load<f64>(bRow + off);
    sum += diff * diff;
  }
  return sum;
}

/**
 * Pairwise squared Euclidean distance matrix between `A` (`nA × d`) and `B` (`nB × d`).
 * Writes row-major `nA × nB` f64 results to `outPtr`.
 */
export function pairwise_sq_dist_ptr(
  aPtr: usize,
  bPtr: usize,
  outPtr: usize,
  nA: i32,
  nB: i32,
  d: i32
): void {
  checkMemRange(aPtr, checkedMul(nA, d), 3);
  checkMemRange(bPtr, checkedMul(nB, d), 3);
  checkMemRange(outPtr, checkedMul(nA, nB), 3);
  const rowStride = (<usize>d) << 3;
  for (let i = 0; i < nA; i++) {
    const aRow = aPtr + (<usize>i) * rowStride;
    const outRow = outPtr + ((<usize>(i * nB)) << 3);
    for (let j = 0; j < nB; j++) {
      const bRow = bPtr + (<usize>j) * rowStride;
      store<f64>(outRow + ((<usize>j) << 3), sqDistRow(aRow, bRow, d));
    }
  }
}

/**
 * Symmetric pairwise squared Euclidean distance matrix of `A` (`n × d`) against itself.
 * Computes only the upper triangle and mirrors into the lower triangle, with 0 on the diagonal.
 */
export function pairwise_sq_dist_self_ptr(aPtr: usize, outPtr: usize, n: i32, d: i32): void {
  checkMemRange(aPtr, checkedMul(n, d), 3);
  checkMemRange(outPtr, checkedMul(n, n), 3);
  const rowStride = (<usize>d) << 3;
  for (let i = 0; i < n; i++) {
    const aRow = aPtr + (<usize>i) * rowStride;
    const outRowI = outPtr + ((<usize>(i * n)) << 3);
    store<f64>(outRowI + ((<usize>i) << 3), 0.0);
    for (let j = i + 1; j < n; j++) {
      const bRow = aPtr + (<usize>j) * rowStride;
      const dist = sqDistRow(aRow, bRow, d);
      store<f64>(outRowI + ((<usize>j) << 3), dist);
      store<f64>(outPtr + ((<usize>(j * n + i)) << 3), dist);
    }
  }
}

/**
 * Fused k-means assignment step: assigns each of `n` points in `xPtr` (`n × d`) to the
 * nearest of `k` centroids in `cPtr` (`k × d`), storing `i32` cluster indices at `labelsPtr`
 * and returning the total squared-distance inertia.
 */
export function kmeans_assign_ptr(
  xPtr: usize,
  cPtr: usize,
  labelsPtr: usize,
  n: i32,
  k: i32,
  d: i32
): f64 {
  checkMemRange(xPtr, checkedMul(n, d), 3);
  checkMemRange(cPtr, checkedMul(k, d), 3);
  checkMemRange(labelsPtr, n, 2);
  const rowStride = (<usize>d) << 3;
  let inertia: f64 = 0.0;
  for (let i = 0; i < n; i++) {
    const xRow = xPtr + (<usize>i) * rowStride;
    let best: i32 = 0;
    let bestD: f64 = Infinity;
    for (let c = 0; c < k; c++) {
      const cRow = cPtr + (<usize>c) * rowStride;
      const dd = sqDistRow(xRow, cRow, d);
      if (dd < bestD) {
        bestD = dd;
        best = c;
      }
    }
    store<i32>(labelsPtr + ((<usize>i) << 2), best);
    inertia += bestD;
  }
  return inertia;
}
