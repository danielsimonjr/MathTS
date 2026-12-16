import { expect, it } from 'vitest';
import { bignumber, evaluate, fraction, matrix, pow, runWithConfig } from '../../../dist/index.js';

it('squares a matrix beyond binary64 integer precision', () => {
  const a = 9007199254740993n;
  const expected = [
    [a * a, a + 1n],
    [0n, 1n],
  ];
  expect(
    pow(
      [
        [a, 1n],
        [0n, 1n],
      ],
      2
    )
  ).toEqual(expected);
  expect(
    pow(
      matrix([
        [a, 1n],
        [0n, 1n],
      ]),
      2
    )
  ).toEqual(matrix(expected));
});

it('computes the inverse power of a bigint matrix as exact rationals', () => {
  expect(
    pow(
      [
        [1n, 2n],
        [4n, 3n],
      ],
      -1
    )
  ).toEqual([
    [fraction(-3, 5), fraction(2, 5)],
    [fraction(4, 5), fraction(-1, 5)],
  ]);
});

it('keeps decimal entries for the configured matrix identity and square', () => {
  for (const [exp, rows] of [
    [
      0,
      [
        [1, 0],
        [0, 1],
      ],
    ],
    [
      2,
      [
        [9, 8],
        [16, 17],
      ],
    ],
  ] as const) {
    const actual = runWithConfig({ number: 'BigNumber' }, () => evaluate(`[[1,2],[4,3]] ^ ${exp}`));
    expect(actual).toEqual(matrix(rows.map((row) => row.map((value) => bignumber(value)))));
  }
});
