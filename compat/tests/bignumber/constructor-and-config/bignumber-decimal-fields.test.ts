import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches readable Decimal coefficient words, exponent, and sign', () => {
  const instances = [
    [compat, oracle],
    [compat.create(compat.all, { precision: 8 }), oracle.create(oracle.all, { precision: 8 })],
  ] as const;
  const inputs = [
    '0',
    '-0',
    'NaN',
    'Infinity',
    '-Infinity',
    '1234567',
    '12345678',
    '-123456789.01234',
    '0.00000123456789',
    '1.23456789e-9',
    '1e-8',
    '1e-7',
    '1e+28',
    '1e+140',
    '1e-140',
  ];

  for (const [actual, expected] of instances) {
    for (const input of inputs) {
      const candidate = actual.bignumber(input);
      const reference = expected.bignumber(input);
      for (const field of ['d', 'e', 's']) {
        expect(Reflect.get(candidate, field), `${input}.${field}`).toEqual(
          Reflect.get(reference, field)
        );
      }
      expect(candidate.toString()).toBe(reference.toString());
    }
  }
});

it('uses edits to decimal coefficient words, exponent, and sign in native arithmetic', () => {
  const settings = { precision: 30 };
  const math = compat.create(compat.all, settings);
  const reference = oracle.create(oracle.all, settings);
  const actual = math.BigNumber('123.456');
  const expected = Reflect.get(reference, 'BigNumber')('123.456');
  const digits = actual.d!;
  expect(Object.keys(actual)).toEqual(Object.keys(expected));
  digits[1] = 7654321;
  expected.d[1] = 7654321;
  expect(actual.d).toBe(digits);
  expect(actual.valueOf()).toBe(expected.valueOf());
  expect(math.add(actual, 1).valueOf()).toBe(reference.add(expected, 1).valueOf());

  const replacement = [987, 6543210];
  actual.d = replacement;
  expected.d = replacement.slice();
  replacement[1] = 1000000;
  expected.d[1] = 1000000;
  actual.e = expected.e = 9;
  actual.s = expected.s = -1;
  expect(actual.d).toBe(replacement);
  expect(actual.valueOf()).toBe(expected.valueOf());
  expect(actual.plus(1).valueOf()).toBe(expected.plus(1).valueOf());

  const zero = math.BigNumber(0);
  zero.s = -1;
  expect(zero.valueOf()).toBe('-0');
  expect(Object.is(zero.toNumber(), -0)).toBe(true);
});

it('distinguishes the display exponent from the coefficient position used by arithmetic', () => {
  for (const exponent of [3, -7, 13]) {
    const actual = compat.bignumber('123.456');
    const expected = oracle.bignumber('123.456');
    Reflect.set(actual, 'e', exponent);
    Reflect.set(expected, 'e', exponent);
    expect(actual.toString()).toBe(expected.toString());
    expect(actual.toNumber()).toBe(expected.toNumber());
    expect(compat.multiply(actual, 2).toString()).toBe(oracle.multiply(expected, 2).toString());
  }

  const actual = compat.bignumber('-0');
  const expected = oracle.bignumber('-0');
  Reflect.set(actual, 'e', 2);
  Reflect.set(expected, 'e', 2);
  Reflect.set(actual, 'd', [1]);
  Reflect.set(expected, 'd', [1]);
  expect(actual.valueOf()).toBe(expected.valueOf());
  expect(actual.toNumber()).toBe(expected.toNumber());
});

it('preserves an edited display order when adding or subtracting zero', () => {
  for (const precision of [2, 10]) {
    const actual = compat.create(compat.all, { precision });
    const expected = oracle.create(oracle.all, { precision });
    for (const exponent of [3, -7, 13]) {
      const left = actual.BigNumber('123.456');
      const right = expected.bignumber('123.456');
      left.e = exponent;
      Reflect.set(right, 'e', exponent);
      expect(left.plus(0).toString()).toBe(right.plus(0).toString());
      expect(left.minus(0).toString()).toBe(right.minus(0).toString());
      expect(actual.BigNumber(0).plus(left).toString()).toBe(
        expected.bignumber(0).plus(right).toString()
      );
      expect(actual.BigNumber(0).minus(left).toString()).toBe(
        expected.bignumber(0).minus(right).toString()
      );
    }
  }
});
