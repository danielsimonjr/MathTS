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
    log10Dependencies: shim.log10Dependencies,
    splitUnitDependencies: shim.splitUnitDependencies,
  });
  const reference = oracle.create({
    log10Dependencies: oracle.log10Dependencies,
    splitUnitDependencies: oracle.splitUnitDependencies,
  });
  for (const name of ['log10', 'splitUnit'] as const) {
    for (const operands of [[null], [{}], [], [null, true, false]]) {
      const run = (fn: unknown) => () =>
        Reflect.apply(fn as (...args: unknown[]) => unknown, undefined, operands);
      expect(diagnostics(run(candidate[name]))).toEqual(diagnostics(run(reference[name])));
    }
  }
});
