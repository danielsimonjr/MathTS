import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import * as matrixPkg from '@danielsimonjr/mathts-matrix';
import * as fns from '../../dist/index.js';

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

describe('@danielsimonjr/mathts-functions special matrices & predicates (#1705)', () => {
  it('exports all 53 canonical symbols from functions dist bundle', () => {
    for (const name of EXPECTED_EXPORTS) {
      expect(typeof fns[name]).toBe('function');
      expect(fns[name]).toBe(matrixPkg[name]);
    }
  });

  it('preserves boxed matrix/sparse containers in toeplitz and evaluates complex Hermitian toeplitz', () => {
    const boxedSparse = fns.toeplitz([1, 2, 3], fns.sparse([[1, 4]]));
    expect(boxedSparse).toEqual(
      fns.sparse([
        [1, 4],
        [2, 1],
        [3, 2],
      ])
    );

    const boxedDense = fns.toeplitz(fns.matrix([[1, 2, 3]]));
    expect(boxedDense).toEqual(
      fns.matrix([
        [1, 2, 3],
        [2, 1, 2],
        [3, 2, 1],
      ])
    );

    const herm = fns.toeplitz([new Complex(2, 0), new Complex(1, 3), new Complex(0, -1)]);
    expect(fns.ishermitian(herm)).toBe(true);
    expect(fns.HermitianMatrixQ(herm)).toBe(true);

    expect(fns.evaluate('toeplitz([1, 2, 3])')).toEqual(
      fns.matrix([
        [1, 2, 3],
        [2, 1, 2],
        [3, 2, 1],
      ])
    );
  });

  it('accepts boxed matrices in predicates and builders', () => {
    const M = fns.matrix([
      [4, 1],
      [1, 3],
    ]);
    const S = fns.sparse([
      [2, 0, 0],
      [1, 3, 0],
      [4, 5, 6],
    ]);
    expect(fns.SquareMatrixQ(M)).toBe(true);
    expect(fns.PositiveDefiniteMatrixQ(M)).toBe(true);
    expect(fns.issymmetric(M)).toBe(true);
    expect(fns.istril(S)).toBe(true);
    expect(fns.LowerTriangularMatrixQ(S)).toBe(true);
    expect(fns.VectorQ(fns.matrix([1, 2, 3]))).toBe(true);
    expect(fns.SymmetricMatrix(S, 'lower')).toEqual([
      [2, 1, 4],
      [1, 3, 5],
      [4, 5, 6],
    ]);
  });
});
