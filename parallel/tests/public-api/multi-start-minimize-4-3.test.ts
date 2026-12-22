import { describe, it, expect, afterAll } from 'vitest';
import { ComputePool, DEFAULT_THRESHOLD_BY_OP } from '../../src/index.js';
import { multiStartNelderMeadChunk } from '../../src/workerpool/chunks/generic.js';

describe('Wave 4.3: multiStartNelderMeadChunk and ComputePool.multiStartMinimizeFanOut', () => {
  const pool = new ComputePool({ maxWorkers: 2 });

  afterAll(async () => {
    await pool.terminate();
  });

  it('registers caller-opt-in posture for multiStartNelderMeadChunk in DEFAULT_THRESHOLD_BY_OP', () => {
    expect(DEFAULT_THRESHOLD_BY_OP.multiStartNelderMeadChunk).toBe('never');
  });

  it('multiStartNelderMeadChunk finds the global minimizer across starts', () => {
    const fnSource = '(x) => (x[0] - 1.5) * (x[0] - 1.5) + (x[1] + 2.25) * (x[1] + 2.25)';
    const starts = [
      [-4, 4],
      [0, 0],
      [5, -5],
    ];
    const res = multiStartNelderMeadChunk(fnSource, starts, 1e-10, 500, 0.25);
    expect(res.bestX[0]).toBeCloseTo(1.5, 6);
    expect(res.bestX[1]).toBeCloseTo(-2.25, 6);
    expect(res.bestF).toBeLessThan(1e-12);
  });

  it('multiStartMinimizeFanOut distributes starts across workers and agrees with chunk execution', async () => {
    await pool.initialize();
    const fnSource =
      '(x) => 20 + x[0] * x[0] - 10 * Math.cos(2 * Math.PI * x[0]) + x[1] * x[1] - 10 * Math.cos(2 * Math.PI * x[1])';
    const starts = [
      [-3.1, 2.7],
      [2.2, -1.9],
      [0.15, -0.12],
      [-1.4, -2.5],
      [1.8, 3.2],
      [-0.08, 0.09],
    ];
    const serial = multiStartNelderMeadChunk(fnSource, starts, 1e-8, 300, 0.1);
    const parallel = await pool.multiStartMinimizeFanOut(fnSource, starts, 2, {
      tol: 1e-8,
      maxIter: 300,
      step: 0.1,
    });
    expect(parallel.bestF).toBe(serial.bestF);
    expect(parallel.bestX).toEqual(serial.bestX);
    expect(parallel.bestF).toBeLessThan(1e-8);
  });

  it('multiStartMinimizeFanOut handles empty starts safely', async () => {
    const res = await pool.multiStartMinimizeFanOut('(x) => x[0] * x[0]', [], 2, {
      tol: 1e-8,
      maxIter: 100,
      step: 0.1,
    });
    expect(res.bestX).toEqual([]);
    expect(res.bestF).toBe(Number.POSITIVE_INFINITY);
  });
});
