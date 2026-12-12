import { describe, expect, it, vi } from 'vitest';
import { createSeededRng } from '@danielsimonjr/mathts-core';
import {
  createScalarBuilder,
  scalarCanonicalKey,
  type ScalarGrammar,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import type { WorkerPool } from '@danielsimonjr/mathts-parallel';
import { compileScalar } from '../src/native/scalar/scalar-compile.js';
import {
  scalarParallelWorkerCount,
  SCALAR_PARALLEL_MIN_ROWS,
} from '../src/native/scalar/scalar-batch-parallel.js';
// The public entry loads `factories/`, which registers the algebraic simplifier that
// `simplify: 'algebraic'` uses (native/ cannot import it; #2682).
import { searchScalars } from '../src/index.js';
import {
  type ScalarSearchOptions,
  type ScalarSearchProblem,
  type ScalarSearchResult,
  type SearchProgress,
} from '../src/native/scalar/scalar-search.js';

interface FakePoolRecord {
  readonly script: string;
  readonly calls: { timeoutMs: unknown; items: number; rows: number }[];
  terminated: number;
  inFlight: number;
  maxInFlight: number;
}

const world = vi.hoisted(() => ({
  pools: [] as FakePoolRecord[],
  failExecute: false,
}));

// Stands in for the real WorkerPool: no thread starts, but each call goes through a
// structured copy and the worker's own evaluation function, and every pool is recorded.
vi.mock('@danielsimonjr/mathts-parallel', async (importOriginal) => {
  const original = await importOriginal<typeof import('@danielsimonjr/mathts-parallel')>();
  class FakeWorkerPool {
    private readonly record: FakePoolRecord;
    constructor(script: string) {
      this.record = { script, calls: [], terminated: 0, inFlight: 0, maxInFlight: 0 };
      world.pools.push(this.record);
    }
    async execute(data: unknown, _transferables?: unknown, timeoutMs?: unknown): Promise<unknown> {
      // Loaded here and not in the factory: that module reaches the mocked package, and a
      // factory that waits for a module that waits for the factory never finishes.
      const { runScalarBatchTask } = await import('../src/native/scalar/scalar-batch-task.js');
      const task = structuredClone(data) as Parameters<typeof runScalarBatchTask>[0];
      this.record.calls.push({
        timeoutMs,
        items: task.items.length,
        rows: task.columns[0]?.length ?? 0,
      });
      this.record.inFlight += 1;
      this.record.maxInFlight = Math.max(this.record.maxInFlight, this.record.inFlight);
      try {
        // One yield so genuinely concurrent calls register as in flight together;
        // without it every continuation runs to completion back to back.
        await Promise.resolve();
        if (world.failExecute) {
          throw new Error('Worker task timed out after 30000ms');
        }
        return structuredClone(runScalarBatchTask(task));
      } finally {
        this.record.inFlight -= 1;
      }
    }
    async terminate(): Promise<void> {
      this.record.terminated += 1;
    }
  }
  return { ...original, WorkerPool: FakeWorkerPool };
});

const PARALLEL_ROWS = SCALAR_PARALLEL_MIN_ROWS;

const b = createScalarBuilder();
const X = b.symbol('x');
const P = b.symbol('p');

function linspace(n: number, lo: number, hi: number): Float64Array {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    out[i] = lo + ((hi - lo) * i) / (n - 1);
  }
  return out;
}

function problemOf(rows: number, planted: ScalarNode, parameters?: number[]): ScalarSearchProblem {
  const xs = linspace(rows, -1, 1);
  const names = parameters === undefined ? undefined : ['p'];
  const observed = compileScalar(planted, { variables: ['x'], parameters: names }).evaluate(
    [xs],
    parameters
  ).values;
  return { variables: ['x'], columns: [xs], observed, parameters: names };
}

const grammar: ScalarGrammar = {
  variables: ['x'],
  binary: ['+', '*'],
  unary: [],
  literals: [1],
  maxSize: 9,
};
const planted = b.op('+', [b.op('*', [b.op('*', [X, X]), b.op('*', [X, X])]), b.op('*', [X, X])]);

async function drain(
  problem: ScalarSearchProblem,
  options: ScalarSearchOptions
): Promise<{ progress: SearchProgress[]; result: ScalarSearchResult }> {
  const gen = searchScalars(problem, options);
  const progress: SearchProgress[] = [];
  for (;;) {
    const step = await gen.next();
    if (step.done) {
      return { progress, result: step.value };
    }
    progress.push(step.value);
  }
}

