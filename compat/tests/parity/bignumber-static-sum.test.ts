import { expect, it, vi } from 'vitest';
import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import Decimal from 'decimal.js';

const nativeOnly = new Proxy(Decimal, {
  get(target, key, receiver) {
    if (key === 'clone') throw new Error('Unexpected fallback for a native special value');
    return Reflect.get(target, key, receiver);
  },
});

it('sums decimals at their constructor precision, including cancellation and signed zero', () => {
  const actual = compat.create(compat.all).BigNumber;
  const expected = Reflect.get(mathjs.create(mathjs.all), 'BigNumber');
  const nativeConfig = NativeBigNumber.config();
  const cases = [
    ['1234', '-1234', '0.12345'],
    [-0, -0],
    [-0, 0],
    [1, -1],
    [NaN, 'invalid'],
    [Infinity, -Infinity, 'invalid'],
    ['1e1000000', '1', '-1e1000000'],
    ['1e1000000', '-1e1000000', '1'],
    ['1e9000000000000000', '1e9000000000000000', '-1e9000000000000000'],
  ];
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    actual.set({ precision: 3, rounding });
    expected.set({ precision: 3, rounding });
    for (const inputs of cases) {
      expect(actual.sum(...inputs).valueOf(), JSON.stringify(inputs)).toBe(
        expected.sum(...inputs).valueOf()
      );
    }
  }
  const bounds = { precision: 1, rounding: 0, minE: -2, maxE: 2 } as const;
  actual.set(bounds);
  expected.set(bounds);
  const bounded = ['-25811e11', '-5399e-11', '13619e15'];
  expect(actual.sum(...bounded).valueOf()).toBe(expected.sum(...bounded).valueOf());
  expect(() => actual.sum()).toThrow('[DecimalError] Invalid argument: undefined');
  expect(compat.BigNumber.sum('0.125', '0.375').valueOf()).toBe('0.5');
  expect(NativeBigNumber.config()).toEqual(nativeConfig);
});

it('uses native special-value addition with the Decimal constructor’s input order', () => {
  const actual = compat.BigNumber.clone({ precision: 3 });
  const expected = Reflect.get(mathjs, 'BigNumber').clone({ precision: 3 });
  expect(
    factory_compatBridge
      .sumDecimal(compat.BigNumber, [1, Infinity, -Infinity], nativeOnly)
      .toString()
  ).toBe('NaN');
  const specs = [
    [1, Infinity, 4],
    ['+Infinity', -12, 'Infinity'],
    [-Infinity, -Infinity],
    ['1', '-Infinity', Infinity, 'invalid'],
    [Infinity, '-NaN', 'invalid'],
    [1, NaN, 'invalid'],
    [Infinity, '-1e9000000000000001'],
  ];
  for (const inputs of specs) {
    expect(actual.sum(...inputs).valueOf()).toBe(expected.sum(...inputs).valueOf());
  }
  expect(() => actual.sum(Infinity, 'invalid')).toThrow('[DecimalError] Invalid argument: invalid');
  expect(() => expected.sum(Infinity, 'invalid')).toThrow(
    '[DecimalError] Invalid argument: invalid'
  );

  const nativeConfig = NativeBigNumber.config();
  try {
    NativeBigNumber.config({ maxExponent: 2 });
    for (const value of [-1000, -1000n, '-1000']) {
      expect(actual.sum(Infinity, value).valueOf()).toBe(expected.sum(Infinity, value).valueOf());
    }
  } finally {
    NativeBigNumber.config(nativeConfig);
  }
});

it('keeps exact zero literals native and underflowed nonzero literals on bounded alignment', () => {
  for (const literal of [
    '0',
    '+0',
    '-0',
    '0.000',
    '-00_0.0_0E+3_2',
    '-0e22222',
    '0x0',
    '-0b0',
    '0o0',
    '-0x0.0p-7',
  ]) {
    const sum = factory_compatBridge.sumDecimal(compat.BigNumber, [-0, literal], nativeOnly);
    expect(new compat.BigNumber(sum).valueOf()).toBe(
      Reflect.get(mathjs, 'BigNumber').sum(-0, literal).valueOf()
    );
  }
  const input = '-1e-9000000000000001';
  expect(() => factory_compatBridge.sumDecimal(compat.BigNumber, [0, input], nativeOnly)).toThrow(
    'Unexpected fallback'
  );
  expect(compat.BigNumber.sum(0, input).valueOf()).toBe('-0');
});

it('sums finite terms natively across custom exponent bounds and rounds once', () => {
  for (const precision of [1, 3, 9]) {
    for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
      const settings = { minE: -2, maxE: 2, precision, rounding };
      const actual = compat.create(compat.all).BigNumber;
      actual.set(settings);
      const expected = Reflect.get(mathjs, 'BigNumber').clone(settings);
      for (const inputs of [
        ['-0'],
        ['-.001'],
        ['999'],
        ['9999'],
        ['-9999'],
        ['NaN'],
        ['Infinity'],
        ['100', '900', '-900'],
        ['.01', '-.011'],
        ['100', '-100'],
        ['-0', '.01'],
        ['123.45', '-123.44', '1'],
        ['9999', '-999'],
        ['1', '1e4', '-1e4'],
        ['1e4', '-1e4', '1'],
        ['0', '-1e-4'],
        ['0', '.009', '.009'],
        ['999', '1000', '-999'],
        ['0', '-1000'],
        ['0', '-1000', '1000'],
        [-0.01, 0.009],
        [-0.01, -1000],
        [1, 1000, -1000],
        [0, 0.002, 0.002, 0.002, 0.002, 0.002],
        [0, -Number.MIN_VALUE],
        [0, Number.MIN_VALUE, -Number.MIN_VALUE],
        [-0, -0],
      ]) {
        const native = new actual(factory_compatBridge.sumDecimal(actual, inputs, nativeOnly));
        expect(native.valueOf()).toBe(expected.sum(...inputs).valueOf());
        expect(actual.sum(...inputs).valueOf()).toBe(native.valueOf());
      }
    }
  }
});

