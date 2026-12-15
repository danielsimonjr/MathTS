import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  isDenseMatrix,
  isSparseMatrix,
  type DenseMatrix,
  type SparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import type { BridgeDenseMatrix, BridgeSparseMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { nativeMatrixRows, type NativeMatrixInput } from '../acceleration/native-matrix-rows.js';

import {
  factoryIsSparseMatrix as isBoxedSparse,
  factoryIsDenseMatrix as isBoxedDense,
} from '@danielsimonjr/mathts-core/factory-substrate';

type Rows = readonly number[][];
type Input = NativeMatrixInput<Rows>;
type Triangular = {
  (a: Rows, k?: number): number[][];
  (a: DenseMatrix, k?: number): DenseMatrix;
  (a: SparseMatrix, k?: number): SparseMatrix;
  (a: BridgeDenseMatrix, k?: number): BridgeDenseMatrix;
  (a: BridgeSparseMatrix, k?: number): BridgeSparseMatrix;
  (
    a: Input,
    k?: number
  ): number[][] | DenseMatrix | SparseMatrix | BridgeDenseMatrix | BridgeSparseMatrix;
};

function triangular(name: string, keep: (diagonal: number, k: number) => boolean): Triangular {
  function extract(a: Input, k = 0) {
    const entry = (v: number, i: number, j: number) => (keep(j - i, k) ? v : 0);
    if (isSparseMatrix(a)) return a.mapNonZeros(entry);
    if (isDenseMatrix(a)) return a.map(entry);
    if (isBoxedSparse(a) && 'map' in a) {
      return (a as unknown as BridgeSparseMatrix).map(
        (v, [i, j]) => (keep(j - i, k) ? v : 0),
        true
      );
    }
    if (isBoxedDense(a) && 'map' in a) {
      const dense = a as unknown as BridgeDenseMatrix;
      if (dense.size().length !== 2)
        throw new RangeError(name + ' expects a two-dimensional matrix');
      return dense.map((v, [i, j]) => entry(v, i, j));
    }
    const rows = nativeMatrixRows(a);
    return rows.map((row, i) => row.map((v, j) => entry(v, i, j)));
  }
  return mathTyped(name, { any: (a: Input) => extract(a), 'any, number': extract }) as Triangular;
}

/** Lower triangular part, including the k-th diagonal, in the storage of the input. */
export const tril = /* @__PURE__ */ triangular('tril', (diagonal, k) => diagonal <= k);

/** Upper triangular part, including the k-th diagonal, in the storage of the input. */
export const triu = /* @__PURE__ */ triangular('triu', (diagonal, k) => diagonal >= k);
