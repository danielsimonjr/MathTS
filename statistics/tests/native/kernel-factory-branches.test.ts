import { describe, expect, it } from 'vitest';
import * as F from '@danielsimonjr/mathts-functions';
import * as fac from '@danielsimonjr/mathts-functions/internal/factories';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import * as K from '../../src/native.js';

// The public typed reductions send separate scalar arguments to the array form, so the
// factory kernels' own variadic signatures are called through the internal factories.
const f = fac;
const scope = factoryScope as Record<string, unknown>;
const k = K;
const caught = (fn: () => unknown): unknown => {
  try {
    fn();
  } catch (err) {
    return err;
  }
  return undefined;
};

describe('factory reduction signatures', () => {
  it('sums a string, separate scalars and bad dimensions', () => {
    expect(f.factory_sum('3')).toBe(3);
    expect(f.factory_sum(1, 2, 3)).toBe(6);
    expect(caught(() => f.factory_sum(1, [2]))).toBeInstanceOf(TypeError);
    expect(
      caught(() =>
        f.factory_sum(
          [
            [1, 2],
            [3, 4],
          ],
          5
        )
      )
    ).toBeInstanceOf(Error);
    expect(
      f.factory_sum(
        [
          [1, 2],
          [3, 4],
        ],
        F.bignumber(1)
      )
    ).toEqual([3, 7]);
    const compatSum = k.createCompatBridgeSum(scope);
    expect(compatSum('4')).toBe(4);
  });

  it('means, maximises and minimises separate scalars', () => {
    expect(f.factory_mean(1, 2, 3)).toBe(2);
    expect(caught(() => f.factory_mean(1, [2]))).toBeInstanceOf(TypeError);
    expect(f.factory_max(1, 3, 2)).toBe(3);
    expect(f.factory_min(1, 3, 2)).toBe(1);
    expect(caught(() => f.factory_max(1, [2]))).toBeInstanceOf(TypeError);
    expect(caught(() => f.factory_min(1, [2]))).toBeInstanceOf(TypeError);
    expect(
      caught(() =>
        F.max(
          [
            [1, {}],
            [2, 3],
          ],
          0
        )
      )
    ).toBeInstanceOf(TypeError);
    expect(
      caught(() =>
        F.min(
          [
            [1, {}],
            [2, 3],
          ],
          0
        )
      )
    ).toBeInstanceOf(TypeError);
  });

  it('multiplies a string and reports values that cannot be multiplied', () => {
    expect(F.prod('3')).toBe(3);
    expect(caught(() => F.prod([1, {}]))).toBeInstanceOf(TypeError);
    expect(
      caught(() =>
        F.prod(
          [
            [1, {}],
            [2, 3],
          ],
          0
        )
      )
    ).toBeInstanceOf(TypeError);
    expect(k.createCompatProd(scope)('3')).toBe(3);
  });

  it('computes std and variance of separate scalars and reports bad input', () => {
    expect(f.factory_std(1, 2, 3)).toBe(1);
    expect(f.factory_variance(1, 2, 3)).toBe(1);
    expect(caught(() => f.factory_std([]))).toBeInstanceOf(SyntaxError);
    expect(caught(() => f.factory_std([1, 2, 3], 'bogus'))).toBeInstanceOf(Error);
    expect(caught(() => f.factory_std([1, {}]))).toBeInstanceOf(TypeError);
    expect(F.variance([1, 2, 3], 'biased')).toBe(0.5);
    const bn = (xs: number[]) => xs.map((x) => F.bignumber(x));
    expect(String(F.variance(bn([1, 2, 3]), 'biased'))).toBe('0.5');
    expect(String(F.variance([...bn([1]), NaN]))).toBe('NaN');
    expect(caught(() => F.variance(bn([1, 2]), 'bogus'))).toBeInstanceOf(Error);
    expect(caught(() => f.factory_variance([], 0))).toBeInstanceOf(SyntaxError);
    expect(caught(() => f.factory_variance([[1, 2]], 5))).toBeInstanceOf(Error);
  });

  it('computes mad of separate scalars and renames median type errors', () => {
    expect(F.mad(1, 2, 3)).toBe(1);
    expect(caught(() => F.mad([1, {}]))).toBeInstanceOf(TypeError);
  });
});

