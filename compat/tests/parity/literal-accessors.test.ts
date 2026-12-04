import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const names = ['true', 'false', 'null', 'version'] as const;
it.each(['assign', 'import'])(
  'keeps literal and version accessors after %s and config',
  (operation) => {
    const expected = { true: true, false: false, null: null, version: '15.3.0' };
    for (const math of [compat.create(compat.all), mathjs.create(mathjs.all)]) {
      for (const name of names) {
        const initial = Object.getOwnPropertyDescriptor(math, name);
        expect([
          initial?.configurable,
          initial?.enumerable,
          typeof initial?.get,
          typeof initial?.set,
        ]).toEqual([true, true, 'function', 'function']);
        expect(Reflect.get(math, name)).toBe(expected[name]);
        if (operation === 'assign') Reflect.set(math, name, 17);
        else math.import({ [name]: 17 }, { override: true });
        expect(Object.getOwnPropertyDescriptor(math, name)?.get).toBe(initial?.get);
        math.config({ number: 'BigNumber' });
        expect(Reflect.get(math, name)).toBe(17);
        expect(Object.getOwnPropertyDescriptor(math, name)?.get).toBe(initial?.get);
        expect(math.evaluate(name)).toBe(name === 'version' ? 17 : expected[name]);
      }
    }
  }
);

it('isolates writes through a derived object and rejects writes to frozen constants', () => {
  const math = compat.create(compat.all);
  const derived = Object.create(math);
  for (const key of names) {
    const original = Reflect.get(math, key);
    Reflect.set(derived, key, 'child');
    expect(Object.hasOwn(derived, key)).toBe(true);
    expect(Reflect.get(math, key)).toBe(original);
  }
  Object.freeze(math);
  for (const key of names) expect(() => Reflect.set(math, key, 'frozen')).toThrow(TypeError);
});
