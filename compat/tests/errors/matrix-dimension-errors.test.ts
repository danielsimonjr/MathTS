import { requireMembers, runtimeFunction } from '../helpers/runtime-surface.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type MatrixCall = (...args: unknown[]) => unknown;
type MatrixDispatch = MatrixCall & { signatures: Record<string, MatrixCall> };

function errorShape(invoke: () => unknown) {
  try {
    invoke();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    // Bun can enumerate the stack when tests run under coverage.
    const properties = Object.fromEntries(Object.entries(error).filter(([key]) => key !== 'stack'));
    return [error.constructor, error.name, properties];
  }
  return undefined;
}

it('projects ragged dense matrix errors from calls and individual signatures', () => {
  const full = compat.create(compat.all);
  const selected = compat.create(compat.matrixDependencies);
  const direct = compat.createMatrix(full as never);
  const surfaces = [compat.matrix, full.matrix, selected.matrix, direct].map((value) =>
    requireMembers<MatrixDispatch>(value, 'signatures')
  );
  const oracle = runtimeFunction<MatrixDispatch>(mathjs.matrix);
  const ragged = [[1], [1, 2]];

  for (const [signature, args] of [
    ['Array', [ragged]],
    ['Array,string', [ragged, 'dense']],
    ['Array,string,string', [ragged, 'dense', 'number']],
  ] as const) {
    const expected = errorShape(() => oracle(...args));
    expect(expected?.[0]).toBe(RangeError);
    for (const matrix of surfaces) {
      expect(errorShape(() => matrix(...args))).toEqual(expected);
      expect(errorShape(() => matrix.signatures[signature](...args))).toEqual(expected);
    }
    const found = full.typed.find(direct as never, signature) as MatrixCall;
    expect(errorShape(() => found(...args))).toEqual(expected);
  }

  for (const matrix of surfaces) {
    const sparse = matrix(ragged, 'sparse') as { toArray(): unknown };
    expect(sparse.toArray()).toEqual(mathjs.matrix(ragged, 'sparse').toArray());
  }
});
