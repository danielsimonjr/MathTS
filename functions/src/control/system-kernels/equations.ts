/**
 * Dense matrix-equation kernels shared by the control-design modules: ordered
 * invariant subspaces, Sylvester and Lyapunov solvers, square-root Lyapunov
 * factors (Hammarling), and generalized Riccati solvers.
 *
 * All matrices are row-major `number[][]`; callers validate shapes first.
 *
 * @packageDocumentation
 */

import { DenseMatrix, matrixSchur, ordschur, rsf2csf } from '@danielsimonjr/mathts-matrix';
import { dlyap } from '../../numeric/matrix-numerics/control-equations.js';
import {
  addMat,
  cAbs,
  cloneMat,
  ctrlSolveLinearSystem,
  eyeMat,
  frobeniusNorm,
  hcatMat,
  invertMatrix,
  matrixEigvals,
  matrixQr,
  mulMat,
  scaleMat,
  solveContinuousLyapunov,
  solveMatrixSystem,
  subMat,
  symmetrizeMat,
  transposeMat,
  vcatMat,
  zerosMat,
} from '../linalg-helpers.js';
import type { ComplexPoint } from '../types.js';

/** Row-major real matrix that a kernel only reads. */
export type ReadonlyRows = readonly (readonly number[])[];

/** Result of {@link splitInvariantSubspace}. */
export interface InvariantSplit {
  /** Basis change with `Ti * A * T = blockdiag(A1, A2)`. */
  T: number[][];
  /** Inverse of `T`. */
  Ti: number[][];
  /** Block holding the selected eigenvalues. */
  A1: number[][];
  /** Block holding the remaining eigenvalues. */
  A2: number[][];
  /** Order of `A1`. */
  n1: number;
}

/** Copy rows `r0..r1-1` and columns `c0..c1-1`. */
export function sliceMat(
  M: ReadonlyRows,
  r0: number,
  r1: number,
  c0: number,
  c1: number
): number[][] {
  return M.slice(r0, r1).map((row) => row.slice(c0, c1));
}

/** Real Schur form `A = U T U^T` with the eigenvalues that `select` accepts moved to the top left. */
export function orderedRealSchur(
  A: ReadonlyRows,
  select: (ev: ComplexPoint) => boolean
): { U: number[][]; T: number[][]; n1: number } {
  const n = A.length;
  if (n === 0) return { U: [], T: [], n1: 0 };
  if (n === 1) {
    return { U: [[1]], T: cloneMat(A), n1: select({ re: A[0][0], im: 0 }) ? 1 : 0 };
  }
  const { Q, T } = matrixSchur(DenseMatrix.fromArray(cloneMat(A)));
  const ordered = ordschur(Q.toArray(), T.toArray(), select);
  const n1 = matrixEigvalsOfQuasiTriangular(ordered.T).filter(select).length;
  return { U: ordered.U, T: ordered.T, n1 };
}

/** Start and size of each diagonal block of a real quasi-triangular matrix. */
export function quasiTriangularBlocks(T: ReadonlyRows): { start: number; size: 1 | 2 }[] {
  const n = T.length;
  const out: { start: number; size: 1 | 2 }[] = [];
  let i = 0;
  while (i < n) {
    const coupled =
      i + 1 < n &&
      Math.abs(T[i + 1][i]) > 1e-14 * (Math.abs(T[i][i]) + Math.abs(T[i + 1][i + 1]) + 1e-300);
    out.push({ start: i, size: coupled ? 2 : 1 });
    i += coupled ? 2 : 1;
  }
  return out;
}

