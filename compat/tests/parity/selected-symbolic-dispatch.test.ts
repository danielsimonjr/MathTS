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

it('matches the selected MathJS symbolic signatures and string-to-node conversion', () => {
  const candidate = shim.create({
    leafCountDependencies: shim.leafCountDependencies,
    symbolicEqualDependencies: shim.symbolicEqualDependencies,
  });
  const reference = oracle.create({
    leafCountDependencies: oracle.leafCountDependencies,
    symbolicEqualDependencies: oracle.symbolicEqualDependencies,
  });
  expect(candidate.leafCount('x + 2')).toBe(
    Reflect.apply(reference.leafCount, undefined, ['x + 2'])
  );
  expect(candidate.leafCount(candidate.parse('x + 2'))).toBe(
    reference.leafCount(reference.parse('x + 2'))
  );
  expect(candidate.symbolicEqual('2*x', 'x+x')).toBe(
    Reflect.apply(reference.symbolicEqual, undefined, ['2*x', 'x+x'])
  );
  expect(candidate.symbolicEqual('(x+1)^2', 'x^2+2*x+1')).toBe(
    Reflect.apply(reference.symbolicEqual, undefined, ['(x+1)^2', 'x^2+2*x+1'])
  );
  for (const name of ['leafCount', 'symbolicEqual'] as const) {
    for (const args of [[], [null], [undefined], [{}], [true], [true, false]]) {
      expect(errorShape(candidate[name], args)).toEqual(errorShape(reference[name], args));
    }
  }
});
