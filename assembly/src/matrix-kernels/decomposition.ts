import { scaledDiagonalProduct } from './diagonal-product';
import { checkedMul, checkLen } from '../ops/bounds';

/**
 * Dense matrix decompositions: LU, QR, Cholesky, inverse, determinant.
 *
 * AssemblyScript dense-decomposition kernels. AS-managed Float64Array /
 * Int32Array arguments carry their own length via the AS runtime header,
 * so the signatures here drop the per-buffer length params and keep
 * `n`/`m` as shape metadata. The algorithms are Doolittle LU with partial
 * pivoting, Householder QR, and a right-looking Cholesky.
 *
 * Indexing convention: row-major. `a[i * n + j]` denotes row `i`, col `j`.
 *
 * Return codes:
 *   0  → success
 *   -1 → singular / not-positive-definite (kernel-specific, documented per fn)
 *
 * Pivot rule (LU, inverse, determinant). A pivot is zero when the rounding error of its own
 * computation hides it. The pivot of step k in row p is `a_pk - sum_{j<k} l_pj * u_jk`, and
 * its rounding error is bounded by a small multiple of `eps * S` with
 * `S = sum_{j<k} |l_pj| * |u_jk|`. So the kernels read the pivot as zero when it is
 * `<= PIVOT_REL_TOL * S`. At step 0 the sum is empty: a pivot that is an entry of A is zero
 * only when it is exactly 0. Every term is in the in-place LU storage (row p of L, column k of
 * U), and every term scales exactly with a power of 2 of A, of a row or of a column, so the
 * verdict does not depend on the unit of the matrix. An absolute floor did (#1172): a
 * rank-deficient matrix times 2^20 kept a rounding residue above it, and a regular matrix with
 * a pivot of 1e-15 fell under it.
 *
 * Limits (they belong to partial-pivoting LU, not to this rule). A regular matrix is called
 * singular only when a pivot lost 14 or more decimal digits to cancellation, as in
 * `[[1, 1], [1, 1 + 1e-15]]`. A rank-deficient matrix can pass when its leading block is
 * ill-conditioned, because the errors of the earlier pivots are amplified: an LU pivot test
 * does not reveal the rank.
 */

/** A pivot is zero when it is at most this multiple of the cancellation sum `S` (see above). */
const PIVOT_REL_TOL: f64 = 1e-14;

/**
 * 2^-500. A column whose largest entry is below it has squares that can underflow (they do
 * below about 2.2e-162), so its norm is computed from the entries divided by that largest
 * entry. An ordinary column keeps the plain sum of squares, so its bits do not change.
 */
const TINY_COLUMN: f64 = 3.0549363634996047e-151;

/**
 * 2^500. A column whose largest finite entry is above it has squares that can overflow (they do
 * above about 1.34e154), so its norm is computed the same way: from the entries divided by the
 * largest one. Without it the norm is Infinity, the reflector is zero, and the factorization is
 * finite and wrong (a column of three 1e200 gives R[0] = -1e200, not -1.73e200). An infinite
 * largest entry keeps the plain path: its norm is Infinity there, and the result carries it.
 */
const HUGE_COLUMN: f64 = 3.273390607896142e150;

/** Static scratch vector for row-major Householder QR w = v^T * M (32 KiB BSS, 0 B in wasm). */
const QR_W_MAX: i32 = 4096;
const QR_W_PTR: usize = memory.data(QR_W_MAX * 8);

/**
 * Whether `pivot` (the magnitude of the pivot candidate of step `k` in row `row` of the in-place
 * LU storage `workPtr`, row-major n*n) is zero by the cancellation rule. `S` is summed in
 * ascending j, as in the JS twin `cancellationSum` of `WASMBackend.ts`.
 */
function pivotIsZeroPtr(workPtr: usize, n: i32, row: i32, k: i32, pivot: f64): bool {
  let s: f64 = 0.0;
  const rowBase: usize = workPtr + ((<usize>(row * n)) << 3);
  const stride: usize = (<usize>n) << 3;
  let colPtr: usize = workPtr + ((<usize>k) << 3);
  for (let j: i32 = 0; j < k; j++) {
    s += abs(load<f64>(rowBase + ((<usize>j) << 3))) * abs(load<f64>(colPtr));
    colPtr += stride;
  }
  return pivot < Infinity && pivot <= PIVOT_REL_TOL * s;
}

/** SIMD row swap for two n-element f64 rows in linear memory. */
function swapRowsPtr(r1: usize, r2: usize, n: i32): void {
  let j: i32 = 0;
  const n4: i32 = n & ~3;
  for (; j < n4; j += 4) {
    const off: usize = (<usize>j) << 3;
    const a0 = v128.load(r1 + off);
    const a1 = v128.load(r1 + off + 16);
    v128.store(r1 + off, v128.load(r2 + off));
    v128.store(r1 + off + 16, v128.load(r2 + off + 16));
    v128.store(r2 + off, a0);
    v128.store(r2 + off + 16, a1);
  }
  const n2: i32 = n & ~1;
  for (; j < n2; j += 2) {
    const off: usize = (<usize>j) << 3;
    const a0 = v128.load(r1 + off);
    v128.store(r1 + off, v128.load(r2 + off));
    v128.store(r2 + off, a0);
  }
  if (j < n) {
    const off: usize = (<usize>j) << 3;
    const t: f64 = load<f64>(r1 + off);
    store<f64>(r1 + off, load<f64>(r2 + off));
    store<f64>(r2 + off, t);
  }
}

/**
 * 4-row-at-a-time f64x2 SIMD rank-1 Schur update for LU elimination column `k`:
 * for i = k+1 .. n-1:
 *   factor = work[i, k] / pivot; work[i, k] = factor;
 *   work[i, k+1..n-1] -= factor * work[k, k+1..n-1];
 */
