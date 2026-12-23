/**
 * @danielsimonjr/mathts-parallel worker pool
 *
 * Worker pool management for MathTS parallel computations.
 * Wraps the workerpool library with MathTS-specific operations and optimizations.
 *
 * Supports WASM-accelerated task queue when available for improved performance.
 *
 * @packageDocumentation
 */

import { pool as createPool } from './vendor-workerpool.js';
import {
  Transfer,
  type Pool,
  type PoolOptions,
  type ExecOptions,
  type PoolStats,
} from './pool-types.js';
import { compileFunctionSource } from './compile-function-source.js';
import { toArrayData, toFloat64Data, toInt32Data } from './data-guards.js';
import { chunkPairTyped, chunkTyped } from './numeric-kernels/chunk-typed.js';
import { fftFrameInPlace } from './numeric-kernels/fft-core.js';
import { assertMatmulBuffers, matmulSequential } from './numeric-kernels/matmul-sequential.js';
import { assertIntegerInRange, assertSameLength } from '../validate.js';
import { applyUnary, UNARY_KERNELS, type UnaryFn } from './numeric-kernels/unary-kernels.js';
import {
  _workerPairwiseSum,
  _workerPairwiseDot,
  _workerScaledSsq,
  _workerScaledSsqDiff,
  _workerCombineScaledSsq,
  _workerExtrema,
  _workerCombineExtrema,
  _WORKER_SQUARES_SAFE_MIN,
  _workerPowerOfTwoBelow,
} from './numeric-kernels/worker-numerics.js';

/**
 * Welford's one-pass mean and sum of squared deviations of `data / scale` (the exact power of 2
 * `scale`; 1 is the plain data). The sequential path of `variance` and the fallback of
 * {@link stdOfSquaredDeviations} share this loop.
 */
function welford(data: Float64Array, scale: number): { mean: number; m2: number } {
  let mean = 0;
  let m2 = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i] / scale;
    const delta = x - mean;
    mean += delta / (i + 1);
    const delta2 = x - mean;
    m2 += delta * delta2;
  }
  return { mean, m2 };
}

/**
 * The population std `sqrt(m2 / n)` of `data` with every digit kept (#1280). `m2` is the sum of
 * squared deviations. A sum that is finite and at least `SQUARES_SAFE_MIN` has all its digits,
 * and the plain root is returned. A smaller sum (subnormal squares that lost digits, or 0) and
 * an overflowed sum take Welford's loop again on the data divided by an exact power of 2. A
 * NaN, an infinite value or all-zero data has no scale and gives the plain root. The pool cannot
 * import core, so this is the worker copy of core's `stdFromSquaredDeviations`.
 */
function stdOfSquaredDeviations(data: Float64Array, m2: number, n: number): number {
  if (m2 >= _WORKER_SQUARES_SAFE_MIN && m2 < Infinity) return Math.sqrt(m2 / n);
  let max = 0;
  for (let i = 0; i < data.length; i++) {
    const a = Math.abs(data[i]);
    if (!Number.isFinite(a)) return Math.sqrt(m2 / n);
    if (a > max) max = a;
  }
  if (max === 0) return Math.sqrt(m2 / n);
  const scale = _workerPowerOfTwoBelow(max);
  if (scale === 1) return Math.sqrt(m2 / n);
  return scale * Math.sqrt(welford(data, scale).m2 / n);
}

/**
 * Length-mismatch error shared by every binary operation:
 * `<op>: lengths must match (<a> vs <b>)`.
 */
function lengthMismatch(op: string, a: number, b: number): Error {
  return new Error(`${op}: lengths must match (${a} vs ${b})`);
}

/**
 * The `ArrayBuffer` that holds exactly the elements of `x`, starting at byte 0.
 *
 * Worker kernels rebuild a typed array from the buffer alone (`new Float64Array(buffer)`), so a
 * view with a non-zero `byteOffset` or a buffer longer than the view would be read from the wrong
 * region. An exact view is passed through without a copy; anything else is copied once.
 */
function exactBuffer<T extends Float64Array | Int32Array>(x: T): ArrayBuffer {
  const exact = x.byteOffset === 0 && x.buffer.byteLength === x.byteLength ? x : x.slice();
  return exact.buffer as ArrayBuffer;
}

// =============================================================================
// Synchronous Feature Detection
// =============================================================================

/**
 * Check if WebAssembly is available (synchronous)
 * Can be called before pool initialization for configuration decisions.
 */
export function canUseWasm(): boolean {
  return typeof WebAssembly !== 'undefined';
}

/**
 * Check if SharedArrayBuffer is available (synchronous)
 * Required for shared memory workers.
 */
export function canUseSharedMemory(): boolean {
  if (typeof SharedArrayBuffer === 'undefined') return false;
  // In browsers without COOP/COEP headers, SharedArrayBuffer exists but
  // instantiation throws. crossOriginIsolated must be true to use it safely.
  if (typeof crossOriginIsolated !== 'undefined' && !crossOriginIsolated) return false;
  return true;
}

// =============================================================================
// Transfer Helpers
// =============================================================================

/**
 * Mark a Float64Array for zero-copy transfer to worker
 * Automatically handles Transferable marking.
 *
 * @param array - The Float64Array to transfer
 * @returns Transfer-wrapped array
 */
export function transferFloat64(array: Float64Array): Transfer {
  // Wrap with Transfer for zero-copy transfer
  return new Transfer(array, [array.buffer]);
}

/**
 * Mark an ArrayBuffer for zero-copy transfer to worker
 *
 * @param buffer - The ArrayBuffer to transfer
 * @returns Transfer-wrapped buffer
 */
export function transferArrayBuffer(buffer: ArrayBuffer): Transfer {
  return new Transfer(buffer, [buffer]);
}

/**
 * Mark a TypedArray for zero-copy transfer to worker.
 * Works with any TypedArray type (Float32Array, Int32Array, Uint8Array, etc.)
 *
 * @param typedArray - The TypedArray to transfer
 * @returns Transfer-wrapped typed array
 */
export function transferTypedArray(
  typedArray: ArrayBufferView & { buffer: ArrayBuffer }
): Transfer {
  return new Transfer(typedArray, [typedArray.buffer]);
}

// =============================================================================
// SharedArrayBuffer Helpers
// =============================================================================

/**
 * Create a SharedArrayBuffer-backed Float64Array for zero-copy shared memory.
 *
 * SharedArrayBuffer allows multiple workers to read/write the same memory
 * without any serialization or transfer overhead. Requires Cross-Origin-Isolation
 * headers in browsers (`Cross-Origin-Opener-Policy: same-origin` and
 * `Cross-Origin-Embedder-Policy: require-corp`).
 *
 * @param length - Number of Float64 elements
 * @returns Float64Array backed by SharedArrayBuffer
 * @throws Error if SharedArrayBuffer is not available
 */
export function createSharedFloat64Array(length: number): Float64Array {
  if (!canUseSharedMemory()) {
    throw new Error(
      'SharedArrayBuffer is not available. ' +
        'In browsers, Cross-Origin-Isolation headers are required.'
    );
  }
  const sab = new SharedArrayBuffer(length * Float64Array.BYTES_PER_ELEMENT);
  return new Float64Array(sab);
}

/**
 * Create a SharedArrayBuffer of the specified byte length.
 *
 * @param byteLength - Size in bytes
 * @returns SharedArrayBuffer
 * @throws Error if SharedArrayBuffer is not available
 */
export function createSharedBuffer(byteLength: number): SharedArrayBuffer {
  if (!canUseSharedMemory()) {
    throw new Error(
      'SharedArrayBuffer is not available. ' +
        'In browsers, Cross-Origin-Isolation headers are required.'
    );
  }
  return new SharedArrayBuffer(byteLength);
}

/**
 * Check if a value is backed by SharedArrayBuffer
 */
export function isSharedBuffer(value: unknown): value is SharedArrayBuffer | ArrayBufferView {
  if (value instanceof SharedArrayBuffer) return true;
  if (
    value !== null &&
    typeof value === 'object' &&
    'buffer' in value &&
    (value as ArrayBufferView).buffer instanceof SharedArrayBuffer
  ) {
    return true;
  }
  return false;
}

// =============================================================================
// Capabilities Detection
// =============================================================================

/**
 * Runtime capability information for the current environment
 */
export interface WorkerpoolCapabilities {
  /** SharedArrayBuffer is available (zero-copy shared memory) */
  sharedArrayBuffer: boolean;
  /** Transferable objects are supported (zero-copy ownership transfer) */
  transferable: boolean;
  /** Atomics API is available (for SharedArrayBuffer synchronization) */
  atomics: boolean;
  /** Cross-Origin-Isolated context (browsers only, required for SAB) */
  crossOriginIsolated: boolean;
  /** Maximum recommended worker count */
  maxWorkers: number;
}

/**
 * Logical CPU count on a runtime that has no `navigator`.
 *
 * Reads `os` through `process.getBuiltinModule` (Node 22.3+, Bun). A `require('os')`
 * call makes a bundler emit a module-level `createRequire` import of `node:module`; a browser
 * bundler rejects that import when the package loads, before any runtime guard runs.
 * A runtime without `getBuiltinModule` reports 4.
 */
function nodeCpuCount(): number {
  const proc = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
  const os = proc?.getBuiltinModule?.('os') as { cpus?: () => unknown[] } | undefined;
  return os?.cpus?.()?.length ?? 4;
}

/**
 * Detect runtime capabilities for data transfer optimization.
 *
 * Use this to decide which transfer strategy to employ:
 * - SharedArrayBuffer (best): zero-copy shared memory, requires Cross-Origin-Isolation in browsers
 * - Transferable (good): zero-copy ownership transfer, works in all modern environments
 * - JSON (fallback): always works but slow for large data
 *
 * @returns Capability report for the current environment
 */
export function getCapabilities(): WorkerpoolCapabilities {
  const maxWorkers =
    typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : nodeCpuCount();

  return {
    sharedArrayBuffer: canUseSharedMemory(),
    transferable: typeof ArrayBuffer !== 'undefined',
    atomics: typeof Atomics !== 'undefined',
    crossOriginIsolated:
      typeof globalThis !== 'undefined' &&
      'crossOriginIsolated' in globalThis &&
      typeof crossOriginIsolated !== 'undefined' &&
      crossOriginIsolated,
    maxWorkers,
  };
}

// =============================================================================
// WASM Support (Async)
// =============================================================================

/**
 * WASM feature status
 */
