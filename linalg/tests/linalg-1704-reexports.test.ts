import { describe, it, expect } from 'vitest';
import * as matrixPkg from '@danielsimonjr/mathts-matrix';
import * as linalgPkg from '../src/index.js';

const REEXPORTED_1704_NAMES = [
  'HermiteReduce',
  'HermiteDecomposition',
  'SmithReduce',
  'SmithDecomposition',
  'PfaffianDet',
  'LDLDecomposition',
  'PolynomialHermiteDecomposition',
  'PolynomialHermiteReduce',
  'PolynomialSmithDecomposition',
  'PolynomialSmithReduce',
  'PopovDecomposition',
  'RankDecomposition',
  'RangeSpace',
  'DrazinInverse',
  'FrobeniusReduce',
  'FrobeniusDecomposition',
  'JordanReduce',
  'EigenvalueDecomposition',
  'OrderedSchurDecomposition',
  'eighTridiagonal',
  'eigvalshTridiagonal',
  'eigBanded',
  'eigvalsBanded',
  'pinvh',
  'solveCirculant',
  'matmulToeplitz',
  'solvehBanded',
  'cossin',
  'diagsvd',
  'orthogonalProcrustes',
  'qrMultiply',
  'matrixBalance',
  'coshm',
  'sinhm',
  'tanhm',
  'tanm',
  'expmFrechet',
  'expmCond',
  'matvec',
  'vecmat',
  'vecdot',
  'multiDot',
  'tensorinv',
  'tensorsolve',
  'pagepinv',
  'pagelsqminnorm',
  'matrixTranspose',
  'PadLeft',
  'PadRight',
  'Span',
  'NonThreadable',
  'isNonThreadable',
  'vec',
  'vhlookup',
  'Vectors',
  'Matrices',
  'VectorSymbol',
  'MatrixSymbol',
  'SymbolicZerosArray',
  'SymbolicOnesArray',
  'SymbolicIdentityArray',
  'SymbolicDeltaProductArray',
  'Indexed',
  'SymmetrizedArray',
  'Symmetrize',
  'TensorWedge',
  'TargetStructure',
  'UnitVector',
  'VectorGreater',
  'VectorGreaterEqual',
  'VectorLess',
  'VectorLessEqual',
  'LinAlgError',
  'diagonal',
] as const;

describe('@danielsimonjr/mathts-linalg #1704 re-exports', () => {
  it('re-exports every #1704 binding of @danielsimonjr/mathts-matrix', () => {
    for (const name of REEXPORTED_1704_NAMES) {
      expect(linalgPkg[name], name).toBeTypeOf('function');
      expect(linalgPkg[name], name).toBe(matrixPkg[name]);
    }
  });

  it('runs the examples of the documentation', () => {
    expect(
      linalgPkg.HermiteReduce([
        [2, 4],
        [3, 5],
      ])
    ).toEqual([
      [1n, 1n],
      [0n, 2n],
    ]);
    expect(linalgPkg.UnitVector(3, 0)).toEqual([1, 0, 0]);
    expect(
      linalgPkg.diagonal(
        [
          [1, 2],
          [3, 4],
        ],
        1
      )
    ).toEqual([2]);
  });
});
