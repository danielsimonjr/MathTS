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
