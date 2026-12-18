import { bignumber as nativeBignumber, matrix } from '@danielsimonjr/mathts-functions';
import { createCompatBignumberShim } from '../../../src/bignumber/bignumber.js';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';
import { createInstanceBigNumberClass } from '../../../src/bignumber/compat-bignumber-instance.js';

it('routes Decimal constructor operations through the native bridge', () => {
  const Decimal = createInstanceBigNumberClass(() => ({ precision: 8 }));
  const reference = Reflect.get(oracle.create(oracle.all, { precision: 8 }), 'BigNumber');
  for (const [name, args] of [
    ['add', ['1.25', '-2.5']],
    ['sub', ['-0', '0']],
    ['mul', ['-0', '2']],
    ['div', ['1', '-0']],
    ['clamp', ['12.5', '0', '10']],
    ['mod', ['-5', '3']],
    ['hypot', ['3', '4']],
    ['log', ['32', '2']],
    ['log', ['3', '1']],
    ['log', ['0', '2']],
    ['log', ['Infinity', '2']],
    ['max', ['1', '2', 'NaN']],
    ['min', ['0', '-0']],
    ['sign', ['NaN']],
    ['sign', ['-0']],
    ['abs', ['-1.25']],
    ['ceil', ['-1.25']],
    ['floor', ['-1.25']],
    ['round', ['-1.25']],
    ['trunc', ['-1.25']],
    ...[
      'sqrt',
      'cbrt',
      'exp',
      'ln',
      'log10',
      'log2',
      'acos',
      'asin',
      'asinh',
      'atan',
      'atanh',
      'cos',
      'cosh',
      'sin',
      'sinh',
      'tan',
      'tanh',
    ].map((name) => [name, ['0.5']] as const),
    ['acosh', ['2']],
  ] as const) {
    const call = (ctor: object) =>
      (Reflect.apply(Reflect.get(ctor, name), ctor, args) as { valueOf(): unknown }).valueOf();
    expect(call(Decimal), name).toBe(call(reference));
  }

  expect(new Decimal('-0').toNearest(2).valueOf()).toBe(new reference('-0').toNearest(2).valueOf());
  expect(() => new Decimal(1).toNearest(2, 10)).toThrow('[DecimalError]');
  expect(() => new Decimal(1).clamp(2, 1)).toThrow('[DecimalError]');
});

it('preserves native decimal projections through the constructor boundary', () => {
  const Decimal = createInstanceBigNumberClass(() => ({ precision: 8 }));
  const reference = Reflect.get(oracle.create(oracle.all, { precision: 8 }), 'BigNumber');
  for (const text of ['-0', '1.23456789012345e-7', '2.123e20', 'Infinity', 'NaN']) {
    const value = new Decimal(text);
    const expected = new reference(text);
    expect([value.d, value.e, value.s]).toEqual([expected.d, expected.e, expected.s]);
    expect(Number(value)).toBe(Number(expected));
    expect(Decimal.isDecimal(value)).toBe(reference.isDecimal(expected));
    expect(Decimal.isDecimal(expected)).toBe(reference.isDecimal(value));
    expect(Object.prototype.toString.call(value)).toBe(Object.prototype.toString.call(expected));
    expect(Decimal.fromJSON({ value: text }).valueOf()).toBe(
      reference.fromJSON({ value: text }).valueOf()
    );
    expect(value.toSD().valueOf()).toBe(expected.toSD().valueOf());
    expect(value.toSD(3).valueOf()).toBe(expected.toSD(3).valueOf());
    expect(value.toSD(undefined, 10).valueOf()).toBe(expected.toSD(undefined, 10).valueOf());
    expect(value.divToInt('-0').valueOf()).toBe(expected.divToInt('-0').valueOf());
    expect(value.divToInt('3').valueOf()).toBe(expected.divToInt('3').valueOf());
  }
  expect(Decimal.isDecimal(null)).toBe(reference.isDecimal(null));
  expect(() => new Decimal(1).precision(2 as never)).toThrow('[DecimalError]');
  expect(() => Decimal.random(0)).toThrow('[DecimalError]');
});

it('adopts native BigNumbers without losing the owning constructor', () => {
  const Decimal = createInstanceBigNumberClass(() => ({ precision: 8 }));
  const bignumber = createCompatBignumberShim(Decimal, (...args) =>
    Reflect.apply(nativeBignumber, undefined, args)
  );
  const reference = oracle.create(oracle.all, { precision: 8 });
  const value = new Decimal('1.234');
  expect(bignumber(value)).toBe(value);
  for (const args of [[], [12345678901234567890n], ['1.234'], [[true, '1.234']]]) {
    expect(String(Reflect.apply(bignumber, undefined, args))).toBe(
      String(Reflect.apply(reference.bignumber, reference, args))
    );
  }
  const nativeMatrix = matrix([1, 2]);
  const converted = bignumber(nativeMatrix) as { get(index: number[]): object };
  expect(converted.get([0]).constructor).toBe(Decimal);
  expect(String(converted)).toBe(String(reference.bignumber(reference.matrix([1, 2]))));
});
