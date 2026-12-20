import { describe, expect, it } from 'vitest';
import * as F from '@danielsimonjr/mathts-functions';
import { rejectMisusedIndexedSum } from '../../src/sum-indexed-guard.js';

// Branch coverage for the native statistics kernels, through the public functions API.
// The vitest alias resolves the kernels package to src/, so these calls measure src/.

const caught = (fn: () => unknown): unknown => {
  try {
    fn();
  } catch (err) {
    return err;
  }
  return undefined;
};

describe('cumsum branches', () => {
  it('handles empty, matrix, BigNumber, nested and dimension inputs', () => {
    expect(F.cumsum([])).toEqual([]);
    expect(F.cumsum(F.matrix([1, 2, 3])).valueOf()).toEqual([1, 3, 6]);
    const big = F.cumsum([F.bignumber(1), F.bignumber(2)]);
    expect(big.map(String)).toEqual(['1', '3']);
    expect(
      F.cumsum([
        [1, 2],
        [3, 4],
      ])
    ).toEqual([
      [1, 2],
      [4, 6],
    ]);
    expect(F.cumsum([1, 2, 3, 4])).toEqual([1, 3, 6, 10]);
  });

  it('sums along a dimension for arrays and matrices', () => {
    expect(
      F.cumsum(
        [
          [1, 2],
          [3, 4],
        ],
        0
      )
    ).toEqual([
      [1, 2],
      [4, 6],
    ]);
    expect(
      F.cumsum(
        [
          [1, 2],
          [3, 4],
        ],
        1
      )
    ).toEqual([
      [1, 3],
      [3, 7],
    ]);
    expect(
      F.cumsum(
        F.matrix([
          [1, 2],
          [3, 4],
        ]),
        1
      ).valueOf()
    ).toEqual([
      [1, 3],
      [3, 7],
    ]);
    expect(
      F.cumsum(
        [
          [
            [1, 2],
            [3, 4],
          ],
          [
            [5, 6],
            [7, 8],
          ],
        ],
        0
      )
    ).toEqual([
      [
        [1, 2],
        [6, 8],
      ],
      [
        [3, 4],
        [10, 12],
      ],
    ]);
    expect(
      F.cumsum(
        [
          [
            [1, 2],
            [3, 4],
          ],
          [
            [5, 6],
            [7, 8],
          ],
        ],
        1
      )
    ).toEqual([
      [
        [1, 2],
        [4, 6],
      ],
      [
        [5, 6],
        [12, 14],
      ],
    ]);
  });

  it('accepts several scalar arguments and rejects collections among them', () => {
    expect(F.cumsum(1, 2, 3)).toEqual([1, 3, 6]);
    expect(caught(() => F.cumsum(1, [2, 3]))).toBeInstanceOf(TypeError);
  });

  it('reports errors from mixed values and bad dimensions', () => {
    expect(F.cumsum([[1, 2], 3])).toEqual([
      [1, 2],
      [4, 5],
    ]);
    expect(
      caught(() =>
        F.cumsum(
          [
            [1, 2],
            [3, 4],
          ],
          5
        )
      )
    ).toBeInstanceOf(Error);
    expect(
      caught(() =>
        F.cumsum(
          [
            [1, 2],
            [3, 'a'],
          ],
          1
        )
      )
    ).toBeInstanceOf(Error);
  });
});

describe('sum and indexed-sum guard branches', () => {
  const i = F.complex(0, 1);

  it('rejects the imaginary unit used as a dummy summation index', () => {
    expect(caught(() => rejectMisusedIndexedSum([i, 1, 3, i]))).toBeInstanceOf(TypeError);
  });

  it('leaves every other four-argument list alone', () => {
    expect(rejectMisusedIndexedSum([2, 1, 4, 2])).toBeUndefined();
    expect(rejectMisusedIndexedSum([i, 1, 3])).toBeUndefined();
    expect(rejectMisusedIndexedSum([i, '1', 3, i])).toBeUndefined();
    expect(rejectMisusedIndexedSum([i, NaN, 3, i])).toBeUndefined();
    expect(rejectMisusedIndexedSum([F.complex(1, 1), 1, 3, i])).toBeUndefined();
    expect(rejectMisusedIndexedSum([i, 1, 3, F.complex(0, 2)])).toBeUndefined();
    expect(rejectMisusedIndexedSum([i, 1, 3, 5])).toBeUndefined();
  });

  it('sums collections and scalars, and reports bad input', () => {
    expect(F.sum([1, 2, 3])).toBe(6);
    expect(F.sum(1, 2, 3)).toBe(6);
    expect(caught(() => F.sum(1, [2]))).toBeInstanceOf(TypeError);
  });
});

