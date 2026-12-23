import { describe, it, expect } from 'vitest';
import {
  DenseMatrix,
  SparseMatrix,
  matrixExpm,
  matrixSqrtm,
  diags,
  spdiags,
  spones,
  spalloc,
  sprand,
  sprandn,
  sprandsym,
  nonzeros,
  spfun,
  sparseEye,
  sparseBlockDiag,
  sparseKron,
  sparseKronsum,
  sparseHstack,
  sparseVstack,
  sparseBmat,
  sparseFind,
  nnz,
  density,
  symrcm,
  symamd,
  colamd,
  colperm,
  dissect,
  etree,
  symbfact,
  sprank,
  dmperm,
  spbandwidth,
  isSptriangular,
  equilibrate,
  spaugment,
  unmesh,
  sparseConnectedComponents,
  SuperLU,
  splu,
  spilu,
  spsolve,
  spsolveTriangular,
  factorized,
  spnorm,
  sparseInv,
  sparseMatrixPower,
  sparseExpm,
  LinearOperator,
  isLinearOperator,
  aslinearoperator,
  LaplacianNd,
  bicg,
  bicgstabl,
  cgs,
  qmr,
  tfqmr,
  symmlq,
  lgmres,
  gcrotmk,
  pcg,
  lsqr,
  lsmr,
  onenormest,
  expmMultiply,
  funmMultiplyKrylov,
  lobpcg,
  eigsSparse,
} from '../../../src/index.js';
import ref from './sparse-1706-scipy-ref.json';

function expectMatrixClose(actual: number[][], expected: number[][], tol = 1e-11): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expect(actual[i].length).toBe(expected[i].length);
    for (let j = 0; j < expected[i].length; j++) {
      const denom = Math.max(1, Math.abs(expected[i][j]));
      expect(Math.abs(actual[i][j] - expected[i][j]) / denom).toBeLessThanOrEqual(tol);
    }
  }
}

function expectVecClose(actual: number[], expected: number[], tol = 1e-9): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    const denom = Math.max(1, Math.abs(expected[i]));
    expect(Math.abs(actual[i] - expected[i]) / denom).toBeLessThanOrEqual(tol);
  }
}

function isValidPermutation(p: number[], n: number): boolean {
  if (p.length !== n) return false;
  const seen = new Set<number>(p);
  if (seen.size !== n) return false;
  for (const v of p) {
    if (!Number.isInteger(v) || v < 0 || v >= n) return false;
  }
  return true;
}

function permuteSymmetric(A: number[][], p: number[]): number[][] {
  return p.map((r) => p.map((c) => A[r][c]));
}

