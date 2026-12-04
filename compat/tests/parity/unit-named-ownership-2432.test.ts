import * as compat from '@danielsimonjr/mathts-compat';
import { Unit as NativeUnit } from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches the named MathJS Unit constructor for construction, arithmetic and revival', () => {
  for (const api of [compat, mathjs]) {
    const { Unit } = api;
    const original = new Unit(2, 'm');
    const add = Reflect.get(api, 'add') as (left: unknown, right: unknown) => object;
    const values = [
      original,
      api.unit('2 m'),
      add(original, original),
      JSON.parse(JSON.stringify(original), api.reviver),
    ];
    for (const value of values) {
      expect(value.constructor === Unit).toBe(true);
      expect(Object.getPrototypeOf(value) === Unit.prototype).toBe(true);
    }
  }

  expect(new NativeUnit(2, 'm').constructor === NativeUnit).toBe(true);
  expect(compat.Unit.prototype === NativeUnit.prototype).toBe(false);
  expect(compat.create(compat.all).Unit.prototype === compat.Unit.prototype).toBe(false);
});
