import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Complex } from '@danielsimonjr/mathts-core';
import {
  DenseMatrix,
  SparseMatrix,
  DiskMatrix,
  JordanMatrix,
  rosser,
  gallery,
  issymmetric,
  ishermitian,
  isdiag,
  istril,
  istriu,
  isbanded,
  SquareMatrixQ,
  VectorQ,
  SymmetricMatrixQ,
  AntisymmetricMatrixQ,
  HermitianMatrixQ,
  AntihermitianMatrixQ,
  DiagonalMatrixQ,
  LowerTriangularMatrixQ,
  UpperTriangularMatrixQ,
  OrthogonalMatrixQ,
  NormalMatrixQ,
  PositiveDefiniteMatrixQ,
  PositiveSemidefiniteMatrixQ,
  NegativeDefiniteMatrixQ,
  NegativeSemidefiniteMatrixQ,
  IndefiniteMatrixQ,
  DiagonalizableMatrixQ,
  type ComplexOrRealMatrixInput,
} from '../../../src/index.js';

interface ComplexJson {
  re: number;
  im: number;
}

interface PredicateOracleRow {
  label: string;
  isComplex: boolean;
  matrix: Array<Array<number | ComplexJson>>;
  symmetric: boolean;
  antisymmetric: boolean;
  hermitian: boolean;
  antihermitian: boolean;
  diagonal: boolean;
  lowerTriangular: boolean;
  upperTriangular: boolean;
  orthogonal: boolean;
  normal: boolean;
  positiveDefinite: boolean;
  positiveSemidefinite: boolean;
  negativeDefinite: boolean;
  negativeSemidefinite: boolean;
  indefinite: boolean;
  diagonalizable: boolean;
}

const here = dirname(fileURLToPath(import.meta.url));
const oracle: { predicates: PredicateOracleRow[] } = JSON.parse(
  readFileSync(join(here, 'special-matrices-1705-oracle.json'), 'utf8')
);

function materializeMatrix(row: PredicateOracleRow): ComplexOrRealMatrixInput {
  if (!row.isComplex) {
    return row.matrix as number[][];
  }
  return row.matrix.map((r) =>
    r.map((entry) => {
      if (typeof entry === 'number') return new Complex(entry, 0);
      return new Complex(entry.re, entry.im);
    })
  );
}

describe('SymPy differential oracle for all matrix structure predicates (#1705)', () => {
  for (const row of oracle.predicates) {
    it(`matches SymPy exact classification on "${row.label}"`, () => {
      const M = materializeMatrix(row);

      expect(issymmetric(M)).toBe(row.symmetric);
      expect(issymmetric(M, 'skew')).toBe(row.antisymmetric);
      expect(ishermitian(M)).toBe(row.hermitian);
      expect(ishermitian(M, 'skew')).toBe(row.antihermitian);
      expect(isdiag(M)).toBe(row.diagonal);
      expect(istril(M)).toBe(row.lowerTriangular);
      expect(istriu(M)).toBe(row.upperTriangular);

      expect(SquareMatrixQ(M)).toBe(true);
      expect(SymmetricMatrixQ(M)).toBe(row.symmetric);
      expect(AntisymmetricMatrixQ(M)).toBe(row.antisymmetric);
      expect(HermitianMatrixQ(M)).toBe(row.hermitian);
      expect(AntihermitianMatrixQ(M)).toBe(row.antihermitian);
      expect(DiagonalMatrixQ(M)).toBe(row.diagonal);
      expect(LowerTriangularMatrixQ(M)).toBe(row.lowerTriangular);
      expect(UpperTriangularMatrixQ(M)).toBe(row.upperTriangular);
      expect(OrthogonalMatrixQ(M)).toBe(row.orthogonal);
      expect(NormalMatrixQ(M)).toBe(row.normal);
      expect(PositiveDefiniteMatrixQ(M)).toBe(row.positiveDefinite);
      expect(PositiveSemidefiniteMatrixQ(M)).toBe(row.positiveSemidefinite);
      expect(NegativeDefiniteMatrixQ(M)).toBe(row.negativeDefinite);
      expect(NegativeSemidefiniteMatrixQ(M)).toBe(row.negativeSemidefinite);
      expect(IndefiniteMatrixQ(M)).toBe(row.indefinite);
      expect(DiagonalizableMatrixQ(M)).toBe(row.diagonalizable);
    });
  }
});

