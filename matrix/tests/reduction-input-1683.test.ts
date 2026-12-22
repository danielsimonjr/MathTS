import { describe, expect, it } from 'vitest';
import {
  extremumWithIndexNumeric,
  parseReductionFlag,
  parseStatOptions,
  readSkip,
  reduceVecdimNumeric,
  weightedMeanNumeric,
  weightedVarianceNumeric,
} from '../src/bridge/reduction-input.js';

describe('#1683 matrix reduction-input helpers', () => {
  it('validates StatReduceOptions and rejects unknown keys', () => {
    expect(readSkip({ nanFlag: 'omitnan' })).toBe(true);
    expect(readSkip({ nanFlag: 'includenan' })).toBe(false);
    expect(() => Reflect.apply(readSkip, undefined, [{ nanFlag: 'bad' }])).toThrow(TypeError);

    expect(parseStatOptions({ nanFlag: 'omitnan', all: true })).toEqual({
      skipNaN: true,
      all: true,
    });
    expect(() => Reflect.apply(parseStatOptions, undefined, [{ unknownKey: 1 }])).toThrow(
      TypeError
    );
    expect(parseReductionFlag('omitnan')).toEqual({ skipNaN: true, all: false });
    expect(parseReductionFlag('includenan')).toEqual({ skipNaN: false, all: false });
    expect(parseReductionFlag('all')).toEqual({ skipNaN: false, all: true });
    expect(() => parseReductionFlag('bogus')).toThrow(TypeError);
  });

  it('covers weightedMeanNumeric, weightedVarianceNumeric, extremumWithIndexNumeric, and reduceVecdimNumeric', () => {
    expect(weightedMeanNumeric([10, 20, 30], [1, 2, 1], false)).toBe(20);
    expect(weightedMeanNumeric([10, NaN, 30], [1, 2, 1], true)).toBe(20);
    expect(Number.isNaN(weightedMeanNumeric([10, NaN, 30], [1, 2, 1], false))).toBe(true);
    expect(Number.isNaN(weightedMeanNumeric([1, 2], [0, 0], false))).toBe(true);
    expect(() => weightedMeanNumeric([1, 2], [1], false)).toThrow(RangeError);
    expect(() => weightedMeanNumeric([1, 2], [-1, 2], false)).toThrow(RangeError);

    expect(
      weightedVarianceNumeric([1, 2, 3], [1, 2, 1], { kind: 'ddof', ddof: 0 }, false)
    ).toBeCloseTo(0.5, 12);
    expect(
      weightedVarianceNumeric([1, 2, 3], [1, 2, 1], { kind: 'ddof', ddof: 1 }, false)
    ).toBeCloseTo(0.8, 12);
    expect(
      weightedVarianceNumeric([1, 2, 3], [1, 2, 1], { kind: 'norm', norm: 'uncorrected' }, false)
    ).toBeCloseTo(0.5, 12);
    expect(
      weightedVarianceNumeric([1, 2, 3], [1, 2, 1], { kind: 'norm', norm: 'biased' }, false)
    ).toBeCloseTo(0.4, 12);
    expect(
      weightedVarianceNumeric([1, 2, 3], [1, 2, 1], { kind: 'norm', norm: 'unbiased' }, false)
    ).toBeCloseTo(0.8, 12);
    expect(
      weightedVarianceNumeric([1, NaN, 3], [1, 2, 1], { kind: 'ddof', ddof: 0 }, true)
    ).toBeCloseTo(1, 12);
    expect(
      Number.isNaN(
        weightedVarianceNumeric([1, NaN, 3], [1, 2, 1], { kind: 'ddof', ddof: 0 }, false)
      )
    ).toBe(true);

    expect(extremumWithIndexNumeric([3, 9, 1, 9], true, undefined, false)).toEqual({
      value: 9,
      index: 1,
    });
    expect(extremumWithIndexNumeric([3, 9, 1, 9], false, undefined, false)).toEqual({
      value: 1,
      index: 2,
    });
    expect(extremumWithIndexNumeric([NaN, 5, 2], true, undefined, true)).toEqual({
      value: 5,
      index: 1,
    });
    expect(extremumWithIndexNumeric([NaN, 5, 2], true, undefined, false)).toEqual({
      value: NaN,
      index: 0,
    });
    expect(extremumWithIndexNumeric([NaN, NaN], true, undefined, true)).toEqual({
      value: NaN,
      index: -1,
    });
    expect(
      extremumWithIndexNumeric(
        [
          [1, 5],
          [3, 2],
        ],
        true,
        0,
        false
      )
    ).toEqual({
      value: [3, 5],
      index: [1, 0],
    });
    expect(
      extremumWithIndexNumeric(
        [
          [1, 5],
          [3, 2],
        ],
        false,
        1,
        false
      )
    ).toEqual({
      value: [1, 2],
      index: [0, 1],
    });

    const sumReduce = (a: ArrayLike<number>): number => {
      let s = 0;
      for (let i = 0; i < a.length; i++) s += a[i];
      return s;
    };
    expect(
      reduceVecdimNumeric(
        [
          [1, 2],
          [3, 4],
        ],
        [0],
        false,
        sumReduce
      )
    ).toEqual([4, 6]);
    expect(
      reduceVecdimNumeric(
        [
          [1, 2],
          [3, 4],
        ],
        [1],
        false,
        sumReduce
      )
    ).toEqual([3, 7]);
    expect(
      reduceVecdimNumeric(
        [
          [1, 2],
          [3, 4],
        ],
        [0, 1],
        false,
        sumReduce
      )
    ).toBe(10);
    expect(reduceVecdimNumeric([1, 2, 3], [0], false, sumReduce)).toBe(6);
    expect(() =>
      reduceVecdimNumeric(
        [
          [1, 2],
          [3, 4],
        ],
        [5],
        false,
        sumReduce
      )
    ).toThrow(RangeError);
  });
});
