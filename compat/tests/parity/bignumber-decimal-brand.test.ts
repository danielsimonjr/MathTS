import * as compat from '@danielsimonjr/mathts-compat';
import Decimal from 'decimal.js';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches Decimal branding across named and configured BigNumber constructors', () => {
  const actual = compat.create(compat.all, { precision: 8 });
  const expected = oracle.create(oracle.all, { precision: 8 });
  for (const [candidate, reference] of [
    [compat.bignumber(1), oracle.bignumber(1)],
    [actual.bignumber('NaN'), expected.bignumber('NaN')],
  ] as const) {
    expect(Object.prototype.toString.call(candidate)).toBe(
      Object.prototype.toString.call(reference)
    );
    expect(Reflect.get(candidate, 'toStringTag')).toBe(Reflect.get(reference, 'toStringTag'));
    expect(Reflect.get(candidate, Symbol.toStringTag)).toBe(
      Reflect.get(reference, Symbol.toStringTag)
    );
  }

  const oracleConstructor = Reflect.get(expected, 'BigNumber');
  const isOracleDecimal = Reflect.get(oracleConstructor, 'isDecimal');
  const sharedInputs = [
    new Decimal('Infinity'),
    oracle.bignumber('NaN'),
    null,
    undefined,
    3,
    {},
    { isBigNumber: true },
    { toStringTag: '[object Decimal]' },
    { [Symbol.toStringTag]: 'Decimal' },
  ];
  for (const constructor of [compat.BigNumber, actual.BigNumber]) {
    const isDecimal = Reflect.get(constructor, 'isDecimal');
    expect(Reflect.apply(isDecimal, constructor, [compat.bignumber(1)])).toBe(true);
    expect(Reflect.apply(isDecimal, constructor, [actual.bignumber(1)])).toBe(true);
    for (const value of sharedInputs) {
      expect(Reflect.apply(isDecimal, constructor, [value])).toBe(
        Reflect.apply(isOracleDecimal, oracleConstructor, [value])
      );
    }
  }
});
