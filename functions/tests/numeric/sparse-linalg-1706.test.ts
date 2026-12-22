import { describe, it, expect } from 'vitest';
import {
  CsrMatrix,
  CscMatrix,
  CooMatrix,
  DokMatrix,
  LilMatrix,
  DiaMatrix,
  BsrMatrix,
  tocsr,
  tocsc,
  tocoo,
  todok,
  tolil,
  todia,
  tobsr,
  issparse,
  isspmatrix,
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
} from '../../src/index.js';
import * as matrixPkg from '@danielsimonjr/mathts-matrix';
import * as linalgPkg from '@danielsimonjr/mathts-linalg';

describe('@danielsimonjr/mathts-functions & linalg sparse re-exports (#1706)', () => {
  it('re-exports the exact canonical bindings from @danielsimonjr/mathts-matrix (zero duplicates)', () => {
    expect(CsrMatrix).toBe(matrixPkg.CsrMatrix);
    expect(CscMatrix).toBe(matrixPkg.CscMatrix);
    expect(CooMatrix).toBe(matrixPkg.CooMatrix);
    expect(DokMatrix).toBe(matrixPkg.DokMatrix);
    expect(LilMatrix).toBe(matrixPkg.LilMatrix);
    expect(DiaMatrix).toBe(matrixPkg.DiaMatrix);
    expect(BsrMatrix).toBe(matrixPkg.BsrMatrix);
    expect(SuperLU).toBe(matrixPkg.SuperLU);
    expect(LinearOperator).toBe(matrixPkg.LinearOperator);
    expect(LaplacianNd).toBe(matrixPkg.LaplacianNd);
    expect(spsolve).toBe(matrixPkg.spsolve);
    expect(spsolve).toBe(linalgPkg.spsolve);
    expect(lsqr).toBe(linalgPkg.lsqr);
    expect(lobpcg).toBe(linalgPkg.lobpcg);
    expect(symrcm).toBe(linalgPkg.symrcm);
    expect(diags).toBe(linalgPkg.diags);
  });

  it('executes end-to-end sparse construction, ordering, direct/iterative solves, and operators', () => {
    const A = diags([-1, 4, -1], [-1, 0, 1], [6, 6]);
    expect(issparse(A)).toBe(true);
    expect(isspmatrix(tocsc(A))).toBe(true);
    expect(tocsr(tocoo(todok(tolil(todia(tobsr(A, [2, 2])))))).toArray()).toEqual(A.toArray());
    expect(nnz(A)).toBe(16);
    expect(density(A)).toBeCloseTo(16 / 36, 12);
    expect(spbandwidth(A)).toEqual({ lower: 1, upper: 1 });
    expect(isSptriangular(A)).toEqual({ lower: false, upper: false });

    const b = [1, 2, 3, 4, 5, 6];
    const xDirect = spsolve(A, b);
    const lu = splu(A);
    expect(lu.solve(b)).toEqual(xDirect);
    expect(factorized(A)(b)).toEqual(xDirect);

    const ilu = spilu(A);
    const resPcg = pcg(A, b, { preconditioner: ilu, tol: 1e-12 });
    expect(resPcg.converged).toBe(true);
    for (let i = 0; i < 6; i++) {
      expect(resPcg.x[i]).toBeCloseTo(xDirect[i], 9);
    }

    // Smoke-check all remaining exported symbols
    expect(spdiags([[1, 2, 3]], 0, 3, 3).nnz).toBe(3);
    expect(spones(A).nnz).toBe(16);
    expect(spalloc(2, 2).nnz).toBe(0);
    expect(sprand(5, 5, 0.2, 1).nnz).toBe(5);
    expect(sprandn(5, 5, 0.2, 1).nnz).toBe(5);
    expect(sprandsym(5, 0.3, { seed: 1 }).shape).toEqual([5, 5]);
    expect(nonzeros(A).length).toBe(16);
    expect(spfun((v) => v + 1, sparseEye(3)).get(0, 0)).toBe(2);
    expect(sparseBlockDiag([sparseEye(2), sparseEye(2)]).shape).toEqual([4, 4]);
    expect(sparseKron(sparseEye(2), sparseEye(2)).shape).toEqual([4, 4]);
    expect(sparseKronsum(sparseEye(2), sparseEye(2)).get(0, 0)).toBe(2);
    expect(sparseHstack([sparseEye(2), sparseEye(2)]).shape).toEqual([2, 4]);
    expect(sparseVstack([sparseEye(2), sparseEye(2)]).shape).toEqual([4, 2]);
    expect(
      sparseBmat([
        [sparseEye(2), null],
        [null, sparseEye(2)],
      ]).shape
    ).toEqual([4, 4]);
    expect(sparseFind(sparseEye(2)).values).toEqual([1, 1]);
    expect(symrcm(A).length).toBe(6);
    expect(symamd(A).length).toBe(6);
    expect(colamd(A).length).toBe(6);
    expect(colperm(A).length).toBe(6);
    expect(dissect(A).length).toBe(6);
    expect(etree(A).length).toBe(6);
    expect(symbfact(A).height).toBeGreaterThan(0);
    expect(sprank(A)).toBe(6);
    expect(dmperm(A).p.length).toBe(6);
    expect(equilibrate(A).p.length).toBe(6);
    expect(spaugment(A).shape).toEqual([12, 12]);
    expect(
      unmesh([
        [0, 1],
        [1, 2],
      ]).L.shape
    ).toEqual([3, 3]);
    expect(sparseConnectedComponents(A).count).toBe(1);
    expect(spsolveTriangular(sparseEye(3), [1, 2, 3])).toEqual([1, 2, 3]);
    expect(spnorm(A, 1)).toBe(6);
    expect(sparseInv(sparseEye(3)).toArray()).toEqual(sparseEye(3).toArray());
    expect(sparseMatrixPower(A, 2).shape).toEqual([6, 6]);
    expect(sparseExpm(sparseEye(2)).get(0, 0)).toBeCloseTo(Math.E, 12);
    expect(isLinearOperator(aslinearoperator(A))).toBe(true);
    expect(new LaplacianNd([3]).shape).toEqual([3, 3]);
    expect(bicg(A, b).converged).toBe(true);
    expect(bicgstabl(A, b).converged).toBe(true);
    expect(cgs(A, b).converged).toBe(true);
    expect(qmr(A, b).converged).toBe(true);
    expect(tfqmr(A, b).converged).toBe(true);
    expect(symmlq(A, b).converged).toBe(true);
    expect(lgmres(A, b).converged).toBe(true);
    expect(gcrotmk(A, b).converged).toBe(true);
    expect(lsqr(A, b).converged).toBe(true);
    expect(lsmr(A, b).converged).toBe(true);
    expect(onenormest(A)).toBeCloseTo(6, 10);
    expect((expmMultiply(sparseEye(2), [1, 2]) as number[])[0]).toBeCloseTo(Math.E, 12);
    expect(funmMultiplyKrylov((H) => H.map((r) => r.slice()), A, b).length).toBe(6);
    expect(
      lobpcg(
        A,
        b.map((v) => [v])
      ).converged
    ).toBe(true);
    expect(eigsSparse(A, 2).converged).toBe(true);
  });
});