describe('Sparse constructors & structural assembly (#1706 / SciPy 1.18.1 oracle)', () => {
  const { constructors, formats } = ref;

  it('diags and spdiags match SciPy 1.18.1 exact alignment and broadcasting', () => {
    const d1 = diags(
      [
        [1, 2, 3, 4],
        [-1, -1, -1],
        [0.5, 0.5],
      ],
      [0, -1, 2],
      [4, 4]
    );
    expectMatrixClose(d1.toArray(), constructors.diags_multi, 1e-14);

    const d2 = diags([1, -2, 1], [-1, 0, 1], [4, 5]);
    expectMatrixClose(d2.toArray(), constructors.diags_scalar, 1e-14);

    const s1 = spdiags(
      [
        [1, 2, 3, 4],
        [1, 2, 3, 4],
        [1, 2, 3, 4],
      ],
      [0, -1, 2],
      4,
      4
    );
    expectMatrixClose(s1.toArray(), constructors.spdiags_mat, 1e-14);
  });

  it('sparseEye, sparseBlockDiag, sparseKron, sparseKronsum, hstack, vstack, bmat, find match SciPy 1.18.1', () => {
    expectMatrixClose(sparseEye(3, 5, 1).toArray(), constructors.eye_rect_k1, 1e-14);
    expectMatrixClose(sparseEye(4, 3, -1).toArray(), constructors.eye_rect_km1, 1e-14);

    const A = SparseMatrix.fromDense(
      DenseMatrix.fromArray([
        [1, 2],
        [0, 3],
      ])
    );
    const B = SparseMatrix.fromDense(
      DenseMatrix.fromArray([
        [4, 0],
        [5, 6],
      ])
    );
    expectMatrixClose(sparseBlockDiag([A, B]).toArray(), constructors.block_diag, 1e-14);
    expectMatrixClose(sparseKron(A, B).toArray(), constructors.kron, 1e-14);
    expectMatrixClose(sparseKronsum(A, B).toArray(), constructors.kronsum, 1e-14);
    expectMatrixClose(sparseHstack([A, B]).toArray(), constructors.hstack, 1e-14);
    expectMatrixClose(sparseVstack([A, B]).toArray(), constructors.vstack, 1e-14);
    expectMatrixClose(
      sparseBmat([
        [A, null],
        [null, B],
      ]).toArray(),
      constructors.bmat,
      1e-14
    );

    const found = sparseFind(formats.A_rect);
    expect(found).toEqual(constructors.find);
  });

  it('spones, spalloc, nonzeros, spfun, nnz, density, and deterministic sprand/sprandn/sprandsym work properly', () => {
    const M = SparseMatrix.fromDense(DenseMatrix.fromArray(formats.A_rect));
    expect(spones(M).toArray()).toEqual([
      [0, 1, 0, 1],
      [1, 0, 0, 1],
      [0, 1, 1, 0],
    ]);
    expect(spalloc(4, 5, 10).shape).toEqual([4, 5]);
    expect(spalloc(4, 5, 10).nnz).toBe(0);
    expect(nonzeros(M)).toEqual([2.5, -1, 3, 4, -0.5, 5]);
    expect(spfun((v) => v * 2, M).toArray()).toEqual(M.scale(2).toArray());
    expect(spfun(() => 0, M).nnz).toBe(0);
    expect(nnz(M)).toBe(6);
    expect(nnz(DenseMatrix.fromArray(formats.A_rect))).toBe(6);
    expect(density(M)).toBeCloseTo(6 / 12, 14);
    expect(density(SparseMatrix.zeros(0, 0))).toBe(0);

    // Deterministic seeded random sparse matrices
    const r1 = sprand(20, 15, 0.2, 42);
    const r2 = sprand(20, 15, 0.2, 42);
    expect(r1.nnz).toBe(Math.round(20 * 15 * 0.2));
    expect(r1.toArray()).toEqual(r2.toArray());
    for (const v of r1.values()) {
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThan(1);
    }

    const rn1 = sprandn(15, 12, 0.25, 'seed-1706');
    const rn2 = sprandn(15, 12, 0.25, 'seed-1706');
    expect(rn1.toArray()).toEqual(rn2.toArray());

    const rs = sprandsym(10, 0.3, { seed: 99, spd: true });
    expectMatrixClose(rs.toArray(), rs.transpose().toArray(), 1e-15);
    // Strict diagonal dominance -> SPD: PCG converges
    const resPcg = pcg(rs, new Array<number>(10).fill(1), { tol: 1e-12 });
    expect(resPcg.converged).toBe(true);
  });
});

