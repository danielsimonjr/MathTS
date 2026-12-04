import * as compat from '@danielsimonjr/mathts-compat';
import { map as nativeMap, sparse as nativeSparse } from '@danielsimonjr/mathts-functions';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type Surface =
  | typeof compat
  | typeof mathjs
  | ReturnType<typeof compat.create>
  | ReturnType<typeof mathjs.create>;
type SparseResult = {
  get(position: number[]): unknown;
  set(position: number[], value: number): unknown;
  toArray(): unknown;
  toJSON(): { values: unknown[]; ptr: number[] };
};

const left = [
  [0, 2],
  [3, 4],
];
const right = [
  [1, 3],
  [5, 7],
];

function observable(result: SparseResult) {
  return [result.toArray(), result.get([0, 1]), result.toJSON()];
}

function compareMap(
  surface: Surface,
  input: 'array' | 'matrix',
  packed: boolean,
  mode: 'values' | 'index' | 'collections' | 'many' | 'rest' | 'typed'
) {
  const source = surface.sparse(left);
  const next = input === 'array' ? right : surface.matrix(right);
  const calls: unknown[] = [];
  const callbacks = {
    values: (a: number, b: number) => (calls.push([a, b]), a + b),
    index: (a: number, b: number, index: number[]) => (calls.push([a, b, index]), a + b),
    collections: (a: number, b: number, index: number[], matrix: unknown) => (
      calls.push([a, b, index, !!matrix]),
      a + b
    ),
    many: (a: number, b: number, c: number) => (calls.push([a, b, c]), a + b + c),
    rest: (...args: unknown[]) => {
      calls.push([args[0], args[1], args[2], !!args[3]]);
      return Number(args[0]) + Number(args[1]);
    },
    typed: Reflect.apply(surface.typed, surface, [
      'mapPair',
      { 'number,number': (a: number, b: number) => (calls.push([a, b]), a + b) },
    ]),
  };
  const callback = callbacks[mode];
  const tail = mode === 'many' ? [right, callback] : [callback];
  const key = `Matrix,${input === 'array' ? 'Array' : 'Matrix'},...Array|Matrix|function`;
  const fn = packed ? Reflect.get(Reflect.get(surface.map, 'signatures'), key) : surface.map;
  const result = Reflect.apply(fn, surface, [
    source,
    next,
    ...(packed ? [tail] : tail),
  ]) as SparseResult;
  const revived = JSON.parse(JSON.stringify(result), surface.reviver) as SparseResult;
  return [calls, observable(result), revived.toArray(), revived.get([0, 1])];
}

it('matches sparse-first variadic map on the named, full, and packed entry points', () => {
  for (const [a, b] of [
    [compat, mathjs],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    for (const input of ['array', 'matrix'] as const) {
      for (const packed of [false, true]) {
        for (const mode of ['values', 'index', 'collections', 'many', 'rest', 'typed'] as const) {
          expect(compareMap(a, input, packed, mode)).toEqual(compareMap(b, input, packed, mode));
        }
      }
    }
  }
});

it('keeps native sparse mapping and writable compatibility storage usable', () => {
  const callback = (a: number, b: number) => a + b;
  const native = Reflect.apply(nativeMap, undefined, [
    nativeSparse(left),
    right,
    callback,
  ]) as SparseResult;
  expect(native.toArray()).toEqual([
    [1, 5],
    [8, 11],
  ]);
  const projected = Reflect.apply(compat.map, compat, [
    compat.sparse(left),
    right,
    callback,
  ]) as SparseResult;
  expect(Object.keys(projected)).not.toContain('toJSON');
  projected.set([0, 1], 9);
  expect(projected.get([0, 1])).toBe(9);
  expect(projected.toJSON().values).toEqual([9]);
});
