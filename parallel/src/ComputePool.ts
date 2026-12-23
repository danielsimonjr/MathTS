/**
 * MathTS Compute Pool
 *
 * High-level wrapper around the worker pool (`./workerpool/`) for parallel computation in MathTS.
 * Provides automatic parallelization of matrix operations based on data size.
 *
 * @packageDocumentation
 */

import {
  isDeterministic,
  pairwiseSum,
  norm2,
  pairwiseDot,
  scaledDistance,
  sumSquaredDeviations,
  stdFromSquaredDeviations,
  extrema,
} from '@danielsimonjr/mathts-core';
import {
  MathWorkerPool,
  Transfer,
  tensordotRange,
  toArrayData,
  toFloat64Data,
  toInt32Data,
  type WorkerPoolConfig,
  type ParallelResult as WorkerParallelResult,
  type TaskOptions,
  type PoolStats,
} from './workerpool/index.js';

import {
  assertSameLength,
  assertMatmulShape,
  assertMatmulArgs,
  assertIntegerInRange,
  checkedShapeSize,
  MAX_FANOUT_WORKERS,
} from './validate.js';
import {
  bitAnd as bitAndOp,
  bitOr as bitOrOp,
  bitXor as bitXorOp,
  bitNot as bitNotOp,
  leftShift as leftShiftOp,
  rightArithShift as rightArithShiftOp,
  rightLogShift as rightLogShiftOp,
} from './operations/bitwise.js';

/**
 * Recognised kernel / operation names.
 *
 * These are the string identifiers passed to `shouldParallelize(length, op)` so
 * the per-op threshold map can be consulted before falling back to the global
 * `thresholdElements`.  The list covers:
 *   - Element-wise float ops dispatched through `ComputePool.unary/elementwise/scale`
 *   - Reduction ops (`sum`, `mean`, `variance`, etc.)
 *   - Linear-algebra ops (`matmul`, `matrixPower`, `characteristicPolynomial`)
 *   - Signal-processing ops (`parallelFFT`, `parallelConv`, `spectrogram`, `fft2d`)
 *   - Geometry ops (`distanceMatrix`)
 *   - Special / distribution functions (`erfc`, `besselJ`, `normalCDF`)
 *   - Additional ops exposed via the typed functions layer
 */
export type OpName =
  // element-wise
  | 'add'
  | 'subtract'
  | 'multiply'
  | 'divide'
  | 'pow'
  | 'scale'
  | 'abs'
  | 'negate'
  | 'sqrt'
  | 'square'
  // bitwise (Int32Array element-wise)
  | 'bitAnd'
  | 'bitOr'
  | 'bitXor'
  | 'bitNot'
  | 'leftShift'
  | 'rightArithShift'
  | 'rightLogShift'
  | 'exp'
  | 'log'
  | 'sin'
  | 'cos'
  | 'tan'
  | 'sign'
  // tensor operations
  | 'tensordot'
  // reductions
  | 'sum'
  | 'mean'
  | 'min'
  | 'max'
  | 'minMax'
  | 'variance'
  | 'std'
  | 'norm'
  | 'histogram'
  | 'dot'
  | 'prod'
  | 'distance'
  | 'parallelStatProd'
  // linear algebra
  | 'matmul'
  | 'outer'
  | 'matvec'
  | 'transpose'
  | 'matrixPower'
  | 'characteristicPolynomial'
  // signal
  | 'parallelFFT'
  | 'parallelConv'
  | 'spectrogram'
  | 'fft2d'
  // geometry
  | 'distanceMatrix'
  // special / distribution
  | 'erfc'
  | 'besselJ'
  | 'normalCDF'
  // O(n^2) pairwise statistics (Wave 4.2)
  | 'kendallTau'
  | 'theilSen'
  // hypothesis tests
  | 'chiSquareTest'
  | 'kolmogorovSmirnovTest'
  | 'mannWhitneyTest'
  | 'shapiroWilkTest'
  // integration fan-out (Slice 5.10)
  | 'integrateChunk'
  // multi-start optimization fan-out (Wave 4.3)
  | 'multiStartNelderMeadChunk'
  // distribution batch sampling (Slice 5.12)
  | 'sampleChunk';

/**
 * Per-op threshold override.  The value is the minimum element count required
 * before parallelizing the named operation.  Special string aliases:
 *
 *  - `'never'`  → `Number.MAX_SAFE_INTEGER` (never parallelize)
 *  - `'always'` → `0`                       (always parallelize when pool is ready)
 */
export type OpThreshold = number | 'never' | 'always';

/**
 * Resolve an `OpThreshold` alias to its numeric equivalent.
 * @internal
 */
export function resolveOpThreshold(t: OpThreshold): number {
  if (t === 'never') return Number.MAX_SAFE_INTEGER;
  if (t === 'always') return 0;
  return t;
}

/**
 * `thresholdByOp` keys that no function reads. The typed functions with these names are
 * synchronous and do not ask the pool. The keys stay so that a caller that sets them does
 * not break.
 */
export type DeprecatedThresholdOp =
  | 'erfc'
  | 'besselJ'
  | 'normalCDF'
  | 'spectrogram'
  | 'fft2d'
  | 'matrixPower'
  | 'characteristicPolynomial';

/** Per-op worker thresholds. Each key is an `OpName`. */
export interface ThresholdByOp extends Partial<
  Record<Exclude<OpName, DeprecatedThresholdOp>, OpThreshold>
> {
  /**
   * @deprecated Nothing reads this key. `erfc` is synchronous. For worker threads, call
   * `computePool.applyKernel(x, workerKernel('erfc'))`.
   */
  erfc?: OpThreshold;
  /**
   * @deprecated Nothing reads this key. `besselJ` is synchronous. For worker threads, call
   * `computePool.applyKernel(x, workerKernel('besselJ', n))`.
   */
  besselJ?: OpThreshold;
  /**
   * @deprecated Nothing reads this key. `normalCDF` is synchronous. For worker threads, call
   * `computePool.applyKernel(x, workerKernel('normalCDF', mu, sigma))`.
   */
  normalCDF?: OpThreshold;
  /**
   * @deprecated Nothing reads this key. `spectrogram` is synchronous. For worker threads, put
   * the windowed frames in one buffer and call `computePool.fftBatch`.
   */
  spectrogram?: OpThreshold;
  /**
   * @deprecated Nothing reads this key. `fft2d` is synchronous. For worker threads, call
   * `computePool.fftBatch` on the rows, then on the columns.
   */
  fft2d?: OpThreshold;
  /**
   * @deprecated Nothing reads this key. `matrixPower` is synchronous and uses the sequential
   * `denseMatMul`. For a worker product, call `computePool.matmul`.
   */
  matrixPower?: OpThreshold;
  /**
   * @deprecated Nothing reads this key. `characteristicPolynomial` is synchronous and uses
   * the sequential `denseMatMul`. For a worker product, call `computePool.matmul`.
   */
  characteristicPolynomial?: OpThreshold;
}

/**
 * Configuration for ComputePool
 * Extends the base WorkerPoolConfig with MathTS-specific options
 */
export interface ComputePoolConfig {
  /** Enable parallel processing */
  enabled: boolean;
  /** Minimum number of workers to maintain */
  minWorkers: number;
  /** Maximum number of workers */
  maxWorkers: number;
  /**
   * Global minimum element count before parallelizing.
   * Acts as the fallback for ops not listed in `thresholdByOp`.
   */
  thresholdElements: number;
  /**
   * Per-operation parallelization thresholds.
   *
   * Values measured on a noisy CI container (2026-05-23) — re-run on target
   * hardware to retune.  Source: tools/benchmark/parallel/run.ts
   *
   * Ops absent from this map fall back to `thresholdElements`. A map passed to the
   * constructor or `updateConfig` is merged over the current one per op, so
   * `{ matmul: 1_024 }` retunes matmul and keeps every other entry; set an op to
   * `undefined` to send it to `thresholdElements`.
   */
  thresholdByOp?: ThresholdByOp;
  /** Elements per chunk for parallel operations */
  chunkSize: number;
  /** Worker type: 'auto' | 'web' | 'thread' */
  workerType: 'auto' | 'web' | 'thread';
  /** Worker idle timeout in milliseconds */
  workerIdleTimeout: number;
  /** Default task timeout in milliseconds */
  taskTimeout: number;
  /**
   * Worker script URL or filesystem path. In Vite, pass
   * `import workerUrl from '@danielsimonjr/mathts-parallel/worker?url'`.
   */
  workerScript?: string;
}

/**
 * Default per-op thresholds derived from benchmark data (tools/benchmark/parallel/run.ts,
 * 2026-05-23).  Values measured on a noisy CI container — re-run on target hardware to retune.
 *
 *  'never'  → Number.MAX_SAFE_INTEGER  (benchmark showed no reliable speedup)
 *  'always' → 0                        (always parallelize when pool is ready)
 *  number   → minimum element count before dispatching to workers
 */
/**
 * Canonical, benchmark-tuned per-op parallelization thresholds. This is the
 * single source of truth consulted by `ComputePool.shouldParallelize` — the
 * authority the typed functions actually dispatch through. The coarser
 * category-level {@link ThresholdDispatcher} derives its overlapping values
 * (e.g. matmul) from here so the two cannot silently diverge.
 */
