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

const oracle = mathjs as unknown as Api;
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

for (const [label, api] of Object.entries({ named: compat, full: compat.create(compat.all) }) as [
  string,
  Api,
][]) {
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
