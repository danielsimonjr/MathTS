import { mathTyped } from '@danielsimonjr/mathts-core';
import { matrixResult, matrixVector, type OutputMatrix } from '../../shared/vector-transform.js';
import type { VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { matMul as matmul } from '@danielsimonjr/mathts-matrix';

/**
 * Control-theory matrix equations — `dlyap`/`care`/`dare`.
 *
 * These solve the algebraic matrix equations that underlie LQR (linear-
 * quadratic regulator) and Kalman-filter design:
 *
 *   - {@link dlyap} — discrete Lyapunov equation `A X Aᵀ − X + Q = 0`, solved
 *     directly via the Kronecker-product linear system
 *     `(I − A⊗A) vec(X) = vec(Q)` (exact for the small `n` this targets;
 *     the codebase's `linsolve` does the O(n²)³ = O(n⁶) dense solve).
 *   - {@link care} — continuous algebraic Riccati equation
 *     `AᵀX + XA − X B R⁻¹ Bᵀ X + Q = 0`, solved via the **matrix sign
 *     function** applied to the Hamiltonian `H = [[A, −BR⁻¹Bᵀ], [−Q, −Aᵀ]]`.
 *     This needs no stabilizing initial gain that a Kleinman/Newton iteration
 *     would require (the natural starting point `X₀ = 0` is not stabilizing
 *     for e.g. the classic double-integrator `A = [[0,1],[0,0]]`, which is only
 *     marginally stable). The sign-function Newton iteration converges
 *     unconditionally (given the standard stabilizability/detectability
 *     assumptions) directly from `H` itself.
 *
 *     The classical alternative is the **Hamiltonian-eigenvector** construction
 *     (eigendecompose `H`, take the stable invariant subspace `U=[U₁;U₂]`,
 *     `X = U₂U₁⁻¹`). Since `matrix`'s `eig` gained complex eigenvectors
 *     (`vectorsIm`, 2026-07-16) that path IS now implementable — but it was
 *     prototyped and **measured against the sign function** (2026-07-18) and
 *     found strictly **less** accurate on every corpus case, with the gap
 *     widening on ill-conditioned Hamiltonians (near-uncontrollable /
 *     lightly-damped: Riccati residual ~1e-10..1e-13 for the eigenvector path
 *     vs ~1e-13..1e-14 for the sign function). Eigenvector-basis subspace
 *     extraction is the numerically inferior classical method (ill-conditioned
 *     eigenvectors near defectiveness), which is why LAPACK/scipy use ordered
 *     Schur, not eigenvectors. The self-contained sign-function method is
 *     therefore retained. (`funm`/`cosm`/`sinm` likewise use eigen*values*,
 *     not eigenvectors — see `complex-matrix-functions.ts`.)
 *   - {@link dare} — discrete algebraic Riccati equation
 *     `AᵀXA − X − AᵀXB(R + BᵀXB)⁻¹BᵀXA + Q = 0`, solved via the
 *     **structure-preserving doubling algorithm** (SDA), the discrete-time
 *     analogue of the sign-function method above: it iterates a triple
 *     `(Aₖ, Gₖ, Hₖ)` with quadratic convergence and, likewise, needs no
 *     stabilizing initial gain.
 *
 * All three return the (numerically symmetrized) stabilizing solution `X`.
 * Both `care`/`dare` require `R` invertible and `(A, B)` stabilizable — the
 * standard LQR well-posedness assumptions.
 *
 * @packageDocumentation
 */

import { linsolve } from '../../typed/numeric.js';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';

// ---------------------------------------------------------------------------
// Local dense-matrix helpers (kept self-contained; this module only needs
// multiply/transpose/add/inverse over plain number[][], not the full Matrix
// class surface).
// ---------------------------------------------------------------------------

function assertSquare(A: number[][], name: string): number {
  const n = A.length;
  if (n === 0) throw new Error(`${name}: empty matrix`);
  for (const row of A) {
    if (row.length !== n)
      throw notSquareError(`${name}: matrix must be square (got ${n}x${row.length})`);
  }
  return n;
}

function zeros(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, () => new Array(cols).fill(0));
}

function eye(n: number): number[][] {
  const I = zeros(n, n);
  for (let i = 0; i < n; i++) I[i][i] = 1;
  return I;
}

function transpose(A: number[][]): number[][] {
  const n = A.length;
  const m = A[0].length;
  const T = zeros(m, n);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) T[j][i] = A[i][j];
  return T;
}

