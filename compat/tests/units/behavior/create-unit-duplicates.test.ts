import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '../../../src/index.js';

describe('compat createUnit duplicate registration', () => {
  it('matches MathJS for named and instance registrations', () => {
    const surfaces = [
      [shim, oracle],
      [shim.create(shim.all), oracle.create(oracle.all)],
    ] as const;

    for (const [actual, expected] of surfaces) {
      const name = 'compatDuplicateLength';
      actual.createUnit(name, '2 m');
      expected.createUnit(name, '2 m');
      const errorMessage = (register: () => unknown): string => {
        try {
          register();
        } catch (error) {
          expect(error).toBeInstanceOf(Error);
          return (error as Error).message;
        }
        throw new Error('Expected duplicate registration to fail');
      };

      expect(() => actual.createUnit(name, '3 m')).toThrow(
        errorMessage(() => expected.createUnit(name, '3 m'))
      );
      expect(() => actual.createUnit({ [name]: '3 m' })).toThrow(
        errorMessage(() => expected.createUnit({ [name]: '3 m' }))
      );
      expect(String(actual.unit(1, name).to('m'))).toEqual(String(expected.unit(1, name).to('m')));
    }
  });
});
