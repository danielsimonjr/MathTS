import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('keeps BigNumber constructor ownership on values and clones', () => {
  const oracle = Reflect.get(mathjs, 'BigNumber');
  for (const api of [compat, compat.default, compat.create(compat.all)]) {
    const BigNumber = api.BigNumber;
    expect(Object.hasOwn(BigNumber.prototype, 'constructor')).toBe(
      Object.hasOwn(oracle.prototype, 'constructor')
    );
    for (const value of [new BigNumber(2), Reflect.apply(BigNumber, undefined, [2])]) {
      expect(Object.hasOwn(value, 'constructor')).toBe(true);
      expect(value.constructor).toBe(BigNumber);
      expect(value.plus(3).toString()).toBe('5');
    }

    const Clone = BigNumber.clone();
    expect(Object.hasOwn(Clone.prototype, 'constructor')).toBe(
      Object.hasOwn(oracle.clone().prototype, 'constructor')
    );
    expect(new Clone(2).constructor).toBe(Clone);
  }
});

it('keeps the MathTS subclass constructor available to the decimal owner', () => {
  class DecimalSubclass extends compat.BigNumber {}
  const value = new DecimalSubclass(2);
  expect(value.constructor).toBe(DecimalSubclass);
  expect(value).toBeInstanceOf(DecimalSubclass);
  expect(value.plus(3)).toBeInstanceOf(DecimalSubclass);
});
