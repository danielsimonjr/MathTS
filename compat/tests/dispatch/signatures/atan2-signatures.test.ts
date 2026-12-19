import { members } from '../../parity/runtime.js';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import { all, atan2, create } from '../../../src/index.js';

type Signature = (...args: unknown[]) => unknown;
type TestInstance = {
  atan2: { signatures: Record<string, Signature> };
  bignumber(value: string): unknown;
  matrix(data: number[][]): unknown;
  sparse(data: number[][]): unknown;
};

function operand(math: TestInstance, type: string, left: boolean): unknown {
  if (type === 'number') return left ? 2 : -3;
  if (type === 'BigNumber') return math.bignumber(left ? '2.12' : '-3.17');
  const data = left ? [[0, 2]] : [[-3, 0]];
  if (type === 'Array') return data;
  return type === 'DenseMatrix' ? math.matrix(data) : math.sparse(data);
}

function normalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalize);
  if (value === null || typeof value !== 'object') return value;
  if ('isBigNumber' in value) return { bigNumber: String(value) };
  if (
    'storage' in value &&
    typeof value.storage === 'function' &&
    'toArray' in value &&
    typeof value.toArray === 'function'
  ) {
    return { storage: value.storage(), data: normalize(value.toArray()) };
  }
  return value;
}

it('exposes MathJS atan2 signature keys on the named export and instance', () => {
  const upstream = members(mathjs.atan2, 'signatures') as TestInstance['atan2'];
  const expected = Object.keys(upstream.signatures);
  expect(Object.keys(atan2.signatures)).toEqual(expected);
  expect(Object.keys(create(all).atan2.signatures)).toEqual(expected);
  expect(atan2.signatures['number,number'](-0, -1)).toBe(
    upstream.signatures['number,number'](-0, -1)
  );
});

it.each([
  { number: 'number', precision: 64 },
  { number: 'BigNumber', precision: 18 },
  { number: 'number', precision: 80 },
] as const)('matches every direct MathJS atan2 signature with %o', (config) => {
  const upstream = members(mathjs.create(mathjs.all, config), 'atan2') as TestInstance;
  const shim = create(all, config) as TestInstance;

  for (const [key, expected] of Object.entries(upstream.atan2.signatures)) {
    const types = key.split(',');
    const args = (math: TestInstance) =>
      types.map((type, index) => operand(math, type, index === 0));
    expect(normalize(shim.atan2.signatures[key](...args(shim))), key).toEqual(
      normalize(expected(...args(upstream)))
    );
  }
});
