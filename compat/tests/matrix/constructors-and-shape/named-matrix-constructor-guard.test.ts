import { requireMembers } from '../../helpers/runtime-surface.js';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';
import * as compat from '../../../src/index.js';
import {
  DenseMatrix as NativeDenseMatrix,
  SparseMatrix as NativeSparseMatrix,
} from '@danielsimonjr/mathts-matrix';

type MatrixConstructor = {
  (data: unknown): unknown;
  new (data: unknown): object;
};
type MatrixConstructors = Record<
  'DenseMatrix' | 'SparseMatrix' | 'ImmutableDenseMatrix',
  MatrixConstructor
>;

const names = ['DenseMatrix', 'SparseMatrix', 'ImmutableDenseMatrix'] as const;

function callWithoutNew(Ctor: MatrixConstructor) {
  try {
    Ctor([[1]]);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.message];
  }
  throw new Error('Calling the constructor without new unexpectedly succeeded');
}

it('matches MathJS matrix constructor errors when called without new', () => {
  const surfaces = [
    [compat, oracle],
    [compat.create(compat.all), oracle.create(oracle.all)],
  ].map(([left, right]): [MatrixConstructors, MatrixConstructors] => [
    requireMembers<MatrixConstructors>(left, 'DenseMatrix', 'SparseMatrix'),
    requireMembers<MatrixConstructors>(right, 'DenseMatrix', 'SparseMatrix'),
  ]);
  for (const [actual, reference] of surfaces) {
    for (const name of names) {
      expect(actual[name].name).toBe(reference[name].name);
      expect(callWithoutNew(actual[name])).toEqual(callWithoutNew(reference[name]));
    }
  }

  expect(new NativeDenseMatrix([[1]]).constructor).toBe(NativeDenseMatrix);
  expect(NativeSparseMatrix.zeros(1, 1).constructor).toBe(NativeSparseMatrix);
});

it.each(['DenseMatrix', 'SparseMatrix'] as const)(
  'matches the MathJS length descriptor for %s without altering the native class',
  (name) => {
    const native = name === 'DenseMatrix' ? NativeDenseMatrix : NativeSparseMatrix;
    const nativeLength = Object.getOwnPropertyDescriptor(native, 'length');
    const instance = compat.create(compat.all);
    const reference = oracle.create(oracle.all);
    const expected = Object.getOwnPropertyDescriptor(Reflect.get(reference, name), 'length');
    for (const ctor of [compat[name], instance[name]]) {
      expect(ctor.length).toBe(expected?.value);
      expect(Object.getOwnPropertyDescriptor(ctor, 'length')).toEqual(expected);
    }
    expect(Object.getOwnPropertyDescriptor(native, 'length')).toEqual(nativeLength);
  }
);

it('exposes the named DenseMatrix row swap as a writable static', () => {
  const actual = Object.getOwnPropertyDescriptor(compat.DenseMatrix, '_swapRows')!;
  const expected = Object.getOwnPropertyDescriptor(
    Reflect.get(oracle, 'DenseMatrix'),
    '_swapRows'
  )!;
  expect({ ...actual, value: undefined }).toEqual({ ...expected, value: undefined });
  expect(actual.value.length).toBe(expected.value.length);
  expect(actual.value.name).toBe(expected.value.name);

  const rows = [[2], [4, 5], [6]];
  const target = rows.slice();
  const reference = rows.slice();
  const swap = compat.DenseMatrix._swapRows;
  expect(swap(0, 2, target)).toBe(expected.value(0, 2, reference));
  expect(target).toEqual(reference);
  expect(target[0]).toBe(rows[2]);
  expect(target[2]).toBe(rows[0]);
  swap(1, 1, target);
  expect(target).toEqual(reference);
  expect(() => new compat.DenseMatrix(2, 3)).toThrow(/Invalid datatype/);
  expect(new NativeDenseMatrix(2, 3)).toBeInstanceOf(NativeDenseMatrix);
});
