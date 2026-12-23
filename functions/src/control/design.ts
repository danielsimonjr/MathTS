/**
 * Classical and modern controller & estimator design for LTI systems:
 * `lqr`, `dlqr`, `placePoles` (`place_poles`), `place`, `stateFeedbackGains`,
 * and `kalmanEstimator`.
 *
 * @packageDocumentation
 */

import { care, dare } from '../numeric/matrix-numerics/control-equations.js';
import type {
  ControlComplexInput,
  ComplexPoint,
  ControlMatrixInput,
  LqrResult,
  PlacePolesOptions,
  PlacePolesResult,
} from './types.js';
import {
  addMat,
  assertSquareMat,
  cAbs,
  cConj,
  ctrlCMul,
  cloneMat,
  eyeMat,
  hcatMat,
  invertMatrix,
  matrixEigvals,
  matrixQr,
  matrixRankTol,
  matrixSvd,
  mulMat,
  polyFromRootsReal,
  scaleMat,
  solveMatrixSystem,
  subMat,
  symmetrizeMat,
  toComplexPoint,
  toFiniteMatrix,
  transposeMat,
  vcatMat,
  zerosMat,
} from './linalg-helpers.js';
import { ctrbRaw } from './kernels-analysis.js';
import { type LtiModelInput, StateSpaceModel, isLtiModel, toLtiModel } from './models.js';
import { requireDelayFree } from './system-kernels/model-access.js';

/** Result of {@link kalmanEstimator}. */
export interface KalmanEstimatorResult {
  /** Steady-state Kalman estimator as a {@link StateSpaceModel} with inputs `[u; y]` and outputs `[yhat; xhat]`. */
  estimator: StateSpaceModel;
  /** Steady-state Kalman observer/predictor gain matrix `L` (`n x p`). */
  L: number[][];
  /** Steady-state estimation error covariance `P` (`n x n`). */
  P: number[][];
  /** Current-measurement innovation gain `M = P C^T (C P C^T + R)^{-1}` (discrete time only). */
  M?: number[][];
  /** Closed-loop estimator poles `eig(A - L C)`. */
  poles: ComplexPoint[];
}

/** Matrix or scalar weight input accepted for `Q`, `R`, `N`, `G`. */
export type WeightMatrixInput = number | ControlMatrixInput;

/** Coerce a scalar or matrix weight to a finite row matrix. */
export function toWeightMatrix(input: WeightMatrixInput, name: string): number[][] {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) {
      throw new RangeError(`${name}: scalar weight must be finite, got ${input}`);
    }
    return [[input]];
  }
  return toFiniteMatrix(input, name);
}

/** Reject a weight that is not square and positive definite. */
export function assertPositiveDefinite(R: number[][], name: string, param = 'R'): void {
  const m = assertSquareMat(R, name);
  if (m === 0) throw new RangeError(`${name}: ${param} must not be empty`);
  const sym = symmetrizeMat(R);
  const eigs = matrixEigvals(sym);
  for (const ev of eigs) {
    if (!(ev.re > 1e-13)) {
      throw new RangeError(`${name}: ${param} must be positive definite`);
    }
  }
}

function isPlainStateSpaceObj(v: unknown): boolean {
  return (
    typeof v === 'object' &&
    v !== null &&
    !Array.isArray(v) &&
    'A' in v &&
    'B' in v &&
    'C' in v &&
    'D' in v
  );
}

// ---------------------------------------------------------------------------
// LQR & DLQR
// ---------------------------------------------------------------------------

/**
 * Design an optimal continuous-time Linear Quadratic Regulator (LQR),
 * matching MATLAB `lqr(A, B, Q, R, N?)` and `lqr(sys, Q, R, N?)`.
 *
 * Minimizes `integral_0^Inf (x^T Q x + u^T R u + 2 x^T N u) dt` for `dx/dt = A x + B u`,
 * returning `{ K, S, E }` where `u = -K x`, `S` solves the continuous algebraic Riccati
 * equation, and `E = eig(A - B K)` are the closed-loop poles.
 *
 * @param aOrSys - State matrix `A` (`n x n`) or continuous LTI model
 * @param bOrQ - Input matrix `B` (`n x m`) when passing `(A, B, Q, R, N?)`, or state weight `Q` when passing `(sys, Q, R, N?)`
 * @param qOrR - State weight `Q` (`n x n`) or control weight `R` (`m x m`)
 * @param rOrN - Control weight `R` (`m x m`) or optional cross-term `N` (`n x m`)
 * @param maybeN - Optional cross-term `N` (`n x m`)
 * @returns `{ K, S, E }`
 *
 * @example
 * lqr([[0, 1], [0, 0]], [[0], [1]], [[1, 0], [0, 1]], [[1]]);
 */
