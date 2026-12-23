/**
 * Structural kernels: controllability staircase, nilpotent deflation, Weierstrass
 * decomposition of a regular pencil, and invariant zeros.
 *
 * @packageDocumentation
 */

import {
  blockDiagMat,
  cAbs,
  cloneMat,
  ctrlCAdd,
  ctrlCDiv,
  eyeMat,
  frobeniusNorm,
  hcatMat,
  invertMatrix,
  matrixEigvals,
  matrixSingularValues,
  matrixSvd,
  mulMat,
  scaleMat,
  solveMatrixSystem,
  sortComplexPoints,
  subMat,
  transposeMat,
  vcatMat,
  zerosMat,
} from '../linalg-helpers.js';
import type { ComplexPoint, NormalizedStateSpace } from '../types.js';
import { type ReadonlyRows, sliceMat, solveSylvesterEquation } from './equations.js';

const EPS = 2.220446049250313e-16;

/** Result of {@link controllabilityStaircase}. */
export interface Staircase {
  /** Orthogonal basis: `Q^T A Q = [Ac *; 0 An]`, `Q^T B = [Bc; 0]`. */
  Q: number[][];
  /** Number of controllable states found at each step. */
  steps: number[];
  /** Number of controllable states. */
  nc: number;
}

/** Controllability staircase of `(A, B)`; `tol` is relative to the norm of `A` (or of `B` at the first step). */
export function controllabilityStaircase(A: ReadonlyRows, B: ReadonlyRows, tol: number): Staircase {
  const n = A.length;
  let Q = eyeMat(n);
  let Ak = cloneMat(A);
  let block = cloneMat(B);
  let threshold = tol * frobeniusNorm(B);
  const aTol = tol * Math.max(frobeniusNorm(A), Number.MIN_VALUE);
  const steps: number[] = [];
  let done = 0;
  while (done < n && block.length > 0 && block[0].length > 0) {
    const { U, S } = matrixSvd(block, true);
    const rank = S.filter((s) => s > threshold).length;
    if (rank === 0) break;
    const P = blockDiagMat(eyeMat(done), U);
    Q = mulMat(Q, P);
    Ak = mulMat(mulMat(transposeMat(P), Ak), P);
    steps.push(rank);
    block = sliceMat(Ak, done + rank, n, done, done + rank);
    done += rank;
    threshold = aTol;
  }
  return { Q, steps, nc: done };
}

/** Result of {@link deflateNilpotentPart}. */
export interface NilpotentSplit {
  /** Basis change with `Ti M T = blockdiag(Mr, N)`. */
  T: number[][];
  /** Inverse of `T`. */
  Ti: number[][];
  /** Nonsingular part. */
  Mr: number[][];
  /** Nilpotent part. */
  N: number[][];
}

/**
 * Split a square matrix into its nonsingular and nilpotent parts by repeated
 * orthogonal null-space deflation, so Jordan chains at zero are found by rank
 * decisions rather than from perturbed eigenvalues.
 */
export function deflateNilpotentPart(M: ReadonlyRows, name: string): NilpotentSplit {
  const n = M.length;
  let Q = eyeMat(n);
  let W = cloneMat(M);
  let k = n;
  const tol = Math.max(n, 1) * 100 * EPS * Math.max(matrixSingularValues(cloneMat(M))[0] ?? 0, 0);
  while (k > 0) {
    const lead = sliceMat(W, 0, k, 0, k);
    const { S, V } = matrixSvd(lead, true);
    const rank = S.filter((s) => s > tol).length;
    if (rank === k) break;
    const P = blockDiagMat(V, eyeMat(n - k));
    Q = mulMat(Q, P);
    W = mulMat(mulMat(transposeMat(P), W), P);
    for (let i = 0; i < k; i++) for (let j = rank; j < k; j++) W[i][j] = 0;
    k = rank;
  }
  const Mr = sliceMat(W, 0, k, 0, k);
  const N = sliceMat(W, k, n, k, n);
  if (k === 0 || k === n) return { T: Q, Ti: transposeMat(Q), Mr, N };
  const Y = solveSylvesterEquation(
    N,
    scaleMat(Mr, -1),
    scaleMat(sliceMat(W, k, n, 0, k), -1),
    name
  );
  const S = eyeMat(n);
  const Si = eyeMat(n);
  for (let i = 0; i < n - k; i++) {
    for (let j = 0; j < k; j++) {
      S[k + i][j] = Y[i][j];
      Si[k + i][j] = -Y[i][j];
    }
  }
  return { T: mulMat(Q, S), Ti: mulMat(Si, transposeMat(Q)), Mr, N };
}

