import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';
import { createInstanceBigNumberClass } from '../../../src/bignumber/compat-bignumber-instance.js';

it('sets Decimal constructor settings independently of math and native configuration', () => {
  const math = compat.create(compat.all, { precision: 12 });
  const reference = oracle.create(oracle.all, { precision: 12 });
  const Decimal = math.BigNumber;
  const expected = Reflect.get(reference, 'BigNumber');
  const nativeConfig = NativeBigNumber.config();
  const settings = {
    precision: 3,
    rounding: 1,
    toExpNeg: -2,
    toExpPos: 3,
    maxE: 18,
    minE: -12,
    modulo: 1,
    crypto: 1,
  } as const;

  expect(Decimal.config).toBe(Decimal.set);
  expect(Object.keys(Decimal)).toContain('config');
  expect(Object.keys(Decimal)).toContain('set');
  expect(Decimal.config(settings)).toBe(Decimal);
  expect(expected.config(settings)).toBe(expected);
  for (const key of Object.keys(settings)) {
    expect(Reflect.get(Decimal, key), key).toBe(Reflect.get(expected, key));
  }
  for (const value of ['1e80', '1e-19', '5000', '0.005', '1.25']) {
    expect(math.bignumber(value).valueOf()).toBe(reference.bignumber(value).valueOf());
  }
  expect(math.bignumber(2).div(3).valueOf()).toBe(reference.bignumber(2).div(3).valueOf());
  expect(math.bignumber('1e12').mul('1e12').valueOf()).toBe(
    reference.bignumber('1e12').mul('1e12').valueOf()
  );
  expect(math.bignumber(-5).mod(3).valueOf()).toBe(reference.bignumber(-5).mod(3).valueOf());
  expect(math.config().precision).toBe(12);
  expect(compat.create(compat.all).BigNumber.crypto).toBe(false);
  expect(NativeBigNumber.config()).toEqual(nativeConfig);
});

it('validates Decimal settings in the MathJS order and resets defaults', () => {
  const Decimal = createInstanceBigNumberClass(() => ({ precision: 8 }));
  const expected = Reflect.get(oracle.create(oracle.all, { precision: 8 }), 'BigNumber');
  for (const settings of [
    undefined,
    null,
    1,
    { rounding: 9, precision: 4 },
    { precision: '4' },
    { toExpNeg: 1 },
    { toExpPos: -1 },
    { maxE: -1 },
    { minE: 1 },
    { modulo: 10 },
    { crypto: 2 },
  ]) {
    let message = '';
    try {
      expected.set(settings);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/^\[DecimalError\]/);
    expect(() => Reflect.apply(Decimal.set, Decimal, [settings])).toThrow(message);
    expect(Decimal.precision).toBe(expected.precision);
  }

  const inherited = Object.create({ precision: 7 });
  Decimal.set(inherited);
  expected.set(inherited);
  expect(Decimal.precision).toBe(7);
  expect(Decimal.set({ defaults: true, precision: 5, crypto: false })).toBe(Decimal);
  expected.set({ defaults: true, precision: 5, crypto: false });
  for (const key of [
    'precision',
    'rounding',
    'toExpNeg',
    'toExpPos',
    'maxE',
    'minE',
    'modulo',
    'crypto',
  ]) {
    expect(Reflect.get(Decimal, key), key).toBe(Reflect.get(expected, key));
  }
});

it('uses the named Decimal settings for direct values and the named arithmetic functions', () => {
  const Decimal = compat.BigNumber;
  const expected = Reflect.get(oracle, 'BigNumber');
  const previous = Object.fromEntries(
    ['precision', 'rounding', 'modulo'].map((key) => [key, Reflect.get(Decimal, key)])
  );
  const expectedPrevious = Object.fromEntries(
    ['precision', 'rounding', 'modulo'].map((key) => [key, Reflect.get(expected, key)])
  );
  const nativeConfig = NativeBigNumber.config();
  const isolated = compat.create(compat.all);
  const value = compat.bignumber(2);
  const expectedValue = oracle.bignumber(2);
  const settings = { precision: 3, rounding: 1, modulo: 1 };

  try {
    expect(Decimal.set(settings)).toBe(Decimal);
    expect(expected.set(settings)).toBe(expected);
    expect(value.constructor).toBe(Decimal);
    expect(value.div(3).valueOf()).toBe(expectedValue.div(3).valueOf());
    expect(String(compat.divide(value, compat.bignumber(3)))).toBe(
      String(oracle.divide(expectedValue, oracle.bignumber(3)))
    );
    expect(compat.bignumber(-5).mod(3).valueOf()).toBe(oracle.bignumber(-5).mod(3).valueOf());
    expect(isolated.BigNumber.precision).toBe(64);
    expect(NativeBigNumber.config()).toEqual(nativeConfig);
  } finally {
    Decimal.config(previous);
    expected.config(expectedPrevious);
  }
});