describe('Sparse structural ordering & graph analysis (#1706)', () => {
  const { ordering } = ref;

  it('symrcm reduces bandwidth to match SciPy reverse_cuthill_mckee', () => {
    const bwBefore = spbandwidth(ordering.chain_scrambled);
    expect([bwBefore.lower, bwBefore.upper]).toEqual(ordering.chain_bw_before);

    const p = symrcm(ordering.chain_scrambled);
    expect(isValidPermutation(p, 10)).toBe(true);
    const reordered = permuteSymmetric(ordering.chain_scrambled, p);
    const bwAfter = spbandwidth(reordered);
    expect([bwAfter.lower, bwAfter.upper]).toEqual(ordering.chain_bw_after_scipy_rcm);
  });

  it('symamd, colamd, colperm, and dissect return valid fill-reducing permutations', () => {
    const n = 10;
    const pSym = symamd(ordering.chain_scrambled);
    const pCol = colamd(ordering.chain_scrambled);
    const pDis = dissect(ordering.chain_scrambled);
    expect(isValidPermutation(pSym, n)).toBe(true);
    expect(isValidPermutation(pCol, n)).toBe(true);
    expect(isValidPermutation(pDis, n)).toBe(true);

    // colperm sorts columns by ascending nnz count
    const rect = [
      [1, 1, 0, 1],
      [0, 1, 0, 1],
      [0, 1, 1, 0],
    ];
    // col nnz counts: col0=1, col1=3, col2=1, col3=2 => [0, 2, 3, 1]
    expect(colperm(rect)).toEqual([0, 2, 3, 1]);
  });

  it('etree and symbfact compute exact elimination tree and symbolic Cholesky factor', () => {
    // 5x5 arrow matrix: hub at last vertex 4 => parent = [4, 4, 4, 4, -1], zero fill!
    const arrowLast = [
      [2, 0, 0, 0, 1],
      [0, 2, 0, 0, 1],
      [0, 0, 2, 0, 1],
      [0, 0, 0, 2, 1],
      [1, 1, 1, 1, 5],
    ];
    expect(etree(arrowLast, 'sym')).toEqual([4, 4, 4, 4, -1]);
    const sf = symbfact(arrowLast, 'sym');
    expect(sf.parent).toEqual([4, 4, 4, 4, -1]);
    expect(sf.height).toBe(2);
    expect(sf.count).toEqual([2, 2, 2, 2, 1]);
    expect(sf.L.nnz).toBe(9);

    // Hub at vertex 0 => chain parent = [1, 2, 3, 4, -1], completely dense L!
    const arrowFirst = [
      [5, 1, 1, 1, 1],
      [1, 2, 0, 0, 0],
      [1, 0, 2, 0, 0],
      [1, 0, 0, 2, 0],
      [1, 0, 0, 0, 2],
    ];
    expect(etree(arrowFirst, 'sym')).toEqual([1, 2, 3, 4, -1]);
    const sfDense = symbfact(arrowFirst, 'sym');
    expect(sfDense.height).toBe(5);
    expect(sfDense.L.nnz).toBe(15);

    // Column etree ('col') on rectangular matrix
    const rectCol = [
      [1, 0, 1],
      [0, 1, 1],
      [1, 1, 0],
    ];
    expect(etree(rectCol, 'col')).toEqual([1, 2, -1]);
  });

  it('sprank and dmperm compute exact structural rank and block-upper-triangular decomposition', () => {
    // Rank-deficient 4x4 matrix (rows 0, 1 only touch col 0 => max matching = 3)
    const A = [
      [1, 0, 0, 0],
      [2, 0, 0, 0],
      [0, 3, 4, 0],
      [0, 0, 5, 6],
    ];
    expect(sprank(A)).toBe(3);

    const dm = dmperm(A);
    expect(isValidPermutation(dm.p, 4)).toBe(true);
    expect(isValidPermutation(dm.q, 4)).toBe(true);
    expect(dm.rr.length).toBe(5);
    expect(dm.cc.length).toBe(5);
    expect(dm.rr[4]).toBe(4);
    expect(dm.cc[4]).toBe(4);

    // Verify block-upper-triangularity of A[p, q] across fine blocks (r, s)
    const numBlocks = dm.r.length - 1;
    for (let bi = 0; bi < numBlocks; bi++) {
      for (let bj = 0; bj < bi; bj++) {
        for (let i = dm.r[bi]; i < dm.r[bi + 1]; i++) {
          for (let j = dm.s[bj]; j < dm.s[bj + 1]; j++) {
            expect(A[dm.p[i]][dm.q[j]]).toBe(0);
          }
        }
      }
    }

    // Rectangular 3x5 with underdetermined part
    const B = [
      [1, 2, 0, 0, 0],
      [0, 0, 3, 4, 0],
      [0, 0, 0, 0, 5],
    ];
    expect(sprank(B)).toBe(3);
    const dmB = dmperm(B);
    expect(isValidPermutation(dmB.p, 3)).toBe(true);
    expect(isValidPermutation(dmB.q, 5)).toBe(true);
  });

  it('spbandwidth, isSptriangular, sparseConnectedComponents match SciPy 1.18.1', () => {
    const bw = spbandwidth(ordering.M_bw);
    expect([bw.lower, bw.upper]).toEqual(ordering.M_bw_bandwidth);

    const triFull = isSptriangular(ordering.M_bw);
    expect([triFull.lower, triFull.upper]).toEqual(ordering.M_bw_tri);

    const Mlow = [
      [1, 0, 0, 0],
      [0, 3, 0, 0],
      [5, 0, 6, 0],
      [0, 0, 0, 7],
    ];
    const triLow = isSptriangular(Mlow);
    expect([triLow.lower, triLow.upper]).toEqual(ordering.M_low_tri);

    const Mup = [
      [1, 2, 0, 0],
      [0, 3, 4, 0],
      [0, 0, 6, 0],
      [0, 0, 0, 7],
    ];
    const triUp = isSptriangular(Mup);
    expect([triUp.lower, triUp.upper]).toEqual(ordering.M_up_tri);

    const weak = sparseConnectedComponents(ordering.dir_graph, {
      directed: true,
      connection: 'weak',
    });
    expect(weak.count).toBe(ordering.weak_count);
    expect(weak.labels).toEqual(ordering.weak_labels);

    const strong = sparseConnectedComponents(ordering.dir_graph, {
      directed: true,
      connection: 'strong',
    });
    expect(strong.count).toBe(ordering.strong_count);
    // Vertices 0, 1, 2 form one strongly connected 3-cycle
    expect(strong.labels[0]).toBe(strong.labels[1]);
    expect(strong.labels[1]).toBe(strong.labels[2]);
    expect(strong.labels[3]).not.toBe(strong.labels[0]);
    expect(strong.labels[4]).not.toBe(strong.labels[3]);
  });

  it('equilibrate, spaugment, and unmesh satisfy their exact algebraic definitions', () => {
    // Badly scaled matrix with zero diagonal (needs row permutation + MC64 dual scaling)
    const A = SparseMatrix.fromDense(
      DenseMatrix.fromArray([
        [0, 1e-4, 2e2],
        [5e3, 0, 1e1],
        [1e-2, 4e1, 0],
      ])
    );
    const eq = equilibrate(A);
    const B = eq.R.multiply(eq.P).multiply(A).multiply(eq.C).toArray();
    for (let i = 0; i < 3; i++) {
      expect(Math.abs(Math.abs(B[i][i]) - 1)).toBeLessThan(1e-12);
      for (let j = 0; j < 3; j++) {
        expect(Math.abs(B[i][j])).toBeLessThanOrEqual(1 + 1e-12);
      }
    }

    const Aug = spaugment(
      [
        [1, 2],
        [3, 4],
        [5, 6],
      ],
      0.5
    );
    expect(Aug.shape).toEqual([5, 5]);
    expectMatrixClose(Aug.toArray(), Aug.transpose().toArray(), 1e-15);
    expect(Aug.get(0, 0)).toBe(0.5);
    expect(Aug.get(2, 4)).toBe(6);
    expect(Aug.get(4, 2)).toBe(6);

    // Path graph on 4 nodes: edges (0,1), (1,2), (2,3)
    const { L, M } = unmesh([
      [0, 1],
      [1, 2],
      [2, 3],
    ]);
    expect(M.shape).toEqual([3, 4]);
    expect(L.toArray()).toEqual([
      [1, -1, 0, 0],
      [-1, 2, -1, 0],
      [0, -1, 2, -1],
      [0, 0, -1, 1],
    ]);
  });
});

