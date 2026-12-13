import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

const roundingConstants = [
  'ROUND_UP',
  'ROUND_DOWN',
  'ROUND_CEIL',
  'ROUND_FLOOR',
  'ROUND_HALF_UP',
  'ROUND_HALF_DOWN',
  'ROUND_HALF_EVEN',
  'ROUND_HALF_CEIL',
  'ROUND_HALF_FLOOR',
  'EUCLID',
] as const;

it('matches Decimal rounding constants on default and configured constructors', () => {
  const actual = [compat.BigNumber, compat.create(compat.all, { precision: 12 }).BigNumber];
  const expected = [
    Reflect.get(oracle, 'BigNumber'),
    Reflect.get(oracle.create(oracle.all, { precision: 12 }), 'BigNumber'),
  ];
  for (const [index, constructor] of actual.entries()) {
    for (const name of roundingConstants) {
      expect(Object.getOwnPropertyDescriptor(constructor, name), name).toEqual(
        Object.getOwnPropertyDescriptor(expected[index], name)
      );
    }
  }
});

it('keeps mutable rounding constants local to their own constructor', () => {
  const first = compat.create(compat.all).BigNumber;
  const second = compat.create(compat.all).BigNumber;
  first.ROUND_HALF_EVEN = first.ROUND_UP;
  expect(first.ROUND_HALF_EVEN).toBe(0);
  expect(second.ROUND_HALF_EVEN).toBe(6);
  expect(compat.BigNumber.ROUND_HALF_EVEN).toBe(6);
});
