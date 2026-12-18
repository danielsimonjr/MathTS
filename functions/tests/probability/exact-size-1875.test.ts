import { expect, it } from 'vitest';
import { bignumber, fraction, matrix, random, randomInt, reshape } from '../../src/index.js';

it('accepts exact dimensions and retains the reshape wildcard', () => {
  for (const n of [2n, bignumber('2'), fraction(2)]) {
    expect(reshape([1, 2, 3, 4], [-1n, n])).toEqual([
      [1, 2],
      [3, 4],
    ]);
    const result = reshape(matrix([1, 2, 3, 4]), [n, -1n]) as { toArray(): unknown };
    expect(result.toArray()).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(random([n, 1n])).toHaveLength(2);
    expect(randomInt([n, 1n])).toHaveLength(2);
  }
});

it('rejects fractional and oversized exact dimensions before allocating', () => {
  for (const n of [fraction(3, 2), bignumber('1.0000000000000000001'), 9007199254740993n]) {
    expect(() => reshape([1], [n])).toThrow();
    expect(() => random([n])).toThrow();
    expect(() => randomInt([n])).toThrow();
  }
});