/** Weierstrass form of a regular pencil: `P E T = diag(I, N)`, `P A T = diag(As, I)`. */
export interface WeierstrassForm {
  /** Left transformation. */
  P: number[][];
  /** Right transformation. */
  T: number[][];
  /** Finite-dynamics block. */
  As: number[][];
  /** Nilpotent block of the infinite dynamics. */
  N: number[][];
}

/** Decompose the regular pencil `s E - A` into its finite and infinite parts. */
export function weierstrassForm(E: ReadonlyRows, A: ReadonlyRows, name: string): WeierstrassForm {
  const n = A.length;
  const scale = Math.max(frobeniusNorm(A), 1e-300) / Math.max(frobeniusNorm(E), 1e-300);
  let best: { sigma: number; Mi: number[][]; cond: number } | undefined;
  for (const f of [0, 1, -1, 0.37, -0.73, 2.71, -3.3]) {
    const sigma = f * (Number.isFinite(scale) ? scale : 1);
    const M = subMat(scaleMat(E, sigma), A);
    const s = matrixSingularValues(M);
    const cond = s.length === 0 ? 1 : s[0] / s[s.length - 1];
    if (Number.isFinite(cond) && cond < 1e13 && (best === undefined || cond < 0.1 * best.cond)) {
      best = { sigma, Mi: invertMatrix(M, name), cond };
    }
  }
  if (best === undefined) {
    throw new RangeError(`${name}: the pencil s E - A is singular`);
  }
  const { sigma, Mi } = best;
  const split = deflateNilpotentPart(mulMat(Mi, E), name);
  const P0 = mulMat(split.Ti, Mi);
  const ns = split.Mr.length;
  const nf = n - ns;
  const MrInv = invertMatrix(split.Mr, name);
  // P0 E T = diag(Mr, N0) and P0 A T = sigma diag(Mr, N0) - I.
  const As = subMat(scaleMat(eyeMat(ns), sigma), MrInv);
  const fastInv = invertMatrix(subMat(scaleMat(split.N, sigma), eyeMat(nf)), name);
  const N = mulMat(fastInv, split.N);
  const P = mulMat(ns === 0 ? fastInv : nf === 0 ? MrInv : blockDiagMat(MrInv, fastInv), P0);
  return { P, T: split.T, As, N };
}

/** One pass of the Emami-Naeini/Van Dooren reduction: the result has `D` of full row rank. */
function reduceToFullRowRank(sys: NormalizedStateSpace, tol: number): NormalizedStateSpace {
  let { A, B, C, D } = sys;
  const m = D.length > 0 ? D[0].length : B.length > 0 ? B[0].length : 0;
  for (;;) {
    const p = C.length;
    const nu = A.length;
    if (p === 0) return { A, B, C, D };
    let rankD = 0;
    if (m > 0) {
      const { U, S } = matrixSvd(D, true);
      rankD = S.filter((s) => s > tol).length;
      const Ut = transposeMat(U);
      C = mulMat(Ut, C, nu);
      D = mulMat(Ut, D, m);
    }
    const C1 = C.slice(0, rankD);
    const D1 = D.slice(0, rankD);
    const C2 = C.slice(rankD);
    if (C2.length === 0 || nu === 0) return { A, B, C: C1, D: D1 };
    const { S: s2, V } = matrixSvd(C2, true);
    const rho = s2.filter((s) => s > tol).length;
    if (rho === 0) return { A, B, C: C1, D: D1 };
    // Null space of C2 first, row space last: the last rho states must vanish.
    const W = V.map((row) => [...row.slice(rho), ...row.slice(0, rho)]);
    const Wt = transposeMat(W);
    const At = mulMat(mulMat(Wt, A), W);
    const Bt = mulMat(Wt, B, m);
    const C1t = mulMat(C1, W, nu);
    const keep = nu - rho;
    A = sliceMat(At, 0, keep, 0, keep);
    B = Bt.slice(0, keep);
    C = [...C1t.map((r) => r.slice(0, keep)), ...sliceMat(At, keep, nu, 0, keep)];
    D = [...D1, ...Bt.slice(keep)];
  }
}

