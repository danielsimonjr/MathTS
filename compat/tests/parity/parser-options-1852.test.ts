import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '@danielsimonjr/mathts-compat';

function errorShape(parser: unknown, options: object): unknown {
  try {
    Reflect.apply(parser as (...args: unknown[]) => unknown, undefined, [options]);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.name, error.message, { ...error }];
  }
  throw new Error('Expected parser to reject an options argument');
}

it('matches the MathJS parser factory arity and retains the constructor opt-in', () => {
  for (const [candidate, reference] of [
    [shim, oracle],
    [shim.create(shim.all), oracle.create(oracle.all)],
  ] as const) {
    for (const options of [{ safe: true }, { unsafe: true }]) {
      expect(errorShape(candidate.parser, options)).toEqual(errorShape(reference.parser, options));
    }
    expect(candidate.parser().evaluate('2 + 3')).toBe(reference.parser().evaluate('2 + 3'));
    expect(new candidate.Parser({ unsafe: true }).evaluate('2 + 3')).toBe(5);
  }
});
