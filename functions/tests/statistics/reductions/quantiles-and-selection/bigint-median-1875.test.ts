import { expect, it } from 'vitest';
import { evaluate, fraction, matrix, median, mad, runWithConfig } from '../../../../dist/index.js';

it('preserves selected bigint observations, integral midpoints and rational midpoints', () => {
  const n = 2n ** 100n;
  expect(median(matrix([n + 2n, n, n + 1n]))).toBe(n + 1n);
  expect(median([n, n + 2n])).toBe(n + 1n);
  expect(median(n, n + 1n)).toEqual(fraction(2n * n + 1n, 2n));
  expect(median([-1n, -2n])).toEqual(fraction(-3n, 2n));
});
it('uses exact midpoint arithmetic for median absolute deviation', () => {
  expect(mad([0n, 1n])).toEqual(fraction(1n, 2n));
  expect(mad([0n, 1n, 2n, 5n])).toBe(1n);
  runWithConfig({ number: 'bigint' }, () => {
    expect(evaluate('median([3,-1,5,7])')).toBe(4n);
    expect(evaluate('mad(10,20,30)')).toBe(10n);
  });
});
