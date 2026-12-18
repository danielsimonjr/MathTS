import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const names = [
  'e',
  'pi',
  'phi',
  'tau',
  'LN2',
  'LN10',
  'LOG2E',
  'LOG10E',
  'SQRT1_2',
  'SQRT2',
  'NaN',
  'Infinity',
] as const;

it.each(['assignment', 'import'])(
  'preserves the configured constant owner after %s',
  (operation) => {
    const shim = compat.create(compat.all);
    for (const math of [shim, mathjs.create(mathjs.all)]) {
      const descriptors = Object.getOwnPropertyDescriptors(math);
      for (const name of names) {
        const descriptor = descriptors[name];
        expect([
          descriptor.enumerable,
          descriptor.configurable,
          typeof descriptor.get,
          typeof descriptor.set,
        ]).toEqual([true, true, 'function', 'function']);
        if (operation === 'import') math.import({ [name]: 123 }, { override: true });
        else Reflect.set(math, name, 123);
        expect(Object.getOwnPropertyDescriptor(math, name)?.get).toBe(descriptor.get);
        expect(Reflect.get(math, name)).toBe(123);
      }
      expect(math.evaluate('pi')).toBe(123);
      math.config({ precision: 30, number: 'BigNumber' });
      for (const name of names) {
        const changed = Object.getOwnPropertyDescriptor(math, name)?.get !== descriptors[name].get;
        expect(changed).toBe(math !== shim && operation === 'assignment');
        if (operation === 'import') expect(Reflect.get(math, name)).toBe(123);
        else expect(Reflect.get(math, name)).toHaveProperty('isBigNumber', true);
      }
    }
  }
);

it('keeps writes isolated through inherited, sealed, and frozen instances', () => {
  const math = compat.create(compat.all);
  const child = Object.create(math);
  child.pi = 41;
  expect(Object.hasOwn(child, 'pi')).toBe(true);
  expect(math.pi).toBe(Math.PI);
  const own = Object.getOwnPropertyDescriptor(math, 'pi');
  math.config({ matrix: 'Array' });
  expect(Object.getOwnPropertyDescriptor(math, 'pi')?.get).toBe(own?.get);
  Object.seal(math);
  Reflect.set(math, 'pi', 17);
  math.config({ precision: 40 });
  expect(math.pi).toBe(Math.PI);
  Object.freeze(math);
  expect(() => Reflect.set(math, 'pi', 1)).toThrow(TypeError);
});

it('restores the configured imaginary constant after assignment and keeps imported overrides', () => {
  for (const math of [compat.create(compat.all), mathjs.create(mathjs.all)]) {
    const initial = math.i;
    expect(initial).toBeInstanceOf(Reflect.get(math, 'Complex'));
    expect(Object.getOwnPropertyDescriptor(math, 'i')).toMatchObject({
      enumerable: true,
      configurable: true,
      get: expect.any(Function),
      set: expect.any(Function),
    });

    Reflect.set(math, 'i', 17);
    expect(math.i).toBe(17);
    math.config({});
    expect(math.i).toBe(initial);

    math.import({ i: 23 }, { override: true });
    math.config({ precision: 36, number: 'BigNumber' });
    expect(math.i).toBe(23);
    expect(math.evaluate('i')).toBe(23);
  }
});