function matadd(A: number[][], B: number[][], s = 1): number[][] {
  const n = A.length;
  const m = A[0].length;
  const C = zeros(n, m);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) C[i][j] = A[i][j] + s * B[i][j];
  return C;
}

function matScale(A: number[][], s: number): number[][] {
  return A.map((row) => row.map((v) => v * s));
}

type EquationInput = NativeMatrixInput<number[][]>;
/** Optional matrix operand; `null` and `[]` keep the default. */
type OptionalInput = EquationInput | null;

/** Store a matrix equation solution in the representation of its first matrix operand. */
function matrixEquation<Args extends (OptionalInput | undefined)[]>(
  name: string,
  signatures: readonly string[],
  solve: (...args: Args) => number[][]
) {
  const run = (...args: Args) => {
    const solution = solve(...args);
    const input = args.find(matrixVector);
    return input
      ? matrixResult(input, solution, [solution.length, solution[0]?.length ?? 0])
      : solution;
  };
  return mathTyped(name, Object.fromEntries(signatures.map((s) => [s, run]))) as <
    Values extends Args,
  >(
    ...args: Values
  ) => Extract<Values[number], VectorMatrix> extends never ? number[][] : OutputMatrix;
}

/** Rows of an optional operand; `undefined` for a missing, `null` or `[]` operand. */
function optionalRows(input: OptionalInput | undefined): number[][] | undefined {
  if (input === undefined || input === null) return undefined;
  const rows: number[][] = nativeMatrixRows(input);
  return rows.length === 0 || (rows.length === 1 && rows[0].length === 0) ? undefined : rows;
}

/**
 * Remove a cross weight `S` and a descriptor matrix `E` from a Riccati problem.
 *
 * The state `z = E x` turns the generalized equation into the standard one for
 * `(A E⁻¹, B, E⁻ᵀ Q E⁻¹, R)` with cross weight `E⁻ᵀ S` and the same solution `X`; the feedback
 * `u = v − R⁻¹ Sᵀ z` then removes the cross weight.
 */
function standardRiccati(
  name: string,
  A0: number[][],
  B: number[][],
  Q0: number[][],
  R: number[][],
  S0: number[][] | undefined,
  E: number[][] | undefined
): [number[][], number[][], number[][], number[][]] {
  const n = assertSquare(A0, name);
  if (B.length !== n) throw new Error(`${name}: B must have n rows (n = size of A)`);
  let [A, Q, S] = [A0, Q0, S0];
  if (S !== undefined && (S.length !== n || S.some((row) => row.length !== B[0].length))) {
    throw new RangeError(`${name}: S must be ${n} x ${B[0].length}`);
  }
  if (E !== undefined) {
    if (assertSquare(E, name) !== n) throw new RangeError(`${name}: E must be ${n} x ${n}`);
    const Ei = inv(E);
    const Eit = transpose(Ei);
    A = matmul(A, Ei);
    Q = matmul(matmul(Eit, Q), Ei);
    if (S !== undefined) S = matmul(Eit, S);
  }
  if (S !== undefined) {
    const RiSt = matmul(inv(R), transpose(S));
    A = matadd(A, matmul(B, RiSt), -1);
    Q = symmetrize(matadd(Q, matmul(S, RiSt), -1));
  }
  return [A, B, Q, R];
}

/** Dense inverse via `linsolve`, one identity column at a time. */
function inv(A: number[][]): number[][] {
  const n = A.length;
  const Inv = zeros(n, n);
  for (let j = 0; j < n; j++) {
    const e = new Array<number>(n).fill(0);
    e[j] = 1;
    const col = linsolve(A, e);
    for (let i = 0; i < n; i++) Inv[i][j] = col[i];
  }
  return Inv;
}

/** Matrix 1-norm (max absolute column sum) — used for sign-function scaling. */
function norm1(A: number[][]): number {
  const n = A.length;
  const m = A[0].length;
  let maxSum = 0;
  for (let j = 0; j < m; j++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += Math.abs(A[i][j]);
    maxSum = Math.max(maxSum, s);
  }
  return maxSum;
}

function symmetrize(X: number[][]): number[][] {
  return matScale(matadd(X, transpose(X)), 0.5);
}

function maxAbsDiff(A: number[][], B: number[][]): number {
  const n = A.length;
  const m = A[0].length;
  let d = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) d = Math.max(d, Math.abs(A[i][j] - B[i][j]));
  return d;
}

// ---------------------------------------------------------------------------
// dlyap — discrete Lyapunov equation via Kronecker product
// ---------------------------------------------------------------------------