export function lqr(
  aOrSys: ControlMatrixInput | LtiModelInput,
  bOrQ: ControlMatrixInput | WeightMatrixInput,
  qOrR: WeightMatrixInput,
  rOrN?: WeightMatrixInput,
  maybeN?: WeightMatrixInput
): LqrResult {
  let A: number[][];
  let B: number[][];
  let Q: number[][];
  let R: number[][];
  let N: number[][] | undefined;

  if (isLtiModel(aOrSys) || isPlainStateSpaceObj(aOrSys)) {
    const sys = requireDelayFree(
      toLtiModel(aOrSys as LtiModelInput, 'continuous', 'lqr'),
      'lqr'
    ).toSs();
    A = sys.A;
    B = sys.B;
    Q = toWeightMatrix(bOrQ as WeightMatrixInput, 'lqr');
    R = toWeightMatrix(qOrR, 'lqr');
    N = rOrN !== undefined ? toWeightMatrix(rOrN, 'lqr') : undefined;
  } else {
    if (rOrN === undefined) {
      throw new TypeError('lqr: expected (A, B, Q, R, N?) or (sys, Q, R, N?)');
    }
    A = toFiniteMatrix(aOrSys as ControlMatrixInput, 'lqr');
    B = toFiniteMatrix(bOrQ as ControlMatrixInput, 'lqr');
    Q = toWeightMatrix(qOrR, 'lqr');
    R = toWeightMatrix(rOrN, 'lqr');
    N = maybeN !== undefined ? toWeightMatrix(maybeN, 'lqr') : undefined;
  }

  const n = assertSquareMat(A, 'lqr');
  if (n === 0) throw new RangeError('lqr: state dimension n must be > 0');
  if (B.length !== n || B[0].length === 0) {
    throw new RangeError(`lqr: B must be ${n} x m with m > 0`);
  }
  const m = B[0].length;
  if (assertSquareMat(Q, 'lqr') !== n) {
    throw new RangeError(`lqr: Q must be ${n} x ${n}`);
  }
  assertPositiveDefinite(R, 'lqr', 'R');
  if (R.length !== m) {
    throw new RangeError(`lqr: R must be ${m} x ${m}`);
  }

  const Rinv = invertMatrix(R, 'lqr');
  let Abar = A;
  let Qbar = Q;
  if (N !== undefined) {
    if (N.length !== n || N[0].length !== m) {
      throw new RangeError(`lqr: N must be ${n} x ${m}`);
    }
    const Nt = transposeMat(N, m);
    const RinvNt = mulMat(Rinv, Nt, n);
    Abar = subMat(A, mulMat(B, RinvNt, n));
    Qbar = symmetrizeMat(subMat(Q, mulMat(N, RinvNt, n)));
  }

  const S = care(Abar, B, Qbar, R) as number[][];
  const BtS = mulMat(transposeMat(B, m), S, n);
  const rhs = N !== undefined ? addMat(BtS, transposeMat(N, m)) : BtS;
  const K = mulMat(Rinv, rhs, n);
  const E = matrixEigvals(subMat(A, mulMat(B, K, n)));

  return { K, S, E };
}

/**
 * Design an optimal discrete-time Linear Quadratic Regulator (DLQR),
 * matching MATLAB `dlqr(A, B, Q, R, N?)` and `dlqr(sys, Q, R, N?)`.
 *
 * Minimizes `sum_{k=0}^Inf (x_k^T Q x_k + u_k^T R u_k + 2 x_k^T N u_k)` for
 * `x[k+1] = A x[k] + B u[k]`, returning `{ K, S, E }` where `u[k] = -K x[k]`,
 * `S` solves the discrete algebraic Riccati equation, and `E = eig(A - B K)`.
 *
 * @param aOrSys - State matrix `A` (`n x n`) or discrete LTI model
 * @param bOrQ - Input matrix `B` (`n x m`) or state weight `Q` (`n x n`)
 * @param qOrR - State weight `Q` (`n x n`) or control weight `R` (`m x m`)
 * @param rOrN - Control weight `R` (`m x m`) or optional cross-term `N` (`n x m`)
 * @param maybeN - Optional cross-term `N` (`n x m`)
 * @returns `{ K, S, E }`
 *
 * @example
 * dlqr([[1, 1], [0, 1]], [[0], [1]], [[1, 0], [0, 1]], [[1]]);
 */
export function dlqr(
  aOrSys: ControlMatrixInput | LtiModelInput,
  bOrQ: ControlMatrixInput | WeightMatrixInput,
  qOrR: WeightMatrixInput,
  rOrN?: WeightMatrixInput,
  maybeN?: WeightMatrixInput
): LqrResult {
  let A: number[][];
  let B: number[][];
  let Q: number[][];
  let R: number[][];
  let N: number[][] | undefined;

  if (isLtiModel(aOrSys) || isPlainStateSpaceObj(aOrSys)) {
    const sys = requireDelayFree(
      toLtiModel(aOrSys as LtiModelInput, 'discrete', 'dlqr'),
      'dlqr'
    ).toSs();
    A = sys.A;
    B = sys.B;
    Q = toWeightMatrix(bOrQ as WeightMatrixInput, 'dlqr');
    R = toWeightMatrix(qOrR, 'dlqr');
    N = rOrN !== undefined ? toWeightMatrix(rOrN, 'dlqr') : undefined;
  } else {
    if (rOrN === undefined) {
      throw new TypeError('dlqr: expected (A, B, Q, R, N?) or (sys, Q, R, N?)');
    }
    A = toFiniteMatrix(aOrSys as ControlMatrixInput, 'dlqr');
    B = toFiniteMatrix(bOrQ as ControlMatrixInput, 'dlqr');
    Q = toWeightMatrix(qOrR, 'dlqr');
    R = toWeightMatrix(rOrN, 'dlqr');
    N = maybeN !== undefined ? toWeightMatrix(maybeN, 'dlqr') : undefined;
  }

  const n = assertSquareMat(A, 'dlqr');
  if (n === 0) throw new RangeError('dlqr: state dimension n must be > 0');
  if (B.length !== n || B[0].length === 0) {
    throw new RangeError(`dlqr: B must be ${n} x m with m > 0`);
  }
  const m = B[0].length;
  if (assertSquareMat(Q, 'dlqr') !== n) {
    throw new RangeError(`dlqr: Q must be ${n} x ${n}`);
  }
  assertPositiveDefinite(R, 'dlqr', 'R');
  if (R.length !== m) {
    throw new RangeError(`dlqr: R must be ${m} x ${m}`);
  }

  let Abar = A;
  let Qbar = Q;
  if (N !== undefined) {
    if (N.length !== n || N[0].length !== m) {
      throw new RangeError(`dlqr: N must be ${n} x ${m}`);
    }
    const Rinv = invertMatrix(R, 'dlqr');
    const Nt = transposeMat(N, m);
    const RinvNt = mulMat(Rinv, Nt, n);
    Abar = subMat(A, mulMat(B, RinvNt, n));
    Qbar = symmetrizeMat(subMat(Q, mulMat(N, RinvNt, n)));
  }

  const S = dare(Abar, B, Qbar, R) as number[][];
  const Bt = transposeMat(B, m);
  const BtS = mulMat(Bt, S, n);
  const denom = addMat(R, mulMat(BtS, B, m));
  const rhs = N !== undefined ? addMat(mulMat(BtS, A, n), transposeMat(N, m)) : mulMat(BtS, A, n);
  const K = solveMatrixSystem(denom, rhs, 'dlqr');
  const E = matrixEigvals(subMat(A, mulMat(B, K, n)));

  return { K, S, E };
}