export const DEFAULT_THRESHOLD_BY_OP: ThresholdByOp = {
  // element-wise: overhead dominates at all tested sizes.
  // `sin`, `cos`, `tan`, `exp` and `log` win only on a warm pool. With every worker running and
  // the kernel run before, `forceParallel` took at most 0.88 of `forceSequential` in every
  // recorded process from 1,000,000 values (`sin`, `log`) or 4,000,000 values (`cos`, `exp`,
  // `tan`): `docs/benchmarks/ws-r-elementwise-decision.txt`. A default pool is cold. Its first
  // parallel call starts the workers, and the next calls run the kernel in workers that have
  // not optimised it yet: one `sin` of 1,000,000 values took 60-75 ms on the first call of a
  // fresh pool and 20-28 ms in-process (`docs/benchmarks/ws-r-cold-start-head.txt`). So these
  // five stay `'never'`. For repeated large calls: `await pool.warmup()`, then pass
  // `{ forceParallel: true }`.
  add: 'never',
  subtract: 'never',
  multiply: 'never',
  divide: 'never',
  pow: 'never',
  scale: 'never',
  abs: 'never',
  negate: 'never',
  exp: 'never',
  log: 'never',
  sin: 'never',
  cos: 'never',
  tan: 'never',
  sign: 'never',
  // Added 2026-07-02 (WS-2): these element-wise ops were absent from the map and
  // silently defaulted to the 50 000 global threshold — an inconsistency with their
  // siblings above (surfaced by parallel-pairing.md). Benchmarked (tools/benchmark/
  // parallel/run.ts sqrt square) — memory-bound, speedup 0.12–0.65×, no persistent
  // break-even → 'never', matching the class.
  sqrt: 'never',
  square: 'never',
  // tensor contraction: parallelize when contracted-axis volume >= 8K
  tensordot: 8_192,

  // reductions: overhead dominates
  sum: 'never',
  mean: 'never',
  variance: 'never',
  parallelStatProd: 'never',
  normalCDF: 'never',
  // Added 2026-07-02 (WS-2): reductions that were absent from the map and defaulted
  // to the global threshold; benchmarked memory-bound (0.09–1.19×, occasional noise
  // spikes but no persistent win) → 'never'.
  norm: 'never',
  // Accuracy note: the worker kernels (sumChunk / dotChunk / normChunk / distanceChunk in
  // workerpool) now use the same pairwise / scaled accumulation as core's pairwiseSum,
  // pairwiseDot, norm2 and scaledDistance (byte-identical copies in worker-numerics.ts, pinned
  // by a parity test), so the 'never' entries below are a speed choice, not an accuracy guard.
  dot: 'never',
  // Added 2026-07-02 (WS-2): `min`/`max` are now `OpName`s (added to the union) so
  // they're tunable. Same memory-bound reduction profile as sum/mean/norm above →
  // 'never'. Their `functions/` call sites previously dispatched to the worker pool
  // unconditionally (no `shouldParallelize` gate), paying dispatch overhead on every
  // call; they now respect this threshold (sequential) with a `shouldParallelize` gate.
  min: 'never',
  max: 'never',
  // Added 2026-07-03 (WS-2, DGT sweep): the remaining memory-bound reductions that
  // defaulted to the 50 000 global threshold and dispatched unconditionally at every
  // `functions/` call site. Same class as sum/mean/min/max/norm/dot → 'never'. Now
  // gated INSIDE the ComputePool reduction methods (inline sequential fallback), so
  // ALL call sites honor the threshold without per-site edits. `std` derives from
  // `variance`; `min`/`max` derive from `minMax`.
  minMax: 'never',
  std: 'never',
  prod: 'never',
  distance: 'never',

  // Added 2026-07-04 (WS-2 completion): the five OpNames that were absent from
  // this map and silently rode the untested 50 000 global default. Benchmarked
  // (tools/benchmark/ws2-missing-ops.mjs, medians of 9 interleaved reps):
  // histogram 0.23-0.56x, transpose 0.01-0.28x, matvec 0.00-0.05x, outer
  // 0.01-0.50x at every size up to 4.2M elements - memory-bound / copy-dominated,
  // no break-even -> 'never'. Their ComputePool methods previously dispatched to
  // the worker pool UNCONDITIONALLY (no shouldParallelize gate); they now gate
  // with an inline sequential fallback like the reductions above.
  histogram: 'never',
  transpose: 'never',
  matvec: 'never',
  outer: 'never',
  // integrateFanOut loses ~50-100x for cheap integrands (0.01-0.02x at 128-32768
  // evals). The fan-out is CALLER-OPT-IN (integration.ts dispatches only when the
  // caller passes workerCount > 1), so this entry documents the default posture;
  // no shouldParallelize call consults it. Expensive (ms-scale) integrands are the
  // one case where the fan-out pays off.
  integrateChunk: 'never',
  // Multi-start optimization fan-out (Wave 4.3) is CALLER-OPT-IN via
  // `parallelGlobalMinimize(..., { workerCount })`, mirroring `integrateChunk`.
  // Default posture is sequential so cheap objectives never pay worker overhead.
  multiStartNelderMeadChunk: 'never',
  // Added 2026-07-05 (WS-2 addendum): the bitwise family gated via a NAMELESS
  // shouldParallelize(len) -> the untested global 50k. Benchmarked
  // (tools/benchmark/ws2-bitwise-ops.mjs, medians of 9 interleaved reps):
  // bitAnd 0.07-0.15x, bitNot 0.06-0.09x, leftShift 0.04-0.07x at every size up
  // to 4M elements - Int32Array element-wise is maximally memory-bound; the
  // worker path loses 7-25x. All seven -> 'never'; the methods now pass their
  // op name so these entries actually govern.
  bitAnd: 'never',
  bitOr: 'never',
  bitXor: 'never',
  bitNot: 'never',
  leftShift: 'never',
  rightArithShift: 'never',
  rightLogShift: 'never',

  // signal: parallelFFT runs its radix-2 core inline (its callers read this entry).
  parallelFFT: 'never',
  // parallelConv batches the two forward FFTs of its zero-padded inputs in one worker
  // fftBatch when 2 * paddedLength reaches this entry, so workers engage from a padded
  // length of 32,768 (2 * 32,768 = 65,536). A nameless gate on the global 50,000 would give
  // the same cut, because every padded length is a power of two.
  parallelConv: 65_536,
  // fft2d: deprecated key, see DeprecatedThresholdOp. fft2d is synchronous.
  fft2d: 'never',

  // geometry: distanceMatrix runs on the workers when the pool is already running and
  // n * n reaches this entry (the global 50,000 it used before); otherwise it is sequential.
  distanceMatrix: 50_000,

  // Deprecated keys (see DeprecatedThresholdOp): no function reads them. They stay so a
  // caller that sets them does not break.
  erfc: 100_000,
  besselJ: 1_000_000,
  spectrogram: 65_536,

  // linear algebra: parallel wins above these counts (matmul counts multiply-adds)
  // matmul: the unit is multiply-adds (`aRows * aCols * bCols`), the cost of the product.
  // 7_077_888 = 192^3, the smallest measured size at which `forceParallel` took at most 0.90
  // of `forceSequential` in every recorded process (2, 4 and 12 workers). The measured grid
  // is square, so a square product fixes the cut and the multiply-add count carries it to
  // other shapes. The rule and the rows are in `docs/benchmarks/ws-r-matmul-decision.json`;
  // a test derives this value from that record.
  matmul: 7_077_888,
  // matrixPower and characteristicPolynomial: deprecated keys, see DeprecatedThresholdOp.
  matrixPower: 9_216,
  characteristicPolynomial: 9_216,

  // hypothesis tests: element-wise reduction (chiSquare) and post-sort
  // dot-product (KS/MW/SW). Threshold 4096 per Slice 3.10 spec.
  chiSquareTest: 4_096,
  kolmogorovSmirnovTest: 4_096,
  mannWhitneyTest: 4_096,
  shapiroWilkTest: 4_096,

  // distribution batch sampling: per-sample cost (rejection/transcendental) amortises
  // worker overhead above 100 000 samples (Slice 5.12).
  sampleChunk: 100_000,

  // O(n^2) pairwise statistics (Wave 4.2, #1803): balanced upper-triangular row bands
  // amortise worker round-trip over O(n^2) pair work (2.25-6.13x on kendallTau at
  // n=1000..5000 and 6.06-8.43x on theilSen at n=1000..2000 on Node 22).
  kendallTau: 2_000,
  theilSen: 1_000,
};

/**
 * Default ComputePool configuration
 */
export const DEFAULT_POOL_CONFIG: ComputePoolConfig = {
  enabled: true,
  minWorkers: 1,
  maxWorkers: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4,
  thresholdElements: 50000,
  thresholdByOp: DEFAULT_THRESHOLD_BY_OP,
  chunkSize: 10000,
  workerType: 'auto',
  workerIdleTimeout: 60000,
  taskTimeout: 300000, // 5 minutes
};

/**
 * Per-call dispatch override accepted by the `ComputePool` operations.
 *
 * - `forceSequential` computes inline whatever the size or threshold.
 * - `forceParallel` skips the threshold checks and dispatches to the workers. Workers are
 *   started lazily on the first parallel dispatch unless the pool was terminated or disabled.
 *
 * `forceSequential` wins when both are set.
 */
