import * as oracle from 'mathjs';
import { expect, it } from 'vitest';
import * as compat from '../../src/index.js';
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
  ] as unknown as [MatrixConstructors, MatrixConstructors][];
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
