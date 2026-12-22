/**
 * GEMM lowering for binary float64 Einstein summation contractions (#1803 Wave 2.1).
 *
 * Detects 2-operand float64 contractions whose index pattern decomposes into
 * `(B, M, K) @ (B, K, N) -> (B, M, N)` (including transposed inputs, higher-rank
 * tensor contractions reshaped to 2-D matrices, broadcasted batch axes, and
 * permuted outputs) and delegates each `(M, K) @ (K, N)` product to
 * `backendManager.multiply` (AssemblyScript WASM SIMD GEMM) when:
 * - deterministic mode (`isDeterministic()`) is off,
 * - the WASM backend is loaded and ready (`wasmBackend.isReady()`),
 * - per-GEMM multiply-add flops `M * K * N` meets the configured `multiply`
 *   threshold on `backendManager` (`13,824` by default from `DEFAULT_CONFIG`), and
 * - matrix dimensions fit within `DENSE_MATRIX_MAX_ELEMENTS`.
 *
 * Non-GEMM patterns (traces, diagonals, solo-axis reductions, Hadamard, outer
 * products, pure inner/dot products, size-1 contracted-axis broadcasts),
 * sub-threshold sizes, non-float64 dtypes, and deterministic/uninitialized calls
 * return `null` so the caller stays on the pure TypeScript einsum kernel with
 * zero extra wrapper allocations.
 */

import { isDeterministic, rowMajorStrides } from '@danielsimonjr/mathts-core';
import {
  DENSE_MATRIX_MAX_ELEMENTS,
  DenseMatrix,
  backendManager,
  wasmBackend,
} from '@danielsimonjr/mathts-matrix';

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
 * Zero-allocation mathematical upper-bound check on per-GEMM multiply-add flops.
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
 * Attempt to execute a 2-operand float64 einsum contraction via batched GEMM
 * (`backendManager.multiply`).
 *
 * Returns the row-major output `Float64Array` (matching `outputLabels` order)
 * when the contraction is GEMM-shaped and `backendManager` selects `'wasm'`,
 * or `null` to fall through to the pure TypeScript einsum kernel.
 */