function luEliminateColumnPtr(workPtr: usize, n: i32, k: i32): void {
  const stride: usize = (<usize>n) << 3;
  const rowK: usize = workPtr + (<usize>k) * stride;
  const kOff: usize = (<usize>k) << 3;
  const pivot: f64 = load<f64>(rowK + kOff);
  const jStart: i32 = k + 1;
  const remCols: i32 = n - jStart;
  const jEnd4: i32 = jStart + (remCols & ~3);
  const jEnd2: i32 = jStart + (remCols & ~1);

  let i: i32 = k + 1;
  const iEnd4: i32 = k + 1 + ((n - k - 1) & ~3);
  for (; i < iEnd4; i += 4) {
    const r0: usize = workPtr + (<usize>i) * stride;
    const r1: usize = r0 + stride;
    const r2: usize = r1 + stride;
    const r3: usize = r2 + stride;
    const f0: f64 = load<f64>(r0 + kOff) / pivot;
    const f1: f64 = load<f64>(r1 + kOff) / pivot;
    const f2: f64 = load<f64>(r2 + kOff) / pivot;
    const f3: f64 = load<f64>(r3 + kOff) / pivot;
    store<f64>(r0 + kOff, f0);
    store<f64>(r1 + kOff, f1);
    store<f64>(r2 + kOff, f2);
    store<f64>(r3 + kOff, f3);

    const vf0 = f64x2.splat(f0);
    const vf1 = f64x2.splat(f1);
    const vf2 = f64x2.splat(f2);
    const vf3 = f64x2.splat(f3);

    let j: i32 = jStart;
    for (; j < jEnd4; j += 4) {
      const off: usize = (<usize>j) << 3;
      const uk0 = v128.load(rowK + off);
      const uk1 = v128.load(rowK + off + 16);
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(vf0, uk0)));
      v128.store(r0 + off + 16, f64x2.sub(v128.load(r0 + off + 16), f64x2.mul(vf0, uk1)));
      v128.store(r1 + off, f64x2.sub(v128.load(r1 + off), f64x2.mul(vf1, uk0)));
      v128.store(r1 + off + 16, f64x2.sub(v128.load(r1 + off + 16), f64x2.mul(vf1, uk1)));
      v128.store(r2 + off, f64x2.sub(v128.load(r2 + off), f64x2.mul(vf2, uk0)));
      v128.store(r2 + off + 16, f64x2.sub(v128.load(r2 + off + 16), f64x2.mul(vf2, uk1)));
      v128.store(r3 + off, f64x2.sub(v128.load(r3 + off), f64x2.mul(vf3, uk0)));
      v128.store(r3 + off + 16, f64x2.sub(v128.load(r3 + off + 16), f64x2.mul(vf3, uk1)));
    }
    for (; j < jEnd2; j += 2) {
      const off: usize = (<usize>j) << 3;
      const uk0 = v128.load(rowK + off);
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(vf0, uk0)));
      v128.store(r1 + off, f64x2.sub(v128.load(r1 + off), f64x2.mul(vf1, uk0)));
      v128.store(r2 + off, f64x2.sub(v128.load(r2 + off), f64x2.mul(vf2, uk0)));
      v128.store(r3 + off, f64x2.sub(v128.load(r3 + off), f64x2.mul(vf3, uk0)));
    }
    if (j < n) {
      const off: usize = (<usize>j) << 3;
      const uk: f64 = load<f64>(rowK + off);
      store<f64>(r0 + off, load<f64>(r0 + off) - f0 * uk);
      store<f64>(r1 + off, load<f64>(r1 + off) - f1 * uk);
      store<f64>(r2 + off, load<f64>(r2 + off) - f2 * uk);
      store<f64>(r3 + off, load<f64>(r3 + off) - f3 * uk);
    }
  }

  for (; i < n; i++) {
    const r0: usize = workPtr + (<usize>i) * stride;
    const f0: f64 = load<f64>(r0 + kOff) / pivot;
    store<f64>(r0 + kOff, f0);
    const vf0 = f64x2.splat(f0);
    let j: i32 = jStart;
    for (; j < jEnd4; j += 4) {
      const off: usize = (<usize>j) << 3;
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(vf0, v128.load(rowK + off))));
      v128.store(
        r0 + off + 16,
        f64x2.sub(v128.load(r0 + off + 16), f64x2.mul(vf0, v128.load(rowK + off + 16)))
      );
    }
    for (; j < jEnd2; j += 2) {
      const off: usize = (<usize>j) << 3;
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(vf0, v128.load(rowK + off))));
    }
    if (j < n) {
      const off: usize = (<usize>j) << 3;
      store<f64>(r0 + off, load<f64>(r0 + off) - f0 * load<f64>(rowK + off));
    }
  }
}

/**
 * Row-major f64x2 SIMD Householder reflector application:
 *   M[k..m-1, colStart..ncols-1] := (I - tau * v * v^T) * M[k..m-1, colStart..ncols-1]
 * where v[0] = 1 and v has length len = m - k.
 * Uses contiguous scratch `wPtr` of length `cols = ncols - colStart`.
 */
