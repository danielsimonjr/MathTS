import { requireMembers, runtimeFunction } from '../helpers/runtime-surface.js';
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

it('matches the direct fraction factory signatures and invocation diagnostics', () => {
  type DirectFraction = ((...args: unknown[]) => unknown) & { signatures: Record<string, unknown> };
  const mathjs = requireMembers<{ createFraction(scope: object): DirectFraction }>(
    oracle,
    'createFraction'
  );
  const actual = runtimeFunction<DirectFraction>(
    Reflect.apply(shim.createFraction, shim, [shim.create(shim.all)])
  );
  const expected = mathjs.createFraction(oracle.create(oracle.all));

  expect(shim.createFraction).toBe(shim.all.createFraction);
  expect(Object.keys(actual.signatures)).toEqual(Object.keys(expected.signatures));
  for (const args of [[true], [null], [3, 4]]) {
    expect(String(actual(...args))).toBe(String(expected(...args)));
  }
  for (const args of [[], [undefined], [() => 0], [Symbol('x')]]) {
    expect(errorShape(actual, args)).toEqual(errorShape(expected, args));
  }
});
