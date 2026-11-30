import { describe, it, expect } from 'vitest';
import { pickRandom } from '@danielsimonjr/mathts-functions';

/**
 * #1860 package B: two `pickRandom` forms that mathjs computes and native refused, both
 * mathematically well defined.
 *
 * - Weights with the shape of nested values: the values are flattened into their entries, and the
 *   weights are flattened the same way, so each entry has its weight (mathjs does the same).
 * - Zero picks: the empty sample, as NumPy `Generator.choice(a, size=0)` gives.
 *
 * A negative or non-integer number of picks still has no meaning and is refused.
 */
describe('#1860 pickRandom: nested weights and zero picks', () => {
  it('nested weights give one weight per entry of the nested values', () => {
    const values = [
      [1, 2],
      [3, 4],
    ];
    // Only the entry 4 has a positive weight, so every pick is 4.
    const weights = [
      [0, 0],
      [0, 1],
    ];
    for (let i = 0; i < 20; i++) expect(pickRandom(values, weights)).toBe(4);
    expect(pickRandom(values, 5, weights)).toEqual([4, 4, 4, 4, 4]);
    expect(pickRandom(values, weights, 3)).toEqual([4, 4, 4]);
    const onlyTwo = [0, 1, 0, 0];
    expect(pickRandom(values, onlyTwo)).toBe(2);
  });

  it('weights whose entry count differs from the values are still refused', () => {
    expect(() => pickRandom([[1, 2], [3]], [1, 2])).toThrow(RangeError);
  });

  it('zero picks give the empty sample', () => {
    expect(pickRandom([1, 2, 3], 0)).toEqual([]);
    expect(pickRandom([1, 2, 3], 0, [1, 1, 1])).toEqual([]);
  });

  it('a negative or non-integer count is refused', () => {
    expect(() => pickRandom([1, 2, 3], -3)).toThrow(RangeError);
    expect(() => pickRandom([1, 2, 3], 1.5)).toThrow(RangeError);
  });
});