describe('median branches', () => {
  it('handles typed arrays, skipNaN options and dimensions', () => {
    expect(F.median(new Float64Array([3, 1, 2]))).toBe(2);
    expect(F.median(new Float64Array([3, NaN, 1, 2]), { skipNaN: true })).toBe(2);
    expect(F.median(new Float64Array([NaN, NaN]), { skipna: true })).toBeNaN();
    expect(F.median(new Float64Array([3, 1, 2]), {})).toBe(2);
    expect(F.median([3, NaN, 1, 2], { skipNaN: true })).toBe(2);
    expect(F.median([NaN, NaN], { skipna: true })).toBeNaN();
    expect(F.median([1, 2, 3], { skipNaN: false })).toBe(2);
    expect(caught(() => F.median([1, 2], { skipNaN: true, skipna: false }))).toBeInstanceOf(
      TypeError
    );
    expect(caught(() => F.median([1, 2], { skipNaN: false, skipna: true }))).toBeInstanceOf(
      TypeError
    );
  });

  it('reduces matrices along a dimension, with and without skipNaN', () => {
    expect(
      F.median(
        [
          [1, 4],
          [3, 2],
        ],
        0
      )
    ).toEqual([2, 3]);
    expect(
      F.median(
        F.matrix([
          [1, 4],
          [3, 2],
        ]),
        1
      ).valueOf()
    ).toEqual([2.5, 2.5]);
    expect(
      F.median(
        [
          [1, NaN, 3],
          [4, 5, 6],
        ],
        1,
        { skipNaN: true }
      )
    ).toEqual([2, 5]);
    expect(
      F.median(
        [
          [F.bignumber(1), F.bignumber(3)],
          [F.bignumber(2), F.bignumber(4)],
        ],
        0
      ).map(String)
    ).toEqual(['1.5', '3.5']);
    expect(
      caught(() =>
        F.median(
          [
            [1, 2],
            [3, 4],
          ],
          5
        )
      )
    ).toBeInstanceOf(Error);
    expect(
      caught(() =>
        F.median(
          [
            [1, 2],
            [3, 4],
          ],
          1,
          { skipNaN: true, skipna: false }
        )
      )
    ).toBeInstanceOf(TypeError);
  });

  it('accepts several scalar arguments and rejects collections among them', () => {
    expect(F.median(3, 1, 2)).toBe(2);
    expect(caught(() => F.median(1, [2, 3]))).toBeInstanceOf(TypeError);
  });
});

describe('variadic and error branches of the reductions', () => {
  it('reduces several scalar arguments', () => {
    expect(F.sum(1, 2, 3)).toBe(6);
    expect(F.mean(1, 2, 3)).toBe(2);
    expect(F.max(1, 3, 2)).toBe(3);
    expect(F.min(1, 3, 2)).toBe(1);
    expect(F.prod(1, 2, 3)).toBe(6);
    expect(F.std(1, 2, 3)).toBe(1);
    expect(F.variance(1, 2, 3)).toBe(1);
  });

  it('rejects collections passed as separate scalar arguments', () => {
    for (const name of ['sum', 'mean', 'max', 'min'] as const) {
      const fn = F[name] as (...args: unknown[]) => unknown;
      expect(
        caught(() => fn(1, [2, 3])),
        name
      ).toBeInstanceOf(TypeError);
    }
  });

  it('reports errors for values that cannot be reduced', () => {
    expect(caught(() => F.sum(['a', {}]))).toBeInstanceOf(Error);
    expect(caught(() => F.max([1, {}]))).toBeInstanceOf(Error);
    expect(caught(() => F.min([1, {}]))).toBeInstanceOf(Error);
    expect(caught(() => F.mad([1, 'a']))).toBeInstanceOf(Error);
    expect(
      caught(() =>
        F.cumsum([
          [1, 2],
          ['a', 'b'],
        ])
      )
    ).toBeInstanceOf(Error);
  });

  it('copies typed arrays before taking the median along a dimension', () => {
    const typed = F.median(new Float64Array([3, 1, 2]), { skipNaN: true });
    expect(typed).toBe(2);
  });

  it('uses the slice path for BigNumber data and for non-numeric slices with skipNaN', () => {
    expect(
      F.median(
        [
          [1, 2],
          [3, 4],
        ],
        1,
        { skipNaN: true }
      )
    ).toEqual([1.5, 3.5]);
    expect(
      F.median(
        [
          [F.bignumber(1), F.bignumber(2)],
          [F.bignumber(3), F.bignumber(4)],
        ],
        1,
        { skipNaN: true }
      ).map(String)
    ).toEqual(['1.5', '3.5']);
    expect(
      F.median(
        [
          [1, NaN],
          [NaN, NaN],
        ],
        1,
        { skipNaN: true }
      )
    ).toEqual([1, NaN]);
  });
});
