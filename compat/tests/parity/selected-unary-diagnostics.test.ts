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

it('matches MathJS diagnostics in selected size, sqrt, and unaryMinus factories', () => {
  const candidate = shim.create({
    sizeDependencies: shim.sizeDependencies,
    sqrtDependencies: shim.sqrtDependencies,
    unaryMinusDependencies: shim.unaryMinusDependencies,
  });
  const reference = oracle.create({
    sizeDependencies: oracle.sizeDependencies,
    sqrtDependencies: oracle.sqrtDependencies,
    unaryMinusDependencies: oracle.unaryMinusDependencies,
  });

  for (const args of [[], [null, null], [1, 2]]) {
    expect(errorShape(candidate.size, args)).toEqual(errorShape(reference.size, args));
  }
  expect(candidate.size([[1, 2]])).toEqual(reference.size([[1, 2]]));
  for (const name of ['sqrt', 'unaryMinus'] as const) {
    for (const args of [[], [null], [undefined], [{}], [null, null]]) {
      expect(errorShape(candidate[name], args)).toEqual(errorShape(reference[name], args));
    }
  }
});
