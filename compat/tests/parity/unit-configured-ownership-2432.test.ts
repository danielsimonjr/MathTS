import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('keeps each configured Unit on the public constructor of its own instance', () => {
  function inspect(api: object) {
    const Unit = Reflect.get(api, 'Unit') as typeof mathjs.Unit;
    const unit = Reflect.get(api, 'unit') as typeof mathjs.unit;
    const add = Reflect.get(api, 'add') as typeof mathjs.add;
    const source = unit('2 cm');
    const revived = JSON.parse(JSON.stringify(source), Reflect.get(api, 'reviver'));
    const values = [source, new Unit(2, 'cm'), add(source, unit('3 cm')), revived];
    for (const value of values) {
      expect(value.constructor === Unit).toBe(true);
      expect(Object.getPrototypeOf(value) === Unit.prototype).toBe(true);
    }
    return values.map(String);
  }

  expect(inspect(compat.default)).toEqual(inspect(mathjs.create(mathjs.all)));
  const config = { number: 'BigNumber', precision: 32 } as const;
  const instance = compat.create(compat.all, config);
  expect(inspect(instance)).toEqual(inspect(mathjs.create(mathjs.all, config)));
  expect(instance.Unit.prototype === compat.default.Unit.prototype).toBe(false);
});
