/**
 * scipy.ndimage rows of #1672 and #1673 against SciPy 1.18.1 (`ndimage-ref.py`).
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as api from '../../../src/image/index.js';
import { type RefCase, expectClose, runCases } from './close-to.js';

const ref = JSON.parse(readFileSync(new URL('./ndimage-ref.json', import.meta.url), 'utf8')) as {
  cases: RefCase[];
  callbacks: {
    A: number[][];
    V: number[];
    C: number[][][];
    footprint: number[][];
    genericFilter: Record<string, number[][]>;
    genericFilterFootprint: number[][];
    genericFilter1d: Record<string, number[][]>;
    genericLaplace: number[][];
    genericGradientMagnitude: number[][][];
    vectorizedFilter: Record<string, number[][]>;
    vectorizedFilterMean: number[][];
  };
};
const { callbacks: cb } = ref;
const modes = ['reflect', 'constant', 'nearest', 'mirror', 'wrap'] as const;

describe('scipy.ndimage recorded calls', () => {
  for (const fn of new Set(ref.cases.map((c) => c.fn))) {
    it(fn, () => {
      runCases(
        ref.cases.filter((c) => c.fn === fn),
        api,
        1e-12
      );
    });
  }
});

describe('scipy.ndimage filters with callbacks', () => {
  it('genericFilter (1672-41)', () => {
    const f = (w: number[]): number => w[0]! + 2 * w[w.length - 1]! - Math.max(...w);
    for (const mode of modes) {
      const got = api.genericFilter(cb.A, f, { size: [3, 2], mode, cval: 1, origin: [1, 0] });
      expectClose(got, cb.genericFilter[mode], 1e-12, mode);
    }
    const g = (w: number[]): number => w[0]! - w[2]! * w[4]!;
    const got = api.genericFilter(cb.A, g, { footprint: cb.footprint });
    expectClose(got, cb.genericFilterFootprint, 1e-12);
  });

  it('genericFilter1d (1672-42)', () => {
    const line = (p: number[], n: number): number[] =>
      Array.from({ length: n }, (_, i) => p[i]! + 2 * p[i + 2]! - p[i + 3]!);
    for (const mode of modes) {
      const got = api.genericFilter1d(cb.A, line, 4, { axis: 0, mode, cval: 1, origin: 1 });
      expectClose(got, cb.genericFilter1d[mode], 1e-12, mode);
    }
  });

  it('genericLaplace and genericGradientMagnitude (1672-44, 1672-43)', () => {
    const lap = api.genericLaplace(
      cb.A,
      (im, axis, o) => api.correlate1d(im, [1, -2.5, 1], { axis, ...o }),
      { mode: 'wrap' }
    );
    expectClose(lap, cb.genericLaplace, 1e-12);
    const mag = api.genericGradientMagnitude(cb.C, (im, axis, o) => api.sobel(im, { axis, ...o }), {
      mode: 'nearest',
    });
    expectClose(mag, cb.genericGradientMagnitude, 1e-12);
  });

  it('vectorizedFilter (1673-79)', () => {
    const max = (w: number[][]): number[] => w.map((s) => Math.max(...s));
    for (const mode of [...modes, 'valid'] as const) {
      const o = mode === 'valid' ? { mode } : { mode, cval: 0.5 };
      const got = api.vectorizedFilter(cb.A, max, { size: 3, ...o });
      expectClose(got, cb.vectorizedFilter[mode], 1e-12, mode);
    }
    const mean = (w: number[][]): number[] => w.map((s) => s.reduce((a, b) => a + b, 0) / s.length);
    const o = { footprint: cb.footprint, origin: [0, 1] };
    expectClose(api.vectorizedFilter(cb.A, mean, o), cb.vectorizedFilterMean, 1e-12);
    // The batch size changes the calls of the callback and never the result.
    const sizes: number[] = [];
    const counted = (w: number[][]): number[] => (sizes.push(w.length), mean(w));
    expectClose(
      api.vectorizedFilter(cb.A, counted, { ...o, batchSize: 5 }),
      cb.vectorizedFilterMean,
      1e-12
    );
    expect(Math.max(...sizes)).toBeLessThanOrEqual(5);
  });
});

describe('scipy.ndimage edge cases', () => {
  const nan = [1, NaN, 3, 4, 5];

  it('keeps the shape of empty input', () => {
    expect(api.correlate1d([], [1, 2])).toEqual([]);
    expect(api.uniformFilter1d([], 3)).toEqual([]);
    expect(api.ndLaplace([])).toEqual([]);
    expect(api.rankFilter([], 0, { size: 3 })).toEqual([]);
  });

  it('spreads NaN and Infinity only inside the window', () => {
    expect(api.correlate1d(nan, [1, 1, 1])).toEqual([NaN, NaN, NaN, 12, 14]);
    expect(api.ndLaplace([0, 0, Infinity, 0, 0, 0])).toEqual([
      0,
      Infinity,
      -Infinity,
      Infinity,
      0,
      0,
    ]);
  });

  it('gives NaN, or 0 for a sum, for an absent label', () => {
    expect(api.labeledMean([1, 2], [1, 1], 7)).toBeNaN();
    expect(api.labeledSum([1, 2], [1, 1], 7)).toBe(0);
  });

  it('rejects wrong types and ranges', () => {
    const bad = 'x' as never;
    expect(() => api.correlate1d(bad, [1])).toThrow(TypeError);
    expect(() => api.correlate1d([1, 2], [])).toThrow(RangeError);
    expect(() => api.correlate1d([1, 2], [1], { axis: 1 })).toThrow(RangeError);
    expect(() => api.uniformFilter1d([1, 2], 0)).toThrow(RangeError);
    expect(() => api.uniformFilter1d([1, 2, 3], 3, { origin: 2 })).toThrow(RangeError);
    expect(() => api.rankFilter([1, 2, 3], 3, { size: 3 })).toThrow(RangeError);
    expect(() => api.percentileFilter([1, 2, 3], 101, { size: 3 })).toThrow(RangeError);
    expect(() => api.genericFilter([1, 2], 3 as never, { size: 3 })).toThrow(TypeError);
    expect(() => api.labeledSum([1, 2], [1, 1, 1], 1)).toThrow(RangeError);
    expect(() => api.whiteTophat([1, 2], {})).toThrow();
  });
});
