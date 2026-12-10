import { expect, it } from 'vitest';
import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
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
  const underflow = factory_compatBridge.sumDecimal(compat.BigNumber, [0, input], nativeOnly);
  expect(new compat.BigNumber(underflow).valueOf()).toBe('-0');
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

it('sums decimal literals beyond custom exponent bounds natively', () => {
  const settings = { minE: -2, maxE: 2, precision: 3 };
  const actual = compat.create(compat.all).BigNumber;
  actual.set(settings);
  const expected = Reflect.get(mathjs, 'BigNumber').clone(settings);
  for (const inputs of [
    [-0.01, 1e100],
    [-0.01, '1e100000'],
    [-0.01, '0.0_0_9'],
    [1, '1e100000', '-1e100000'],
    ['-0.5', '-1e-50'],
    [Infinity, '-1e9000000000000001'],
  ]) {
    const native = factory_compatBridge.sumDecimal(actual, inputs, nativeOnly);
    expect(new actual(native).valueOf(), JSON.stringify(inputs)).toBe(
      expected.sum(...inputs).valueOf()
    );
  }
});

it('handles nonzero radix literals natively with per-step rounding', () => {
  const settings = { minE: -2, maxE: 2, precision: 3 };
  const actual = compat.create(compat.all).BigNumber;
  actual.set(settings);
  const expected = Reflect.get(mathjs, 'BigNumber').clone(settings);
  for (const tail of ['0x1000', '0b1111111111']) {
    const inputs = [-0.01, tail];
    const native = factory_compatBridge.sumDecimal(actual, inputs, nativeOnly);
    expect(new actual(native).valueOf()).toBe(expected.sum(...inputs).valueOf());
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

          // Beyond the cutoff decimal.js keeps only the small term's leading base-1e7 word.
          for (const shift of [7, 14, 700]) {
            const distant = ['1e' + (exponent + shift), small, '-1e' + (exponent + shift)];
            const result = factory_compatBridge.sumDecimal(actual, distant, nativeOnly);
            expect(new actual(result).valueOf()).toBe(expected.sum(...distant).valueOf());
          }
        }
      }
    }
  }
});

it('reproduces decimal.js word truncation natively for wide alignments', () => {
  const oracle = Reflect.get(mathjs.create(mathjs.all), 'BigNumber');
  const cases = [
    ['1e50', '1.2345678901234567e-40', '-1e50'],
    ['1e-100', '1e100', '-1e100'],
    ['-1e-100', '1e100', '-1e100'],
    ['1.234567890123456789e-30', '-9.87654321e40', '9.87654321e40', '5e-31'],
    ['123456789.123456789', '-1e60', '1e60', '-123456789.123456789'],
    ['7e-1000000', '3e1000000', '-3e1000000', '-7e-1000000'],
    [1, '1e-5000', '-1'],
  ];
  for (const precision of [1, 7, 8, 20, 100])
    for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
      const actual = compat.create(compat.all).BigNumber;
      actual.set({ precision, rounding });
      const expected = oracle.clone({ precision, rounding });
      for (const inputs of cases) {
        const native = factory_compatBridge.sumDecimal(actual, inputs, nativeOnly);
        expect(new actual(native).valueOf(), `${precision}/${rounding} ${inputs}`).toBe(
          expected.sum(...inputs).valueOf()
        );
        expect(actual.sum(...inputs).valueOf()).toBe(expected.sum(...inputs).valueOf());
      }
    }
});

it('keeps signed underflow and overflow of the rounded sum', () => {
  const settings = { minE: -3, maxE: 3, precision: 2 };
  const oracle = Reflect.get(mathjs, 'BigNumber');
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    const actual = compat.create(compat.all).BigNumber;
    actual.set({ ...settings, rounding });
    const expected = oracle.clone({ ...settings, rounding });
    for (const inputs of [
      ['0.001', '-0.0019'],
      ['-0.001', '0.0009'],
      ['999', '9.6'],
      ['-999', '-9.4'],
      ['5000', '-1e9', '1e9'],
    ]) {
      const native = factory_compatBridge.sumDecimal(actual, inputs, nativeOnly);
      expect(new actual(native).valueOf()).toBe(expected.sum(...inputs).valueOf());
    }
  }
});

