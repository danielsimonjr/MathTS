import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function signatureKeys(value: unknown): string[] | undefined {
  if (typeof value !== 'function') return;
  const signatures = Reflect.get(value, 'signatures') as object | undefined;
  return signatures && Object.keys(signatures).sort();
}

it('matches every typed MathJS export on named and full-instance surfaces', () => {
  for (const [surface, candidate, reference] of [
    ['named', compat, mathjs],
    ['instance', compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    const typed = Object.entries(reference).flatMap(([name, value]) => {
      const keys = signatureKeys(value);
      return keys ? [{ name, keys }] : [];
    });
    expect(typed).toHaveLength(240);
    for (const { name, keys } of typed) {
      expect(signatureKeys(Reflect.get(candidate, name)), `${surface}.${name}`).toEqual(keys);
    }
  }
});
