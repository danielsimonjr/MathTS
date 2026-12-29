/**
 * GEMM lowering for binary float64 Einstein summation contractions (#1803 Wave 2.1 + pure-JS lowering).
 *
 * Detects 2-operand float64 contractions whose index pattern decomposes into
 * `(B, M, K) @ (B, K, N) -> (B, M, N)` (including transposed inputs, higher-rank
 * tensor contractions reshaped to 2-D matrices, broadcasted batch axes, and
 * permuted outputs):
 * - When deterministic mode is off, WASM is ready, and per-GEMM flops `M * K * N`
 *   meets `backendManager`'s configured `'multiply'` WASM threshold (`13,824`
 *   by default), delegates each `(M, K) @ (K, N)` product to
 *   `backendManager.multiply` (AssemblyScript WASM SIMD GEMM).
 * - Otherwise, when deterministic mode is off and total flops `B * M * K * N`
 *   meets `JS_GEMM_MIN_FLOPS`, executes a zero-copy 4×2 register-blocked pure-JS
 *   `Float64Array` GEMM directly into the output buffer in exact left-to-right
 *   `k = 0..K-1` accumulation order (0 ULP bit-identical to the TS einsum loop).
 *
 * Non-GEMM patterns (traces, diagonals, solo-axis reductions, Hadamard, outer
 * products, pure inner/dot products, size-1 contracted-axis broadcasts),
 * tiny contractions, non-float64 dtypes, and deterministic calls return `null`
 * so the caller stays on the pure TypeScript einsum kernel with zero extra
 * wrapper allocations.
 */

import { isDeterministic, rowMajorStrides } from '@danielsimonjr/mathts-core';
import {
  DENSE_MATRIX_MAX_ELEMENTS,
  DenseMatrix,
  backendManager,
  wasmBackend,
} from '@danielsimonjr/mathts-matrix';

/** Minimum total multiply-add flops to engage the pure-JS GEMM lowering path. */
const JS_GEMM_MIN_FLOPS = 64;

/** Read-only strided view over a backing `Float64Array` for GEMM packing. */
export interface Float64StridedInput {
  readonly shape: ReadonlyArray<number>;
  readonly offset: number;
  readonly strides: ReadonlyArray<number>;
  readonly buffer: Float64Array;
}

/**
 * Fast pre-check before inspecting operand labels or reading backing storage.
 * Returns `true` only when deterministic mode is off and the WASM backend has
 * been initialized.
 */
export function isWasmGemmReady(): boolean {
  return !isDeterministic() && wasmBackend.isReady();
}

/**
 * Fast pre-check for any GEMM lowering (WASM or pure-JS).
 * Returns `true` whenever deterministic mode is off.
 */
export function isGemmLoweringEnabled(): boolean {
  return !isDeterministic();
}

/**
 * Zero-allocation mathematical upper-bound check on per-GEMM multiply-add flops
 * for WASM routing.
 *
 * For any binary GEMM contraction `(B, M, K) @ (B, K, N) -> (B, M, N)` with
 * `sizeA = B_a * M * K`, `sizeB = B_b * K * N`, and `outSize = B * M * N`,
 * we have `(M * K * N)^2 <= sizeA * sizeB * outSize`. If even that upper bound
 * stays below `backendManager`'s live `'multiply'` WASM threshold, the
 * contraction cannot engage WASM and bails out with zero allocations.
 */
export function couldMeetWasmGemmThreshold(sizeA: number, sizeB: number, outSize: number): boolean {
  if (sizeA <= 0 || sizeB <= 0 || outSize <= 0) return false;
  const maxFlops = Math.ceil(Math.sqrt(sizeA * sizeB * outSize));
  return backendManager.selectBackend(maxFlops, 'multiply').type === 'wasm';
}

/**
 * Zero-allocation upper-bound check on total multiply-add flops for GEMM
 * lowering (pure-JS or WASM).
 */
export function couldMeetGemmThreshold(sizeA: number, sizeB: number, outSize: number): boolean {
  if (sizeA <= 0 || sizeB <= 0 || outSize <= 0) return false;
  return sizeA * sizeB * outSize >= JS_GEMM_MIN_FLOPS * JS_GEMM_MIN_FLOPS;
}

/**
 * Pure-JS 4×2 register-blocked row-major `Float64Array` GEMM writing
 * `A (m × k) · B (k × n)` directly into `out[outOff .. outOff + m*n - 1]`.
 *
 * Every output entry accumulates `0 + sum_{q=0}^{k-1} A[i,q] * B[q,j]` in
 * strictly increasing `q` order, preserving 0-ULP bit-identity with the scalar
 * einsum loop (including `NaN`, `±Infinity`, `0 * Infinity`, and `-0`).
 */
