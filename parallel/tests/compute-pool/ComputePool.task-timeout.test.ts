import { describe, it, expect, afterEach } from 'vitest';
import { ComputePool } from '../../src/ComputePool.js';

/**
 * taskTimeout on ComputePool: the pool default and the per-call taskTimeout stop a hung
 * worker task, the call rejects, the hung worker is replaced, and later calls succeed.
 */
const HANG = 'x => { while (true) {} }';
const DOUBLE = '(x) => x * 2';

describe('ComputePool taskTimeout', () => {
  const pools: ComputePool[] = [];
  const make = (config: ConstructorParameters<typeof ComputePool>[0] = {}): ComputePool => {
    const pool = new ComputePool({ maxWorkers: 2, ...config });
    pools.push(pool);
    return pool;
  };

  afterEach(async () => {
    await Promise.all(pools.splice(0).map((p) => p.terminate(false)));
  });

  /** Calls exec until it resolves, up to budgetMs; the timed-out worker is replaced meanwhile. */
  async function nextCallSucceeds(pool: ComputePool, budgetMs = 5000): Promise<number[]> {
    const deadline = performance.now() + budgetMs;
    let lastError: unknown;
    while (performance.now() < deadline) {
      try {
        return await pool.exec<number[]>('mapChunk', [[1, 2], DOUBLE], { taskTimeout: 1000 });
      } catch (error) {
        lastError = error;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    }
    throw new Error('no successful call after the timeout: ' + String(lastError));
  }

  it('the pool taskTimeout stops a hung exec task, and later calls succeed', async () => {
    const pool = make({ taskTimeout: 100 });
    const started = performance.now();
    await expect(pool.exec('mapChunk', [[1], HANG])).rejects.toThrow(/timed out/i);
    expect(performance.now() - started).toBeLessThan(5000);
    await expect(nextCallSucceeds(pool)).resolves.toEqual([2, 4]);
  });

  it('a per-call taskTimeout on exec overrides a long pool default', async () => {
    const pool = make({ taskTimeout: 60_000 });
    const started = performance.now();
    await expect(pool.exec('mapChunk', [[1], HANG], { taskTimeout: 80 })).rejects.toThrow(
      /timed out/i
    );
    expect(performance.now() - started).toBeLessThan(5000);
    await expect(nextCallSucceeds(pool)).resolves.toEqual([2, 4]);
  });

  it('a timed-out worker is replaced, so no worker stays busy with the hung task', async () => {
    const pool = make({ taskTimeout: 60_000 });
    await expect(pool.exec('mapChunk', [[1], HANG], { taskTimeout: 80 })).rejects.toThrow(
      /timed out/i
    );
    await nextCallSucceeds(pool);
    const deadline = performance.now() + 5000;
    while (pool.stats().busyWorkers > 0 && performance.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    expect(pool.stats().busyWorkers).toBe(0);
  });

  it('a per-call taskTimeout reaches the chunk tasks of map', async () => {
    const pool = make({ taskTimeout: 60_000 });
    await pool.initialize();
    const started = performance.now();
    await expect(
      pool.map(
        [1, 2, 3, 4],
        () => {
          for (;;) {
            /* hang */
          }
        },
        { forceParallel: true, taskTimeout: 100 }
      )
    ).rejects.toThrow(/timed out/i);
    expect(performance.now() - started).toBeLessThan(5000);
    await expect(nextCallSucceeds(pool)).resolves.toEqual([2, 4]);
  });

  it('a per-call taskTimeout reaches applyKernel', async () => {
    const pool = make({ taskTimeout: 60_000, thresholdElements: 1 });
    await pool.initialize();
    const data = new Float64Array(64).fill(1);
    const started = performance.now();
    await expect(
      pool.applyKernel(data, '(x) => { while (true) {} }', { taskTimeout: 100 })
    ).rejects.toThrow(/timed out/i);
    expect(performance.now() - started).toBeLessThan(5000);
    await expect(nextCallSucceeds(pool)).resolves.toEqual([2, 4]);
  });

  it('a per-call taskTimeout reaches sum', async () => {
    const pool = make({ taskTimeout: 60_000 });
    await pool.initialize();
    const data = new Float64Array(4_000_000).fill(1);
    await expect(pool.sum(data, { forceParallel: true, taskTimeout: 1 })).rejects.toThrow(
      /timed out/i
    );
    // The timed-out workers are replaced within the cleanup window; poll until a call lands.
    const deadline = performance.now() + 5000;
    let ok: number | undefined;
    while (ok === undefined && performance.now() < deadline) {
      try {
        ok = (await pool.sum(new Float64Array([1, 2, 3]), { forceParallel: true })).result;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    }
    expect(ok).toBe(6);
  });
});