function applyHouseholderRowMajorPtr(
  matPtr: usize,
  m: i32,
  ncols: i32,
  k: i32,
  colStart: i32,
  vPtr: usize,
  tau: f64,
  wPtr: usize
): void {
  const rows: i32 = m - k;
  const cols: i32 = ncols - colStart;
  if (rows <= 0 || cols <= 0) return;
  const stride: usize = (<usize>ncols) << 3;
  const basePtr: usize = matPtr + (<usize>k) * stride + ((<usize>colStart) << 3);
  const cEnd4: i32 = cols & ~3;
  const cEnd2: i32 = cols & ~1;

  // Pass 1: w[0..cols-1] = sum_{i=0..rows-1} v[i] * M[k+i, colStart..ncols-1].
  // Since v[0] == 1.0, initialize w from row 0 directly.
  memory.copy(wPtr, basePtr, (<usize>cols) << 3);

  let i: i32 = 1;
  const iEnd2: i32 = 1 + ((rows - 1) & ~1);
  for (; i < iEnd2; i += 2) {
    const r0: usize = basePtr + (<usize>i) * stride;
    const r1: usize = r0 + stride;
    const v0: f64 = load<f64>(vPtr + ((<usize>i) << 3));
    const v1: f64 = load<f64>(vPtr + ((<usize>(i + 1)) << 3));
    const vv0 = f64x2.splat(v0);
    const vv1 = f64x2.splat(v1);
    let j: i32 = 0;
    for (; j < cEnd4; j += 4) {
      const off: usize = (<usize>j) << 3;
      const w0 = f64x2.add(
        f64x2.add(v128.load(wPtr + off), f64x2.mul(vv0, v128.load(r0 + off))),
        f64x2.mul(vv1, v128.load(r1 + off))
      );
      const w1 = f64x2.add(
        f64x2.add(v128.load(wPtr + off + 16), f64x2.mul(vv0, v128.load(r0 + off + 16))),
        f64x2.mul(vv1, v128.load(r1 + off + 16))
      );
      v128.store(wPtr + off, w0);
      v128.store(wPtr + off + 16, w1);
    }
    for (; j < cEnd2; j += 2) {
      const off: usize = (<usize>j) << 3;
      const w0 = f64x2.add(
        f64x2.add(v128.load(wPtr + off), f64x2.mul(vv0, v128.load(r0 + off))),
        f64x2.mul(vv1, v128.load(r1 + off))
      );
      v128.store(wPtr + off, w0);
    }
    if (j < cols) {
      const off: usize = (<usize>j) << 3;
      store<f64>(
        wPtr + off,
        load<f64>(wPtr + off) + v0 * load<f64>(r0 + off) + v1 * load<f64>(r1 + off)
      );
    }
  }
  if (i < rows) {
    const r0: usize = basePtr + (<usize>i) * stride;
    const v0: f64 = load<f64>(vPtr + ((<usize>i) << 3));
    const vv0 = f64x2.splat(v0);
    let j: i32 = 0;
    for (; j < cEnd2; j += 2) {
      const off: usize = (<usize>j) << 3;
      v128.store(wPtr + off, f64x2.add(v128.load(wPtr + off), f64x2.mul(vv0, v128.load(r0 + off))));
    }
    if (j < cols) {
      const off: usize = (<usize>j) << 3;
      store<f64>(wPtr + off, load<f64>(wPtr + off) + v0 * load<f64>(r0 + off));
    }
  }

  // Scale w[0..cols-1] by tau once (preserves bit-exact `(tau * vDotCol) * v[i]` order).
  {
    const vTau = f64x2.splat(tau);
    let j: i32 = 0;
    for (; j < cEnd4; j += 4) {
      const off: usize = (<usize>j) << 3;
      v128.store(wPtr + off, f64x2.mul(vTau, v128.load(wPtr + off)));
      v128.store(wPtr + off + 16, f64x2.mul(vTau, v128.load(wPtr + off + 16)));
    }
    for (; j < cEnd2; j += 2) {
      const off: usize = (<usize>j) << 3;
      v128.store(wPtr + off, f64x2.mul(vTau, v128.load(wPtr + off)));
    }
    if (j < cols) {
      const off: usize = (<usize>j) << 3;
      store<f64>(wPtr + off, tau * load<f64>(wPtr + off));
    }
  }

  // Pass 2: M[k+i, colStart..ncols-1] -= w[0..cols-1] * v[i] (4 rows at a time).
  let r: i32 = 0;
  const rEnd4: i32 = rows & ~3;
  for (; r < rEnd4; r += 4) {
    const r0: usize = basePtr + (<usize>r) * stride;
    const r1: usize = r0 + stride;
    const r2: usize = r1 + stride;
    const r3: usize = r2 + stride;
    const t0: f64 = load<f64>(vPtr + ((<usize>r) << 3));
    const t1: f64 = load<f64>(vPtr + ((<usize>(r + 1)) << 3));
    const t2: f64 = load<f64>(vPtr + ((<usize>(r + 2)) << 3));
    const t3: f64 = load<f64>(vPtr + ((<usize>(r + 3)) << 3));
    const vt0 = f64x2.splat(t0);
    const vt1 = f64x2.splat(t1);
    const vt2 = f64x2.splat(t2);
    const vt3 = f64x2.splat(t3);

    let j: i32 = 0;
    for (; j < cEnd4; j += 4) {
      const off: usize = (<usize>j) << 3;
      const w0 = v128.load(wPtr + off);
      const w1 = v128.load(wPtr + off + 16);
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(w0, vt0)));
      v128.store(r0 + off + 16, f64x2.sub(v128.load(r0 + off + 16), f64x2.mul(w1, vt0)));
      v128.store(r1 + off, f64x2.sub(v128.load(r1 + off), f64x2.mul(w0, vt1)));
      v128.store(r1 + off + 16, f64x2.sub(v128.load(r1 + off + 16), f64x2.mul(w1, vt1)));
      v128.store(r2 + off, f64x2.sub(v128.load(r2 + off), f64x2.mul(w0, vt2)));
      v128.store(r2 + off + 16, f64x2.sub(v128.load(r2 + off + 16), f64x2.mul(w1, vt2)));
      v128.store(r3 + off, f64x2.sub(v128.load(r3 + off), f64x2.mul(w0, vt3)));
      v128.store(r3 + off + 16, f64x2.sub(v128.load(r3 + off + 16), f64x2.mul(w1, vt3)));
    }
    for (; j < cEnd2; j += 2) {
      const off: usize = (<usize>j) << 3;
      const w0 = v128.load(wPtr + off);
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(w0, vt0)));
      v128.store(r1 + off, f64x2.sub(v128.load(r1 + off), f64x2.mul(w0, vt1)));
      v128.store(r2 + off, f64x2.sub(v128.load(r2 + off), f64x2.mul(w0, vt2)));
      v128.store(r3 + off, f64x2.sub(v128.load(r3 + off), f64x2.mul(w0, vt3)));
    }
    if (j < cols) {
      const off: usize = (<usize>j) << 3;
      const w: f64 = load<f64>(wPtr + off);
      store<f64>(r0 + off, load<f64>(r0 + off) - w * t0);
      store<f64>(r1 + off, load<f64>(r1 + off) - w * t1);
      store<f64>(r2 + off, load<f64>(r2 + off) - w * t2);
      store<f64>(r3 + off, load<f64>(r3 + off) - w * t3);
    }
  }
  for (; r < rows; r++) {
    const r0: usize = basePtr + (<usize>r) * stride;
    const t0: f64 = load<f64>(vPtr + ((<usize>r) << 3));
    const vt0 = f64x2.splat(t0);
    let j: i32 = 0;
    for (; j < cEnd4; j += 4) {
      const off: usize = (<usize>j) << 3;
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(v128.load(wPtr + off), vt0)));
      v128.store(
        r0 + off + 16,
        f64x2.sub(v128.load(r0 + off + 16), f64x2.mul(v128.load(wPtr + off + 16), vt0))
      );
    }
    for (; j < cEnd2; j += 2) {
      const off: usize = (<usize>j) << 3;
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(v128.load(wPtr + off), vt0)));
    }
    if (j < cols) {
      const off: usize = (<usize>j) << 3;
      store<f64>(r0 + off, load<f64>(r0 + off) - load<f64>(wPtr + off) * t0);
    }
  }
}