describe('Direct sparse linear algebra (#1706 / SciPy 1.18.1 oracle)', () => {
  const { direct } = ref;

  it('spsolve, splu (SuperLU), factorized, and spilu match SciPy 1.18.1', () => {
    const A = SparseMatrix.fromDense(DenseMatrix.fromArray(direct.A_nonsym));
    const x = spsolve(A, direct.b5);
    expectVecClose(x, direct.x_spsolve, 1e-12);

    const X2 = spsolve(A, direct.B5_2);
    expectMatrixClose(X2, direct.X_spsolve_2, 1e-12);

    const lu = splu(A, { permcSpec: 'COLAMD' });
    expect(lu instanceof SuperLU).toBe(true);
    expectVecClose(lu.solve(direct.b5), direct.x_spsolve, 1e-12);
    expectVecClose(lu.solve(direct.b5, 'T'), direct.x_spsolve_T, 1e-12);

    // Verify Pr * A * Pc === L * U exactly!
    const n = 5;
    const Pr = SparseMatrix.fromCOO(
      n,
      n,
      lu.permR.map((r, i) => ({ row: r, col: i, value: 1 }))
    );
    const Pc = SparseMatrix.fromCOO(
      n,
      n,
      lu.permC.map((c, i) => ({ row: i, col: c, value: 1 }))
    );
    expectMatrixClose(Pr.multiply(A).multiply(Pc).toArray(), lu.L.multiply(lu.U).toArray(), 1e-12);

    const solveCached = factorized(A);
    expectVecClose(solveCached(direct.b5), direct.x_spsolve, 1e-12);
    expectVecClose(solveCached(direct.b5, 'T'), direct.x_spsolve_T, 1e-12);

    // spilu as exact (dropTol = 0) and as preconditioner (dropTol = 1e-2)
    const ilu = spilu(A, { dropTol: 1e-2, fillFactor: 5 });
    const precondRes = lgmres(A, direct.b5, { preconditioner: ilu, tol: 1e-12 });
    expect(precondRes.converged).toBe(true);
    expectVecClose(precondRes.x, direct.x_spsolve, 1e-10);
  });

  it('spsolveTriangular matches SciPy 1.18.1 for lower, upper, and unitDiagonal', () => {
    expectVecClose(
      spsolveTriangular(direct.L_tri, direct.b4, { lower: true }),
      direct.x_tri_L,
      1e-12
    );
    expectVecClose(
      spsolveTriangular(direct.L_tri, direct.b4, { lower: true, unitDiagonal: true }),
      direct.x_tri_L_unit,
      1e-12
    );
    expectVecClose(
      spsolveTriangular(direct.U_tri, direct.b4, { lower: false }),
      direct.x_tri_U,
      1e-12
    );
  });

  it('spnorm, sparseInv, sparseMatrixPower, and sparseExpm match SciPy 1.18.1', () => {
    const A = SparseMatrix.fromDense(DenseMatrix.fromArray(direct.A_nonsym));
    expect(spnorm(A, 'fro')).toBeCloseTo(direct.norms_nonsym.fro, 12);
    expect(spnorm(A, 1)).toBeCloseTo(direct.norms_nonsym['1'], 12);
    expect(spnorm(A, -1)).toBeCloseTo(direct.norms_nonsym['-1'], 12);
    expect(spnorm(A, Infinity)).toBeCloseTo(direct.norms_nonsym.inf, 12);
    expect(spnorm(A, -Infinity)).toBeCloseTo(direct.norms_nonsym['-inf'], 12);

    const As = SparseMatrix.fromDense(DenseMatrix.fromArray(direct.A_small));
    expectMatrixClose(sparseInv(As).toArray(), direct.inv_small, 1e-12);
    expectMatrixClose(
      sparseMatrixPower(As, 0).toArray(),
      SparseMatrix.identity(3).toArray(),
      1e-14
    );
    expectMatrixClose(sparseMatrixPower(As, 3).toArray(), direct.pow_3_small, 1e-12);
    expectMatrixClose(sparseMatrixPower(As, -2).toArray(), direct.pow_m2_small, 1e-12);
    expectMatrixClose(sparseExpm(As).toArray(), direct.expm_small, 1e-12);
    const infStarted = performance.now();
    expect(() =>
      sparseExpm(
        SparseMatrix.fromDense(
          DenseMatrix.fromArray([
            [Infinity, 1],
            [1, 1],
          ])
        )
      )
    ).toThrow(/non-finite/);
    expect(performance.now() - infStarted).toBeLessThan(5_000);
  });
});