it('uses native sums for later exact zeros under custom exponent bounds', () => {
  const settings = { minE: -2, maxE: 2, precision: 3 };
  const actual = compat.create(compat.all).BigNumber;
  const oracle = Reflect.get(mathjs, 'BigNumber');
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    actual.set({ ...settings, rounding });
    const expected = oracle.clone({ ...settings, rounding });
    for (const tail of [0, -0, 0n, '0e50', '-0e-50', '0x0', '-0b0']) {
      for (const first of [0, -0, '0.01', '-0.01', '0.009', 1, -1]) {
        const inputs = [first, tail];
        const result = factory_compatBridge.sumDecimal(actual, inputs, nativeOnly);
        expect(new actual(result).valueOf()).toBe(expected.sum(...inputs).valueOf());
      }
    }
  }
});

it('uses native sums for explicit infinities and NaN under custom bounds', () => {
  const settings = { minE: -2, maxE: 2, precision: 3 };
  const actual = compat.create(compat.all).BigNumber;
  actual.set(settings);
  const expected = Reflect.get(mathjs, 'BigNumber').clone(settings);
  for (const inputs of [
    [1, Infinity, 2],
    [1, '+Infinity', 2],
    [-1, '-Infinity', 2],
    [Infinity, '-Infinity', 'invalid'],
    [1, NaN, 'invalid'],
    [1, '-NaN', 'invalid'],
  ]) {
    const result = factory_compatBridge.sumDecimal(actual, inputs, nativeOnly);
    expect(new actual(result).valueOf()).toBe(expected.sum(...inputs).valueOf());
  }
});

it('defers wide alignment and clamped nondecimal literals under custom exponent bounds', () => {
  const settings = { minE: -2, maxE: 2, precision: 3 };
  const actual = compat.create(compat.all).BigNumber;
  actual.set(settings);
  const expected = Reflect.get(mathjs, 'BigNumber').clone(settings);
  for (const tail of [1e100, '1e100000', '0x1000', '0b1111111111', '0.0_0_9']) {
    const inputs = [-0.01, tail];
    expect(() => factory_compatBridge.sumDecimal(actual, inputs, nativeOnly)).toThrow(
      'Unexpected fallback'
    );
    expect(actual.sum(...inputs).valueOf()).toBe(expected.sum(...inputs).valueOf());
  }
});

it('preserves constructor rejection of boxed numbers and malformed strings before fallback', () => {
  const actual = compat.create(compat.all).BigNumber;
  actual.set({ minE: -2, maxE: 2 });
  const expected = Reflect.get(mathjs, 'BigNumber').clone({ minE: -2, maxE: 2 });
  for (const input of [Object(1000), '1eX']) {
    const message = '[DecimalError] Invalid argument: ' + input;
    expect(() => expected.sum(1, input)).toThrow(message);
    expect(() => factory_compatBridge.sumDecimal(actual, [1, input], nativeOnly)).toThrow(message);
  }
});

it('aligns decimal words exactly through the precision-dependent cutoff', () => {
  for (const precision of [7, 8]) {
    const wordGap = Math.ceil(precision / 7) + 1;
    for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
      const settings = { precision, rounding };
      const actual = compat.create(compat.all).BigNumber;
      actual.set(settings);
      const expected = Reflect.get(mathjs, 'BigNumber').clone(settings);
      for (const order of [-29, -1, 0, 6]) {
        for (const sign of ['', '-']) {
          const small = sign + '1.23456785e' + order;
          const exponent = order + 7 * (wordGap + (sign === '-' ? 1 : 0));
          const inputs = ['1e' + exponent, small, '-1e' + exponent];
          const native = factory_compatBridge.sumDecimal(actual, inputs, nativeOnly);
          expect(new actual(native).valueOf()).toBe(expected.sum(...inputs).valueOf());
          expect(actual.sum(...inputs).valueOf()).toBe(
            new expected(small).toSD(precision, rounding).valueOf()
          );

          const distant = ['1e' + (exponent + 7), small, '-1e' + (exponent + 7)];
          expect(() => factory_compatBridge.sumDecimal(actual, distant, nativeOnly)).toThrow(
            'Unexpected fallback'
          );
          expect(actual.sum(...distant).valueOf()).toBe(expected.sum(...distant).valueOf());
        }
      }
    }
  }
});

it('restores native precision and retries Decimal alignment when the engine rejects a coefficient', () => {
  const precision = NativeBigNumber.precision;
  const add = vi.spyOn(NativeBigNumber.prototype, 'add').mockImplementationOnce(() => {
    throw new RangeError('Maximum BigInt size exceeded');
  });
  try {
    const reference = new Proxy(Decimal, {
      get(target, key, receiver) {
        if (key === 'clone') expect(NativeBigNumber.precision).toBe(precision);
        return Reflect.get(target, key, receiver);
      },
    });
    const inputs = ['1e14', '0.125', '-1e14'];
    expect(factory_compatBridge.sumDecimal(compat.BigNumber, inputs, reference)).toBe('0.125');
    expect(add).toHaveBeenCalled();
    expect(NativeBigNumber.precision).toBe(precision);
  } finally {
    add.mockRestore();
  }
});
