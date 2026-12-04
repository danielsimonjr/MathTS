import * as compat from '@danielsimonjr/mathts-compat';
import {
  DenseMatrix as NativeDenseMatrix,
  SparseMatrix as NativeSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const data = [
  [1, 0],
  [0, 2],
];

function checkOwner(value: unknown, constructor: object) {
  expect(Object.getOwnPropertyDescriptor(Object.getPrototypeOf(value), 'constructor')).toEqual({
    value: constructor,
    enumerable: true,
    configurable: true,
    writable: true,
  });
  expect(value).toBeInstanceOf(constructor);
}

it('gives constructors, factories, clones, and addition the matrix class of their API', () => {
  for (const api of [
    compat,
    compat.default,
    compat.create(compat.all),
    mathjs,
    mathjs.create(mathjs.all),
  ]) {
    for (const [name, factory] of [
      ['DenseMatrix', 'matrix'],
      ['SparseMatrix', 'sparse'],
    ] as const) {
      const constructor = Reflect.get(api, name);
      for (const matrix of [
        Reflect.construct(constructor, [data]),
        Reflect.apply(api[factory], api, [data]),
      ]) {
        checkOwner(matrix, constructor);
        checkOwner(matrix.clone(), constructor);
        checkOwner(Reflect.apply(api.add, api, [matrix, matrix]), constructor);
      }
    }
  }
});

it('copies into the calling scope and follows the relevant operand when adding matrices', () => {
  const check = (p: object, q: object) => {
    const make = (api: object, name: string) => Reflect.apply(Reflect.get(api, name), api, [data]);
    const pDense = make(p, 'matrix');
    const qDense = make(q, 'matrix');
    const pSparse = make(p, 'sparse');
    const qSparse = make(q, 'sparse');
    const qAdd = (a: unknown, b: unknown) => Reflect.apply(Reflect.get(q, 'add'), q, [a, b]);
    const copied = Reflect.apply(Reflect.get(q, 'matrix'), q, [pDense]);

    expect(copied).not.toBe(pDense);
    checkOwner(pDense, Reflect.get(p, 'DenseMatrix'));
    checkOwner(copied, Reflect.get(q, 'DenseMatrix'));
    checkOwner(qAdd(pDense, qDense), Reflect.get(p, 'DenseMatrix'));
    checkOwner(qAdd(qDense, pDense), Reflect.get(q, 'DenseMatrix'));
    checkOwner(qAdd(pSparse, qSparse), Reflect.get(p, 'SparseMatrix'));
    checkOwner(qAdd(pSparse, qDense), Reflect.get(q, 'DenseMatrix'));
    checkOwner(qAdd(qDense, pSparse), Reflect.get(q, 'DenseMatrix'));
  };
  check(compat.create(compat.all), compat.create(compat.all));
  check(mathjs.create(mathjs.all), mathjs.create(mathjs.all));
});

it('preserves subclass identity through construction', () => {
  const api = compat.create(compat.all);
  for (const name of ['DenseMatrix', 'SparseMatrix']) {
    class CustomMatrix extends Reflect.get(api, name) {}
    const matrix = Reflect.construct(CustomMatrix, [data]);
    expect(matrix.constructor).toBe(CustomMatrix);
    expect(matrix).toBeInstanceOf(CustomMatrix);
    expect(matrix).toBeInstanceOf(Reflect.get(api, name));
  }
});

it('preserves native constructor identity and native JSON through named overloads', () => {
  class CustomDenseMatrix extends (compat.DenseMatrix as typeof NativeDenseMatrix) {}
  const shaped = new compat.DenseMatrix(2, 2, Float64Array.of(1, 0, 0, 2));
  const sparse = compat.SparseMatrix.fromDense(shaped);
  const custom = new CustomDenseMatrix(2, 2, Float64Array.of(1, 0, 0, 2));
  expect(shaped.constructor).toBe(NativeDenseMatrix);
  expect(sparse.constructor).toBe(NativeSparseMatrix);
  expect(custom.constructor).toBe(CustomDenseMatrix);
  expect(shaped.toJSON().mathts).toBe('DenseMatrix');
  expect(sparse.toJSON().mathts).toBe('SparseMatrix');
});

it('selects the instance or operand class for logical and matrix transformations', () => {
  const check = (p: object, q: object) => {
    const call = (api: object, name: string, ...args: unknown[]) =>
      Reflect.apply(Reflect.get(api, name), api, args);
    const dense = call(p, 'matrix', [1, 0, 2]);
    const square = call(p, 'matrix', data);
    const sparse = call(p, 'sparse', data);
    const boolean = [true, false, true];
    const owner = (api: object, kind = 'DenseMatrix') => Reflect.get(api, kind);
    checkOwner(call(q, 'and', boolean, dense), owner(q));
    checkOwner(call(q, 'and', dense, boolean), owner(p));
    checkOwner(call(q, 'diag', dense), owner(q));
    checkOwner(call(q, 'diag', square), owner(p));
    checkOwner(call(q, 'diag', sparse), owner(p, 'SparseMatrix'));
    checkOwner(call(q, 'diff', dense), owner(q));
    checkOwner(call(q, 'diff', sparse), owner(q));
    checkOwner(call(q, 'sort', dense), owner(q));
    const vector = call(p, 'matrix', [call(p, 'bignumber', 1), call(p, 'bignumber', 2)]);
    checkOwner(call(q, 'rotate', vector, call(p, 'bignumber', '1.2')), owner(q));
    const sparseVector = call(p, 'sparse', [4, 5]);
    checkOwner(
      call(q, 'rotate', sparseVector, call(q, 'unit', '-90deg')),
      owner(p, 'SparseMatrix')
    );
  };
  check(compat.create(compat.all), compat.create(compat.all));
  check(mathjs.create(mathjs.all), mathjs.create(mathjs.all));
});
