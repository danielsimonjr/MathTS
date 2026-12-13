import * as compat from '@danielsimonjr/mathts-compat';
import { Decimal } from 'decimal.js';
import * as mathjs from 'mathjs';
import { expect, it, vi } from 'vitest';

it('rejects exact finite BigNumber domains without Number narrowing', () => {
  const actual = compat.create(compat.all);
  const oracle = mathjs.create(mathjs.all);
  const Ctor = actual.BigNumber.clone({ precision: 80, minE: -1000, maxE: 1000 });
  const OracleCtor = Reflect.get(oracle, 'BigNumber').clone({
    precision: 80,
    minE: -1000,
    maxE: 1000,
  });
  const outside = '1.000000000000000000000001';
  const below = '0.999999999999999999999999';
  expect(Number(outside)).toBe(1);
  expect(Number(below)).toBe(1);
  expect(Number(new Ctor('1e400').toString())).toBe(Infinity);
  expect(new Ctor('1e400').isFinite()).toBe(true);

  for (const [name, text] of [
    ['asin', outside],
    ['acos', '-' + outside],
    ['atanh', '1e400'],
    ['acosh', below],
  ] as const) {
    const expected = oracle[name](new OracleCtor(text)).toString();
    const spy = vi.spyOn(Decimal.prototype, name);
    try {
      const result = actual[name](new Ctor(text));
      expect(String(result)).toBe(expected);
      expect(result).toHaveProperty('constructor', Ctor);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  }
});
