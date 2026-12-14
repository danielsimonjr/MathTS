import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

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

it('applies the scalar unit conversion while traversing arrays and matrices', () => {
  function probe(api: object) {
    const unit = Reflect.get(api, 'unit');
    const matrix = Reflect.get(api, 'matrix');
    const sparse = Reflect.get(api, 'sparse');
    const result = [];
    for (const x of [0n, -3n, 9007199254740991n, 9007199254740992n, -9007199254740992n]) {
      for (const input of [[[x]], matrix([[x, 0n]]), sparse([[x, 0n]])]) {
        const array = Array.isArray(input);
        const signature = unit.signatures[array ? 'Array' : 'Matrix'];
        for (const fn of [unit, signature]) {
          try {
            const mapped = fn(input);
            const leaf = array ? mapped[0][0] : mapped.get([0, 0]);
            result.push([
              array ? 'Array' : mapped.storage(),
              typeof leaf.value,
              leaf.value,
              array ? undefined : typeof mapped.get([0, 1]),
              mapped.constructor === input.constructor,
            ]);
          } catch (error) {
            result.push([error instanceof TypeError, (error as Error).message]);
          }
        }
      }
    }
    const item = matrix([[2n]]);
    const seen: unknown[] = [];
    const map = item.map;
    item.map = function (callback: (...args: unknown[]) => unknown, ...args: unknown[]) {
      seen.push(callback.length, ...args);
      return map.call(this, (value: unknown) => callback(value, [0, 0], item), ...args);
    };
    result.push([unit(item).get([0, 0]).value, seen]);
    return result;
  }
  expect(probe(compat)).toEqual(probe(oracle));
  for (const number of ['number', 'BigNumber', 'Fraction'] as const) {
    expect(probe(compat.create(compat.all, { number }))).toEqual(
      probe(oracle.create(oracle.all, { number }))
    );
  }
});
