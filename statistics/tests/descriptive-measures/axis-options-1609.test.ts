/**
 * The axis options of the reductions that this package owns. Expected values are worked out by
 * hand; `functions/tests/typed/axis-reductions` compares the same options with NumPy.
 */
import { describe, expect, it } from 'vitest';
import { cumsum, median } from '../../src/index.js';
import { ptp, weightedMean } from '../../src/native.js';

const table = [
  [0, 1],
  [2, 3],
  [4, 5],
];

describe('weightedMean with options', () => {
  it('averages over an axis with one weight for each position', () => {
    expect(weightedMean(table, [0.25, 0.75], { axis: 1 })).toEqual([0.75, 2.75, 4.75]);
    expect(weightedMean(table, [1, 1, 2], { axis: 0, keepdims: true })).toEqual([[2.5, 3.5]]);
  });

  it('returns the sums of the weights in the shape of the average', () => {
    expect(weightedMean(table, [1, 3], { axis: 1, returned: true })).toEqual([
      [0.75, 2.75, 4.75],
      [4, 4, 4],
    ]);
    expect(weightedMean(table, null, { axis: 0, returned: true })).toEqual([
      [2, 3],
      [3, 3],
    ]);
  });

  it('gives every element the weight 1 when the weights are null or undefined', () => {
    expect(weightedMean(table, null, {})).toBe(2.5);
    expect(weightedMean(table, undefined, { axis: 1 })).toEqual([0.5, 2.5, 4.5]);
  });

  it('refuses an unknown option and a value that is not a boolean', () => {
    expect(() => weightedMean(table, null, { axes: 0 } as never)).toThrow(/unknown option "axes"/);
    expect(() => weightedMean(table, null, { returned: 1 } as never)).toThrow(
      /returned must be a boolean/
    );
  });
});

describe('ptp and median with options', () => {
  it('ptp reduces an axis', () => {
    expect(
      ptp(
        [
          [1, 5],
          [2, 9],
        ],
        { axis: 1 }
      )
    ).toEqual([4, 7]);
  });

  it('median reduces an axis, and is NaN where the axis is empty', () => {
    expect(median(table, { axis: 0 })).toEqual([2, 3]);
    expect(median([[], []], { axis: 1 })).toEqual([NaN, NaN]);
  });
});

describe('cumsum of an array of rank 3', () => {
  const cube = [
    [
      [1, 2],
      [3, 4],
    ],
    [
      [5, 6],
      [7, 8],
    ],
  ];

  it('adds along each dimension', () => {
    expect(cumsum(cube, 0)).toEqual([
      [
        [1, 2],
        [3, 4],
      ],
      [
        [6, 8],
        [10, 12],
      ],
    ]);
    expect(cumsum(cube, 2)).toEqual([
      [
        [1, 3],
        [3, 7],
      ],
      [
        [5, 11],
        [7, 15],
      ],
    ]);
  });
});