describe('LinearOperator, aslinearoperator & LaplacianNd (#1706 / SciPy 1.18.1)', () => {
  const { operators, direct } = ref;

  it('LinearOperator supports matvec, rmatvec, matmat, and algebraic composition', () => {
    const A = SparseMatrix.fromDense(DenseMatrix.fromArray(direct.A_small));
    const opA = aslinearoperator(A);
    expect(isLinearOperator(opA)).toBe(true);
    expect(opA.shape).toEqual([3, 3]);

    const opI = new LinearOperator({
      shape: [3, 3],
      matvec: (x) => x.slice(),
      rmatvec: (x) => x.slice(),
    });
    const opCombo = opA.scale(2).add(opI).subtract(opI.scale(0.5));
    const x = [1, -2, 3];
    const expected = opA.matvec(x).map((v, i) => 2 * v + 0.5 * x[i]);
    expectVecClose(opCombo.matvec(x), expected, 1e-12);

    const opSq = opA.compose(opA);
    expectVecClose(opSq.matvec(x), opA.power(2).matvec(x), 1e-12);
    expectVecClose(opA.transpose().matvec(x), opA.rmatvec(x), 1e-12);

    const matOut = opA.matmat([
      [1, 0],
      [0, 1],
      [1, 1],
    ]);
    expectVecClose(
      matOut.map((r) => r[0]),
      opA.matvec([1, 0, 1]),
      1e-12
    );
  });

  it('LaplacianNd matches SciPy 1.18.1 matrices, matvec, and exact eigenvalues across all BCs', () => {
    const lap2d = new LaplacianNd([3, 2], { boundaryConditions: 'neumann' });
    expectMatrixClose(lap2d.toarray(), operators.lap_2d_neu_mat, 1e-14);
    expectVecClose(lap2d.matvec(operators.v6), operators.lap_2d_neu_matvec, 1e-13);
    expectVecClose(lap2d.eigenvalues(), operators.lap_2d_neu_eigs, 1e-12);
    expectVecClose(lap2d.eigenvalues(3), operators.lap_2d_neu_eigs_top3, 1e-12);

    const lapDir = new LaplacianNd([4], { boundaryConditions: 'dirichlet' });
    expectMatrixClose(lapDir.toarray(), operators.lap_1d_dir_mat, 1e-14);
    expectVecClose(lapDir.eigenvalues(), operators.lap_1d_dir_eigs, 1e-12);

    const lapPer = new LaplacianNd([4], { boundaryConditions: 'periodic' });
    expectMatrixClose(lapPer.toarray(), operators.lap_1d_per_mat, 1e-14);
    expectVecClose(lapPer.eigenvalues(), operators.lap_1d_per_eigs, 1e-12);
  });
});

