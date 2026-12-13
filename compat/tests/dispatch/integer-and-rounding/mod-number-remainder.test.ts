import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '@danielsimonjr/mathts-compat';

it('matches MathJS mod when floating-point quotient rounding changes the result', () => {
  for (const [candidate, reference] of [
    [shim, oracle],
    [shim.create(shim.all), oracle.create(oracle.all)],
    [shim.create(shim.modDependencies), oracle.create(oracle.modDependencies)],
  ] as const) {
    const actual = candidate.mod as (x: unknown, y: unknown) => unknown;
    const expected = reference.mod as (x: unknown, y: unknown) => unknown;
    for (const [x, y] of [
      [1, 1e-300],
      [1e22, 0.7],
      [1e308, 0.1],
      [1700006399999, 86400000],
      [0.3, 0.1],
      [-0, 0],
      [1n, 1e-300],
      [0.5, 10n ** 309n],
      [17, 4n],
      [[1, 1e22], 0.7],
    ]) {
      expect(actual(x, y)).toEqual(expected(x, y));
    }
  }
});
