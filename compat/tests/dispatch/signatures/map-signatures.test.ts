import { members } from '../../parity/runtime.js';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

type Matrix = { storage(): string; toArray(): unknown[] };
type MapCall = (...args: unknown[]) => unknown;
type MapSurface = MapCall & { signatures: Record<string, MapCall> };
type TestInstance = {
  map: MapSurface;
  matrix(data: unknown[]): Matrix;
  sparse(data: unknown[]): Matrix;
  abs: unknown;
  typed(name: string, signatures: Record<string, (value: number) => number>): unknown;
};

function calledSignature(math: TestInstance, key: string): unknown {
  const [left, right] = key.split(',');
  const a = [[1], [2]];
  const x = left === 'Matrix' ? math.matrix(a) : a;
  let result: unknown;
  if (right === 'function') {
    result = math.map.signatures[key](x, (value: number, index: number[]) => value + index[0]);
  } else {
    const b = [[3, 4]];
    const y = right === 'Matrix' ? math.matrix(b) : b;
    result = math.map.signatures[key](x, y, [
      [[5, 6]],
      (p: number, q: number, r: number, index: number[]) => p + q + r + index[0],
    ]);
  }
  if (Array.isArray(result)) return result;
  const matrix = result as Matrix;
  expect(matrix.constructor).toBe(x.constructor);
  return { storage: matrix.storage(), data: matrix.toArray() };
}

function compareMap(shim: TestInstance, upstream: TestInstance): void {
  const keys = Object.keys(upstream.map.signatures);
  expect(Object.keys(shim.map.signatures)).toEqual(keys);
  for (const key of keys) {
    expect(calledSignature(shim, key), key).toEqual(calledSignature(upstream, key));
  }

  const packedKey = 'Array,Array,...Array|Matrix|function';
  const missingCallback = (math: TestInstance) => () =>
    math.map.signatures[packedKey]([1], [2], []);
  expect(missingCallback(upstream)).toThrow('Last argument must be a callback function');
  expect(missingCallback(shim)).toThrow('Last argument must be a callback function');

  const input = [[], [0, -1]];
  const indexAndOwner = (value: number, index: number[], owner: unknown) => [
    value,
    index,
    owner === input,
  ];
  expect(shim.map.signatures['Array,function'](input, indexAndOwner)).toEqual(
    upstream.map.signatures['Array,function'](input, indexAndOwner)
  );
  expect(shim.map(input, indexAndOwner)).toEqual(upstream.map(input, indexAndOwner));
  expect(shim.map(input, shim.abs)).toEqual(upstream.map(input, upstream.abs));
  expect(shim.map.signatures['Array,function'](input, shim.abs)).toEqual(
    upstream.map.signatures['Array,function'](input, upstream.abs)
  );

  const mapSparse = (math: TestInstance) => {
    const sparse = math.sparse([[0, 2]]);
    const result = math.map.signatures['Matrix,function'](
      sparse,
      (value: number) => value + 1
    ) as Matrix;
    expect(result.constructor).toBe(sparse.constructor);
    return { storage: result.storage(), data: result.toArray() };
  };
  expect(mapSparse(shim)).toEqual(mapSparse(upstream));

  const invalidCallback = (math: TestInstance) => () =>
    math.map.signatures['Array,function'](
      [[], [{}]],
      math.typed('strict', { number: (v) => v + 1 })
    );
  let expected: unknown;
  try {
    invalidCallback(upstream)();
  } catch (error) {
    expected = error;
  }
  expect(expected).toBeInstanceOf(TypeError);
  expect(invalidCallback(shim)).toThrow((expected as Error).message);
}

it('matches the six MathJS map signatures on the named export', () => {
  compareMap(compat as TestInstance, members(mathjs, 'map', 'matrix') as TestInstance);
});

it('matches MathJS map signatures on configured instances', () => {
  const config = { number: 'BigNumber', precision: 20 } as const;
  compareMap(
    compat.create(compat.all, config) as TestInstance,
    members(mathjs.create(mathjs.all, config), 'map', 'matrix') as TestInstance
  );
});