describe('mode factories', () => {
  it('returns the compat errors for empty input and nested matrices', () => {
    const compatMode = k.createCompatMode(scope);
    expect(caught(() => compatMode([]))).toBeInstanceOf(Error);
    expect(caught(() => compatMode([1, F.matrix([1])]))).toBeInstanceOf(Error);
    expect(compatMode(1, 1, 2)).toEqual([1]);
    expect(caught(() => F.mode([1, NaN]))).toBeInstanceOf(Error);
    expect(caught(() => F.mode([1, F.matrix([1])]))).toBeInstanceOf(TypeError);
  });
});

describe('median and corr branches', () => {
  it('selects MAD on a copy for typed, nested and matrix input and propagates missing data', () => {
    const source = Float32Array.of(7, 1, 3, 9);
    const rows = [
      [7, 1],
      [3, 9],
    ];
    expect(F.mad(source)).toBe(3);
    expect(Array.from(source)).toEqual([7, 1, 3, 9]);
    expect(F.mad(rows)).toBe(3);
    expect(F.mad(F.matrix(rows))).toBe(3);
    expect(F.mad([[], []])).toBeNaN();
    expect(F.mad(Float64Array.of(2, NaN, 4))).toBeNaN();
    expect(F.mad([Infinity, Infinity])).toBeNaN();
  });

  it('honors an injected lower median for the center and the absolute deviations', () => {
    const calls: number[][] = [];
    const median = (values: number[]) => {
      calls.push([...values]);
      return [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)];
    };
    const mad = k.createMad({ ...scope, median });
    expect(mad([11, 1, 3, 20])).toBe(2);
    expect(calls).toEqual([
      [11, 1, 3, 20],
      [8, 2, 0, 17],
    ]);
  });

  it('averages the two middle values of even-length non-number data', () => {
    expect(String(F.median([F.unit('3 m'), F.unit('1 m'), F.unit('2 m'), F.unit('4 m')]))).toBe(
      '2.5 m'
    );
    expect(String(F.median([F.bignumber(3), F.bignumber(1), F.bignumber(2), F.bignumber(4)]))).toBe(
      '2.5'
    );
    expect(F.median(new Float32Array([3, 1, 2]))).toBe(2);
    expect(caught(() => F.median([1, {}]))).toBeInstanceOf(TypeError);
    expect(
      caught(() =>
        F.median(
          [
            ['b', 'a'],
            ['d', 'c'],
          ],
          0,
          { skipNaN: true }
        )
      )
    ).toBeInstanceOf(Error);
  });

  it('correlates typed arrays and matrices and reports size mismatches', () => {
    expect(F.corr(new Float32Array([1, 2, 3]), new Float32Array([2, 4, 7]))).toBeCloseTo(
      0.9933992678,
      9
    );
    expect(F.corr(new Float64Array([1, 2, 3]), new Float64Array([2, 4, 7]))).toBeCloseTo(
      0.9933992678,
      9
    );
    expect(
      caught(() => F.corr(new Float32Array([1, 2, 3]), new Float32Array([2, 4])))
    ).toBeInstanceOf(SyntaxError);
    expect(F.corr(F.matrix([1, 2, 3]), F.matrix([2, 4, 7]))).toBeCloseTo(0.9933992678, 9);
    expect(
      F.corr(
        F.matrix([
          [1, 2, 3],
          [3, 1, 2],
        ]),
        F.matrix([
          [2, 4, 7],
          [1, 2, 3],
        ])
      ).valueOf()
    ).toEqual([expect.closeTo(0.9933992678, 9), -0.5]);
    expect(caught(() => F.corr([[1, 2], [3]], [[2, 4, 7]]))).toBeInstanceOf(SyntaxError);
    expect(caught(() => F.corr([[1, 2]], [[2, 4, 7]]))).toBeInstanceOf(SyntaxError);
    expect(caught(() => F.corr([1, 2], [2, 4, 7]))).toBeInstanceOf(SyntaxError);
    const selected = k.createSelectedCorr(scope);
    expect(selected([1, 2, 3], [2, 4, 7])).toBeCloseTo(0.9933992678, 9);
    expect(selected([[1, 2, 3]], [[2, 4, 7]])[0]).toBeCloseTo(0.9933992678, 9);
  });

  it('detects constant arrays', () => {
    expect(k.isConstantArrayLike([1])).toBe(true);
    expect(k.isConstantArrayLike([1, 1, 1])).toBe(true);
    expect(k.isConstantArrayLike([1, 2])).toBe(false);
  });
});

