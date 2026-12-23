/**
 * @danielsimonjr/mathts-parallel
 *
 * WebWorker parallelization for MathTS computations.
 * Provides automatic parallelization based on data size thresholds.
 *
 * @packageDocumentation
 */

// =============================================================================
// Core Pool
// =============================================================================

export {
  ComputePool,
  computePool,
  Transfer,
  DEFAULT_POOL_CONFIG,
  DEFAULT_THRESHOLD_BY_OP,
  resolveOpThreshold,
} from './ComputePool.js';

export { WorkerPool } from './WorkerPool.js';
export type { WorkerPoolOptions } from './WorkerPool.js';

// The sequential matmul kernel of the worker pool. The synchronous `matmul` of
// @danielsimonjr/mathts-functions uses it at every size.
export { matmulSequential, resolveDefaultWorkerScript } from './workerpool/index.js';

export type {
  ComputePoolConfig,
  ParallelResult,
  OpName,
  OpThreshold,
  ThresholdByOp,
  DeprecatedThresholdOp,
  DispatchOptions,
} from './ComputePool.js';

// =============================================================================
// Operations
// =============================================================================

export {
  // Matrix operations
  parallelMatmul,
  parallelMatvec,
  parallelTranspose,
  parallelOuter,
  parallelDot,

  // Element-wise operations
  parallelAdd,
  parallelSubtract,
  parallelMultiply,
  parallelDivide,
  parallelScale,
  parallelAbs,
  parallelNegate,
  parallelSquare,
  parallelSqrt,
  parallelExp,
  parallelLog,
  parallelSin,
  parallelCos,
  parallelTan,
  parallelElementwise,
  parallelUnary,

  // Reduction operations
  parallelSum,
  parallelMean,
  parallelMin,
  parallelMax,
  parallelMinMax,
  parallelVariance,
  parallelStd,
  parallelNorm,
  parallelDistance,
  parallelHistogram,
  parallelReduce,

  // Map and transform operations
  parallelMap,
  parallelFilter,
  parallelFind,
  parallelSort,
  parallelForEach,
  parallelSome,
  parallelEvery,
  parallelCount,
} from './operations/index.js';

export type {
  MatmulOptions,
  ElementwiseOptions,
  ReduceOptions,
  MapOptions,
} from './operations/index.js';

// =============================================================================
// Bitwise Operations (Int32Array)
// =============================================================================

export {
  bitAnd,
  bitOr,
  bitXor,
  bitNot,
  leftShift,
  rightArithShift,
  rightLogShift,
} from './operations/bitwise.js';

export type { BitwiseBinaryOp } from './operations/bitwise.js';

// =============================================================================
// Strategies
// =============================================================================

export {
  // Chunking strategies
  calculateOptimalChunks,
  chunkFloat64Array,
  chunkArray,
  mergeFloat64Chunks,
  mergeArrayChunks,
  shouldChunkParallelize,
  partitionRange,
  partition2D,

  // Threshold-based dispatch
  ThresholdDispatcher,
  thresholdDispatcher,
  shouldParallelize,
  dispatch,
  calculateChunks,
  DEFAULT_THRESHOLDS,
} from './strategies/index.js';

export type {
  ChunkOptions,
  ChunkResult,
  ChunkInfo,
  ThresholdConfig,
  OperationCategory,
  ExecutionMode,
  DispatchResult,
} from './strategies/index.js';

// =============================================================================
// Re-exported Types
// =============================================================================

// Re-export workerpool types for advanced usage. Consolidated onto
// the worker pool's (`./workerpool/`) byte-identical definitions (this
// package already contains the worker pool) instead of the former local
// redeclaration — see docs/Architecture/duplicate-symbols.json.
export type { PoolOptions, ExecOptions, PoolStats } from './workerpool/index.js';

// =============================================================================
// Worker pool (formerly the separate `@danielsimonjr/mathts-workerpool` package)
// =============================================================================

// The low-level pool, its helpers and its types now live in `./workerpool/`.
// Every name that package published stays available here. Its `ParallelResult` (which
// adds `workersUsed`) cannot keep that name, because this package's own `ParallelResult`
// keeps it; it is published as `WorkerParallelResult`, the alias `ComputePool` already uses.
export {
  DEFAULT_WORKER_CONFIG,
  MIN_WORKER_CHUNK,
  MathWorkerPool,
  assertArrayData,
  canUseSharedMemory,
  canUseWasm,
  chunkPairTyped,
  chunkTyped,
  createSharedBuffer,
  createSharedFloat64Array,
  forEachMultiIndex,
  getCapabilities,
  getPoolStats,
  getWasmFeatures,
  initWorkerWasm,
  initializePool,
  isSharedBuffer,
  isWorkerWasmAvailable,
  mathWorkerPool,
  tensordotRange,
  terminatePool,
  toArrayData,
  toFloat64Data,
  toInt32Data,
  transferArrayBuffer,
  transferFloat64,
  transferTypedArray,
  viteDepsWorkerFallback,
} from './workerpool/index.js';

export type { ParallelResult as WorkerParallelResult } from './workerpool/index.js';

export type {
  EnhancedPoolStats,
  Pool,
  PoolMetrics,
  TaskOptions,
  TransferDescriptor,
  TransferableLike,
  WasmFeatureStatus,
  WorkerPoolConfig,
  WorkerpoolCapabilities,
} from './workerpool/index.js';
