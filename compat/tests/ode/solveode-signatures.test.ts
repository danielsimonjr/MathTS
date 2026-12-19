import { requireMembers, runtimeFunction } from '../helpers/runtime-surface.js';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import * as compat from '../../src/index.js';

type Solution = { t: unknown; y: unknown };
type Solve = (...args: unknown[]) => Solution;
interface Api {
  solveODE: Solve & { signatures: Record<string, Solve> };
  matrix(values: number[]): unknown;
  bignumber(n: number): unknown;
  unit(n: number, unit: string): unknown;
}

const oracle = requireMembers<Api>(mathjs, 'solveODE', 'matrix');
const derivative = (_t: unknown, y: unknown) => y;
const span = [0, 0.01];

function argsFor(api: Api, key: string) {
  return key.split(',').map((type, index) => {
    const values = index === 1 ? span : [1];
    switch (type) {
      case 'function':
        return derivative;
      case 'Array':
        return values;
      case 'Matrix':
        return api.matrix(values);
      case 'number':
        return 1;
      case 'BigNumber':
        return api.bignumber(1);
      case 'Unit':
        return api.unit(1, 'm');
      case 'Object':
        return { method: 'RK23' };
      default:
        throw new Error('Unknown solveODE parameter type ' + type);
    }
  });
}

/** Preserve array nesting, matrix identity and the full printed scalar values. */
function entries(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(entries);
  if (
    value &&
    typeof value === 'object' &&
    'toArray' in value &&
    typeof value.toArray === 'function'
  ) {
    return { matrix: entries(value.toArray()) };
  }
  return String(value);
}

type Factory = ((scope: Record<string, unknown>) => Api['solveODE']) & {
  dependencies: string[];
};

const compatFactory = runtimeFunction<Factory>(compat.createSolveODE);
const oracleFactory = Reflect.get(mathjs, 'createSolveODE') as Factory;
const full = compat.create(compat.all);
const selected = compat.create({ solveODEDependencies: compat.solveODEDependencies });
const selectedApi = { ...compat, ...selected };
const direct = { ...compat, solveODE: compatFactory(full) };

for (const [label, api] of Object.entries({
  named: compat,
  full,
  selected: selectedApi,
  direct,
}) as [string, Api][]) {
  it(label + ' exposes and executes the MathJS solveODE signatures', () => {
    const keys = Object.keys(oracle.solveODE.signatures);
    expect(Object.keys(api.solveODE.signatures)).toEqual(keys);
    for (const key of keys) {
      const actual = api.solveODE.signatures[key](...argsFor(api, key));
      const expected = oracle.solveODE.signatures[key](...argsFor(oracle, key));
      expect(entries(actual.t), key).toEqual(entries(expected.t));
      expect(entries(actual.y), key).toEqual(entries(expected.y));
    }
  });

  it(label + ' returns the time span storage for mixed vector inputs', () => {
    for (const matrixTime of [false, true]) {
      for (const options of [[], [{ method: 'RK23' }]]) {
        const run = (m: Api) =>
          m.solveODE(
            derivative,
            matrixTime ? m.matrix(span) : span,
            matrixTime ? [1] : m.matrix([1]),
            ...options
          );
        const actual = run(api);
        const expected = run(oracle);
        expect(entries(actual.t)).toEqual(entries(expected.t));
        expect(entries(actual.y)).toEqual(entries(expected.y));
      }
    }
  });
}

it('uses the direct factory caller’s typed, map and matrix dependencies', () => {
  function solveWithScope(library: Api, factory: Factory) {
    const scope = Object.fromEntries(
      factory.dependencies.map((name) => [name, Reflect.get(library, name)])
    );
    const calls = { typed: 0, map: 0, matrix: 0 };
    for (const dependency of ['typed', 'map', 'matrix'] as const) {
      const original = scope[dependency] as (...args: unknown[]) => unknown;
      scope[dependency] = (...args: unknown[]) => {
        calls[dependency]++;
        return original(...args);
      };
    }
    const solve = factory(scope);
    const answer = solve(derivative, library.matrix([0, 0.1]), library.matrix([1]), {
      method: 'RK23',
    });
    expect(calls.typed).toBe(1);
    expect(calls.map).toBeGreaterThan(0);
    expect(calls.matrix).toBe(2);
    return { calls, t: entries(answer.t), y: entries(answer.y) };
  }

  expect(compatFactory.dependencies).toEqual(oracleFactory.dependencies);
  expect(solveWithScope(requireMembers<Api>(full, 'solveODE', 'matrix'), compatFactory)).toEqual(
    solveWithScope(
      requireMembers<Api>(mathjs.create(mathjs.all), 'solveODE', 'matrix'),
      oracleFactory
    )
  );
});

it('matches the direct factory diagnostics for missing map and other dependencies', () => {
  const failure = (factory: Factory, scope: Record<string, unknown>) => {
    try {
      factory(scope);
    } catch (error) {
      if (error instanceof Error) return [error.constructor, error.message, Object.keys(error)];
      throw error;
    }
    throw new Error('Expected solveODE factory construction to fail');
  };
  expect(failure(compatFactory, {})).toEqual(failure(oracleFactory, {}));
  const scope = Object.fromEntries(
    compatFactory.dependencies
      .filter((name) => name !== 'map')
      .map((name) => [name, Reflect.get(full, name)])
  );
  expect(failure(compatFactory, scope)).toEqual(failure(oracleFactory, scope));
});