/**
 * Build the row-major "Kronecker-like" operator matrix `L` (size `n²×n²`)
 * representing the linear map `X ↦ M X N` on `vec_row(X)` (row-major
 * vectorization, `vec_row(X)[i*n+j] = X[i][j]`):
 *
 *   `vec_row(M X N) = L · vec_row(X)`,  `L[i*n+j][p*n+q] = M[i][p] · N[q][j]`
 *
 * This is the standard Kronecker identity `vec_row(MXN) = (M ⊗ Nᵀ) vec_row(X)`
 * expressed directly via the map's action on each basis matrix, which
 * sidesteps column-major-vs-row-major convention mistakes.
 */
function sylvesterOperator(M: number[][], N: number[][]): number[][] {
  const n = M.length;
  const m = N.length;
  const L = zeros(n * m, n * m);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const row = i * m + j;
      for (let p = 0; p < n; p++) {
        const mip = M[i][p];
        if (mip === 0) continue;
        for (let q = 0; q < m; q++) {
          L[row][p * m + q] = mip * N[q][j];
        }
      }
    }
  }
  return L;
}

/**
 * Solve the discrete-time Lyapunov (Stein) equation `A X Aᵀ − X + Q = 0` for
 * `X`, given square `A` and `Q` of the same size.
 *
 * Builds the Kronecker-product linear system `(I − A⊗A) vec(X) = vec(Q)`
 * explicitly (practical for the `n ≲ 20` this targets — the system has
 * `n²` unknowns) and solves it with `linsolve`.
 *
 * `dlyap(A, B, C)` solves the Sylvester equation `A X B − X + C = 0` (`X` is `n x m`), and
 * `dlyap(A, Q, [], E)` solves the generalized equation `A X Aᵀ − E X Eᵀ + Q = 0`.
 *
 * @example
 * dlyap([[0.5, 0], [0, 0.5]], [[1, 0], [0, 1]]) // => (4/3) * I  (since 0.25x - x + 1 = 0)
 */
export const dlyap = /* @__PURE__ */ matrixEquation(
  'dlyap',
  ['any, any', 'any, any, any', 'any, any, any, any'],
  dlyapValue
);

function dlyapValue(
  AInput: EquationInput,
  QInput: EquationInput,
  CInput?: OptionalInput,
  EInput?: OptionalInput
): number[][] {
  const C = optionalRows(CInput);
  const E = optionalRows(EInput);
  const Q: number[][] = nativeMatrixRows(QInput);
  const A: number[][] = nativeMatrixRows(AInput);
  const n = assertSquare(A, 'dlyap');
  const m = assertSquare(Q, 'dlyap');
  if (C !== undefined) {
    if (E !== undefined) throw new RangeError('dlyap: give either C or E, not both');
    if (C.length !== n || C.some((row) => row.length !== m)) {
      throw new RangeError(`dlyap: C must be ${n} x ${m}`);
    }
    return solveSteinSystem(sylvesterOperator(A, Q), undefined, C);
  }
  if (Q.length !== n) throw new Error('dlyap: A and Q must have the same size');
  if (E !== undefined && assertSquare(E, 'dlyap') !== n) {
    throw new RangeError(`dlyap: E must be ${n} x ${n}`);
  }
  const right = E && sylvesterOperator(E, transpose(E));
  return symmetrize(solveSteinSystem(sylvesterOperator(A, transpose(A)), right, Q));
}

/** Solve `(R − L) vec(X) = vec(C)` for row-major operators; `R` defaults to the identity. */
function solveSteinSystem(L: number[][], R: number[][] | undefined, C: number[][]): number[][] {
  const m = C[0].length;
  const M = L.map((row, r) => row.map((v, c) => (R ? R[r][c] : r === c ? 1 : 0) - v));
  const x = linsolve(M, C.flat());
  return C.map((_, i) => x.slice(i * m, (i + 1) * m));
}

// ---------------------------------------------------------------------------
// care — continuous algebraic Riccati equation via matrix sign function
// ---------------------------------------------------------------------------

const RICCATI_MAX_ITER = 100;
const RICCATI_TOL = 1e-13;