// ---------------------------------------------------------------------------
// Pole placement: Ackermann (SISO) + Kautsky-Nichols-Van Dooren / Yang-Tits (MIMO)
// ---------------------------------------------------------------------------

interface PoleSlot {
  kind: 'real' | 'pair';
  re: number;
  im: number;
}

/** Validate conjugate symmetry and decompose desired poles into real slots and conjugate pairs. */
function groupPoles(poles: readonly ComplexPoint[], name: string): PoleSlot[] {
  const used = new Array<boolean>(poles.length).fill(false);
  const slots: PoleSlot[] = [];

  for (let i = 0; i < poles.length; i++) {
    if (used[i]) continue;
    const p = poles[i];
    if (Math.abs(p.im) <= 1e-12 * Math.max(1, Math.abs(p.re))) {
      used[i] = true;
      slots.push({ kind: 'real', re: p.re, im: 0 });
      continue;
    }
    // Find matching complex conjugate.
    let match = -1;
    const tol = 1e-8 * Math.max(1, cAbs(p));
    for (let j = i + 1; j < poles.length; j++) {
      if (used[j]) continue;
      if (Math.abs(poles[j].re - p.re) <= tol && Math.abs(poles[j].im + p.im) <= tol) {
        match = j;
        break;
      }
    }
    if (match < 0) {
      throw new RangeError(
        `${name}: complex poles must appear in conjugate pairs (unmatched pole ${p.re} + ${p.im}i)`
      );
    }
    used[i] = true;
    used[match] = true;
    slots.push({ kind: 'pair', re: 0.5 * (p.re + poles[match].re), im: Math.abs(p.im) });
  }

  return slots;
}

/** Maximum multiplicity of any desired pole. */
function maxPoleMultiplicity(poles: readonly ComplexPoint[]): number {
  let maxMult = 0;
  for (let i = 0; i < poles.length; i++) {
    const p = poles[i];
    const tol = 1e-9 * Math.max(1, cAbs(p));
    let count = 0;
    for (let j = 0; j < poles.length; j++) {
      if (Math.abs(poles[j].re - p.re) <= tol && Math.abs(poles[j].im - p.im) <= tol) {
        count++;
      }
    }
    if (count > maxMult) maxMult = count;
  }
  return maxMult;
}

/** Evaluate matrix polynomial `p(A) = sum c_k A^(n-k)` via Horner's method. */
function evalMatrixPoly(A: number[][], coeffs: readonly number[]): number[][] {
  const n = A.length;
  let acc = scaleMat(eyeMat(n), coeffs[0]);
  for (let i = 1; i < coeffs.length; i++) {
    acc = addMat(mulMat(acc, A, n), scaleMat(eyeMat(n), coeffs[i]));
  }
  return acc;
}

/** Ackermann's formula for SISO systems (`m === 1`), exact even for repeated poles. */
function ackermannSiso(A: number[][], B: number[][], poles: readonly ComplexPoint[]): number[][] {
  const n = A.length;
  const C = ctrbRaw(A, B);
  let Cinv: number[][];
  try {
    Cinv = invertMatrix(C, 'placePoles');
  } catch {
    throw new RangeError('placePoles: SISO pair (A, B) is not controllable');
  }
  const poly = polyFromRootsReal(poles, 'placePoles');
  const pA = evalMatrixPoly(A, poly);
  // Last row of C^{-1} multiplied by p(A).
  const lastRow = [Cinv[n - 1]];
  return mulMat(lastRow, pA, n);
}

/** Dot product of two real vectors. */
function dotVec(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** Euclidean 2-norm of a real vector. */
function normVec(a: readonly number[]): number {
  return Math.sqrt(dotVec(a, a));
}

/** Complex inner product `<a, b> = a^H b`. */
function cDot(a: readonly ComplexPoint[], b: readonly ComplexPoint[]): ComplexPoint {
  let re = 0;
  let im = 0;
  for (let i = 0; i < a.length; i++) {
    const prod = ctrlCMul(cConj(a[i]), b[i]);
    re += prod.re;
    im += prod.im;
  }
  return { re, im };
}

/** Complex Euclidean norm `sqrt(a^H a)`. */
function cNorm(a: readonly ComplexPoint[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i].re * a[i].re + a[i].im * a[i].im;
  return Math.sqrt(s);
}

/** Phase-rotate complex vector `v = u + i w` so `u^T w = 0` and `||v|| = 1`. */
function alignComplexPair(v: readonly ComplexPoint[]): { u: number[]; w: number[] } {
  const n = v.length;
  const u0 = v.map((c) => c.re);
  const w0 = v.map((c) => c.im);
  const uu = dotVec(u0, u0);
  const ww = dotVec(w0, w0);
  const uw = dotVec(u0, w0);
  const theta = -0.5 * Math.atan2(2 * uw, uu - ww);
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  const u = new Array<number>(n);
  const w = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    u[i] = ct * u0[i] - st * w0[i];
    w[i] = st * u0[i] + ct * w0[i];
  }
  const scale = Math.hypot(normVec(u), normVec(w));
  if (scale > 0) {
    for (let i = 0; i < n; i++) {
      u[i] /= scale;
      w[i] /= scale;
    }
  }
  return { u, w };
}

