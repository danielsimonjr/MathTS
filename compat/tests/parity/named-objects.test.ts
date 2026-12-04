import compatDefault, * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function isSerializable(value: unknown): value is { toJSON(): unknown } {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof Reflect.get(value, 'toJSON') === 'function'
  );
}

it('matches all named MathJS constants that carry a type', () => {
  const compatInstance = compat.create(compat.all);
  const mathjsInstance = mathjs.create(mathjs.all);
  const constants = Object.entries(mathjs).flatMap(([name, value]) =>
    isSerializable(value) ? [{ name, value }] : []
  );
  expect(constants).toHaveLength(48);
  for (const { name, value } of constants) {
    const instanceValue = Reflect.get(mathjsInstance, name);
    if (!isSerializable(instanceValue)) throw new Error(`Missing MathJS instance constant ${name}`);
    for (const [surface, candidate, reference] of [
      ['named', compat, value],
      ['default', compatDefault, instanceValue],
      ['instance', compatInstance, instanceValue],
    ] as const) {
      const constant: unknown = Reflect.get(candidate, name);
      const label = `${surface}.${name}`;
      if (!isSerializable(constant)) throw new Error(`Missing shim constant ${label}`);
      expect(constant.toJSON(), label).toEqual(reference.toJSON());
    }
  }
});

it('matches the named MathJS documentation table', () => {
  const docs = Reflect.get(mathjs, 'docs') as Record<string, unknown>;
  expect(Object.keys(docs)).toHaveLength(308);
  expect(compat.docs).toEqual(docs);
});
