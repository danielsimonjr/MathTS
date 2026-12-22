import {
  _workerPairwiseSum,
  _workerPairwiseDot,
  _workerScaledSsq,
  _workerScaledSsqDiff,
  _workerExtrema,
} from '../numeric-kernels/worker-numerics.js';
import { transferBuffer } from './transfer.js';
import type { TransferDescriptor } from '../pool-types.js';

// =============================================================================
// Array Reduction Operations
// =============================================================================

/**
 * Sum elements in a chunk of Float64Array (pairwise, as core's `pairwiseSum`)
 */
export function sumChunk(buffer: ArrayBuffer, start: number, length: number): number {
  return _workerPairwiseSum(new Float64Array(buffer), start, start + length);
}

/**
 * Compute product of elements in a chunk of Float64Array
 */
export function prodChunk(buffer: ArrayBuffer, start: number, length: number): number {
  const data = new Float64Array(buffer);
  let total = 1;
  const end = start + length;
  for (let i = start; i < end; i++) {
    total *= data[i];
  }
  return total;
}

/**
 * Compute dot product for a chunk
 */
export function dotChunk(
  aBuffer: ArrayBuffer,
  bBuffer: ArrayBuffer,
  start: number,
  length: number
): number {
  return _workerPairwiseDot(
    new Float64Array(aBuffer),
    new Float64Array(bBuffer),
    start,
    start + length
  );
}

/**
 * Compute variance statistics using Welford's algorithm
 */
export function varianceChunk(
  buffer: ArrayBuffer,
  start: number,
  length: number
): { count: number; mean: number; m2: number } {
  const data = new Float64Array(buffer);
  let mean = 0;
  let m2 = 0;

  for (let i = 0; i < length; i++) {
    const x = data[start + i];
    const n = i + 1;
    const delta = x - mean;
    mean += delta / n;
    const delta2 = x - mean;
    m2 += delta * delta2;
  }

  return { count: length, mean, m2 };
}

/**
 * Find min/max values in a chunk
 */
export function minMaxChunk(
  buffer: ArrayBuffer,
  start: number,
  length: number
): { min: number; max: number; minIdx: number; maxIdx: number } {
  return _workerExtrema(new Float64Array(buffer), start, start + length);
}

/**
 * Scaled sum of squares `[scale, ssq]` for a chunk (BLAS `dnrm2` partial). The caller combines
 * the partials with `_workerCombineScaledSsq`, so squares never overflow or flush to zero.
 */
export function normChunk(buffer: ArrayBuffer, start: number, length: number): [number, number] {
  return _workerScaledSsq(new Float64Array(buffer), start, start + length);
}

// =============================================================================
// Distance/Similarity Operations
// =============================================================================

/**
 * Scaled sum of squared differences `[scale, ssq]` for a chunk (partial behind
 * core's `scaledDistance`); combined with `_workerCombineScaledSsq`.
 */
export function distanceChunk(
  aBuffer: ArrayBuffer,
  bBuffer: ArrayBuffer,
  start: number,
  length: number
): [number, number] {
  return _workerScaledSsqDiff(
    new Float64Array(aBuffer),
    new Float64Array(bBuffer),
    start,
    start + length
  );
}

/**
 * Compute cosine similarity components for a chunk
 */
