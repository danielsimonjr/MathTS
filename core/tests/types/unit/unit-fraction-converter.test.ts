import { describe, expect, it } from 'vitest';
import { BigNumber } from '../../../src/types/bignumber/bignumber.js';
import { Complex } from '../../../src/types/complex/complex.js';
import { Fraction } from '../../../src/types/fraction/fraction.js';
import { Unit } from '../../../src/types/unit/unit-reexports.js';

describe('Unit.typeConverters.BigNumber (#1551)', () => {
  it('converts a MathTS Fraction through numerator/denominator', () => {
    const convert = Unit.typeConverters.BigNumber;
    const third = convert(new Fraction(1n, 3n));
    expect(third.toString()).toBe(new BigNumber('1').div('3').toString());
    const neg = convert(new Fraction(-5n, 2n));
    expect(neg.toString()).toBe(new BigNumber('-5').div('2').toString());
  });

  it('does not read fraction.js n/d/s fields', () => {
    const convert = Unit.typeConverters.BigNumber;
    const fake = {
      isFraction: true,
      n: undefined,
      d: undefined,
      s: undefined,
      numerator: 2n,
      denominator: 5n,
    };
    const value: unknown = Reflect.apply(convert, undefined, [fake]);
    if (!(value instanceof BigNumber)) throw new TypeError('Expected a BigNumber');
    expect(value.toString()).toBe(new BigNumber('2').div('5').toString());
  });
});

describe('Unit.typeConverters.Fraction', () => {
  it('uses the integer value of a boolean or Complex magnitude', () => {
    const convert = Unit.typeConverters.Fraction;
    expect(convert(true)).toEqual(new Fraction(1));
    expect(convert(false)).toEqual(new Fraction(0));
    expect(convert(new Complex(3, 4))).toEqual(new Fraction(5));
    expect(() => convert(new Complex(0.5, 0))).toThrow(RangeError);
  });
});
