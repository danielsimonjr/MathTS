import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../src/index.js';

describe('bigint quantities at the MathJS Unit boundary (#1851)', () => {
  it.each(['named', 'instance'] as const)('matches the %s API', (surface) => {
    const expected = surface === 'named' ? oracle : oracle.create(oracle.all);
    const actual = surface === 'named' ? compat : compat.create(compat.all);

    const quantity = actual.unit(5n, 'cm') as { value: unknown };
    const reference = expected.unit(5n, 'cm');
    expect(actual.typeOf(quantity.value)).toBe(expected.typeOf(reference.value));
    expect(actual.format(quantity)).toBe(expected.format(reference));
    expect(actual.format(actual.unit(5n))).toBe(expected.format(expected.unit(5n)));
    expect(actual.format(actual.unit(5n, actual.unit('cm')))).toBe(
      expected.format(expected.unit(5n, expected.unit('cm')))
    );
    expect(actual.format(actual.divide(quantity, 2n))).toBe(
      expected.format(expected.divide(reference, 2n))
    );
    for (const denominator of [0n, 2n]) {
      expect(actual.format(actual.divide(quantity, actual.unit(denominator, 's')))).toBe(
        expected.format(expected.divide(reference, expected.unit(denominator, 's')))
      );
    }

    for (const value of [2n ** 100n, -(2n ** 100n)]) {
      let expectedError: unknown;
      try {
        expected.unit(value, 'm');
      } catch (error) {
        expectedError = error;
      }
      expect(expectedError).toBeInstanceOf(TypeError);
      expect(() => actual.unit(value, 'm')).toThrow(expectedError as TypeError);
    }
  });
});
