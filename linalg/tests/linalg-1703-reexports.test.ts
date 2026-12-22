import { describe, it, expect } from 'vitest';
import * as matrixPkg from '@danielsimonjr/mathts-matrix';
import * as linalgPkg from '../src/index.js';

const REEXPORTED_1703_NAMES = [
  'chol',
  'cholFlag',
  'choFactor',
  'cho_factor',
  'choSolve',
  'cho_solve',
  'choleskyBanded',
  'cholesky_banded',
  'choSolveBanded',
  'cho_solve_banded',
  'luFactor',
  'lu_factor',
  'planerot',
  'qrUpdate',
  'qrupdate',
  'qr_update',
  'qrInsert',
  'qrinsert',
  'qr_insert',
  'qrDelete',
  'qrdelete',
  'qr_delete',
  'ordeig',
  'rsf2csf',
  'cdf2rdf',
  'ordschur',
  'ordqz',
  'eigh',
  'eigvalsh',
  'svdvals',
  'svdappend',
  'svdsketch',
  'gsvd',
  'condeig',
  'eigsK',
  'balance',
  'bunchKaufman',
  'BunchKaufmanDecomposition',
  'coreNilpotentDecomposition',
  'CoreNilpotentDecomposition',
  'clarksonWoodruffTransform',
  'clarkson_woodruff_transform',
  'jordanDecomposition',
  'JordanDecomposition',
  'MatrixDecomposition',
  'decomposition',
  'adjugate',
  'Adjugate',
  'minors',
  'Minors',
  'permanent',
  'Permanent',
  'bandwidth',
  'rcond',
  'normest',
  'vecnorm',
  'expmv',
  'lscov',
  'mpower',
  'lstsqFull',
  'lsqminnorm',
  'cond1',
  'conde',
  'condi',
  'norm1',
  'norme',
  'normi',
  'matrixNorm',
  'matrix_norm',
  'vectorNorm',
  'vector_norm',
  'traceOffset',
  'innerProduct',
  'outer2d',
  'Band',
  'CenterArray',
  'pagetranspose',
  'pagectranspose',
  'pageinv',
  'pagemldivide',
  'pagemrdivide',
  'pagenorm',
  'pageeig',
  'pagesvd',
  'detBatched',
  'invBatched',
  'solveBatched',
  'choleskyBatched',
  'eigBatched',
  'svdBatched',
  'crossBatched',
  'matmulBatched',
  'ArrayFilter',
  'ArrayRules',
  'ArrayDot',
  'ArrayResample',
  'Arrays',
  'ArraySymbol',
  'ArrayExpand',
  'ArraySimplify',
  'ComponentExpand',
] as const;

describe('@danielsimonjr/mathts-linalg #1703 re-exports', () => {
  it('re-exports every canonical #1703 binding from @danielsimonjr/mathts-matrix', () => {
    for (const name of REEXPORTED_1703_NAMES) {
      expect(linalgPkg[name]).toBe(matrixPkg[name]);
    }
  });

  it('smoke-tests key re-exported functions end-to-end', () => {
    expect(
      linalgPkg.permanent([
        [1, 2],
        [3, 4],
      ])
    ).toBe(10);
    expect(
      linalgPkg.adjugate([
        [1, 2],
        [3, 4],
      ])
    ).toEqual([
      [4, -2],
      [-3, 1],
    ]);
    const dets = linalgPkg.detBatched([
      [
        [1, 2],
        [3, 4],
      ],
      [
        [2, 0],
        [0, 5],
      ],
    ]) as number[];
    expect(dets[0]).toBeCloseTo(-2, 12);
    expect(dets[1]).toBeCloseTo(10, 12);
  });
});