/** Compute real orthonormal basis of `ker(U1^T (A - lambda I))` (`n x d`, columns are basis vectors). */
function realNullSpaceBasis(
  U1t: number[][],
  A: number[][],
  lambda: number,
  minDim: number
): number[][] {
  const n = A.length;
  const M = mulMat(U1t, subMat(A, scaleMat(eyeMat(n), lambda)), n);
  const { V, S } = matrixSvd(M, true);
  // V is n x n; columns corresponding to smallest singular values span the null space.
  const maxS = S.length > 0 ? S[0] : 0;
  const tol = Math.max(1, n) * 1e-12 * Math.max(1, maxS);
  const start = Math.min(n - minDim, S.filter((s) => s > tol).length);
  const dim = n - start;
  const basis = zerosMat(n, dim);
  for (let j = 0; j < dim; j++) {
    for (let i = 0; i < n; i++) {
      basis[i][j] = V[i][start + j];
    }
  }
  return basis;
}

/**
 * Compute complex orthonormal basis of `ker(U1^T (A - (alpha + i beta) I))` as an array
 * of complex column vectors (`r` vectors of length `n`).
 */
function complexNullSpaceBasis(
  U1t: number[][],
  A: number[][],
  alpha: number,
  beta: number,
  minDim: number
): ComplexPoint[][] {
  const n = A.length;
  const rows = U1t.length;
  const Mre = mulMat(U1t, subMat(A, scaleMat(eyeMat(n), alpha)), n);
  const Mim = scaleMat(U1t, beta);
  // Realified 2*rows x 2*n matrix: [[Mre, Mim], [-Mim, Mre]] [u; w] = 0
  const big = zerosMat(2 * rows, 2 * n);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < n; j++) {
      big[i][j] = Mre[i][j];
      big[i][n + j] = Mim[i][j];
      big[rows + i][j] = -Mim[i][j];
      big[rows + i][n + j] = Mre[i][j];
    }
  }
  const { V, S } = matrixSvd(big, true);
  const maxS = S.length > 0 ? S[0] : 0;
  const tol = Math.max(1, 2 * n) * 1e-12 * Math.max(1, maxS);
  const rankEst = S.filter((s) => s > tol).length;
  const start = Math.min(2 * n - 2 * minDim, rankEst);

  // Extract complex-orthonormal basis via complex Modified Gram-Schmidt.
  const basis: ComplexPoint[][] = [];
  for (let col = start; col < 2 * n; col++) {
    const vec: ComplexPoint[] = new Array(n);
    for (let i = 0; i < n; i++) {
      vec[i] = { re: V[i][col], im: V[n + i][col] };
    }
    for (const prev of basis) {
      const proj = cDot(prev, vec);
      for (let i = 0; i < n; i++) {
        const sub = ctrlCMul(proj, prev[i]);
        vec[i] = { re: vec[i].re - sub.re, im: vec[i].im - sub.im };
      }
    }
    const nrm = cNorm(vec);
    if (nrm > 1e-10) {
      for (let i = 0; i < n; i++) {
        vec[i] = { re: vec[i].re / nrm, im: vec[i].im / nrm };
      }
      basis.push(vec);
    }
  }
  return basis;
}

/** Log absolute determinant of an `n x n` matrix via QR decomposition. */
function logAbsDet(X: number[][]): number {
  const { R } = matrixQr(X, 'reduced');
  let sum = 0;
  for (let i = 0; i < R.length; i++) {
    const d = Math.abs(R[i][i]);
    if (d <= 1e-300) return Number.NEGATIVE_INFINITY;
    sum += Math.log(d);
  }
  return sum;
}

/** Compute an orthonormal basis of the orthogonal complement of `cols` (each length `n`). */
function orthoComplement(cols: readonly (readonly number[])[], n: number): number[][] {
  const k = cols.length;
  if (k === 0) return eyeMat(n);
  const M = zerosMat(n, k);
  for (let j = 0; j < k; j++) {
    for (let i = 0; i < n; i++) M[i][j] = cols[j][i];
  }
  const { Q } = matrixQr(M, 'full');
  // Return columns k..n-1 as an array of length-(n-k) vectors.
  const out: number[][] = [];
  for (let j = k; j < n; j++) {
    const v = new Array<number>(n);
    for (let i = 0; i < n; i++) v[i] = Q[i][j];
    out.push(v);
  }
  return out;
}

/** Build real block-diagonal eigenvalue matrix `Lambda` matching `slots`. */
function buildBlockLambda(slots: readonly PoleSlot[], n: number): number[][] {
  const L = zerosMat(n, n);
  let col = 0;
  for (const slot of slots) {
    if (slot.kind === 'real') {
      L[col][col] = slot.re;
      col += 1;
    } else {
      L[col][col] = slot.re;
      L[col][col + 1] = slot.im;
      L[col + 1][col] = -slot.im;
      L[col + 1][col + 1] = slot.re;
      col += 2;
    }
  }
  return L;
}

/**
 * Compute state-feedback gain matrix `K` placing the eigenvalues of `A - B K` at `poles`,
 * matching `scipy.signal.place_poles(A, B, poles, method='YT', rtol=1e-3, maxiter=30)`.
 *
 * Implements both `'YT'` (Yang-Tits) and `'KNV0'` (Kautsky-Nichols-Van Dooren) robust
 * eigenstructure assignment for general MIMO systems, with Ackermann's formula for
 * repeated-pole SISO systems.
 *
 * @param AInput - State matrix `A` (`n x n`)
 * @param BInput - Input matrix `B` (`n x m`)
 * @param polesInput - Array of `n` desired closed-loop poles (complex poles in conjugate pairs)
 * @param opts - Optional `{ method?: 'YT' | 'KNV0', rtol?: number, maxiter?: number }`
 * @returns Pole-placement result ({@link PlacePolesResult}): `{ gainMatrix, computedPoles, requestedPoles, X, rtol, nbIter }`
 *
 * @example
 * placePoles([[0, 1], [-2, -3]], [[0], [1]], [-4, -5]);
 */
