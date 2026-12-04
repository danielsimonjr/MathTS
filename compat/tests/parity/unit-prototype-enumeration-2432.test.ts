import * as compat from '@danielsimonjr/mathts-compat';
import { Unit as NativeUnit } from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('enumerates only MathJS Unit prototype members in MathJS order', () => {
  for (const api of [compat, compat.default, compat.create(compat.all)]) {
    expect(Object.keys(api.Unit.prototype)).toEqual(Object.keys(mathjs.Unit.prototype));
    expect(api.add(api.unit('2 m'), api.unit('3 m')).toNumeric('m')).toBe(5);
  }

  expect(Object.keys(NativeUnit.prototype)).toEqual(expect.arrayContaining(['exactScale', 'add']));
});
