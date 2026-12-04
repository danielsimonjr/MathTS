import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const oracle = Reflect.get(mathjs, 'SparseMatrix') as typeof compat.SparseMatrix;

it('exposes writable named SparseMatrix helpers with MathJS metadata', () => {
  for (const key of ['_swapRows', '_forEachRow'] as const) {
    const actual = Object.getOwnPropertyDescriptor(compat.SparseMatrix, key)!;
    const expected = Object.getOwnPropertyDescriptor(oracle, key)!;
    expect({ ...actual, value: undefined }).toEqual({ ...expected, value: undefined });
    expect([actual.value.name, actual.value.length]).toEqual([
      expected.value.name,
      expected.value.length,
    ]);
  }
});

it('preserves pinned CSC row permutation for valued and structural data', () => {
  const ptr = [0, 2, 2, 3];
  for (const input of [[2, 4, 6], null]) {
    const index = [0, 1, 0];
    const expectedIndex = index.slice();
    const values = input?.slice() ?? null;
    const expectedValues = input?.slice() ?? null;
    const swap = compat.SparseMatrix._swapRows;
    swap(0, 2, 3, values, index, ptr);
    oracle._swapRows(0, 2, 3, expectedValues, expectedIndex, ptr);
    expect([index, values]).toEqual([expectedIndex, expectedValues]);
  }
});

it('matches named sparse column iteration and structural errors', () => {
  function observe(Ctor: typeof compat.SparseMatrix, column: number, values: number[] | null) {
    const calls: unknown[][] = [];
    try {
      const forEachRow = Ctor._forEachRow;
      forEachRow(column, values, [0, 2], [0, 2, 2], (...args) => calls.push(args));
      return calls;
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      return [calls, error.name, error.message];
    }
  }
  for (const column of [0, 1, 2]) {
    for (const values of [[7, 8], null]) {
      expect(observe(compat.SparseMatrix, column, values)).toEqual(observe(oracle, column, values));
    }
  }
});
