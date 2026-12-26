import { expect, it } from 'vitest';
import { randomMatrix } from '../../src/probability-laws/random-matrix.js';

it('fills independent rows in draw order and checks the whole shape before drawing', () => {
  let draws = 0;
  const next = () => ++draws;
  expect(randomMatrix([2, 2], next)).toEqual([
    [1, 2],
    [3, 4],
  ]);
  expect(randomMatrix([2, 0], next)).toEqual([[], []]);
  expect(() => randomMatrix([1_000_000, 1_000_000], next)).toThrow();
  expect(draws).toBe(4);
});