describe('partitionSelect and quantileSeq branches', () => {
  it('preserves probability order across repeated, missing and shared interpolation ranks', () => {
    const data = [9, 5, 1, 3, 8, 4, 7, 2, 6];
    const probs = [0.8125, NaN, 0.03125, 1, 0.0625, 0.8125, 0, 0.5];
    const expected = [7.5, NaN, 1.25, 9, 1.5, 7.5, 1, 5];
    expect(F.quantileSeq(data, probs)).toEqual(expected);
    expect(
      F.quantileSeq(data, probs, {
        params: [
          [1, -1],
          [0, 1],
        ],
      })
    ).toEqual(expected);
    expect(F.quantileSeq(data, [NaN, NaN])).toEqual([NaN, NaN]);
    expect(data).toEqual([9, 5, 1, 3, 8, 4, 7, 2, 6]);
  });

  it('selects with each comparator and reports bad arguments', () => {
    expect(F.partitionSelect([3, 1, 2], 1, 'asc')).toBe(2);
    expect(F.partitionSelect([3, 1, 2], 1, (a: number, b: number) => a - b)).toBe(2);
    expect(caught(() => F.partitionSelect([3, 1, 2], 1, 'up'))).toBeInstanceOf(Error);
    expect(caught(() => F.partitionSelect([3, 1, 2], -1))).toBeInstanceOf(Error);
    expect(
      caught(() =>
        F.partitionSelect(
          F.matrix([
            [3, 1],
            [2, 4],
          ]),
          1
        )
      )
    ).toBeInstanceOf(Error);
    expect(caught(() => F.partitionSelect([3, 1, 2], 5))).toBeInstanceOf(Error);
    expect(F.partitionSelect(['b', NaN, 'a'], 1)).toBeNaN();
  });

  it('accepts probability collections with every third and fourth argument', () => {
    expect(
      F.quantileSeq(
        [
          [1, 3],
          [2, 4],
        ],
        [0.5],
        0
      )
    ).toEqual([[1.5], [3.5]]);
    expect(F.quantileSeq([3, 1, 2], [0.5], true)).toEqual([1]);
    expect(F.quantileSeq([3, 1, 2], [0.5], true, 'linear')).toEqual([1]);
    expect(
      F.quantileSeq(
        [
          [1, 3],
          [2, 4],
        ],
        [0.5],
        true,
        0
      )
    ).toEqual([[1.5], [3.5]]);
    expect(
      F.quantileSeq(
        [
          [1, 3],
          [2, 4],
        ],
        [0.5],
        'linear',
        0
      )
    ).toEqual([[1.5], [3.5]]);
    expect(
      F.quantileSeq(
        [
          [1, 3],
          [2, 4],
        ],
        [0.5],
        {},
        0
      )
    ).toEqual([[1.5], [3.5]]);
  });

  it('reports out-of-range counts', () => {
    expect(caught(() => F.quantileSeq([1, 2, 3], 2n ** 33n))).toBeInstanceOf(RangeError);
    expect(caught(() => F.quantileSeq([1, 2, 3], -1))).toBeInstanceOf(Error);
    expect(caught(() => F.quantileSeq([1, 2, 3], 2.5))).toBeInstanceOf(Error);
    expect(caught(() => F.quantileSeq([1, 2, 3], F.bignumber('1e16')))).toBeInstanceOf(Error);
    expect(caught(() => F.quantileSeq([1, 2, 3], 20000000))).toBeInstanceOf(RangeError);
  });

  it('blends BigNumber data and applies the NaN policy', () => {
    expect(String(F.quantileSeq([F.bignumber(1), F.bignumber(2), F.bignumber(4)], 0.3))).toBe(
      '1.6'
    );
    expect(F.quantileSeq([F.bignumber(1), NaN, F.bignumber(4)], [0.3]).map(String)).toEqual([
      'NaN',
    ]);
    expect(
      F.quantileSeq([F.bignumber(1), NaN, F.bignumber(4)], [0.3], { skipNaN: true }).map(String)
    ).toEqual(['1.9']);
    expect(F.quantileSeq([NaN, NaN], [0.3], { skipNaN: true }).map(String)).toEqual(['NaN']);
    expect(String(F.quantileSeq([3n, 1n, 2n, 8n], 0.3))).toBe('1.9');
  });
});