export interface DispatchOptions {
  /** Force parallel execution regardless of threshold */
  forceParallel?: boolean;
  /** Force sequential execution regardless of threshold */
  forceSequential?: boolean;
  /**
   * Timeout in milliseconds for each worker task of this call. It overrides the pool
   * `taskTimeout` for this call only. A task that runs longer is stopped, its worker is
   * replaced, and the call rejects.
   */
  taskTimeout?: number;
}

/**
 * Result of a parallel operation
 */
export interface ParallelResult<T> {
  /** The computed result */
  result: T;
  /** Time taken in milliseconds */
  duration: number;
  /** Number of chunks processed */
  chunks: number;
  /** Whether parallelization was used */
  parallelized: boolean;
}

/**
 * Convert WorkerParallelResult to ParallelResult (drops workersUsed)
 */
/**
 * Copy the per-call `taskTimeout` of `force` into the worker task options, when it is set.
 */
function timeoutOnly(force: DispatchOptions | undefined): TaskOptions | undefined {
  return wt(undefined, force);
}

function wt(
  task: TaskOptions | undefined,
  force: DispatchOptions | undefined
): TaskOptions | undefined {
  if (force?.taskTimeout === undefined) return task;
  return { ...task, taskTimeout: force.taskTimeout };
}

/**
 * Per-op merge of a `thresholdByOp` override. A shallow config spread replaced the whole
 * map, so the documented `thresholdByOp: { matmul: 1_024 }` silently dropped every other
 * default: element-wise ops lost their `'never'` and went to the workers at 50,000.
 */
function mergeThresholds(
  base: ComputePoolConfig['thresholdByOp'],
  override: ComputePoolConfig['thresholdByOp']
): ComputePoolConfig['thresholdByOp'] {
  return override === undefined ? base : { ...base, ...override };
}

/**
 * The `ArrayBuffer` that holds exactly the elements of `x` from byte 0 (copied once when `x`
 * is a view with a non-zero `byteOffset` or over a longer buffer).
 */
function exactBuffer(x: Float64Array): ArrayBuffer {
  const exact = x.byteOffset === 0 && x.buffer.byteLength === x.byteLength ? x : x.slice();
  return exact.buffer as ArrayBuffer;
}

function toParallelResult<T>(result: WorkerParallelResult<T>): ParallelResult<T> {
  return {
    result: result.result,
    duration: result.duration,
    chunks: result.chunks,
    parallelized: result.parallelized,
  };
}

/**
 * Convert ComputePoolConfig to WorkerPoolConfig
 */
function toWorkerConfig(config: ComputePoolConfig): Partial<WorkerPoolConfig> {
  return {
    enabled: config.enabled,
    minWorkers: config.minWorkers,
    maxWorkers: config.maxWorkers,
    parallelThreshold: config.thresholdElements,
    chunkSize: config.chunkSize,
    workerType: config.workerType,
    idleTimeout: config.workerIdleTimeout,
    taskTimeout: config.taskTimeout,
    workerScript: config.workerScript,
  };
}

/**
 * ComputePool for parallel MathTS operations
 *
 * Wraps the `src/workerpool/` MathWorkerPool with a MathTS-specific API.
 *
 * @example
 * ```typescript
 * import { ComputePool } from '@danielsimonjr/mathts-parallel';
 *
 * const pool = new ComputePool({ maxWorkers: 8 });
 * await pool.initialize();
 *
 * // Parallel matrix multiplication
 * const result = await pool.matmul(matrixA, aRows, aCols, matrixB, bCols);
 *
 * // Parallel element-wise operation
 * const sum = await pool.elementwise(a, b, 'add');
 *
 * // Cleanup
 * await pool.terminate();
 * ```
 */
export class ComputePool {
  private workerPool: MathWorkerPool;
  private config: ComputePoolConfig;
  /** Set after `terminate()`; further compute calls throw. */
  private terminated = false;
  private initPromise: Promise<void> | null = null;

  constructor(config: Partial<ComputePoolConfig> = {}) {
    this.config = {
      ...DEFAULT_POOL_CONFIG,
      ...config,
      thresholdByOp: mergeThresholds(DEFAULT_POOL_CONFIG.thresholdByOp, config.thresholdByOp),
    };
    assertIntegerInRange('ComputePool', 'maxWorkers', this.config.maxWorkers, 1);
    assertIntegerInRange('ComputePool', 'minWorkers', this.config.minWorkers, 0);
    this.workerPool = new MathWorkerPool(toWorkerConfig(this.config));
  }

  /**
   * Initialize the worker pool. After {@link terminate}, compute methods throw until
   * `initialize()` is called again (workers are respawned).
   */
  async initialize(): Promise<void> {
    this.terminated = false;
    await this.workerPool.initialize();
  }

  /**
   * Start workers and wait until each has run a task, so that the next parallel call pays no
   * thread start-up.
   *
   * `initialize()` starts `minWorkers` workers; the others start on demand, one per chunk of
   * the first parallel call. That call then includes the start-up, which is far longer than
   * the work of a mid-size element-wise call (about 100 ms per worker thread on the measuring
   * machine, against 5 to 25 ms of work for `sin` on 1e6 elements). Call `warmup()` once at
   * start-up, or before timing a parallel call.
   *
   * @param count - Workers to start; at most `maxWorkers` (default `maxWorkers`)
   *
   * @example
   * ```typescript
   * const pool = new ComputePool({ maxWorkers: 4 });
   * await pool.initialize();
   * await pool.warmup(); // pool.stats().totalWorkers === 4
   * ```
   */
  async warmup(count?: number): Promise<void> {
    this.assertActive();
    const max = this.config.maxWorkers;
    await this.workerPool.warmup(Math.min(Math.max(1, count ?? max), max));
  }

  private assertActive(): void {
    if (this.terminated) {
      throw new Error('ComputePool has been terminated');
    }
  }

  /**
   * Lazy-init workers before the first parallel dispatch (including `forceParallel`).
   */
  private async ensureInitializedForParallel(
    elementCount: number,
    op: OpName | undefined,
    force?: DispatchOptions
  ): Promise<void> {
    this.assertActive();
    if (!this.shouldParallelize(elementCount, op, force)) return;
    if (this.workerPool.isReady()) return;
    if (this.initPromise) {
      await this.initPromise;
      return;
    }
    this.initPromise = this.workerPool.initialize().finally(() => {
      this.initPromise = null;
    });
    await this.initPromise;
  }

  /**
   * Check if pool is ready
   */
  isReady(): boolean {
    return this.workerPool.isReady();
  }

  /**
   * Determine if operation should be parallelized.
   *
   * When `op` is supplied the per-op threshold map is consulted first;
   * if the op is absent from the map the global `thresholdElements` fallback
   * is used.  When `op` is omitted the global threshold is always used (for
   * backward-compatibility with existing callers that don't know the op name).
   */
  shouldParallelize(elementCount: number, op?: OpName, force?: DispatchOptions): boolean {
    if (this.terminated) return false;
    if (elementCount <= 0) return false;
    if (isDeterministic()) return false;
    if (force?.forceSequential) return false;
    if (force?.forceParallel) return this.config.enabled;
    const byOp = this.config.thresholdByOp;
    if (op !== undefined && byOp !== undefined && op in byOp) {
      const raw = byOp[op];
      if (raw !== undefined) {
        const threshold = resolveOpThreshold(raw);
        return this.config.enabled && elementCount >= threshold;
      }
    }
    return this.config.enabled && elementCount >= this.config.thresholdElements;
  }

  /**
   * Wrap a sequentially-computed reduction result in the `ParallelResult`
   * envelope. Used by the reduction methods below so that ops whose threshold
   * says "don't parallelize at this size" (notably the memory-bound reductions
   * pinned to `'never'`) compute inline instead of paying a worker round-trip —
   * previously every reduction dispatched to the pool unconditionally, ignoring
   * its threshold.
   */
  private seqResult<T>(result: T, start?: number): ParallelResult<T> {
    const duration = start === undefined ? 0 : performance.now() - start;
    return { result, duration, chunks: 1, parallelized: false };
  }

  /**
   * Gated Float64Array binary reduction (dot / distance): per-op threshold, shared shape.
   * @internal
   */
  private async gatedBinary(
    a: Float64Array,
    b: Float64Array,
    options: {
      op: 'dot' | 'distance';
      sequential: (x: Float64Array, y: Float64Array) => number;
      worker: (x: Float64Array, y: Float64Array) => Promise<WorkerParallelResult<number>>;
      force?: DispatchOptions;
    }
  ): Promise<ParallelResult<number>> {
    this.assertActive();
    a = toFloat64Data(options.op, a);
    b = toFloat64Data(options.op, b);
    assertSameLength(options.op, a.length, b.length);
    if (!this.shouldParallelize(a.length, options.op, options.force)) {
      return this.seqResult(options.sequential(a, b));
    }
    await this.ensureInitializedForParallel(a.length, options.op, options.force);
    return toParallelResult(await options.worker(a, b));
  }

