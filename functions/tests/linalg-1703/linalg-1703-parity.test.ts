/**
 * End-to-end public-API parity tests for issue #1703 (`LINALG-1-p1`) on
 * `@danielsimonjr/mathts-functions`.
 *
 * Covers every functions-side wrapper enhancement (`cholesky`, `cond`, `linsolve`,
 * `qr`, `schur`, `funm`, `jordanForm`, `ldl`, `norm`, `norm1`/`norm2`/`norme`/`normi`,
 * `outer`) plus re-exported Group D / Group N / Group B symbols.
 *
 * Pinned reference values come from `matrix/tests/operations/decompositions-1703/linalg-1703-oracle-ref.json`
 * (NumPy 2.5.5 / SciPy 1.18.1 / SymPy 1.14.0 / mpmath 1.3.0; no live Python at test time).
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Complex, DimensionError, Unit } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  cholesky,
  chol,
  cholFlag,
  cho_factor,
  cho_solve,
  cholesky_banded,
  cho_solve_banded,
  cond,
  cond1,
  conde,
  condi,
  eig,
  eigvals,
  eigh,
  eigvalsh,
  eigsK,
  condeig,
  expm,
  expmv,
  funm,
  gsvd,
  jordanForm,
  JordanDecomposition,
  ldl,
  BunchKaufmanDecomposition,
  CoreNilpotentDecomposition,
  clarkson_woodruff_transform,
  balance,
  decomposition,
  linsolve,
  lstsq,
  lstsqFull,
  lsqminnorm,
  lscov,
  lu_factor,
  matrixRank,
  mpower,
  norm,
  norm1,
  norm2,
  norme,
  normi,
  matrix_norm,
  vector_norm,
  vecnorm,
  normest,
  rcond,
  bandwidth,
  Adjugate,
  Minors,
  Permanent,
  outer,
  outer2d,
  innerProduct,
  traceOffset,
  Band,
  CenterArray,
  qr,
  planerot,
  qr_update,
  qr_insert,
  qr_delete,
  schur,
  ordeig,
  rsf2csf,
  cdf2rdf,
  ordschur,
  ordqz,
  svd,
  svdvals,
  svdappend,
  svdsketch,
  pagetranspose,
  pagectranspose,
  pageinv,
  pagemldivide,
  pagemrdivide,
  pagenorm,
  pageeig,
  pagesvd,
  detBatched,
  invBatched,
  solveBatched,
  choleskyBatched,
  eigBatched,
  svdBatched,
  crossBatched,
  matmulBatched,
  ArrayFilter,
  ArrayRules,
  ArrayDot,
  ArrayResample,
  Arrays,
  ArraySymbol,
  ArrayExpand,
  ArraySimplify,
  ComponentExpand,
  matrix,
} from '../../src/index.js';

const here = dirname(fileURLToPath(import.meta.url));
const oraclePath = join(
  here,
  '../../../matrix/tests/operations/decompositions-1703/linalg-1703-oracle-ref.json'
);
const oracle = JSON.parse(readFileSync(oraclePath, 'utf8'));

describe('@danielsimonjr/mathts-functions #1703 wrapper enhancements', () => {
  it('cholesky supports upper/lower options and rejects unknown or extra arguments (Rows 1-2)', () => {
    const { A_spd, L, U } = oracle.cholesky;
    expect(cholesky(A_spd).L).toEqual(expect.any(Array));
    const rLow = cholesky(A_spd, 'lower');
    const rUp = cholesky(A_spd, { upper: true });
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        expect(rLow.L[i][j]).toBeCloseTo(L[i][j], 12);
        expect(rUp.U[i][j]).toBeCloseTo(U[i][j], 12);
      }
    }
    expect(() => cholesky(A_spd, { unknownKey: true } as never)).toThrow(TypeError);
    expect(() => (cholesky as (...args: unknown[]) => unknown)(A_spd, 'upper', 'extra')).toThrow(
      TypeError
    );
  });

  it('cond(A, p) supports all p-norms on Arrays and DenseMatrices (Rows 3, 87-89)', () => {
    const { A_cond, cond_norms } = oracle.svd_cond_ls;
    expect(cond(A_cond) as number).toBeCloseTo(cond_norms['2'], 10);
    expect(cond(A_cond, 1) as number).toBeCloseTo(cond_norms['1'], 10);
    expect(cond(A_cond, -1) as number).toBeCloseTo(cond_norms['-1'], 10);
    expect(cond(A_cond, 2) as number).toBeCloseTo(cond_norms['2'], 10);
    expect(cond(A_cond, -2) as number).toBeCloseTo(cond_norms['-2'], 10);
    expect(cond(A_cond, Infinity) as number).toBeCloseTo(cond_norms['inf'], 10);
    expect(cond(A_cond, -Infinity) as number).toBeCloseTo(cond_norms['-inf'], 10);
    expect(cond(A_cond, 'fro') as number).toBeCloseTo(cond_norms['fro'], 10);
    expect(cond(A_cond, { p: 1 }) as number).toBeCloseTo(cond_norms['1'], 10);
    expect(cond(DenseMatrix.fromArray(A_cond), Infinity) as number).toBeCloseTo(
      cond_norms['inf'],
      10
    );
    expect(cond1(A_cond)).toBeCloseTo(cond_norms['1'], 10);
    expect(conde(A_cond)).toBeCloseTo(cond_norms['fro'], 10);
    expect(condi(A_cond)).toBeCloseTo(cond_norms['inf'], 10);
  });

  it('linsolve supports MATLAB opts (LT/UT/SYM/POSDEF/TRANSA/RECT/UHESS) and multi-column RHS while keeping 2-arg contract (Row 11)', () => {
    // 2-arg backward compatibility
    expect(
      linsolve(
        [
          [2, 1],
          [1, 3],
        ],
        [5, 10]
      )
    ).toEqual([1, 3]);
    expect(() =>
      linsolve(
        [
          [2, 1],
          [1, 3],
        ],
        [
          [1, 0],
          [0, 1],
        ]
      )
    ).toThrow(TypeError);

    // LT & UT
    const xLT = linsolve(
      [
        [2, 0],
        [1, 3],
      ],
      [4, 11],
      { LT: true }
    );
    expect(xLT[0]).toBeCloseTo(2, 12);
    expect(xLT[1]).toBeCloseTo(3, 12);

    const xUT = linsolve(
      [
        [2, 1],
        [0, 3],
      ],
      [5, 9],
      { UT: true }
    );
    expect(xUT[0]).toBeCloseTo(1, 12);
    expect(xUT[1]).toBeCloseTo(3, 12);

    // TRANSA + LT -> solves L^T x = b (upper triangular)
    const xTransLT = linsolve(
      [
        [2, 0],
        [1, 3],
      ],
      [5, 9],
      { LT: true, TRANSA: true }
    );
    expect(xTransLT[0]).toBeCloseTo(1, 12);
    expect(xTransLT[1]).toBeCloseTo(3, 12);

    // POSDEF
    const { A_spd, b_spd, x_cho, B_spd, X_cho } = oracle.cholesky as {
      A_spd: number[][];
      b_spd: number[];
      x_cho: number[];
      B_spd: number[][];
      X_cho: number[][];
    };
    const xPd = linsolve(A_spd, b_spd, { POSDEF: true });
    for (let i = 0; i < 3; i++) expect(xPd[i]).toBeCloseTo(x_cho[i], 11);

    // Multi-column RHS with POSDEF
    const Xpd = linsolve(A_spd, B_spd, { POSDEF: true }) as number[][];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) expect(Xpd[i][j]).toBeCloseTo(X_cho[i][j], 11);
    }

    // SYM indefinite (2x2 Bunch-Kaufman pivot)
    const xSym = linsolve(
      [
        [0, 2, 1],
        [2, 0, 3],
        [1, 3, 1],
      ],
      [3, 5, 5],
      { SYM: true }
    );
    expect(xSym[0]).toBeCloseTo(1, 11);
    expect(xSym[1]).toBeCloseTo(1, 11);
    expect(xSym[2]).toBeCloseTo(1, 11);

    // RECT least-squares
    const { A_ls, b_ls, x_ls } = oracle.svd_cond_ls;
    const xRect = linsolve(A_ls, b_ls, { RECT: true });
    for (let i = 0; i < 2; i++) expect(xRect[i]).toBeCloseTo(x_ls[i], 11);

    // UHESS
    const xUh = linsolve(
      [
        [2, 1, 0],
        [1, 3, 1],
        [0, 1, 2],
      ],
      [3, 5, 3],
      { UHESS: true }
    );
    for (let i = 0; i < 3; i++) expect(xUh[i]).toBeCloseTo(1, 11);

    // Validation errors
    expect(() =>
      linsolve(
        [
          [2, 0],
          [0, 3],
        ],
        [2, 3],
        { LT: true, UT: true }
      )
    ).toThrow(TypeError);
    expect(() =>
      linsolve(
        [
          [2, 0],
          [0, 3],
        ],
        [2, 3],
        { BOGUS: true } as never
      )
    ).toThrow(TypeError);
  });

  it('qr factory supports mode reduced/complete/r/raw and preserves 1-arg default (Row 17)', () => {
    const { A_tall, h_raw, tau_raw } = oracle.lu_qr;
    const def = qr(A_tall) as { Q: number[][]; R: number[][] };
    expect(def.Q.length).toBe(4);
    expect(def.Q[0].length).toBe(4); // mathjs complete default preserved

    const red = qr(A_tall, 'reduced') as { Q: number[][]; R: number[][] };
    expect(red.Q.length).toBe(4);
    expect(red.Q[0].length).toBe(2);
    expect(red.R.length).toBe(2);

    const rOnly = qr(A_tall, 'r') as { R: number[][] };
    expect(rOnly.R.length).toBe(2);

    const raw = qr(A_tall, { mode: 'raw' }) as { h: number[][]; tau: number[] };
    for (let i = 0; i < raw.h.length; i++) {
      for (let j = 0; j < raw.h[0].length; j++) expect(raw.h[i][j]).toBeCloseTo(h_raw[i][j], 11);
    }
    for (let i = 0; i < raw.tau.length; i++) expect(raw.tau[i]).toBeCloseTo(tau_raw[i], 11);
  });

  it('schur supports complex mode on Array and Matrix while keeping 1-arg real Schur default (Row 68)', () => {
    const rot = [
      [0, -1],
      [1, 0],
    ];
    const realRes = schur(rot) as { U: number[][]; T: number[][] };
    expect(realRes.T[1][0]).toBeCloseTo(1, 12);

    const cRes = schur(rot, 'complex') as { U: Complex[][]; T: Complex[][] };
    expect(cRes.T[0][0]).toBeInstanceOf(Complex);
    expect(Math.hypot(cRes.T[1][0].re, cRes.T[1][0].im)).toBeLessThan(1e-12);
    const ims = [cRes.T[0][0].im, cRes.T[1][1].im].sort((a, b) => a - b);
    expect(ims[0]).toBeCloseTo(-1, 12);
    expect(ims[1]).toBeCloseTo(1, 12);

    const cMat = schur(matrix(rot), 'complex') as {
      U: { toArray(): Complex[][] };
      T: { toArray(): Complex[][] };
    };
    expect(cMat.T.toArray()[0][0]).toBeInstanceOf(Complex);
    expect(() => schur(rot, 'invalid')).toThrow(TypeError);
  });

  it('funm accepts Math.exp without casts, jordanForm snaps defective 4, matrixRank uses relative tol, and ldl supports upper (Rows 10, 35, 38, 42)', () => {
    // Row 35: Math.exp compiles and works directly without `as never`!
    const A = [
      [1, 2],
      [0, 3],
    ];
    const want = expm(A) as number[][];
    const got = funm(A, Math.exp);
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        expect(got.re[i][j]).toBeCloseTo(want[i][j], 10);
        expect(got.im[i][j]).toBeCloseTo(0, 12);
      }
    }

    // Row 10: defective eigenvalue 4
    const jf = jordanForm([
      [5, -1],
      [1, 3],
    ]);
    expect(jf.J).toEqual([
      [4, 1],
      [0, 4],
    ]);
    expect(
      JordanDecomposition([
        [5, -1],
        [1, 3],
      ]).J
    ).toEqual([
      [4, 1],
      [0, 4],
    ]);

    // Row 42: relative tolerance
    expect(
      matrixRank([
        [1e-12, 0],
        [0, 1e-12],
      ])
    ).toBe(2);

    // Row 38: ldl upper option
    const A_sym = [
      [1, 2, 3],
      [2, 1, 4],
      [3, 4, 1],
    ];
    const up = ldl(A_sym, { upper: true });
    expect(up.U[1][0]).toBe(0);
    expect(up.U[2][0]).toBe(0);
    expect(up.U[2][1]).toBe(0);
  });

  it('norm, norm1, norm2, norme, normi support axis, keepdims, nuc, -1/-2/-inf, and Unit vectors (Rows 16, 41, 44-46, 48, 73)', () => {
    const { A_norm, norm_vals } = oracle.norms_trace_inner;
    expect(norm(A_norm, 'nuc') as number).toBeCloseTo(norm_vals.nuc, 11);
    expect(norm(A_norm, -1)).toBe(norm_vals['-1']);
    expect(norm(A_norm, -2) as number).toBeCloseTo(norm_vals['-2'], 11);
    expect(norm(A_norm, -Infinity)).toBe(norm_vals['-inf']);
    expect(norm(A_norm, 1, 1)).toEqual(norm_vals.axis1_1);
    expect(norm(A_norm, Infinity, 1, true)).toEqual(norm_vals.axis1_inf_keepdims);

    const uVec = [new Unit(3, 'm'), new Unit(4, 'm')];
    expect(Number((norm(uVec) as Unit).toNumeric('m'))).toBeCloseTo(5, 12);
    expect(Number((norm1(uVec) as Unit).toNumeric('m'))).toBeCloseTo(7, 12);
    expect(Number((norm2(uVec) as Unit).toNumeric('m'))).toBeCloseTo(5, 12);
    expect(Number((norme(uVec) as Unit).toNumeric('m'))).toBeCloseTo(5, 12);
    expect(Number((normi(uVec) as Unit).toNumeric('m'))).toBeCloseTo(4, 12);
    expect(norm2([3, 4])).toBeCloseTo(5, 12);
    expect(
      norm2([
        [3, 0],
        [0, 2],
      ])
    ).toBeCloseTo(3, 12);
    expect(Number((norm2(new Unit(-5, 'm')) as Unit).toNumeric('m'))).toBeCloseTo(5, 12);
    expect(() => norm2([new Unit(3, 'm'), new Unit(4, 's')])).toThrow(DimensionError);
  });

  it('all re-exported Group D, Group N, and Group B functions are callable from @danielsimonjr/mathts-functions', () => {
    expect(typeof eig).toBe('function');
    expect(typeof eigvals).toBe('function');
    expect(typeof svd).toBe('function');
    expect(typeof lstsq).toBe('function');
    expect(typeof chol).toBe('function');
    expect(typeof cholFlag).toBe('function');
    expect(typeof cho_factor).toBe('function');
    expect(typeof cho_solve).toBe('function');
    expect(typeof cholesky_banded).toBe('function');
    expect(typeof cho_solve_banded).toBe('function');
    expect(typeof lu_factor).toBe('function');
    expect(typeof planerot).toBe('function');
    expect(typeof qr_update).toBe('function');
    expect(typeof qr_insert).toBe('function');
    expect(typeof qr_delete).toBe('function');
    expect(typeof ordeig).toBe('function');
    expect(typeof rsf2csf).toBe('function');
    expect(typeof cdf2rdf).toBe('function');
    expect(typeof ordschur).toBe('function');
    expect(typeof ordqz).toBe('function');
    expect(typeof eigh).toBe('function');
    expect(typeof eigvalsh).toBe('function');
    expect(typeof svdvals).toBe('function');
    expect(typeof svdappend).toBe('function');
    expect(typeof svdsketch).toBe('function');
    expect(typeof gsvd).toBe('function');
    expect(typeof condeig).toBe('function');
    expect(typeof eigsK).toBe('function');
    expect(typeof balance).toBe('function');
    expect(typeof BunchKaufmanDecomposition).toBe('function');
    expect(typeof CoreNilpotentDecomposition).toBe('function');
    expect(typeof clarkson_woodruff_transform).toBe('function');
    expect(typeof decomposition).toBe('function');
    expect(typeof Adjugate).toBe('function');
    expect(typeof Minors).toBe('function');
    expect(typeof Permanent).toBe('function');
    expect(typeof bandwidth).toBe('function');
    expect(typeof rcond).toBe('function');
    expect(typeof normest).toBe('function');
    expect(typeof vecnorm).toBe('function');
    expect(typeof expmv).toBe('function');
    expect(typeof lscov).toBe('function');
    expect(typeof mpower).toBe('function');
    expect(typeof lstsqFull).toBe('function');
    expect(typeof lsqminnorm).toBe('function');
    expect(typeof matrix_norm).toBe('function');
    expect(typeof vector_norm).toBe('function');
    expect(typeof traceOffset).toBe('function');
    expect(typeof innerProduct).toBe('function');
    expect(typeof outer2d).toBe('function');
    expect(typeof Band).toBe('function');
    expect(typeof CenterArray).toBe('function');
    expect(typeof pagetranspose).toBe('function');
    expect(typeof pagectranspose).toBe('function');
    expect(typeof pageinv).toBe('function');
    expect(typeof pagemldivide).toBe('function');
    expect(typeof pagemrdivide).toBe('function');
    expect(typeof pagenorm).toBe('function');
    expect(typeof pageeig).toBe('function');
    expect(typeof pagesvd).toBe('function');
    expect(typeof detBatched).toBe('function');
    expect(typeof invBatched).toBe('function');
    expect(typeof solveBatched).toBe('function');
    expect(typeof choleskyBatched).toBe('function');
    expect(typeof eigBatched).toBe('function');
    expect(typeof svdBatched).toBe('function');
    expect(typeof crossBatched).toBe('function');
    expect(typeof matmulBatched).toBe('function');
    expect(typeof ArrayFilter).toBe('function');
    expect(typeof ArrayRules).toBe('function');
    expect(typeof ArrayDot).toBe('function');
    expect(typeof ArrayResample).toBe('function');
    expect(typeof Arrays).toBe('function');
    expect(typeof ArraySymbol).toBe('function');
    expect(typeof ArrayExpand).toBe('function');
    expect(typeof ArraySimplify).toBe('function');
    expect(typeof ComponentExpand).toBe('function');

    // Quick end-to-end assertions
    expect(outer([1, 2], [3, 4], { shape: '2d' })).toEqual([
      [3, 4],
      [6, 8],
    ]);
    expect(outer2d([1, 2], [3, 4])).toEqual([
      [3, 4],
      [6, 8],
    ]);
    expect(
      Permanent([
        [1, 2],
        [3, 4],
      ])
    ).toBe(10);
    expect(innerProduct([1, 2, 3], [4, 5, 6])).toBe(32);
    expect(
      traceOffset(
        [
          [1, 2, 3],
          [4, 5, 6],
        ],
        1
      )
    ).toBe(8);
  });
});
