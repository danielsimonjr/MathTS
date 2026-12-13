import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '@danielsimonjr/mathts-compat';

it('matches MathJS gcd on large integer operands and in collection dispatch', () => {
  for (const [candidate, reference] of [
    [shim, oracle],
    [shim.create(shim.all), oracle.create(oracle.all)],
    [shim.create(shim.gcdDependencies), oracle.create(oracle.gcdDependencies)],
  ] as const) {
    const actual = candidate.gcd as (...values: unknown[]) => unknown;
    const expected = reference.gcd as (...values: unknown[]) => unknown;
    for (const args of [
      [1, -1e300],
      [2, -1e300],
      [12, -1e20],
      [1e20, 3],
      [-0, 0],
      [18, 24, 30],
      [[12, 1, -1e300]],
    ]) {
      expect(actual(...args)).toEqual(expected(...args));
    }
  }
});
