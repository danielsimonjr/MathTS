import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('preserves the MathJS sign when native decimal rounding reaches zero', () => {
  const a = compat.create(compat.all, { precision: 3 });
  const b = oracle.create(oracle.all, { precision: 3 });
  const decimalPlaces = ['toDP', 'toDecimalPlaces'];
  const integer = ['ceil', 'floor', 'round', 'trunc', 'truncated'];
  for (const input of ['-0', '-0.0001', '-0.5', '-1.25', '0', '0.01', '1.25', '-Infinity', 'NaN']) {
    const value = a.bignumber(input);
    const reference = b.bignumber(input);
    for (const method of [...decimalPlaces, ...integer]) {
      const calls = integer.includes(method) ? [[]] : [[], [0], [1], [3]];
      if (decimalPlaces.includes(method)) calls.push([0, 6], [0, 2]);
      for (const args of calls) {
        const actual = Reflect.apply(Reflect.get(value, method), value, args) as {
          valueOf(): string;
        };
        const expected = Reflect.apply(Reflect.get(reference, method), reference, args) as {
          valueOf(): string;
        };
        expect(actual.valueOf(), `${input}.${method}(${args})`).toBe(expected.valueOf());
        expect(actual).toBeInstanceOf(a.BigNumber);
      }
    }
  }
});