export function placePoles(
  AInput: ControlMatrixInput,
  BInput: ControlMatrixInput,
  polesInput: readonly ControlComplexInput[],
  opts: PlacePolesOptions = {}
): PlacePolesResult {
  const A = toFiniteMatrix(AInput, 'placePoles');
  const B = toFiniteMatrix(BInput, 'placePoles');
  const n = assertSquareMat(A, 'placePoles');
  if (n === 0) throw new RangeError('placePoles: A must not be empty');
  if (B.length !== n || B[0].length === 0) {
    throw new RangeError(`placePoles: B must have ${n} rows and at least 1 column`);
  }
  if (!Array.isArray(polesInput) || polesInput.length !== n) {
    throw new RangeError(`placePoles: poles must be an array of length ${n}`);
  }

  const method = opts.method ?? 'YT';
  if (method !== 'YT' && method !== 'KNV0') {
    throw new RangeError(`placePoles: method must be 'YT' or 'KNV0', got '${String(method)}'`);
  }
  const rtol = opts.rtol ?? 1e-3;
  if (!(rtol >= 0 && Number.isFinite(rtol))) {
    throw new RangeError(`placePoles: rtol must be a non-negative finite number, got ${rtol}`);
  }
  const maxiter = opts.maxiter ?? 30;
  if (!Number.isInteger(maxiter) || maxiter < 1) {
    throw new RangeError(`placePoles: maxiter must be a positive integer, got ${maxiter}`);
  }

  const requestedPoles = polesInput.map((p) => toComplexPoint(p, 'placePoles'));
  const slots = groupPoles(requestedPoles, 'placePoles');
  const m = B[0].length;
  const rankB = matrixRankTol(B);
  if (rankB === 0) {
    throw new RangeError('placePoles: B has rank 0; poles cannot be placed');
  }

  const maxMult = maxPoleMultiplicity(requestedPoles);
  if (maxMult > rankB) {
    if (m === 1) {
      // SISO repeated poles: Ackermann handles arbitrary multiplicity cleanly.
      const K = ackermannSiso(A, B, requestedPoles);
      const computedPoles = matrixEigvals(subMat(A, mulMat(B, K, n)));
      return {
        gainMatrix: K,
        computedPoles,
        requestedPoles,
        X: eyeMat(n),
        rtol: 0,
        nbIter: 1,
      };
    }
    throw new RangeError(
      `placePoles: pole multiplicity (${maxMult}) cannot exceed rank(B) (${rankB})`
    );
  }

  // Column-compress B via SVD: B = BFull * Vr^T where BFull is n x rankB of full column rank.
  const { U: Ub, S: Sb, V: Vb } = matrixSvd(B, false);
  const BFull = zerosMat(n, rankB);
  const Vr = zerosMat(m, rankB);
  for (let j = 0; j < rankB; j++) {
    for (let i = 0; i < n; i++) BFull[i][j] = Ub[i][j] * Sb[j];
    for (let i = 0; i < m; i++) Vr[i][j] = Vb[i][j];
  }

  // Full QR of BFull = [U0, U1] * [Z; 0].
  const { Q, R } = matrixQr(BFull, 'full');
  const U0 = Q.map((row) => row.slice(0, rankB));
  const U0t = transposeMat(U0, rankB);
  const Z = R.slice(0, rankB).map((row) => row.slice(0, rankB));
  const Lambda = buildBlockLambda(slots, n);

  // Full-actuation fast path (rankB === n): X = I directly.
  if (rankB === n) {
    const Kr = solveMatrixSystem(Z, mulMat(U0t, subMat(A, Lambda), n), 'placePoles');
    const K = mulMat(Vr, Kr, n);
    const computedPoles = matrixEigvals(subMat(A, mulMat(B, K, n)));
    return {
      gainMatrix: K,
      computedPoles,
      requestedPoles,
      X: eyeMat(n),
      rtol: 0,
      nbIter: 1,
    };
  }

  // Check controllability of (A, B) before null-space sweeps.
  const Cmat = ctrbRaw(A, BFull);
  if (matrixRankTol(Cmat) < n) {
    throw new RangeError('placePoles: pair (A, B) is not controllable');
  }

  const U1 = Q.map((row) => row.slice(rankB));
  const U1t = transposeMat(U1, n - rankB);

  // Precompute admissible eigenvector subspaces S_k for each pole slot.
  type SubspaceEntry =
    | { kind: 'real'; colIdx: number; basis: number[][] }
    | { kind: 'pair'; colIdx: number; basis: ComplexPoint[][] };

  const subspaces: SubspaceEntry[] = [];
  let cursor = 0;
  for (const slot of slots) {
    if (slot.kind === 'real') {
      subspaces.push({
        kind: 'real',
        colIdx: cursor,
        basis: realNullSpaceBasis(U1t, A, slot.re, rankB),
      });
      cursor += 1;
    } else {
      subspaces.push({
        kind: 'pair',
        colIdx: cursor,
        basis: complexNullSpaceBasis(U1t, A, slot.re, slot.im, rankB),
      });
      cursor += 2;
    }
  }

  // Greedy linearly-independent initialization of X columns.
  const xCols: number[][] = [];
  for (const sub of subspaces) {
    const perp = orthoComplement(xCols, n);
    if (sub.kind === 'real') {
      const dim = sub.basis[0].length;
      let bestCol: number[] = [];
      let bestScore = -1;
      for (let b = 0; b < dim; b++) {
        const cand = sub.basis.map((row) => row[b]);
        let score = 0;
        for (const q of perp) {
          const d = dotVec(q, cand);
          score += d * d;
        }
        if (score > bestScore) {
          bestScore = score;
          bestCol = cand;
        }
      }
      // Also project perp[0] onto basis for maximum immediate independence.
      if (perp.length > 0) {
        const coeffs = new Array<number>(dim).fill(0);
        for (let b = 0; b < dim; b++) {
          let acc = 0;
          for (let i = 0; i < n; i++) acc += sub.basis[i][b] * perp[0][i];
          coeffs[b] = acc;
        }
        const proj = new Array<number>(n).fill(0);
        for (let b = 0; b < dim; b++) {
          for (let i = 0; i < n; i++) proj[i] += sub.basis[i][b] * coeffs[b];
        }
        const nrm = normVec(proj);
        if (nrm > 1e-10) {
          bestCol = proj.map((v) => v / nrm);
        }
      }
      xCols.push(bestCol);
    } else {
      const dim = sub.basis.length;
      let bestVec = sub.basis[0];
      let bestScore = -1;
      for (let b = 0; b < dim; b++) {
        const { u, w } = alignComplexPair(sub.basis[b]);
        // Score = 2D projected area onto span(perp).
        let u2 = 0;
        let w2 = 0;
        let uw = 0;
        for (const q of perp) {
          const du = dotVec(q, u);
          const dw = dotVec(q, w);
          u2 += du * du;
          w2 += dw * dw;
          uw += du * dw;
        }
        const area2 = Math.max(0, u2 * w2 - uw * uw);
        if (area2 > bestScore) {
          bestScore = area2;
          bestVec = sub.basis[b];
        }
      }
      const { u, w } = alignComplexPair(bestVec);
      xCols.push(u, w);
    }
  }

  const colsToMat = (cols: readonly number[][]): number[][] => {
    const out = zerosMat(n, n);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) out[i][j] = cols[j][i];
    }
    return out;
  };

  let X = colsToMat(xCols);
  let prevLogDet = logAbsDet(X);
  let achievedRtol = 0;
  let nbIter = 1;

  // Iterative conditioning sweeps (KNV0 / YT) when rankB > 1.
  if (rankB > 1) {
    for (let iter = 1; iter <= maxiter; iter++) {
      nbIter = iter;
      for (const sub of subspaces) {
        if (sub.kind === 'real') {
          const others = xCols.filter((_, idx) => idx !== sub.colIdx);
          const perp = orthoComplement(others, n);
          if (perp.length === 0) continue;
          const y = perp[0];
          const dim = sub.basis[0].length;
          const proj = new Array<number>(n).fill(0);
          for (let b = 0; b < dim; b++) {
            let c = 0;
            for (let i = 0; i < n; i++) c += sub.basis[i][b] * y[i];
            for (let i = 0; i < n; i++) proj[i] += sub.basis[i][b] * c;
          }
          const nrm = normVec(proj);
          if (nrm > 1e-12) {
            xCols[sub.colIdx] = proj.map((v) => v / nrm);
          }
        } else {
          const others = xCols.filter((_, idx) => idx !== sub.colIdx && idx !== sub.colIdx + 1);
          const perp = orthoComplement(others, n);
          if (perp.length < 2) continue;
          const y0 = perp[0];
          const y1 = perp[1];
          const dim = sub.basis.length;

          // Build candidate complex vector maximizing projection onto span(y0, y1).
          let vBest: ComplexPoint[];
          if (method === 'YT') {
            // Form 2 x (2*dim) real projection matrix for [Re(c_b), Im(c_b)] onto [y0, y1]
            // and pick the principal right singular vector for maximal 2D volume.
            const P = zerosMat(2, 2 * dim);
            for (let b = 0; b < dim; b++) {
              const cb = sub.basis[b];
              let r0 = 0;
              let i0 = 0;
              let r1 = 0;
              let i1 = 0;
              for (let i = 0; i < n; i++) {
                r0 += y0[i] * cb[i].re;
                i0 += y0[i] * cb[i].im;
                r1 += y1[i] * cb[i].re;
                i1 += y1[i] * cb[i].im;
              }
              P[0][2 * b] = r0;
              P[0][2 * b + 1] = -i0;
              P[1][2 * b] = r1;
              P[1][2 * b + 1] = -i1;
            }
            const { V: Vp } = matrixSvd(P, false);
            vBest = Array.from({ length: n }, () => ({ re: 0, im: 0 }));
            for (let b = 0; b < dim; b++) {
              const zr = Vp[2 * b][0];
              const zi = Vp[2 * b + 1][0];
              const cb = sub.basis[b];
              for (let i = 0; i < n; i++) {
                vBest[i] = {
                  re: vBest[i].re + cb[i].re * zr - cb[i].im * zi,
                  im: vBest[i].im + cb[i].re * zi + cb[i].im * zr,
                };
              }
            }
          } else {
            // KNV0: project complex vector y = y0 + i y1 onto complex subspace S_k.
            const yComplex: ComplexPoint[] = y0.map((v, i) => ({ re: v, im: y1[i] }));
            vBest = Array.from({ length: n }, () => ({ re: 0, im: 0 }));
            for (let b = 0; b < dim; b++) {
              const cb = sub.basis[b];
              const coef = cDot(cb, yComplex);
              for (let i = 0; i < n; i++) {
                const term = ctrlCMul(cb[i], coef);
                vBest[i] = { re: vBest[i].re + term.re, im: vBest[i].im + term.im };
              }
            }
          }

          if (cNorm(vBest) > 1e-12) {
            const { u, w } = alignComplexPair(vBest);
            xCols[sub.colIdx] = u;
            xCols[sub.colIdx + 1] = w;
          }
        }
      }

      X = colsToMat(xCols);
      const curLogDet = logAbsDet(X);
      if (Number.isFinite(curLogDet) && Number.isFinite(prevLogDet)) {
        const rel = Math.abs(Math.expm1(curLogDet - prevLogDet));
        achievedRtol = rel;
        prevLogDet = curLogDet;
        if (rel < rtol) break;
      } else {
        prevLogDet = curLogDet;
      }
    }
  }

  // Fallback to Ackermann if SISO X ended up ill-conditioned (e.g., pole coincides with an open-loop pole).
  let K: number[][];
  try {
    const Xinv = invertMatrix(X, 'placePoles');
    const AXminusXL = subMat(mulMat(A, X, n), mulMat(X, Lambda, n));
    const M = mulMat(U0t, mulMat(AXminusXL, Xinv, n), n);
    const Kr = solveMatrixSystem(Z, M, 'placePoles');
    K = mulMat(Vr, Kr, n);
  } catch {
    if (m === 1) {
      K = ackermannSiso(A, B, requestedPoles);
      X = eyeMat(n);
    } else {
      throw new RangeError('placePoles: failed to construct an invertible eigenvector basis X');
    }
  }

  const computedPoles = matrixEigvals(subMat(A, mulMat(B, K, n)));
  return {
    gainMatrix: K,
    computedPoles,
    requestedPoles,
    X,
    rtol: achievedRtol,
    nbIter,
  };
}