/** Eigenvalues of a real quasi-triangular matrix in diagonal order. */
export function matrixEigvalsOfQuasiTriangular(T: ReadonlyRows): ComplexPoint[] {
  const out: ComplexPoint[] = [];
  for (const { start: i, size } of quasiTriangularBlocks(T)) {
    if (size === 1) {
      out.push({ re: T[i][i], im: 0 });
      continue;
    }
    const half = (T[i][i] + T[i + 1][i + 1]) / 2;
    const d = (T[i][i] - T[i + 1][i + 1]) / 2;
    const disc = d * d + T[i][i + 1] * T[i + 1][i];
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      out.push({ re: half + s, im: 0 }, { re: half - s, im: 0 });
    } else {
      const s = Math.sqrt(-disc);
      out.push({ re: half, im: s }, { re: half, im: -s });
    }
  }
  return out;
}

/** Solve `F X - X G = C` where `F` and `G` are real quasi-upper-triangular. */
export function solveQuasiTriangularSylvester(
  F: ReadonlyRows,
  G: ReadonlyRows,
  C: ReadonlyRows,
  name: string
): number[][] {
  const n = F.length;
  const m = G.length;
  const X = zerosMat(n, m);
  if (n === 0 || m === 0) return X;
  const fBlocks = quasiTriangularBlocks(F);
  for (const bg of quasiTriangularBlocks(G)) {
    for (let bi = fBlocks.length - 1; bi >= 0; bi--) {
      const bf = fBlocks[bi];
      const dim = bf.size * bg.size;
      const op = zerosMat(dim, dim);
      const rhs = new Array<number>(dim).fill(0);
      for (let i = 0; i < bf.size; i++) {
        for (let j = 0; j < bg.size; j++) {
          const row = i * bg.size + j;
          let v = C[bf.start + i][bg.start + j];
          for (let p = bf.start + bf.size; p < n; p++) v -= F[bf.start + i][p] * X[p][bg.start + j];
          for (let q = 0; q < bg.start; q++) v += X[bf.start + i][q] * G[q][bg.start + j];
          rhs[row] = v;
          for (let p = 0; p < bf.size; p++)
            op[row][p * bg.size + j] += F[bf.start + i][bf.start + p];
          for (let q = 0; q < bg.size; q++)
            op[row][i * bg.size + q] -= G[bg.start + q][bg.start + j];
        }
      }
      const sol = ctrlSolveLinearSystem(op, rhs, name);
      for (let i = 0; i < bf.size; i++) {
        for (let j = 0; j < bg.size; j++) X[bf.start + i][bg.start + j] = sol[i * bg.size + j];
      }
    }
  }
  return X;
}

/** Solve the Sylvester equation `A X + X B = C` by the Bartels-Stewart method. */
export function solveSylvesterEquation(
  A: ReadonlyRows,
  B: ReadonlyRows,
  C: ReadonlyRows,
  name: string
): number[][] {
  const n = A.length;
  const m = B.length;
  if (n === 0 || m === 0) return zerosMat(n, m);
  const sa = orderedRealSchur(A, () => true);
  const sb = orderedRealSchur(B, () => true);
  const F = mulMat(mulMat(transposeMat(sa.U), C, m), sb.U, m);
  const Y = solveQuasiTriangularSylvester(sa.T, scaleMat(sb.T, -1), F, name);
  return mulMat(mulMat(sa.U, Y, m), transposeMat(sb.U), m);
}

/**
 * Block-diagonalize `A` into the part whose eigenvalues `select` accepts and the
 * rest: an ordered Schur form followed by a Sylvester decoupling.
 */
export function splitInvariantSubspace(
  A: ReadonlyRows,
  select: (ev: ComplexPoint) => boolean,
  name: string
): InvariantSplit {
  const n = A.length;
  const { U, T, n1 } = orderedRealSchur(A, select);
  const A1 = sliceMat(T, 0, n1, 0, n1);
  const A2 = sliceMat(T, n1, n, n1, n);
  if (n1 === 0 || n1 === n) {
    return { T: U, Ti: transposeMat(U), A1, A2, n1 };
  }
  // T11 X - X T22 = -T12 makes [I X; 0 I] decouple the two blocks.
  const X = solveQuasiTriangularSylvester(A1, A2, scaleMat(sliceMat(T, 0, n1, n1, n), -1), name);
  const S = eyeMat(n);
  const Si = eyeMat(n);
  for (let i = 0; i < n1; i++) {
    for (let j = 0; j < n - n1; j++) {
      S[i][n1 + j] = X[i][j];
      Si[i][n1 + j] = -X[i][j];
    }
  }
  return { T: mulMat(U, S), Ti: mulMat(Si, transposeMat(U)), A1, A2, n1 };
}

