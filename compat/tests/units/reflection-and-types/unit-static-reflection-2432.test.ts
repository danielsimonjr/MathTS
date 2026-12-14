import * as compat from '@danielsimonjr/mathts-compat';
import { Unit as NativeUnit } from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches ordered Unit static properties while keeping instance registries separate', () => {
  const reference = Reflect.get(mathjs, 'Unit');
  const configured = compat.create(compat.all);
  const nativeKeys = Object.keys(NativeUnit);
  for (const { Unit, unit } of [compat, compat.default, configured]) {
    expect(Object.keys(Unit)).toEqual(Object.keys(reference));
    for (const key of Object.keys(reference)) {
      const actual = Reflect.getOwnPropertyDescriptor(Unit, key);
      const expected = Reflect.getOwnPropertyDescriptor(reference, key);
      expect({ ...actual, value: typeof actual?.value }).toEqual({
        ...expected,
        value: typeof expected?.value,
      });
    }
    const parsed = unit('2 m');
    expect(Unit.fromJSON(parsed.toJSON()).constructor === Unit).toBe(true);
  }

  expect(Reflect.get(configured.Unit, 'UNITS')).not.toBe(Reflect.get(compat.Unit, 'UNITS'));
  expect(Object.keys(NativeUnit)).toEqual(nativeKeys);
});

it('uses the public Unit validator override during registration and parsing', () => {
  for (const { Unit, unit, createUnit } of [compat, compat.create(compat.all)]) {
    const validAlpha = Reflect.get(Unit, 'isValidAlpha') as (value: string) => boolean;
    const name = 'матметр';
    try {
      Reflect.set(
        Unit,
        'isValidAlpha',
        (value: string) => validAlpha(value) || /[а-я]/iu.test(value)
      );
      createUnit(name, '1 m');
      expect(unit('1 ' + name).toNumber('m')).toBe(1);
    } finally {
      Reflect.set(Unit, 'isValidAlpha', validAlpha);
      if (Object.hasOwn(Unit.UNITS, name)) Unit.deleteUnit(name);
    }
  }
});
