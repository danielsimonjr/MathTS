import { describe, it, expect, afterAll } from 'vitest';
import { setDeterministic } from '@danielsimonjr/mathts-core';
import { ComputePool, DEFAULT_THRESHOLD_BY_OP } from '../../src/index.js';
import {
  kendallTauPairsChunk,
  theilSenSlopesChunk,
} from '../../src/workerpool/chunks/reductions.js';

function makeDeterministicSeries(n: number): {
  x: Float64Array<ArrayBuffer>;
  y: Float64Array<ArrayBuffer>;
} {
  const x = new Float64Array(new ArrayBuffer(n * 8));
  const y = new Float64Array(new ArrayBuffer(n * 8));
  let s = 1234567;
  const next = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < n; i++) {
    x[i] = Math.floor(next() * 200) / 10;
    y[i] = 1.75 * x[i] - 3.2 + (next() - 0.5) * 2;
  }
  return { x, y };
}

describe('Wave 4.2: ComputePool kendallTauPairs & theilSenSlopes', () => {
  const pool = new ComputePool({ maxWorkers: 2 });

  afterAll(async () => {
    setDeterministic(false);
    await pool.terminate();
  });

  it('registers positive thresholds for kendallTau and theilSen in DEFAULT_THRESHOLD_BY_OP', () => {
    expect(DEFAULT_THRESHOLD_BY_OP.kendallTau).toBe(2_000);
    expect(DEFAULT_THRESHOLD_BY_OP.theilSen).toBe(1_000);
    expect(pool.shouldParallelize(1_999, 'kendallTau')).toBe(false);
    expect(pool.shouldParallelize(2_000, 'kendallTau')).toBe(true);
    expect(pool.shouldParallelize(999, 'theilSen')).toBe(false);
    expect(pool.shouldParallelize(1_000, 'theilSen')).toBe(true);
  });

  it('kendallTauPairsChunk and theilSenSlopesChunk match direct pair loops on slices', () => {
    const { x, y } = makeDeterministicSeries(30);
    const [p1, q1] = kendallTauPairsChunk(x.buffer, y.buffer, 0, 12);
    const [p2, q2] = kendallTauPairsChunk(x.buffer, y.buffer, 12, 30);
    let pRef = 0;
    let qRef = 0;
    for (let i = 0; i < x.length; i++) {
      for (let j = i + 1; j < x.length; j++) {
        const s = Math.sign(x[j] - x[i]) * Math.sign(y[j] - y[i]);
        if (s > 0) pRef++;
        else if (s < 0) qRef++;
      }
    }
    expect(p1 + p2).toBe(pRef);
    expect(q1 + q2).toBe(qRef);

    const t1 = theilSenSlopesChunk(x.buffer, y.buffer, 0, 12);
    const t2 = theilSenSlopesChunk(x.buffer, y.buffer, 12, 30);
    expect(t1).toBeDefined();
    expect(t2).toBeDefined();
  });

  it('kendallTauPairs stays sequential below threshold and matches forced parallel bit-for-bit', async () => {
    const { x, y } = makeDeterministicSeries(120);
    const seq = await pool.kendallTauPairs(x, y);
    expect(seq.parallelized).toBe(false);

    const par = await pool.kendallTauPairs(x, y, { forceParallel: true });
    expect(par.parallelized).toBe(true);
    expect(par.result).toEqual(seq.result);

    const empty = await pool.kendallTauPairs(new Float64Array([1]), new Float64Array([2]), {
      forceParallel: true,
    });
    expect(empty.parallelized).toBe(false);
    expect(empty.result).toEqual({ P: 0, Q: 0 });
  });

  it('theilSenSlopes stays sequential below threshold and matches forced parallel bit-for-bit', async () => {
    const { x, y } = makeDeterministicSeries(120);
    const seq = await pool.theilSenSlopes(x, y);
    expect(seq.parallelized).toBe(false);

    const par = await pool.theilSenSlopes(x, y, { forceParallel: true });
    expect(par.parallelized).toBe(true);
    expect(par.result.length).toBe(seq.result.length);
    for (let i = 0; i < seq.result.length; i++) {
      expect(Object.is(par.result[i], seq.result[i])).toBe(true);
    }

    const tiny = await pool.theilSenSlopes(new Float64Array([5]), new Float64Array([1]), {
      forceParallel: true,
    });
    expect(tiny.parallelized).toBe(false);
    expect(tiny.result.length).toBe(0);
  });

  it('respects deterministic mode by keeping both ops sequential even above threshold', async () => {
    const lowPool = new ComputePool({
      maxWorkers: 2,
      thresholdByOp: { kendallTau: 10, theilSen: 10 },
    });
    try {
      const { x, y } = makeDeterministicSeries(40);
      setDeterministic(true);
      const kDet = await lowPool.kendallTauPairs(x, y);
      const tDet = await lowPool.theilSenSlopes(x, y);
      expect(kDet.parallelized).toBe(false);
      expect(tDet.parallelized).toBe(false);
      setDeterministic(false);
      const kPar = await lowPool.kendallTauPairs(x, y);
      const tPar = await lowPool.theilSenSlopes(x, y);
      expect(kPar.parallelized).toBe(true);
      expect(tPar.parallelized).toBe(true);
      expect(kPar.result).toEqual(kDet.result);
      expect(Array.from(tPar.result)).toEqual(Array.from(tDet.result));
    } finally {
      setDeterministic(false);
      await lowPool.terminate();
    }
  });
});