/** Largest eigenvalue modulus of a real square matrix. */
export function spectralRadius(A: ReadonlyRows): number {
  return matrixEigvals(A).reduce((m, z) => Math.max(m, cAbs(z)), 0);
}

/** Solve `A X A^T - X + Q = 0`: squared Smith doubling when `A` is stable, else the Kronecker solver. */
export function solveDiscreteLyapunov(A: ReadonlyRows, Q: ReadonlyRows): number[][] {
  if (A.length === 0) return [];
  if (spectralRadius(A) < 1) {
    let Ak = cloneMat(A);
    let X = cloneMat(Q);
    for (let k = 0; k < 64; k++) {
      const inc = mulMat(mulMat(Ak, X), transposeMat(Ak));
      X = addMat(X, inc);
      if (frobeniusNorm(inc) <= 1e-17 * frobeniusNorm(X)) break;
      Ak = mulMat(Ak, Ak);
    }
    return symmetrizeMat(X);
  }
  return dlyap(cloneMat(A), cloneMat(Q));
}

/** Lyapunov solution for either time domain (`dt === 0` continuous). */
export function solveLyapunovFor(A: ReadonlyRows, Q: ReadonlyRows, dt: number): number[][] {
  if (A.length === 0) return [];
  return dt === 0 ? solveContinuousLyapunov(A, Q) : solveDiscreteLyapunov(A, Q);
}

/** `true` when every eigenvalue of `A` lies strictly inside the stability region. */
export function isStableMatrix(A: ReadonlyRows, dt: number): boolean {
  return matrixEigvals(A).every((z) => (dt === 0 ? z.re < 0 : cAbs(z) < 1));
}

/** Upper-triangular factor of a QR decomposition with a non-negative diagonal, padded to `n x n`. */
export function positiveUpperFactor(M: ReadonlyRows, n: number): number[][] {
  const padded = M.length < n ? vcatMat(M, zerosMat(n - M.length, n)) : cloneMat(M);
  const { R } = matrixQr(padded, 'reduced');
  return R.slice(0, n).map((row, i) => {
    const s = row[i] < 0 ? -1 : 1;
    return row.map((v, j) => (j < i ? 0 : v === 0 ? 0 : s * v));
  });
}

/**
 * Square-root solution `X = R^T R` of `A X + X A^T + B B^T = 0` for stable `A`,
 * by Hammarling's method on the complex Schur form. `X` itself is never formed,
 * so small eigenvalues of `X` keep their relative accuracy.
 */
