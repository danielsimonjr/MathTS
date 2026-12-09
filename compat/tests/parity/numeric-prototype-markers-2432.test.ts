import * as compat from '@danielsimonjr/mathts-compat';
import {
  BigNumber as NativeBigNumber,
  Fraction as NativeFraction,
} from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches ordered MathJS Fraction and BigNumber metadata on their public prototypes', () => {
  const configured = compat.create(compat.all);
  const reference = mathjs.create(mathjs.all);
  for (const [candidate, oracle] of [
    [compat, mathjs],
    [compat.default, reference],
    [configured, reference],
  ] as const) {
    for (const [name, marker] of [
      ['BigNumber', 'isBigNumber'],
      ['Fraction', 'isFraction'],
    ] as const) {
      const prototype = Reflect.get(candidate, name).prototype;
      const expected = Reflect.get(oracle, name).prototype;
      expect(Object.keys(prototype)).toEqual(Object.keys(expected));
      for (const key of ['type', marker, 'toJSON']) {
        const descriptor = Object.getOwnPropertyDescriptor(prototype, key);
        const oracleDescriptor = Object.getOwnPropertyDescriptor(expected, key);
        expect({ ...descriptor, value: typeof descriptor?.value }).toEqual({
          ...oracleDescriptor,
          value: typeof oracleDescriptor?.value,
        });
        if (key !== 'toJSON') expect(descriptor?.value).toBe(oracleDescriptor?.value);
      }
    }
  }

  function ownNames(value: unknown, label: string): string[] {
    if (typeof value === 'function' || (typeof value === 'object' && value !== null)) {
      return Object.getOwnPropertyNames(value);
    }
    throw new TypeError(`${label} is not an object`);
  }

  function asFunction(value: unknown, label: string): Function {
    if (typeof value !== 'function') throw new TypeError(`${label} is not a function`);
    return value;
  }

  for (const [candidate, oracle] of [
    [compat.BigNumber, Reflect.get(mathjs, 'BigNumber')],
    [configured.BigNumber, Reflect.get(reference, 'BigNumber')],
  ] as const) {
    const candidateCtor = asFunction(candidate, 'BigNumber');
    const oracleCtor = asFunction(oracle, 'BigNumber');
    expect(Object.getPrototypeOf(oracleCtor)).toBe(Function.prototype);
    expect(Object.getPrototypeOf(candidateCtor)).toBe(Function.prototype);
    expect(Reflect.get(candidateCtor, 'fromNumber')).toBeUndefined();
    expect(Reflect.get(oracleCtor, 'fromNumber')).toBeUndefined();
    expect(Object.getOwnPropertyDescriptor(candidateCtor, 'prototype')?.writable).toBe(
      Object.getOwnPropertyDescriptor(oracleCtor, 'prototype')?.writable
    );
    expect(Object.getOwnPropertyNames(candidateCtor)).toEqual(
      Object.getOwnPropertyNames(oracleCtor)
    );
  }
  for (const [candidate, oracle] of [
    [compat.Fraction, Reflect.get(mathjs, 'Fraction')],
    [configured.Fraction, Reflect.get(reference, 'Fraction')],
  ] as const) {
    const candidateCtor = asFunction(candidate, 'Fraction');
    const oracleCtor = asFunction(oracle, 'Fraction');
    expect(Object.getPrototypeOf(candidateCtor)).toBe(Function.prototype);
    expect(ownNames(candidateCtor, 'Fraction')).toEqual(ownNames(oracleCtor, 'Fraction'));
    expect(ownNames(Reflect.get(candidateCtor, 'prototype'), 'Fraction.prototype')).toEqual(
      ownNames(Reflect.get(oracleCtor, 'prototype'), 'Fraction.prototype')
    );
    expect(Object.getPrototypeOf(Reflect.get(candidateCtor, 'prototype'))).toBe(Object.prototype);
    expect(Object.getPrototypeOf(Reflect.get(oracleCtor, 'prototype'))).toBe(Object.prototype);
    const value = Reflect.construct(candidateCtor, [1, 2]);
    const oracleValue = Reflect.construct(oracleCtor, [1, 2]);
    expect(Reflect.get(value, 'numerator')).toBeUndefined();
    expect(Reflect.get(oracleValue, 'numerator')).toBeUndefined();
    expect(Reflect.get(value, 'n')).toBe(1n);
    expect(Reflect.get(value, 'd')).toBe(2n);
    const product = Reflect.apply(Reflect.get(value, 'mul'), value, [value]);
    const oracleProduct = Reflect.apply(Reflect.get(oracleValue, 'mul'), oracleValue, [
      oracleValue,
    ]);
    if (typeof product !== 'object' || product === null) throw new TypeError('product');
    if (typeof oracleProduct !== 'object' || oracleProduct === null) throw new TypeError('product');
    expect(Reflect.apply(Reflect.get(product, 'toString'), product, [])).toBe(
      Reflect.apply(Reflect.get(oracleProduct, 'toString'), oracleProduct, [])
    );
  }

  expect(configured.bignumber(2).toJSON()).toEqual({ mathjs: 'BigNumber', value: '2' });
  const Clone = configured.BigNumber.clone();
  expect(new Clone(2).toJSON()).toBe('2');
  expect(configured.fraction(1, 2).toJSON()).toEqual({ mathjs: 'Fraction', n: '1', d: '2' });
  expect(Reflect.get(new NativeBigNumber(2).toJSON(), 'mathts')).toBe('BigNumber');
  expect(Reflect.get(new NativeFraction(1n, 2n).toJSON(), 'mathts')).toBe('Fraction');
});
