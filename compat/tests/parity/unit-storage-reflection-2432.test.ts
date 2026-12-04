import * as compat from '@danielsimonjr/mathts-compat';
import { Unit as NativeUnit } from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('exposes the MathJS Unit own fields across construction, parsing, and cloning', () => {
  const oracle = mathjs.create(mathjs.all);
  const probe = (api: object) => {
    const unit = Reflect.get(api, 'unit') as typeof mathjs.unit;
    const Unit = Reflect.get(api, 'Unit') as typeof mathjs.Unit;
    const length = unit('2.5 cm');
    return [new Unit(2.5, 'cm'), length, length.clone(), length.to('m')].map((value) => ({
      keys: Object.keys(value).sort(),
      metres: value.toNumeric('m'),
      json: JSON.stringify(value),
    }));
  };

  for (const api of [compat, compat.default, compat.create(compat.all)]) {
    expect(probe(api)).toEqual(probe(oracle));
  }
  const native = new NativeUnit(2.5, 'cm');
  expect(Object.keys(native)).toContain('cycles');
  expect(Object.keys(native)).toContain('_exactSI');
  expect(native.toNumeric('m')).toBe(0.025);
});
