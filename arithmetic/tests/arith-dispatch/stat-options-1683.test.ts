import { describe, expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { max, mean, min, std, variance } from '@danielsimonjr/mathts-arithmetic/internal';

describe('#1683 arithmetic reduction MATLAB/NumPy option branches', () => {
  it('covers min/max string flags, options, all, vecdim, and returnIndex', () => {
    expect(max([1, NaN, 5, 2], 'omitnan')).toBe(5);
    expect(Number.isNaN(max([1, NaN, 5, 2], 'includenan') as number)).toBe(true);
    expect(
      max(
        [
          [1, 4],
          [3, 2],
        ],
        'all'
      )
    ).toBe(4);
    expect(
      max(
        [
          [1, NaN],
          [3, 2],
        ],
        0,
        'omitnan'
      )
    ).toEqual([3, 2]);
    expect(max(new Float64Array([1, NaN, 5, 2]), 'omitnan')).toBe(5);
    expect(max(new Float64Array([1, 5, 2]), { returnIndex: true })).toEqual({ value: 5, index: 1 });
    expect(max([1, NaN, 5, 2], { nanFlag: 'omitnan', returnIndex: true })).toEqual({
      value: 5,
      index: 2,
    });
    expect(
      max(
        [
          [1, 4],
          [3, 2],
        ],
        { all: true }
      )
    ).toBe(4);
    expect(
      max(
        [
          [1, 4],
          [3, 2],
        ],
        { vecdim: [0] }
      )
    ).toEqual([3, 4]);
    expect(
      max(
        [
          [1, 4],
          [3, 2],
        ],
        { vecdim: [1] }
      )
    ).toEqual([4, 3]);
    expect(
      max(
        [
          [1, 4],
          [3, 2],
        ],
        { vecdim: [0, 1] }
      )
    ).toBe(4);
    expect(
      max(
        DenseMatrix.fromArray([
          [1, 4],
          [3, 2],
        ]),
        'all'
      )
    ).toBe(4);
    expect(
      max(
        DenseMatrix.fromArray([
          [1, 4],
          [3, 2],
        ]),
        { vecdim: [0] }
      )
    ).toEqual([3, 4]);

    expect(min([1, NaN, 5, 2], 'omitnan')).toBe(1);
    expect(Number.isNaN(min([1, NaN, 5, 2], 'includenan') as number)).toBe(true);
    expect(
      min(
        [
          [1, 4],
          [3, 2],
        ],
        'all'
      )
    ).toBe(1);
    expect(
      min(
        [
          [1, NaN],
          [3, 2],
        ],
        0,
        'omitnan'
      )
    ).toEqual([1, 2]);
    expect(min(new Float64Array([3, NaN, 1, 2]), 'omitnan')).toBe(1);
    expect(min(new Float64Array([3, 1, 2]), { returnIndex: true })).toEqual({ value: 1, index: 1 });
    expect(min([3, NaN, 1, 2], { nanFlag: 'omitnan', returnIndex: true })).toEqual({
      value: 1,
      index: 2,
    });
    expect(
      min(
        [
          [1, 4],
          [3, 2],
        ],
        { all: true }
      )
    ).toBe(1);
    expect(
      min(
        [
          [1, 4],
          [3, 2],
        ],
        { vecdim: [0] }
      )
    ).toEqual([1, 2]);
    expect(
      min(
        [
          [1, 4],
          [3, 2],
        ],
        { vecdim: [0, 1] }
      )
    ).toBe(1);
    expect(() => Reflect.apply(max, undefined, [[1, 2], 'invalid_flag'])).toThrow();
    expect(() => Reflect.apply(min, undefined, [[1, 2], 0, 'invalid_flag'])).toThrow();
  });

  it('covers mean string flags, weights, all, and vecdim', () => {
    expect(mean([1, NaN, 3], 'omitnan')).toBe(2);
    expect(Number.isNaN(mean([1, NaN, 3], 'includenan') as number)).toBe(true);
    expect(
      mean(
        [
          [1, 2],
          [3, 4],
        ],
        'all'
      )
    ).toBe(2.5);
    expect(
      mean(
        [
          [1, NaN],
          [3, 4],
        ],
        0,
        'omitnan'
      )
    ).toEqual([2, 4]);
    expect(mean(new Float64Array([1, NaN, 3]), 'omitnan')).toBe(2);
    expect(mean(new Float64Array([10, 20, 30]), { weights: [1, 2, 1] })).toBe(20);
    expect(mean([10, NaN, 30], { weights: [1, 2, 1], nanFlag: 'omitnan' })).toBe(20);
    expect(
      mean(
        [
          [1, 2],
          [3, 4],
        ],
        { all: true }
      )
    ).toBe(2.5);
    expect(
      mean(
        [
          [1, 2],
          [3, 4],
        ],
        { vecdim: [0] }
      )
    ).toEqual([2, 3]);
    expect(
      mean(
        [
          [1, 2],
          [3, 4],
        ],
        { vecdim: [1] }
      )
    ).toEqual([1.5, 3.5]);
    expect(
      mean(
        [
          [1, 2],
          [3, 4],
        ],
        { vecdim: [0, 1] }
      )
    ).toBe(2.5);
    expect(() => Reflect.apply(mean, undefined, [[1, 2], 'bad'])).toThrow();
  });

  it('covers variance and std string flags, weights, all, and vecdim', () => {
    expect(variance([1, NaN, 3, 5], 'omitnan')).toBeCloseTo(4, 12);
    expect(Number.isNaN(variance([1, NaN, 3, 5], 'includenan') as number)).toBe(true);
    expect(
      variance(
        [
          [1, 2],
          [3, 4],
        ],
        'all'
      )
    ).toBeCloseTo(5 / 3, 12);
    expect(
      variance(
        [
          [1, NaN],
          [3, 4],
        ],
        0,
        'omitnan'
      )
    ).toEqual([2, 0]);
    expect(variance(new Float64Array([1, NaN, 3, 5]), 'omitnan')).toBeCloseTo(4, 12);
    expect(variance([1, 2, 3], { weights: [1, 2, 1], ddof: 0 })).toBeCloseTo(0.5, 12);
    expect(variance(new Float64Array([1, 2, 3]), { weights: [1, 2, 1], ddof: 0 })).toBeCloseTo(
      0.5,
      12
    );
    expect(variance([1, 2, 3], { weights: [1, 2, 1], ddof: 1 })).toBeGreaterThan(0.5);
    expect(
      variance(
        [
          [1, 2],
          [3, 4],
        ],
        { all: true }
      )
    ).toBeCloseTo(5 / 3, 12);
    expect(
      variance(
        [
          [1, 2],
          [3, 4],
        ],
        { vecdim: [0] }
      )
    ).toEqual([2, 2]);
    expect(
      variance(
        [
          [1, 2],
          [3, 4],
        ],
        { vecdim: [0, 1] }
      )
    ).toBeCloseTo(5 / 3, 12);

    expect(std([1, NaN, 3, 5], 'omitnan')).toBeCloseTo(2, 12);
    expect(Number.isNaN(std([1, NaN, 3, 5], 'includenan') as number)).toBe(true);
    expect(
      std(
        [
          [1, 2],
          [3, 4],
        ],
        'all'
      )
    ).toBeCloseTo(Math.sqrt(5 / 3), 12);
    expect(
      std(
        [
          [1, NaN],
          [3, 4],
        ],
        0,
        'omitnan'
      )
    ).toEqual([Math.SQRT2, 0]);
    expect(std(new Float64Array([1, NaN, 3, 5]), 'omitnan')).toBeCloseTo(2, 12);
    expect(std([1, 2, 3], { weights: [1, 2, 1], ddof: 0 })).toBeCloseTo(Math.SQRT1_2, 12);
    expect(std(new Float64Array([1, 2, 3]), { weights: [1, 2, 1], ddof: 0 })).toBeCloseTo(
      Math.SQRT1_2,
      12
    );
    expect(
      std(
        [
          [1, 2],
          [3, 4],
        ],
        { all: true }
      )
    ).toBeCloseTo(Math.sqrt(5 / 3), 12);
    expect(
      std(
        [
          [1, 2],
          [3, 4],
        ],
        { vecdim: [0] }
      )
    ).toEqual([Math.SQRT2, Math.SQRT2]);
    expect(
      std(
        [
          [1, 2],
          [3, 4],
        ],
        { vecdim: [0, 1] }
      )
    ).toBeCloseTo(Math.sqrt(5 / 3), 12);
  });
});
