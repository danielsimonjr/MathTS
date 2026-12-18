import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import compat, { atan2, sparse } from '../../../src/index.js';

describe('named atan2 (#1847)', () => {
  it('matches sparse result storage and values', () => {
    const values = [[0, 2]];
    for (const x of [-1, 2]) {
      expect(JSON.stringify(atan2(sparse(values), x))).toBe(
        JSON.stringify(Reflect.apply(mathjs.atan2, undefined, [mathjs.sparse(values), x]))
      );
    }
  });

  it('matches typed error data and signature order', () => {
    const result = (fn: (...args: never[]) => unknown, args: unknown[]) => {
      try {
        Reflect.apply(fn, undefined, args);
      } catch (error) {
        if (!(error instanceof TypeError)) throw error;
        return { message: error.message, data: Reflect.get(error, 'data') };
      }
      throw new Error('Expected a typed atan2 error');
    };
    for (const args of [
      [1, null],
      [1, undefined],
      [1, {}],
      [{}],
      [Symbol('x')],
      [{}, {}],
      [new Date(0), 1],
      [{}, [1]],
      [null, null, null],
      [null, null, null, null],
    ]) {
      const expected = result(mathjs.atan2, args);
      expect(result(atan2, args)).toEqual(expected);
      expect(result(compat.atan2, args)).toEqual(expected);
    }
  });
});