describe('Iterative Krylov solvers & sparse least squares (#1706 / SciPy 1.18.1)', () => {
  const { direct, krylov } = ref;

  it('bicg, bicgstabl, cgs, qmr, tfqmr, lgmres, gcrotmk solve nonsymmetric sparse systems', () => {
    const A = SparseMatrix.fromDense(DenseMatrix.fromArray(direct.A_nonsym));
    const b = direct.b5;
    const expected = direct.x_spsolve;

    for (const [name, res] of [
      ['bicg', bicg(A, b, { tol: 1e-12 })],
      ['bicg-jacobi', bicg(A, b, { tol: 1e-12, preconditioner: 'jacobi' })],
      ['bicgstabl', bicgstabl(A, b, { ell: 2, tol: 1e-12 })],
      ['cgs', cgs(A, b, { tol: 1e-12 })],
      ['qmr', qmr(A, b, { tol: 1e-12 })],
      ['tfqmr', tfqmr(A, b, { tol: 1e-12 })],
      ['lgmres', lgmres(A, b, { innerM: 3, outerK: 2, tol: 1e-12 })],
      ['gcrotmk', gcrotmk(A, b, { m: 3, k: 2, tol: 1e-12 })],
    ] as const) {
      expect(res.converged, `${name} did not converge (res=${res.residual})`).toBe(true);
      expectVecClose(res.x, expected, 1e-9);
    }
  });

  it('pcg (SPD with Jacobi/ILU) and symmlq (symmetric indefinite) match exact solutions', () => {
    const Aspd = SparseMatrix.fromDense(DenseMatrix.fromArray(krylov.A_spd));
    const rJacobi = pcg(Aspd, krylov.b8, { tol: 1e-12, preconditioner: 'jacobi' });
    expect(rJacobi.converged).toBe(true);
    expectVecClose(rJacobi.x, krylov.x_spd, 1e-9);

    const rIlu = pcg(Aspd, krylov.b8, { tol: 1e-12, preconditioner: 'ilu' });
    expect(rIlu.converged).toBe(true);
    expectVecClose(rIlu.x, krylov.x_spd, 1e-9);

    const Aindef = SparseMatrix.fromDense(DenseMatrix.fromArray(krylov.A_sym_indef));
    const rSym = symmlq(Aindef, krylov.b6, { tol: 1e-12 });
    expect(rSym.converged).toBe(true);
    expectVecClose(rSym.x, krylov.x_sym_indef, 1e-9);
  });

  it('lsqr and lsmr match SciPy 1.18.1 for overdetermined, damped, and underdetermined systems', () => {
    const Aover = SparseMatrix.fromDense(DenseMatrix.fromArray(krylov.A_over));
    const rLsqr = lsqr(Aover, krylov.b_over, { atol: 1e-12, btol: 1e-12 });
    expect(rLsqr.converged).toBe(true);
    expectVecClose(rLsqr.x, krylov.lsqr_over_x, 1e-9);
    expect(rLsqr.r1norm).toBeCloseTo(krylov.lsqr_over_r1norm, 9);

    const rLsqrDamp = lsqr(Aover, krylov.b_over, { damp: 0.5, atol: 1e-12, btol: 1e-12 });
    expect(rLsqrDamp.converged).toBe(true);
    expectVecClose(rLsqrDamp.x, krylov.lsqr_damp_x, 1e-9);
    expect(rLsqrDamp.r2norm).toBeCloseTo(krylov.lsqr_damp_r2norm, 9);

    const rLsmr = lsmr(Aover, krylov.b_over, { atol: 1e-12, btol: 1e-12 });
    expect(rLsmr.converged).toBe(true);
    expectVecClose(rLsmr.x, krylov.lsmr_over_x, 1e-9);
    expect(rLsmr.normr).toBeCloseTo(krylov.lsmr_over_normr, 9);

    const rLsmrDamp = lsmr(Aover, krylov.b_over, { damp: 0.5, atol: 1e-12, btol: 1e-12 });
    expect(rLsmrDamp.converged).toBe(true);
    expectVecClose(rLsmrDamp.x, krylov.lsmr_damp_x, 1e-9);

    const Aunder = SparseMatrix.fromDense(DenseMatrix.fromArray(krylov.A_under));
    expectVecClose(
      lsqr(Aunder, krylov.b_under, { atol: 1e-12, btol: 1e-12 }).x,
      krylov.lsqr_under_x,
      1e-9
    );
    expectVecClose(
      lsmr(Aunder, krylov.b_under, { atol: 1e-12, btol: 1e-12 }).x,
      krylov.lsmr_under_x,
      1e-9
    );
  });
});

