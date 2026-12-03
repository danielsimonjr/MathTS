import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches MathJS fixed-point rounding modes and signed zero', () => {
  const a = compat.create(compat.all, { precision: 3 });
  const b = oracle.create(oracle.all, { precision: 3 });
  for (const text of ['-0', '-0.001', '-0.25', '-2.5', '0', '0.25', '2.5', 'NaN', '-Infinity']) {
    const x = a.bignumber(text);
    const y = b.bignumber(text);
    for (const places of [0, 1, 3]) {
      for (const mode of [undefined, 0, 1, 2, 3, 4, 5, 6, 7, 8]) {
        const actual = Reflect.apply(Reflect.get(x, 'toFixed'), x, [places, mode]);
        const expected = Reflect.apply(y.toFixed, y, [places, mode]);
        expect(actual, `${text} at ${places} places, mode ${mode}`).toBe(expected);
      }
    }
    expect(() => Reflect.apply(Reflect.get(x, 'toFixed'), x, [1, 9])).toThrow(
      '[DecimalError] Invalid argument: 9'
    );
  }
});

it('matches MathJS validation of fixed-point places', () => {
  const a = compat.create(compat.all);
  const b = oracle.create(oracle.all);
  for (const text of ['-1.25', 'NaN', 'Infinity']) {
    const x = a.bignumber(text);
    const y = b.bignumber(text);
    for (const invalid of [-1, 0.5, null, '2', Infinity, NaN, 1e9 + 1]) {
      const message = `[DecimalError] Invalid argument: ${invalid}`;
      expect(() => Reflect.apply(Reflect.get(x, 'toFixed'), x, [invalid, 9])).toThrow(message);
      expect(() => Reflect.apply(y.toFixed, y, [invalid, 9])).toThrow(message);
    }
    expect(Reflect.apply(Reflect.get(x, 'toFixed'), x, [undefined, 9])).toBe(
      Reflect.apply(y.toFixed, y, [undefined, 9])
    );
  }
});
