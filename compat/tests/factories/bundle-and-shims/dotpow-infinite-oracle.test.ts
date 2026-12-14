import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it.each([false, true])('matches dotPow on negative infinity with predictable=%s', (predictable) => {
  const instance = compat.create(compat.all, { predictable });
  const oracle = mathjs.create(mathjs.all, { predictable });
  const local = instance.dotPow as (...args: unknown[]) => unknown;
  const named = compat.dotPow as (...args: unknown[]) => unknown;
  for (const exponent of [-3, -1.5, -0.5, 0, 0.5, 2.5, 1 / 3, NaN, Infinity, -Infinity]) {
    for (const base of [-Infinity, [-Infinity, -2]]) {
      const expected = oracle.dotPow(base, exponent);
      const check = (value: unknown) => {
        expect(compat.typeOf(value)).toBe(oracle.typeOf(expected));
        expect(compat.format(value)).toBe(oracle.format(expected));
      };
      check(local(base, exponent));
      if (!predictable) check(named(base, exponent));
    }
  }
});