describe('onenormest, expmMultiply, funmMultiplyKrylov, lobpcg, eigsSparse (#1706)', () => {
  const { actions_and_eigen, direct, krylov } = ref;

  it('onenormest accurately estimates the 1-norm of sparse matrices and LinearOperators', () => {
    const A = SparseMatrix.fromDense(DenseMatrix.fromArray(direct.A_nonsym));
    const est = onenormest(A);
    expect(est).toBeCloseTo(actions_and_eigen.onenorm_nonsym, 10);

    const full = onenormest(aslinearoperator(A), { computeVectors: true });
    expect(full.estimate).toBeCloseTo(actions_and_eigen.onenorm_nonsym, 10);
    expect(full.v.length).toBe(5);
    expect(full.w.length).toBe(5);

    // Larger n=25 (> 4*t) exercises Higham-Tisseur block power iteration directly
    const big = diags([-1, 4, -1.5], [-1, 0, 1], [25, 25]);
    const bigEst = onenormest(big, { t: 2, itmax: 5 });
    const bigExact = spnorm(big, 1);
    expect(bigEst).toBeLessThanOrEqual(bigExact + 1e-12);
    expect(bigEst).toBeGreaterThanOrEqual(0.9 * bigExact);
  });

  it('expmMultiply matches SciPy 1.18.1 for vectors, multi-column matrices, and time sequences', () => {
    const A = SparseMatrix.fromDense(DenseMatrix.fromArray(direct.A_nonsym));
    const yVec = expmMultiply(A, direct.b5) as number[];
    expectVecClose(yVec, actions_and_eigen.expm_multiply_vec, 1e-11);

    const yMat = expmMultiply(A, direct.B5_2) as number[][];
    expectMatrixClose(yMat, actions_and_eigen.expm_multiply_mat, 1e-11);

    const As = SparseMatrix.fromDense(DenseMatrix.fromArray(direct.A_small));
    const seq = expmMultiply(As, [1, 2, -1], { start: 0, stop: 1, num: 5 }) as number[][];
    expectMatrixClose(seq, actions_and_eigen.expm_multiply_seq, 1e-11);
  });

  it('funmMultiplyKrylov computes expm(A)*b and sqrtm(A)*b accurately', () => {
    const A = SparseMatrix.fromDense(DenseMatrix.fromArray(direct.A_nonsym));
    const yExp = funmMultiplyKrylov(
      (H) => matrixExpm(DenseMatrix.fromArray(H)).toArray(),
      A,
      direct.b5,
      { restartEveryM: 3, maxRestarts: 15, rtol: 1e-12 }
    );
    expectVecClose(yExp, actions_and_eigen.expm_multiply_vec, 1e-9);

    const Aspd = SparseMatrix.fromDense(DenseMatrix.fromArray(krylov.A_spd));
    const ySqrt = funmMultiplyKrylov(
      (H) => matrixSqrtm(DenseMatrix.fromArray(H)).toArray(),
      Aspd,
      krylov.b8,
      { restartEveryM: 6, maxRestarts: 10, rtol: 1e-11 }
    );
    expectVecClose(ySqrt, actions_and_eigen.sqrtm_spd_b8, 1e-8);
  });

  it('lobpcg finds largest, smallest, and generalized eigenpairs matching SciPy 1.18.1', () => {
    const A12 = SparseMatrix.fromDense(DenseMatrix.fromArray(actions_and_eigen.A_12));
    const B12 = SparseMatrix.fromDense(DenseMatrix.fromArray(actions_and_eigen.B_12));
    const X3 = Array.from({ length: 12 }, (_, i) => [
      Math.sin(i + 1),
      Math.cos(2 * i + 1),
      Math.sin(3 * i + 0.5),
    ]);

    const hi = lobpcg(A12, X3, { largest: true, tol: 1e-10, maxIter: 200 });
    expect(hi.converged).toBe(true);
    expectVecClose(hi.eigenvalues, actions_and_eigen.eigs_12_largest3, 1e-8);

    const lo = lobpcg(A12, X3, { largest: false, tol: 1e-10, maxIter: 200 });
    expect(lo.converged).toBe(true);
    expectVecClose(lo.eigenvalues, actions_and_eigen.eigs_12_smallest3, 1e-8);

    const X2 = X3.map((r) => [r[0], r[1]]);
    const gen = lobpcg(A12, X2, { B: B12, largest: false, tol: 1e-10, maxIter: 200 });
    expect(gen.converged).toBe(true);
    expectVecClose(gen.eigenvalues, actions_and_eigen.eigs_12_gen_smallest2, 1e-8);
  });

  it('eigsSparse finds complex-conjugate nonsymmetric eigenvalues (LM, SM, shift-invert sigma)', () => {
    const A = SparseMatrix.fromDense(DenseMatrix.fromArray(actions_and_eigen.A_complex_eigs));

    const lm = eigsSparse(A, 3, { which: 'LM', tol: 1e-11 });
    expect(lm.converged).toBe(true);
    const sortComplex = (arr: Array<{ re: number; im: number }>) =>
      arr.slice().sort((a, b) => (Math.abs(b.re - a.re) > 1e-6 ? b.re - a.re : b.im - a.im));

    const lmSorted = sortComplex(lm.eigenvalues);
    const lmRef = sortComplex(actions_and_eigen.eigs_ns_lm3);
    for (let i = 0; i < 3; i++) {
      expect(Math.hypot(lmSorted[i].re - lmRef[i].re, lmSorted[i].im - lmRef[i].im)).toBeLessThan(
        1e-8
      );
    }

    const sm = eigsSparse(A, 2, { which: 'SM', tol: 1e-11 });
    expect(sm.converged).toBe(true);
    const smSorted = sortComplex(sm.eigenvalues);
    const smRef = sortComplex(actions_and_eigen.eigs_ns_sm2);
    for (let i = 0; i < 2; i++) {
      expect(Math.hypot(smSorted[i].re - smRef[i].re, smSorted[i].im - smRef[i].im)).toBeLessThan(
        1e-8
      );
    }

    const shifted = eigsSparse(A, 2, { sigma: 5.0, tol: 1e-11 });
    expect(shifted.converged).toBe(true);
    const shSorted = sortComplex(shifted.eigenvalues);
    const shRef = sortComplex(actions_and_eigen.eigs_ns_sigma5_2);
    for (let i = 0; i < 2; i++) {
      expect(Math.hypot(shSorted[i].re - shRef[i].re, shSorted[i].im - shRef[i].im)).toBeLessThan(
        1e-8
      );
    }
  });

  it('handles edge cases: empty 0x0, zero nnz, singular errors, NaN/Inf, wrong types -> TypeError', () => {
    const empty = SparseMatrix.zeros(0, 0);
    expect(spsolve(empty, [])).toEqual([]);
    expect(spsolveTriangular(empty, [])).toEqual([]);
    expect(symrcm(empty)).toEqual([]);
    expect(etree(empty)).toEqual([]);
    expect(sprank(empty)).toBe(0);
    expect(spbandwidth(empty)).toEqual({ lower: 0, upper: 0 });
    expect(isSptriangular(empty)).toEqual({ lower: true, upper: true });
    expect(spnorm(empty)).toBe(0);
    expect(onenormest(empty)).toBe(0);
    expect(bicg(empty, []).converged).toBe(true);
    expect(lsqr(empty, []).converged).toBe(true);
    expect(lsmr(empty, []).converged).toBe(true);

    // Zero matrix nnz=0
    const zero3 = SparseMatrix.zeros(3, 3);
    expect(sprank(zero3)).toBe(0);
    expect(spnorm(zero3, 'fro')).toBe(0);
    expect(spnorm(zero3, 1)).toBe(0);
    expect(() => splu(zero3)).toThrow(/singular/i);
    expect(() => spsolveTriangular(zero3, [1, 2, 3])).toThrow(/singular/i);

    // NaN propagation in spnorm and rejection in splu
    const nanMat = SparseMatrix.fromCOO(2, 2, [
      { row: 0, col: 0, value: NaN },
      { row: 1, col: 1, value: 1 },
    ]);
    expect(Number.isNaN(spnorm(nanMat, 'fro'))).toBe(true);
    expect(Number.isNaN(spnorm(nanMat, 1))).toBe(true);
    expect(() => splu(nanMat)).toThrow(/NaN/i);

    // Clear TypeError on invalid argument types (never silent NaN)
    expect(() => Reflect.apply(spones, undefined, ['bad'])).toThrow(TypeError);
    expect(() => Reflect.apply(spfun, undefined, ['not-fn', zero3])).toThrow(TypeError);
    expect(() => Reflect.apply(sparseEye, undefined, [2.5])).toThrow(TypeError);
    expect(() => SparseMatrix.zeros(100000001, 1)).toThrow(RangeError);
    expect(() => SparseMatrix.identity(100000001)).toThrow(RangeError);
    expect(() => sparseEye(1, 100000001)).toThrow(RangeError);
    expect(() => spalloc(100000001, 1)).toThrow(RangeError);
    expect(() => diags([1, 2, 3], 100000000)).toThrow(RangeError);
    expect(SparseMatrix.zeros(3, 4).shape).toEqual([3, 4]);
    expect(() => Reflect.apply(sparseMatrixPower, undefined, [zero3, 1.5])).toThrow(TypeError);
    expect(() => Reflect.apply(etree, undefined, [zero3, 'bad-mode'])).toThrow(TypeError);
    expect(() => Reflect.apply(bicg, undefined, [zero3, 'not-a-vec'])).toThrow(TypeError);
    expect(() => Reflect.apply(funmMultiplyKrylov, undefined, [123, zero3, [1, 2, 3]])).toThrow(
      TypeError
    );
  });
});