/**
 * LU decomposition with partial pivoting (Doolittle form): `P * A = L * U`.
 *
 * `a` is read-only (n*n, row-major). The factorization is split across:
 *   - `l_out` (n*n): unit lower-triangular L (diagonal == 1)
 *   - `u_out` (n*n): upper-triangular U
 *   - `perm_out` (n):  the row permutation. `perm_out[i] = j` means the
 *                      `i`th row of `P*A` is the `j`th row of `A`.
 *
 * Returns 0 on success, -1 if the matrix is singular (a pivot is zero by the pivot rule
 * of the file header).
 */
export function matrix_lu_decompose(
  a: Float64Array,
  n: i32,
  l_out: Float64Array,
  u_out: Float64Array,
  perm_out: Int32Array
): i32 {
  const nn = checkedMul(n, n);
  checkLen(a.length, nn);
  checkLen(l_out.length, nn);
  checkLen(u_out.length, nn);
  checkLen(perm_out.length, n);
  if (n == 0) return 0;

  const workPtr: usize = u_out.dataStart;
  const lPtr: usize = l_out.dataStart;
  const permPtr: usize = perm_out.dataStart;
  const stride: usize = (<usize>n) << 3;

  memory.copy(workPtr, a.dataStart, (<usize>nn) << 3);
  for (let i: i32 = 0; i < n; i++) store<i32>(permPtr + ((<usize>i) << 2), i);

  for (let k: i32 = 0; k < n - 1; k++) {
    const kOff: usize = (<usize>k) << 3;
    let maxVal: f64 = abs(load<f64>(workPtr + (<usize>k) * stride + kOff));
    let pivotRow: i32 = k;
    let scanPtr: usize = workPtr + (<usize>(k + 1)) * stride + kOff;
    for (let i: i32 = k + 1; i < n; i++) {
      const v: f64 = abs(load<f64>(scanPtr));
      if (v > maxVal) {
        maxVal = v;
        pivotRow = i;
      }
      scanPtr += stride;
    }

    if (pivotIsZeroPtr(workPtr, n, pivotRow, k, maxVal)) {
      return -1; // singular
    }

    if (pivotRow != k) {
      swapRowsPtr(workPtr + (<usize>k) * stride, workPtr + (<usize>pivotRow) * stride, n);
      const pKOff: usize = (<usize>k) << 2;
      const pPOff: usize = (<usize>pivotRow) << 2;
      const tmp: i32 = load<i32>(permPtr + pKOff);
      store<i32>(permPtr + pKOff, load<i32>(permPtr + pPOff));
      store<i32>(permPtr + pPOff, tmp);
    }

    luEliminateColumnPtr(workPtr, n, k);
  }

  // Final pivot must also be nonzero for the matrix to be non-singular.
  if (
    pivotIsZeroPtr(
      workPtr,
      n,
      n - 1,
      n - 1,
      abs(load<f64>(workPtr + ((<usize>((n - 1) * n + (n - 1))) << 3)))
    )
  ) {
    return -1;
  }

  // Split the in-place factorization (held in u_out) into l_out (unit lower) and u_out (upper).
  memory.fill(lPtr, 0, (<usize>nn) << 3);
  for (let i: i32 = 0; i < n; i++) {
    const rowOff: usize = (<usize>i) * stride;
    if (i > 0) {
      const bytes: usize = (<usize>i) << 3;
      memory.copy(lPtr + rowOff, workPtr + rowOff, bytes);
      memory.fill(workPtr + rowOff, 0, bytes);
    }
    store<f64>(lPtr + rowOff + ((<usize>i) << 3), 1.0);
  }

  return 0;
}

/**
 * QR decomposition via Householder reflections.
 *
 * `a` is read-only (m*n, row-major) with `m >= n`. Outputs:
 *   - `q_out` (m*m): orthogonal factor stored as **Q^T**, i.e. the
 *     reconstruction is `A = Q^T * R` (NOT `A = Q * R`).
 *   - `r_out` (m*n): upper-trapezoidal R (zero below the diagonal)
 *
 * Returns 0 on success.
 */