describe('descriptive measure branches', () => {
  it('filters matrix histogram weights with their observations before inferring bounds', () => {
    const column = F.matrix([[2], [NaN], [0], [4], [1]]);
    const weights = [2, 99, 5, 7, 11];
    expect(k.histogram(column, 2, { skipNaN: true, weights })).toEqual({
      counts: [16, 9],
      edges: [0, 2, 4],
    });
    expect(k.histogram(column, 2, { skipNaN: true }).counts).toEqual([2, 2]);
    expect(weights).toEqual([2, 99, 5, 7, 11]);
    expect(() => k.histogram(column, 2, { weights: [1] })).toThrow(/same length/);
    expect(() => k.histogram(column, 2)).toThrow(/contains NaN/);
    expect(() => k.histogram(F.matrix([[0, Infinity]]), 2)).toThrow(/not finite/);
    expect(() => k.histogram(F.matrix([NaN]), 2, { skipNaN: true })).toThrow(/non-empty/);
    expect(() => Reflect.apply(k.histogram, undefined, [[0, '3'], 2])).toThrow(/index 1/);
  });
  it('reports undefined and degenerate inputs', () => {
    expect(caught(() => F.spearman([1, 1, 1], [1, 2, 3]))).toBeInstanceOf(Error);
    expect(k._kendallTauCore([1], [1]).tau).toBeNaN();
    expect(k._kendallTauCore([1, NaN, 3], [1, 2, 3]).tau).toBeNaN();
    expect(F.ptp([1, NaN])).toBeNaN();
    expect(F.ptp([1, NaN, 3], { skipNaN: true })).toBe(2);
    expect(F.ptp([NaN], { skipNaN: true })).toBeNaN();
    expect(caught(() => F.trimmedMean([1, 2, 3], 0.5))).toBeInstanceOf(Error);
  });

  it('applies the describe options and NaN policy', () => {
    expect(caught(() => F.describe([1, 2], null))).toBeInstanceOf(TypeError);
    expect(caught(() => F.describe([1, 2], { foo: 1 }))).toBeInstanceOf(TypeError);
    expect(F.describe([1, NaN, 3]).nobs).toBe(3);
    expect(F.describe([1, NaN, 3], { skipNaN: true }).mean).toBe(2);
    expect(F.describe([NaN], { skipNaN: true }).nobs).toBe(0);
  });

  it('applies the histogram NaN policy and range checks', () => {
    expect(caught(() => F.histogram([1, NaN]))).toBeInstanceOf(Error);
    expect(F.histogram([1, NaN, 3], 2, { skipNaN: true }).counts).toEqual([1, 1]);
    expect(caught(() => F.histogram([1, 2], 0))).toBeInstanceOf(Error);
    expect(caught(() => F.histogram([1, Infinity]))).toBeInstanceOf(Error);
    expect(F.histogram([2, 2, 2], 2).edges).toEqual([1.5, 2, 2.5]);
  });

  it('computes exact Kendall p-values in every branch', () => {
    expect(caught(() => k.kendallPExact(5, -1))).toBeInstanceOf(Error);
    expect(k.kendallPExact(5, 0)).toBeCloseTo(1 / 60, 12);
    expect(k.kendallPExact(5, 1)).toBeCloseTo(1 / 12, 12);
    expect(k.kendallPExact(5, 10)).toBeCloseTo(1 / 60, 12);
    expect(k.kendallPExact(6, 4)).toBeCloseTo(0.2722222222222222, 12);
    expect(k.kendallPExact(200, 3000)).toBeGreaterThan(0);
  });

  it('computes higher moments and rescales extreme magnitudes', () => {
    expect(F.moment([1, 2, 3, 4], 5)).toBeCloseTo(0, 12);
    expect(F.moment([1, 2, 3, 4], 2, false)).toBeCloseTo(7.5, 12);
    expect(F.kurtosis([1, 2, 3], { bias: false })).toBeNaN();
    expect(F.kurtosis([1, 2, 3, 7, 9], { bias: false })).toBeCloseTo(-2.038207411663317, 9);
    expect(F.skewness([1e-200, 2e-200, 4e-200])).toBeCloseTo(0.3818017741606066, 9);
    expect(F.kurtosis([1e200, 2e200, 4e200])).toBeCloseTo(-1.5, 9);
    expect(caught(() => F.acf([1, 2, 3], 5))).toBeInstanceOf(Error);
    expect(F.acf([1e-200, 2e-200, 4e-200], 1)[0]).toBe(1);
    expect(F.acf([1e200, 3e200, 2e200], 1)[1]).toBeCloseTo(-0.5, 12);
    expect(F.acf([Infinity, 1, 2], 1)[0]).toBeNaN();
    expect(k.weightedQuantile([1, 2, 3], [1, 1, 0], 1)).toBe(2);
  });
});

