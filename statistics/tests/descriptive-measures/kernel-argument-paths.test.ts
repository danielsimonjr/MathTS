/**
 * Argument paths of the descriptive kernels: matrix detrend along an axis, option checks, and the
 * rounding tail of the weighted quantile. Expected values are worked out by hand.
 */
import { describe, expect, it } from 'vitest';
import { BigNumber } from '@danielsimonjr/mathts-core';
import { detrend, kurtosis, quantileSeq, skewness, std } from '../../src/index.js';
import { weightedQuantile } from '../../src/native.js';

const rows = [
  [1, 2, 6],
  [0, 4, 5],
];

describe('detrend of a matrix', () => {
  it('removes the mean of every row by default and for axis 1 or -1', () => {
    const expected = [
      [-2, -1, 3],
      [-3, 1, 2],
    ];
    expect(detrend(rows, 'constant')).toEqual(expected);
    expect(detrend(rows, 'constant', { axis: 1 })).toEqual(expected);
    expect(detrend(rows, 'constant', { axis: -1 })).toEqual(expected);
  });

  it('removes the mean of every column for axis 0', () => {
    expect(detrend(rows, 'constant', { axis: 0 })).toEqual([
      [0.5, -1, 0.5],
      [-0.5, 1, -0.5],
    ]);
  });

  it('refuses a wrong axis, an unknown option and ragged rows', () => {
    expect(() => detrend(rows, 'constant', { axis: 2 })).toThrow(/axis 2 is out of range/);
    expect(() => detrend([1, 2, 4], 'constant', { axis: 1 })).toThrow(/axis 1 is out of range/);
    expect(() => detrend(rows, 'constant', { axis: '0' } as never)).toThrow(
      /axis must be a number/
    );
    expect(() => detrend(rows, 'constant', { axes: 0 } as never)).toThrow(/unknown option 'axes'/);
    expect(() => detrend([[1, 2], [3]], 'constant')).toThrow(/same length/);
  });
});

describe('option checks of the moments', () => {
  it('refuses a NaN policy that does not exist', () => {
    expect(() => skewness([1, 2, 4], { nanPolicy: 'drop' } as never)).toThrow(/invalid nanPolicy/);
  });

  it('refuses a fisher option that is not a boolean', () => {
    expect(() => kurtosis([1, 2, 4], { fisher: 1 } as never)).toThrow(/fisher must be a boolean/);
  });
});

describe('order statistics', () => {
  it('weightedQuantile at 1 is the maximum when the sorted weights sum below the total', () => {
    // 0.1 + 0.2 + 0.3 > 0.2 + 0.3 + 0.1 in binary64.
    expect(weightedQuantile([3, 1, 2], [0.1, 0.2, 0.3], 1)).toBe(3);
  });

  it('quantileSeq between two equal BigNumbers is that number', () => {
    const two = new BigNumber(2);
    expect(String(quantileSeq([two, two, new BigNumber(5)], 0.25))).toBe('2');
  });

  it('std passes on an error of the elements unchanged', () => {
    expect(() => std([true, {}] as never)).toThrow(/unexpected type/);
  });
});
