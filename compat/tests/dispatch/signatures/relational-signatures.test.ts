import { members } from '../../parity/runtime.js';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

const names = ['larger', 'largerEq', 'smaller', 'smallerEq', 'unequal'] as const;

type Signature = (...args: unknown[]) => unknown;
type RelationalSurface = Record<(typeof names)[number], { signatures: Record<string, Signature> }>;
type TestInstance = RelationalSurface & {
  bignumber(value: string): unknown;
  fraction(value: number, denominator: number): unknown;
  complex(re: number, im: number): unknown;
  unit(value: number, name: string): unknown;
  matrix(data: number[][]): unknown;
  sparse(data: number[][]): unknown;
};

function operand(math: TestInstance, type: string, left: boolean): unknown {
  const value = left ? 3 : 2;
  switch (type) {
    case 'boolean':
      return left;
    case 'BigNumber':
      return math.bignumber(String(value));
    case 'bigint':
      return BigInt(value);
    case 'Fraction':
      return math.fraction(value, 3);
    case 'Complex':
      return math.complex(value, 1);
    case 'Unit':
      return math.unit(value, 'cm');
    case 'Array':
      return [[value, 0]];
    case 'DenseMatrix':
      return math.matrix([[0, value]]);
    case 'SparseMatrix':
      return math.sparse([[0, value]]);
    default:
      return value;
  }
}

function call(signature: Signature, args: unknown[]): unknown {
  try {
    const value = signature(...args);
    if (
      typeof value === 'object' &&
      value !== null &&
      'storage' in value &&
      typeof value.storage === 'function' &&
      'toArray' in value &&
      typeof value.toArray === 'function'
    ) {
      return { storage: value.storage(), data: value.toArray() };
    }
    return value;
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return { name: error.name, message: error.message };
  }
}

function compare(upstream: TestInstance, shim: TestInstance): void {
  for (const name of names) {
    const expected = upstream[name].signatures;
    const actual = shim[name].signatures;
    expect(Object.keys(actual), name).toEqual(Object.keys(expected));
    for (const [key, signature] of Object.entries(expected)) {
      const types = key.split(',');
      const args = (math: TestInstance) =>
        types.map((type, index) => operand(math, type, index === 0));
      expect(call(actual[key], args(shim)), `${name}(${key})`).toEqual(
        call(signature, args(upstream))
      );
    }
  }
}

it('exposes and runs every MathJS relational signature on the named exports', () => {
  compare(
    members(mathjs, 'bignumber') as TestInstance,
    members(compat, 'bignumber') as TestInstance
  );
});

it('exposes and runs every MathJS relational signature on configured instances', () => {
  const config = { number: 'BigNumber', precision: 18, relTol: 0.01, absTol: 0.001 } as const;
  const upstream = members(mathjs.create(mathjs.all, config), 'bignumber') as TestInstance;
  const shim = compat.create(compat.all, config) as TestInstance;
  compare(upstream, shim);
  for (const name of ['larger', 'largerEq', 'smaller', 'smallerEq'] as const) {
    expect(shim[name].signatures['number,number'](1, 1.002)).toEqual(
      upstream[name].signatures['number,number'](1, 1.002)
    );
  }
  expect(shim.unequal.signatures['any,any'](null, undefined)).toBe(
    upstream.unequal.signatures['any,any'](null, undefined)
  );
});