/**
 * Solve the continuous-time algebraic Riccati equation (CARE)
 * `AᵀX + XA − X B R⁻¹ Bᵀ X + Q = 0` for the stabilizing symmetric `X`,
 * given `A` (n×n), `B` (n×m), `Q` (n×n, typically PSD), `R` (m×m, invertible).
 *
 * Method: Newton iteration for the **matrix sign function** of the
 * Hamiltonian `H = [[A, −BR⁻¹Bᵀ], [−Q, −Aᵀ]]` (2n×2n):
 *
 *   `Zₖ₊₁ = ½(cₖ Zₖ + cₖ⁻¹ Zₖ⁻¹)`,  `Z₀ = H`,  `cₖ = √(‖Zₖ⁻¹‖₁ / ‖Zₖ‖₁)`
 *
 * converging quadratically to `S = sign(H)`. The projector `P = ½(I − S)`
 * has range equal to `H`'s stable (Re λ < 0) invariant subspace; taking its
 * first `n` columns `U = [U₁; U₂]` (split at the `n`-th row) gives
 * `X = U₂ U₁⁻¹` (real arithmetic throughout — no complex eigenvectors
 * needed, unlike the classical Hamiltonian-eigenvector construction).
 *
 * `care(A, B, Q, R, S, E)` solves the generalized equation
 * `AᵀXE + EᵀXA − (EᵀXB + S) R⁻¹ (BᵀXE + Sᵀ) + Q = 0` with a cross weight `S` (n×m) and an
 * invertible descriptor matrix `E` (n×n); pass `[]` or `null` to keep `S = 0` or `E = I`.
 * `icare` also returns the gain and the closed-loop eigenvalues.
 *
 * @example
 * care([[0, 1], [0, 0]], [[0], [1]], [[1, 0], [0, 1]], [[1]])
 * // => [[sqrt(3), 1], [1, sqrt(3)]]  (pinned vs scipy.linalg.solve_continuous_are)
 */
export const care = /* @__PURE__ */ matrixEquation(
  'care',
  ['any, any, any, any', 'any, any, any, any, any', 'any, any, any, any, any, any'],
  careValue
);

function careValue(
  AInput: NativeMatrixInput<number[][]>,
  BInput: NativeMatrixInput<number[][]>,
  QInput: NativeMatrixInput<number[][]>,
  RInput: NativeMatrixInput<number[][]>,
  SInput?: OptionalInput,
  EInput?: OptionalInput
): number[][] {
  const R: number[][] = nativeMatrixRows(RInput);
  const Q: number[][] = nativeMatrixRows(QInput);
  const B: number[][] = nativeMatrixRows(BInput);
  const A: number[][] = nativeMatrixRows(AInput);
  const n = assertSquare(A, 'care');
  assertSquare(Q, 'care');
  if (Q.length !== n) throw new Error('care: A and Q must have the same size');
  if (B.length !== n) throw new Error('care: B must have n rows (n = size of A)');
  const m = B[0]?.length ?? 0;
  assertSquare(R, 'care');
  if (R.length !== m) throw new Error('care: R must be m x m (m = number of columns of B)');

  const cross = optionalRows(SInput);
  const E = optionalRows(EInput);
  if (cross !== undefined || E !== undefined) {
    const [As, Bs, Qs, Rs] = standardRiccati('care', A, B, Q, R, cross, E);
    // The solution of the reduced problem is the solution of the generalized one.
    return careValue(As, Bs, Qs, Rs);
  }

  const Rinv = inv(R);
  const G = matmul(matmul(B, Rinv), transpose(B)); // B R^-1 B^T, n x n
  const At = transpose(A);

  const n2 = 2 * n;
  let Z = zeros(n2, n2);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      Z[i][j] = A[i][j];
      Z[i][n + j] = -G[i][j];
      Z[n + i][j] = -Q[i][j];
      Z[n + i][n + j] = -At[i][j];
    }
  }

  for (let iter = 0; iter < RICCATI_MAX_ITER; iter++) {
    const Zinv = inv(Z);
    const c = Math.sqrt(norm1(Zinv) / norm1(Z));
    const Znew = matScale(matadd(matScale(Z, c), matScale(Zinv, 1 / c)), 0.5);
    const diff = maxAbsDiff(Znew, Z);
    Z = Znew;
    if (diff < RICCATI_TOL) break;
  }

  const S = Z;
  const P = matScale(matadd(eye(n2), S, -1), 0.5); // P = (I - S) / 2
  const U1 = zeros(n, n);
  const U2 = zeros(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      U1[i][j] = P[i][j];
      U2[i][j] = P[n + i][j];
    }
  }
  const X = matmul(U2, inv(U1));
  return symmetrize(X);
}

// ---------------------------------------------------------------------------
// dare — discrete algebraic Riccati equation via structure-preserving doubling
// ---------------------------------------------------------------------------