function jsGemmInto(
  a: Float64Array,
  aOff: number,
  b: Float64Array,
  bOff: number,
  out: Float64Array,
  outOff: number,
  m: number,
  k: number,
  n: number,
  bCol0: Float64Array,
  bCol1: Float64Array
): void {
  // Fast path: matrix-vector (n === 1), contiguous dot products.
  if (n === 1) {
    for (let i = 0; i < m; i++) {
      const ai = aOff + i * k;
      let s = 0;
      for (let q = 0; q < k; q++) {
        s += a[ai + q]! * b[bOff + q]!;
      }
      out[outOff + i] = s;
    }
    return;
  }

  // Fast path: vector-matrix (m === 1), 4-column unrolled row-major scan.
  if (m === 1) {
    let j = 0;
    for (; j + 3 < n; j += 4) {
      let s0 = 0;
      let s1 = 0;
      let s2 = 0;
      let s3 = 0;
      for (let q = 0; q < k; q++) {
        const aq = a[aOff + q]!;
        const bq = bOff + q * n + j;
        s0 += aq * b[bq]!;
        s1 += aq * b[bq + 1]!;
        s2 += aq * b[bq + 2]!;
        s3 += aq * b[bq + 3]!;
      }
      out[outOff + j] = s0;
      out[outOff + j + 1] = s1;
      out[outOff + j + 2] = s2;
      out[outOff + j + 3] = s3;
    }
    for (; j < n; j++) {
      let s = 0;
      for (let q = 0; q < k; q++) {
        s += a[aOff + q]! * b[bOff + q * n + j]!;
      }
      out[outOff + j] = s;
    }
    return;
  }

  // General case: pack pairs of columns of B into L1-resident scratch vectors,
  // then process 4 rows of A per inner pass (4×2 register block).
  let j = 0;
  for (; j + 1 < n; j += 2) {
    for (let q = 0; q < k; q++) {
      const bq = bOff + q * n + j;
      bCol0[q] = b[bq]!;
      bCol1[q] = b[bq + 1]!;
    }

    let i = 0;
    for (; i + 3 < m; i += 4) {
      const a0 = aOff + i * k;
      const a1 = a0 + k;
      const a2 = a1 + k;
      const a3 = a2 + k;
      let s00 = 0;
      let s01 = 0;
      let s10 = 0;
      let s11 = 0;
      let s20 = 0;
      let s21 = 0;
      let s30 = 0;
      let s31 = 0;
      for (let q = 0; q < k; q++) {
        const b0 = bCol0[q]!;
        const b1 = bCol1[q]!;
        const v0 = a[a0 + q]!;
        const v1 = a[a1 + q]!;
        const v2 = a[a2 + q]!;
        const v3 = a[a3 + q]!;
        s00 += v0 * b0;
        s01 += v0 * b1;
        s10 += v1 * b0;
        s11 += v1 * b1;
        s20 += v2 * b0;
        s21 += v2 * b1;
        s30 += v3 * b0;
        s31 += v3 * b1;
      }
      const o0 = outOff + i * n + j;
      out[o0] = s00;
      out[o0 + 1] = s01;
      out[o0 + n] = s10;
      out[o0 + n + 1] = s11;
      out[o0 + 2 * n] = s20;
      out[o0 + 2 * n + 1] = s21;
      out[o0 + 3 * n] = s30;
      out[o0 + 3 * n + 1] = s31;
    }

    for (; i < m; i++) {
      const ai = aOff + i * k;
      let s0 = 0;
      let s1 = 0;
      for (let q = 0; q < k; q++) {
        const v = a[ai + q]!;
        s0 += v * bCol0[q]!;
        s1 += v * bCol1[q]!;
      }
      const oi = outOff + i * n + j;
      out[oi] = s0;
      out[oi + 1] = s1;
    }
  }

  if (j < n) {
    for (let q = 0; q < k; q++) {
      bCol0[q] = b[bOff + q * n + j]!;
    }
    let i = 0;
    for (; i + 3 < m; i += 4) {
      const a0 = aOff + i * k;
      const a1 = a0 + k;
      const a2 = a1 + k;
      const a3 = a2 + k;
      let s0 = 0;
      let s1 = 0;
      let s2 = 0;
      let s3 = 0;
      for (let q = 0; q < k; q++) {
        const b0 = bCol0[q]!;
        s0 += a[a0 + q]! * b0;
        s1 += a[a1 + q]! * b0;
        s2 += a[a2 + q]! * b0;
        s3 += a[a3 + q]! * b0;
      }
      const o0 = outOff + i * n + j;
      out[o0] = s0;
      out[o0 + n] = s1;
      out[o0 + 2 * n] = s2;
      out[o0 + 3 * n] = s3;
    }
    for (; i < m; i++) {
      const ai = aOff + i * k;
      let s = 0;
      for (let q = 0; q < k; q++) {
        s += a[ai + q]! * bCol0[q]!;
      }
      out[outOff + i * n + j] = s;
    }
  }
}

