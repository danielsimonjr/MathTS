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

it('matches selected MathJS statistics errors for undefined operands', () => {
  const actual = shim.create({ max: shim.maxDependencies, min: shim.minDependencies });
  const expected = oracle.create({ max: oracle.maxDependencies, min: oracle.minDependencies });
  for (const name of ['max', 'min'] as const) {
    for (const args of [[undefined], [2, undefined], [[1, undefined]]]) {
      expect(errorShape(actual[name], args)).toEqual(errorShape(expected[name], args));
    }
    expect(actual[name]([1, 2])).toBe(expected[name]([1, 2]));
  }
});

it('matches selected MathJS resize errors for invalid dimensions', () => {
  const actual = shim.create(shim.resizeDependencies);
  const expected = oracle.create(oracle.resizeDependencies);
  for (const args of [
    [{}, {}],
    [[1, 2], {}],
    [1, false],
    [1, null],
    [1, undefined],
  ]) {
    expect(errorShape(actual.resize, args)).toEqual(errorShape(expected.resize, args));
  }
  expect(actual.resize([1, 2], [3], 0)).toEqual(expected.resize([1, 2], [3], 0));
});