export function matrix_qr_decompose(
  a: Float64Array,
  m: i32,
  n: i32,
  q_out: Float64Array,
  r_out: Float64Array,
  v_work: Float64Array | null
): i32 {
  const mn = checkedMul(m, n);
  const mm = checkedMul(m, m);
  checkLen(a.length, mn);
  checkLen(q_out.length, mm);
  checkLen(r_out.length, mn);

  const rPtr: usize = r_out.dataStart;
  const qPtr: usize = q_out.dataStart;
  const rStride: usize = (<usize>n) << 3;
  const qStride: usize = (<usize>m) << 3;

  // R starts as a copy of A; Q starts as I_m.
  memory.copy(rPtr, a.dataStart, (<usize>mn) << 3);
  memory.fill(qPtr, 0, (<usize>mm) << 3);
  for (let i: i32 = 0; i < m; i++) {
    store<f64>(qPtr + (<usize>i) * qStride + ((<usize>i) << 3), 1.0);
  }

  const minDim: i32 = m < n ? m : n;
  const vBuf: Float64Array =
    v_work !== null && v_work.length >= m ? v_work : new Float64Array(m);
  const vPtr: usize = vBuf.dataStart;

  const maxDim: i32 = m > n ? m : n;
  const wPtr: usize = maxDim <= QR_W_MAX ? QR_W_PTR : new Float64Array(maxDim).dataStart;

  for (let k: i32 = 0; k < minDim; k++) {
    const kOff: usize = (<usize>k) << 3;
    let norm: f64 = 0.0;
    let amax: f64 = 0.0;
    let colPtr: usize = rPtr + (<usize>k) * rStride + kOff;
    for (let i: i32 = k; i < m; i++) {
      const v: f64 = load<f64>(colPtr);
      norm += v * v;
      const av: f64 = abs(v);
      if (av > amax) amax = av;
      colPtr += rStride;
    }

    if (amax == 0.0 && norm == 0.0) {
      continue;
    }
    if (amax < TINY_COLUMN || (amax > HUGE_COLUMN && amax <= f64.MAX_VALUE)) {
      let scaled: f64 = 0.0;
      colPtr = rPtr + (<usize>k) * rStride + kOff;
      for (let i: i32 = k; i < m; i++) {
        const t: f64 = load<f64>(colPtr) / amax;
        scaled += t * t;
        colPtr += rStride;
      }
      norm = amax * sqrt(scaled);
    } else {
      norm = sqrt(norm);
    }

    const diagPtr: usize = rPtr + (<usize>k) * rStride + kOff;
    const akk: f64 = load<f64>(diagPtr);
    const sign: f64 = akk >= 0.0 ? 1.0 : -1.0;
    const u1: f64 = akk + sign * norm;

    store<f64>(vPtr, 1.0);
    let vDotV: f64 = 1.0;
    const rows: i32 = m - k;
    colPtr = diagPtr + rStride;
    for (let i: i32 = 1; i < rows; i++) {
      const vi: f64 = load<f64>(colPtr) / u1;
      store<f64>(vPtr + ((<usize>i) << 3), vi);
      vDotV += vi * vi;
      colPtr += rStride;
    }
    const tau: f64 = 2.0 / vDotV;

    // Row-major SIMD Householder updates on R[k..m-1, k..n-1] and Q[k..m-1, 0..m-1].
    applyHouseholderRowMajorPtr(rPtr, m, n, k, k, vPtr, tau, wPtr);
    applyHouseholderRowMajorPtr(qPtr, m, m, k, 0, vPtr, tau, wPtr);

    // Explicitly zero sub-diagonal entries of column k in R.
    colPtr = diagPtr + rStride;
    for (let i: i32 = k + 1; i < m; i++) {
      store<f64>(colPtr, 0.0);
      colPtr += rStride;
    }
  }

  return 0;
}

/**
 * Cholesky decomposition: `A = L * L^T` for symmetric positive-definite A.
 *
 * `a` is read-only (n*n). `l_out` (n*n) receives the lower-triangular
 * factor; the upper triangle is zeroed.
 *
 * Returns 0 on success, -1 if A is not positive-definite.
 *
 * Uses column-wise left-looking Cholesky with 4-row-at-a-time f64x2 SIMD dot products.
 */