describe('remaining reduction branches', () => {
  it('takes the biased normalization and the empty-input error of variance', () => {
    expect(f.factory_variance([1, 2, 3], 'biased')).toBe(0.5);
    expect(caught(() => f.factory_variance([]))).toBeInstanceOf(SyntaxError);
  });

  it('returns the last value for a weighted quantile at p = 1', () => {
    expect(F.weightedQuantile([3, 1, 2], [1, 1, 1], 1)).toBe(3);
  });

  it('computes the exact Kendall p-value at the maximum discordant count', () => {
    expect(k.kendallPExact(4, 3)).toBe(1);
    expect(k.kendallPExact(3, 3)).toBeCloseTo(1 / 3, 12);
  });

  it('blends number observations for a BigNumber probability', () => {
    expect(String(F.quantileSeq([1, 2, 4], F.bignumber(0.3)))).toBe('1.6');
  });

  it('reduces typed-array rows along a dimension', () => {
    expect(
      F.median([new Float64Array([3, 1]), new Float64Array([2, 4])], 1, { skipNaN: true })
    ).toEqual([2, 3]);
    expect(F.median([new Float64Array([3, 1]), new Float64Array([2, 4])], 0)).toEqual([2.5, 2.5]);
    expect(
      F.median(
        F.sparse([
          [3, NaN],
          [2, 4],
        ]),
        1,
        { skipNaN: true }
      )
    ).toEqual([3, 3]);
  });
});

describe('median slice paths', () => {
  it('takes the even-length middle of descending non-number data', () => {
    expect(String(F.median([F.unit('4 m'), F.unit('3 m'), F.unit('2 m'), F.unit('1 m')]))).toBe(
      '2.5 m'
    );
    expect(String(F.median([4n, 3n, 2n, 1n]))).toBe('2.5');
  });

  it('reduces dense matrices and 3-D arrays along a dimension with skipNaN', () => {
    const m = F.matrix([
      [3, 1],
      [2, 4],
    ]);
    expect(F.median(m, 1).valueOf()).toEqual([2, 3]);
    expect(F.median(m, 0).valueOf()).toEqual([2.5, 2.5]);
    expect(
      F.median(
        F.matrix([
          [3, NaN],
          [2, 4],
        ]),
        1,
        { skipNaN: true }
      ).valueOf()
    ).toEqual([3, 3]);
    expect(
      F.median(
        [
          [
            [3, 1],
            [2, 4],
          ],
          [
            [5, 0],
            [1, 9],
          ],
        ],
        2,
        { skipNaN: true }
      )
    ).toEqual([
      [2, 3],
      [2.5, 5],
    ]);
    expect(
      F.median(
        [
          [
            [3, NaN],
            [2, 4],
          ],
          [
            [NaN, NaN],
            [1, 9],
          ],
        ],
        2,
        { skipNaN: true }
      )
    ).toEqual([
      [3, 3],
      [NaN, 5],
    ]);
  });
});

describe('normalization and permutation branches', () => {
  it('rejects an unknown normalization on non-flat variance input', () => {
    const bn = (xs: number[]) => xs.map((x) => F.bignumber(x));
    expect(caught(() => f.factory_variance(bn([1, 2]), 'bogus'))).toBeInstanceOf(Error);
    expect(
      caught(() =>
        f.factory_variance(
          [
            [1, 2],
            [3, 4],
          ],
          'bogus'
        )
      )
    ).toBeInstanceOf(Error);
  });

  it('finds the larger left value for every even-length permutation of non-number data', () => {
    const perms = (a: number[]): number[][] =>
      a.length <= 1
        ? [a]
        : a.flatMap((x, i) => perms(a.slice(0, i).concat(a.slice(i + 1))).map((p) => [x, ...p]));
    for (const p of perms([1, 2, 3, 4])) {
      expect(String(F.median(p.map((x) => F.bignumber(x))))).toBe('2.5');
    }
    for (const p of perms([1, 2, 3, 4, 5, 6])) {
      expect(String(F.median(p.map((x) => F.fraction(x))))).toBe('3.5');
    }
  });
});
