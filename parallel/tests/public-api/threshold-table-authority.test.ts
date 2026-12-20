import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { ComputePool, DEFAULT_THRESHOLD_BY_OP } from '../../src/index.js';
import type { DeprecatedThresholdOp, OpName } from '../../src/index.js';

/**
 * Every key of DEFAULT_THRESHOLD_BY_OP is read by the code that decides whether the op runs on
 * the workers, or it is a deprecated key that no function reads (DeprecatedThresholdOp).
 */
describe('DEFAULT_THRESHOLD_BY_OP entries are read or deprecated', () => {
  const deprecated: DeprecatedThresholdOp[] = [
    'erfc',
    'besselJ',
    'normalCDF',
    'spectrogram',
    'fft2d',
    'matrixPower',
    'characteristicPolynomial',
  ];

  it('parallelConv and distanceMatrix have numeric entries', () => {
    expect(DEFAULT_THRESHOLD_BY_OP.parallelConv).toBe(65_536);
    expect(DEFAULT_THRESHOLD_BY_OP.distanceMatrix).toBe(50_000);
  });

  it('shouldParallelize(2 * paddedLength, parallelConv) turns on at a padded length of 32,768', () => {
    const pool = new ComputePool();
    expect(pool.shouldParallelize(2 * 16_384, 'parallelConv')).toBe(false);
    expect(pool.shouldParallelize(2 * 32_768, 'parallelConv')).toBe(true);
    const never = new ComputePool({ thresholdByOp: { parallelConv: 'never' } });
    expect(never.shouldParallelize(2 * 1_048_576, 'parallelConv')).toBe(false);
  });

  describe('distanceMatrix', () => {
    let pool: ComputePool;
    // 240 points x 2 coordinates: n * n = 57,600 >= 50,000.
    const n = 240;
    const points = new Float64Array(n * 2).map((_, i) => (i * 7) % 101);

    beforeAll(async () => {
      pool = new ComputePool({ maxWorkers: 2 });
    });
    afterAll(async () => {
      await pool.terminate();
    });

    it('stays sequential while the pool is not running, even above the entry', async () => {
      const r = await pool.distanceMatrix(points, n, 2);
      expect(r.parallelized).toBe(false);
      expect(pool.isReady()).toBe(false);
    });

    it('runs on the workers when the pool runs and n * n reaches its entry', async () => {
      await pool.initialize();
      const r = await pool.distanceMatrix(points, n, 2);
      expect(r.parallelized).toBe(true);
      expect(r.result[1]).toBeCloseTo(Math.hypot(points[0] - points[2], points[1] - points[3]), 12);
    });

    it('stays sequential below its entry', async () => {
      const small = 100; // 10,000 distances
      const r = await pool.distanceMatrix(points.subarray(0, small * 2), small, 2);
      expect(r.parallelized).toBe(false);
    });

    it('reads its own entry: never keeps a large matrix sequential, and the global threshold does not govern it', async () => {
      const never = new ComputePool({ maxWorkers: 2, thresholdByOp: { distanceMatrix: 'never' } });
      await never.initialize();
      expect((await never.distanceMatrix(points, n, 2)).parallelized).toBe(false);
      await never.terminate();

      const low = new ComputePool({
        maxWorkers: 2,
        thresholdByOp: { distanceMatrix: 1_000 },
      });
      await low.initialize();
      const small = 100;
      expect((await low.distanceMatrix(points.subarray(0, small * 2), small, 2)).parallelized).toBe(
        true
      );
      await low.terminate();
    });

    it('forceSequential and forceParallel override the entry', async () => {
      expect(
        (await pool.distanceMatrix(points, n, 2, { forceSequential: true })).parallelized
      ).toBe(false);
      const idle = new ComputePool({ maxWorkers: 2 });
      const forced = await idle.distanceMatrix(points, n, 2, { forceParallel: true });
      expect(forced.parallelized).toBe(true);
      await idle.terminate();
    });
  });

  it('lists the deprecated keys, which stay accepted in thresholdByOp', () => {
    const keys = Object.keys(DEFAULT_THRESHOLD_BY_OP) as OpName[];
    for (const key of deprecated) expect(keys).toContain(key);
    const pool = new ComputePool({ thresholdByOp: { erfc: 5, fft2d: 'always' } });
    expect(pool.getConfig().thresholdByOp?.erfc).toBe(5);
  });
});
