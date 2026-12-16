import { expect, it } from 'vitest';
import {
  bignumber,
  evaluate,
  fraction,
  lyap,
  matrix,
  runWithConfig,
  sylvester,
} from '../../../dist/index.js';

it('solves a rectangular Sylvester equation in exact rational arithmetic', () => {
  // [2]X + X[[1,1],[0,2]] = [[1,2]] gives 3x=1 and x+4y=2.
  const expected = [[fraction(1, 3), fraction(5, 12)]];
  expect(
    sylvester(
      [[2n]],
      [
        [1n, 1n],
        [0n, 2n],
      ],
      [[1n, 2n]]
    )
  ).toEqual(expected);
  expect(
    sylvester(
      matrix([[fraction(2)]]),
      [
        [1, 1],
        [0, 2],
      ],
      [[1, 2]]
    )
  ).toEqual(matrix(expected));
});

it('retains decimal digits that disappear in binary64 when forming the operator', () => {
  // The two coefficients sum to exactly one in the input precision.
  const a = bignumber('100000000000000000001');
  const b = bignumber('-100000000000000000000');
  expect(sylvester([[a]], [[b]], [[bignumber(3)]])).toEqual([[bignumber(3)]]);
});

it('solves AP + PAᵀ + Q = 0 with a fractional result for bigint data', () => {
  const p = [
    [fraction(3, 4), fraction(7, 24)],
    [fraction(7, 24), fraction(43, 96)],
  ];
  expect(
    lyap(
      [
        [-2n, 0n],
        [1n, -4n],
      ],
      [
        [3n, 1n],
        [1n, 3n],
      ]
    )
  ).toEqual(p);
  expect(
    runWithConfig({ number: 'bigint' }, () => evaluate('lyap([[-2,0],[1,-4]],[[3,1],[1,3]])'))
  ).toEqual(matrix(p));
});

it('reports a singular exact Sylvester operator', () => {
  expect(() => sylvester([[2n]], [[-2n]], [[1n]])).toThrow(/singular/i);
});
