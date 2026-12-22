/**
 * @danielsimonjr/mathts-parallel Worker Implementation
 *
 * Worker functions for parallel MathTS computations.
 * This file is loaded by worker threads and provides computation functions.
 *
 * @packageDocumentation
 */

import { worker } from './vendor-workerpool.js';
import {
  sumChunk,
  prodChunk,
  dotChunk,
  varianceChunk,
  minMaxChunk,
  normChunk,
  distanceChunk,
  cosineSimilarityChunk,
  distanceMatrixRowsChunk,
  histogramChunk,
  quantileChunk,
  kendallTauPairsChunk,
  theilSenSlopesChunk,
} from './chunks/reductions.js';
import {
  elementwiseChunk,
  scaleChunk,
  unaryChunk,
  applyKernelChunk,
  applyKernel2Chunk,
} from './chunks/element-wise.js';
import { bitwiseChunk, bitwiseScalarChunk, bitwiseNotChunk } from './chunks/bitwise.js';
import { fftBatchChunk } from './chunks/fft.js';
import {
  matmulRows,
  transposeRows,
  matvecRows,
  outerProductRows,
  tensordotChunk,
} from './chunks/matrix.js';
import {
  mapChunk,
  reduceChunk,
  filterChunk,
  findChunk,
  sortChunk,
  integrateChunk,
  multiStartNelderMeadChunk,
} from './chunks/generic.js';
import { sampleChunk } from './chunks/distribution.js';

// =============================================================================
// Register Worker Functions
// =============================================================================

// Type assertion needed as workerpool expects generic function signatures
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const workerMethods: Record<string, (...args: any[]) => any> = {
  // Array reductions
  sumChunk,
  prodChunk,
  dotChunk,
  varianceChunk,
  minMaxChunk,
  normChunk,

  // Element-wise operations
  elementwiseChunk,
  scaleChunk,
  unaryChunk,
  applyKernelChunk,
  applyKernel2Chunk,

  // Bitwise (Int32Array) operations
  bitwiseChunk,
  bitwiseScalarChunk,
  bitwiseNotChunk,

  // FFT operations
  fftBatchChunk,

  // Matrix operations
  matmulRows,
  transposeRows,
  matvecRows,
  outerProductRows,

  // Generic operations
  mapChunk,
  reduceChunk,
  filterChunk,
  findChunk,
  sortChunk,

  // Distance/similarity
  distanceChunk,
  cosineSimilarityChunk,
  distanceMatrixRowsChunk,

  // Statistics
  histogramChunk,
  quantileChunk,
  kendallTauPairsChunk,
  theilSenSlopesChunk,

  // Tensor contraction
  tensordotChunk,

  // Distribution batch sampling (Slice 5.12)
  sampleChunk,

  // Integration fan-out
  integrateChunk,

  // Multi-start optimization fan-out (Wave 4.3)
  multiStartNelderMeadChunk,
};

worker(workerMethods);