export function matrix_cholesky(a: Float64Array, n: i32, l_out: Float64Array): i32 {
  const nn = checkedMul(n, n);
  checkLen(a.length, nn);
  checkLen(l_out.length, nn);

  const aPtr: usize = a.dataStart;
  const lPtr: usize = l_out.dataStart;
  const stride: usize = (<usize>n) << 3;
  memory.fill(lPtr, 0, (<usize>nn) << 3);

  for (let j: i32 = 0; j < n; j++) {
    const rowJ: usize = lPtr + (<usize>j) * stride;
    const jOff: usize = (<usize>j) << 3;

    // Diagonal element: L[j, j] = sqrt(A[j, j] - sum_{k<j} L[j, k]^2).
    let d0 = f64x2.splat(0.0);
    let d1 = f64x2.splat(0.0);
    let k: i32 = 0;
    const jEnd4: i32 = j & ~3;
    const jEnd2: i32 = j & ~1;
    for (; k < jEnd4; k += 4) {
      const off: usize = (<usize>k) << 3;
      const v0 = v128.load(rowJ + off);
      const v1 = v128.load(rowJ + off + 16);
      d0 = f64x2.add(d0, f64x2.mul(v0, v0));
      d1 = f64x2.add(d1, f64x2.mul(v1, v1));
    }
    for (; k < jEnd2; k += 2) {
      const off: usize = (<usize>k) << 3;
      const v0 = v128.load(rowJ + off);
      d0 = f64x2.add(d0, f64x2.mul(v0, v0));
    }
    const dSum = f64x2.add(d0, d1);
    let diagDot: f64 = f64x2.extract_lane(dSum, 0) + f64x2.extract_lane(dSum, 1);
    if (k < j) {
      const v: f64 = load<f64>(rowJ + ((<usize>k) << 3));
      diagDot += v * v;
    }
    const diagVal: f64 = load<f64>(aPtr + (<usize>j) * stride + jOff) - diagDot;
    if (diagVal <= 0.0) return -1; // not positive-definite
    const ljj: f64 = sqrt(diagVal);
    store<f64>(rowJ + jOff, ljj);

    // Off-diagonal column j: L[i, j] = (A[i, j] - dot(L[i, 0..j-1], L[j, 0..j-1])) / ljj.
    // Process 4 rows at a time so L[j, 0..j-1] is loaded once per 4 rows.
    let i: i32 = j + 1;
    const iEnd4: i32 = j + 1 + ((n - j - 1) & ~3);
    for (; i < iEnd4; i += 4) {
      const r0: usize = lPtr + (<usize>i) * stride;
      const r1: usize = r0 + stride;
      const r2: usize = r1 + stride;
      const r3: usize = r2 + stride;
      let s00 = f64x2.splat(0.0);
      let s01 = f64x2.splat(0.0);
      let s10 = f64x2.splat(0.0);
      let s11 = f64x2.splat(0.0);
      let s20 = f64x2.splat(0.0);
      let s21 = f64x2.splat(0.0);
      let s30 = f64x2.splat(0.0);
      let s31 = f64x2.splat(0.0);

      let kk: i32 = 0;
      for (; kk < jEnd4; kk += 4) {
        const off: usize = (<usize>kk) << 3;
        const lj0 = v128.load(rowJ + off);
        const lj1 = v128.load(rowJ + off + 16);
        s00 = f64x2.add(s00, f64x2.mul(v128.load(r0 + off), lj0));
        s01 = f64x2.add(s01, f64x2.mul(v128.load(r0 + off + 16), lj1));
        s10 = f64x2.add(s10, f64x2.mul(v128.load(r1 + off), lj0));
        s11 = f64x2.add(s11, f64x2.mul(v128.load(r1 + off + 16), lj1));
        s20 = f64x2.add(s20, f64x2.mul(v128.load(r2 + off), lj0));
        s21 = f64x2.add(s21, f64x2.mul(v128.load(r2 + off + 16), lj1));
        s30 = f64x2.add(s30, f64x2.mul(v128.load(r3 + off), lj0));
        s31 = f64x2.add(s31, f64x2.mul(v128.load(r3 + off + 16), lj1));
      }
      for (; kk < jEnd2; kk += 2) {
        const off: usize = (<usize>kk) << 3;
        const lj0 = v128.load(rowJ + off);
        s00 = f64x2.add(s00, f64x2.mul(v128.load(r0 + off), lj0));
        s10 = f64x2.add(s10, f64x2.mul(v128.load(r1 + off), lj0));
        s20 = f64x2.add(s20, f64x2.mul(v128.load(r2 + off), lj0));
        s30 = f64x2.add(s30, f64x2.mul(v128.load(r3 + off), lj0));
      }

      const t0 = f64x2.add(s00, s01);
      const t1 = f64x2.add(s10, s11);
      const t2 = f64x2.add(s20, s21);
      const t3 = f64x2.add(s30, s31);
      let dot0: f64 = f64x2.extract_lane(t0, 0) + f64x2.extract_lane(t0, 1);
      let dot1: f64 = f64x2.extract_lane(t1, 0) + f64x2.extract_lane(t1, 1);
      let dot2: f64 = f64x2.extract_lane(t2, 0) + f64x2.extract_lane(t2, 1);
      let dot3: f64 = f64x2.extract_lane(t3, 0) + f64x2.extract_lane(t3, 1);
      if (kk < j) {
        const off: usize = (<usize>kk) << 3;
        const lj: f64 = load<f64>(rowJ + off);
        dot0 += load<f64>(r0 + off) * lj;
        dot1 += load<f64>(r1 + off) * lj;
        dot2 += load<f64>(r2 + off) * lj;
        dot3 += load<f64>(r3 + off) * lj;
      }
      const a0: usize = aPtr + (<usize>i) * stride + jOff;
      store<f64>(r0 + jOff, (load<f64>(a0) - dot0) / ljj);
      store<f64>(r1 + jOff, (load<f64>(a0 + stride) - dot1) / ljj);
      store<f64>(r2 + jOff, (load<f64>(a0 + stride * 2) - dot2) / ljj);
      store<f64>(r3 + jOff, (load<f64>(a0 + stride * 3) - dot3) / ljj);
    }

    for (; i < n; i++) {
      const r0: usize = lPtr + (<usize>i) * stride;
      let s0 = f64x2.splat(0.0);
      let s1 = f64x2.splat(0.0);
      let kk: i32 = 0;
      for (; kk < jEnd4; kk += 4) {
        const off: usize = (<usize>kk) << 3;
        s0 = f64x2.add(s0, f64x2.mul(v128.load(r0 + off), v128.load(rowJ + off)));
        s1 = f64x2.add(s1, f64x2.mul(v128.load(r0 + off + 16), v128.load(rowJ + off + 16)));
      }
      for (; kk < jEnd2; kk += 2) {
        const off: usize = (<usize>kk) << 3;
        s0 = f64x2.add(s0, f64x2.mul(v128.load(r0 + off), v128.load(rowJ + off)));
      }
      const ts = f64x2.add(s0, s1);
      let dot: f64 = f64x2.extract_lane(ts, 0) + f64x2.extract_lane(ts, 1);
      if (kk < j) {
        const off: usize = (<usize>kk) << 3;
        dot += load<f64>(r0 + off) * load<f64>(rowJ + off);
      }
      store<f64>(r0 + jOff, (load<f64>(aPtr + (<usize>i) * stride + jOff) - dot) / ljj);
    }
  }
  return 0;
}

/**
 * Shared 4-row-at-a-time f64x2 SIMD multi-RHS elimination step for `matrix_inverse`:
 * for i in [rowStart, rowEnd): result[i, 0..n-1] -= work[i, j] * result[j, 0..n-1].
 */
