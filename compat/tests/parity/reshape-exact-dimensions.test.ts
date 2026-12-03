import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type ReshapeApi = {
  bignumber(value: number): unknown;
  matrix(value: unknown[]): unknown;
  sparse(value: unknown[][]): unknown;
  reshape(input: unknown, dimensions: unknown): unknown;
};

function snapshot(run: () => unknown) {
  try {
    return run();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor.name, error.name, error.message];
  }
}

function outcomes(api: ReshapeApi) {
  return [
    () => api.reshape([1, 2, 3, 4], [-1, 2]),
    () => api.reshape([1, 2, 3, 4], [api.bignumber(-1), 2]),
    () => api.reshape(api.matrix([1, 2, 3, 4]), api.matrix([api.bignumber(-1), 2])),
    () => api.reshape(api.sparse([[1, 2, 3, 4]]), [api.bignumber(-1), 2]),
  ].map(snapshot);
}

it('keeps primitive reshape wildcards distinct from exact BigNumber dimensions', () => {
  const expected = outcomes(mathjs as unknown as ReshapeApi);
  expect(outcomes(compat as unknown as ReshapeApi)).toEqual(expected);
  expect(outcomes(compat.create(compat.all) as unknown as ReshapeApi)).toEqual(expected);
  const config = { number: 'BigNumber' } as const;
  const oracle = mathjs.create(mathjs.all, config);
  const shim = compat.create(compat.all, config);
  const example = 'reshape([1, 2, 3, 4], [-1, 2])';
  expect(snapshot(() => shim.evaluate(example))).toEqual(snapshot(() => oracle.evaluate(example)));
});