export function tryBinaryEinsumGemm(
  a: Float64StridedInput,
  b: Float64StridedInput,
  labelsA: ReadonlyArray<number>,
  labelsB: ReadonlyArray<number>,
  outputLabels: ReadonlyArray<number>,
  labelDims: ReadonlyArray<number>
): Float64Array | null {
  if (!isWasmGemmReady()) {
    return null;
  }

  // Reject repeated labels within either operand (diagonals / traces).
  const aPos = new Map<number, number>();
  for (let ax = 0; ax < labelsA.length; ax++) {
    const id = labelsA[ax]!;
    if (aPos.has(id)) return null;
    aPos.set(id, ax);
  }
  const bPos = new Map<number, number>();
  for (let ax = 0; ax < labelsB.length; ax++) {
    const id = labelsB[ax]!;
    if (bPos.has(id)) return null;
    bPos.set(id, ax);
  }

  // Partition output labels into batch (A ∩ B ∩ Out), M ((A \ B) ∩ Out), N ((B \ A) ∩ Out),
  // preserving output order within each group to avoid output permutation when possible.
  const outSet = new Set<number>();
  const batchLabels: number[] = [];
  const mLabels: number[] = [];
  const nLabels: number[] = [];
  for (let i = 0; i < outputLabels.length; i++) {
    const id = outputLabels[i]!;
    if (outSet.has(id)) return null;
    outSet.add(id);
    const inA = aPos.has(id);
    const inB = bPos.has(id);
    if (inA && inB) {
      batchLabels.push(id);
    } else if (inA) {
      mLabels.push(id);
    } else if (inB) {
      nLabels.push(id);
    } else {
      return null;
    }
  }

  // Collect contracted labels (A ∩ B) \ Out in operand-A axis order (matches TS accumulation order).
  // Reject solo-reduced axes (labels in only one operand and absent from output).
  const kLabels: number[] = [];
  for (let ax = 0; ax < labelsA.length; ax++) {
    const id = labelsA[ax]!;
    if (!outSet.has(id)) {
      if (!bPos.has(id)) return null;
      kLabels.push(id);
    }
  }
  for (let ax = 0; ax < labelsB.length; ax++) {
    const id = labelsB[ax]!;
    if (!outSet.has(id) && !aPos.has(id)) {
      return null;
    }
  }

  // Require at least one contracted axis (excludes Hadamard & outer products)
  // and at least one free M/N axis (excludes pure inner/dot products).
  if (kLabels.length === 0 || (mLabels.length === 0 && nLabels.length === 0)) {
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
    if (a.shape[aPos.get(id)!] !== d) return null;
    m *= d;
  }

  let n = 1;
  for (let i = 0; i < nLabels.length; i++) {
    const id = nLabels[i]!;
    const d = labelDims[id]!;
    if (b.shape[bPos.get(id)!] !== d) return null;
    n *= d;
  }

  let k = 1;
  for (let i = 0; i < kLabels.length; i++) {
    const id = kLabels[i]!;
    const d = labelDims[id]!;
    if (a.shape[aPos.get(id)!] !== d || b.shape[bPos.get(id)!] !== d) return null;
    k *= d;
  }

  if (batchSize === 0 || m === 0 || k === 0 || n === 0) {
    return null;
  }

  // Guard DenseMatrix allocation limits before computing flops or packing.
  if (
    m > DENSE_MATRIX_MAX_ELEMENTS / k ||
    k > DENSE_MATRIX_MAX_ELEMENTS / n ||
    m > DENSE_MATRIX_MAX_ELEMENTS / n
  ) {
    return null;
  }

  // Gate per GEMM call against BackendManager's live multiply threshold (13,824 default).
  const flopsPerGemm = m * k * n;
  if (backendManager.selectBackend(flopsPerGemm, 'multiply').type !== 'wasm') {
    return null;
  }

  // Pack A into [...batch, ...M, ...K] and B into [...batch, ...K, ...N].
  const batchRank = batchLabels.length;
  const aOrderLabels = [...batchLabels, ...mLabels, ...kLabels];
  const aPerm = new Array<number>(aOrderLabels.length);
  const aDstShape = new Array<number>(aOrderLabels.length);
  let aTotalSize = 1;
  for (let i = 0; i < aOrderLabels.length; i++) {
    const ax = aPos.get(aOrderLabels[i]!)!;
    aPerm[i] = ax;
    const dim = a.shape[ax]!;
    aDstShape[i] = dim;
    aTotalSize *= dim;
  }

  const bOrderLabels = [...batchLabels, ...kLabels, ...nLabels];
  const bPerm = new Array<number>(bOrderLabels.length);
  const bDstShape = new Array<number>(bOrderLabels.length);
  let bTotalSize = 1;
  for (let i = 0; i < bOrderLabels.length; i++) {
    const ax = bPos.get(bOrderLabels[i]!)!;
    bPerm[i] = ax;
    const dim = b.shape[ax]!;
    bDstShape[i] = dim;
    bTotalSize *= dim;
  }

  const aPacked = packStridedAxisOrder(a.buffer, a.offset, a.strides, aPerm, aDstShape, aTotalSize);
  const bPacked = packStridedAxisOrder(b.buffer, b.offset, b.strides, bPerm, bDstShape, bTotalSize);

  let gemmOut: Float64Array;
  if (batchSize === 1) {
    const c = backendManager.multiply(
      new DenseMatrix(m, k, aPacked),
      new DenseMatrix(k, n, bPacked)
    );
    gemmOut = c.toFloat64Array();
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

    for (let batch = 0; batch < batchSize; batch++) {
      const aSlice = aPacked.subarray(aSlab * mk, aSlab * mk + mk);
      const bSlice = bPacked.subarray(bSlab * kn, bSlab * kn + kn);
      const c = backendManager.multiply(
        new DenseMatrix(m, k, aSlice),
        new DenseMatrix(k, n, bSlice)
      );
      gemmOut.set(c.toFloat64Array(), batch * mn);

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
  const gemmOutLabels = [...batchLabels, ...mLabels, ...nLabels];
  const gemmLabelPos = new Map<number, number>();
  const gemmOutShape = new Array<number>(gemmOutLabels.length);
  for (let i = 0; i < gemmOutLabels.length; i++) {
    const id = gemmOutLabels[i]!;
    gemmLabelPos.set(id, i);
    gemmOutShape[i] = labelDims[id]!;
  }
  const outPerm = new Array<number>(outputLabels.length);
  const outShape = new Array<number>(outputLabels.length);
  for (let i = 0; i < outputLabels.length; i++) {
    const id = outputLabels[i]!;
    outPerm[i] = gemmLabelPos.get(id)!;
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
