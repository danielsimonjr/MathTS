import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '@danielsimonjr/mathts-compat';

function diagnostics(operation: () => unknown): unknown {
  try {
    operation();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.name, error.message, { ...error }];
  }
  throw new Error('Expected a typed diagnostic');
}

it('matches MathJS typed errors in selected factory bundles', () => {
  const candidate = shim.create({
    factorialDependencies: shim.factorialDependencies,
    formatDependencies: shim.formatDependencies,
    identityDependencies: shim.identityDependencies,
    hypotDependencies: shim.hypotDependencies,
    log10Dependencies: shim.log10Dependencies,
    splitUnitDependencies: shim.splitUnitDependencies,
  });
  const reference = oracle.create({
    factorialDependencies: oracle.factorialDependencies,
    formatDependencies: oracle.formatDependencies,
    identityDependencies: oracle.identityDependencies,
    hypotDependencies: oracle.hypotDependencies,
    log10Dependencies: oracle.log10Dependencies,
    splitUnitDependencies: oracle.splitUnitDependencies,
  });
  expect(candidate.hypot(3, 4)).toBe(reference.hypot(3, 4));
  expect(
    diagnostics(() => Reflect.apply(candidate.hypot, undefined, [shim.fraction(1, 2)]))
  ).toEqual(diagnostics(() => Reflect.apply(reference.hypot, undefined, [oracle.fraction(1, 2)])));
  expect(diagnostics(() => Reflect.apply(candidate.format, undefined, [1, null]))).toEqual(
    diagnostics(() => Reflect.apply(reference.format, undefined, [1, null]))
  );
  for (const name of ['factorial', 'hypot', 'identity', 'log10', 'splitUnit'] as const) {
    for (const operands of [[null], [{}], [], [null, true, false], [1, null]]) {
      if (name === 'identity' && operands.length === 0) continue;
      const run = (fn: unknown) => () =>
        Reflect.apply(fn as (...args: unknown[]) => unknown, undefined, operands);
      expect(diagnostics(run(candidate[name]))).toEqual(diagnostics(run(reference[name])));
    }
  }
});
