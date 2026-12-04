import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function typedMetadata(value: unknown) {
  if (typeof value !== 'function') return;
  const signatures = Reflect.get(value, 'signatures') as object | undefined;
  if (!signatures) return;
  return { name: value.name, length: value.length, keys: Object.keys(signatures).sort() };
}

it('matches every typed MathJS export on named and full-instance surfaces', () => {
  for (const [surface, candidate, reference] of [
    ['named', compat, mathjs],
    ['instance', compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    const typed = Object.entries(reference).flatMap(([name, value]) => {
      const metadata = typedMetadata(value);
      return metadata ? [{ name, metadata }] : [];
    });
    expect(typed).toHaveLength(240);
    for (const { name, metadata } of typed) {
      expect(typedMetadata(Reflect.get(candidate, name)), `${surface}.${name}`).toEqual(metadata);
    }
  }
});