function eliminateMultiRhsPtr(
  resPtr: usize,
  workPtr: usize,
  stride: usize,
  n: i32,
  j: i32,
  rowStart: i32,
  rowEnd: i32
): void {
  const rowJ: usize = resPtr + (<usize>j) * stride;
  const jOff: usize = (<usize>j) << 3;
  const nEnd4: i32 = n & ~3;
  const nEnd2: i32 = n & ~1;
  let i: i32 = rowStart;
  const iEnd4: i32 = rowStart + ((rowEnd - rowStart) & ~3);
  for (; i < iEnd4; i += 4) {
    const r0: usize = resPtr + (<usize>i) * stride;
    const r1: usize = r0 + stride;
    const r2: usize = r1 + stride;
    const r3: usize = r2 + stride;
    const w0: usize = workPtr + (<usize>i) * stride + jOff;
    const m0: f64 = load<f64>(w0);
    const m1: f64 = load<f64>(w0 + stride);
    const m2: f64 = load<f64>(w0 + stride * 2);
    const m3: f64 = load<f64>(w0 + stride * 3);
    const vm0 = f64x2.splat(m0);
    const vm1 = f64x2.splat(m1);
    const vm2 = f64x2.splat(m2);
    const vm3 = f64x2.splat(m3);

    let c: i32 = 0;
    for (; c < nEnd4; c += 4) {
      const off: usize = (<usize>c) << 3;
      const x0 = v128.load(rowJ + off);
      const x1 = v128.load(rowJ + off + 16);
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(vm0, x0)));
      v128.store(r0 + off + 16, f64x2.sub(v128.load(r0 + off + 16), f64x2.mul(vm0, x1)));
      v128.store(r1 + off, f64x2.sub(v128.load(r1 + off), f64x2.mul(vm1, x0)));
      v128.store(r1 + off + 16, f64x2.sub(v128.load(r1 + off + 16), f64x2.mul(vm1, x1)));
      v128.store(r2 + off, f64x2.sub(v128.load(r2 + off), f64x2.mul(vm2, x0)));
      v128.store(r2 + off + 16, f64x2.sub(v128.load(r2 + off + 16), f64x2.mul(vm2, x1)));
      v128.store(r3 + off, f64x2.sub(v128.load(r3 + off), f64x2.mul(vm3, x0)));
      v128.store(r3 + off + 16, f64x2.sub(v128.load(r3 + off + 16), f64x2.mul(vm3, x1)));
    }
    for (; c < nEnd2; c += 2) {
      const off: usize = (<usize>c) << 3;
      const x0 = v128.load(rowJ + off);
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(vm0, x0)));
      v128.store(r1 + off, f64x2.sub(v128.load(r1 + off), f64x2.mul(vm1, x0)));
      v128.store(r2 + off, f64x2.sub(v128.load(r2 + off), f64x2.mul(vm2, x0)));
      v128.store(r3 + off, f64x2.sub(v128.load(r3 + off), f64x2.mul(vm3, x0)));
    }
    if (c < n) {
      const off: usize = (<usize>c) << 3;
      const x: f64 = load<f64>(rowJ + off);
      store<f64>(r0 + off, load<f64>(r0 + off) - m0 * x);
      store<f64>(r1 + off, load<f64>(r1 + off) - m1 * x);
      store<f64>(r2 + off, load<f64>(r2 + off) - m2 * x);
      store<f64>(r3 + off, load<f64>(r3 + off) - m3 * x);
    }
  }
  for (; i < rowEnd; i++) {
    const m0: f64 = load<f64>(workPtr + (<usize>i) * stride + jOff);
    if (m0 == 0.0) continue;
    const r0: usize = resPtr + (<usize>i) * stride;
    const vm0 = f64x2.splat(m0);
    let c: i32 = 0;
    for (; c < nEnd4; c += 4) {
      const off: usize = (<usize>c) << 3;
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(vm0, v128.load(rowJ + off))));
      v128.store(
        r0 + off + 16,
        f64x2.sub(v128.load(r0 + off + 16), f64x2.mul(vm0, v128.load(rowJ + off + 16)))
      );
    }
    for (; c < nEnd2; c += 2) {
      const off: usize = (<usize>c) << 3;
      v128.store(r0 + off, f64x2.sub(v128.load(r0 + off), f64x2.mul(vm0, v128.load(rowJ + off))));
    }
    if (c < n) {
      const off: usize = (<usize>c) << 3;
      store<f64>(r0 + off, load<f64>(r0 + off) - m0 * load<f64>(rowJ + off));
    }
  }
}

/**
 * Compute `A^-1` for a square n*n matrix via SIMD LU + row-vectorized multi-RHS
 * forward/backward substitution across all `n` columns simultaneously.
 *
 * `work` is a scratch buffer of length >= n*n (size n*n + n to avoid allocating perm).
 * Returns 0 on success, -1 if A is singular (in which case `result` is left zeroed).
 */