/**
 * Materialize a contiguous row-major `Float64Array` in axis order `perm`,
 * reading directly from a strided view in a single pass.
 *
 * Returns `srcBuf` (or a zero-copy `.subarray(...)` view) without allocating
 * when the requested axis order is already C-contiguous in memory.
 */
function packStridedAxisOrder(
  srcBuf: Float64Array,
  srcOffset: number,
  srcStrides: ReadonlyArray<number>,
  perm: ReadonlyArray<number>,
  dstShape: ReadonlyArray<number>,
  totalSize: number
): Float64Array {
  const rank = perm.length;
  const permStrides = new Array<number>(rank);
  let isContiguousLayout = true;
  let expectedStride = 1;
  for (let d = rank - 1; d >= 0; d--) {
    const dim = dstShape[d]!;
    const st = srcStrides[perm[d]!]!;
    permStrides[d] = st;
    if (dim > 1 && st !== expectedStride) {
      isContiguousLayout = false;
    }
    expectedStride *= dim;
  }

  if (isContiguousLayout) {
    if (srcOffset === 0 && srcBuf.length === totalSize) {
      return srcBuf;
    }
    return srcBuf.subarray(srcOffset, srcOffset + totalSize);
  }

  const out = new Float64Array(totalSize);
  const last = rank - 1;
  const innerLen = dstShape[last]!;
  const innerStride = permStrides[last]!;
  const outerRank = last;
  const outerCount = totalSize / innerLen;
  const coords = new Array<number>(outerRank).fill(0);
  let baseSrc = srcOffset;
  let dstIdx = 0;

  for (let outer = 0; outer < outerCount; outer++) {
    let srcIdx = baseSrc;
    for (let j = 0; j < innerLen; j++) {
      out[dstIdx++] = srcBuf[srcIdx]!;
      srcIdx += innerStride;
    }
    for (let k = outerRank - 1; k >= 0; k--) {
      if (++coords[k]! < dstShape[k]!) {
        baseSrc += permStrides[k]!;
        break;
      }
      baseSrc -= permStrides[k]! * (dstShape[k]! - 1);
      coords[k] = 0;
    }
  }

  return out;
}

/**
 * Per-axis slab strides for batched GEMM iteration, setting stride `0` on any
 * size-1 axis so broadcasted batch dimensions reuse slab 0 without copying.
 */
function computeBatchSlabStrides(ownBatchShape: ReadonlyArray<number>): number[] {
  const strides = rowMajorStrides(ownBatchShape);
  for (let i = 0; i < ownBatchShape.length; i++) {
    if (ownBatchShape[i] === 1) strides[i] = 0;
  }
  return strides;
}

/**
 * Attempt to execute a 2-operand float64 einsum contraction via batched GEMM.
 *
 * Uses `backendManager.multiply` (AssemblyScript WASM SIMD GEMM) when WASM is
 * ready and per-GEMM flops meet the configured `'multiply'` threshold, and
 * otherwise executes a zero-copy pure-JS `Float64Array` GEMM (`jsGemmInto`)
 * whenever total flops meet `JS_GEMM_MIN_FLOPS`.
 *
 * Returns the row-major output `Float64Array` (matching `outputLabels` order),
 * or `null` to fall through to the pure TypeScript einsum kernel.
 */