export function cosineSimilarityChunk(
  aBuffer: ArrayBuffer,
  bBuffer: ArrayBuffer,
  start: number,
  length: number
): { dotProduct: number; normA: number; normB: number } {
  const a = new Float64Array(aBuffer);
  const b = new Float64Array(bBuffer);
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  const end = start + length;

  for (let i = start; i < end; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  return { dotProduct, normA, normB };
}

/**
 * Compute a block of rows of an all-pairs Euclidean distance matrix.
 *
 * `pointsBuffer` is the flattened `n * dim` coordinate array (row-major: point
 * i occupies `[i*dim, i*dim + dim)`). Returns rows `[rowStart, rowEnd)` of the
 * `n x n` distance matrix as a flat `(rowEnd - rowStart) * n` buffer.
 */
export function distanceMatrixRowsChunk(
  pointsBuffer: ArrayBuffer,
  n: number,
  dim: number,
  rowStart: number,
  rowEnd: number
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  const pts = new Float64Array(pointsBuffer);
  const result = new Float64Array((rowEnd - rowStart) * n);

  for (let i = rowStart; i < rowEnd; i++) {
    const iBase = i * dim;
    const outBase = (i - rowStart) * n;
    for (let j = 0; j < n; j++) {
      const jBase = j * dim;
      let sum = 0;
      for (let d = 0; d < dim; d++) {
        const diff = pts[iBase + d] - pts[jBase + d];
        sum += diff * diff;
      }
      result[outBase + j] = Math.sqrt(sum);
    }
  }

  return transferBuffer(result.buffer);
}

// =============================================================================
// Statistical Operations
// =============================================================================

/**
 * Compute histogram for a chunk
 */
export function histogramChunk(
  buffer: ArrayBuffer,
  start: number,
  length: number,
  min: number,
  max: number,
  bins: number
): number[] {
  if (!Number.isInteger(bins) || bins <= 0) {
    throw new RangeError(`histogramChunk: bins must be a positive integer (got ${bins})`);
  }
  const data = new Float64Array(buffer);
  const histogram = new Array(bins).fill(0);
  // lo === hi (all samples equal): one unit-wide bin so equal samples land in bin 0, not NaN.
  const binWidth = max > min ? (max - min) / bins : 1;
  const end = start + length;

  for (let i = start; i < end; i++) {
    const val = data[i];
    // The range test also drops NaN; Infinity is dropped explicitly (it has no bin).
    if (Number.isFinite(val) && val >= min && val <= max) {
      const binIdx = Math.min(Math.floor((val - min) / binWidth), bins - 1);
      histogram[binIdx]++;
    }
  }

  return histogram;
}

/**
 * Compute quantile for sorted chunk
 */
export function quantileChunk(
  sortedBuffer: ArrayBuffer,
  start: number,
  length: number,
  q: number
): number {
  const data = new Float64Array(sortedBuffer);
  const idx = start + q * (length - 1);
  const lower = Math.floor(idx);
  const upper = Math.ceil(idx);
  const weight = idx - lower;

  if (lower === upper) {
    return data[lower];
  }

  return data[lower] * (1 - weight) + data[upper] * weight;
}

/**
 * Count concordant (P) and discordant (Q) pairs for rows `i in [startI, endI)`
 * with `j in [i + 1, n)` in Kendall's rank correlation.
 *
 * @param xBuffer - Contiguous Float64Array backing buffer for sample `x`.
 * @param yBuffer - Contiguous Float64Array backing buffer for sample `y`.
 * @param startI - Inclusive start outer index.
 * @param endI - Exclusive end outer index.
 * @returns Tuple `[P, Q]` of exact integer concordant and discordant counts.
 */
export function kendallTauPairsChunk(
  xBuffer: ArrayBuffer,
  yBuffer: ArrayBuffer,
  startI: number,
  endI: number
): [number, number] {
  const x = new Float64Array(xBuffer);
  const y = new Float64Array(yBuffer);
  const n = x.length;
  let P = 0;
  let Q = 0;
  for (let i = startI; i < endI; i++) {
    const xi = x[i];
    const yi = y[i];
    for (let j = i + 1; j < n; j++) {
      const dx = x[j] - xi;
      const dy = y[j] - yi;
      if ((dx > 0 && dy > 0) || (dx < 0 && dy < 0)) P++;
      else if ((dx > 0 && dy < 0) || (dx < 0 && dy > 0)) Q++;
    }
  }
  return [P, Q];
}

/**
 * Compute pairwise slopes `(y[j] - y[i]) / (x[j] - x[i])` for rows
 * `i in [startI, endI)` and `j in [i + 1, n)` where `x[j] !== x[i]`,
 * returning a compact transferred `ArrayBuffer` of `Float64Array` slopes.
 *
 * @param xBuffer - Contiguous Float64Array backing buffer for sample `x`.
 * @param yBuffer - Contiguous Float64Array backing buffer for sample `y`.
 * @param startI - Inclusive start outer index.
 * @param endI - Exclusive end outer index.
 * @returns Transferred ArrayBuffer holding the finite-dx pairwise slopes.
 */
export function theilSenSlopesChunk(
  xBuffer: ArrayBuffer,
  yBuffer: ArrayBuffer,
  startI: number,
  endI: number
): unknown {
  const x = new Float64Array(xBuffer);
  const y = new Float64Array(yBuffer);
  const n = x.length;
  // Exact upper bound on number of pairs in [startI, endI):
  // sum_{i=startI}^{endI-1} (n - 1 - i) = (endI - startI) * (2*n - 1 - startI - endI) / 2
  const rows = endI - startI;
  const maxPairs = rows > 0 ? Math.floor((rows * (2 * n - 1 - startI - endI)) / 2) : 0;
  const out = new Float64Array(maxPairs);
  let k = 0;
  for (let i = startI; i < endI; i++) {
    const xi = x[i];
    const yi = y[i];
    for (let j = i + 1; j < n; j++) {
      const dx = x[j] - xi;
      if (dx !== 0) {
        out[k++] = (y[j] - yi) / dx;
      }
    }
  }
  const compact = k === maxPairs ? out : out.slice(0, k);
  return transferBuffer(compact.buffer);
}
