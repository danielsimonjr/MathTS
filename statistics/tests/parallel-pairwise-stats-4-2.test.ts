import { describe, it, expect, afterAll } from 'vitest';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { kendallTau, parallelKendallTau, parallelTheilSen } from '../src/index.js';
import { theilSen } from '../src/analysis.js';

function makeData(n: number): { x: number[]; y: number[] } {
  const x: number[] = new Array(n);
  const y: number[] = new Array(n);
  let s = 424242;
  const next = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < n; i++) {
    // Include ties in both x and y to verify duplicate-x skipping and tie-pair counts.
    x[i] = Math.floor(next() * 40);
    y[i] = -2.25 * x[i] + 10 + Math.floor(next() * 15);
  }
  return { x, y };
}

describe('Wave 4.2: parallelKendallTau and parallelTheilSen', () => {
  afterAll(async () => {
    await computePool.terminate();
  });

  it('parallelKendallTau matches synchronous kendallTau bit-for-bit across sequential and worker paths', async () => {
    const { x, y } = makeData(160);
    const ref = kendallTau(x, y);
    const seq = await parallelKendallTau(x, y, { forceSequential: true });
    const par = await parallelKendallTau(x, y, { forceParallel: true });
    const f64 = await parallelKendallTau(Float64Array.from(x), Float64Array.from(y), {
      forceParallel: true,
    });
    expect(Object.is(seq, ref)).toBe(true);
    expect(Object.is(par, ref)).toBe(true);
    expect(Object.is(f64, ref)).toBe(true);
  });

  it('parallelKendallTau matches synchronous kendallTau on edge cases and errors', async () => {
    await expect(parallelKendallTau([1, 2], [1])).rejects.toThrow(/equal length/);
    expect(Number.isNaN(await parallelKendallTau([1], [1]))).toBe(true);
    expect(Number.isNaN(await parallelKendallTau([1, NaN, 3], [1, 2, 3]))).toBe(true);
    expect(Number.isNaN(await parallelKendallTau([5, 5, 5], [1, 2, 3]))).toBe(true);
    expect(await parallelKendallTau([1, 2, 3, 4, 5], [2, 1, 4, 3, 5])).toBeCloseTo(0.6, 15);
  });

  it('parallelTheilSen matches synchronous theilSen bit-for-bit across sequential and worker paths', async () => {
    const { x, y } = makeData(160);
    const ref = theilSen(x, y);
    const seq = await parallelTheilSen(x, y, { forceSequential: true });
    const par = await parallelTheilSen(x, y, { forceParallel: true });
    const f64 = await parallelTheilSen(Float64Array.from(x), Float64Array.from(y), {
      forceParallel: true,
    });
    expect(Object.is(seq.slope, ref.slope)).toBe(true);
    expect(Object.is(seq.intercept, ref.intercept)).toBe(true);
    expect(Object.is(par.slope, ref.slope)).toBe(true);
    expect(Object.is(par.intercept, ref.intercept)).toBe(true);
    expect(Object.is(f64.slope, ref.slope)).toBe(true);
    expect(Object.is(f64.intercept, ref.intercept)).toBe(true);
  });

  it('parallelTheilSen matches synchronous theilSen on edge cases and errors', async () => {
    await expect(parallelTheilSen([1, 2], [1])).rejects.toThrow(/same length/);
    await expect(parallelTheilSen([1], [2])).rejects.toThrow(/at least 2/);
    await expect(parallelTheilSen([3, 3, 3], [1, 2, 3])).rejects.toThrow(/all x values are equal/);
    const nanRes = await parallelTheilSen([1, NaN, 3], [1, 2, 3]);
    expect(Number.isNaN(nanRes.slope)).toBe(true);
    expect(Number.isNaN(nanRes.intercept)).toBe(true);
    // Exact linear input with even number of slopes
    const exact = await parallelTheilSen([0, 1, 2, 3], [5, 8, 11, 14]);
    expect(exact.slope).toBe(3);
    expect(exact.intercept).toBe(5);
  });
});