/**
 * Solve the discrete-time algebraic Riccati equation (DARE)
 * `AᵀXA − X − AᵀXB(R + BᵀXB)⁻¹BᵀXA + Q = 0` for the stabilizing symmetric
 * `X`, given `A` (n×n), `B` (n×m), `Q` (n×n, typically PSD), `R` (m×m,
 * invertible).
 *
 * Method: the **structure-preserving doubling algorithm** (SDA) — the
 * discrete-time analogue of the sign-function iteration used by {@link care}.
 * Starting from `A₀ = A`, `G₀ = B R⁻¹ Bᵀ`, `H₀ = Q`, it iterates
 *
 *   `Aₖ₊₁ = Aₖ(I + GₖHₖ)⁻¹Aₖ`
 *   `Gₖ₊₁ = Gₖ + Aₖ(I + GₖHₖ)⁻¹Gₖ Aₖᵀ`
 *   `Hₖ₊₁ = Hₖ + Aₖᵀ Hₖ(I + GₖHₖ)⁻¹Aₖ`
 *
 * with `Hₖ → X` quadratically. Like {@link care}'s sign-function method, this
 * needs no stabilizing initial gain (unlike a Kleinman/Newton iteration on
 * the DARE directly) — only the standard stabilizability/detectability
 * assumptions.
 *
 * `dare(A, B, Q, R, S, E)` solves the generalized equation
 * `AᵀXA − EᵀXE − (AᵀXB + S)(R + BᵀXB)⁻¹(BᵀXA + Sᵀ) + Q = 0` with a cross weight `S` (n×m) and
 * an invertible descriptor matrix `E` (n×n); pass `[]` or `null` to keep `S = 0` or `E = I`.
 * `idare` also returns the gain and the closed-loop eigenvalues.
 *
 * @example
 * dare([[1, 1], [0, 1]], [[0], [1]], [[1, 0], [0, 1]], [[1]])
 * // => [[2.94712297, 2.36920541], [2.36920541, 4.61313426]]
 * //    (pinned vs scipy.linalg.solve_discrete_are)
 */
export const dare = /* @__PURE__ */ matrixEquation(
  'dare',
  ['any, any, any, any', 'any, any, any, any, any', 'any, any, any, any, any, any'],
  dareValue
);

function dareValue(
  AInput: NativeMatrixInput<number[][]>,
  BInput: NativeMatrixInput<number[][]>,
  QInput: NativeMatrixInput<number[][]>,
  RInput: NativeMatrixInput<number[][]>,
  SInput?: OptionalInput,
  EInput?: OptionalInput
): number[][] {
  const R: number[][] = nativeMatrixRows(RInput);
  const Q: number[][] = nativeMatrixRows(QInput);
  const B: number[][] = nativeMatrixRows(BInput);
  const A: number[][] = nativeMatrixRows(AInput);
  const n = assertSquare(A, 'dare');
  assertSquare(Q, 'dare');
  if (Q.length !== n) throw new Error('dare: A and Q must have the same size');
  if (B.length !== n) throw new Error('dare: B must have n rows (n = size of A)');
  const m = B[0]?.length ?? 0;
  assertSquare(R, 'dare');
  if (R.length !== m) throw new Error('dare: R must be m x m (m = number of columns of B)');

  const cross = optionalRows(SInput);
  const E = optionalRows(EInput);
  if (cross !== undefined || E !== undefined) {
    const [As, Bs, Qs, Rs] = standardRiccati('dare', A, B, Q, R, cross, E);
    // The solution of the reduced problem is the solution of the generalized one.
    return dareValue(As, Bs, Qs, Rs);
  }

  const Rinv = inv(R);
  let Ak = A.map((row) => row.slice());
  let Gk = matmul(matmul(B, Rinv), transpose(B));
  let Hk = Q.map((row) => row.slice());

  for (let iter = 0; iter < RICCATI_MAX_ITER; iter++) {
    const I_GH_inv = inv(matadd(eye(n), matmul(Gk, Hk)));
    const AkT = transpose(Ak);
    const Ak_IGHinv = matmul(Ak, I_GH_inv);

    const Anew = matmul(Ak_IGHinv, Ak);
    const Gnew = matadd(Gk, matmul(matmul(Ak_IGHinv, Gk), AkT));
    const Hnew = matadd(Hk, matmul(matmul(AkT, matmul(Hk, I_GH_inv)), Ak));

    const diff = maxAbsDiff(Hnew, Hk);
    Ak = Anew;
    Gk = Gnew;
    Hk = Hnew;
    if (diff < RICCATI_TOL) break;
  }

  return symmetrize(Hk);
}