/**
 * SciPy-named alias of {@link placePoles} (`scipy.signal.place_poles`).
 *
 * @param AInput - State matrix `A` (`n x n`)
 * @param BInput - Input matrix `B` (`n x m`)
 * @param polesInput - Array of `n` desired closed-loop poles
 * @param opts - Optional `{ method?, rtol?, maxiter? }`
 * @returns Pole-placement result ({@link PlacePolesResult})
 */
export const place_poles = placePoles;

/**
 * Place closed-loop poles via state feedback `u = -K x`, returning the gain matrix `K`,
 * matching MATLAB `place(A, B, p)` (also accepts `place(sys, p)`).
 *
 * @param aOrSys - State matrix `A` (`n x n`) or LTI system model
 * @param bOrPoles - Input matrix `B` (`n x m`) or desired poles array (when first arg is a model)
 * @param maybePoles - Desired poles array when passing `(A, B, poles)`
 * @returns State-feedback gain matrix `K` (`m x n`) such that `eig(A - B K) = poles`
 *
 * @example
 * place([[0, 1], [-2, -3]], [[0], [1]], [-4, -5]); // => [[18, 6]]
 */
export function place(
  aOrSys: ControlMatrixInput | LtiModelInput,
  bOrPoles: ControlMatrixInput | readonly ControlComplexInput[],
  maybePoles?: readonly ControlComplexInput[]
): number[][] {
  if (maybePoles === undefined) {
    const sys = requireDelayFree(
      toLtiModel(aOrSys as LtiModelInput, 'any', 'place'),
      'place'
    ).toSs();
    return placePoles(sys.A, sys.B, bOrPoles as readonly ControlComplexInput[]).gainMatrix;
  }
  return placePoles(aOrSys as ControlMatrixInput, bOrPoles as ControlMatrixInput, maybePoles)
    .gainMatrix;
}

