import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('preserves MathJS signature order and dispatch for stirlingS2 and toBest', () => {
  for (const [actual, oracle] of [
    [compat, mathjs],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    for (const name of ['stirlingS2', 'toBest'] as const) {
      const signatures = Reflect.get(actual[name], 'signatures');
      const reference = Reflect.get(oracle[name], 'signatures');
      expect(Object.keys(signatures)).toEqual(Object.keys(reference));
      for (const key of Object.keys(reference)) {
        const args = (lib: typeof actual | typeof oracle) =>
          key.split(',').map((type, i) => {
            const value = i === 0 ? 5 : 2;
            switch (type) {
              case 'number':
                return value;
              case 'BigNumber':
                return Reflect.apply(lib.bignumber, lib, [value]);
              case 'bigint':
                return BigInt(value);
              case 'Unit':
                return lib.unit('5000 m');
              case 'string':
                return 'm,km';
              case 'Array':
                return ['m', 'km'];
              case 'Object':
                return { offset: 1.5 };
              default:
                throw new Error(`Unexpected signature type ${type}`);
            }
          });
        const expected = reference[key](...args(oracle));
        const response = Reflect.apply(actual[name], actual, args(actual));
        const direct = signatures[key](...args(actual));
        for (const result of [response, direct]) {
          expect(actual.typeOf(result)).toBe(oracle.typeOf(expected));
          expect(String(result)).toBe(String(expected));
        }
      }
    }
  }
});
