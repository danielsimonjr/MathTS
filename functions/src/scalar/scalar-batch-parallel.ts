/**
 * Evaluates many scalar trees over shared columns, on worker threads when asked to (M14).
 *
 * The caller opts in with `parallel`; without it every tree runs through
 * {@link compileScalar} on the caller thread. With it, populations over at least
 * {@link SCALAR_PARALLEL_MIN_ROWS} rows are compiled to tapes here and the tapes are
 * evaluated by `scalar-batch.worker.js` through {@link WorkerPool.execute}, with a
 * timeout that always applies. Both paths run the same `evaluateScalarTape`, so the values
 * agree bit for bit.
 *
 * @packageDocumentation
 */

import {
  forEachScalar,
  isCustomScalarOperator,
  listCustomScalarOperators,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import { WorkerPool } from '@danielsimonjr/mathts-parallel';
import {
  buildTape,
  compileScalar,
  type CompileScalarOptions,
  type ScalarBatchResult,
} from './scalar-compile.js';
import {
  SCALAR_BATCH_MESSAGE_PREFIX,
  type ScalarBatchTask,
  type ScalarBatchTaskItem,
  type ScalarBatchTaskResult,
} from './scalar-batch-task.js';

/**
 * Smallest row count that is sent to workers when `parallel` is set. **10_000** is the
 * SR-14 break-even on a reused `WorkerPool` (the lifetime `searchScalars` uses): case (3)
 * of `tools/benchmark/scalar-search/` with one pool for warmup and samples, twice on Node
 * and twice on Bun (2026-11-05, `docs/BENCHMARK_RESULTS.md`, section SR-14). At n = 1_000
 * the reused-pool median is above 0.95× serial in at least one Bun run; at n = 10_000 all
 * four runs are at or below 0.95×. The M3 caller-thread table at n = 100 is unrelated; a
 * cold pool per call is not a valid threshold for the search driver.
 */
export const SCALAR_PARALLEL_MIN_ROWS = 10_000;

/** Timeout applied to every worker call when the caller does not choose one. */
export const DEFAULT_SCALAR_PARALLEL_TIMEOUT_MS = 30_000;

/** URL of the built worker, a sibling of the module that contains this code. */
export function resolveScalarBatchWorkerScript(): string {
  return new URL('./scalar-batch.worker.js', import.meta.url).href;
}

/** Starts the pool that {@link evaluateScalarPopulation} uses when it is not given one. */
export function createScalarBatchPool(options: ScalarPopulationParallelOptions = {}): WorkerPool {
  return new WorkerPool(resolveScalarBatchWorkerScript(), options.procs, {
    workerType: options.parallelism === 'multiprocessing' ? 'process' : 'thread',
  });
}

/** Checks the options that {@link resolveParallelTimeout} does not. */
export function assertParallelOptions(options: ScalarPopulationParallelOptions): void {
  const { procs, parallelism, pool, refits } = options;
  if (procs !== undefined) {
    if (typeof procs !== 'number') {
      throw new TypeError(`parallel.procs must be a number, got ${typeof procs}`);
    }
    if (!Number.isInteger(procs) || procs < 1) {
      throw new RangeError(`parallel.procs must be an integer >= 1, got ${procs}`);
    }
  }
  if (
    parallelism !== undefined &&
    parallelism !== 'multithreading' &&
    parallelism !== 'multiprocessing'
  ) {
    throw new RangeError(
      `parallel.parallelism must be 'multithreading' or 'multiprocessing', got '${String(parallelism)}'; omit 'parallel' for a serial run`
    );
  }
  if (parallelism !== undefined && pool !== undefined) {
    throw new RangeError('parallel.parallelism has no effect on a given parallel.pool');
  }
  if (refits !== undefined && typeof refits !== 'boolean') {
    throw new TypeError(`parallel.refits must be a boolean, got ${typeof refits}`);
  }
}

/** How to run a population on workers. */
export interface ScalarPopulationParallelOptions {
  /**
   * Milliseconds a worker task may take, queueing included, before it is cancelled, the
   * worker replaced and the evaluation rejected. Must be positive: `0` would switch the
   * pool's timeout off. Default 30000. The limit applies per {@link WorkerPool.execute}
   * call; when several islands score in one generation, later island chunks queue behind
   * earlier submissions on the same pool, so callers with many `populations` should scale
   * this value.
   */
  readonly timeoutMs?: number;
  /** A pool to use, which the caller owns and terminates. Default: one for the call. */
  readonly pool?: Pick<WorkerPool, 'execute'>;
  /**
   * Number of workers (`procs` in PySR), and of the parts that a population is split into.
   * With `pool`, only the number of parts. Default: one less than the number of cores, at
   * least 2.
   */
  readonly procs?: number;
  /**
   * `'multithreading'` (default) uses worker threads. `'multiprocessing'` uses child
   * processes: each has its own heap, and the data are copied through a pipe. Node and Bun
   * only. For a serial run omit `parallel`.
   */
  readonly parallelism?: 'multithreading' | 'multiprocessing';
  /**
   * Also run the parameter refits of `searchScalars` on the workers. They take most of the
   * time of a search with constants. Default `false`. A `pool` must then run the worker
   * script of this package.
   */
  readonly refits?: boolean;
}

/** Defines one scalar tree with its index and optional parameters to score within a population. */
export interface ScalarPopulationEvalItem {
  /** Returned unchanged with the result. */
  readonly index: number;
  readonly node: ScalarNode;
  readonly params?: ArrayLike<number>;
}

/** Holds the columns, the items and the optional parallel settings for {@link evaluateScalarPopulation}. */
export interface EvaluateScalarPopulationOptions extends CompileScalarOptions {
  readonly columns: readonly Float64Array[];
  readonly items: readonly ScalarPopulationEvalItem[];
  readonly parallel?: ScalarPopulationParallelOptions;
}

/** Defines one population evaluation result with the item index and its batch result. */
export interface ScalarPopulationEvalResult {
  readonly index: number;
  readonly batch: ScalarBatchResult;
}

/**
 * Throws when a tree uses an operator of `defineScalarOperator`: its function
 * exists on the caller thread only. The row count does not matter, so a call does
 * not start to fail when the data grows.
 */
function assertWorkerOperators(nodes: readonly ScalarNode[]): void {
  if (listCustomScalarOperators().length === 0) return;
  for (const node of nodes) {
    forEachScalar(node, (n) => {
      const name = n.kind === 'op' ? n.op : n.kind === 'call' ? n.fn : undefined;
      if (name !== undefined && isCustomScalarOperator(name)) {
        throw new RangeError(
          `parallel: custom operator '${name}' runs on the caller thread only; omit 'parallel'`
        );
      }
    });
  }
}

/** Positive, finite timeout, or a `RangeError`: a zero would silently disable the guard. */
export function resolveParallelTimeout(timeoutMs: number | undefined): number {
  const value = timeoutMs ?? DEFAULT_SCALAR_PARALLEL_TIMEOUT_MS;
  if (!(Number.isFinite(value) && value > 0)) {
    throw new RangeError(`parallel.timeoutMs must be a finite number > 0, got ${value}`);
  }
  return value;
}

function defaultWorkerCount(): number {
  if (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) {
    return Math.max(2, navigator.hardwareConcurrency - 1);
  }
  return 4;
}

/**
 * Returns the worker chunk count for {@link evaluateScalarPopulation}: hardware concurrency minus one, minimum two, else four.
 * @internal Not on the barrel.
 */
export function scalarParallelWorkerCount(): number {
  return defaultWorkerCount();
}

/** Splits `items` into at most `chunks` runs of consecutive items whose sizes differ by at most 1. */
function partition<T>(items: readonly T[], chunks: number): T[][] {
  const k = Math.min(Math.max(1, chunks), items.length);
  const base = Math.floor(items.length / k);
  let extra = items.length % k;
  const out: T[][] = [];
  let start = 0;
  for (let c = 0; c < k; c += 1) {
    const size = base + (extra > 0 ? 1 : 0);
    extra -= extra > 0 ? 1 : 0;
    out.push(items.slice(start, start + size));
    start += size;
  }
  return out;
}

function evaluateSerial(options: EvaluateScalarPopulationOptions): ScalarPopulationEvalResult[] {
  const compileOptions: CompileScalarOptions = {
    variables: options.variables,
    parameters: options.parameters,
    constants: options.constants,
    precision: options.precision,
    shareSubexpressions: options.shareSubexpressions,
  };
  return options.items.map((item) => ({
    index: item.index,
    batch: compileScalar(item.node, compileOptions).evaluate(options.columns, item.params),
  }));
}

function taskItem(
  item: ScalarPopulationEvalItem,
  position: number,
  compileOptions: CompileScalarOptions
): ScalarBatchTaskItem {
  const { tape, rootReg, nRegs, parameters } = buildTape(
    item.node,
    compileOptions,
    SCALAR_BATCH_MESSAGE_PREFIX
  );
  return {
    candidateIndex: position,
    tape,
    rootReg,
    nRegs,
    params: item.params === undefined ? [] : Array.from(item.params),
    parameters,
  };
}

async function evaluateOnPool(
  pool: Pick<WorkerPool, 'execute'>,
  timeoutMs: number,
  options: EvaluateScalarPopulationOptions,
  rows: number
): Promise<ScalarPopulationEvalResult[]> {
  const compileOptions: CompileScalarOptions = {
    variables: options.variables,
    parameters: options.parameters,
    constants: options.constants,
    precision: options.precision,
    shareSubexpressions: options.shareSubexpressions,
  };
  const items = options.items.map((item, position) => taskItem(item, position, compileOptions));
  const variables = options.variables.slice();
  const replies = await Promise.all(
    partition(items, options.parallel?.procs ?? defaultWorkerCount()).map((chunk) => {
      const task: ScalarBatchTask = {
        items: chunk,
        columns: options.columns,
        variables,
        precision: options.precision,
      };
      return pool.execute<ScalarBatchTask, ScalarBatchTaskResult>(task, undefined, timeoutMs);
    })
  );

  const byPosition = new Map<number, ScalarBatchResult>();
  for (const reply of replies) {
    for (const row of reply.rows) {
      if (row.values.length !== rows || row.valid.length !== rows) {
        throw new Error(
          `evaluateScalarPopulation: worker returned ${row.values.length} values for ${rows} rows`
        );
      }
      byPosition.set(row.candidateIndex, {
        values: row.values,
        valid: row.valid,
        allValid: row.allValid,
      });
    }
  }
  return options.items.map((item, position) => {
    const batch = byPosition.get(position);
    if (batch === undefined) {
      throw new Error(`evaluateScalarPopulation: no worker result for item ${position}`);
    }
    return { index: item.index, batch };
  });
}

/**
 * Evaluates every item over `columns`, in the order given.
 *
 * Without `parallel`, or with fewer than {@link SCALAR_PARALLEL_MIN_ROWS} rows, each tree
 * runs on the caller thread and no pool is touched. Otherwise the trees are compiled here,
 * split into consecutive chunks, evaluated by the workers, and put back in item order by
 * position. A pool that was not passed in is created for the call and terminated after it.
 *
 * @throws {RangeError} `parallel.timeoutMs` is not a positive finite number.
 * @throws A worker error, a timeout, or a tree that cannot be compiled.
 */
export async function evaluateScalarPopulation(
  options: EvaluateScalarPopulationOptions
): Promise<ScalarPopulationEvalResult[]> {
  if (options.parallel !== undefined) {
    assertParallelOptions(options.parallel);
    assertWorkerOperators(options.items.map((item) => item.node));
  }
  const timeoutMs =
    options.parallel === undefined ? 0 : resolveParallelTimeout(options.parallel.timeoutMs);
  const matched = options.columns.length === options.variables.length;
  const rows = options.variables.length === 0 ? 1 : (options.columns[0]?.length ?? 0);
  if (
    options.parallel === undefined ||
    !matched ||
    rows < SCALAR_PARALLEL_MIN_ROWS ||
    options.items.length === 0
  ) {
    return evaluateSerial(options);
  }
  const given = options.parallel.pool;
  const pool = given ?? createScalarBatchPool(options.parallel);
  try {
    return await evaluateOnPool(pool, timeoutMs, options, rows);
  } finally {
    if (given === undefined) {
      await (pool as WorkerPool).terminate();
    }
  }
}
