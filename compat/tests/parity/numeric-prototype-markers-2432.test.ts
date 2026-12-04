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

  expect(configured.bignumber(2).toJSON()).toEqual({ mathjs: 'BigNumber', value: '2' });
  const Clone = configured.BigNumber.clone();
  expect(new Clone(2).toJSON()).toBe('2');
  expect(configured.fraction(1, 2).toJSON()).toEqual({ mathjs: 'Fraction', n: '1', d: '2' });
  expect(Reflect.get(new NativeBigNumber(2).toJSON(), 'mathts')).toBe('BigNumber');
  expect(Reflect.get(new NativeFraction(1n, 2n).toJSON(), 'mathts')).toBe('Fraction');
});
