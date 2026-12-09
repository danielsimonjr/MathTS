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

function isBigNumberCtor(value: unknown): value is typeof compat.BigNumber {
  return typeof value === 'function';
}

it('matches mathjs Decimal subclass constructor ownership', () => {
  const oracleCtor = Reflect.get(mathjs, 'BigNumber');
  if (!isBigNumberCtor(oracleCtor)) throw new TypeError('mathjs BigNumber');
  class DecimalSubclass extends compat.BigNumber {}
  class OracleSubclass extends oracleCtor {}
  const value = new DecimalSubclass(2);
  const oracle = new OracleSubclass(2);
  expect(value.constructor).toBe(compat.BigNumber);
  expect(oracle.constructor).toBe(oracleCtor);
  expect(value).toBeInstanceOf(DecimalSubclass);
  expect(oracle).toBeInstanceOf(OracleSubclass);
  const sum = value.plus(3);
  const oracleSum = oracle.plus(3);
  expect(sum).toBeInstanceOf(compat.BigNumber);
  expect(oracleSum).toBeInstanceOf(oracleCtor);
  expect(sum).not.toBeInstanceOf(DecimalSubclass);
  expect(oracleSum).not.toBeInstanceOf(OracleSubclass);
});
