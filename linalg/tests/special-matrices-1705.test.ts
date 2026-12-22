import { describe, it, expect } from 'vitest';
import * as matrixPkg from '@danielsimonjr/mathts-matrix';
import * as linalgPkg from '../src/index.js';

const EXPECTED_EXPORTS = [
  'magic',
  'rosser',
  'wilkinson',
  'gallery',
  'invpascal',
  'fiedler_companion',
  'fiedlerCompanion',
  'convolution_matrix',
  'convolutionMatrix',
  'toeplitz',
  'BoxMatrix',
  'CrossMatrix',
  'DiamondMatrix',
  'DiskMatrix',
  'GaussianMatrix',
  'GaborMatrix',
  'ShenCastanMatrix',
  'CauchyMatrix',
  'JordanMatrix',
  'PermutationMatrix',
  'ReflectionMatrix',
  'ScalingMatrix',
  'ShearingMatrix',
  'SymmetricMatrix',
  'HermitianMatrix',
  'LowerTriangularMatrix',
  'UpperTriangularMatrix',
  'OrthogonalMatrix',
  'BlockLowerTriangularMatrix',
  'BlockUpperTriangularMatrix',
  'issymmetric',
  'ishermitian',
  'isdiag',
  'istril',
  'istriu',
  'isbanded',
  'SquareMatrixQ',
  'VectorQ',
  'SymmetricMatrixQ',
  'AntisymmetricMatrixQ',
  'HermitianMatrixQ',
  'AntihermitianMatrixQ',
  'DiagonalMatrixQ',
  'LowerTriangularMatrixQ',
  'UpperTriangularMatrixQ',
  'OrthogonalMatrixQ',
  'NormalMatrixQ',
  'PositiveDefiniteMatrixQ',
  'PositiveSemidefiniteMatrixQ',
  'NegativeDefiniteMatrixQ',
  'NegativeSemidefiniteMatrixQ',
  'IndefiniteMatrixQ',
  'DiagonalizableMatrixQ',
] as const;

describe('@danielsimonjr/mathts-linalg special matrices & predicates (#1705)', () => {
  it('re-exports all 53 canonical bindings identically from @danielsimonjr/mathts-matrix', () => {
    for (const name of EXPECTED_EXPORTS) {
      expect(typeof linalgPkg[name]).toBe('function');
      expect(linalgPkg[name]).toBe(matrixPkg[name]);
    }
  });

  it('runs end-to-end constructors, image kernels, builders, and predicates from linalg', () => {
    expect(linalgPkg.magic(3)).toEqual([
      [8, 1, 6],
      [3, 5, 7],
      [4, 9, 2],
    ]);
    expect(linalgPkg.rosser().length).toBe(8);
    expect(linalgPkg.wilkinson(3)).toEqual([
      [1, 1, 0],
      [1, 0, 1],
      [0, 1, 1],
    ]);
    expect(linalgPkg.PositiveDefiniteMatrixQ(linalgPkg.gallery('moler', 4))).toBe(true);
    expect(linalgPkg.PositiveSemidefiniteMatrixQ(linalgPkg.DiskMatrix(1))).toBe(true);
    expect(linalgPkg.IndefiniteMatrixQ(linalgPkg.DiskMatrix(2))).toBe(true);
    expect(linalgPkg.OrthogonalMatrixQ(linalgPkg.ReflectionMatrix([1, 2, 2]))).toBe(true);
    expect(linalgPkg.DiagonalizableMatrixQ(linalgPkg.JordanMatrix(2, 3))).toBe(false);
  });
});