export function hammarlingFactor(A: ReadonlyRows, B: ReadonlyRows, name: string): number[][] {
  const n = A.length;
  if (n === 0) return [];
  const m = B[0].length;
  const real = orderedRealSchur(A, () => true);
  const cs = rsf2csf(real.U, real.T);
  // W = U^H B, held as columns; the active leading block shrinks from the bottom row up.
  let W: ComplexPoint[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (_2, j) => {
      let re = 0;
      let im = 0;
      for (let k = 0; k < n; k++) {
        re += cs.U[k][i] * B[k][j];
        im -= cs.UIm[k][i] * B[k][j];
      }
      return { re, im };
    })
  );
  const V: ComplexPoint[][] = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => ({ re: 0, im: 0 }))
  );
  for (let k = n - 1; k >= 0; k--) {
    const tau = { re: cs.T[k][k], im: cs.TIm[k][k] };
    if (!(tau.re < 0)) {
      throw new RangeError(`${name}: the state matrix must be stable`);
    }
    // Rotate the last active row onto one column: W Z = [W1 b; 0 beta].
    const row = W[k];
    const beta = Math.sqrt(row.reduce((s, z) => s + z.re * z.re + z.im * z.im, 0));
    const alpha = Math.sqrt(-2 * tau.re);
    const upsilon = beta / alpha;
    V[k][k] = { re: upsilon, im: 0 };
    if (k === 0) break;
    const b: ComplexPoint[] = new Array<ComplexPoint>(k);
    if (beta > 0) {
      for (let i = 0; i < k; i++) {
        let re = 0;
        let im = 0;
        for (let j = 0; j < row.length; j++) {
          const h = row[j];
          const w = W[i][j];
          re += w.re * h.re + w.im * h.im;
          im += w.im * h.re - w.re * h.im;
        }
        b[i] = { re: re / beta, im: im / beta };
      }
    } else {
      for (let i = 0; i < k; i++) b[i] = { re: 0, im: 0 };
    }
    // (T1 + conj(tau) I) u = -(alpha b + upsilon t), solved by back substitution.
    const u: ComplexPoint[] = new Array<ComplexPoint>(k);
    for (let i = k - 1; i >= 0; i--) {
      let re = -(alpha * b[i].re + upsilon * cs.T[i][k]);
      let im = -(alpha * b[i].im + upsilon * cs.TIm[i][k]);
      for (let j = i + 1; j < k; j++) {
        re -= cs.T[i][j] * u[j].re - cs.TIm[i][j] * u[j].im;
        im -= cs.T[i][j] * u[j].im + cs.TIm[i][j] * u[j].re;
      }
      const dr = cs.T[i][i] + tau.re;
      const di = cs.TIm[i][i] - tau.im;
      const den = dr * dr + di * di;
      u[i] = { re: (re * dr + im * di) / den, im: (im * dr - re * di) / den };
      V[i][k] = u[i];
    }
    // Remove the component of each remaining row along `row`, then append
    // y = b - alpha u: T1 X1 + X1 T1^H + (W1 W1^H + y y^H) = 0 for the leading block.
    const next: ComplexPoint[][] = [];
    for (let i = 0; i < k; i++) {
      const src = W[i];
      const out: ComplexPoint[] = src.map((w, j) => {
        if (beta === 0) return w;
        const h = row[j];
        return {
          re: w.re - (b[i].re * h.re - b[i].im * h.im) / beta,
          im: w.im - (b[i].re * h.im + b[i].im * h.re) / beta,
        };
      });
      out.push({ re: b[i].re - alpha * u[i].re, im: b[i].im - alpha * u[i].im });
      next.push(out);
    }
    W = next;
  }
  // X = (U V)(U V)^H is real, so R^T R = Re^T-part + Im^T-part stacks both parts.
  const stacked = zerosMat(2 * n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let re = 0;
      let im = 0;
      for (let k = 0; k <= j; k++) {
        const v = V[k][j];
        re += cs.U[i][k] * v.re - cs.UIm[i][k] * v.im;
        im += cs.U[i][k] * v.im + cs.UIm[i][k] * v.re;
      }
      stacked[j][i] = re;
      stacked[n + j][i] = im;
    }
  }
  return positiveUpperFactor(stacked, n);
}

/** Square-root Lyapunov factor for either time domain; the discrete case uses the exact Cayley map. */
export function lyapunovFactorFor(
  A: ReadonlyRows,
  B: ReadonlyRows,
  dt: number,
  name: string
): number[][] {
  const n = A.length;
  if (n === 0) return [];
  if (dt === 0) return hammarlingFactor(A, B, name);
  if (!(spectralRadius(A) < 1)) {
    throw new RangeError(`${name}: the state matrix must be stable`);
  }
  const Mi = invertMatrix(addMat(eyeMat(n), A), name);
  const Ac = mulMat(Mi, subMat(A, eyeMat(n)));
  return hammarlingFactor(Ac, scaleMat(mulMat(Mi, B), Math.SQRT2), name);
}

