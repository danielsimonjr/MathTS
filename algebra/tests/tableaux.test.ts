import { describe, it, expect } from 'vitest';
import {
  formatLaurent,
  hookLengths,
  inverseRsk,
  kostkaNumber,
  littlewoodRichardson,
  rsk,
  schurPolynomial,
  semistandardTableaux,
  standardTableauCount,
  standardTableaux,
} from '../src/index.js';

// Reference examples in SageMath 10.6, src/sage/combinat/{partition,tableau,rsk,sf/schur}.py.
describe('Young diagrams and fillings', () => {
  it('matches hook_lengths and StandardTableaux cardinalities', () => {
    expect(hookLengths([3, 2, 1])).toEqual([[5, 3, 1], [3, 1], [1]]);
    expect(hookLengths([2, 2, 1])).toEqual([[4, 2], [3, 1], [1]]);
    expect(standardTableauCount([3, 2, 1])).toBe(16n);
    expect(standardTableauCount([6, 5, 5, 3])).toBe(6651216n);
    expect(standardTableaux([2, 2])).toEqual([
      [
        [1, 2],
        [3, 4],
      ],
      [
        [1, 3],
        [2, 4],
      ],
    ]);
    expect(standardTableaux([32])).toHaveLength(1);
    expect(standardTableaux(Array(32).fill(1))).toHaveLength(1);
    expect(standardTableauCount([])).toBe(1n);
    expect(standardTableaux([])).toEqual([[]]);
  });
  it('respects row and column inequalities and prescribed weights', () => {
    expect(semistandardTableaux([2, 1], 2)).toEqual([
      [[1, 1], [2]],
      [[1, 2], [2]],
    ]);
    expect(semistandardTableaux([2, 1], 1)).toEqual([]);
    expect(semistandardTableaux([], 0)).toEqual([[]]);
    expect(kostkaNumber([3, 2, 1], [2, 2, 2])).toBe(2n);
    expect(kostkaNumber([2, 2], [2, 1, 1])).toBe(1n);
    expect(kostkaNumber([2, 1], [0, 1, 1, 1])).toBe(2n);
    expect(kostkaNumber([2, 1], [2])).toBe(0n);
    expect(kostkaNumber([2, 1], [3])).toBe(0n);
  });
  it('matches Sage Schur expansions in two and three variables', () => {
    expect(formatLaurent(schurPolynomial([2, 1], ['a', 'b']))).toBe('a^2*b + a*b^2');
    expect(formatLaurent(schurPolynomial([2, 1], ['x', 'y', 'z']))).toBe(
      'x^2*y + x^2*z + x*y^2 + 2*x*y*z + x*z^2 + y^2*z + y*z^2'
    );
    expect(formatLaurent(schurPolynomial([1, 1, 1], ['x', 'y']))).toBe('0');
    expect(formatLaurent(schurPolynomial([], ['x']))).toBe('1');
  });
  it('counts lattice words in a skew shape, including empty and impossible shapes', () => {
    expect(littlewoodRichardson([2, 1], [2, 1], [3, 2, 1])).toBe(2n);
    expect(littlewoodRichardson([2, 1], [2, 1], [2, 2, 2])).toBe(1n);
    expect(littlewoodRichardson([2, 1], [2, 1], [5, 1])).toBe(0n);
    expect(littlewoodRichardson([2], [1], [1, 1, 1])).toBe(0n);
    expect(littlewoodRichardson([], [2, 1], [2, 1])).toBe(1n);
    expect(littlewoodRichardson([2, 1], [], [2, 1])).toBe(1n);
  });
  it('rejects malformed shapes, counts and oversized searches', () => {
    for (const input of [[1, 2], [0], [-1], [1.5], [4097]])
      expect(() => hookLengths(input)).toThrow(RangeError);
    expect(() => standardTableaux([33])).toThrow(/32/);
    expect(() => semistandardTableaux([1], 33)).toThrow(/32/);
    expect(() => kostkaNumber([1], [-1])).toThrow(/weight/);
    expect(() => semistandardTableaux([6], 12)).toThrow(/10000 tableaux/);
    expect(() => kostkaNumber([6, 5, 4], Array(15).fill(1))).toThrow(/100000 states/);
  });
});

describe('Robinson–Schensted–Knuth correspondence', () => {
  it('matches Sage word and two-row array examples, including repeated letters', () => {
    const word = [2, 3, 2, 1, 2, 3];
    const result = rsk(word);
    expect(result).toEqual({
      insertion: [[1, 2, 2, 3], [2], [3]],
      recording: [[1, 2, 5, 6], [3], [4]],
    });
    expect(inverseRsk(result.insertion, result.recording).bottom).toEqual(word);
    const top = [1, 2, 2, 2],
      bottom = [2, 1, 1, 2];
    const pair = rsk(top, bottom);
    expect(pair).toEqual({ insertion: [[1, 1, 2], [2]], recording: [[1, 2, 2], [2]] });
    expect(inverseRsk(pair.insertion, pair.recording)).toEqual({ top, bottom });
  });
  it('round-trips all words over three letters through length five', () => {
    for (let length = 0; length <= 5; length++) {
      for (let n = 0; n < 3 ** length; n++) {
        const word = Array.from({ length }, (_, i) => 1 + (Math.floor(n / 3 ** i) % 3));
        const pair = rsk(word);
        expect(inverseRsk(pair.insertion, pair.recording).bottom).toEqual(word);
      }
    }
  });
  it('validates input pairs, shape and semistandard order', () => {
    expect(() => rsk([0])).toThrow(/positive/);
    expect(() => rsk([1], [])).toThrow(/length/);
    expect(() => rsk([1, 1], [2, 1])).toThrow(/order/);
    expect(() => rsk([2, 1], [1, 2])).toThrow(/order/);
    expect(() => inverseRsk([[2, 1]], [[1, 2]])).toThrow(/semistandard/);
    expect(() => inverseRsk([[1], [1]], [[1], [2]])).toThrow(/semistandard/);
    expect(() => inverseRsk([[1, 2]], [[1]])).toThrow(/shapes/);
  });
});
