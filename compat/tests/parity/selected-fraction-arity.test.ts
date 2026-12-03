import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '@danielsimonjr/mathts-compat';

function errorShape(fn: unknown, args: unknown[]): unknown {
  try {
    Reflect.apply(fn as (...operands: unknown[]) => unknown, undefined, args);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.name, error.message, { ...error }];
  }
  throw new Error('Expected a typed error');
}

it('matches MathJS fraction argument validation in a selected bundle', () => {
  const candidate = shim.create(shim.fractionDependencies);
  const reference = oracle.create(oracle.fractionDependencies);
  for (const args of [[], [undefined]]) {
    expect(errorShape(candidate.fraction, args)).toEqual(errorShape(reference.fraction, args));
  }
  expect(String(candidate.fraction(null))).toBe(
    String(Reflect.apply(reference.fraction, undefined, [null]))
  );
  expect(String(candidate.fraction(3, 4))).toBe(String(reference.fraction(3, 4)));
});
