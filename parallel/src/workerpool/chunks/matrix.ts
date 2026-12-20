import { matmulRowBlock } from '../numeric-kernels/matmul-sequential.js';
import { tensordotRange } from '../numeric-kernels/tensordot-range.js';
import { transferBuffer } from './transfer.js';
import type { TransferDescriptor } from '../pool-types.js';

// =============================================================================
// Matrix Operations
// =============================================================================

/**
 * Matrix multiplication for a subset of rows
 */
export function matmulRows(
  aBuffer: ArrayBuffer,
  bBuffer: ArrayBuffer,
  _aRows: number,
  aCols: number,
  bCols: number,
  rowStart: number,
  rowEnd: number
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  const result = matmulRowBlock(
    new Float64Array(aBuffer),
    aCols,
    new Float64Array(bBuffer),
    bCols,
    rowStart,
    rowEnd
  );
  return transferBuffer(result.buffer as ArrayBuffer);
}

/**
 * Transpose a subset of matrix rows
 */
export function transposeRows(
  buffer: ArrayBuffer,
  rows: number,
  cols: number,
  rowStart: number,
  rowEnd: number
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  const data = new Float64Array(buffer);
  const resultRows = rowEnd - rowStart;
  const result = new Float64Array(resultRows * cols);

  for (let i = rowStart; i < rowEnd; i++) {
    const localI = i - rowStart;
    for (let j = 0; j < cols; j++) {
      result[j * resultRows + localI] = data[i * cols + j];
    }
  }

  return transferBuffer(result.buffer);
}

/**
 * Compute matrix-vector multiplication for a subset of rows
 */
export function matvecRows(
  matBuffer: ArrayBuffer,
  vecBuffer: ArrayBuffer,
  rows: number,
  cols: number,
  rowStart: number,
  rowEnd: number
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  const mat = new Float64Array(matBuffer);
  const vec = new Float64Array(vecBuffer);
  const resultRows = rowEnd - rowStart;
  const result = new Float64Array(resultRows);

  for (let i = 0; i < resultRows; i++) {
    const matRowIdx = rowStart + i;
    let sum = 0;
    for (let j = 0; j < cols; j++) {
      sum += mat[matRowIdx * cols + j] * vec[j];
    }
    result[i] = sum;
  }

  return transferBuffer(result.buffer);
}

/**
 * Compute outer product for row chunks
 */
export function outerProductRows(
  aBuffer: ArrayBuffer,
  bBuffer: ArrayBuffer,
  aLen: number,
  bLen: number,
  rowStart: number,
  rowEnd: number
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  const a = new Float64Array(aBuffer);
  const b = new Float64Array(bBuffer);
  const resultRows = rowEnd - rowStart;
  const result = new Float64Array(resultRows * bLen);

  for (let i = 0; i < resultRows; i++) {
    const aIdx = rowStart + i;
    for (let j = 0; j < bLen; j++) {
      result[i * bLen + j] = a[aIdx] * b[j];
    }
  }

  return transferBuffer(result.buffer);
}

// =============================================================================
// Tensor Contraction (tensordot)
// =============================================================================

/**
 * Worker kernel for a contiguous slice `[outStart, outEnd)` of a tensordot
 * output. Called by `ComputePool.tensordot` when the contracted-axis volume
 * exceeds the parallelization threshold.
 */
export function tensordotChunk(
  aBuffer: ArrayBuffer,
  aShape: number[],
  bBuffer: ArrayBuffer,
  bShape: number[],
  axesA: number[],
  axesB: number[],
  resultShape: number[],
  outStart: number,
  outEnd: number
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  const out = tensordotRange(
    new Float64Array(aBuffer),
    aShape,
    new Float64Array(bBuffer),
    bShape,
    axesA,
    axesB,
    resultShape,
    outStart,
    outEnd
  );
  return transferBuffer(out.buffer as ArrayBuffer);
}
