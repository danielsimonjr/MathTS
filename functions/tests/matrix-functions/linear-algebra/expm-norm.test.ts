import { describe, expect, it } from 'vitest';
import { expm as oracle } from 'mathjs';
import { expm } from '../../../src/index.js';

describe('expm scaling (#1855)', () => {
  for (const input of [
    [
      [Infinity, 1],
      [1, 2],
    ],
    [
      [1e308, 1e308],
      [1e308, 1e308],
    ],
  ]) {
    it('rejects a non-finite norm for ' + input[0][0], () => {
      const message =
        'Could not find acceptable parameters to compute the matrix exponential (try increasing maxSearchSize in expm.js)';
      expect(() => Reflect.apply(oracle, undefined, [input])).toThrow(new Error(message));
      expect(() => expm(input)).toThrow(new Error(message));
    });
  }
});
