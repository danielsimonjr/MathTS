import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import { atan2, sparse } from '../../src/index.js';

describe('named atan2 (#1847)', () => {
  it('matches sparse result storage and values', () => {
    const values = [[0, 2]];
    for (const x of [-1, 2]) {
      expect(JSON.stringify(atan2(sparse(values), x))).toBe(
        JSON.stringify(Reflect.apply(mathjs.atan2, undefined, [mathjs.sparse(values), x]))
      );
    }
  });

  it('matches the second-operand error and signature order', () => {
    const result = (fn: (...args: never[]) => unknown, arg: unknown) => {
      try {
        Reflect.apply(fn, undefined, [1, arg]);
      } catch (error) {
        if (!(error instanceof TypeError)) throw error;
        return { message: error.message, data: Reflect.get(error, 'data') };
      }
      throw new Error('Expected a typed atan2 error');
    };
    for (const arg of [null, undefined, {}]) {
      expect(result(atan2, arg)).toEqual(result(mathjs.atan2, arg));
    }
  });
});
