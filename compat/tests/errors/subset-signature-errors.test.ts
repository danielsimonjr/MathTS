import { requireMembers } from '../helpers/runtime-surface.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type SubsetCall = (...args: unknown[]) => unknown;
type SubsetDispatch = SubsetCall & { signatures: Record<string, SubsetCall> };

function errorShape(invoke: () => unknown) {
  try {
    invoke();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const properties = Object.keys(error)
      .filter((key) => key !== 'stack')
      .map((key) => [key, Reflect.get(error, key)]);
    return [error.constructor, error.name, error.message, properties];
  }
  return undefined;
}

it('matches MathJS subset errors through calls, signatures and typed.find', () => {
  const full = compat.create(compat.all);
  const expectedFull = mathjs.create(mathjs.all);
  const selected = compat.create(compat.subsetDependencies);
  const direct = compat.createSubset(full as never);
  const cases = [
    ['Array,Index', [[1]], [15]],
    ['Matrix,Index', [[1]], [15]],
    ['string,Index', 'ab', [0, 1]],
    ['Array,Index,any', [[1]], [0], 4],
    ['Matrix,Index,any', [[1]], [0], 4],
    ['Array,Index', [[1]], [0, 2]],
  ] as const;
  const surfaces = [compat.subset, full.subset, selected.subset, direct].map((value) =>
    requireMembers<SubsetDispatch>(value, 'signatures')
  );

  for (const [signature, value, indices, ...replacement] of cases) {
    const actualValue = signature.startsWith('Matrix,')
      ? Reflect.apply(full.matrix, full, [value])
      : value;
    const expectedValue = signature.startsWith('Matrix,')
      ? Reflect.apply(expectedFull.matrix, expectedFull, [value])
      : value;
    const actualArgs = [actualValue, full.index(...indices), ...replacement];
    const expectedArgs = [expectedValue, expectedFull.index(...indices), ...replacement];
    const expected = errorShape(() =>
      Reflect.apply(expectedFull.subset, expectedFull, expectedArgs)
    );
    expect(expected?.[0], signature).toBe(RangeError);

    for (const subset of surfaces) {
      expect(
        errorShape(() => subset(...actualArgs)),
        signature
      ).toEqual(expected);
      expect(
        errorShape(() => subset.signatures[signature](...actualArgs)),
        signature
      ).toEqual(expected);
      const found = full.typed.find(subset as never, signature) as SubsetCall;
      expect(found, signature).toBe(subset.signatures[signature]);
      expect(
        errorShape(() => found(...actualArgs)),
        signature
      ).toEqual(expected);
    }
  }
});
