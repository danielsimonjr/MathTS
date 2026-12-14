import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const nested = [[[1]], [[2]], [[3]]];

const constructors = (api: object) => {
  const Sparse = Reflect.get(api, 'SparseMatrix');
  const matrix = Reflect.get(api, 'matrix');
  const sparse = Reflect.get(api, 'sparse');
  return [
    (data: unknown, options: unknown[]) => Reflect.construct(Sparse, [data, ...options]),
    (data: unknown, options: unknown[]) =>
      Reflect.construct(Sparse, [Reflect.apply(matrix, api, [data]), ...options]),
    (data: unknown, options: unknown[]) => Reflect.apply(sparse, api, [data, ...options]),
    (data: unknown, options: unknown[]) => Reflect.apply(matrix, api, [data, 'sparse', ...options]),
  ];
};

function outcome(
  construct: ReturnType<typeof constructors>[number],
  data: unknown,
  options: unknown[]
) {
  try {
    return JSON.parse(JSON.stringify(construct(data, options)));
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { name: error.name, message: error.message };
  }
}

it('matches MathJS higher-rank sparse input at the compatibility boundary (#2479)', () => {
  const configured = (api: object) =>
    Reflect.apply(Reflect.get(api, 'create'), api, [Reflect.get(api, 'all')]) as object;
  for (const [shim, oracle] of [
    [compat, mathjs],
    [configured(compat), configured(mathjs)],
  ]) {
    const candidate = constructors(shim);
    const reference = constructors(oracle);
    for (const [index, construct] of candidate.entries()) {
      for (const input of [
        nested,
        [
          [[0], [1]],
          [[2], [3]],
        ],
        [[[]]],
        [[[[1]]]],
        [[['A']]],
        [[null, [1]]],
      ]) {
        for (const options of [
          [],
          ['number'],
          ['BigNumber'],
          ['Fraction'],
          ['Complex'],
          ['invalid'],
        ]) {
          expect(outcome(construct, input, options)).toEqual(
            outcome(reference[index], input, options)
          );
        }
      }
    }
    // A scalar row repeats across columns, and a shorter array row contributes zeros.
    for (const input of [
      [
        [[1], 2],
        [3, [4]],
      ],
      [[[1], 2], [3]],
      [[[1], 2], 3],
    ]) {
      expect(outcome(candidate[0], input, [])).toEqual(outcome(reference[0], input, []));
    }
  }
});

it('keeps native sparse storage restricted to two dimensions', () => {
  expect(() => Reflect.construct(factory_compatBridge.constructors.SparseMatrix, [nested])).toThrow(
    RangeError
  );
});
