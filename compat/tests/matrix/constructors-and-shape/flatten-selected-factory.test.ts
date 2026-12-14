import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import { flatten as nativeFlatten } from '@danielsimonjr/mathts-functions';
import { all, create, flatten, flattenDependencies, matrix } from '../../../src/index.js';

it('uses MathJS flatten shape and sparse errors on the named, instance and selected factory paths', () => {
  const instance = create(all);
  const selected = create({ flattenDependencies });
  const data = [
    [1, 0],
    [0, 2],
  ];
  const dense = matrix(data, 'dense', 'number');
  const sparse = matrix(data, 'sparse', 'number');
  const oracleDense = oracle.flatten(oracle.matrix(data, 'dense', 'number'));
  let sparseError: unknown;
  try {
    oracle.flatten(oracle.sparse(data));
  } catch (error) {
    sparseError = error;
  }
  expect(sparseError).toBeInstanceOf(TypeError);

  for (const run of [flatten, instance.flatten, selected.flatten]) {
    expect(run(data)).toEqual(oracle.flatten(data));
    const result = run(dense) as typeof dense & { datatype(): string };
    expect(result.toArray()).toEqual(oracleDense.toArray());
    expect(result.size()).toEqual(oracleDense.size());
    expect(result.datatype()).toBe(oracleDense.datatype());
    expect(() => run(sparse)).toThrow(sparseError as TypeError);
  }
  expect(() => instance.evaluate('flatten(x)', { x: sparse })).toThrow(sparseError as TypeError);
  expect((nativeFlatten(sparse) as typeof dense).toArray()).toEqual([1, 0, 0, 2]);
});