export function matrix_inverse(
  a: Float64Array,
  n: i32,
  result: Float64Array,
  work: Float64Array
): i32 {
  const nn = checkedMul(n, n);
  checkLen(a.length, nn);
  checkLen(result.length, nn);
  checkLen(work.length, nn);
  if (n == 0) return 0;

  const workPtr: usize = work.dataStart;
  const resPtr: usize = result.dataStart;
  const stride: usize = (<usize>n) << 3;

  memory.copy(workPtr, a.dataStart, (<usize>nn) << 3);

  const permInWork: bool = work.length >= nn + n;
  const permFallback: Int32Array | null = permInWork ? null : new Int32Array(n);
  const permF64Ptr: usize = workPtr + ((<usize>nn) << 3);
  const permI32Ptr: usize = permInWork ? 0 : permFallback!.dataStart;
  for (let i: i32 = 0; i < n; i++) {
    if (permInWork) store<f64>(permF64Ptr + ((<usize>i) << 3), <f64>i);
    else store<i32>(permI32Ptr + ((<usize>i) << 2), i);
  }

  // SIMD Doolittle LU with partial pivoting.
  for (let k: i32 = 0; k < n - 1; k++) {
    const kOff: usize = (<usize>k) << 3;
    let maxVal: f64 = abs(load<f64>(workPtr + (<usize>k) * stride + kOff));
    let pivotRow: i32 = k;
    let scanPtr: usize = workPtr + (<usize>(k + 1)) * stride + kOff;
    for (let i: i32 = k + 1; i < n; i++) {
      const v: f64 = abs(load<f64>(scanPtr));
      if (v > maxVal) {
        maxVal = v;
        pivotRow = i;
      }
      scanPtr += stride;
    }
    if (pivotIsZeroPtr(workPtr, n, pivotRow, k, maxVal)) {
      memory.fill(resPtr, 0, (<usize>nn) << 3);
      return -1;
    }
    if (pivotRow != k) {
      swapRowsPtr(workPtr + (<usize>k) * stride, workPtr + (<usize>pivotRow) * stride, n);
      if (permInWork) {
        const offK: usize = (<usize>k) << 3;
        const offP: usize = (<usize>pivotRow) << 3;
        const tmp: f64 = load<f64>(permF64Ptr + offK);
        store<f64>(permF64Ptr + offK, load<f64>(permF64Ptr + offP));
        store<f64>(permF64Ptr + offP, tmp);
      } else {
        const offK: usize = (<usize>k) << 2;
        const offP: usize = (<usize>pivotRow) << 2;
        const tmp: i32 = load<i32>(permI32Ptr + offK);
        store<i32>(permI32Ptr + offK, load<i32>(permI32Ptr + offP));
        store<i32>(permI32Ptr + offP, tmp);
      }
    }
    luEliminateColumnPtr(workPtr, n, k);
  }
  if (
    pivotIsZeroPtr(
      workPtr,
      n,
      n - 1,
      n - 1,
      abs(load<f64>(workPtr + ((<usize>((n - 1) * n + (n - 1))) << 3)))
    )
  ) {
    memory.fill(resPtr, 0, (<usize>nn) << 3);
    return -1;
  }

  // Initialize result = P (permuted identity: row i has 1.0 at col = perm[i]).
  memory.fill(resPtr, 0, (<usize>nn) << 3);
  for (let i: i32 = 0; i < n; i++) {
    const p: i32 = permInWork
      ? <i32>load<f64>(permF64Ptr + ((<usize>i) << 3))
      : load<i32>(permI32Ptr + ((<usize>i) << 2));
    store<f64>(resPtr + (<usize>i) * stride + ((<usize>p) << 3), 1.0);
  }

  const nEnd4: i32 = n & ~3;
  const nEnd2: i32 = n & ~1;

  // Row-vectorized multi-RHS forward substitution: L * Y = P (in-place in result).
  for (let j: i32 = 0; j < n - 1; j++) {
    eliminateMultiRhsPtr(resPtr, workPtr, stride, n, j, j + 1, n);
  }

  // Row-vectorized multi-RHS backward substitution: U * X = Y (in-place in result).
  for (let j: i32 = n - 1; j >= 0; j--) {
    const rowJ: usize = resPtr + (<usize>j) * stride;
    const jOff: usize = (<usize>j) << 3;
    const ujj: f64 = load<f64>(workPtr + (<usize>j) * stride + jOff);
    const vUjj = f64x2.splat(ujj);

    // Scale row j by 1 / U[j, j] using exact IEEE f64x2.div.
    let c: i32 = 0;
    for (; c < nEnd4; c += 4) {
      const off: usize = (<usize>c) << 3;
      v128.store(rowJ + off, f64x2.div(v128.load(rowJ + off), vUjj));
      v128.store(rowJ + off + 16, f64x2.div(v128.load(rowJ + off + 16), vUjj));
    }
    for (; c < nEnd2; c += 2) {
      const off: usize = (<usize>c) << 3;
      v128.store(rowJ + off, f64x2.div(v128.load(rowJ + off), vUjj));
    }
    if (c < n) {
      const off: usize = (<usize>c) << 3;
      store<f64>(rowJ + off, load<f64>(rowJ + off) / ujj);
    }

    if (j > 0) {
      eliminateMultiRhsPtr(resPtr, workPtr, stride, n, j, 0, j);
    }
  }

  return 0;
}

/**
 * Determinant of a square n*n matrix via SIMD LU.
 *
 * Returns `det(A)`. Returns 0.0 when a pivot of steps 0 to n-2 is zero by the pivot rule.
 * `work` is a scratch Float64Array of length >= n*n.
 */
export function matrix_determinant(a: Float64Array, n: i32, work: Float64Array): f64 {
  const nn = checkedMul(n, n);
  checkLen(a.length, nn);
  checkLen(work.length, nn);

  const workPtr: usize = work.dataStart;
  const stride: usize = (<usize>n) << 3;
  memory.copy(workPtr, a.dataStart, (<usize>nn) << 3);

  let swaps: i32 = 0;

  for (let k: i32 = 0; k < n - 1; k++) {
    const kOff: usize = (<usize>k) << 3;
    let maxVal: f64 = abs(load<f64>(workPtr + (<usize>k) * stride + kOff));
    let pivotRow: i32 = k;
    let scanPtr: usize = workPtr + (<usize>(k + 1)) * stride + kOff;
    for (let i: i32 = k + 1; i < n; i++) {
      const v: f64 = abs(load<f64>(scanPtr));
      if (v > maxVal) {
        maxVal = v;
        pivotRow = i;
      }
      scanPtr += stride;
    }
    if (pivotIsZeroPtr(workPtr, n, pivotRow, k, maxVal)) return 0.0;
    if (pivotRow != k) {
      swapRowsPtr(workPtr + (<usize>k) * stride, workPtr + (<usize>pivotRow) * stride, n);
      swaps++;
    }
    luEliminateColumnPtr(workPtr, n, k);
  }

  // det(A) = (-1)^swaps * product(diag(U)).
  return scaledDiagonalProduct(work, n, swaps % 2 == 0 ? 1.0 : -1.0);
}