// ---------------------------------------------------------------------------
// Riccati equations
// ---------------------------------------------------------------------------

/** Stable-subspace solution `X = U2 U1^-1` of a `2n x 2n` real matrix with an `n`-dimensional stable part. */
function subspaceSolution(M: ReadonlyRows, n: number, name: string): number[][] {
  const { U, n1 } = orderedRealSchur(M, (z) => z.re < 0);
  const margin = matrixEigvals(M).reduce((m, z) => Math.min(m, Math.abs(z.re) / (1 + cAbs(z))), 1);
  if (n1 !== n || margin < 1e-10) {
    throw new RangeError(
      `${name}: no stabilizing solution exists (the pencil has eigenvalues on the stability boundary)`
    );
  }
  const U1t = transposeMat(sliceMat(U, 0, n, 0, n));
  const U2t = transposeMat(sliceMat(U, n, 2 * n, 0, n));
  return symmetrizeMat(transposeMat(solveMatrixSystem(U1t, U2t, name)));
}

/**
 * Stabilizing solution of `A^T X + X A - X G X + Q = 0` for symmetric `G` and `Q`
 * of any sign: ordered Schur form of the Hamiltonian, then Newton correction.
 */
export function solveHamiltonianRiccati(
  A: ReadonlyRows,
  G: ReadonlyRows,
  Q: ReadonlyRows,
  name: string
): number[][] {
  const n = A.length;
  const At = transposeMat(A);
  const H = vcatMat(hcatMat(A, scaleMat(G, -1)), hcatMat(scaleMat(Q, -1), scaleMat(At, -1)));
  let X = subspaceSolution(H, n, name);
  const residual = (Y: number[][]): number[][] =>
    addMat(addMat(mulMat(At, Y), mulMat(Y, A)), subMat(Q, mulMat(mulMat(Y, G), Y)));
  let res = residual(X);
  for (let k = 0; k < 4; k++) {
    const Acl = subMat(A, mulMat(G, X));
    const next = symmetrizeMat(addMat(X, solveContinuousLyapunov(transposeMat(Acl), res)));
    const nextRes = residual(next);
    if (!(frobeniusNorm(nextRes) < frobeniusNorm(res))) break;
    X = next;
    res = nextRes;
  }
  return X;
}

/** Matrices of a generalized algebraic Riccati problem. */
export interface RiccatiProblem {
  /** State matrix (`n x n`). */
  A: number[][];
  /** Input matrix (`n x m`). */
  B: number[][];
  /** State weight (`n x n`, symmetric). */
  Q: number[][];
  /** Input weight (`m x m`, symmetric). */
  R: number[][];
  /** Cross weight (`n x m`). */
  S: number[][];
  /** Descriptor matrix (`n x n`, nonsingular). */
  E: number[][];
  /** Extra quadratic term (`n x n`, symmetric); continuous time only. */
  G?: number[][];
}

/** Stabilizing solution, gain and closed-loop eigenvalues of a Riccati problem. */
export interface RiccatiSolutionParts {
  /** Stabilizing solution (`n x n`). */
  X: number[][];
  /** State-feedback gain (`m x n`). */
  K: number[][];
  /** Closed-loop (generalized) eigenvalues. */
  L: ComplexPoint[];
}

