import { describe, expect, it } from 'vitest';
import * as F from '@danielsimonjr/mathts-functions';
import {
  harrellDavisQuantile,
  quantileOfSorted,
  quantileOfUnsorted,
  quantilePlan,
  NUMBER_ARITH,
} from '../../src/quantile-numpy-methods.js';

describe('#1683 native statistics kernel branch coverage', () => {
  it('covers quantile-numpy-methods harrell-davis and round_* branches', () => {
    const sorted = [1, 2, 4, 8, 16];
    expect(harrellDavisQuantile(sorted, 0)).toBe(1);
    expect(harrellDavisQuantile(sorted, 1)).toBe(16);
    expect(harrellDavisQuantile([42], 0.5)).toBe(42);
    expect(Number.isNaN(harrellDavisQuantile(sorted, NaN))).toBe(true);
    expect(() => harrellDavisQuantile([], 0.5)).toThrow();
    expect(() => harrellDavisQuantile(sorted, -0.1)).toThrow();
    expect(() => harrellDavisQuantile(sorted, 1.1)).toThrow();

    expect(quantileOfSorted(sorted, 0.5, 'harrell-davis')).toBeGreaterThan(2);
    expect(
      quantileOfUnsorted(new Float64Array([16, 2, 8, 1, 4]), 0.5, 'harrell-davis')
    ).toBeCloseTo(quantileOfSorted(sorted, 0.5, 'harrell-davis'), 12);
    expect(Number.isNaN(quantileOfSorted(sorted, NaN, 'harrell-davis'))).toBe(true);
    expect(Number.isNaN(quantileOfUnsorted(new Float64Array(sorted), NaN, 'harrell-davis'))).toBe(
      true
    );

    // round_outward / round_inward / round_nearest on p < 0.5, p === 0.5, p > 0.5, exact integer hits
    for (const method of ['round_outward', 'round_inward', 'round_nearest'] as const) {
      for (const p of [0, 0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 0.9, 1.0]) {
        const plan = quantilePlan(method, 10, p, NUMBER_ARITH);
        expect(plan.leftIdx).toBeGreaterThanOrEqual(0);
        expect(plan.leftIdx).toBeLessThan(10);
      }
    }
    expect(
      F.quantileSeq([10, 2, 8, 4, 6], [0.25, 0.5, 0.75], { method: 'harrell-davis' })
    ).toHaveLength(3);
  });

  it('covers rankdata, skewness, kurtosis branches and error paths', () => {
    const x = [10, 20, 20, 30, 5];
    for (const m of ['average', 'min', 'max', 'dense', 'ordinal'] as const) {
      expect(F.rankdata(x, m)).toHaveLength(5);
      expect(F.rankdata(x, { method: m })).toHaveLength(5);
    }
    const mat = F.matrix(x);
    expect(F.rankdata(mat, 'dense').valueOf()).toEqual([2, 3, 3, 4, 1]);
    expect(F.rankdata([1, NaN, 2], { nanPolicy: 'propagate' })).toEqual([NaN, NaN, NaN]);
    expect(F.rankdata([1, NaN, 2], { nanPolicy: 'omit' })).toEqual([1, NaN, 2]);
    expect(F.rankdata([NaN, NaN], { nanPolicy: 'omit' })).toEqual([NaN, NaN]);
    expect(() => F.rankdata([1, NaN, 2], { nanPolicy: 'raise' })).toThrow(RangeError);
    expect(() => Reflect.apply(F.rankdata, undefined, [x, 'bogus'])).toThrow(TypeError);
    expect(() => Reflect.apply(F.rankdata, undefined, [x, { bogus: 1 }])).toThrow(TypeError);
    expect(() => Reflect.apply(F.rankdata, undefined, [x, { nanPolicy: 'bad' }])).toThrow(
      TypeError
    );

    // skewness / kurtosis nanPolicy, skipNaN, and strict options validation
    expect(F.skewness([1, NaN, 2, 3, 10], { skipNaN: true })).toBeGreaterThan(0);
    expect(F.skewness([1, NaN, 2, 3, 10], { nanPolicy: 'omit' })).toBeGreaterThan(0);
    expect(Number.isNaN(F.skewness([1, NaN, 2, 3, 10]))).toBe(true);
    expect(() => F.skewness([1, NaN, 2, 3, 10], { nanPolicy: 'raise' })).toThrow(RangeError);
    expect(() => Reflect.apply(F.skewness, undefined, [x, { bogus: 1 }])).toThrow(TypeError);
    expect(() => Reflect.apply(F.skewness, undefined, [x, false])).toThrow(TypeError);
    expect(() => Reflect.apply(F.skewness, undefined, [x, { nanPolicy: 'bad' }])).toThrow(
      TypeError
    );

    expect(F.kurtosis([1, NaN, 2, 3, 10], { skipNaN: true, fisher: false })).toBeGreaterThan(0);
    expect(F.kurtosis([1, NaN, 2, 3, 10], { nanPolicy: 'omit' })).toBeDefined();
    expect(Number.isNaN(F.kurtosis([1, NaN, 2, 3, 10]))).toBe(true);
    expect(() => F.kurtosis([1, NaN, 2, 3, 10], { nanPolicy: 'raise' })).toThrow(RangeError);
    expect(() => Reflect.apply(F.kurtosis, undefined, [x, { bogus: 1 }])).toThrow(TypeError);
    expect(() => Reflect.apply(F.kurtosis, undefined, [x, false])).toThrow(TypeError);
    expect(() => Reflect.apply(F.kurtosis, undefined, [x, { nanPolicy: 'bad' }])).toThrow(
      TypeError
    );
  });

  it('covers iqr, zscore, trimmedMean, and histogram new option branches', () => {
    const x = [1, 2, 3, 4, 10, 11];
    expect(F.iqr(x, { rng: [20, 80], scale: 'raw', method: 'hazen' })).toBeGreaterThan(0);
    expect(F.iqr(x, { scale: 'normal' })).toBeGreaterThan(0);
    expect(F.iqr(x, { scale: 2 })).toBeCloseTo(F.iqr(x) / 2, 12);
    expect(Number.isNaN(F.iqr([1, NaN, 3, 4], { nanPolicy: 'propagate' }))).toBe(true);
    expect(F.iqr([1, NaN, 3, 4], { nanPolicy: 'omit' })).toBeGreaterThan(0);
    expect(() => F.iqr([1, NaN, 3, 4], { nanPolicy: 'raise' })).toThrow(RangeError);
    expect(() => Reflect.apply(F.iqr, undefined, [x, { rng: [80, 20] }])).toThrow(RangeError);
    expect(() => Reflect.apply(F.iqr, undefined, [x, { scale: -1 }])).toThrow(TypeError);
    expect(() => Reflect.apply(F.iqr, undefined, [x, { bogus: 1 }])).toThrow(TypeError);
    expect(() =>
      Reflect.apply(F.iqr, undefined, [x, { method: 'linear', interpolation: 'hazen' }])
    ).toThrow(TypeError);
    expect(() => Reflect.apply(F.iqr, undefined, [x, { nanPolicy: 'bad' }])).toThrow(TypeError);

    expect(F.zscore(x, { ddof: 1 })).toHaveLength(6);
    expect(F.zscore(F.matrix(x), { ddof: 1 }).valueOf()).toHaveLength(6);
    expect(F.zscore([1, NaN, 3, 5], { nanPolicy: 'omit' })).toHaveLength(4);
    expect(F.zscore([1, NaN, 3, 5], { skipNaN: true })).toHaveLength(4);
    expect(F.zscore([1, NaN, 3, 5], { nanPolicy: 'propagate' }).every(Number.isNaN)).toBe(true);
    expect(F.zscore([1, NaN], { ddof: 1, nanPolicy: 'omit' }).every(Number.isNaN)).toBe(true);
    expect(F.zscore([1], { ddof: 1 }).every(Number.isNaN)).toBe(true);
    expect(() => F.zscore([1, NaN, 3, 5], { nanPolicy: 'raise' })).toThrow(RangeError);
    expect(() => Reflect.apply(F.zscore, undefined, [x, { ddof: -1 }])).toThrow(TypeError);
    expect(() => Reflect.apply(F.zscore, undefined, [x, { nanPolicy: 'bad' }])).toThrow(TypeError);
    expect(() => Reflect.apply(F.zscore, undefined, [x, { bogus: 1 }])).toThrow(TypeError);
    expect(() => Reflect.apply(F.zscore, undefined, [x, 1])).toThrow(TypeError);

    expect(
      F.trimmedMean([1, 2, 3, 4, 5, 100], 25, { percent: true, flag: 'weighted' })
    ).toBeCloseTo(39.25 / 4.5, 12);
    expect(
      F.trimmedMean([1, 2, 3, 4, 5, 100], 25, { percent: true, flag: 'floor' })
    ).toBeGreaterThan(0);
    expect(
      F.trimmedMean([1, 2, 3, 4, 5, 100], 25, { percent: true, flag: 'round' })
    ).toBeGreaterThan(0);
    expect(F.trimmedMean([1, NaN, 2, 3, 4, 100], 0.2, { nanPolicy: 'omit' })).toBeCloseTo(3, 12);
    expect(() => F.trimmedMean([1, NaN, 2], 0.1, { nanPolicy: 'raise' })).toThrow(RangeError);
    expect(() => Reflect.apply(F.trimmedMean, undefined, [x, 0.1, { bogus: 1 }])).toThrow(
      TypeError
    );
    expect(() => Reflect.apply(F.trimmedMean, undefined, [x, 0.1, 'bad'])).toThrow(TypeError);
    expect(() => Reflect.apply(F.trimmedMean, undefined, [x, 0.1, { flag: 'bad' }])).toThrow(
      TypeError
    );
    expect(() =>
      Reflect.apply(F.skewness, undefined, [x, { nanPolicy: 'omit', nan_policy: 'raise' }])
    ).toThrow(TypeError);
    expect(() =>
      Reflect.apply(F.skewness, undefined, [x, { skipNaN: true, nanPolicy: 'raise' }])
    ).toThrow(TypeError);
    expect(() => Reflect.apply(F.rankdata, undefined, [x, { method: 'bogus' }])).toThrow(TypeError);
    expect(() => Reflect.apply(F.rankdata, undefined, [x, 42])).toThrow(TypeError);

    // histogram with edge vector, weights, density, range, and error cases
    const h = F.histogram([1, 2, 3, 4, 5], [0, 2.5, 5], {
      weights: [1, 2, 3, 4, 5],
      density: true,
    });
    expect(h.counts).toHaveLength(2);
    expect(F.histogram([1, 2, 3], new Float64Array([0, 2, 4])).counts).toEqual([1, 2]);
    expect(F.histogram([1, 2, 3, 4], 2, { range: [0, 4] }).counts).toEqual([1, 3]);
    expect(() => F.histogram([1, 2, 3], [1])).toThrow(RangeError);
    expect(() => F.histogram([1, 2, 3], [3, 1])).toThrow(RangeError);
    expect(() => F.histogram([1, 2, 3], [0, NaN, 4])).toThrow(RangeError);
    expect(() => Reflect.apply(F.histogram, undefined, [[1, 2, 3], 2, { bogus: 1 }])).toThrow(
      TypeError
    );
    expect(() => F.histogram([1, 2, 3], 2, { weights: [1, 2] })).toThrow(RangeError);
    expect(F.histogram([1, 2, 3], 2, { weights: [-1, 1, 1] }).counts).toEqual([-1, 2]);
    expect(F.histogram([1, NaN, 3], 2, { skipNaN: true, weights: [2, 9, 3] }).counts).toEqual([
      2, 3,
    ]);
    expect(() => F.histogram([1, 2, 3], 2, { range: [5, 1] })).toThrow(RangeError);
  });

  it('counts the lower edge even when the reciprocal bin width overflows', () => {
    const data = [0, 1e-310, 2e-310];
    expect(F.histogram(data, 2).counts).toEqual([1, 2]);
    expect(F.histogram(new Float64Array(data), 2, { weights: [2, 3, 5] }).counts).toEqual([2, 8]);
  });

  it('uses overflow-safe midpoints for both native MAD selections', () => {
    expect(F.mad([1e308, 1e308])).toBe(0);
    expect(F.mad(Float64Array.of(-1e308, 1e308))).toBe(1e308);
  });

  it('covers median, mode, mad, and corr native dispatch branches', () => {
    // median with string flags and vecdim / all / nanFlag
    expect(F.median([1, NaN, 3, 5], 'omitnan')).toBe(3);
    expect(Number.isNaN(F.median([1, NaN, 3, 5], 'includenan') as number)).toBe(true);
    expect(
      F.median(
        [
          [1, 2],
          [3, 4],
        ],
        'all'
      )
    ).toBe(2.5);
    expect(
      F.median(
        [
          [1, NaN],
          [3, 4],
        ],
        'all',
        'omitnan'
      )
    ).toBe(3);
    expect(
      F.median(
        [
          [1, 2],
          [3, 4],
        ],
        'all',
        'includenan'
      )
    ).toBe(2.5);
    expect(F.median(new Float64Array([1, NaN, 3, 5]), 'omitnan')).toBe(3);
    expect(
      F.median(
        [
          [1, 2],
          [3, 4],
        ],
        0,
        'omitnan'
      )
    ).toEqual([2, 3]);
    expect(
      F.median(
        [
          [1, 2],
          [3, 4],
        ],
        { all: true }
      )
    ).toBe(2.5);
    expect(
      F.median(
        [
          [1, 2],
          [3, 4],
        ],
        { vecdim: [0] }
      )
    ).toEqual([2, 3]);
    expect(
      F.median(
        [
          [1, 2],
          [3, 4],
        ],
        { vecdim: [0, 1] }
      )
    ).toBe(2.5);
    expect(F.median(new Float64Array([1, 3, 5]), { vecdim: [0] })).toBe(3);
    expect(() => Reflect.apply(F.median, undefined, [[1, 2, 3], 'bogus'])).toThrow();

    // mode with options (matlab, single, dim, nanFlag, Float64Array, Matrix)
    expect(F.mode([1, 2, 2, 3, 3], { single: true })).toBe(2);
    expect(F.mode([1, 2, 2, 3, 3], { returnFrequency: true })).toEqual({
      value: 2,
      frequency: 2,
      ties: [2, 3],
    });
    expect(F.mode([1, 2, 2, 3, 3], { returnTies: true })).toEqual({
      value: 2,
      frequency: 2,
      ties: [2, 3],
    });
    expect(F.mode([1, NaN, 2, 2], { nanFlag: 'omitnan' })).toEqual([2]);
    expect(F.mode([1, NaN, 2, 2], { nanFlag: 'includenan' })).toEqual([NaN]);
    expect(
      F.mode(
        [
          [1, 2],
          [1, 3],
        ],
        { dim: 0, single: true }
      )
    ).toEqual([1, 2]);
    expect(
      F.mode(
        [
          [1, 1],
          [2, 3],
        ],
        { dim: 1, matlab: true }
      )
    ).toEqual({
      value: [1, 2],
      frequency: [2, 1],
      ties: [[1], [2, 3]],
    });
    expect(
      F.mode(
        [
          [1, 2],
          [1, 3],
        ],
        { dim: 0, matlab: true }
      )
    ).toEqual({
      value: [1, 2],
      frequency: [2, 1],
      ties: [[1], [2, 3]],
    });
    expect(F.mode(new Float64Array([1, 2, 2]), { single: true })).toBe(2);
    expect(F.mode([1, 2, 2], { dim: 0, single: true })).toBe(2);
    expect(() => F.mode([1, 2, 2], { dim: 1 })).toThrow(RangeError);
    expect(() => Reflect.apply(F.mode, undefined, [[1, 2], { dim: 3 }])).toThrow(RangeError);
    expect(() => Reflect.apply(F.mode, undefined, [[1, 2], { bogus: 1 }])).toThrow(TypeError);

    // mad with options
    expect(F.mad([1, 2, 3, 4, 5], { scale: 'normal' })).toBeGreaterThan(1);
    expect(F.mad([1, 2, 3, 4, 5], { scale: 'raw' })).toBe(1);
    expect(F.mad([1, 2, 3, 4, 5], { scale: 2 })).toBe(0.5);
    expect(F.mad([1, 2, 3, 4, 5], { center: 'mean' })).toBeCloseTo(1.2, 12);
    expect(F.mad([1, 2, 3, 4, 5], { center: () => 3 })).toBe(1);
    expect(F.mad([1, NaN, 3, 5], { nanPolicy: 'omit' })).toBe(2);
    expect(Number.isNaN(F.mad([1, NaN, 3, 5], { nanPolicy: 'propagate' }) as number)).toBe(true);
    expect(() => F.mad([1, NaN, 3, 5], { nanPolicy: 'raise' })).toThrow(RangeError);
    expect(F.mad(new Float64Array([1, 2, 3, 4, 5]), { scale: 'normal' })).toBeGreaterThan(1);
    expect(Number.isNaN(F.mad([], { scale: 'normal' }) as number)).toBe(true);
    expect(() => Reflect.apply(F.mad, undefined, [[1, 2], { bogus: 1 }])).toThrow(TypeError);
    expect(() => Reflect.apply(F.mad, undefined, [[1, 2], { scale: -2 }])).toThrow(TypeError);
    expect(() => Reflect.apply(F.mad, undefined, [[1, 2], { center: 'bad' }])).toThrow(TypeError);
    expect(() => Reflect.apply(F.mad, undefined, [[1, 2], { nanPolicy: 'bad' }])).toThrow(
      TypeError
    );

    // corr matrix / options / Type / Rows / Tail
    const M = [
      [1, 2, 10],
      [2, 5, 8],
      [3, 6, 7],
      [4, 9, 3],
      [5, 10, 1],
    ];
    expect(F.corr(M)).toHaveLength(3);
    expect(F.corr(M, { Type: 'Spearman' })).toHaveLength(3);
    expect(F.corr(M, { Type: 'Kendall' })).toHaveLength(3);
    expect(F.corr(M, M, { Type: 'Pearson', pValues: true, Tail: 'right' })).toHaveProperty('pval');
    expect(F.corr(M, { Type: 'Pearson', pValues: true, Tail: 'left' })).toHaveProperty('pval');
    expect(
      F.corr(
        [
          [1, 2],
          [NaN, 4],
          [3, 6],
          [4, 8],
        ],
        { Rows: 'complete' }
      )
    ).toHaveLength(2);
    expect(
      F.corr(
        [
          [1, 2],
          [NaN, 4],
          [3, 6],
          [4, 8],
        ],
        { Rows: 'pairwise' }
      )
    ).toHaveLength(2);
    expect(F.corr([1, 2, 3, 4], [2, 4, 6, 8], { Type: 'Spearman', pValues: true })).toHaveProperty(
      'rho'
    );
    expect(() => Reflect.apply(F.corr, undefined, [M, { bogus: 1 }])).toThrow(TypeError);
  });
});
