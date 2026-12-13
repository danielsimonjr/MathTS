import * as compat from '@danielsimonjr/mathts-compat';
import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('clones named and instance decimal constructors with their own native working settings', () => {
  const math = compat.create(compat.all, { precision: 7 });
  const upstream = mathjs.create(mathjs.all, { precision: 7 });
  const selected = compat.create(
    { BigNumberDependencies: compat.BigNumberDependencies },
    { precision: 7 }
  );
  const selectedOracle = mathjs.create(
    { BigNumberDependencies: mathjs.BigNumberDependencies },
    { precision: 7 }
  );
  for (const [actual, expected] of [
    [compat.BigNumber, Reflect.get(mathjs, 'BigNumber')],
    [math.BigNumber, Reflect.get(upstream, 'BigNumber')],
    [selected.BigNumber, Reflect.get(selectedOracle, 'BigNumber')],
  ] as const) {
    for (const value of [
      actual(1),
      new actual(-0),
      actual(1).div(3),
      actual.fromJSON({ value: '1' }),
    ]) {
      expect(value.constructor).toBe(actual);
    }
    expect(actual(1).div(3).valueOf()).toBe(expected(1).div(3).valueOf());
    expect(JSON.stringify(actual(-0))).toBe(JSON.stringify(expected(-0)));
    const settings = { precision: 3, rounding: 1 } as const;
    const referenceSettings = { ...settings };
    const clone = actual.clone(settings);
    const reference = expected.clone(referenceSettings);
    expect(settings).toEqual(referenceSettings);
    expect(clone.name).toBe(reference.name);
    expect(clone.length).toBe(reference.length);
    expect(clone.prototype).toBe(clone.clone().prototype);
    expect(clone.prototype).toBe(actual.clone().prototype);
    expect(clone(1)).not.toBeInstanceOf(actual);
    expect(new actual(1)).toBeInstanceOf(clone);
    expect(clone(1).constructor).toBe(clone);
    expect(clone(1).div(3).constructor).toBe(clone);
    expect(clone(1).div(3).valueOf()).toBe(reference(1).div(3).valueOf());
    expect(JSON.stringify(clone(-0))).toBe(JSON.stringify(reference(-0)));
    expect(clone.clone({ defaults: true }).precision).toBe(
      reference.clone({ defaults: true }).precision
    );
    expect(clone.clone({ precision: undefined }).precision).toBe(
      reference.clone({ precision: undefined }).precision
    );
    expect(() => clone.clone({ rounding: 9 })).toThrow(
      '[DecimalError] Invalid argument: rounding: 9'
    );
    expect(actual.precision).toBe(expected.precision);
  }
});

it('keeps selected constructors independent and propagates each owner into the converter', () => {
  const factories = { bignumberDependencies: compat.bignumberDependencies };
  const first = compat.create(factories, { precision: 5 });
  const second = compat.create(factories, { precision: 9 });
  const expected = mathjs.create(mathjs.all, { precision: 5 });
  expect(first.BigNumber).not.toBe(second.BigNumber);
  expect(first.bignumber(1).constructor).toBe(first.BigNumber);
  expect(second.bignumber(1).constructor).toBe(second.BigNumber);
  expect(first.bignumber(1).div(7).valueOf()).toBe(expected.bignumber(1).div(7).valueOf());
  first.config({ precision: 13 });
  expected.config({ precision: 13 });
  expect(first.BigNumber(1).div(7).valueOf()).toBe(expected.bignumber(1).div(7).valueOf());
  expect(second.BigNumber.precision).toBe(9);
});

it('exposes fresh writable Decimal fields before reading or formatting a value', () => {
  const selected = { BigNumberDependencies: compat.BigNumberDependencies };
  const selectedOracle = { BigNumberDependencies: mathjs.BigNumberDependencies };
  for (const [actual, expected] of [
    [compat.BigNumber, Reflect.get(mathjs, 'BigNumber')],
    [compat.create(compat.all).BigNumber, Reflect.get(mathjs.create(mathjs.all), 'BigNumber')],
    [compat.create(selected).BigNumber, Reflect.get(mathjs.create(selectedOracle), 'BigNumber')],
  ] as const) {
    for (const [C, O] of [
      [actual, expected],
      [actual.clone(), expected.clone()],
    ] as const) {
      for (const input of ['0', '-0', 'NaN', 'Infinity', '-Infinity', '123.456', '1e-222']) {
        const value = new C(input);
        const reference = new O(input);
        expect(Reflect.ownKeys(value)).toEqual(Reflect.ownKeys(reference));
        expect(Object.keys(value)).toEqual(Object.keys(reference));
        const descriptors = Object.getOwnPropertyDescriptors(value);
        const oracleDescriptors = Object.getOwnPropertyDescriptors(reference);
        expect(Object.getOwnPropertyDescriptor(value, 'constructor')!.value).toBe(C);
        expect(Object.getOwnPropertyDescriptor(reference, 'constructor')!.value).toBe(O);
        expect({ ...descriptors, constructor: { ...descriptors.constructor, value: O } }).toEqual(
          oracleDescriptors
        );
        expect(Object.is(value.toJSON, value.valueOf)).toBe(reference.toJSON === reference.valueOf);
        expect(JSON.stringify(value)).toBe(JSON.stringify(reference));
        if (input === '123.456') {
          value.d![1] = reference.d![1] = 7654321;
          Reflect.set(value, 'e', 9);
          Reflect.set(reference, 'e', 9);
          Reflect.set(value, 's', -1);
          Reflect.set(reference, 's', -1);
          expect(value.plus(1).valueOf()).toBe(reference.plus(1).valueOf());
          expect(JSON.stringify(value)).toBe(JSON.stringify(reference));
        }
      }
    }
  }
});

it('copies native input storage when adopting a decimal', () => {
  const input = new NativeBigNumber(2);
  const copy = new compat.BigNumber(input);
  Reflect.set(input, '_coefficient', 7n);
  expect(input.toString()).toBe('7');
  expect(copy.d).toEqual([2]);
  expect(copy.times(3).toString()).toBe('6');
});

it.each(['2', '12345678', '-123456789012345'])(
  'reads each coefficient of %s without invoking an overridden array method',
  (input) => {
    const actual = compat.bignumber(input);
    const expected = mathjs.bignumber(input);
    const actualWords = Reflect.get(actual, 'd') as number[];
    const expectedWords = Reflect.get(expected, 'd') as number[];
    for (const words of [actualWords, expectedWords]) {
      Object.defineProperty(words, 'every', {
        get() {
          throw new Error('unexpected coefficient-array method lookup');
        },
      });
    }
    for (let i = 0; i < actualWords.length; i++) {
      actualWords[i] = expectedWords[i] = expectedWords[i] + 1;
      expect(actual.valueOf()).toBe(expected.valueOf());
      expect(actual.plus(1).valueOf()).toBe(expected.plus(1).valueOf());
    }
  }
);
