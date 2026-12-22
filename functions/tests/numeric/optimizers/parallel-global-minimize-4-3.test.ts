import { describe, it, expect, afterEach, vi } from 'vitest';
import { setDeterministic } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { globalMinimize, matrix, parallelGlobalMinimize } from '../../../src/index.js';

describe('Wave 4.3: parallelGlobalMinimize', () => {
  afterEach(() => {
    setDeterministic(false);
    vi.restoreAllMocks();
  });

  it('defaults to serial execution without requiring computePool.isReady()', async () => {
    const spy = vi.spyOn(computePool, 'multiStartMinimizeFanOut');
    const result = await parallelGlobalMinimize(
      (x) => (x[0] - 2) ** 2 + (x[1] + 1) ** 2,
      [
        [-5, 5],
        [-5, 5],
      ],
      { nHops: 8, seed: 17, maxIter: 300 }
    );
    expect(spy).not.toHaveBeenCalled();
    expect(result[0]).toBeCloseTo(2, 4);
    expect(result[1]).toBeCloseTo(-1, 4);
  });

  it('dispatches to computePool.multiStartMinimizeFanOut when workerCount > 1 and pool is ready', async () => {
    await computePool.initialize();
    const bounds: [number, number][] = [
      [-4, 4],
      [-4, 4],
    ];
    const objective = (x: number[]): number =>
      20 +
      x[0] * x[0] -
      10 * Math.cos(2 * Math.PI * x[0]) +
      x[1] * x[1] -
      10 * Math.cos(2 * Math.PI * x[1]);

    const spy = vi.spyOn(computePool, 'multiStartMinimizeFanOut');
    const serial = await parallelGlobalMinimize(objective, bounds, {
      nHops: 12,
      workerCount: 1,
      seed: 123,
      maxIter: 250,
    });
    const parallel = await parallelGlobalMinimize(objective, bounds, {
      nHops: 12,
      workerCount: 3,
      seed: 123,
      maxIter: 250,
    });

    expect(spy).toHaveBeenCalledTimes(1);
    expect(parallel).toEqual(serial);
    expect(objective(parallel)).toBeLessThan(1e-6);
  });

  it('falls back to serial in deterministic mode even with workerCount > 1', async () => {
    await computePool.initialize();
    setDeterministic(true);
    const spy = vi.spyOn(computePool, 'multiStartMinimizeFanOut');
    const result = await parallelGlobalMinimize(
      (x) => (x[0] - 1) ** 2 + (x[1] - 3) ** 2,
      [
        [-4, 4],
        [-4, 4],
      ],
      { nHops: 6, workerCount: 2, seed: 5 }
    );
    expect(spy).not.toHaveBeenCalled();
    expect(result[0]).toBeCloseTo(1, 4);
    expect(result[1]).toBeCloseTo(3, 4);
  });

  it('rejects closures capturing outer variables when workerCount > 1', async () => {
    await computePool.initialize();
    const target = 2.5;
    await expect(
      parallelGlobalMinimize((x) => (x[0] - target) ** 2, [[-5, 5]], {
        nHops: 4,
        workerCount: 2,
        seed: 7,
      })
    ).rejects.toThrow();
  });

  it('preserves matrix container output and keeps synchronous globalMinimize unchanged', async () => {
    const matBounds = matrix([
      [-3, 3],
      [-3, 3],
    ]);
    const syncRes = globalMinimize(
      (x) => (x[0] - 0.5) ** 2 + (x[1] + 0.5) ** 2,
      [
        [-3, 3],
        [-3, 3],
      ]
    );
    expect(Array.isArray(syncRes)).toBe(true);

    const asyncMatRes = await parallelGlobalMinimize(
      (x) => (x[0] - 0.5) ** 2 + (x[1] + 0.5) ** 2,
      matBounds,
      { nHops: 6, seed: 9, maxIter: 300 }
    );
    expect(asyncMatRes).toBeInstanceOf(DenseMatrix);
    if (asyncMatRes instanceof DenseMatrix) {
      const arr = asyncMatRes.toArray();
      expect(arr[0][0]).toBeCloseTo(0.5, 4);
      expect(arr[1][0]).toBeCloseTo(-0.5, 4);
    }
  });
});
