/**
 * Issue #1621: `FrobeniusSolve` (row 15) and `KnapsackSolve` (row 17). The oracle is complete
 * enumeration in the test: every list of counts in the box is tried.
 */
import { describe, expect, it } from 'vitest';
import { FrobeniusSolve, KnapsackSolve } from '../../src/numbertheory/index.js';
import { wrongType } from '../cas/exact-text.js';

/** All lists with `0 <= x[i] <= limits[i]`, in lexicographic order. */
function* boxes(limits: readonly number[]): Generator<number[]> {
  if (limits.length === 0) yield [];
  else {
    for (let v = 0; v <= limits[0]; v++)
      for (const rest of boxes(limits.slice(1))) yield [v, ...rest];
  }
}
const dot = (a: readonly number[], x: readonly number[]): number =>
  a.reduce((s, v, i) => s + v * x[i], 0);

// A small generator with a fixed seed, so that each run tries the same cases.
let seed = 1621;
const pick = (n: number): number => {
  seed = (seed * 48271) % 2147483647;
  return seed % n;
};

describe('FrobeniusSolve', () => {
  it.each([
    [[6, 9, 20], 42],
    [[2, 3, 4], 10],
    [[2, 4], 5],
    [[3, 5], 0],
    [[7], 21],
    [[5, 5, 1], 11],
  ])('%j sums to %i', (a, b) => {
    const want = [...boxes(a.map((v) => Math.floor(b / v)))].filter((x) => dot(a, x) === b);
    expect(FrobeniusSolve(a, b)).toEqual(want);
  });

  it('a count, a negative target and wrong input', () => {
    expect(FrobeniusSolve([3, 5], 100, 2)).toEqual(FrobeniusSolve([3, 5], 100).slice(0, 2));
    expect(FrobeniusSolve([3, 5], -1)).toEqual([]);
    expect(() => FrobeniusSolve([3, 0], 5)).toThrow(RangeError);
    expect(() => FrobeniusSolve([3, 5], 5.5)).toThrow(RangeError);
    expect(() => FrobeniusSolve(wrongType<number[]>('35'), 5)).toThrow(TypeError);
  });
});

describe('KnapsackSolve', () => {
  it('60 random problems with integer and with other costs', () => {
    for (let trial = 0; trial < 60; trial++) {
      const scale = trial % 2 === 0 ? 1 : 0.37;
      const items = Array.from({ length: 4 }, () => [
        1 + pick(20),
        (1 + pick(9)) * scale,
        1 + pick(3),
      ]);
      const capacity = pick(30) * scale;
      const best = Math.max(
        ...[...boxes(items.map((v) => v[2]))]
          .filter(
            (x) =>
              dot(
                items.map((v) => v[1]),
                x
              ) <=
              capacity * (1 + 1e-12)
          )
          .map((x) =>
            dot(
              items.map((v) => v[0]),
              x
            )
          )
      );
      const x = KnapsackSolve(items as Array<[number, number, number]>, capacity);
      expect(
        dot(
          items.map((v) => v[0]),
          x
        )
      ).toBe(best);
      expect(
        dot(
          items.map((v) => v[1]),
          x
        )
      ).toBeLessThanOrEqual(capacity * (1 + 1e-12));
      x.forEach((v, i) => expect(v).toBeLessThanOrEqual(items[i][2]));
    }
  });

  it('two constraints', () => {
    const items: Array<[number, number[], number]> = [
      [5, [2, 3], 3],
      [4, [3, 1], 3],
      [3, [1, 1], 2],
    ];
    const fits = (x: number[]): boolean =>
      [10, 8].every(
        (c, k) =>
          dot(
            items.map((v) => v[1][k]),
            x
          ) <= c
      );
    const value = (x: number[]): number =>
      dot(
        items.map((v) => v[0]),
        x
      );
    const best = Math.max(...[...boxes([3, 3, 2])].filter(fits).map(value));
    const x = KnapsackSolve(items, [10, 8]);
    expect(fits(x)).toBe(true);
    expect(value(x)).toBe(best);
  });

  it('no limit on the count, and wrong input', () => {
    expect(
      KnapsackSolve(
        [
          [60, 10],
          [100, 20],
          [120, 30],
        ],
        55
      )
    ).toEqual([5, 0, 0]);
    expect(KnapsackSolve([], 10)).toEqual([]);
    expect(() => KnapsackSolve([[1, -1]], 10)).toThrow(RangeError);
    expect(() => KnapsackSolve([[1, 0]], 10)).toThrow(RangeError);
    expect(() => KnapsackSolve([[1, NaN]], 10)).toThrow(RangeError);
  });
});
