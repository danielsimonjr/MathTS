/**
 * MATLAB `rjtest`, `mmdtest` and `knntest` against `oracle-values/two-sample-tests-ref.json`:
 * statistics from their definitions, and complete enumerations of the permutation laws.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { knntest, mmdtest, rjtest, type KnntestDistance } from '../../../src/analysis.js';
import { relClose } from '../compare.js';

const reference = JSON.parse(
  readFileSync(new URL('../oracle-values/two-sample-tests-ref.json', import.meta.url), 'utf8')
) as {
  rjtest: { x: number[]; statistic: number; p: number; critical: [number, number][] }[];
  mmdtest: {
    X: number[][];
    Y: number[][];
    categorical: number[];
    kernelScale: number | null;
    scale: number;
    statistic: number;
    p: number;
  }[];
  knntest: {
    X: number[][];
    Y: number[][];
    k: number;
    distance: KnntestDistance;
    statistic: number;
    expected: number;
    deviation: number;
    normalP: number;
    p: number;
  }[];
};

/** A simulated share of `n` draws is within 4.5 standard errors of `p`. */
const shareLimit = (p: number, n: number): number => 4.5 * Math.sqrt((p * (1 - p)) / n) + 2 / n;

describe('rjtest', () => {
  it.each(reference.rjtest)('agrees with SciPy and a simulation, case %#', (ref) => {
    const result = rjtest(ref.x);
    relClose(result.statistic, ref.statistic, 1e-12, 'statistic');
    // Both the table and the reference are simulations; the sizes between two rows interpolate.
    const p = Math.min(0.99, Math.max(0.001, ref.p));
    relClose(result.pValue, p, 0.05, 'p-value', 1.5e-3);
    for (const [alpha, critical] of ref.critical) {
      const at = rjtest(ref.x, { alpha });
      relClose(1 - at.criticalValue, 1 - critical, 0.03, `critical value ${alpha}`);
      expect(at.h).toBe(at.statistic < at.criticalValue);
    }
  });

  it('simulates with mctol', () => {
    const [{ x, p, critical }] = reference.rjtest;
    const result = rjtest(x, { mctol: 0.01, seed: 3 });
    expect(Math.abs(result.pValue - p)).toBeLessThan(0.045);
    relClose(1 - result.criticalValue, 1 - critical[1][1], 0.12, 'critical value');
    expect(rjtest(x, { mctol: 0.01, seed: 3 })).toEqual(result);
  });

  it('does not depend on the location and scale, and leaves NaN out', () => {
    const [{ x, statistic }] = reference.rjtest;
    const moved = [NaN, ...x.map((v) => 100 - 7 * v)];
    // A change of sign keeps the statistic, because the scores are symmetric.
    relClose(rjtest(moved).statistic, statistic, 1e-12, 'statistic');
  });

  it('checks its arguments', () => {
    expect(() => rjtest([1, 2])).toThrow(RangeError);
    expect(() => rjtest([1, 1, 1, 1])).toThrow(RangeError);
    expect(() => rjtest([1, 2, Infinity])).toThrow(RangeError);
    expect(() => rjtest([1, 2, 4], { alpha: 0 })).toThrow(RangeError);
    expect(() => rjtest([1, 2, 4], { alpha: 1e-4 })).toThrow(/mctol/);
  });
});

describe('mmdtest', () => {
  it.each(reference.mmdtest)('agrees with the enumeration of all splits, case %#', (ref) => {
    const result = mmdtest(ref.X, ref.Y, {
      seed: 5,
      numPermutations: 6000,
      categoricalVariables: ref.categorical,
      ...(ref.kernelScale === null ? {} : { kernelScale: ref.kernelScale }),
    });
    relClose(result.kernelScale, ref.scale, 1e-13, 'scale');
    relClose(result.statistic, ref.statistic, 1e-12, 'statistic');
    expect(Math.abs(result.pValue - ref.p)).toBeLessThan(shareLimit(ref.p, 6000));
    expect(result.h).toBe(result.pValue <= 0.05);
  });

  it('checks its arguments', () => {
    const X = [[1], [2], [3]];
    expect(() =>
      mmdtest(X, [
        [1, 2],
        [2, 3],
      ])
    ).toThrow(RangeError);
    expect(() => mmdtest(X, [[1]])).toThrow(RangeError);
    expect(() => mmdtest(X, X, { kernelScale: 0 })).toThrow(RangeError);
    expect(() => mmdtest(X, X, { categoricalVariables: [1] })).toThrow(RangeError);
    expect(() => mmdtest(X, X, { numPermutations: 0 })).toThrow(RangeError);
    // Equal samples: the statistic is 0 and no split is below it.
    expect(mmdtest(X, X, { seed: 1, numPermutations: 50 })).toMatchObject({ h: false, pValue: 1 });
  });
});

describe('knntest', () => {
  it.each(reference.knntest)('agrees with the enumeration of all splits, case %#', (ref) => {
    const options = { numNeighbors: ref.k, distance: ref.distance };
    const result = knntest(ref.X, ref.Y, options);
    relClose(result.statistic, ref.statistic, 1e-14, 'statistic');
    relClose(result.expected, ref.expected, 1e-12, 'expected');
    relClose(result.standardDeviation, ref.deviation, 1e-11, 'deviation');
    relClose(result.pValue, ref.normalP, 1e-10, 'normal p-value');
    const permuted = knntest(ref.X, ref.Y, { ...options, numPermutations: 6000, seed: 5 });
    expect(Math.abs(permuted.pValue - ref.p)).toBeLessThan(shareLimit(ref.p, 6000));
  });

  it('takes labels', () => {
    // Two labels that separate the samples: every neighbor has the same label.
    const X = [[0], [0], [0]];
    const Y = [[1], [1], [1]];
    const result = knntest(X, Y, { numNeighbors: 2, categoricalVariables: [0] });
    expect(result.statistic).toBe(1);
    // For a mixture the default is Goodall's distance: a rare common label is nearer.
    const mixed = knntest(
      [
        [0, 1],
        [0, 1.1],
      ],
      [
        [1, 1.02],
        [1, 1.05],
        [1, 1.07],
      ],
      {
        numNeighbors: 1,
        categoricalVariables: [0],
      }
    );
    expect(mixed.statistic).toBe(1);
    expect(() => knntest(X, Y, { categoricalVariables: [0], distance: 'euclidean' })).toThrow(
      RangeError
    );
  });

  it('checks its arguments', () => {
    const X = [[1], [2], [3]];
    expect(() => knntest(X, X, { numNeighbors: 6 })).toThrow(RangeError);
    expect(() => knntest(X, [[1]])).toThrow(RangeError);
    expect(() => knntest(X, X, { distance: 'cosine' as KnntestDistance })).toThrow(TypeError);
    // With all other rows as neighbors the statistic does not depend on the split.
    expect(knntest(X, X, { numNeighbors: 5 }).pValue).toBe(1);
  });
});
