/**
 * #1878 / #1874: `compareText` and `equalText` of a string and a collection are element-wise,
 * as the other relational functions are. Before, the collection was turned into its joined
 * text ("A,B,C") and the result was one scalar.
 */
import { describe, it, expect } from 'vitest';
import { compareText, equalText, matrix } from '../../src/index.js';

describe('#1878 compareText / equalText of a collection', () => {
  it('a string against an Array, in both orders', () => {
    expect(compareText('B', ['A', 'B', 'C'])).toEqual([1, 0, -1]);
    expect(compareText(['A', 'B', 'C'], 'B')).toEqual([-1, 0, 1]);
    expect(equalText('B', ['A', 'B', 'C'])).toEqual([false, true, false]);
    expect(equalText(['A', 'B'], 'B')).toEqual([false, true]);
  });

  it('two Arrays element by element, and a nested Array', () => {
    expect(compareText(['a', 'b'], ['b', 'a'])).toEqual([-1, 1]);
    expect(equalText([['x', 'y']], [['x', 'z']])).toEqual([[true, false]]);
  });

  it('a Matrix gives a Matrix', () => {
    const r = compareText(matrix(['A', 'B']), 'B') as unknown as { toArray(): unknown[] };
    expect(r.toArray()).toEqual([-1, 0]);
  });

  it('elements follow the scalar rule (a number is compared as its text)', () => {
    // compareText(2, 10) compares "2" with "10": "2" > "1", so 1.
    expect(compareText(2, 10)).toBe(1);
    expect(compareText([2, 1], [10, 1])).toEqual([1, 0]);
    // A row and a column broadcast to one size.
    expect(equalText(['a', 'b'], [['a'], ['b']])).toEqual([
      [true, false],
      [false, true],
    ]);
  });

  it('two strings stay scalar', () => {
    expect(compareText('B', 'A')).toBe(1);
    expect(equalText('a', 'a')).toBe(true);
  });
});