/** Finite invariant zeros and the normal rank of the transfer matrix. */
export function invariantZeros(
  sys: NormalizedStateSpace,
  tolerance?: number
): { zeros: ComplexPoint[]; normalRank: number } {
  const n = sys.A.length;
  const p = sys.D.length;
  const m = p > 0 ? sys.D[0].length : 0;
  if (p === 0 || m === 0) return { zeros: [], normalRank: 0 };
  const big = n === 0 ? sys.D : vcatMat(hcatMat(sys.A, sys.B), hcatMat(sys.C, sys.D));
  const tol = tolerance ?? 10 * (n + Math.max(p, m)) * EPS * frobeniusNorm(big);
  const first = reduceToFullRowRank(sys, tol);
  const n1 = first.A.length;
  const p1 = first.D.length;
  if (p1 === 0) return { zeros: [], normalRank: 0 };
  const dual = reduceToFullRowRank(
    {
      A: transposeMat(first.A),
      B: n1 === 0 ? [] : transposeMat(first.C, n1),
      C: n1 === 0 ? zerosMat(m, 0) : transposeMat(first.B, m),
      D: transposeMat(first.D, m),
    },
    tol
  );
  const normalRank = dual.D.length;
  if (dual.A.length === 0) return { zeros: [], normalRank };
  if (normalRank === 0) return { zeros: matrixEigvals(dual.A), normalRank };
  const F = solveMatrixSystem(dual.D, dual.C, 'tzero');
  return { zeros: matrixEigvals(subMat(dual.A, mulMat(dual.B, F))), normalRank };
}

/** Finite invariant zeros of a descriptor system `(A, B, C, D, E)` with a regular pencil. */
export function descriptorZeros(
  sys: NormalizedStateSpace,
  E: ReadonlyRows,
  tolerance?: number
): { zeros: ComplexPoint[]; normalRank: number } {
  const s = matrixSingularValues(cloneMat(E));
  const cond = s.length === 0 ? 1 : s[0] / s[s.length - 1];
  if (cond < 1e10) {
    const Ei = invertMatrix(E, 'tzero');
    return invariantZeros(
      { A: mulMat(Ei, sys.A), B: mulMat(Ei, sys.B), C: sys.C, D: sys.D },
      tolerance
    );
  }
  // The map lambda = sigma + 1/mu turns the singular-E pencil into a standard one.
  const n = sys.A.length;
  let best: { sigma: number; M: number[][]; cond: number } | undefined;
  for (const sigma of [0.7310585, -1.2843, 3.1931, -0.2714]) {
    const M = subMat(sys.A, scaleMat(E, sigma));
    const sv = matrixSingularValues(M);
    const c = sv[0] / sv[sv.length - 1];
    if (Number.isFinite(c) && c < 1e13 && (best === undefined || c < best.cond)) {
      best = { sigma, M, cond: c };
    }
  }
  if (best === undefined) throw new RangeError('tzero: the pencil s E - A is singular');
  const Mi = invertMatrix(best.M, 'tzero');
  const At = mulMat(Mi, E);
  const Bt = mulMat(Mi, sys.B);
  const mapped = invariantZeros(
    {
      A: At,
      B: Bt,
      C: scaleMat(mulMat(sys.C, At, n), -1),
      D: subMat(sys.D, mulMat(sys.C, Bt)),
    },
    tolerance
  );
  const zeros: ComplexPoint[] = [];
  const scale = Math.max(frobeniusNorm(At), 1e-300);
  for (const mu of mapped.zeros) {
    if (cAbs(mu) <= 1e-9 * scale) continue;
    zeros.push(ctrlCAdd({ re: best.sigma, im: 0 }, ctrlCDiv({ re: 1, im: 0 }, mu)));
  }
  return { zeros: sortComplexPoints(zeros), normalRank: mapped.normalRank };
}