  /**
   * Gated Int32Array element-wise binary bitwise op.
   * @internal
   */
  private async bitwiseBinary(
    a: Int32Array,
    b: Int32Array,
    options: {
      op: 'bitAnd' | 'bitOr' | 'bitXor';
      fallback: (x: Int32Array, y: Int32Array) => Int32Array;
      force?: DispatchOptions;
    }
  ): Promise<ParallelResult<Int32Array>> {
    this.assertActive();
    a = toInt32Data(options.op, a);
    b = toInt32Data(options.op, b);
    assertSameLength(options.op, a.length, b.length);
    if (this.shouldParallelize(a.length, options.op, options.force)) {
      const task = await this.ft(a.length, options.op, options.force);
      return toParallelResult(await this.workerPool.bitwiseBinary(a, b, options.op, task));
    }
    const start = performance.now();
    return this.seqResult(options.fallback(a, b), start);
  }

  /**
   * Gated Int32Array shift (scalar or per-element counts).
   * @internal
   */
  private async bitwiseShift(
    a: Int32Array,
    b: Int32Array | number,
    options: {
      op: 'leftShift' | 'rightArithShift' | 'rightLogShift';
      fallback: (x: Int32Array, y: Int32Array | number) => Int32Array;
      force?: DispatchOptions;
    }
  ): Promise<ParallelResult<Int32Array>> {
    this.assertActive();
    a = toInt32Data(options.op, a);
    if (typeof b !== 'number') b = toInt32Data(options.op, b);
    if (typeof b !== 'number') assertSameLength(options.op, a.length, b.length);
    if (this.shouldParallelize(a.length, options.op, options.force)) {
      const task = await this.ft(a.length, options.op, options.force);
      const result =
        typeof b === 'number'
          ? await this.workerPool.bitwiseScalar(a, b, options.op, task)
          : await this.workerPool.bitwiseBinary(a, b, options.op, task);
      return toParallelResult(result);
    }
    const start = performance.now();
    return this.seqResult(options.fallback(a, b), start);
  }

  /**
   * Execute a method in the worker pool
   */
  async exec<T>(method: string, params: unknown[], options?: TaskOptions): Promise<T> {
    this.assertActive();
    await this.workerPool.initialize();
    return this.workerPool.exec<T>(method, params, options);
  }

  /**
   * Get pool statistics
   */
  stats(): PoolStats {
    return this.workerPool.stats();
  }