it('handles radix terms, wide coefficients, extreme exponents, and foreign Decimals natively', () => {
  const oracle = Reflect.get(mathjs, 'BigNumber');
  let clones = 0;
  const counting = new Proxy(Decimal, {
    get(target, key, receiver) {
      if (key === 'clone') clones++;
      return Reflect.get(target, key, receiver);
    },
  });
  const specs: [object, unknown[]][] = [
    // parseOther turns `external` on: every later step rounds (7, where the exact sum gives 6).
    [{ precision: 1, rounding: 4 }, [1, '0x4', '0.5', '0.5']],
    // The constructor bounds a radix literal; parseOther does not.
    [{ precision: 3, minE: -2, maxE: 0 }, ['0x1f', '-1e5', '1e5']],
    [{ precision: 3, minE: -2, maxE: 0 }, ['0x1f', -31]],
    [{ precision: 2000 }, ['1e1500', '1', '-1e1500']],
    [{ precision: 20 }, ['1' + '2'.repeat(800), '1']],
    [{ precision: 5, minE: -2, maxE: 2 }, [1, new Decimal('1e5'), '-1e5']],
    [{ precision: 5, minE: -2, maxE: 2 }, [new Decimal('1e5'), '-1e5']],
    [{ precision: 3, rounding: 0 }, [1, '1e-9000000000000001']],
    [{ precision: 3, rounding: 4 }, [0, '1e9000000000000001', '-1e9000000000000001']],
  ];
  for (const [settings, inputs] of specs) {
    const actual = compat.create(compat.all).BigNumber;
    actual.set(settings);
    const result = factory_compatBridge.sumDecimal(actual, inputs as string[], counting);
    expect(clones).toBe(0);
    expect(new actual(result).valueOf()).toBe(
      oracle
        .clone(settings)
        .sum(...inputs)
        .valueOf()
    );
  }
  expect(
    compat.BigNumber.clone({ precision: 1, rounding: 4 }).sum(1, '0x4', '0.5', '0.5').valueOf()
  ).toBe('7');
});

it('matches mathjs 15.3.0 across rounding modes and precisions on radix and wide sums', () => {
  const oracle = Reflect.get(mathjs, 'BigNumber');
  const radixCases = [
    ['0x1.8p1', '0b1.1p-2', '-0o7.4p3'],
    ['1', '0x10', '0.4', '0.4', '-0x11'],
    ['0x1.fffffffffffffp10', '-0x1.fffffffffffffp10', '0b0.0001p-5'],
    ['-0o123.45p-3', '0xab.cdp2', '0.123456789'],
    ['0x1p-50', '1', '-1'],
    ['1' + '9'.repeat(750), '1', '-' + '1' + '9'.repeat(750)],
  ];
  for (const precision of [1, 3, 7, 20, 64]) {
    for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
      const settings = { precision, rounding };
      const actual = compat.create(compat.all).BigNumber;
      actual.set(settings);
      const expected = oracle.clone(settings);
      for (const inputs of radixCases) {
        const native = factory_compatBridge.sumDecimal(actual, inputs, nativeOnly);
        expect(new actual(native).valueOf(), `${precision}/${rounding} ${inputs}`).toBe(
          expected.sum(...inputs).valueOf()
        );
      }
    }
  }
});

it('matches mathjs 15.3.0 for radix literals with large binary exponents', () => {
  const oracle = Reflect.get(mathjs, 'BigNumber');
  const settings = { precision: 10, rounding: 4 as const };
  const actual = compat.create(compat.all).BigNumber;
  actual.set(settings);
  const expected = oracle.clone(settings);
  for (const inputs of [
    ['0x1p1000000'],
    ['0x1p-1000000'],
    ['0x1p99999999999999999'],
    ['0x1p-99999999999999999'],
  ]) {
    expect(actual.sum(...inputs).valueOf(), JSON.stringify(inputs)).toBe(
      expected.sum(...inputs).valueOf()
    );
  }
});