export interface WasmFeatureStatus {
  hasWebAssembly: boolean;
  hasSharedArrayBuffer: boolean;
  hasAtomics: boolean;
  hasWASMThreads: boolean;
}

let wasmFeatures: WasmFeatureStatus | null = null;

/**
 * Initialize WASM task queue support (optional, improves performance)
 *
 * This will attempt to load the WASM module from workerpool if available.
 * Falls back gracefully if WASM support is not available.
 *
 * @returns Promise resolving to feature status
 */
export async function initWorkerWasm(): Promise<WasmFeatureStatus | null> {
  if (wasmFeatures !== null) return wasmFeatures;

  // Use sync detection for initial values
  wasmFeatures = {
    hasWebAssembly: canUseWasm(),
    hasSharedArrayBuffer: canUseSharedMemory(),
    hasAtomics: typeof Atomics !== 'undefined',
    hasWASMThreads: canUseWasm() && canUseSharedMemory(),
  };

  return wasmFeatures;
}

/**
 * Check if WASM task queue is available
 */
export function isWorkerWasmAvailable(): boolean {
  return wasmFeatures?.hasWebAssembly ?? canUseWasm();
}

/**
 * Get WASM feature status
 */
export function getWasmFeatures(): WasmFeatureStatus | null {
  return wasmFeatures;
}

// =============================================================================
// Configuration Types
// =============================================================================

/**
 * Configuration for MathTS worker pool
 */
export interface WorkerPoolConfig {
  /** Enable parallel processing */
  enabled: boolean;
  /** Minimum number of workers to maintain */
  minWorkers: number;
  /** Maximum number of workers */
  maxWorkers: number;
  /** Minimum elements before parallelizing */
  parallelThreshold: number;
  /** Elements per chunk for parallel operations */
  chunkSize: number;
  /** Worker type: 'auto' | 'web' | 'thread' */
  workerType: 'auto' | 'web' | 'thread';
  /** Worker idle timeout in milliseconds */
  idleTimeout: number;
  /** Default task timeout in milliseconds */
  taskTimeout: number;
  /** Worker script path (optional) */
  workerScript?: string;
  /**
   * Eagerly spawn workers on pool creation instead of lazily on first task.
   * When true, workers are pre-spawned during initialize() to eliminate
   * cold-start latency on the first task.
   * @default false
   */
  eagerInit?: boolean;
}

/**
 * Sibling `worker.js` URL, unless Vite's dep optimizer rewrote `import.meta.url`
 * into `/.vite/deps/` (that relative URL 404s). Dev then uses the package file
 * the Vite server serves from `node_modules`.
 */
export function viteDepsWorkerFallback(sibling: { readonly href: string }): string {
  if (sibling.href.includes('/.vite/deps/')) {
    return new URL('/node_modules/@danielsimonjr/mathts-parallel/dist/worker.js', sibling.href)
      .href;
  }
  return sibling.href;
}

/**
 * Below this many elements per chunk, a forced element-wise dispatch at n=1e6
 * measured slower than sequential once chunk count reached 32 (ratio 1.25 on
 * 4 cores; 16 chunks was 0.95). Applied only when the configured chunk size
 * would exceed `maxWorkers` and the input is long enough for at least two
 * minimum chunks — small test pools keep their configured chunk size.
 */
export const MIN_WORKER_CHUNK = 65_536;

/**
 * Resolve the path to the built worker script (`dist/worker.js`).
 *
 * The worker thread must run the registered MathTS kernels (`sumChunk`,
 * `matmulRows`, ...). If the pool is created without this script, workerpool
 * falls back to its generic worker which only supports `run`/`methods`, and
 * every named-method dispatch throws `Unknown method "..."`.
 *
 * @returns Worker script path (Node) or URL (browser), or undefined if it
 *          cannot be located (callers then fall back to the generic worker).
 */
export async function resolveDefaultWorkerScript(): Promise<string | undefined> {
  const isNode = typeof process !== 'undefined' && !!process.versions && !!process.versions.node;

  // Browser / bundlers: the literal `new URL('./worker.js', import.meta.url)` is what
  // Vite's production build rewrites into an emitted worker asset. In dev, the
  // optimizer prebundles this module and that URL becomes
  // `/node_modules/.vite/deps/worker.js` (404). Point that case at the package
  // file the dev server already serves.
  if (!isNode) {
    try {
      return viteDepsWorkerFallback(new URL('./worker.js', import.meta.url));
    } catch {
      return undefined;
    }
  }

  // Node: workerpool's worker_threads / process-fork paths need a real file.
  try {
    // `process.getBuiltinModule`, not `import('node:url')`: a browser bundler rejects (or stubs)
    // a literal builtin import even when it sits behind the `isNode` check above.
    // A missing `getBuiltinModule` (Node before 22.3) throws; the catch below handles it.
    const getBuiltin = (process as { getBuiltinModule: (id: string) => unknown }).getBuiltinModule;
    const { fileURLToPath } = getBuiltin('node:url') as typeof import('node:url');
    const { existsSync } = getBuiltin('node:fs') as typeof import('node:fs');

    // When consumed as a built package this module is dist/index.js, so the
    // worker is a sibling. When running from src/ (tests) it lives in dist/.
    const candidates = [
      new URL('./worker.js', import.meta.url),
      new URL('../dist/worker.js', import.meta.url),
      // Running from source (`src/workerpool/pool.ts`, as the tests do).
      new URL('../../dist/worker.js', import.meta.url),
    ];
    for (const url of candidates) {
      const filePath = fileURLToPath(url);
      if (existsSync(filePath)) return filePath;
    }
  } catch {
    // Resolution failed — caller falls back to the generic worker.
  }
  return undefined;
}

/**
 * Default pool configuration
 */
export const DEFAULT_WORKER_CONFIG: WorkerPoolConfig = {
  enabled: true,
  minWorkers: 1,
  maxWorkers: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4,
  parallelThreshold: 10000,
  chunkSize: 5000,
  workerType: 'auto',
  idleTimeout: 60000,
  taskTimeout: 300000, // 5 minutes
  eagerInit: false,
};

/**
 * Result of a parallel operation with metadata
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
  /** Number of workers used */
  workersUsed: number;
}

/**
 * Performance metrics collected by the pool
 */
export interface PoolMetrics {
  /** Total number of tasks executed since pool creation */
  totalTasksExecuted: number;
  /** Total number of tasks that failed */
  totalTasksFailed: number;
  /** Average task execution time in milliseconds */
  averageExecutionTime: number;
  /** P95 task execution time in milliseconds */
  p95ExecutionTime: number;
  /** Tasks completed per second (rolling 60s window) */
  throughput: number;
  /** Current task queue depth */
  taskQueueDepth: number;
  /** Worker utilization ratio (0-1): busyWorkers / totalWorkers */
  workerUtilization: number;
}

/**
 * Extended pool statistics including performance metrics
 */
export interface EnhancedPoolStats extends PoolStats {
  /** Performance metrics (when metrics tracking is enabled) */
  metrics: PoolMetrics;
}

/**
 * Task execution options
 */
export interface TaskOptions extends ExecOptions {
  /** Force parallel execution regardless of threshold */
  forceParallel?: boolean;
  /** Force sequential execution regardless of threshold */
  forceSequential?: boolean;
  /** Custom chunk size for this task */
  chunkSize?: number;
  /** Task timeout in milliseconds */
  taskTimeout?: number;
}

// =============================================================================
// Worker Pool Class
// =============================================================================

/** Milliseconds a cancelled or timed-out worker has to answer cleanup before it is killed. */
const WORKER_TERMINATE_TIMEOUT_MS = 1000;

/**
 * MathTS Worker Pool for parallel computations
 *
 * Provides automatic parallelization based on data size with
 * intelligent chunking and result aggregation.
 *
 * @example
 * ```typescript
 * import { MathWorkerPool } from '@danielsimonjr/mathts-parallel';
 *
 * const pool = new MathWorkerPool({ maxWorkers: 8 });
 * await pool.initialize();
 *
 * // Parallel sum
 * const result = await pool.sum(new Float64Array(100000));
 *
 * // Parallel matrix multiplication
 * const matmulResult = await pool.matmul(matrixA, matrixB, dims);
 *
 * await pool.terminate();
 * ```
 */
export class MathWorkerPool {
  private pool: Pool | null = null;
  private config: WorkerPoolConfig;
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  /**
   * Bumped by `terminate()` so an in-flight `initialize()` cannot assign a pool
   * (and leak workers) after shutdown, and a later `initialize()` still can.
   */
  private lifecycle = 0;

  // Metrics tracking
  private _totalTasksExecuted = 0;
  private _totalTasksFailed = 0;
  private _executionTimes: number[] = [];
  private _completionTimestamps: number[] = [];
  private _metricsWindowMs = 60_000; // 60s rolling window for throughput
  private _maxExecutionTimeSamples = 1000; // Keep last 1000 samples for percentiles

  /**
   * Promise that resolves when the pool is fully ready (workers spawned).
   * Particularly useful with `eagerInit: true`.
   */
  public ready: Promise<void> = Promise.resolve();

  constructor(config: Partial<WorkerPoolConfig> = {}) {
    this.config = { ...DEFAULT_WORKER_CONFIG, ...config };
    assertIntegerInRange('MathWorkerPool', 'maxWorkers', this.config.maxWorkers, 1);
    assertIntegerInRange('MathWorkerPool', 'minWorkers', this.config.minWorkers, 0);
    assertIntegerInRange('MathWorkerPool', 'chunkSize', this.config.chunkSize, 1);
  }

  /**
   * Initialize the worker pool
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this._initialize();
    return this.initPromise;
  }

  private async _initialize(): Promise<void> {
    const life = this.lifecycle;
    if (!this.config.enabled) {
      if (this.lifecycle === life) this.initialized = true;
      return;
    }

    const options: PoolOptions = {
      minWorkers: this.config.eagerInit
        ? this.config.minWorkers === 0
          ? this.config.maxWorkers
          : this.config.minWorkers
        : this.config.minWorkers,
      maxWorkers: this.config.maxWorkers,
      workerType: this.config.workerType,
      // How long a cancelled or timed-out task waits for its worker to answer the cleanup
      // message before the worker is killed and replaced. A worker stuck in a synchronous
      // loop never answers, so this bounds how long it keeps a slot. It is not the idle
      // timeout: tying it to idleTimeout (60,000 by default) left a hung worker busy for a
      // minute after its task timed out, and a graceful terminate() waited for it.
      workerTerminateTimeout: WORKER_TERMINATE_TIMEOUT_MS,
    };

    // Use the explicit worker script if provided, otherwise resolve the
    // built kernel worker so named-method dispatch (sumChunk, ...) works.
    const workerScript = this.config.workerScript ?? (await resolveDefaultWorkerScript());
    if (this.lifecycle !== life) return;

    const pool = workerScript ? createPool(workerScript, options) : createPool(null, options);
    if (this.lifecycle !== life) {
      await pool.terminate(true);
      return;
    }
    this.pool = pool;
    this.initialized = true;

    // If eager init, warm up workers by running a no-op on each
    if (this.config.eagerInit && this.pool) {
      this.ready = this._warmupWorkers(this.config.maxWorkers);
    }
  }

  /**
   * Check if pool is ready
   */
  isReady(): boolean {
    return this.initialized && (this.pool !== null || !this.config.enabled);
  }

