import * as compat from '@danielsimonjr/mathts-compat';
import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches MathJS BigNumber static reflection on named, default, and configured instances', () => {
  const configured = compat.create(compat.all);
  const reference = mathjs.create(mathjs.all);
  const expectedKeys = Object.keys(Reflect.get(mathjs, 'BigNumber'));

  for (const [candidate, oracle] of [
    [compat, mathjs],
    [compat.default, reference],
    [configured, reference],
  ] as const) {
    const BigNumber = candidate.BigNumber;
    expect(Object.keys(BigNumber)).toEqual(expectedKeys);

    const descriptor = Object.getOwnPropertyDescriptor(BigNumber, 'precision');
    const oracleDescriptor = Object.getOwnPropertyDescriptor(
      Reflect.get(oracle, 'BigNumber'),
      'precision'
    );
    expect(descriptor).toEqual(oracleDescriptor);

    const originalPrecision = BigNumber.precision;
    try {
      expect(Reflect.set(BigNumber, 'precision', originalPrecision + 1)).toBe(true);
      expect(BigNumber.precision).toBe(originalPrecision + 1);
    } finally {
      Reflect.set(BigNumber, 'precision', originalPrecision);
    }

    const value = new BigNumber(2);
    expect(value.constructor).toBe(BigNumber);
    const Clone = BigNumber.clone();
    expect(new Clone(2).constructor).toBe(Clone);
    expect(Clone.precision).toBe(BigNumber.precision);
    expect(Object.getOwnPropertyDescriptor(Clone, 'precision')).toEqual(descriptor);
  }

  configured.config({ precision: 35 });
  reference.config({ precision: 35 });
  expect(Object.getOwnPropertyDescriptor(configured.BigNumber, 'precision')).toEqual(
    Object.getOwnPropertyDescriptor(Reflect.get(reference, 'BigNumber'), 'precision')
  );

  expect(Object.getOwnPropertyDescriptor(NativeBigNumber, 'precision')?.enumerable).toBe(false);
});