export function tryBinaryEinsumGemm(
  a: Float64StridedInput,
  b: Float64StridedInput,
  labelsA: ReadonlyArray<number>,
  labelsB: ReadonlyArray<number>,
  outputLabels: ReadonlyArray<number>,
  labelDims: ReadonlyArray<number>,
  kOrderById = false
): Float64Array | null {
  if (isDeterministic()) {
    return null;
  }

  const nLabels = labelDims.length;
  // Reject repeated labels within either operand (diagonals / traces).
  const aPos = new Int32Array(nLabels).fill(-1);
  for (let ax = 0; ax < labelsA.length; ax++) {
    const id = labelsA[ax]!;
    if (aPos[id] !== -1) return null;
    aPos[id] = ax;
  }
  const bPos = new Int32Array(nLabels).fill(-1);
  for (let ax = 0; ax < labelsB.length; ax++) {
    const id = labelsB[ax]!;
    if (bPos[id] !== -1) return null;
    bPos[id] = ax;
  }

  // Partition output labels into batch (A ∩ B ∩ Out), M ((A \ B) ∩ Out), N ((B \ A) ∩ Out),
  // preserving output order within each group to avoid output permutation when possible.
  const outSeen = new Uint8Array(nLabels);
  const batchLabels: number[] = [];
  const mLabels: number[] = [];
  const nLabelsOut: number[] = [];
  for (let i = 0; i < outputLabels.length; i++) {
    const id = outputLabels[i]!;
    if (outSeen[id] !== 0) return null;
    outSeen[id] = 1;
    const inA = aPos[id] !== -1;
    const inB = bPos[id] !== -1;
    if (inA && inB) {
      batchLabels.push(id);
    } else if (inA) {
      mLabels.push(id);
    } else if (inB) {
      nLabelsOut.push(id);
    } else {
      return null;
    }
  }

  // Collect contracted labels (A ∩ B) \ Out. Reject solo-reduced axes (labels in only one operand
  // and absent from output).
  const kLabels: number[] = [];
  for (let ax = 0; ax < labelsA.length; ax++) {
    const id = labelsA[ax]!;
    if (outSeen[id] === 0) {
      if (bPos[id] === -1) return null;
      kLabels.push(id);
    }
  }
  for (let ax = 0; ax < labelsB.length; ax++) {
    const id = labelsB[ax]!;
    if (outSeen[id] === 0 && aPos[id] === -1) {
      return null;
    }
  }
  if (kOrderById && kLabels.length > 1) {
    kLabels.sort((x, y) => x - y);
  }

  // Require at least one contracted axis (excludes Hadamard & outer products)
  // and at least one free M/N axis (excludes pure inner/dot products).
  if (kLabels.length === 0 || (mLabels.length === 0 && nLabelsOut.length === 0)) {
    return null;
  }

  // Compute GEMM dimensions (B, M, K, N) and reject size-1 broadcasting on non-batch axes.
  const batchDims: number[] = [];
  let batchSize = 1;
  for (let i = 0; i < batchLabels.length; i++) {
    const d = labelDims[batchLabels[i]!]!;
    batchDims.push(d);
    batchSize *= d;
  }

  let m = 1;
  for (let i = 0; i < mLabels.length; i++) {
    const id = mLabels[i]!;
    const d = labelDims[id]!;
    if (a.shape[aPos[id]!] !== d) return null;
    m *= d;
  }

  let n = 1;
  for (let i = 0; i < nLabelsOut.length; i++) {
    const id = nLabelsOut[i]!;
    const d = labelDims[id]!;
    if (b.shape[bPos[id]!] !== d) return null;
    n *= d;
  }

  let k = 1;
  for (let i = 0; i < kLabels.length; i++) {
    const id = kLabels[i]!;
    const d = labelDims[id]!;
    if (a.shape[aPos[id]!] !== d || b.shape[bPos[id]!] !== d) return null;
    k *= d;
  }

  if (batchSize === 0 || m === 0 || k === 0 || n === 0) {
    return null;
  }

  const flopsPerGemm = m * k * n;
  const fitsDenseMatrix =
    m <= DENSE_MATRIX_MAX_ELEMENTS / k &&
    k <= DENSE_MATRIX_MAX_ELEMENTS / n &&
    m <= DENSE_MATRIX_MAX_ELEMENTS / n;
  const useWasm =
    fitsDenseMatrix &&
    wasmBackend.isReady() &&
    backendManager.selectBackend(flopsPerGemm, 'multiply').type === 'wasm';

  if (!useWasm && batchSize * flopsPerGemm < JS_GEMM_MIN_FLOPS) {
    return null;
  }

  // Pack A into [...batch, ...M, ...K] and B into [...batch, ...K, ...N].
  const batchRank = batchLabels.length;
  const aOrderLabels = [...batchLabels, ...mLabels, ...kLabels];
  const aPerm = new Array<number>(aOrderLabels.length);
  const aDstShape = new Array<number>(aOrderLabels.length);
  let aTotalSize = 1;
  for (let i = 0; i < aOrderLabels.length; i++) {
    const ax = aPos[aOrderLabels[i]!]!;
    aPerm[i] = ax;
    const dim = a.shape[ax]!;
    aDstShape[i] = dim;
    aTotalSize *= dim;
  }

  const bOrderLabels = [...batchLabels, ...kLabels, ...nLabelsOut];
  const bPerm = new Array<number>(bOrderLabels.length);
  const bDstShape = new Array<number>(bOrderLabels.length);
  let bTotalSize = 1;
  for (let i = 0; i < bOrderLabels.length; i++) {
    const ax = bPos[bOrderLabels[i]!]!;
    bPerm[i] = ax;
    const dim = b.shape[ax]!;
    bDstShape[i] = dim;
    bTotalSize *= dim;
  }

  const aPacked = packStridedAxisOrder(a.buffer, a.offset, a.strides, aPerm, aDstShape, aTotalSize);
  const bPacked = packStridedAxisOrder(b.buffer, b.offset, b.strides, bPerm, bDstShape, bTotalSize);

  let gemmOut: Float64Array;
  if (batchSize === 1) {
    if (useWasm) {
      const c = backendManager.multiply(
        new DenseMatrix(m, k, aPacked),
        new DenseMatrix(k, n, bPacked)
      );
      gemmOut = c.toFloat64Array();
    } else {
      gemmOut = new Float64Array(m * n);
      const bCol0 = m > 1 && n > 1 ? new Float64Array(k) : EMPTY_F64;
      const bCol1 = m > 1 && n > 1 ? new Float64Array(k) : EMPTY_F64;
      jsGemmInto(aPacked, 0, bPacked, 0, gemmOut, 0, m, k, n, bCol0, bCol1);
    }
  } else {
    const mk = m * k;
    const kn = k * n;
    const mn = m * n;
    gemmOut = new Float64Array(batchSize * mn);
    const aBatchShape = aDstShape.slice(0, batchRank);
    const bBatchShape = bDstShape.slice(0, batchRank);
    const aBatchSlabStrides = computeBatchSlabStrides(aBatchShape);
    const bBatchSlabStrides = computeBatchSlabStrides(bBatchShape);
    const batchCoords = new Array<number>(batchRank).fill(0);
    let aSlab = 0;
    let bSlab = 0;
    const bCol0 = !useWasm && m > 1 && n > 1 ? new Float64Array(k) : EMPTY_F64;
    const bCol1 = !useWasm && m > 1 && n > 1 ? new Float64Array(k) : EMPTY_F64;

    for (let batch = 0; batch < batchSize; batch++) {
      if (useWasm) {
        const aSlice = aPacked.subarray(aSlab * mk, aSlab * mk + mk);
        const bSlice = bPacked.subarray(bSlab * kn, bSlab * kn + kn);
        const c = backendManager.multiply(
          new DenseMatrix(m, k, aSlice),
          new DenseMatrix(k, n, bSlice)
        );
        gemmOut.set(c.toFloat64Array(), batch * mn);
      } else {
        jsGemmInto(
          aPacked,
          aSlab * mk,
          bPacked,
          bSlab * kn,
          gemmOut,
          batch * mn,
          m,
          k,
          n,
          bCol0,
          bCol1
        );
      }

      for (let ax = batchRank - 1; ax >= 0; ax--) {
        if (++batchCoords[ax]! < batchDims[ax]!) {
          aSlab += aBatchSlabStrides[ax]!;
          bSlab += bBatchSlabStrides[ax]!;
          break;
        }
        aSlab -= aBatchSlabStrides[ax]! * (batchDims[ax]! - 1);
        bSlab -= bBatchSlabStrides[ax]! * (batchDims[ax]! - 1);
        batchCoords[ax] = 0;
      }
    }
  }

  // Reorder GEMM output [...batch, ...M, ...N] into requested outputLabels (zero-copy when already aligned).
  const gemmOutLabels = [...batchLabels, ...mLabels, ...nLabelsOut];
  const gemmLabelPos = new Int32Array(nLabels).fill(-1);
  const gemmOutShape = new Array<number>(gemmOutLabels.length);
  for (let i = 0; i < gemmOutLabels.length; i++) {
    const id = gemmOutLabels[i]!;
    gemmLabelPos[id] = i;
    gemmOutShape[i] = labelDims[id]!;
  }
  const outPerm = new Array<number>(outputLabels.length);
  const outShape = new Array<number>(outputLabels.length);
  for (let i = 0; i < outputLabels.length; i++) {
    const id = outputLabels[i]!;
    outPerm[i] = gemmLabelPos[id]!;
    outShape[i] = labelDims[id]!;
  }

  return packStridedAxisOrder(
    gemmOut,
    0,
    rowMajorStrides(gemmOutShape),
    outPerm,
    outShape,
    gemmOut.length
  );
}

const EMPTY_F64 = new Float64Array(0);