  /**
   * Pre-spawn and warm up workers to eliminate cold-start latency.
   *
   * Each worker is forced to execute a trivial task, ensuring the worker
   * process/thread is fully initialized and ready to accept real work.
   *
   * @param count - Number of workers to warm up (defaults to maxWorkers)
   * @returns Promise that resolves when all workers are warmed up
   */
  async warmup(count?: number): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }
    if (!this.pool) return;

    const workerCount = count ?? this.config.maxWorkers;
    await this._warmupWorkers(workerCount);
  }

  private async _warmupWorkers(count: number): Promise<void> {
    if (!this.pool) return;

    // Fire `count` concurrent no-op tasks to force worker spawning
    const tasks: Promise<unknown>[] = [];
    for (let i = 0; i < count; i++) {
      tasks.push(
        this.pool
          .exec(() => true, [])
          .timeout(this.config.taskTimeout)
          .catch(() => {
            // Warmup failure is non-fatal
          })
      );
    }
    await Promise.all(tasks);
  }

  /**
   * Get current configuration
   */
  getConfig(): Readonly<WorkerPoolConfig> {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<WorkerPoolConfig>): void {
    this.config = { ...this.config, ...config };
    assertIntegerInRange('MathWorkerPool', 'maxWorkers', this.config.maxWorkers, 1);
    assertIntegerInRange('MathWorkerPool', 'minWorkers', this.config.minWorkers, 0);
    assertIntegerInRange('MathWorkerPool', 'chunkSize', this.config.chunkSize, 1);
  }

  /**
   * Determine if operation should be parallelized
   */
  shouldParallelize(elementCount: number, options?: TaskOptions): boolean {
    if (options?.forceSequential) return false;
    if (options?.forceParallel) return true;

    return (
      this.config.enabled && this.pool !== null && elementCount >= this.config.parallelThreshold
    );
  }

  /**
   * Get pool statistics
   */
  stats(): PoolStats {
    if (!this.pool) {
      return {
        totalWorkers: 0,
        busyWorkers: 0,
        idleWorkers: 0,
        pendingTasks: 0,
        activeTasks: 0,
      };
    }
    return this.pool.stats();
  }

  /**
   * Get enhanced pool statistics including performance metrics.
   *
   * Tracks task execution times, throughput, error rates, and worker utilization.
   * Metrics are collected automatically for every task executed via exec().
   *
   * @returns Enhanced stats with metrics
   */
  enhancedStats(): EnhancedPoolStats {
    const baseStats = this.stats();
    const now = performance.now();

    // Calculate average execution time
    const avgExecTime =
      this._executionTimes.length > 0
        ? this._executionTimes.reduce((a, b) => a + b, 0) / this._executionTimes.length
        : 0;

    // Calculate p95 execution time
    let p95ExecTime = 0;
    if (this._executionTimes.length > 0) {
      const sorted = [...this._executionTimes].sort((a, b) => a - b);
      const idx = Math.ceil(sorted.length * 0.95) - 1;
      p95ExecTime = sorted[Math.max(0, idx)];
    }

    // Calculate throughput (tasks/sec in rolling window)
    const windowStart = now - this._metricsWindowMs;
    const recentCompletions = this._completionTimestamps.filter((t) => t >= windowStart);
    const throughput =
      recentCompletions.length > 0 ? recentCompletions.length / (this._metricsWindowMs / 1000) : 0;

    // Worker utilization
    const utilization =
      baseStats.totalWorkers > 0 ? baseStats.busyWorkers / baseStats.totalWorkers : 0;

    return {
      ...baseStats,
      metrics: {
        totalTasksExecuted: this._totalTasksExecuted,
        totalTasksFailed: this._totalTasksFailed,
        averageExecutionTime: Math.round(avgExecTime * 100) / 100,
        p95ExecutionTime: Math.round(p95ExecTime * 100) / 100,
        throughput: Math.round(throughput * 100) / 100,
        taskQueueDepth: baseStats.pendingTasks,
        workerUtilization: Math.round(utilization * 1000) / 1000,
      },
    };
  }

  /**
   * Reset collected performance metrics
   */
  resetMetrics(): void {
    this._totalTasksExecuted = 0;
    this._totalTasksFailed = 0;
    this._executionTimes = [];
    this._completionTimestamps = [];
  }

  /**
   * Record a task execution for metrics tracking (called internally)
   */
  private _recordExecution(durationMs: number, failed: boolean): void {
    if (failed) {
      this._totalTasksFailed++;
    }
    this._totalTasksExecuted++;
    this._executionTimes.push(durationMs);
    const now = performance.now();
    this._completionTimestamps.push(now);

    // Trim execution times to max samples
    if (this._executionTimes.length > this._maxExecutionTimeSamples) {
      this._executionTimes = this._executionTimes.slice(-this._maxExecutionTimeSamples);
    }

    // Trim completion timestamps outside window
    const windowStart = now - this._metricsWindowMs;
    this._completionTimestamps = this._completionTimestamps.filter((t) => t >= windowStart);
  }

  /**
   * Options for one chunk task of a typed method: the transfer list, plus the per-call
   * `taskTimeout` when the caller set one. The typed methods read `forceParallel`,
   * `forceSequential` and `chunkSize` from their options, but the chunk tasks went to `exec`
   * with only the transfer list, so a per-call `taskTimeout` was dropped and every chunk ran
   * under the pool default.
   */
  private async _timedExec<T>(
    target: string | ((...args: never[]) => unknown),
    params: unknown[],
    execOptions: ExecOptions | undefined,
    options: TaskOptions | undefined
  ): Promise<T> {
    if (!this.initialized) {
      await this.initialize();
    }
    if (!this.pool) {
      throw new Error('WorkerPool not initialized. Call initialize() first.');
    }

    const timeout = options?.taskTimeout ?? this.config.taskTimeout;
    const execStart = performance.now();

    try {
      const result = await (this.pool
        // `_timedExec` is private and every caller passes a method name, except `execFunction`,
        // which passes the task function itself; `Pool['exec']` accepts both. The result is
        // typed by the caller's `T`, as before.
        .exec(target, params, execOptions)
        .timeout(timeout) as Promise<T>);
      this._recordExecution(performance.now() - execStart, false);
      return result;
    } catch (err) {
      this._recordExecution(performance.now() - execStart, true);
      throw err;
    }
  }

  /**
   * Execute a method in the worker pool
   */
  async exec<T>(method: string, params: unknown[], options?: TaskOptions): Promise<T> {
    if (method === 'run' || method === 'methods') {
      throw new Error(`Unknown method "${method}"`);
    }
    return this._timedExec<T>(
      method,
      params,
      { on: options?.on, transfer: options?.transfer },
      options
    );
  }

  private xo(
    o: TaskOptions | undefined,
    transfer?: NonNullable<ExecOptions['transfer']>
  ): TaskOptions | undefined {
    return transfer === undefined ? o : { ...o, transfer };
  }

  /**
   * Execute a function directly (for simple parallelization)
   */
  async execFunction<T, R>(fn: (arg: T) => R, arg: T, options?: TaskOptions): Promise<R> {
    return this._timedExec<R>(fn, [arg], undefined, options);
  }

  // =========================================================================
  // Array Operations
  // =========================================================================

  private reduceScalar<P = number>(
    data: Float64Array,
    options: TaskOptions | undefined,
    spec: {
      sequential: () => number;
      task: 'sumChunk' | 'prodChunk' | 'normChunk';
      reducePartials: (parts: P[]) => number;
    }
  ): Promise<ParallelResult<number>> {
    return this.runParallel(data.length, options, {
      sequential: spec.sequential,
      chunks: () => this.chunkFloat64Array(data, options),
      // The chunk is a slice this method owns, so its buffer moves to the worker uncopied.
      send: (chunk) =>
        this.exec<P>(spec.task, [chunk.buffer, 0, chunk.length], this.xo(options, [chunk.buffer])),
      combine: spec.reducePartials,
    });
  }

  /**
   * Parallel sum of array elements
   */
  async sum(data: Float64Array, options?: TaskOptions): Promise<ParallelResult<number>> {
    data = toFloat64Data('sum', data);
    return this.reduceScalar(data, options, {
      // Pairwise, as in the chunk kernel and in ComputePool's sequential path: the result
      // must not depend on whether the call crossed the parallel threshold.
      sequential: () => _workerPairwiseSum(data),
      task: 'sumChunk',
      reducePartials: (parts) => _workerPairwiseSum(parts),
    });
  }

  /**
   * Parallel product of array elements
   */
  async prod(data: Float64Array, options?: TaskOptions): Promise<ParallelResult<number>> {
    data = toFloat64Data('prod', data);
    return this.reduceScalar(data, options, {
      sequential: () => {
        let total = 1;
        for (let i = 0; i < data.length; i++) {
          total *= data[i];
        }
        return total;
      },
      task: 'prodChunk',
      reducePartials: (parts) => parts.reduce((a, b) => a * b, 1),
    });
  }

  /**
   * Parallel dot product
   */
  async dot(
    a: Float64Array,
    b: Float64Array,
    options?: TaskOptions
  ): Promise<ParallelResult<number>> {
    a = toFloat64Data('dot', a);
    b = toFloat64Data('dot', b);
    if (a.length !== b.length) throw lengthMismatch('dot', a.length, b.length);

    const start = performance.now();

    if (!this.shouldParallelize(a.length, options)) {
      const result = _workerPairwiseDot(a, b);
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunkPairs = this.chunkPairFloat64Array(a, b, options);
    const stats = this.stats();

    const partialDots = await Promise.all(
      chunkPairs.map(([chunkA, chunkB]) =>
        this.exec<number>(
          'dotChunk',
          [chunkA.buffer, chunkB.buffer, 0, chunkA.length],
          this.xo(options, [chunkA.buffer, chunkB.buffer])
        )
      )
    );

    const result = _workerPairwiseSum(partialDots);

    return {
      result,
      duration: performance.now() - start,
      chunks: chunkPairs.length,
      parallelized: true,
      workersUsed: Math.min(chunkPairs.length, stats.totalWorkers),
    };
  }

  /**
   * Parallel element-wise operation
   */
  async elementwise(
    a: Float64Array,
    b: Float64Array,
    op: 'add' | 'subtract' | 'multiply' | 'divide',
    options?: TaskOptions
  ): Promise<ParallelResult<Float64Array>> {
    a = toFloat64Data('elementwise', a);
    b = toFloat64Data('elementwise', b);
    if (a.length !== b.length) throw lengthMismatch(op, a.length, b.length);

    const start = performance.now();

    if (!this.shouldParallelize(a.length, options)) {
      const result = new Float64Array(a.length);
      for (let i = 0; i < a.length; i++) {
        switch (op) {
          case 'add':
            result[i] = a[i] + b[i];
            break;
          case 'subtract':
            result[i] = a[i] - b[i];
            break;
          case 'multiply':
            result[i] = a[i] * b[i];
            break;
          case 'divide':
            result[i] = a[i] / b[i];
            break;
        }
      }
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunkPairs = this.chunkPairFloat64Array(a, b, options);
    const stats = this.stats();

    const results = await Promise.all(
      chunkPairs.map(([chunkA, chunkB]) =>
        this.exec<ArrayBuffer>(
          'elementwiseChunk',
          [chunkA.buffer, chunkB.buffer, 0, chunkA.length, op],
          this.xo(options, [chunkA.buffer, chunkB.buffer])
        )
      )
    );

    const combined = this.combineArrayBuffers(results, a.length);

    return {
      result: combined,
      duration: performance.now() - start,
      chunks: chunkPairs.length,
      parallelized: true,
      workersUsed: Math.min(chunkPairs.length, stats.totalWorkers),
    };
  }

  /**
   * Parallel scale operation
   */
  async scale(
    data: Float64Array,
    scalar: number,
    options?: TaskOptions
  ): Promise<ParallelResult<Float64Array>> {
    data = toFloat64Data('scale', data);
    const start = performance.now();

    if (!this.shouldParallelize(data.length, options)) {
      const result = new Float64Array(data.length);
      for (let i = 0; i < data.length; i++) {
        result[i] = data[i] * scalar;
      }
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunks = this.chunkFloat64Array(data, options);
    const stats = this.stats();

    const results = await Promise.all(
      chunks.map((chunk) =>
        this.exec<ArrayBuffer>(
          'scaleChunk',
          [chunk.buffer, 0, chunk.length, scalar],
          this.xo(options, [chunk.buffer])
        )
      )
    );

    const combined = this.combineArrayBuffers(results, data.length);

    return {
      result: combined,
      duration: performance.now() - start,
      chunks: chunks.length,
      parallelized: true,
      workersUsed: Math.min(chunks.length, stats.totalWorkers),
    };
  }

  // =========================================================================
  // Bitwise Operations (Int32Array)
  // =========================================================================

  /**
   * Element-wise bitwise binary op over two `Int32Array`s.
   *
   * Mirrors `elementwise` but is keyed on `Int32Array` so the worker reads
   * the buffers back as `Int32Array` (not `Float64Array`). Below threshold
   * the binary op is computed in-process; otherwise chunks are distributed
   * to `bitwiseChunk` worker kernels.
   *
   * Op codes correspond to the seven `parallel/src/operations/bitwise.ts` exports:
   * `'bitAnd' | 'bitOr' | 'bitXor' | 'leftShift' | 'rightArithShift' |
   * 'rightLogShift'`.
   */
  async bitwiseBinary(
    a: Int32Array,
    b: Int32Array,
    op: 'bitAnd' | 'bitOr' | 'bitXor' | 'leftShift' | 'rightArithShift' | 'rightLogShift',
    options?: TaskOptions
  ): Promise<ParallelResult<Int32Array>> {
    a = toInt32Data(op, a);
    b = toInt32Data(op, b);
    if (a.length !== b.length) throw lengthMismatch(op, a.length, b.length);

    const start = performance.now();

    if (!this.shouldParallelize(a.length, options)) {
      const result = new Int32Array(a.length);
      switch (op) {
        case 'bitAnd':
          for (let i = 0; i < a.length; i++) result[i] = a[i] & b[i];
          break;
        case 'bitOr':
          for (let i = 0; i < a.length; i++) result[i] = a[i] | b[i];
          break;
        case 'bitXor':
          for (let i = 0; i < a.length; i++) result[i] = a[i] ^ b[i];
          break;
        case 'leftShift':
          for (let i = 0; i < a.length; i++) result[i] = a[i] << b[i];
          break;
        case 'rightArithShift':
          for (let i = 0; i < a.length; i++) result[i] = a[i] >> b[i];
          break;
        case 'rightLogShift':
          for (let i = 0; i < a.length; i++) result[i] = a[i] >>> b[i];
          break;
      }
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunkPairs = this.chunkPairInt32Array(a, b, options);
    const stats = this.stats();

    const results = await Promise.all(
      chunkPairs.map(([chunkA, chunkB]) =>
        this.exec<ArrayBuffer>(
          'bitwiseChunk',
          [chunkA.buffer, chunkB.buffer, 0, chunkA.length, op],
          this.xo(options, [chunkA.buffer, chunkB.buffer])
        )
      )
    );

    const combined = this.combineInt32Buffers(results, a.length);

    return {
      result: combined,
      duration: performance.now() - start,
      chunks: chunkPairs.length,
      parallelized: true,
      workersUsed: Math.min(chunkPairs.length, stats.totalWorkers),
    };
  }

  /**
   * Element-wise bitwise op on an `Int32Array` with a scalar second operand.
   *
   * Used by the shift overloads when `b` is a single `number` rather than
   * a per-element `Int32Array`.
   */
  async bitwiseScalar(
    a: Int32Array,
    scalar: number,
    op: 'bitAnd' | 'bitOr' | 'bitXor' | 'leftShift' | 'rightArithShift' | 'rightLogShift',
    options?: TaskOptions
  ): Promise<ParallelResult<Int32Array>> {
    a = toInt32Data(op, a);
    const start = performance.now();

    if (!this.shouldParallelize(a.length, options)) {
      const result = new Int32Array(a.length);
      switch (op) {
        case 'bitAnd':
          for (let i = 0; i < a.length; i++) result[i] = a[i] & scalar;
          break;
        case 'bitOr':
          for (let i = 0; i < a.length; i++) result[i] = a[i] | scalar;
          break;
        case 'bitXor':
          for (let i = 0; i < a.length; i++) result[i] = a[i] ^ scalar;
          break;
        case 'leftShift':
          for (let i = 0; i < a.length; i++) result[i] = a[i] << scalar;
          break;
        case 'rightArithShift':
          for (let i = 0; i < a.length; i++) result[i] = a[i] >> scalar;
          break;
        case 'rightLogShift':
          for (let i = 0; i < a.length; i++) result[i] = a[i] >>> scalar;
          break;
      }
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunks = this.chunkInt32Array(a, options);
    const stats = this.stats();

    const results = await Promise.all(
      chunks.map((chunk) =>
        this.exec<ArrayBuffer>(
          'bitwiseScalarChunk',
          [chunk.buffer, 0, chunk.length, scalar, op],
          this.xo(options, [chunk.buffer])
        )
      )
    );

    const combined = this.combineInt32Buffers(results, a.length);

    return {
      result: combined,
      duration: performance.now() - start,
      chunks: chunks.length,
      parallelized: true,
      workersUsed: Math.min(chunks.length, stats.totalWorkers),
    };
  }

  /**
   * Unary bitwise NOT (`~a[i]`) over an `Int32Array`.
   */
  async bitwiseNot(a: Int32Array, options?: TaskOptions): Promise<ParallelResult<Int32Array>> {
    a = toInt32Data('bitwiseNot', a);
    const start = performance.now();

    if (!this.shouldParallelize(a.length, options)) {
      const result = new Int32Array(a.length);
      for (let i = 0; i < a.length; i++) {
        result[i] = ~a[i];
      }
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunks = this.chunkInt32Array(a, options);
    const stats = this.stats();

    const results = await Promise.all(
      chunks.map((chunk) =>
        this.exec<ArrayBuffer>(
          'bitwiseNotChunk',
          [chunk.buffer, 0, chunk.length],
          this.xo(options, [chunk.buffer])
        )
      )
    );

    const combined = this.combineInt32Buffers(results, a.length);

    return {
      result: combined,
      duration: performance.now() - start,
      chunks: chunks.length,
      parallelized: true,
      workersUsed: Math.min(chunks.length, stats.totalWorkers),
    };
  }

  // =========================================================================
  // Matrix Operations
  // =========================================================================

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
    options?: TaskOptions
  ): Promise<ParallelResult<Float64Array>> {
    a = toFloat64Data('matmul', a);
    b = toFloat64Data('matmul', b);
    assertIntegerInRange('matmul', 'aRows', aRows, 0);
    assertIntegerInRange('matmul', 'aCols', aCols, 0);
    assertIntegerInRange('matmul', 'bCols', bCols, 0);
    assertMatmulBuffers(a.length, aRows, aCols, b.length, bCols);
    const resultSize = aRows * bCols;
    const start = performance.now();

    if (!this.shouldParallelize(resultSize, options)) {
      const result = matmulSequential(a, aRows, aCols, b, bCols);
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    // Distribute rows across workers. Each task gets only its own block of A's rows (a slice
    // it owns, moved by transfer) and a copy of B, which every task needs.
    const stats = this.stats();
    const numWorkers = Math.max(1, stats.totalWorkers);
    const rowsPerWorker = Math.ceil(aRows / numWorkers);
    const tasks: Promise<ArrayBuffer>[] = [];
    const bBuffer = exactBuffer(b);

    for (let w = 0; w < numWorkers; w++) {
      const rowStart = w * rowsPerWorker;
      const rowEnd = Math.min(rowStart + rowsPerWorker, aRows);

      if (rowStart >= aRows) break;

      const aBlock = a.slice(rowStart * aCols, rowEnd * aCols);
      tasks.push(
        this.exec<ArrayBuffer>(
          'matmulRows',
          [aBlock.buffer, bBuffer, rowEnd - rowStart, aCols, bCols, 0, rowEnd - rowStart],
          this.xo(options, [aBlock.buffer])
        )
      );
    }

    const results = await Promise.all(tasks);

    // Combine row blocks
    const result = new Float64Array(resultSize);
    let offset = 0;
    for (const buf of results) {
      const chunk = new Float64Array(buf);
      result.set(chunk, offset);
      offset += chunk.length;
    }

    return {
      result,
      duration: performance.now() - start,
      chunks: tasks.length,
      parallelized: true,
      workersUsed: tasks.length,
    };
  }

  /**
   * Parallel matrix transpose
   */
  async transpose(
    data: Float64Array,
    rows: number,
    cols: number,
    options?: TaskOptions
  ): Promise<ParallelResult<Float64Array>> {
    data = toFloat64Data('transpose', data);
    assertIntegerInRange('transpose', 'rows', rows, 0);
    assertIntegerInRange('transpose', 'cols', cols, 0);
    if (data.length !== rows * cols) {
      throw new Error(`transpose: data length ${data.length} !== rows*cols (${rows * cols})`);
    }
    const start = performance.now();

    if (!this.shouldParallelize(data.length, options)) {
      const result = new Float64Array(data.length);
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          result[j * rows + i] = data[i * cols + j];
        }
      }
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const stats = this.stats();
    const numWorkers = Math.max(1, stats.totalWorkers);
    const rowsPerWorker = Math.ceil(rows / numWorkers);
    const tasks: Promise<ArrayBuffer>[] = [];

    for (let w = 0; w < numWorkers; w++) {
      const rowStart = w * rowsPerWorker;
      const rowEnd = Math.min(rowStart + rowsPerWorker, rows);

      if (rowStart >= rows) break;

      // Only this task's rows travel, as a slice it owns (moved, not cloned).
      const block = data.slice(rowStart * cols, rowEnd * cols);
      tasks.push(
        this.exec<ArrayBuffer>(
          'transposeRows',
          [block.buffer, rows, cols, 0, rowEnd - rowStart],
          this.xo(options, [block.buffer])
        )
      );
    }

    const results = await Promise.all(tasks);

    // Reconstruct transposed matrix
    const result = new Float64Array(data.length);
    let workerIdx = 0;
    for (let w = 0; w < numWorkers; w++) {
      const rowStart = w * rowsPerWorker;
      const rowEnd = Math.min(rowStart + rowsPerWorker, rows);
      if (rowStart >= rows) break;

      const chunk = new Float64Array(results[workerIdx]);
      const chunkRows = rowEnd - rowStart;

      // Copy transposed data back
      for (let j = 0; j < cols; j++) {
        for (let i = 0; i < chunkRows; i++) {
          result[j * rows + (rowStart + i)] = chunk[j * chunkRows + i];
        }
      }
      workerIdx++;
    }

    return {
      result,
      duration: performance.now() - start,
      chunks: tasks.length,
      parallelized: true,
      workersUsed: tasks.length,
    };
  }

  // =========================================================================
  // Statistical Operations
  // =========================================================================

  /**
   * Find min and max values in parallel
   */
  async minMax(
    data: Float64Array,
    options?: TaskOptions
  ): Promise<ParallelResult<{ min: number; max: number; minIdx: number; maxIdx: number }>> {
    data = toFloat64Data('minMax', data);
    const start = performance.now();

    if (!this.shouldParallelize(data.length, options)) {
      return {
        result: _workerExtrema(data),
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunks = this.chunkFloat64Array(data, options);
    const stats = this.stats();

    let chunkOffset = 0;
    const results = await Promise.all(
      chunks.map((chunk) => {
        const base = chunkOffset;
        chunkOffset += chunk.length;
        return this.exec<{ min: number; max: number; minIdx: number; maxIdx: number }>(
          'minMaxChunk',
          [chunk.buffer, 0, chunk.length],
          this.xo(options, [chunk.buffer])
        ).then((result) => ({
          ...result,
          minIdx: result.minIdx + base,
          maxIdx: result.maxIdx + base,
        }));
      })
    );

    return {
      result: _workerCombineExtrema(results),
      duration: performance.now() - start,
      chunks: chunks.length,
      parallelized: true,
      workersUsed: Math.min(chunks.length, stats.totalWorkers),
    };
  }

  /**
   * Compute variance in parallel using Welford's algorithm
   */
  async variance(
    data: Float64Array,
    options?: TaskOptions
  ): Promise<ParallelResult<{ mean: number; variance: number; std: number }>> {
    data = toFloat64Data('variance', data);
    const start = performance.now();

    if (!this.shouldParallelize(data.length, options)) {
      const { mean, m2 } = welford(data, 1);
      const variance = m2 / data.length;
      return {
        result: { mean, variance, std: stdOfSquaredDeviations(data, m2, data.length) },
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunks = this.chunkFloat64Array(data, options);
    const stats = this.stats();

    const results = await Promise.all(
      chunks.map((chunk) =>
        this.exec<{ count: number; mean: number; m2: number }>(
          'varianceChunk',
          [chunk.buffer, 0, chunk.length],
          this.xo(options, [chunk.buffer])
        )
      )
    );

    // Combine partial results using parallel algorithm
    let totalCount = results[0].count;
    let totalMean = results[0].mean;
    let totalM2 = results[0].m2;
    for (let i = 1; i < results.length; i++) {
      const { count, mean, m2 } = results[i];
      const delta = mean - totalMean;
      const newCount = totalCount + count;
      totalMean = (totalMean * totalCount + mean * count) / newCount;
      totalM2 = totalM2 + m2 + (delta * delta * (totalCount * count)) / newCount;
      totalCount = newCount;
    }

    const variance = totalM2 / totalCount;

    return {
      result: {
        mean: totalMean,
        variance,
        std: stdOfSquaredDeviations(data, totalM2, totalCount),
      },
      duration: performance.now() - start,
      chunks: chunks.length,
      parallelized: true,
      workersUsed: Math.min(chunks.length, stats.totalWorkers),
    };
  }

  /**
   * Compute norm (Euclidean length) in parallel
   */
  async norm(data: Float64Array, options?: TaskOptions): Promise<ParallelResult<number>> {
    data = toFloat64Data('norm', data);
    // Chunks return scaled `[scale, ssq]` partials (BLAS dnrm2), combined scale-aware, so a
    // vector of 1e200s gives a finite norm instead of Infinity.
    return this.reduceScalar<[number, number]>(data, options, {
      sequential: () => _workerCombineScaledSsq([_workerScaledSsq(data)]),
      task: 'normChunk',
      reducePartials: _workerCombineScaledSsq,
    });
  }

  /**
   * Compute Euclidean distance in parallel
   */
  async distance(
    a: Float64Array,
    b: Float64Array,
    options?: TaskOptions
  ): Promise<ParallelResult<number>> {
    a = toFloat64Data('distance', a);
    b = toFloat64Data('distance', b);
    if (a.length !== b.length) throw lengthMismatch('distance', a.length, b.length);

    const start = performance.now();

    if (!this.shouldParallelize(a.length, options)) {
      return {
        result: _workerCombineScaledSsq([_workerScaledSsqDiff(a, b)]),
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunkPairs = this.chunkPairFloat64Array(a, b, options);
    const stats = this.stats();

    const partialDistances = await Promise.all(
      chunkPairs.map(([chunkA, chunkB]) =>
        this.exec<[number, number]>(
          'distanceChunk',
          [chunkA.buffer, chunkB.buffer, 0, chunkA.length],
          this.xo(options, [chunkA.buffer, chunkB.buffer])
        )
      )
    );

    return {
      result: _workerCombineScaledSsq(partialDistances),
      duration: performance.now() - start,
      chunks: chunkPairs.length,
      parallelized: true,
      workersUsed: Math.min(chunkPairs.length, stats.totalWorkers),
    };
  }

  /**
   * Apply unary function in parallel
   */
  async unary(
    data: Float64Array,
    fn: UnaryFn,
    options?: TaskOptions
  ): Promise<ParallelResult<Float64Array>> {
    if (typeof fn !== 'string' || !Object.hasOwn(UNARY_KERNELS, fn)) {
      throw new TypeError('unary: expected a supported kernel name');
    }
    data = toFloat64Data('unary', data);
    const start = performance.now();

    if (!this.shouldParallelize(data.length, options)) {
      const result = applyUnary(fn, data);
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunks = this.chunkFloat64Array(data, options);
    const stats = this.stats();

    const results = await Promise.all(
      chunks.map((chunk) =>
        this.exec<ArrayBuffer>(
          'unaryChunk',
          [chunk.buffer, 0, chunk.length, fn],
          this.xo(options, [chunk.buffer])
        )
      )
    );

    const combined = this.combineArrayBuffers(results, data.length);

    return {
      result: combined,
      duration: performance.now() - start,
      chunks: chunks.length,
      parallelized: true,
      workersUsed: Math.min(chunks.length, stats.totalWorkers),
    };
  }

  /**
   * Apply a caller-supplied unary numeric function in parallel.
   *
   * @param data - Input values
   * @param fnSource - Source of a self-contained `(x: number) => number`
   *   expression. It must not reference any free variables / closures, since
   *   it is eval'd in an isolated worker context.
   */
  async applyKernel(
    data: Float64Array,
    fnSource: string,
    options?: TaskOptions
  ): Promise<ParallelResult<Float64Array>> {
    data = toFloat64Data('applyKernel', data);
    const start = performance.now();

    if (!this.shouldParallelize(data.length, options)) {
      const fn = compileFunctionSource<(x: number) => number>(fnSource);
      const result = new Float64Array(data.length);
      for (let i = 0; i < data.length; i++) {
        result[i] = fn(data[i]);
      }
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunks = this.chunkFloat64Array(data, options);
    const stats = this.stats();

    const results = await Promise.all(
      chunks.map((chunk) =>
        this.exec<ArrayBuffer>(
          'applyKernelChunk',
          [chunk.buffer, 0, chunk.length, fnSource],
          this.xo(options, [chunk.buffer])
        )
      )
    );

    const combined = this.combineArrayBuffers(results, data.length);

    return {
      result: combined,
      duration: performance.now() - start,
      chunks: chunks.length,
      parallelized: true,
      workersUsed: Math.min(chunks.length, stats.totalWorkers),
    };
  }

  /**
   * Apply a caller-supplied binary numeric function in parallel.
   *
   * @param a - First operand array
   * @param b - Second operand array (must match the length of `a`)
   * @param fnSource - Source of a self-contained `(a: number, b: number) =>
   *   number` expression. It must not reference free variables / closures.
   */
  async applyKernel2(
    a: Float64Array,
    b: Float64Array,
    fnSource: string,
    options?: TaskOptions
  ): Promise<ParallelResult<Float64Array>> {
    a = toFloat64Data('applyKernel2', a);
    b = toFloat64Data('applyKernel2', b);
    if (a.length !== b.length) throw lengthMismatch('applyKernel2', a.length, b.length);

    const start = performance.now();

    if (!this.shouldParallelize(a.length, options)) {
      const fn = compileFunctionSource<(a: number, b: number) => number>(fnSource);
      const result = new Float64Array(a.length);
      for (let i = 0; i < a.length; i++) {
        result[i] = fn(a[i], b[i]);
      }
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunkPairs = this.chunkPairFloat64Array(a, b, options);
    const stats = this.stats();

    const results = await Promise.all(
      chunkPairs.map(([chunkA, chunkB]) =>
        this.exec<ArrayBuffer>(
          'applyKernel2Chunk',
          [chunkA.buffer, chunkB.buffer, 0, chunkA.length, fnSource],
          this.xo(options, [chunkA.buffer, chunkB.buffer])
        )
      )
    );

    const combined = this.combineArrayBuffers(results, a.length);

    return {
      result: combined,
      duration: performance.now() - start,
      chunks: chunkPairs.length,
      parallelized: true,
      workersUsed: Math.min(chunkPairs.length, stats.totalWorkers),
    };
  }

  /**
   * Compute a batch of independent radix-2 FFTs in parallel.
   *
   * `real` and `imag` each hold `frameCount` concatenated frames of
   * `frameLength` samples (`frameLength` must be a power of two). Every frame
   * is FFT'd independently — the frames are distributed across workers as
   * contiguous groups, each group dispatched to the `fftBatchChunk` kernel.
   *
   * This parallelizes the embarrassingly-parallel FFT batches that drive
   * `spectrogram` (one FFT per windowed frame) and `fft2d` (one FFT per
   * row, then one per column).
   *
   * @param real - Concatenated real parts (`frameCount * frameLength` values)
   * @param imag - Concatenated imaginary parts (same layout as `real`)
   * @param frameCount - Number of independent frames
   * @param frameLength - Samples per frame (power of two)
   * @param inverse - Compute the inverse FFT when true
   * @returns Concatenated transformed real and imaginary parts, each laid out
   *          as `frameCount` frames of `frameLength` samples
   */
  async fftBatch(
    real: Float64Array,
    imag: Float64Array,
    frameCount: number,
    frameLength: number,
    inverse = false,
    options?: TaskOptions
  ): Promise<ParallelResult<{ real: Float64Array; imag: Float64Array }>> {
    real = toFloat64Data('fftBatch', real);
    imag = toFloat64Data('fftBatch', imag);
    assertIntegerInRange('fftBatch', 'frameCount', frameCount, 0);
    assertIntegerInRange('fftBatch', 'frameLength', frameLength, 1);
    if ((frameLength & (frameLength - 1)) !== 0) {
      throw new RangeError(`fftBatch: frameLength must be a power of two (got ${frameLength})`);
    }
    const start = performance.now();
    const total = frameCount * frameLength;

    if (real.length !== total || imag.length !== total) {
      throw new Error(
        `fftBatch buffer length mismatch: expected ${total}, ` +
          `got real=${real.length}, imag=${imag.length}`
      );
    }

    // Each FFT frame costs ~frameLength * log2(frameLength) work; gate the
    // worker dispatch on the total element count like every other kernel.
    if (frameCount === 0 || !this.shouldParallelize(total, options)) {
      const r = real.slice();
      const im = imag.slice();
      for (let f = 0; f < frameCount; f++) {
        fftFrameInPlace(r, im, f * frameLength, frameLength, inverse);
      }
      return {
        result: { real: r, imag: im },
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    // Distribute whole frames across workers as contiguous groups.
    const stats = this.stats();
    const numWorkers = Math.max(1, stats.totalWorkers);
    const framesPerWorker = Math.max(1, Math.ceil(frameCount / numWorkers));
    const tasks: Promise<{ buffer: ArrayBuffer; frameStart: number; groupFrames: number }>[] = [];

    for (let frameStart = 0; frameStart < frameCount; frameStart += framesPerWorker) {
      const groupFrames = Math.min(framesPerWorker, frameCount - frameStart);
      const elemStart = frameStart * frameLength;
      const elemCount = groupFrames * frameLength;
      // slice() so each chunk owns a standalone buffer (the established
      // chunking invariant — see chunkFloat64Array).
      const realChunk = real.slice(elemStart, elemStart + elemCount);
      const imagChunk = imag.slice(elemStart, elemStart + elemCount);
      tasks.push(
        this.exec<ArrayBuffer>(
          'fftBatchChunk',
          [realChunk.buffer, imagChunk.buffer, groupFrames, frameLength, inverse],
          this.xo(options, [realChunk.buffer, imagChunk.buffer])
        ).then((buffer) => ({ buffer, frameStart, groupFrames }))
      );
    }

    const results = await Promise.all(tasks);

    const outReal = new Float64Array(total);
    const outImag = new Float64Array(total);
    for (const { buffer, frameStart, groupFrames } of results) {
      const flat = new Float64Array(buffer);
      const elemCount = groupFrames * frameLength;
      outReal.set(flat.subarray(0, elemCount), frameStart * frameLength);
      outImag.set(flat.subarray(elemCount, elemCount * 2), frameStart * frameLength);
    }

    return {
      result: { real: outReal, imag: outImag },
      duration: performance.now() - start,
      chunks: tasks.length,
      parallelized: true,
      workersUsed: Math.min(tasks.length, stats.totalWorkers),
    };
  }

  /**
   * Compute an all-pairs Euclidean distance matrix in parallel.
   *
   * Each output row is independent, so the rows are distributed across workers.
   *
   * @param points - Flattened `n * dim` coordinate array (row-major: point `i`
   *   occupies `[i*dim, i*dim + dim)`)
   * @param n - Number of points
   * @param dim - Coordinate dimension
   * @returns Flat row-major `n * n` distance matrix
   */
  async distanceMatrix(
    points: Float64Array,
    n: number,
    dim: number,
    options?: TaskOptions
  ): Promise<ParallelResult<Float64Array>> {
    points = toFloat64Data('distanceMatrix', points);
    assertIntegerInRange('distanceMatrix', 'n', n, 0);
    assertIntegerInRange('distanceMatrix', 'dim', dim, 0);
    if (points.length !== n * dim) {
      throw new Error(`distanceMatrix: points length ${points.length} !== n*dim (${n * dim})`);
    }
    const start = performance.now();
    const resultSize = n * n;

    if (!this.shouldParallelize(resultSize, options)) {
      const result = new Float64Array(resultSize);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          let sum = 0;
          for (let d = 0; d < dim; d++) {
            const diff = points[i * dim + d] - points[j * dim + d];
            sum += diff * diff;
          }
          result[i * n + j] = Math.sqrt(sum);
        }
      }
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const stats = this.stats();
    const numWorkers = Math.max(1, stats.totalWorkers);
    const rowsPerWorker = Math.ceil(n / numWorkers);
    const tasks: Promise<ArrayBuffer>[] = [];
    // Every task reads all points, so the buffer is cloned per task (not transferred).
    const pointsBuffer = exactBuffer(points);

    for (let w = 0; w < numWorkers; w++) {
      const rowStart = w * rowsPerWorker;
      const rowEnd = Math.min(rowStart + rowsPerWorker, n);
      if (rowStart >= n) break;
      tasks.push(
        this.exec<ArrayBuffer>(
          'distanceMatrixRowsChunk',
          [pointsBuffer, n, dim, rowStart, rowEnd],
          this.xo(options)
        )
      );
    }

    const results = await Promise.all(tasks);
    const result = new Float64Array(resultSize);
    let offset = 0;
    for (const buf of results) {
      const chunk = new Float64Array(buf);
      result.set(chunk, offset);
      offset += chunk.length;
    }

    return {
      result,
      duration: performance.now() - start,
      chunks: tasks.length,
      parallelized: true,
      workersUsed: tasks.length,
    };
  }

  /**
   * Partition outer indices `0..n-1` into up to `numWorkers` bands with
   * approximately equal upper-triangular pair counts `(n - 1 - i)`.
   */
  private balancedPairRowBands(n: number, numWorkers: number): Array<[number, number]> {
    const k = Math.max(1, Math.min(numWorkers, n - 1));
    const totalPairs = (n * (n - 1)) / 2;
    const bands: Array<[number, number]> = [];
    let startI = 0;
    for (let w = 0; w < k && startI < n - 1; w++) {
      let endI: number;
      if (w === k - 1) {
        endI = n - 1;
      } else {
        const remainingFrac = 1 - (w + 1) / k;
        const targetRemainingPairs = totalPairs * remainingFrac;
        // Solve m*(m-1)/2 ~= targetRemainingPairs for m = n - endI
        const m = Math.max(1, Math.round((1 + Math.sqrt(1 + 8 * targetRemainingPairs)) / 2));
        endI = Math.min(n - 1, Math.max(startI + 1, n - m));
      }
      if (endI > startI) {
        bands.push([startI, endI]);
        startI = endI;
      }
    }
    return bands;
  }

  /**
   * Count concordant (`P`) and discordant (`Q`) pairs for Kendall's rank
   * correlation across balanced upper-triangular row bands.
   *
   * @param x - First numeric sample vector.
   * @param y - Second numeric sample vector of equal length.
   * @param options - Optional task dispatch options.
   * @returns Parallel result carrying `{ P, Q }`.
   */
  async kendallTauPairs(
    x: Float64Array,
    y: Float64Array,
    options?: TaskOptions
  ): Promise<ParallelResult<{ P: number; Q: number }>> {
    x = toFloat64Data('kendallTauPairs', x);
    y = toFloat64Data('kendallTauPairs', y);
    assertSameLength('kendallTauPairs', x.length, y.length);
    const n = x.length;
    const start = performance.now();

    if (n < 2 || !this.shouldParallelize(n, options)) {
      let P = 0;
      let Q = 0;
      for (let i = 0; i < n; i++) {
        const xi = x[i];
        const yi = y[i];
        for (let j = i + 1; j < n; j++) {
          const s = Math.sign(x[j] - xi) * Math.sign(y[j] - yi);
          if (s > 0) P++;
          else if (s < 0) Q++;
        }
      }
      return {
        result: { P, Q },
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const numWorkers = Math.max(1, this.config.maxWorkers);
    const bands = this.balancedPairRowBands(n, numWorkers);
    const xBuf = exactBuffer(x);
    const yBuf = exactBuffer(y);
    const tasks: Promise<[number, number]>[] = bands.map(([startI, endI]) =>
      this.exec<[number, number]>(
        'kendallTauPairsChunk',
        [xBuf, yBuf, startI, endI],
        this.xo(options)
      )
    );

    const partials = await Promise.all(tasks);
    let P = 0;
    let Q = 0;
    for (const [p, q] of partials) {
      P += p;
      Q += q;
    }

    return {
      result: { P, Q },
      duration: performance.now() - start,
      chunks: tasks.length,
      parallelized: true,
      workersUsed: tasks.length,
    };
  }

  /**
   * Compute all pairwise slopes `(y[j] - y[i]) / (x[j] - x[i])` where `x[j] !== x[i]`
   * across balanced upper-triangular row bands, returning a single `Float64Array`
   * in exact lexicographic `(i, j)` pair order.
   *
   * @param x - Predictor numeric vector.
   * @param y - Response numeric vector of equal length.
   * @param options - Optional task dispatch options.
   * @returns Parallel result carrying the pairwise slopes `Float64Array`.
   */
  async theilSenSlopes(
    x: Float64Array,
    y: Float64Array,
    options?: TaskOptions
  ): Promise<ParallelResult<Float64Array>> {
    x = toFloat64Data('theilSenSlopes', x);
    y = toFloat64Data('theilSenSlopes', y);
    assertSameLength('theilSenSlopes', x.length, y.length);
    const n = x.length;
    const start = performance.now();

    if (n < 2 || !this.shouldParallelize(n, options)) {
      const maxPairs = (n * (n - 1)) / 2;
      const out = new Float64Array(maxPairs);
      let k = 0;
      for (let i = 0; i < n; i++) {
        const xi = x[i];
        const yi = y[i];
        for (let j = i + 1; j < n; j++) {
          const dx = x[j] - xi;
          if (dx !== 0) {
            out[k++] = (y[j] - yi) / dx;
          }
        }
      }
      return {
        result: k === maxPairs ? out : out.slice(0, k),
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const numWorkers = Math.max(1, this.config.maxWorkers);
    const bands = this.balancedPairRowBands(n, numWorkers);
    const xBuf = exactBuffer(x);
    const yBuf = exactBuffer(y);
    const tasks: Promise<ArrayBuffer>[] = bands.map(([startI, endI]) =>
      this.exec<ArrayBuffer>('theilSenSlopesChunk', [xBuf, yBuf, startI, endI], this.xo(options))
    );

    const buffers = await Promise.all(tasks);
    const chunks = buffers.map((buf) => new Float64Array(buf));
    let total = 0;
    for (const c of chunks) total += c.length;
    const result = new Float64Array(total);
    let offset = 0;
    for (const c of chunks) {
      result.set(c, offset);
      offset += c.length;
    }

    return {
      result,
      duration: performance.now() - start,
      chunks: tasks.length,
      parallelized: true,
      workersUsed: tasks.length,
    };
  }

  /**
   * Compute histogram in parallel
   */
  async histogram(
    data: Float64Array,
    bins: number,
    min?: number,
    max?: number,
    options?: TaskOptions
  ): Promise<ParallelResult<number[]>> {
    data = toFloat64Data('histogram', data);
    if (!Number.isInteger(bins) || bins <= 0) {
      throw new RangeError(`histogram: bins must be a positive integer (got ${bins})`);
    }
    const start = performance.now();

    // Find min/max if not provided
    let actualMin = min;
    let actualMax = max;
    if (actualMin === undefined || actualMax === undefined) {
      let lo = Infinity;
      let hi = -Infinity;
      // Non-finite samples have no bin, so they must not set the range either.
      for (let i = 0; i < data.length; i++) {
        const v = data[i];
        if (!Number.isFinite(v)) continue;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      actualMin = actualMin ?? lo;
      actualMax = actualMax ?? hi;
    }

    if (!this.shouldParallelize(data.length, options)) {
      const histogram = new Array(bins).fill(0);
      // Degenerate range (all samples equal): one unit-wide bin so they land in bin 0.
      const binWidth = actualMax > actualMin ? (actualMax - actualMin) / bins : 1;
      for (let i = 0; i < data.length; i++) {
        const val = data[i];
        if (Number.isFinite(val) && val >= actualMin && val <= actualMax) {
          const binIdx = Math.min(Math.floor((val - actualMin) / binWidth), bins - 1);
          histogram[binIdx]++;
        }
      }
      return {
        result: histogram,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunks = this.chunkFloat64Array(data, options);
    const statsInfo = this.stats();

    const results = await Promise.all(
      chunks.map((chunk) =>
        this.exec<number[]>(
          'histogramChunk',
          [chunk.buffer, 0, chunk.length, actualMin, actualMax, bins],
          this.xo(options, [chunk.buffer])
        )
      )
    );

    // Combine histograms
    const histogram = new Array(bins).fill(0);
    for (const partial of results) {
      for (let i = 0; i < bins; i++) {
        histogram[i] += partial[i];
      }
    }

    return {
      result: histogram,
      duration: performance.now() - start,
      chunks: chunks.length,
      parallelized: true,
      workersUsed: Math.min(chunks.length, statsInfo.totalWorkers),
    };
  }

  /**
   * Matrix-vector multiplication in parallel
   */
  async matvec(
    matrix: Float64Array,
    rows: number,
    cols: number,
    vector: Float64Array,
    options?: TaskOptions
  ): Promise<ParallelResult<Float64Array>> {
    matrix = toFloat64Data('matvec', matrix);
    vector = toFloat64Data('matvec', vector);
    assertIntegerInRange('matvec', 'rows', rows, 0);
    assertIntegerInRange('matvec', 'cols', cols, 0);
    if (cols !== vector.length) {
      throw new Error(`Matrix columns (${cols}) must match vector length (${vector.length})`);
    }
    if (matrix.length !== rows * cols) {
      throw new Error(`matvec: matrix length ${matrix.length} !== rows*cols (${rows * cols})`);
    }

    const start = performance.now();

    if (!this.shouldParallelize(rows * cols, options)) {
      const result = new Float64Array(rows);
      for (let i = 0; i < rows; i++) {
        let sum = 0;
        for (let j = 0; j < cols; j++) {
          sum += matrix[i * cols + j] * vector[j];
        }
        result[i] = sum;
      }
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const stats = this.stats();
    const numWorkers = Math.max(1, stats.totalWorkers);
    const rowsPerWorker = Math.ceil(rows / numWorkers);
    const tasks: Promise<ArrayBuffer>[] = [];
    const vectorBuffer = exactBuffer(vector);

    for (let w = 0; w < numWorkers; w++) {
      const rowStart = w * rowsPerWorker;
      const rowEnd = Math.min(rowStart + rowsPerWorker, rows);
      if (rowStart >= rows) break;

      const block = matrix.slice(rowStart * cols, rowEnd * cols);
      tasks.push(
        this.exec<ArrayBuffer>(
          'matvecRows',
          [block.buffer, vectorBuffer, rowEnd - rowStart, cols, 0, rowEnd - rowStart],
          this.xo(options, [block.buffer])
        )
      );
    }

    const results = await Promise.all(tasks);
    const result = new Float64Array(rows);
    let offset = 0;
    for (const buf of results) {
      const chunk = new Float64Array(buf);
      result.set(chunk, offset);
      offset += chunk.length;
    }

    return {
      result,
      duration: performance.now() - start,
      chunks: tasks.length,
      parallelized: true,
      workersUsed: tasks.length,
    };
  }

  /**
   * Outer product in parallel
   */
  async outer(
    a: Float64Array,
    b: Float64Array,
    options?: TaskOptions
  ): Promise<ParallelResult<Float64Array>> {
    a = toFloat64Data('outer', a);
    b = toFloat64Data('outer', b);
    const resultSize = a.length * b.length;
    const start = performance.now();

    if (!this.shouldParallelize(resultSize, options)) {
      const result = new Float64Array(resultSize);
      for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < b.length; j++) {
          result[i * b.length + j] = a[i] * b[j];
        }
      }
      return {
        result,
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const stats = this.stats();
    const numWorkers = Math.max(1, stats.totalWorkers);
    const rowsPerWorker = Math.ceil(a.length / numWorkers);
    const tasks: Promise<ArrayBuffer>[] = [];
    const bBuffer = exactBuffer(b);

    for (let w = 0; w < numWorkers; w++) {
      const rowStart = w * rowsPerWorker;
      const rowEnd = Math.min(rowStart + rowsPerWorker, a.length);
      if (rowStart >= a.length) break;

      const block = a.slice(rowStart, rowEnd);
      tasks.push(
        this.exec<ArrayBuffer>(
          'outerProductRows',
          [block.buffer, bBuffer, rowEnd - rowStart, b.length, 0, rowEnd - rowStart],
          this.xo(options, [block.buffer])
        )
      );
    }

    const results = await Promise.all(tasks);
    const result = new Float64Array(resultSize);
    let offset = 0;
    for (const buf of results) {
      const chunk = new Float64Array(buf);
      result.set(chunk, offset);
      offset += chunk.length;
    }

    return {
      result,
      duration: performance.now() - start,
      chunks: tasks.length,
      parallelized: true,
      workersUsed: tasks.length,
    };
  }

  /**
   * Find first element matching predicate
   */
  async find<T>(
    data: T[],
    predicate: (item: T) => boolean,
    options?: TaskOptions
  ): Promise<ParallelResult<{ found: boolean; value?: T; index?: number }>> {
    data = toArrayData<T>('find', data);
    const start = performance.now();

    if (!this.shouldParallelize(data.length, options)) {
      const index = data.findIndex(predicate);
      return {
        result: index === -1 ? { found: false } : { found: true, value: data[index], index },
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunkSize = this.workerChunkSize(data.length, options);
    const chunks = this.chunkArray(data, chunkSize);
    const stats = this.stats();

    // Search chunks in parallel
    const results = await Promise.all(
      chunks.map((chunk, idx) =>
        this.exec<{ found: boolean; value?: T; index?: number }>(
          'findChunk',
          [chunk, predicate.toString(), idx * chunkSize],
          this.xo(options)
        )
      )
    );

    // Find the first match across all chunks
    for (const result of results) {
      if (result.found) {
        return {
          result,
          duration: performance.now() - start,
          chunks: chunks.length,
          parallelized: true,
          workersUsed: Math.min(chunks.length, stats.totalWorkers),
        };
      }
    }

    return {
      result: { found: false },
      duration: performance.now() - start,
      chunks: chunks.length,
      parallelized: true,
      workersUsed: Math.min(chunks.length, stats.totalWorkers),
    };
  }

  /**
   * Sort array in parallel (merge sort approach)
   */
  async sort<T>(
    data: T[],
    compare?: (a: T, b: T) => number,
    options?: TaskOptions
  ): Promise<ParallelResult<T[]>> {
    data = toArrayData<T>('sort', data);
    return this.runParallel(data.length, options, {
      sequential: () => [...data].sort(compare),
      chunks: () => this.chunkArray(data, this.workerChunkSize(data.length, options)),
      send: (chunk) => this.exec<T[]>('sortChunk', [chunk, compare?.toString()], this.xo(options)),
      combine: (parts) => this.kWayMerge(parts, compare),
    });
  }

  /**
   * K-way merge of sorted arrays
   */
  private kWayMerge<T>(arrays: T[][], compare?: (a: T, b: T) => number): T[] {
    const result: T[] = [];
    const indices = new Array(arrays.length).fill(0);
    const compareFn = compare ?? ((a: T, b: T) => (a < b ? -1 : a > b ? 1 : 0));

    while (true) {
      let minIdx = -1;
      let minVal: T | undefined;

      for (let i = 0; i < arrays.length; i++) {
        if (indices[i] < arrays[i].length) {
          const val = arrays[i][indices[i]];
          if (minIdx === -1 || compareFn(val, minVal!) < 0) {
            minIdx = i;
            minVal = val;
          }
        }
      }

      if (minIdx === -1) break;
      result.push(minVal!);
      indices[minIdx]++;
    }

    return result;
  }

  // =========================================================================
  // Generic Parallel Operations
  // =========================================================================

  private async runParallel<TChunk, TPart, TOut>(
    length: number,
    options: TaskOptions | undefined,
    spec: {
      sequential: () => TOut;
      chunks: () => TChunk[];
      send: (chunk: TChunk) => Promise<TPart>;
      combine: (parts: TPart[]) => TOut;
    }
  ): Promise<ParallelResult<TOut>> {
    const start = performance.now();

    if (!this.shouldParallelize(length, options)) {
      return {
        result: spec.sequential(),
        duration: performance.now() - start,
        chunks: 1,
        parallelized: false,
        workersUsed: 0,
      };
    }

    const chunks = spec.chunks();
    const stats = this.stats();
    const parts = await Promise.all(chunks.map((chunk) => spec.send(chunk)));

    return {
      result: spec.combine(parts),
      duration: performance.now() - start,
      chunks: chunks.length,
      parallelized: true,
      workersUsed: Math.min(chunks.length, stats.totalWorkers),
    };
  }

  /**
   * `map` and `filter` send each array chunk to a worker method that takes the chunk and the
   * function source, and join the returned chunks in order.
   */
  private runArrayChunks<T, R>(
    data: T[],
    options: TaskOptions | undefined,
    method: 'mapChunk' | 'filterChunk',
    fnString: string,
    sequential: () => R[]
  ): Promise<ParallelResult<R[]>> {
    return this.runParallel(data.length, options, {
      sequential,
      chunks: () => this.chunkArray(data, this.workerChunkSize(data.length, options)),
      send: (chunk) => this.exec<R[]>(method, [chunk, fnString], this.xo(options)),
      combine: (parts) => parts.flat(),
    });
  }

  /**
   * Parallel map operation
   */
  async map<T, R>(
    data: T[],
    fn: (item: T) => R,
    options?: TaskOptions
  ): Promise<ParallelResult<R[]>> {
    data = toArrayData<T>('map', data);
    return this.runArrayChunks(data, options, 'mapChunk', fn.toString(), () => data.map(fn));
  }

  /**
   * Parallel reduce operation
   */
  async reduce<T, R>(
    data: T[],
    fn: (acc: R, item: T) => R,
    initial: R,
    options?: TaskOptions
  ): Promise<ParallelResult<R>> {
    data = toArrayData<T>('reduce', data);
    const fnString = fn.toString();
    return this.runParallel(data.length, options, {
      sequential: () => data.reduce(fn, initial),
      chunks: () => this.chunkArray(data, this.workerChunkSize(data.length, options)),
      send: (chunk) => this.exec<R>('reduceChunk', [chunk, fnString, initial], this.xo(options)),
      // Each part is a partial result of type `R`, which `fn` combines like the next item.
      // `Reflect.apply` passes it without a cast from `R` to the item type `T`.
      combine: (parts) =>
        parts.reduce<R>((acc, partial) => Reflect.apply(fn, undefined, [acc, partial]), initial),
    });
  }

  /**
   * Parallel filter operation
   */
  async filter<T>(
    data: T[],
    predicate: (item: T) => boolean,
    options?: TaskOptions
  ): Promise<ParallelResult<T[]>> {
    data = toArrayData<T>('filter', data);
    return this.runArrayChunks(data, options, 'filterChunk', predicate.toString(), () =>
      data.filter(predicate)
    );
  }

  // =========================================================================
  // Lifecycle Methods
  // =========================================================================

  /**
   * Terminate the worker pool
   */
  async terminate(force = false): Promise<void> {
    this.lifecycle += 1;
    const pool = this.pool;
    this.pool = null;
    this.initialized = false;
    this.initPromise = null;
    this.ready = Promise.resolve();
    if (pool) await pool.terminate(force);
  }

  /**
   * Clear pending tasks
   */
  clear(): void {
    if (this.pool) {
      // workerpool doesn't have a direct clear method,
      // so we just note that pending tasks will complete
    }
  }

  // =========================================================================
  // Helper Methods
  // =========================================================================

  /**
   * Chunk size for worker tasks. Uses `config.chunkSize` while that yields at most
   * `maxWorkers` chunks; beyond that, grows chunks so count stays ~`maxWorkers`
   * (fixes 100-chunk `sin` at n=1e6 with chunkSize 10_000).
   */
  private workerChunkSize(dataLength: number, options?: TaskOptions): number {
    if (options?.chunkSize !== undefined) {
      assertIntegerInRange('chunkSize', 'chunkSize', options.chunkSize, 1);
      return options.chunkSize;
    }
    if (dataLength <= 0) return 1;
    const workers = Math.max(1, this.config.maxWorkers);
    const configChunks = Math.ceil(dataLength / this.config.chunkSize);
    // Keep the configured size while the chunk count stays near the worker count.
    // Past that (100 chunks at n=1e6 with chunkSize 10_000) grow chunks.
    if (configChunks <= workers * 2) {
      return this.config.chunkSize;
    }
    const byWorkers = Math.ceil(dataLength / workers);
    if (byWorkers < MIN_WORKER_CHUNK && dataLength >= MIN_WORKER_CHUNK * 2) {
      return MIN_WORKER_CHUNK;
    }
    return byWorkers;
  }

  private chunkFloat64Array(data: Float64Array, options?: TaskOptions): Float64Array[] {
    return chunkTyped(data, this.workerChunkSize(data.length, options));
  }

  private chunkPairFloat64Array(
    a: Float64Array,
    b: Float64Array,
    options?: TaskOptions
  ): [Float64Array, Float64Array][] {
    return chunkPairTyped(a, b, this.workerChunkSize(a.length, options));
  }

  private chunkInt32Array(data: Int32Array, options?: TaskOptions): Int32Array[] {
    return chunkTyped(data, this.workerChunkSize(data.length, options));
  }

  private chunkPairInt32Array(
    a: Int32Array,
    b: Int32Array,
    options?: TaskOptions
  ): [Int32Array, Int32Array][] {
    return chunkPairTyped(a, b, this.workerChunkSize(a.length, options));
  }

  private combineInt32Buffers(buffers: ArrayBuffer[], totalLength: number): Int32Array {
    const result = new Int32Array(totalLength);
    let offset = 0;
    for (const buf of buffers) {
      const chunk = new Int32Array(buf);
      result.set(chunk, offset);
      offset += chunk.length;
    }
    return result;
  }

  private chunkArray<T>(arr: T[], chunkSize?: number): T[][] {
    const size = chunkSize ?? this.config.chunkSize;
    assertIntegerInRange('chunkArray', 'chunkSize', size, 1);
    const chunks: T[][] = [];
    for (let i = 0; i < arr.length; i += size) {
      chunks.push(arr.slice(i, i + size));
    }
    return chunks;
  }

  private combineArrayBuffers(buffers: ArrayBuffer[], totalLength: number): Float64Array {
    const result = new Float64Array(totalLength);
    let offset = 0;
    for (const buf of buffers) {
      const chunk = new Float64Array(buf);
      result.set(chunk, offset);
      offset += chunk.length;
    }
    return result;
  }
}

// =============================================================================
// Global Pool Instance
// =============================================================================

/**
 * Global MathTS worker pool instance
 */
export const mathWorkerPool = new MathWorkerPool();

// =============================================================================
// Convenience Functions
// =============================================================================

/**
 * Initialize the global worker pool
 */
export async function initializePool(config?: Partial<WorkerPoolConfig>): Promise<MathWorkerPool> {
  if (config) {
    mathWorkerPool.updateConfig(config);
  }
  await mathWorkerPool.initialize();
  return mathWorkerPool;
}

/**
 * Terminate the global worker pool
 */
export async function terminatePool(force = false): Promise<void> {
  await mathWorkerPool.terminate(force);
}

/**
 * Get pool statistics
 */
export function getPoolStats(): PoolStats {
  return mathWorkerPool.stats();
}

// =============================================================================
// Re-exports from workerpool
// =============================================================================

export { Transfer };
export type { Pool, PoolOptions, ExecOptions, PoolStats };
export type { TransferDescriptor, TransferableLike } from './pool-types.js';

export { chunkTyped, chunkPairTyped } from './numeric-kernels/chunk-typed.js';
export { toFloat64Data, toInt32Data, toArrayData, assertArrayData } from './data-guards.js';
export { forEachMultiIndex } from './numeric-kernels/multi-index.js';
export { tensordotRange } from './numeric-kernels/tensordot-range.js';
export { matmulSequential } from './numeric-kernels/matmul-sequential.js';
