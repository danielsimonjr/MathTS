import { expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { all, create, det, size, transpose } from '../../../src/index.js';

it('uses mathjs scalar and array semantics for matrix operations', () => {
  const math = create(all);
  for (const api of [{ det, size, transpose }, math]) {
    expect(api.det(-3)).toBe(-3);
    expect(api.det([4])).toBe(mathjs.det([4]));
    expect(api.size(-3)).toEqual(mathjs.size(-3));
    expect(api.size('abc')).toEqual(mathjs.size('abc'));
    expect(api.size([[[2]]])).toEqual(mathjs.size([[[2]]]));
    expect(api.transpose(true)).toBe(true);
    expect(api.transpose([1, 2])).toEqual(mathjs.transpose([1, 2]));
    expect(String(api.det([[math.fraction(1, 3)]]))).toBe('0.(3)');
  }
});

it.each(['multiply', 'divide'] as const)(
  'reports a hole before reading later dense entries in %s',
  (name) => {
    function observe<M extends { valueOf(): unknown }>(
      matrix: M,
      operation: (value: M) => unknown
    ) {
      const [row] = matrix.valueOf() as number[][];
      const reads: number[] = [];
      delete row[1];
      Object.defineProperties(row, {
        0: {
          get() {
            reads.push(0);
            return 2;
          },
        },
        2: {
          get() {
            reads.push(2);
            return 4;
          },
        },
      });
      try {
        operation(matrix);
      } catch (error) {
        if (error instanceof TypeError) return { message: error.message, reads };
        throw error;
      }
      throw new Error('Expected a TypeError for the missing entry');
    }

    const math = create(all);
    const actual = observe(math.matrix([[2, 3, 4]]), (value) => math[name](value, -2));
    const expected = observe(mathjs.matrix([[2, 3, 4]]), (value) => mathjs[name](value, -2));
    expect(actual).toEqual(expected);
    expect(actual.reads).toEqual([0]);
  }
);