function expectSameRun(a: SearchProgress[], c: SearchProgress[]): void {
  expect(a).toHaveLength(c.length);
  a.forEach((event, i) => {
    const other = c[i]!;
    expect(event.evaluations).toBe(other.evaluations);
    expect(event.front.map((row) => scalarCanonicalKey(row.item))).toEqual(
      other.front.map((row) => scalarCanonicalKey(row.item))
    );
    event.front.forEach((row, j) => {
      expect(Object.is(row.loss, other.front[j]!.loss)).toBe(true);
    });
    event.fittedParameters.forEach((values, j) => {
      expect([...values].every((v, k) => Object.is(v, other.fittedParameters[j]![k]))).toBe(true);
    });
  });
}

const base = {
  grammar,
  populationSize: 12,
  tournamentSize: 4,
  maxEvaluations: 300,
} as const;

// Every test here scores SCALAR_PARALLEL_MIN_ROWS (10_000) rows per tree, so each costs
// 2-10 s on an idle machine. Under load the cost grows: with a 12-process CPU hog beside a
// Defender scan the slowest test took 31.6 s, and in the full suite one took 56 s (5x).
// functions/vitest.config.ts records a 6.8x contention ratio for the full gate. 120 s is
// about 7x the slowest idle cost (16 s measured on a loaded machine), so a load spike does
// not fail a deterministic test, and a real hang still fails.
const LOADED_TIMEOUT_MS = 120_000;

