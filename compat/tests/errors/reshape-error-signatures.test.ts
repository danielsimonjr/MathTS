import { requireMembers } from '../helpers/runtime-surface.js';
import * as mathjs from 'mathjs';
import * as compat from '@danielsimonjr/mathts-compat';
import { expect, it } from 'vitest';

type Reshape = {
  (...args: unknown[]): unknown;
  signatures: Record<string, (...args: unknown[]) => unknown>;
};

function errorShape(invoke: () => unknown) {
  try {
    invoke();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.name, error.message, Object.keys(error)];
  }
  return undefined;
}

it('matches MathJS dimension errors through direct reshape signatures and factories', () => {
  const reference = requireMembers<{ createReshape(scope: object): Reshape }>(
    mathjs,
    'createReshape'
  );
  const actuals = [
    compat.reshape,
    compat.create(compat.all).reshape,
    compat.create(compat.reshapeDependencies).reshape,
    compat.createReshape(compat.create(compat.all) as never),
  ].map((value) => requireMembers<Reshape>(value, 'signatures'));
  const expected = reference.createReshape(mathjs.create(mathjs.all));

  const values = [[1, 2, 3]];
  for (const reshape of actuals) {
    for (const signature of ['Array,Array', 'Matrix,Array']) {
      const actualInput = signature === 'Array,Array' ? values : compat.matrix(values);
      const expectedInput = signature === 'Array,Array' ? values : mathjs.matrix(values);
      const shape = errorShape(() => expected.signatures[signature](expectedInput, [1]));
      expect(shape?.[0]).toBe(RangeError);
      expect(errorShape(() => reshape.signatures[signature](actualInput, [1]))).toEqual(shape);
      expect(errorShape(() => reshape(actualInput, [1]))).toEqual(shape);
    }
  }
});