/** Solve `A^T X E + E^T X A + E^T X G X E - (E^T X B + S) R^-1 (B^T X E + S^T) + Q = 0`. */
export function solveGeneralizedCare(p: RiccatiProblem, name: string): RiccatiSolutionParts {
  const n = p.A.length;
  const m = p.R.length;
  const Ei = invertMatrix(p.E, `${name}: E`);
  const Eit = transposeMat(Ei);
  const Rinv = invertMatrix(p.R, `${name}: R`);
  const A = mulMat(p.A, Ei);
  const Q = symmetrizeMat(mulMat(mulMat(Eit, p.Q), Ei));
  const S = mulMat(Eit, p.S, m);
  const RiSt = mulMat(Rinv, transposeMat(S, m), n);
  const Abar = subMat(A, mulMat(p.B, RiSt, n));
  const Qbar = symmetrizeMat(subMat(Q, mulMat(S, RiSt, n)));
  let G = mulMat(mulMat(p.B, Rinv), transposeMat(p.B, m), n);
  if (p.G !== undefined) G = subMat(G, p.G);
  const X = solveHamiltonianRiccati(Abar, symmetrizeMat(G), Qbar, name);
  const K = mulMat(
    Rinv,
    addMat(mulMat(mulMat(transposeMat(p.B, m), X), p.E), transposeMat(p.S, m))
  );
  let Acl = subMat(A, mulMat(p.B, mulMat(K, Ei), n));
  if (p.G !== undefined) Acl = addMat(Acl, mulMat(p.G, X));
  return { X, K, L: matrixEigvals(Acl) };
}

/** Solve `A^T X A - E^T X E - (A^T X B + S)(B^T X B + R)^-1 (B^T X A + S^T) + Q = 0`. */
export function solveGeneralizedDare(p: RiccatiProblem, name: string): RiccatiSolutionParts {
  const n = p.A.length;
  const m = p.R.length;
  const Ei = invertMatrix(p.E, `${name}: E`);
  const Eit = transposeMat(Ei);
  const A = mulMat(p.A, Ei);
  const Q = symmetrizeMat(mulMat(mulMat(Eit, p.Q), Ei));
  const S = mulMat(Eit, p.S, m);
  const B = p.B;
  const Bt = transposeMat(B, m);
  // Extended symplectic pencil H - z J; the third block column is compressed by QR.
  const H = vcatMat(
    vcatMat(hcatMat(A, zerosMat(n, n)), hcatMat(scaleMat(Q, -1), eyeMat(n))),
    hcatMat(transposeMat(S, m), zerosMat(m, n))
  );
  const J = vcatMat(
    vcatMat(hcatMat(eyeMat(n), zerosMat(n, n)), hcatMat(zerosMat(n, n), transposeMat(A))),
    hcatMat(zerosMat(m, n), scaleMat(Bt, -1))
  );
  const { Q: Z } = matrixQr(vcatMat(vcatMat(B, scaleMat(S, -1)), p.R), 'full');
  const Zt = transposeMat(Z).slice(m);
  const H1 = mulMat(Zt, H);
  const J1 = mulMat(Zt, J);
  const M = solveMatrixSystem(addMat(H1, J1), subMat(H1, J1), name);
  let X = subspaceSolution(M, n, name);
  const gain = (Y: number[][]): number[][] => {
    const BtY = mulMat(Bt, Y);
    return solveMatrixSystem(
      addMat(mulMat(BtY, B), p.R),
      addMat(mulMat(BtY, A), transposeMat(S, m)),
      name
    );
  };
  // Hewer iteration from the subspace solution removes the Cayley-map rounding.
  let K = gain(X);
  for (let k = 0; k < 3; k++) {
    const Acl = subMat(A, mulMat(B, K));
    if (!(spectralRadius(Acl) < 1)) break;
    const Kt = transposeMat(K);
    const SK = mulMat(S, K);
    const W = addMat(subMat(Q, addMat(SK, transposeMat(SK))), mulMat(mulMat(Kt, p.R), K));
    X = solveDiscreteLyapunov(transposeMat(Acl), symmetrizeMat(W));
    K = gain(X);
  }
  return { X, K: mulMat(K, p.E), L: matrixEigvals(subMat(A, mulMat(B, K))) };
}