  /**
   * Parallel sum of array elements
   */
  async sum(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<number>> {
    this.assertActive();
    data = toFloat64Data('sum', data);
    if (!this.shouldParallelize(data.length, 'sum', force)) {
      // PAIRWISE, not `s += data[i]`. Naive accumulation grows error as O(n)*eps; pairwise as
      // O(log n)*eps. On 1e6 elements that is 1.3e-11 vs 2.9e-16 — we were ~46,000x less accurate
      // than NumPy's `np.sum`, and `mean`/`std`/`variance` all inherit it.
      return this.seqResult(pairwiseSum(data));
    }
    return toParallelResult(
      await this.workerPool.sum(data, await this.ft(data.length, 'sum', force))
    );
  }

  /**
   * Parallel product of array elements
   */
  async prod(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<number>> {
    this.assertActive();
    data = toFloat64Data('prod', data);
    if (!this.shouldParallelize(data.length, 'prod', force)) {
      let p = 1;
      for (let i = 0; i < data.length; i++) p *= data[i];
      return this.seqResult(p);
    }
    return toParallelResult(
      await this.workerPool.prod(data, await this.ft(data.length, 'prod', force))
    );
  }

  /**
   * Parallel dot product
   */
  async dot(
    a: Float64Array,
    b: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<number>> {
    this.assertActive();
    return this.gatedBinary(a, b, {
      op: 'dot',
      force,
      sequential: pairwiseDot,
      worker: async (x, y) => this.workerPool.dot(x, y, await this.ft(x.length, 'dot', force)),
    });
  }

  /**
   * Pool options that apply `op`'s `thresholdByOp` entry to a call the pool decides itself.
   *
   * The worker pool's methods check only the global `thresholdElements`, so a method that
   * forwarded without options let its entry govern nothing: `sin: 'never'` still went to the
   * workers at 50,000 elements once the pool was initialized, and a `matmul` entry below
   * 50,000 did not parallelize below 50,000. The bitwise family had the same bug (WS-2 addendum).
   * `ensureInitializedForParallel` starts an idle pool before a forced or gated parallel call.
   */
  private async poolOptions(
    elementCount: number,
    op: OpName,
    force?: DispatchOptions
  ): Promise<TaskOptions> {
    await this.ensureInitializedForParallel(elementCount, op, force);
    const task: TaskOptions = this.shouldParallelize(elementCount, op, force)
      ? { forceParallel: true }
      : { forceSequential: true };
    return wt(task, force) ?? task;
  }

  /**
   * Task options that carry only the caller's force flags, for methods that already gated
   * in `ComputePool` (the pool then makes the same decision) or that have no per-op threshold.
   */
  private async ft(
    elementCount: number,
    op: OpName | undefined,
    force?: DispatchOptions
  ): Promise<TaskOptions | undefined> {
    let task: TaskOptions | undefined;
    if (force?.forceSequential) {
      task = { forceSequential: true };
    } else {
      await this.ensureInitializedForParallel(elementCount, op, force);
      if (force?.forceParallel) {
        task = this.config.enabled ? { forceParallel: true } : { forceSequential: true };
      }
    }
    return wt(task, force);
  }

  /**
   * The shared body of the entries that take a plain array: map, reduce, filter, find and sort.
   * The data guard runs before the entry picks the sequential or the parallel path.
   */
  private async runOnArray<T, R>(
    op: string,
    data: T[],
    run: (items: T[], task: TaskOptions | undefined) => Promise<WorkerParallelResult<R>>,
    force?: DispatchOptions
  ): Promise<ParallelResult<R>> {
    this.assertActive();
    const items = toArrayData<T>(op, data);
    return toParallelResult(await run(items, await this.ft(items.length, undefined, force)));
  }

  /**
   * Parallel element-wise operation
   */
  async elementwise(
    a: Float64Array,
    b: Float64Array,
    op: 'add' | 'subtract' | 'multiply' | 'divide',
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    a = toFloat64Data('elementwise', a);
    b = toFloat64Data('elementwise', b);
    const result = await this.workerPool.elementwise(
      a,
      b,
      op,
      await this.poolOptions(a.length, op, force)
    );
    return toParallelResult(result);
  }

  /**
   * Parallel scale operation
   */
  async scale(
    data: Float64Array,
    scalar: number,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    data = toFloat64Data('scale', data);
    const result = await this.workerPool.scale(
      data,
      scalar,
      await this.poolOptions(data.length, 'scale', force)
    );
    return toParallelResult(result);
  }

  /**
   * Parallel matrix multiplication
   *
   * @param a - First matrix as flat Float64Array (row-major)
   * @param aRows - Number of rows in A
   * @param aCols - Number of columns in A
   * @param b - Second matrix as flat Float64Array (row-major)
   * @param bCols - Number of columns in B
   */
  async matmul(
    a: Float64Array,
    aRows: number,
    aCols: number,
    b: Float64Array,
    bCols: number,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    assertMatmulArgs(a, aRows, aCols, b, bCols);
    assertMatmulShape('matmul', a.length, aRows, aCols, b.length, aCols, bCols);
    const result = await this.workerPool.matmul(
      a,
      aRows,
      aCols,
      b,
      bCols,
      await this.poolOptions(aRows * aCols * bCols, 'matmul', force)
    );
    return toParallelResult(result);
  }

  /**
   * Parallel matrix transpose
   */
  async transpose(
    data: Float64Array,
    rows: number,
    cols: number,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    data = toFloat64Data('transpose', data);
    assertIntegerInRange('transpose', 'rows', rows, 0);
    assertIntegerInRange('transpose', 'cols', cols, 0);
    if (data.length !== rows * cols) {
      throw new Error(`transpose: data length ${data.length} !== rows*cols (${rows * cols})`);
    }
    if (!this.shouldParallelize(data.length, 'transpose', force)) {
      const out = new Float64Array(rows * cols);
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) out[j * rows + i] = data[i * cols + j];
      }
      return this.seqResult(out);
    }
    const result = await this.workerPool.transpose(
      data,
      rows,
      cols,
      await this.ft(data.length, 'transpose', force)
    );
    return toParallelResult(result);
  }

  /**
   * Parallel map operation
   */
  async map<T, R>(
    data: T[],
    fn: (item: T) => R,
    force?: DispatchOptions
  ): Promise<ParallelResult<R[]>> {
    return this.runOnArray(
      'map',
      data,
      (items, task) => this.workerPool.map(items, fn, task),
      force
    );
  }

  /**
   * Parallel reduce operation
   */
  async reduce<T, R>(
    data: T[],
    fn: (acc: R, item: T) => R,
    initial: R,
    force?: DispatchOptions
  ): Promise<ParallelResult<R>> {
    return this.runOnArray(
      'reduce',
      data,
      (items, task) => this.workerPool.reduce(items, fn, initial, task),
      force
    );
  }

  /**
   * Parallel filter operation
   */
  async filter<T>(
    data: T[],
    predicate: (item: T) => boolean,
    force?: DispatchOptions
  ): Promise<ParallelResult<T[]>> {
    return this.runOnArray(
      'filter',
      data,
      (items, task) => this.workerPool.filter(items, predicate, task),
      force
    );
  }

  // =========================================================================
  // Statistical Operations
  // =========================================================================

  /**
   * Find min and max values in parallel
   */
  async minMax(
    data: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<{ min: number; max: number; minIdx: number; maxIdx: number }>> {
    this.assertActive();
    data = toFloat64Data('minMax', data);
    // 'minMax' backs both `min` and `max` (they slice this result); gate on the
    // stricter of the two so it honors either op's threshold.
    if (
      !this.shouldParallelize(data.length, 'minMax', force) &&
      !this.shouldParallelize(data.length, 'min', force)
    ) {
      return this.seqResult(extrema(data));
    }
    return toParallelResult(
      await this.workerPool.minMax(data, await this.ft(data.length, 'minMax', force))
    );
  }

  /**
   * Compute variance, mean, and standard deviation in parallel
   */
  async variance(
    data: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<{ mean: number; variance: number; std: number }>> {
    this.assertActive();
    data = toFloat64Data('variance', data);
    if (!this.shouldParallelize(data.length, 'variance', force)) {
      // Corrected two-pass (pairwise mean + (Σd)²/n correction). A naive mean and an uncorrected
      // Σ(x-mean)² lost ~7 digits on large-mean data — variance was ~1e-7 relErr vs NumPy's ~1e-13.
      // pairwiseSum runs before the `n > 0` guard: it throws a TypeError for a non-array (#1011).
      const sum = pairwiseSum(data);
      const n = data.length;
      const mean = n > 0 ? sum / n : 0;
      const m2 = n > 0 ? sumSquaredDeviations(data) : 0;
      const variance = n > 0 ? m2 / n : 0; // population (matches the worker)
      // The std keeps every digit when the squares are subnormal or overflow (#1280).
      const std = n > 0 ? stdFromSquaredDeviations(data, m2, n) : 0;
      return this.seqResult({ mean, variance, std });
    }
    return toParallelResult(
      await this.workerPool.variance(data, await this.ft(data.length, 'variance', force))
    );
  }

  /**
   * Compute norm (Euclidean length) in parallel
   */
  async norm(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<number>> {
    this.assertActive();
    data = toFloat64Data('norm', data);
    if (!this.shouldParallelize(data.length, 'norm', force)) {
      // LAPACK dnrm2 scaling, not `sqrt(sum(x*x))`: squaring before adding overflows to Infinity
      // around 1e200 and FLUSHES TO ZERO around 1e-200 (a silently wrong answer, worse than the
      // overflow). NumPy has this bug — `np.linalg.norm([1e200]*4)` is `inf`. We don't.
      return this.seqResult(norm2(data));
    }
    return toParallelResult(
      await this.workerPool.norm(data, await this.ft(data.length, 'norm', force))
    );
  }

  /**
   * Compute Euclidean distance in parallel
   */
  async distance(
    a: Float64Array,
    b: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<number>> {
    this.assertActive();
    return this.gatedBinary(a, b, {
      op: 'distance',
      force,
      sequential: scaledDistance,
      worker: async (x, y) =>
        this.workerPool.distance(x, y, await this.ft(x.length, 'distance', force)),
    });
  }

  /**
   * Compute histogram in parallel
   */
  async histogram(
    data: Float64Array,
    bins: number,
    min?: number,
    max?: number,
    force?: DispatchOptions
  ): Promise<ParallelResult<number[]>> {
    this.assertActive();
    data = toFloat64Data('histogram', data);
    if (!Number.isInteger(bins) || bins <= 0) {
      throw new RangeError(`histogram: bins must be a positive integer (got ${bins})`);
    }
    if (!this.shouldParallelize(data.length, 'histogram', force)) {
      let lo = min;
      let hi = max;
      if (lo === undefined || hi === undefined) {
        lo = Infinity;
        hi = -Infinity;
        for (let i = 0; i < data.length; i++) {
          const v = data[i];
          if (!Number.isFinite(v)) continue; // NaN/Infinity have no bin
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
      }
      const counts = new Array<number>(bins).fill(0);
      // Degenerate range (all samples equal, or no finite sample): one unit-wide bin 0.
      const width = hi > lo ? (hi - lo) / bins : 1;
      for (let i = 0; i < data.length; i++) {
        const v = data[i];
        if (!Number.isFinite(v)) continue;
        let b = Math.floor((v - lo) / width);
        if (b >= bins) b = bins - 1;
        if (b < 0) b = 0;
        counts[b]++;
      }
      return this.seqResult(counts);
    }
    const result = await this.workerPool.histogram(
      data,
      bins,
      min,
      max,
      await this.ft(data.length, 'histogram', force)
    );
    return toParallelResult(result);
  }

  // =========================================================================
  // Unary Operations
  // =========================================================================

  /**
   * Apply unary function in parallel
   */
  async unary(
    data: Float64Array,
    fn: 'abs' | 'sqrt' | 'exp' | 'log' | 'sin' | 'cos' | 'tan' | 'negate' | 'square',
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    data = toFloat64Data('unary', data);
    const result = await this.workerPool.unary(
      data,
      fn,
      await this.poolOptions(data.length, fn, force)
    );
    return toParallelResult(result);
  }

  /**
   * Apply a caller-supplied unary numeric function in parallel.
   *
   * @param data - Input values
   * @param fnSource - Source of a self-contained `(x: number) => number`
   *   expression. It must not reference free variables / closures, since it
   *   is eval'd in an isolated worker context. Used to parallelize element-wise
   *   math (special functions, distribution PDFs/CDFs).
   */
  async applyKernel(
    data: Float64Array,
    fnSource: string,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    data = toFloat64Data('applyKernel', data);
    const result = await this.workerPool.applyKernel(data, fnSource, timeoutOnly(force));
    return toParallelResult(result);
  }

  /**
   * Apply a caller-supplied binary numeric function in parallel.
   *
   * @param a - First operand array
   * @param b - Second operand array (must match the length of `a`)
   * @param fnSource - Source of a self-contained `(a: number, b: number) =>
   *   number` expression (no free variables / closures).
   */
  async applyKernel2(
    a: Float64Array,
    b: Float64Array,
    fnSource: string,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    a = toFloat64Data('applyKernel2', a);
    b = toFloat64Data('applyKernel2', b);
    const result = await this.workerPool.applyKernel2(a, b, fnSource, timeoutOnly(force));
    return toParallelResult(result);
  }

  /**
   * Fan-out Gauss-Legendre quadrature over `workerCount` sub-intervals.
   *
   * Partitions `[a, b]` into `workerCount` equal sub-domains and dispatches one
   * `integrateChunk` worker task per sub-domain.  Each task evaluates the
   * integrand (supplied as a stringified closure) with the given GL nodes and
   * weights and returns its partial integral.  The partial sums are aggregated
   * on the main thread.
   *
   * **Closure contract:** `fnSource` must be a self-contained `(x: number) =>
   * number` expression — no free variables referencing outer scope, because it
   * is eval'd inside an isolated worker context.  Call-site validation (via
   * `validateClosureSource`) should have already rejected unsafe closures before
   * reaching this method.
   *
   * @param fnSource    - Stringified integrand, e.g. `"(x) => Math.sin(x)"`
   * @param a           - Lower integration bound
   * @param b           - Upper integration bound
   * @param workerCount - Number of sub-intervals / worker tasks
   * @param nodes       - GL nodes on [-1, 1]
   * @param weights     - Corresponding GL weights
   * @returns Sum of partial integrals = approximate value of ∫ₐᵇ f(x) dx
   */
  async integrateFanOut(
    fnSource: string,
    a: number,
    b: number,
    workerCount: number,
    nodes: number[],
    weights: number[],
    force?: DispatchOptions
  ): Promise<number> {
    this.assertActive();
    assertIntegerInRange('integrateFanOut', 'workerCount', workerCount, 1, MAX_FANOUT_WORKERS);
    const h = (b - a) / workerCount;
    const tasks: Promise<number>[] = [];
    for (let k = 0; k < workerCount; k++) {
      const subA = a + k * h;
      const subB = a + (k + 1) * h;
      tasks.push(
        this.workerPool.exec<number>(
          'integrateChunk',
          [fnSource, subA, subB, nodes, weights],
          timeoutOnly(force)
        )
      );
    }
    const partials = await Promise.all(tasks);
    return partials.reduce((acc, v) => acc + v, 0);
  }

  /**
   * Fan-out multi-start Nelder-Mead minimization across up to `workerCount`
   * workers (Wave 4.3).
   *
   * Partitions `starts` evenly across `Math.min(workerCount, starts.length)`
   * worker tasks, runs absolute-step Nelder-Mead on each starting point inside
   * a worker using the stringified objective closure `fnSource`, and returns
   * the overall lowest-value `{ bestX, bestF }`.
   *
   * **Closure contract:** `fnSource` must be a self-contained
   * `(x: number[]) => number` expression with no captured outer variables.
   * Callers should validate `fnSource` with `validateClosureSource` first.
   *
   * @param fnSource - Stringified objective closure `(x: number[]) => number`
   * @param starts - Initial starting coordinate vectors
   * @param workerCount - Requested worker fan-out (> 1)
   * @param opts - Nelder-Mead `tol`, `maxIter`, and `step` parameters
   * @param force - Optional timeout override
   * @returns Best minimizer `{ bestX, bestF }` across all starts
   */
  async multiStartMinimizeFanOut(
    fnSource: string,
    starts: number[][],
    workerCount: number,
    opts: { tol: number; maxIter: number; step: number },
    force?: DispatchOptions
  ): Promise<{ bestX: number[]; bestF: number }> {
    this.assertActive();
    if (starts.length === 0) {
      return { bestX: [], bestF: Number.POSITIVE_INFINITY };
    }
    const buckets = Math.max(1, Math.min(Math.floor(workerCount), starts.length));
    const tasks: Promise<{ bestX: number[]; bestF: number }>[] = [];
    for (let k = 0; k < buckets; k++) {
      const startIdx = Math.floor((k * starts.length) / buckets);
      const endIdx = Math.floor(((k + 1) * starts.length) / buckets);
      const chunk = starts.slice(startIdx, endIdx);
      if (chunk.length === 0) continue;
      tasks.push(
        this.workerPool.exec<{ bestX: number[]; bestF: number }>(
          'multiStartNelderMeadChunk',
          [fnSource, chunk, opts.tol, opts.maxIter, opts.step],
          timeoutOnly(force)
        )
      );
    }
    const results = await Promise.all(tasks);
    let bestX = results[0].bestX;
    let bestF = results[0].bestF;
    for (let i = 1; i < results.length; i++) {
      if (results[i].bestF < bestF) {
        bestF = results[i].bestF;
        bestX = results[i].bestX;
      }
    }
    return { bestX, bestF };
  }

  /**
   * Fan-out distribution batch sampling across `workerCount` workers.
   *
   * Partitions `n` samples into `workerCount` equal chunks (last chunk absorbs
   * the remainder) and dispatches one `sampleChunk` task per chunk. Each chunk
   * uses an independent seed derived from `baseSeed` via SplitMix64-style
   * hashing:
   *
   *   `chunkSeed = (baseSeed ^ (chunkIdx * 0x9E3779B97F4A7C15)) >>> 0`
   *
   * This Fibonacci-hashing multiplier gives good avalanche: even baseSeed=0
   * produces K distinct seeds, and adjacent chunk indices produce uncorrelated
   * sequences. See the `sampleChunk` worker kernel for the full rationale.
   *
   * @param distName    - One of 'normal', 'gamma', 'beta', 'studentT', 'exponential'
   * @param params      - Distribution parameters (order matches factory functions)
   * @param n           - Total number of samples to generate
   * @param baseSeed    - Base seed for reproducible output
   * @param workerCount - Number of parallel worker tasks
   * @returns Concatenated Float64Array of `n` samples
   */
  async distributionSampleFanOut(
    distName: string,
    params: number[],
    n: number,
    baseSeed: number,
    workerCount: number,
    force?: DispatchOptions
  ): Promise<Float64Array> {
    this.assertActive();
    assertIntegerInRange(
      'distributionSampleFanOut',
      'workerCount',
      workerCount,
      1,
      MAX_FANOUT_WORKERS
    );
    assertIntegerInRange('distributionSampleFanOut', 'n', n, 0);
    // SplitMix64-style seed derivation constant (Fibonacci hashing).
    // Low 32 bits of the golden-ratio fractional part × 2^64.
    const SPLIT_MIX_CONST = 0x9e3779b9; // truncated to 32-bit safe range for JS

    const baseChunkSize = Math.floor(n / workerCount);
    const tasks: Promise<ArrayBuffer>[] = [];

    for (let k = 0; k < workerCount; k++) {
      const chunkCount =
        k < workerCount - 1 ? baseChunkSize : n - baseChunkSize * (workerCount - 1);
      // Seed splitting: XOR baseSeed with k * SPLIT_MIX_CONST (uint32)
      const chunkSeed = (baseSeed ^ (Math.imul(k, SPLIT_MIX_CONST) | 0)) >>> 0;
      tasks.push(
        this.workerPool.exec<ArrayBuffer>(
          'sampleChunk',
          [distName, params, chunkSeed, chunkCount],
          timeoutOnly(force)
        )
      );
    }

    const buffers = await Promise.all(tasks);

    // Concatenate chunk results into a single Float64Array
    const out = new Float64Array(n);
    let offset = 0;
    for (const buf of buffers) {
      const chunk = new Float64Array(buf);
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  }

  /**
   * Compute a batch of independent radix-2 FFTs in parallel.
   *
   * `real` and `imag` each hold `frameCount` concatenated frames of
   * `frameLength` samples (`frameLength` must be a power of two). Each frame
   * is FFT'd independently and the frames are distributed across workers.
   *
   * Used to parallelize the embarrassingly-parallel FFT batches in
   * `spectrogram` (one FFT per windowed frame) and `fft2d` (rows then columns).
   *
   * @param real - Concatenated real parts (`frameCount * frameLength` values)
   * @param imag - Concatenated imaginary parts (same layout as `real`)
   * @param frameCount - Number of independent frames
   * @param frameLength - Samples per frame (power of two)
   * @param inverse - Compute the inverse FFT when true
   */
  async fftBatch(
    real: Float64Array,
    imag: Float64Array,
    frameCount: number,
    frameLength: number,
    inverse = false,
    force?: DispatchOptions
  ): Promise<ParallelResult<{ real: Float64Array; imag: Float64Array }>> {
    this.assertActive();
    real = toFloat64Data('fftBatch', real);
    imag = toFloat64Data('fftBatch', imag);
    assertIntegerInRange('fftBatch', 'frameCount', frameCount, 0);
    assertIntegerInRange('fftBatch', 'frameLength', frameLength, 1);
    if ((frameLength & (frameLength - 1)) !== 0) {
      throw new RangeError(`fftBatch: frameLength must be a power of two (got ${frameLength})`);
    }
    const result = await this.workerPool.fftBatch(
      real,
      imag,
      frameCount,
      frameLength,
      inverse,
      timeoutOnly(force)
    );
    return toParallelResult(result);
  }

  /**
   * Compute an all-pairs Euclidean distance matrix in parallel.
   *
   * @param points - Flattened `n * dim` coordinate array (row-major)
   * @param n - Number of points
   * @param dim - Coordinate dimension
   * @returns Flat row-major `n * n` distance matrix
   */
  async distanceMatrix(
    points: Float64Array,
    n: number,
    dim: number,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    points = toFloat64Data('distanceMatrix', points);
    assertIntegerInRange('distanceMatrix', 'n', n, 0);
    assertIntegerInRange('distanceMatrix', 'dim', dim, 0);
    if (points.length !== n * dim) {
      throw new Error(`distanceMatrix: points length ${points.length} !== n*dim (${n * dim})`);
    }
    const resultSize = n * n;
    // `distanceMatrix` does not start the workers itself: it runs on the workers only when the
    // pool is already running. `forceParallel` starts an idle pool, as on the other methods.
    let task: TaskOptions;
    if (force?.forceSequential || force?.forceParallel) {
      task = (await this.ft(resultSize, 'distanceMatrix', force))!;
    } else {
      task = wt(
        this.isReady() && this.shouldParallelize(resultSize, 'distanceMatrix')
          ? { forceParallel: true }
          : { forceSequential: true },
        force
      )!;
    }
    const result = await this.workerPool.distanceMatrix(points, n, dim, task);
    return toParallelResult(result);
  }

  /**
   * Count concordant (`P`) and discordant (`Q`) pairs for Kendall's rank
   * correlation, dispatching across workers when `x.length` reaches
   * `DEFAULT_THRESHOLD_BY_OP.kendallTau` (and deterministic mode is off).
   *
   * @param x - First numeric sample vector.
   * @param y - Second numeric sample vector of equal length.
   * @param force - Optional sequential/parallel dispatch override.
   * @returns Parallel result carrying `{ P, Q }`.
   */
  async kendallTauPairs(
    x: Float64Array,
    y: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<{ P: number; Q: number }>> {
    this.assertActive();
    x = toFloat64Data('kendallTauPairs', x);
    y = toFloat64Data('kendallTauPairs', y);
    assertSameLength('kendallTauPairs', x.length, y.length);
    const shouldPar = this.shouldParallelize(x.length, 'kendallTau', force);
    if (shouldPar) {
      await this.ensureInitializedForParallel(x.length, 'kendallTau', force);
    }
    const task = wt(shouldPar ? { forceParallel: true } : { forceSequential: true }, force);
    const result = await this.workerPool.kendallTauPairs(x, y, task);
    return toParallelResult(result);
  }

  /**
   * Compute all pairwise Theil-Sen slopes `(y[j] - y[i]) / (x[j] - x[i])`,
   * dispatching across workers when `x.length` reaches
   * `DEFAULT_THRESHOLD_BY_OP.theilSen` (and deterministic mode is off).
   *
   * @param x - Predictor numeric vector.
   * @param y - Response numeric vector of equal length.
   * @param force - Optional sequential/parallel dispatch override.
   * @returns Parallel result carrying the pairwise slopes `Float64Array`.
   */
  async theilSenSlopes(
    x: Float64Array,
    y: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    x = toFloat64Data('theilSenSlopes', x);
    y = toFloat64Data('theilSenSlopes', y);
    assertSameLength('theilSenSlopes', x.length, y.length);
    const shouldPar = this.shouldParallelize(x.length, 'theilSen', force);
    if (shouldPar) {
      await this.ensureInitializedForParallel(x.length, 'theilSen', force);
    }
    const task = wt(shouldPar ? { forceParallel: true } : { forceSequential: true }, force);
    const result = await this.workerPool.theilSenSlopes(x, y, task);
    return toParallelResult(result);
  }

  /**
   * Parallel absolute value
   */
  async abs(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<Float64Array>> {
    return this.unary(data, 'abs', force);
  }

  /**
   * Parallel square root
   */
  async sqrt(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<Float64Array>> {
    return this.unary(data, 'sqrt', force);
  }

  /**
   * Parallel exponential
   */
  async exp(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<Float64Array>> {
    return this.unary(data, 'exp', force);
  }

  /**
   * Parallel natural log
   */
  async log(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<Float64Array>> {
    return this.unary(data, 'log', force);
  }

  /**
   * Parallel sine.
   *
   * Default `thresholdByOp.sin` is `'never'` (measured transfer overhead). Without
   * `{ forceParallel: true }` this runs sequentially in-process even after `initialize()`.
   */
  async sin(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<Float64Array>> {
    return this.unary(data, 'sin', force);
  }

  /**
   * Parallel cosine
   */
  async cos(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<Float64Array>> {
    return this.unary(data, 'cos', force);
  }

  /**
   * Parallel tangent
   */
  async tan(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<Float64Array>> {
    return this.unary(data, 'tan', force);
  }

  /**
   * Parallel negation
   */
  async negate(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<Float64Array>> {
    return this.unary(data, 'negate', force);
  }

  /**
   * Parallel square
   */
  async square(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<Float64Array>> {
    return this.unary(data, 'square', force);
  }

  // =========================================================================
  // Additional Matrix Operations
  // =========================================================================

  /**
   * Parallel matrix-vector multiplication
   */
  async matvec(
    matrix: Float64Array,
    rows: number,
    cols: number,
    vector: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    matrix = toFloat64Data('matvec', matrix);
    vector = toFloat64Data('matvec', vector);
    assertIntegerInRange('matvec', 'rows', rows, 0);
    assertIntegerInRange('matvec', 'cols', cols, 0);
    if (matrix.length !== rows * cols) {
      throw new Error(`matvec: matrix length ${matrix.length} !== rows*cols (${rows * cols})`);
    }
    if (vector.length !== cols) {
      throw new Error(`matvec: vector length ${vector.length} !== cols (${cols})`);
    }
    if (!this.shouldParallelize(matrix.length, 'matvec', force)) {
      const out = new Float64Array(rows);
      for (let i = 0; i < rows; i++) {
        let s = 0;
        for (let j = 0; j < cols; j++) s += matrix[i * cols + j] * vector[j];
        out[i] = s;
      }
      return this.seqResult(out);
    }
    const result = await this.workerPool.matvec(
      matrix,
      rows,
      cols,
      vector,
      await this.ft(matrix.length, 'matvec', force)
    );
    return toParallelResult(result);
  }

  /**
   * Parallel outer product
   */
  async outer(
    a: Float64Array,
    b: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    a = toFloat64Data('outer', a);
    b = toFloat64Data('outer', b);
    if (!this.shouldParallelize(a.length * b.length, 'outer', force)) {
      const out = new Float64Array(a.length * b.length);
      for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < b.length; j++) out[i * b.length + j] = a[i] * b[j];
      }
      return this.seqResult(out);
    }
    const result = await this.workerPool.outer(
      a,
      b,
      await this.ft(a.length * b.length, 'outer', force)
    );
    return toParallelResult(result);
  }

  // =========================================================================
  // Search and Sort Operations
  // =========================================================================

  /**
   * Parallel find operation
   */
  async find<T>(
    data: T[],
    predicate: (item: T) => boolean,
    force?: DispatchOptions
  ): Promise<ParallelResult<{ found: boolean; value?: T; index?: number }>> {
    return this.runOnArray(
      'find',
      data,
      (items, task) => this.workerPool.find(items, predicate, task),
      force
    );
  }

  /**
   * Parallel sort operation
   */
  async sort<T>(
    data: T[],
    compare?: (a: T, b: T) => number,
    force?: DispatchOptions
  ): Promise<ParallelResult<T[]>> {
    return this.runOnArray(
      'sort',
      data,
      (items, task) => this.workerPool.sort(items, compare, task),
      force
    );
  }

  // =========================================================================
  // Convenience Methods
  // =========================================================================

  /**
   * Parallel addition of two arrays
   */
  async add(
    a: Float64Array,
    b: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    return this.elementwise(a, b, 'add', force);
  }

  /**
   * Parallel subtraction of two arrays
   */
  async subtract(
    a: Float64Array,
    b: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    return this.elementwise(a, b, 'subtract', force);
  }

  /**
   * Parallel element-wise multiplication
   */
  async multiply(
    a: Float64Array,
    b: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    return this.elementwise(a, b, 'multiply', force);
  }

  /**
   * Parallel element-wise division
   */
  async divide(
    a: Float64Array,
    b: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    return this.elementwise(a, b, 'divide', force);
  }

  /**
   * Parallel element-wise exponentiation.
   *
   * `out[i] = a[i] ** b[i]`
   *
   * Delegates to `applyKernel2` with the `Math.pow` kernel. The default
   * per-op threshold for `pow` is `'never'` (overhead dominates); the
   * sequential path is taken unless the caller overrides `thresholdByOp.pow`.
   */
  async pow(
    a: Float64Array,
    b: Float64Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    a = toFloat64Data('pow', a);
    b = toFloat64Data('pow', b);
    assertSameLength('pow', a.length, b.length);
    if (this.shouldParallelize(a.length, 'pow', force)) {
      return this.applyKernel2(a, b, '(a, b) => Math.pow(a, b)', force);
    }
    const start = performance.now();
    const result = new Float64Array(a.length);
    for (let i = 0; i < a.length; i++) {
      result[i] = a[i] ** b[i];
    }
    return this.seqResult(result, start);
  }

  /**
   * Parallel element-wise sign function.
   *
   * `out[i] = Math.sign(data[i])`  →  -1 | 0 | 1, with NaN → NaN (IEEE 754).
   *
   * Delegates to `applyKernel` with the `Math.sign` kernel. The default
   * per-op threshold for `sign` is `'never'` (overhead dominates); the
   * sequential path is taken unless the caller overrides `thresholdByOp.sign`.
   */
  async sign(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<Float64Array>> {
    this.assertActive();
    data = toFloat64Data('sign', data);
    if (this.shouldParallelize(data.length, 'sign', force)) {
      return this.applyKernel(data, '(x) => Math.sign(x)', force);
    }
    const start = performance.now();
    const result = new Float64Array(data.length);
    for (let i = 0; i < data.length; i++) {
      result[i] = Math.sign(data[i]);
    }
    return this.seqResult(result, start);
  }

  /**
   * General tensor contraction (tensordot) over specified axis pairs.
   *
   * Contracts axis `axesA[i]` of `a` with axis `axesB[i]` of `b` for each
   * pair index `i`. The result shape is the non-contracted axes of `a` followed
   * by the non-contracted axes of `b` (NumPy convention).
   *
   * Parallelization threshold: contracted-axis volume (product of contracted
   * dimensions) >= 8 192. When parallelized, output elements are distributed
   * in contiguous slices across workers via the `tensordotChunk` kernel.
   *
   * @param a      - Flat row-major Float64Array for tensor A
   * @param aShape - Shape of tensor A
   * @param b      - Flat row-major Float64Array for tensor B
   * @param bShape - Shape of tensor B
   * @param axesA  - Axes of A to contract (same length as axesB)
   * @param axesB  - Axes of B to contract (same length as axesA)
   * @returns `{ data: Float64Array; shape: number[] }` — flat result + result shape
   */
  async tensordot(
    a: Float64Array,
    aShape: readonly number[],
    b: Float64Array,
    bShape: readonly number[],
    axesA: readonly number[],
    axesB: readonly number[],
    force?: DispatchOptions
  ): Promise<ParallelResult<{ data: Float64Array; shape: number[] }>> {
    this.assertActive();
    a = toFloat64Data('tensordot', a);
    b = toFloat64Data('tensordot', b);
    if (axesA.length !== axesB.length) {
      throw new Error(
        `tensordot: axesA.length (${axesA.length}) !== axesB.length (${axesB.length})`
      );
    }

    const aRank = aShape.length;
    const bRank = bShape.length;
    const aSize = checkedShapeSize('tensordot', aShape);
    const bSize = checkedShapeSize('tensordot', bShape);
    if (a.length !== aSize) {
      throw new Error(`tensordot: a has ${a.length} elements, expected ${aSize}`);
    }
    if (b.length !== bSize) {
      throw new Error(`tensordot: b has ${b.length} elements, expected ${bSize}`);
    }
    const aContracted = new Set<number>();
    const bContracted = new Set<number>();

    for (let i = 0; i < axesA.length; i++) {
      const ax = axesA[i];
      const bx = axesB[i];
      if (!Number.isInteger(ax) || ax < 0 || ax >= aRank) {
        throw new Error(`tensordot: axesA[${i}]=${ax} is out of range for aShape (rank ${aRank})`);
      }
      if (!Number.isInteger(bx) || bx < 0 || bx >= bRank) {
        throw new Error(`tensordot: axesB[${i}]=${bx} is out of range for bShape (rank ${bRank})`);
      }
      if (aShape[ax] !== bShape[bx]) {
        throw new Error(
          `tensordot: dimension mismatch on contracted axes: ` +
            `aShape[${ax}]=${aShape[ax]} vs bShape[${bx}]=${bShape[bx]}`
        );
      }
      aContracted.add(ax);
      bContracted.add(bx);
    }

    // Build result shape: free axes of A then free axes of B
    const resultShape: number[] = [];
    for (let i = 0; i < aRank; i++) {
      if (!aContracted.has(i)) resultShape.push(aShape[i]);
    }
    for (let i = 0; i < bRank; i++) {
      if (!bContracted.has(i)) resultShape.push(bShape[i]);
    }

    const resultSize = resultShape.reduce((acc, d) => acc * d, 1);

    // Contracted-axis volume determines whether to parallelize
    const contractedVolume = Array.from(axesA).reduce((acc, ax) => acc * aShape[ax], 1);

    const start = performance.now();

    if (this.shouldParallelize(contractedVolume, 'tensordot', force) && resultSize > 0) {
      const chunkSize = this.config.chunkSize;
      const chunks: Array<[number, number]> = [];
      for (let i = 0; i < resultSize; i += chunkSize) {
        chunks.push([i, Math.min(i + chunkSize, resultSize)]);
      }

      const aShapeArr = Array.from(aShape);
      const bShapeArr = Array.from(bShape);
      const axesAArr = Array.from(axesA);
      const axesBArr = Array.from(axesB);

      // Every task reads both operands whole, so each buffer is cloned per task (not moved), and
      // it must hold exactly the operand: a view with a byteOffset would otherwise be read from
      // the wrong region.
      const aBuffer = exactBuffer(a);
      const bBuffer = exactBuffer(b);

      const chunkResults = await Promise.all(
        chunks.map(([outStart, outEnd]) =>
          this.workerPool.exec<ArrayBuffer>(
            'tensordotChunk',
            [
              aBuffer,
              aShapeArr,
              bBuffer,
              bShapeArr,
              axesAArr,
              axesBArr,
              resultShape,
              outStart,
              outEnd,
            ],
            timeoutOnly(force)
          )
        )
      );

      const data = new Float64Array(resultSize);
      let offset = 0;
      for (const buf of chunkResults) {
        const chunk = new Float64Array(buf);
        data.set(chunk, offset);
        offset += chunk.length;
      }

      return {
        result: { data, shape: resultShape },
        duration: performance.now() - start,
        chunks: chunks.length,
        parallelized: true,
      };
    }

    // Sequential path
    const data =
      resultSize === 0
        ? new Float64Array(0)
        : tensordotRange(a, aShape, b, bShape, axesA, axesB, resultShape, 0, resultSize);

    return this.seqResult({ data, shape: resultShape }, start);
  }

  /**
   * Dispatch options that make a derived op (mean, std, min, max) follow its own
   * thresholdByOp entry. Without a force flag, the entry decides: parallel becomes
   * forceParallel and sequential becomes forceSequential for the backing method. An explicit
   * force flag, and the per-call taskTimeout, pass through unchanged.
   */
  private df(data: Float64Array, op: OpName, force?: DispatchOptions): DispatchOptions | undefined {
    if (force?.forceSequential || force?.forceParallel) return force;
    const length = (data as { length?: unknown } | null)?.length;
    const count = typeof length === 'number' ? length : 0;
    return this.shouldParallelize(count, op, force)
      ? { ...force, forceParallel: true }
      : { ...force, forceSequential: true };
  }

  /**
   * Compute mean in parallel (uses variance internally)
   */
  async mean(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<number>> {
    const result = await this.variance(data, this.df(data, 'mean', force));
    return {
      ...result,
      result: result.result.mean,
    };
  }

  /**
   * Compute standard deviation in parallel
   */
  async std(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<number>> {
    const result = await this.variance(data, this.df(data, 'std', force));
    return {
      ...result,
      result: result.result.std,
    };
  }

  /**
   * Find minimum value in parallel
   */
  async min(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<number>> {
    const result = await this.minMax(data, this.df(data, 'min', force));
    return {
      ...result,
      result: result.result.min,
    };
  }

  /**
   * Find maximum value in parallel
   */
  async max(data: Float64Array, force?: DispatchOptions): Promise<ParallelResult<number>> {
    const result = await this.minMax(data, this.df(data, 'max', force));
    return {
      ...result,
      result: result.result.max,
    };
  }

  // =========================================================================
  // Bitwise Operations (Int32Array)
  // =========================================================================
  //
  // Above the elementwise threshold these dispatch to the `Int32Array`-keyed
  // worker kernels in `src/workerpool/` (`bitwiseChunk`,
  // `bitwiseScalarChunk`, `bitwiseNotChunk`). Below threshold they fall back
  // to the pure in-process drivers in `./operations/bitwise.ts`. The fallback path
  // uses those drivers verbatim so the algorithm lives in one place.

  /**
   * Element-wise bitwise AND on two `Int32Array`s.
   */
  async bitAnd(
    a: Int32Array,
    b: Int32Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<Int32Array>> {
    return this.bitwiseBinary(a, b, { op: 'bitAnd', fallback: bitAndOp, force });
  }

  /**
   * Element-wise bitwise OR on two `Int32Array`s.
   */
  async bitOr(
    a: Int32Array,
    b: Int32Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<Int32Array>> {
    return this.bitwiseBinary(a, b, { op: 'bitOr', fallback: bitOrOp, force });
  }

  /**
   * Element-wise bitwise XOR on two `Int32Array`s.
   */
  async bitXor(
    a: Int32Array,
    b: Int32Array,
    force?: DispatchOptions
  ): Promise<ParallelResult<Int32Array>> {
    return this.bitwiseBinary(a, b, { op: 'bitXor', fallback: bitXorOp, force });
  }

  /**
   * Unary bitwise NOT on an `Int32Array`.
   */
  async bitNot(a: Int32Array, force?: DispatchOptions): Promise<ParallelResult<Int32Array>> {
    this.assertActive();
    a = toInt32Data('bitNot', a);
    if (this.shouldParallelize(a.length, 'bitNot', force)) {
      return toParallelResult(
        await this.workerPool.bitwiseNot(a, await this.ft(a.length, 'bitNot', force))
      );
    }
    const start = performance.now();
    return this.seqResult(bitNotOp(a), start);
  }

  /**
   * Element-wise left shift. `b` may be a per-element `Int32Array` of
   * shift counts or a single scalar `number` applied uniformly.
   */
  async leftShift(
    a: Int32Array,
    b: Int32Array | number,
    force?: DispatchOptions
  ): Promise<ParallelResult<Int32Array>> {
    return this.bitwiseShift(a, b, { op: 'leftShift', fallback: leftShiftOp, force });
  }

  /**
   * Element-wise arithmetic (sign-preserving) right shift.
   */
  async rightArithShift(
    a: Int32Array,
    b: Int32Array | number,
    force?: DispatchOptions
  ): Promise<ParallelResult<Int32Array>> {
    return this.bitwiseShift(a, b, { op: 'rightArithShift', fallback: rightArithShiftOp, force });
  }

  /**
   * Element-wise logical (zero-filling) right shift. Results are stored
   * as `Int32Array`, so values ≥ 2^31 wrap into the negative range —
   * matching `(x >>> n) | 0` JavaScript semantics.
   */
  async rightLogShift(
    a: Int32Array,
    b: Int32Array | number,
    force?: DispatchOptions
  ): Promise<ParallelResult<Int32Array>> {
    return this.bitwiseShift(a, b, { op: 'rightLogShift', fallback: rightLogShiftOp, force });
  }

  /**
   * Terminate the worker pool
   */
  async terminate(force = false): Promise<void> {
    this.terminated = true;
    await this.workerPool.terminate(force);
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<ComputePoolConfig>): void {
    this.config = {
      ...this.config,
      ...config,
      thresholdByOp: mergeThresholds(this.config.thresholdByOp, config.thresholdByOp),
    };
    assertIntegerInRange('ComputePool', 'maxWorkers', this.config.maxWorkers, 1);
    assertIntegerInRange('ComputePool', 'minWorkers', this.config.minWorkers, 0);
    this.workerPool.updateConfig(toWorkerConfig(this.config));
  }

  /**
   * Get current configuration
   */
  getConfig(): ComputePoolConfig {
    return { ...this.config };
  }

  /**
   * Number of workers this pool can use for fan-out (chunk count of block and
   * distribution sampling operations).
   *
   * Equals the configured `maxWorkers` while the pool is active, also before the first
   * worker starts. Equals 0 after {@link terminate}, in agreement with
   * `stats().totalWorkers`, until {@link initialize} runs again.
   */
  get workerCount(): number {
    return this.terminated ? 0 : this.config.maxWorkers;
  }

  /**
   * Number of workers that run now, equal to `stats().totalWorkers`.
   *
   * Equals 0 before the first worker starts and after {@link terminate}. Use
   * {@link workerCount} for the fan-out width.
   */
  get liveWorkerCount(): number {
    return this.stats().totalWorkers;
  }

  /**
   * Get the underlying MathWorkerPool for advanced operations
   */
  getWorkerPool(): MathWorkerPool {
    return this.workerPool;
  }
}

/**
 * Global compute pool instance
 */
export const computePool = new ComputePool();

/**
 * Create a Transferable wrapper for zero-copy data transfer
 */
export { Transfer };

/**
 * Re-export types from the worker pool (`./workerpool/`)
 */
export type { TaskOptions, PoolStats };
