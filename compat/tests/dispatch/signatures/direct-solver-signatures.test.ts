import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

type Solve = (...args: unknown[]) => unknown;
type SolverFactory = ((scope: object) => Solve) & {
  fn: string;
  isFactory: boolean;
  dependencies: string[];
};
const factory = (scope: object, name: string) => Reflect.get(scope, name) as SolverFactory;
const signatures = (fn: unknown) =>
  Reflect.get(fn as object, 'signatures') as Record<string, Solve>;
const full = compat.create(compat.all);
const oracleFull = mathjs.create(mathjs.all);
const selected = compat.create({ lusolveDependencies: compat.lusolveDependencies });
const oracleSelected = mathjs.create({
  lusolveDependencies: Reflect.get(mathjs, 'lusolveDependencies'),
});

function errorOf(action: () => unknown) {
  try {
    action();
  } catch (error) {
    if (error instanceof Error) return [error.constructor, error.message, Object.keys(error)];
    throw error;
  }
  throw new Error('Expected the solver to reject the system');
}

it('matches direct and selected LU and upper-solver metadata and singular systems', () => {
  for (const [name, factoryName, coefficients, consistent] of [
    [
      'lusolve',
      'createLusolve',
      [
        [1, 2],
        [2, 4],
      ],
      [1, 2],
    ],
    [
      'usolve',
      'createUsolve',
      [
        [1, 1],
        [0, 0],
      ],
      [1, 0],
    ],
  ] as const) {
    const actual = factory(compat, factoryName);
    const expected = factory(mathjs, factoryName);
    expect([actual.fn, actual.isFactory, actual.dependencies]).toEqual([
      expected.fn,
      expected.isFactory,
      expected.dependencies,
    ]);
    expect(errorOf(() => actual({}))).toEqual(errorOf(() => expected({})));
    for (const [solve, oracle] of [
      [actual(full), expected(oracleFull)],
      [Reflect.get(selected, name), Reflect.get(oracleSelected, name)],
    ]) {
      const table = signatures(solve);
      const reference = signatures(oracle);
      expect(Object.keys(table)).toEqual(Object.keys(reference));
      expect(table['Array,Array'](coefficients, consistent)).toEqual(
        reference['Array,Array'](coefficients, consistent)
      );
      expect(errorOf(() => table['Array,Array'](coefficients, [1, 3]))).toEqual(
        errorOf(() => reference['Array,Array'](coefficients, [1, 3]))
      );
    }
  }
});

it('runs caller-supplied LU dependencies and propagates their exceptions unchanged', () => {
  function scoped(library: object, build: SolverFactory) {
    const calls: string[] = [];
    const scope = { ...library } as Record<string, unknown>;
    for (const name of ['matrix', 'lup', 'lsolve', 'usolve']) {
      const original = scope[name] as Solve;
      scope[name] = (...args: unknown[]) => {
        calls.push(name);
        return original(...args);
      };
    }
    const answer = signatures(build(scope))['Array,Array'](
      [
        [1, 0],
        [0, 2],
      ],
      [4, 6]
    );
    return { calls, answer };
  }
  expect(scoped(full, factory(compat, 'createLusolve'))).toEqual(
    scoped(oracleFull, factory(mathjs, 'createLusolve'))
  );
  const sentinel = new RangeError('caller calculation');
  const fail = () => {
    throw sentinel;
  };
  const upper = factory(compat, 'createUsolve')({ ...full, divideScalar: fail });
  const lu = factory(compat, 'createLusolve')({ ...full, usolve: fail });
  for (const solver of [upper, lu]) {
    try {
      signatures(solver)['Array,Array']([[2]], [6]);
      throw new Error('Expected the injected dependency to fail');
    } catch (error) {
      expect(error).toBe(sentinel);
    }
  }
});

it('applies both row and column permutations for a selected LU solve', () => {
  const decomposition = {
    L: [
      [1, 0, 0],
      [2, 1, 0],
      [-1, 3, 1],
    ],
    U: [
      [2, 1, 0],
      [0, 3, 1],
      [0, 0, 4],
    ],
    p: [2, 0, 1],
    q: [1, 2, 0],
  };
  const args = [decomposition, [4, 5, 6]];
  const actual = Reflect.apply(Reflect.get(selected, 'lusolve'), undefined, args) as {
    toArray(): unknown;
  };
  const expected = Reflect.apply(Reflect.get(oracleSelected, 'lusolve'), undefined, args);
  expect(actual.toArray()).toEqual(expected.toArray());
});
