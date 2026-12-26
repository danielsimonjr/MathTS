import { describe, it, expect } from 'vitest';
import {
  fusionRing,
  fusionProduct,
  fusionRingProduct,
  frobeniusPerronDimensions,
  universalGrading,
  cyclicCategory,
  fibonacciCategory,
  isingCategory,
} from '../src/index.js';

describe('based rings', () => {
  const fib = fibonacciCategory();
  it('matches the positive golden ratio and integral structure constants', () => {
    const d = fib.dimensions[1];
    expect(d.mul(d).equals(d.add(1n))).toBe(true);
    expect(frobeniusPerronDimensions(fib)[1]).toBeCloseTo((1 + Math.sqrt(5)) / 2, 11);
    expect(fusionProduct(fib, [1n, 2n], [3n, -1n])).toEqual([1n, 3n]);
    expect(() => fusionProduct(fib, [], [])).toThrow();
    expect(() => frobeniusPerronDimensions(fib, 0)).toThrow();
    expect(() => frobeniusPerronDimensions(isingCategory(), 1e-30)).toThrow();
  });
  it('computes tensor product degrees, duals and multiplication', () => {
    const ising = isingCategory();
    expect(universalGrading(fib)).toEqual({ degrees: [0, 0], table: [[0]] });
    expect(universalGrading(ising)).toEqual({
      degrees: [0, 1, 0],
      table: [
        [0, 1],
        [1, 0],
      ],
    });
    const z3 = cyclicCategory(3);
    const product = fusionRingProduct(fib, z3);
    expect(product.dual).toEqual([0, 2, 1, 3, 5, 4]);
    expect(universalGrading(product)).toEqual({
      degrees: [0, 1, 2, 0, 1, 2],
      table: [
        [0, 1, 2],
        [1, 2, 0],
        [2, 0, 1],
      ],
    });
    expect(() => fusionRingProduct(product, ising)).toThrow();
  });
  it('rejects malformed or inconsistent rules', () => {
    expect(() => fusionRing([])).toThrow();
    expect(() => fusionRing([[]])).toThrow();
    expect(() => fusionRing([[[-1]]])).toThrow();
    expect(() => fusionRing([[[0]]])).toThrow();
    expect(() =>
      fusionRing([
        [
          [1, 1],
          [0, 1],
        ],
        [
          [0, 1],
          [1, 0],
        ],
      ])
    ).toThrow();
    const n = isingCategory().N.map((r) => r.map((p) => [...p]));
    n[1][1][2] = 0;
    expect(() => fusionRing(n)).toThrow(/reciprocity/);
    n[1][2][1] = 0;
    n[2][1][1] = 0;
    expect(() => fusionRing(n)).toThrow(/associative/);
  });
});
