import { requireMembers } from '../../helpers/runtime-surface.js';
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
  const expected = outcomes(
    requireMembers<ReshapeApi>(mathjs, 'reshape', 'matrix', 'sparse', 'bignumber')
  );
  expect(
    outcomes(requireMembers<ReshapeApi>(compat, 'reshape', 'matrix', 'sparse', 'bignumber'))
  ).toEqual(expected);
  expect(
    outcomes(
      requireMembers<ReshapeApi>(
        compat.create(compat.all),
        'reshape',
        'matrix',
        'sparse',
        'bignumber'
      )
    )
  ).toEqual(expected);
  const config = { number: 'BigNumber' } as const;
  const oracle = mathjs.create(mathjs.all, config);
  const shim = compat.create(compat.all, config);
  const example = 'reshape([1, 2, 3, 4], [-1, 2])';
  expect(snapshot(() => shim.evaluate(example))).toEqual(snapshot(() => oracle.evaluate(example)));
});

it('preserves BigNumber dimensions in selected and direct reshape factories', () => {
  const select = (library: object) =>
    Object.fromEntries(
      ['reshapeDependencies', 'bignumberDependencies', 'sparseDependencies'].map((name) => [
        name,
        Reflect.get(library, name),
      ])
    );
  const actual = compat.create(select(compat));
  const expected = mathjs.create(select(mathjs));
  expect(
    outcomes(requireMembers<ReshapeApi>(actual, 'reshape', 'matrix', 'sparse', 'bignumber'))
  ).toEqual(
    outcomes(requireMembers<ReshapeApi>(expected, 'reshape', 'matrix', 'sparse', 'bignumber'))
  );

  const direct = (library: object, instance: object) =>
    ({
      ...instance,
      reshape: Reflect.apply(Reflect.get(library, 'createReshape'), undefined, [instance]),
    }) as ReshapeApi;
  expect(outcomes(direct(compat, compat.create(compat.all)))).toEqual(
    outcomes(direct(mathjs, mathjs.create(mathjs.all)))
  );
});

it('passes exact reshape dimensions to caller-supplied validators and matrix methods', () => {
  const run = (library: object, math: ReshapeApi) => {
    const dims = [math.bignumber(-1), 2];
    const calls: unknown[] = [];
    const reshape = Reflect.apply(Reflect.get(library, 'createReshape'), undefined, [
      {
        ...math,
        isInteger(this: unknown, value: unknown) {
          calls.push([this === undefined, value === dims[0] ? 'BigNumber' : value]);
          return true;
        },
      },
    ]) as ReshapeApi['reshape'];
    const arrayResult = snapshot(() => reshape([1, 2, 3, 4], dims));
    const matrix = math.matrix([1, 2, 3, 4]);
    Reflect.set(matrix as object, 'reshape', (sizes: unknown, copy: unknown) => ({
      rawDimensions: sizes === dims,
      copy,
    }));
    return { arrayResult, calls, matrixResult: reshape(matrix, dims) };
  };
  expect(
    run(
      compat,
      requireMembers<ReshapeApi>(
        compat.create(compat.all),
        'reshape',
        'matrix',
        'sparse',
        'bignumber'
      )
    )
  ).toEqual(
    run(
      mathjs,
      requireMembers<ReshapeApi>(
        mathjs.create(mathjs.all),
        'reshape',
        'matrix',
        'sparse',
        'bignumber'
      )
    )
  );
});

it('distinguishes argument errors from an abstract Matrix reshape', () => {
  const compatMath = compat.create(compat.all);
  const reference = mathjs.create(mathjs.all);
  const cases = [[], [null], [undefined], [{}], [Symbol('invalid')], [[1], null], [[1], [1], 0]];

  function capture(operation: () => unknown) {
    try {
      operation();
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      const diagnostic = error as Error & { data?: unknown };
      return {
        constructor: diagnostic.constructor,
        message: diagnostic.message,
        data: diagnostic.data,
      };
    }
    throw new Error('Expected reshape to reject these arguments');
  }

  for (const args of cases) {
    const expected = capture(() => Reflect.apply(reference.reshape, undefined, args));
    expect(capture(() => Reflect.apply(compat.reshape, undefined, args))).toEqual(expected);
    expect(capture(() => Reflect.apply(compatMath.reshape, undefined, args))).toEqual(expected);
  }
  for (const sizes of [[1], null]) {
    expect(
      capture(() => Reflect.apply(compatMath.reshape, undefined, [new compatMath.Matrix(), sizes]))
    ).toEqual(
      capture(() =>
        Reflect.apply(reference.reshape, undefined, [
          Reflect.construct(Reflect.get(reference, 'Matrix'), []),
          sizes,
        ])
      )
    );
  }
});

it('exposes both reshape signatures and keeps array and matrix results distinct', () => {
  const signatures = (fn: unknown) =>
    (fn as { signatures: Record<string, (value: unknown, size: unknown[]) => unknown> }).signatures;
  const expected = signatures(mathjs.reshape);
  for (const api of [compat, compat.create(compat.all)]) {
    const actual = signatures(api.reshape);
    expect(Object.keys(actual)).toEqual(Object.keys(expected));
    expect(actual['Array,Array']([1, 2, 3, 4], [-1, 2])).toEqual(
      expected['Array,Array']([1, 2, 3, 4], [-1, 2])
    );
    const matrix = actual['Matrix,Array'](api.matrix([1, 2, 3, 4]), [2, -1]);
    expect(compat.isMatrix(matrix)).toBe(true);
    expect(api.format(matrix)).toBe(
      mathjs.format(expected['Matrix,Array'](mathjs.matrix([1, 2, 3, 4]), [2, -1]))
    );
  }
});