/**
 * Mathematica-compatible state-feedback pole-placement gains (`StateFeedbackGains[sys, poles]`
 * or `StateFeedbackGains[A, B, poles]`).
 *
 * @param sysOrA - LTI model or state matrix `A`
 * @param polesOrB - Desired poles (when passing a model) or input matrix `B`
 * @param maybePoles - Desired poles when passing `(A, B, poles)`
 * @returns State-feedback gain matrix `K` (`m x n`) such that `eig(A - B K) = poles`
 */
export function stateFeedbackGains(
  sysOrA: LtiModelInput | ControlMatrixInput,
  polesOrB: readonly ControlComplexInput[] | ControlMatrixInput,
  maybePoles?: readonly ControlComplexInput[]
): number[][] {
  return place(sysOrA, polesOrB, maybePoles);
}

// ---------------------------------------------------------------------------
// Steady-state Kalman estimator (continuous & discrete)
// ---------------------------------------------------------------------------

/**
 * Design a steady-state continuous- or discrete-time Kalman state estimator,
 * matching Mathematica `KalmanEstimator` and MATLAB `kalman(sys, Q, R, N?)`.
 *
 * Supports two call signatures:
 * - `kalmanEstimator(sys, Q, R, N?, G?)` — full LTI model with optional process-noise matrix `G`
 *   (defaults to `I_n`) and cross-covariance `N` (defaults to `0`).
 * - `kalmanEstimator(A, C, Q, R, dt?)` — autonomous state-space form (`B = 0`, `D = 0`, `G = I_n`).
 *
 * Returns `{ estimator, L, P, M?, poles }` where `estimator` is a {@link StateSpaceModel}
 * taking `[u; y]` and outputting `[yhat; xhat]`, `L` is the Kalman observer/predictor gain,
 * `P` is the steady-state error covariance, and `poles = eig(A - L C)`.
 *
 * @param sysOrA - LTI model / state-space record, or state matrix `A`
 * @param qOrC - Process noise covariance `Q`, or output matrix `C`
 * @param rOrQ - Measurement noise covariance `R`, or process noise covariance `Q`
 * @param nOrR - Optional cross-covariance `N`, or measurement noise covariance `R`
 * @param gOrDt - Optional process noise input matrix `G` (model form) or sample period `dt` (matrix form)
 * @returns Steady-state Kalman estimator result ({@link KalmanEstimatorResult})
 *
 * @example
 * const sys = ss([[0, 1], [-2, -3]], [[0], [1]], [[1, 0]], [[0]]);
 * const { estimator, L, P, poles } = kalmanEstimator(sys, [[1, 0], [0, 1]], [[0.5]]);
 */