describe('Matrix structure predicates: containers, tolerances, bands, and edge cases (#1705)', () => {
  it('supports DenseMatrix, SparseMatrix, Float64Array, and packed matrix descriptors', () => {
    const densePD = DenseMatrix.fromArray([
      [4, 1, 0],
      [1, 3, -1],
      [0, -1, 2],
    ]);
    const sparsePD = SparseMatrix.fromDense(densePD);
    const packedPD = {
      data: new Float64Array([4, 1, 0, 1, 3, -1, 0, -1, 2]),
      rows: 3,
      cols: 3,
    };

    for (const input of [densePD, sparsePD, packedPD]) {
      expect(SquareMatrixQ(input)).toBe(true);
      expect(issymmetric(input)).toBe(true);
      expect(ishermitian(input)).toBe(true);
      expect(isbanded(input, 1, 1)).toBe(true);
      expect(isdiag(input)).toBe(false);
      expect(PositiveDefiniteMatrixQ(input)).toBe(true);
      expect(NormalMatrixQ(input)).toBe(true);
      expect(DiagonalizableMatrixQ(input)).toBe(true);
    }
  });

  it('handles tolerances and diagonal offsets cleanly', () => {
    const almostSym = [
      [1, 2],
      [2 + 1e-6, 1],
    ];
    expect(issymmetric(almostSym)).toBe(false);
    expect(issymmetric(almostSym, 1e-5)).toBe(true);
    expect(issymmetric(almostSym, 'nonskew', 1e-5)).toBe(true);
    expect(SymmetricMatrixQ(almostSym)).toBe(false);
    expect(SymmetricMatrixQ(almostSym, 1e-5)).toBe(true);

    const superDiag = [
      [0, 2, 0],
      [0, 0, 3],
      [0, 0, 0],
    ];
    expect(DiagonalMatrixQ(superDiag)).toBe(false);
    expect(DiagonalMatrixQ(superDiag, { k: 1 })).toBe(true);
    expect(UpperTriangularMatrixQ(superDiag, { k: 1 })).toBe(true);
    expect(LowerTriangularMatrixQ(superDiag, { k: 1 })).toBe(true);
    expect(LowerTriangularMatrixQ(superDiag, { k: 0 })).toBe(false);
  });

  it('checks isbanded on rectangular and banded matrices', () => {
    const rect = [
      [1, 2, 0, 0],
      [3, 4, 5, 0],
      [0, 6, 7, 8],
    ];
    expect(isbanded(rect, 1, 1)).toBe(true);
    expect(isbanded(rect, 0, 1)).toBe(false);
    expect(isbanded(rect, 1, 0)).toBe(false);
    expect(
      isdiag([
        [1, 0, 0],
        [0, 2, 0],
      ])
    ).toBe(true);
    expect(
      istril([
        [1, 0, 0],
        [2, 3, 0],
      ])
    ).toBe(true);
    expect(
      istriu([
        [1, 2, 3],
        [0, 4, 5],
      ])
    ).toBe(true);
  });

  it('checks SquareMatrixQ and VectorQ across scalars, arrays, typed arrays, and predicates', () => {
    expect(SquareMatrixQ([[1]])).toBe(true);
    expect(
      SquareMatrixQ([
        [1, 2],
        [3, 4],
      ])
    ).toBe(true);
    expect(
      SquareMatrixQ([
        [1, 2, 3],
        [4, 5, 6],
      ])
    ).toBe(false);
    expect(SquareMatrixQ([[1, 2], [3]])).toBe(false);
    expect(SquareMatrixQ([1, 2, 3])).toBe(false);
    expect(SquareMatrixQ([])).toBe(false);
    expect(SquareMatrixQ([[[1]]])).toBe(false);
    expect(SquareMatrixQ(42)).toBe(false);
    expect(SquareMatrixQ(null)).toBe(false);

    expect(VectorQ([])).toBe(true);
    expect(VectorQ([1, 2, 3])).toBe(true);
    expect(VectorQ(new Float64Array([1, 2, 3]))).toBe(true);
    expect(VectorQ([1, 2, 3], (x) => typeof x === 'number' && x > 0)).toBe(true);
    expect(VectorQ([1, -2, 3], (x) => typeof x === 'number' && x > 0)).toBe(false);
    expect(
      VectorQ([
        [1, 2],
        [3, 4],
      ])
    ).toBe(false);
    expect(
      VectorQ(
        DenseMatrix.fromArray([
          [1, 2],
          [3, 4],
        ])
      )
    ).toBe(false);
    expect(VectorQ(5)).toBe(false);
    expect(VectorQ('abc')).toBe(false);
    expect(VectorQ(null)).toBe(false);
    expect(() => Reflect.apply(VectorQ, undefined, [[1, 2], 'not-a-fn'])).toThrow(TypeError);
  });

  it('handles DiskMatrix, Rosser, Gear, and large Jordan blocks accurately', () => {
    expect(PositiveSemidefiniteMatrixQ(DiskMatrix(1))).toBe(true);
    expect(IndefiniteMatrixQ(DiskMatrix(1))).toBe(false);
    expect(IndefiniteMatrixQ(DiskMatrix(2))).toBe(true);

    expect(DiagonalizableMatrixQ(rosser())).toBe(true);
    expect(IndefiniteMatrixQ(rosser())).toBe(true);

    expect(DiagonalizableMatrixQ(gallery('gearmat', 4))).toBe(false);
    // Large Jordan block (order 7 > MAX_TRACKED_BLOCK=6) caught by eigenvector conditioning
    expect(DiagonalizableMatrixQ(JordanMatrix(2, 7))).toBe(false);
  });

  it('handles empty matrices, rectangular matrices, NaN/Infinity, and invalid inputs cleanly', () => {
    // MATLAB predicates treat empty 0x0 vacuously as true
    expect(issymmetric([])).toBe(true);
    expect(ishermitian([])).toBe(true);
    expect(isdiag([])).toBe(true);
    expect(istril([])).toBe(true);
    expect(istriu([])).toBe(true);
    expect(isbanded([], 0, 0)).toBe(true);

    // Mathematica *Q predicates return false on empty []
    expect(SymmetricMatrixQ([])).toBe(false);
    expect(PositiveDefiniteMatrixQ([])).toBe(false);
    expect(IndefiniteMatrixQ([])).toBe(false);
    expect(DiagonalizableMatrixQ([])).toBe(false);

    // NaN / Infinity never silently return true
    const nanMat = [
      [1, NaN],
      [NaN, 1],
    ];
    expect(issymmetric(nanMat)).toBe(false);
    expect(ishermitian(nanMat)).toBe(false);
    expect(
      isdiag([
        [NaN, 0],
        [0, 1],
      ])
    ).toBe(false);
    expect(SymmetricMatrixQ(nanMat)).toBe(false);
    expect(
      PositiveDefiniteMatrixQ([
        [Infinity, 0],
        [0, 1],
      ])
    ).toBe(false);
    expect(
      DiagonalizableMatrixQ([
        [NaN, 0],
        [0, 1],
      ])
    ).toBe(false);

    // Rectangular orthogonal matrices (Wolfram convention: A^T A = I or A A^T = I)
    const wideOrth = [
      [1, 0, 0],
      [0, 1, 0],
    ];
    expect(OrthogonalMatrixQ(wideOrth)).toBe(true);
    const tallOrth = [
      [1, 0],
      [0, 1],
      [0, 0],
    ];
    expect(OrthogonalMatrixQ(tallOrth)).toBe(true);

    // Invalid types and tolerances throw TypeError / RangeError
    expect(() => Reflect.apply(issymmetric, undefined, [5])).toThrow(TypeError);
    expect(() => Reflect.apply(issymmetric, undefined, [[[1]], 'bogus'])).toThrow(RangeError);
    expect(() => issymmetric([[1]], -1)).toThrow(RangeError);
    expect(() => issymmetric([[1]], NaN)).toThrow(RangeError);
    expect(() => isbanded([[1]], -1, 0)).toThrow(RangeError);
    expect(() => Reflect.apply(PositiveDefiniteMatrixQ, undefined, ['bad'])).toThrow(TypeError);
    expect(() => PositiveDefiniteMatrixQ([[1]], -0.1)).toThrow(RangeError);
  });

  it('OrthogonalMatrixQ takes the options tolerance and normalized (#1704)', () => {
    // Columns (1, 1) and (1, -1): orthogonal, with length sqrt(2).
    const A = [
      [1, 1],
      [1, -1],
    ];
    expect(OrthogonalMatrixQ(A)).toBe(false);
    expect(OrthogonalMatrixQ(A, { normalized: false })).toBe(true);
    const skew = [
      [1, 1],
      [1, -1.01],
    ];
    expect(OrthogonalMatrixQ(skew, { normalized: false })).toBe(false);
    expect(OrthogonalMatrixQ(skew, { normalized: false, tolerance: 0.02 })).toBe(true);
    expect(OrthogonalMatrixQ([[1.001]], { tolerance: 0.01 })).toBe(true);
    expect(() => Reflect.apply(OrthogonalMatrixQ, undefined, [A, { normalized: 'no' }])).toThrow(
      TypeError
    );
  });
});
