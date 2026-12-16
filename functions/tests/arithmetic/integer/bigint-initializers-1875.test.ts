import { expect, it } from 'vitest';
import { matrix, evaluate, runWithConfig, ones, zeros, identity } from '../../../dist/index.js';

it('initializes bigint entries in arrays, dense matrices and sparse matrices', () => {
  runWithConfig({ number: 'bigint' }, () => {
    for (const [fn, expected] of [
      [
        zeros,
        [
          [0n, 0n],
          [0n, 0n],
        ],
      ],
      [
        ones,
        [
          [1n, 1n],
          [1n, 1n],
        ],
      ],
      [
        identity,
        [
          [1n, 0n],
          [0n, 1n],
        ],
      ],
    ] as const) {
      const dimensions = Object.freeze([2n, 2n]);
      expect(fn(dimensions)).toEqual(expected);
      for (const storage of ['dense', 'sparse']) {
        const result = fn(2n, 2n, storage) as { toArray(): unknown };
        expect(result.toArray()).toEqual(expected);
      }
    }
    expect(evaluate('squeeze(zeros(1,2,1))')).toEqual(matrix([0n, 0n]));
    expect(zeros([2])).toEqual([0, 0]);
  });
  expect(ones([2])).toEqual([1, 1]);
});