export function kalmanEstimator(
  sysOrA: LtiModelInput | ControlMatrixInput,
  qOrC: WeightMatrixInput | ControlMatrixInput,
  rOrQ: WeightMatrixInput,
  nOrR?: WeightMatrixInput,
  gOrDt?: ControlMatrixInput | number
): KalmanEstimatorResult {
  let sys: StateSpaceModel;
  let Q: number[][];
  let R: number[][];
  let N: number[][] | undefined;
  let G: number[][] | undefined;

  if (isLtiModel(sysOrA) || isPlainStateSpaceObj(sysOrA)) {
    sys = requireDelayFree(
      toLtiModel(sysOrA as LtiModelInput, 'any', 'kalmanEstimator'),
      'kalmanEstimator'
    ).toSs();
    Q = toWeightMatrix(qOrC as WeightMatrixInput, 'kalmanEstimator');
    R = toWeightMatrix(rOrQ, 'kalmanEstimator');
    N = nOrR !== undefined ? toWeightMatrix(nOrR, 'kalmanEstimator') : undefined;
    if (gOrDt !== undefined) {
      if (typeof gOrDt === 'number') {
        throw new TypeError('kalmanEstimator: G must be a 2D matrix');
      }
      G = toFiniteMatrix(gOrDt, 'kalmanEstimator');
    }
  } else {
    if (nOrR === undefined) {
      throw new TypeError('kalmanEstimator: expected (sys, Q, R, N?, G?) or (A, C, Q, R, dt?)');
    }
    const A = toFiniteMatrix(sysOrA as ControlMatrixInput, 'kalmanEstimator');
    const C = toFiniteMatrix(qOrC as ControlMatrixInput, 'kalmanEstimator');
    const nStates = assertSquareMat(A, 'kalmanEstimator');
    const dtVal = typeof gOrDt === 'number' ? gOrDt : 0;
    sys = new StateSpaceModel(A, zerosMat(nStates, 1), C, zerosMat(C.length, 1), dtVal);
    Q = toWeightMatrix(rOrQ, 'kalmanEstimator');
    R = toWeightMatrix(nOrR, 'kalmanEstimator');
  }

  const n = sys.states;
  const m = sys.inputs;
  const p = sys.outputs;
  if (n === 0) throw new RangeError('kalmanEstimator: state dimension n must be > 0');
  if (p === 0) throw new RangeError('kalmanEstimator: output dimension p must be > 0');

  const Gmat = G ?? eyeMat(n);
  if (Gmat.length !== n || Gmat[0].length === 0) {
    throw new RangeError(`kalmanEstimator: G must have ${n} rows`);
  }
  const qw = Gmat[0].length;
  if (assertSquareMat(Q, 'kalmanEstimator') !== qw) {
    throw new RangeError(`kalmanEstimator: Q must be ${qw} x ${qw} matching G columns`);
  }
  assertPositiveDefinite(R, 'kalmanEstimator', 'R');
  if (R.length !== p) {
    throw new RangeError(`kalmanEstimator: R must be ${p} x ${p} matching outputs`);
  }

  const Gt = transposeMat(Gmat, qw);
  const Qbar = symmetrizeMat(mulMat(mulMat(Gmat, Q, qw), Gt, n));
  const Sbar =
    N !== undefined
      ? (() => {
          if (N.length !== qw || N[0].length !== p) {
            throw new RangeError(`kalmanEstimator: N must be ${qw} x ${p}`);
          }
          return mulMat(Gmat, N, p);
        })()
      : zerosMat(n, p);

  const Ct = transposeMat(sys.C, n);
  const Rinv = invertMatrix(R, 'kalmanEstimator');

  let Abar = sys.A;
  let Qeff = Qbar;
  if (N !== undefined) {
    const SbarRinv = mulMat(Sbar, Rinv, p);
    Abar = subMat(sys.A, mulMat(SbarRinv, sys.C, n));
    Qeff = symmetrizeMat(subMat(Qbar, mulMat(SbarRinv, transposeMat(Sbar, p), n)));
  }

  let P: number[][];
  let L: number[][];
  let M: number[][] | undefined;

  if (sys.isContinuous) {
    P = care(transposeMat(Abar, n), Ct, Qeff, R) as number[][];
    const PCtPlusS = addMat(mulMat(P, Ct, p), Sbar);
    L = mulMat(PCtPlusS, Rinv, p);
  } else {
    P = dare(transposeMat(Abar, n), Ct, Qeff, R) as number[][];
    const CP = mulMat(sys.C, P, n);
    const SInnov = addMat(mulMat(CP, Ct, p), R);
    const SInnovInv = invertMatrix(SInnov, 'kalmanEstimator');
    const PCt = mulMat(P, Ct, p);
    M = mulMat(PCt, SInnovInv, p);
    L = mulMat(addMat(mulMat(sys.A, PCt, p), Sbar), SInnovInv, p);
  }

  const AEst = subMat(sys.A, mulMat(L, sys.C, n));
  const BMinusLD = subMat(sys.B, mulMat(L, sys.D, m));
  const BEst = hcatMat(BMinusLD, L);
  const CEst = vcatMat(sys.C, eyeMat(n));
  const DEst = vcatMat(hcatMat(cloneMat(sys.D), zerosMat(p, p)), zerosMat(n, m + p));

  const estimator = new StateSpaceModel(AEst, BEst, CEst, DEst, {
    dt: sys.dt,
    inputName: [...sys.inputName, ...sys.outputName],
    outputName: [
      ...sys.outputName.map((nm) => `${nm}_hat`),
      ...sys.stateName.map((nm) => `${nm}_hat`),
    ],
    stateName: sys.stateName.map((nm) => `${nm}_hat`),
  });
  const poles = matrixEigvals(AEst);

  return M !== undefined ? { estimator, L, P, M, poles } : { estimator, L, P, poles };
}
