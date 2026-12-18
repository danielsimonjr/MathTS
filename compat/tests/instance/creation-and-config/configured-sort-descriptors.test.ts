import * as shim from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it.each(['sort', 'compareNatural'] as const)(
  'keeps the configured %s accessor through overrides',
  (key) => {
    for (const math of [shim.create(shim.all), mathjs.create(mathjs.all)]) {
      const describe = () => Object.getOwnPropertyDescriptor(math, key);
      const original = describe();
      expect(original).toMatchObject({
        enumerable: true,
        configurable: true,
        get: expect.any(Function),
        set: expect.any(Function),
      });
      const first = math[key];
      expect(math[key]).toBe(first);
      expect(describe()).toEqual(original);
      const replacement = () => 17;
      Reflect.set(math, key, replacement);
      math.config({ precision: 48 });
      expect(math[key]).toBe(replacement);
      expect(describe()).toEqual(original);
      const imported = () => 23;
      math.import({ [key]: imported }, { override: true });
      expect(math[key]).toBe(imported);
      expect(describe()).toEqual(original);
      Reflect.set(math, key, undefined);
      expect(math[key]).toBeUndefined();
      expect(describe()).toEqual(original);
    }
  }
);

it('preserves natural ordering between booleans and BigNumbers through the accessor', () => {
  const actual = shim.create(shim.all);
  const expected = mathjs.create(mathjs.all);
  expect(actual.compareNatural(true, actual.bignumber(1))).toBe(
    expected.compareNatural(true, expected.bignumber(1))
  );
});