describe('searchScalars with parallel evaluation', { timeout: LOADED_TIMEOUT_MS }, () => {
  it('equals the serial run for the same seed, event by event', async () => {
    const problem = problemOf(PARALLEL_ROWS, planted);
    const serial = await drain(problem, { ...base, rng: createSeededRng(7) });
    const before = world.pools.length;
    const parallel = await drain(problem, { ...base, rng: createSeededRng(7), parallel: {} });
    expectSameRun(parallel.progress, serial.progress);
    expect(parallel.result.evaluations).toBe(serial.result.evaluations);
    expect(world.pools.length - before).toBe(1);
  });

  it('evaluates through the pool, one call per chunk of every generation, at 30000 ms', async () => {
    const problem = problemOf(PARALLEL_ROWS, planted);
    const before = world.pools.length;
    await drain(problem, { ...base, rng: createSeededRng(7), parallel: {} });
    const pool = world.pools[before]!;
    expect(pool.script.endsWith('/scalar-batch.worker.js')).toBe(true);
    expect(pool.calls.length).toBeGreaterThan(0);
    expect(
      pool.calls.every((call) => call.timeoutMs === 30_000 && call.rows === PARALLEL_ROWS)
    ).toBe(true);
    // 300 evaluations: every tree was scored by the pool, none on the caller thread.
    expect(pool.calls.reduce((sum, call) => sum + call.items, 0)).toBe(300);
  });

  it('equals the serial run when parameters are refitted on the caller thread', async () => {
    const law = b.op('*', [P, X]);
    const problem = problemOf(PARALLEL_ROWS, law, [2]);
    const fitting = {
      ...base,
      grammar: { ...grammar, parameters: ['p'] },
      optimizeProbability: 1,
      // Still crosses the worker row threshold. Each fit scores PARALLEL_ROWS (10_000)
      // rows, so the fit budget sets the cost: one start (no restarts) still fits the
      // linear law p * x exactly.
      populationSize: 8,
      maxEvaluations: 24,
      fit: { restarts: 0 },
    };
    const serial = await drain(problem, { ...fitting, rng: createSeededRng(3) });
    const before = world.pools.length;
    const parallel = await drain(problem, { ...fitting, rng: createSeededRng(3), parallel: {} });
    expectSameRun(parallel.progress, serial.progress);
    const pool = world.pools[before]!;
    expect(pool.calls.length).toBeGreaterThan(0);
    expect(pool.calls.every((call) => call.rows === PARALLEL_ROWS)).toBe(true);
    const best = parallel.result.front.reduce((a, c) => (c.loss < a.loss ? c : a));
    expect(best.loss).toBeLessThan(1e-12);
    expect(parallel.result.fittedParameters.length).toBeGreaterThan(0);
  });

  it('equals the serial run with several islands', async () => {
    const problem = problemOf(PARALLEL_ROWS, planted);
    const islands = { ...base, populations: 3, fractionReplaced: 0.3, maxEvaluations: 360 };
    const serial = await drain(problem, { ...islands, rng: createSeededRng(5) });
    const parallel = await drain(problem, { ...islands, rng: createSeededRng(5), parallel: {} });
    expectSameRun(parallel.progress, serial.progress);
  });

  // SR-13: one generation's island batches are in flight together. The initial
  // population is dealt island by island and stays sequential, so two concurrent
  // calls can only come from the overlapped generations.
  it('has the islands score calls of one generation in flight together', async () => {
    const populations = 4;
    const problem = problemOf(PARALLEL_ROWS, planted);
    const before = world.pools.length;
    await drain(problem, {
      ...base,
      populations,
      maxEvaluations: 240,
      rng: createSeededRng(2),
      parallel: {},
    });
    const pool = world.pools[before]!;
    const offspringPerIsland = base.populationSize;
    const chunksPerIsland = Math.min(Math.max(1, scalarParallelWorkerCount()), offspringPerIsland);
    expect(pool.terminated).toBe(1);
    expect(pool.maxInFlight).toBeGreaterThanOrEqual(populations * chunksPerIsland);
    expect(pool.calls.reduce((sum, call) => sum + call.items, 0)).toBe(240);
  });

  it('populations: 1 does not overlap islands because there is only one', async () => {
    const problem = problemOf(PARALLEL_ROWS, planted);
    const before = world.pools.length;
    await drain(problem, { ...base, rng: createSeededRng(7), parallel: {} });
    // One island still splits its own batch into worker chunks; that is the
    // pre-SR-13 concurrency and `populations: 1` must not add to it.
    const single = world.pools[before]!.maxInFlight;
    await drain(problem, {
      ...base,
      populations: 4,
      maxEvaluations: 240,
      rng: createSeededRng(2),
      parallel: {},
    });
    const multi = world.pools[before + 1]!.maxInFlight;
    expect(single).toBeGreaterThanOrEqual(1);
    expect(multi).toBeGreaterThan(single);
  });

  it('terminates the pool when the consumer stops early with several islands', async () => {
    const before = world.pools.length;
    const gen = searchScalars(problemOf(PARALLEL_ROWS, planted), {
      ...base,
      populations: 4,
      rng: createSeededRng(2),
      parallel: {},
    });
    await gen.next();
    await gen.next();
    expect(world.pools[before]!.terminated).toBe(0);
    await gen.return(undefined as unknown as ScalarSearchResult);
    expect(world.pools[before]!.terminated).toBe(1);
  });

  it('rejects, and terminates the pool, when an island batch fails on the workers', async () => {
    const before = world.pools.length;
    world.failExecute = true;
    try {
      await expect(
        drain(problemOf(PARALLEL_ROWS, planted), {
          ...base,
          populations: 4,
          rng: createSeededRng(2),
          parallel: {},
        })
      ).rejects.toThrow(/timed out/);
    } finally {
      world.failExecute = false;
    }
    expect(world.pools[before]!.terminated).toBe(1);
  });

  it('equals the serial run with complexityWeights', async () => {
    const problem = problemOf(PARALLEL_ROWS, planted);
    const weighted = { ...base, rng: createSeededRng(7), complexityWeights: { symbol: { x: 2 } } };
    const serial = await drain(problem, weighted);
    const parallel = await drain(problem, { ...weighted, parallel: {} });
    expectSameRun(parallel.progress, serial.progress);
    // The weights really moved a complexity: some front row no longer counts nodes.
    const weightedRows = parallel.result.front.filter(
      (row) => row.complexity !== serial.result.front.find((o) => o.item === row.item)?.complexity
    );
    expect(weightedRows.length).toBeGreaterThan(0);
  });

  it('equals the serial run with simplify', async () => {
    const problem = problemOf(PARALLEL_ROWS, planted);
    // 120 evaluations is ten generations of twelve: enough for simplify to rewrite
    // offspring, at 40% of the 300-evaluation base cost.
    const simplified = {
      ...base,
      rng: createSeededRng(7),
      simplify: 'algebraic' as const,
      maxEvaluations: 120,
    };
    const serial = await drain(problem, simplified);
    const parallel = await drain(problem, { ...simplified, parallel: {} });
    expectSameRun(parallel.progress, serial.progress);
  });

  it('starts no pool below the worker row threshold', async () => {
    const before = world.pools.length;
    const problem = problemOf(SCALAR_PARALLEL_MIN_ROWS - 1, planted);
    const serial = await drain(problem, { ...base, rng: createSeededRng(7) });
    const parallel = await drain(problem, { ...base, rng: createSeededRng(7), parallel: {} });
    expect(world.pools.length).toBe(before);
    expectSameRun(parallel.progress, serial.progress);
  });

  it('terminates the pool it started, once, when the search ends', async () => {
    const before = world.pools.length;
    await drain(problemOf(PARALLEL_ROWS, planted), {
      ...base,
      rng: createSeededRng(7),
      parallel: {},
    });
    expect(world.pools.length - before).toBe(1);
    expect(world.pools[before]!.terminated).toBe(1);
  });

  it('terminates the pool when the consumer stops early', async () => {
    const before = world.pools.length;
    const gen = searchScalars(problemOf(PARALLEL_ROWS, planted), {
      ...base,
      rng: createSeededRng(7),
      parallel: {},
    });
    await gen.next();
    await gen.next();
    expect(world.pools[before]!.terminated).toBe(0);
    await gen.return(undefined as unknown as ScalarSearchResult);
    expect(world.pools[before]!.terminated).toBe(1);
  });

  it('rejects, and terminates the pool, when a worker call fails', async () => {
    const before = world.pools.length;
    world.failExecute = true;
    try {
      await expect(
        drain(problemOf(PARALLEL_ROWS, planted), { ...base, rng: createSeededRng(7), parallel: {} })
      ).rejects.toThrow(/timed out/);
    } finally {
      world.failExecute = false;
    }
    expect(world.pools[before]!.terminated).toBe(1);
  });

  it('uses a pool it is given and leaves it running', async () => {
    const calls: unknown[] = [];
    const pool = {
      execute: async (data: unknown, _t?: unknown, timeoutMs?: unknown) => {
        calls.push(timeoutMs);
        const { runScalarBatchTask } = await import('../src/native/scalar/scalar-batch-task.js');
        return runScalarBatchTask(data as Parameters<typeof runScalarBatchTask>[0]);
      },
    } as unknown as Pick<WorkerPool, 'execute'>;
    const before = world.pools.length;
    const problem = problemOf(PARALLEL_ROWS, planted);
    const serial = await drain(problem, { ...base, rng: createSeededRng(7) });
    const parallel = await drain(problem, {
      ...base,
      rng: createSeededRng(7),
      parallel: { pool, timeoutMs: 5_000 },
    });
    expectSameRun(parallel.progress, serial.progress);
    expect(world.pools.length).toBe(before);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every((t) => t === 5_000)).toBe(true);
  });

  it('rejects a timeout of zero, which would turn the guard off', async () => {
    const before = world.pools.length;
    for (const timeoutMs of [0, -5, Number.NaN]) {
      await expect(
        drain(problemOf(PARALLEL_ROWS, planted), {
          ...base,
          rng: createSeededRng(7),
          parallel: { timeoutMs },
        })
      ).rejects.toThrow(RangeError);
    }
    expect(world.pools.length).toBe(before);
  });

  // SR-15: cancellation. The signal is checked before the initial population and
  // between generations, so a worker-backed generation in flight still completes.
  it('a signal aborted before next() starts no pool and returns cancelled', async () => {
    const before = world.pools.length;
    const gen = searchScalars(problemOf(SCALAR_PARALLEL_MIN_ROWS - 1, planted), {
      ...base,
      rng: createSeededRng(7),
      parallel: {},
      signal: AbortSignal.abort(),
    });
    const step = await gen.next();
    if (!step.done) {
      throw new Error('expected the generator to finish immediately');
    }
    expect(step.value.stopReason).toBe('cancelled');
    expect(step.value.evaluations).toBe(0);
    expect(step.value.front).toEqual([]);
    expect(world.pools.length).toBe(before);
  });

  it('terminates the pool it owns when the signal aborts after a yield', async () => {
    const before = world.pools.length;
    const controller = new AbortController();
    const gen = searchScalars(problemOf(PARALLEL_ROWS, planted), {
      ...base,
      rng: createSeededRng(7),
      parallel: {},
      signal: controller.signal,
    });
    const first = await gen.next();
    expect(first.done).toBe(false);
    controller.abort();
    const step = await gen.next();
    if (!step.done) {
      throw new Error('expected the generator to finish after the abort');
    }
    expect(step.value.stopReason).toBe('cancelled');
    expect(step.value.evaluations).toBe(first.value.evaluations);
    expect(step.value.front).toEqual(first.value.front);
    expect(world.pools[before]!.terminated).toBe(1);
  });

  it('a signal aborted during a worker-backed generation with islands ends after it', async () => {
    const before = world.pools.length;
    const controller = new AbortController();
    const gen = searchScalars(problemOf(PARALLEL_ROWS, planted), {
      ...base,
      populations: 4,
      rng: createSeededRng(2),
      parallel: {},
      signal: controller.signal,
    });
    const first = await gen.next();
    expect(first.done).toBe(false);
    controller.abort();
    const step = await gen.next();
    if (!step.done) {
      throw new Error('expected the generator to finish after the abort');
    }
    expect(step.value.stopReason).toBe('cancelled');
    expect(step.value.evaluations).toBe(first.value.evaluations);
    expect(world.pools[before]!.terminated).toBe(1);
  });

  it('earlyStop matches the serial run through the workers, bit for bit', async () => {
    const problem = problemOf(PARALLEL_ROWS, planted);
    const stopped = {
      ...base,
      rng: createSeededRng(7),
      earlyStop: { loss: 1e-10, generations: 2 },
    } as const;
    const serial = await drain(problem, stopped);
    const parallel = await drain(problem, { ...stopped, parallel: {} });
    expectSameRun(parallel.progress, serial.progress);
    expect(parallel.result.stopReason).toBe(serial.result.stopReason);
    expect(parallel.result.evaluations).toBe(serial.result.evaluations);
  });
});
