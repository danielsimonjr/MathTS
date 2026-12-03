import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '@danielsimonjr/mathts-compat';

function errorShape(compile: unknown, options: object): unknown {
  try {
    Reflect.apply(compile as (...args: unknown[]) => unknown, undefined, ['2 + 3', options]);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.name, error.message, { ...error }];
  }
  throw new Error('Expected compile to reject a second argument');
}

it('matches MathJS compile arity and supports explicit policy through compileExpr', () => {
  for (const [candidate, reference] of [
    [shim, oracle],
    [shim.create(shim.all), oracle.create(oracle.all)],
  ] as const) {
    expect(candidate.compile('2 + 3').evaluate()).toBe(5);
    for (const options of [{ safe: true }, { unsafe: true }]) {
      expect(errorShape(candidate.compile, options)).toEqual(
        errorShape(reference.compile, options)
      );
      expect(candidate.compileExpr('2 + 3', options).evaluate()).toBe(5);
    }
  }
});
