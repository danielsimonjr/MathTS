/**
 * Generalized algebraic Riccati solvers with gains and closed-loop eigenvalues:
 * `icare`, `idare`, `gcare`, `gdare`.
 *
 * @packageDocumentation
 */

import {
  addMat,
  assertSquareMat,
  frobeniusNorm,
  invertMatrix,
  matrixEigvals,
  matrixQr,
  mulMat,
  solveMatrixSystem,
  subMat,
  symmetrizeMat,
  toFiniteMatrix,
  transposeMat,
  zerosMat,
  eyeMat,
  cAbs,
} from '../linalg-helpers.js';
import type { ComplexPoint, ControlMatrixInput } from '../types.js';
import {
  type RiccatiProblem,
  orderedRealSchur,
  sliceMat,
  solveGeneralizedCare,
  solveGeneralizedDare,
} from '../system-kernels/equations.js';
import { toWeightMatrix, type WeightMatrixInput } from '../design.js';

/** Result of {@link icare} and {@link idare}. */
export interface RiccatiResult {
  /** Stabilizing solution (`n x n`, symmetric). */
  X: number[][];
  /** State-feedback gain (`m x n`), `u = -K x`. */
  K: number[][];
  /** Closed-loop (generalized) eigenvalues. */
  L: ComplexPoint[];
}

/** Result of {@link gcare} and {@link gdare}. */
export interface PencilRiccatiResult {
  /** Stabilizing solution. */
  X: number[][];
  /** Closed-loop eigenvalues (stable eigenvalues of the pencil). */
  L: ComplexPoint[];
}

/** Validate and complete a Riccati problem: `R`, `S`, `E` default to `I`, `0`, `I`. */
export function riccatiProblem(
  A0: ControlMatrixInput,
  B0: ControlMatrixInput,
  Q0: WeightMatrixInput,
  R0: WeightMatrixInput | null | undefined,
  S0: ControlMatrixInput | null | undefined,
  E0: ControlMatrixInput | null | undefined,
  G0: ControlMatrixInput | null | undefined,
  name: string
): RiccatiProblem {
  const A = toFiniteMatrix(A0, name);
  const n = assertSquareMat(A, name);
  if (n === 0) throw new RangeError(`${name}: A must not be empty`);
  const B = toFiniteMatrix(B0, name);
  if (B.length !== n || B[0].length === 0) {
    throw new RangeError(`${name}: B must be ${n} x m with m > 0`);
  }
  const m = B[0].length;
  const square = (M: WeightMatrixInput, size: number, label: string): number[][] => {
    const v = toWeightMatrix(M, name);
    if (v.length !== size || v[0].length !== size) {
      throw new RangeError(`${name}: ${label} must be ${size} x ${size}`);
    }
    return v;
  };
  const symmetric = (M: WeightMatrixInput, size: number, label: string): number[][] => {
    const v = square(M, size, label);
    if (frobeniusNorm(subMat(v, transposeMat(v))) > 1e-8 * frobeniusNorm(v)) {
      throw new RangeError(`${name}: ${label} must be symmetric`);
    }
    return symmetrizeMat(v);
  };
  let S = zerosMat(n, m);
  if (S0 !== undefined && S0 !== null) {
    S = toFiniteMatrix(S0, name);
    if (S.length !== n || S[0].length !== m) throw new RangeError(`${name}: S must be ${n} x ${m}`);
  }
  return {
    A,
    B,
    Q: symmetric(Q0, n, 'Q'),
    R: R0 === undefined || R0 === null ? eyeMat(m) : symmetric(R0, m, 'R'),
    S,
    E: E0 === undefined || E0 === null ? eyeMat(n) : square(E0, n, 'E'),
    G: G0 === undefined || G0 === null ? undefined : symmetric(G0, n, 'G'),
  };
}

/**
 * Continuous-time algebraic Riccati equation with gain and closed-loop eigenvalues
 * (MATLAB `icare`; MATLAB `care` with outputs `[X, L, G]`).
 *
 * Solves `A^T X E + E^T X A + E^T X G X E - (E^T X B + S) R^-1 (B^T X E + S^T) + Q = 0`
 * for the stabilizing `X`, and returns `K = R^-1 (B^T X E + S^T)` with the eigenvalues
 * `L` of the pencil `(A + G X E - B K, E)`. Method: ordered Schur form of the Hamiltonian
 * with Newton refinement. Pass `null` for an argument to keep its default.
 *
 * @param A - State matrix (`n x n`)
 * @param B - Input matrix (`n x m`)
 * @param Q - Symmetric state weight (`n x n`)
 * @param R - Symmetric nonsingular input weight (default `I`)
 * @param S - Cross weight (`n x m`, default 0)
 * @param E - Nonsingular descriptor matrix (default `I`)
 * @param G - Symmetric quadratic term (default 0)
 * @returns `{ X, K, L }`
 *
 * @example
 * icare([[0, 1], [0, 0]], [[0], [1]], [[1, 0], [0, 1]], [[1]]).K; // => [[1, sqrt(3)]]
 */
export function icare(
  A: ControlMatrixInput,
  B: ControlMatrixInput,
  Q: WeightMatrixInput,
  R?: WeightMatrixInput | null,
  S?: ControlMatrixInput | null,
  E?: ControlMatrixInput | null,
  G?: ControlMatrixInput | null
): RiccatiResult {
  return solveGeneralizedCare(riccatiProblem(A, B, Q, R, S, E, G, 'icare'), 'icare');
}

/**
 * Discrete-time algebraic Riccati equation with gain and closed-loop eigenvalues
 * (MATLAB `idare`; MATLAB `dare` with outputs `[X, L, G]`).
 *
 * Solves `A^T X A - E^T X E - (A^T X B + S)(B^T X B + R)^-1 (B^T X A + S^T) + Q = 0` for the
 * stabilizing `X`, and returns `K = (B^T X B + R)^-1 (B^T X A + S^T)` with the eigenvalues
 * `L` of `(A - B K, E)`. A singular `A` is allowed. Pass `null` to keep a default.
 *
 * @param A - State matrix (`n x n`)
 * @param B - Input matrix (`n x m`)
 * @param Q - Symmetric state weight (`n x n`)
 * @param R - Symmetric input weight (default `I`)
 * @param S - Cross weight (`n x m`, default 0)
 * @param E - Nonsingular descriptor matrix (default `I`)
 * @returns `{ X, K, L }`
 *
 * @example
 * idare([[1]], [[1]], [[1]], [[1]]).X; // => [[(1 + sqrt(5)) / 2]]
 */
export function idare(
  A: ControlMatrixInput,
  B: ControlMatrixInput,
  Q: WeightMatrixInput,
  R?: WeightMatrixInput | null,
  S?: ControlMatrixInput | null,
  E?: ControlMatrixInput | null
): RiccatiResult {
  return solveGeneralizedDare(riccatiProblem(A, B, Q, R, S, E, null, 'idare'), 'idare');
}

interface CompressedPencil {
  H: number[][];
  J: number[][];
  E: number[][];
  n: number;
}

/** Check an extended pencil and remove its `m` algebraic rows and columns by a QR factorization. */
function compressPencil(
  H0: ControlMatrixInput,
  J0: ControlMatrixInput,
  n0: number | undefined,
  name: string
): CompressedPencil {
  const H = toFiniteMatrix(H0, name);
  const J = toFiniteMatrix(J0, name);
  const size = assertSquareMat(H, name);
  if (assertSquareMat(J, name) !== size) {
    throw new RangeError(`${name}: H and J must have the same size`);
  }
  const n = n0 ?? size / 2;
  if (!Number.isInteger(n) || n < 1 || 2 * n > size) {
    throw new RangeError(
      `${name}: the state dimension must satisfy 2 n <= ${size}, got ${String(n)}`
    );
  }
  const m = size - 2 * n;
  const E = sliceMat(J, 0, n, 0, n);
  if (m === 0) return { H, J, E, n };
  if (J.some((row) => row.slice(2 * n).some((v) => v !== 0))) {
    throw new RangeError(`${name}: the last ${m} columns of J must be zero`);
  }
  const { Q } = matrixQr(
    H.map((row) => row.slice(2 * n)),
    'full'
  );
  const Zt = transposeMat(Q).slice(m);
  return {
    H: mulMat(
      Zt,
      H.map((row) => row.slice(0, 2 * n))
    ),
    J: mulMat(
      Zt,
      J.map((row) => row.slice(0, 2 * n))
    ),
    E,
    n,
  };
}

function solvePencil(
  M: number[][],
  p: CompressedPencil,
  name: string
): { X: number[][]; T11: number[][] } {
  const { n } = p;
  const { U, T, n1 } = orderedRealSchur(M, (z) => z.re < 0);
  const margin = matrixEigvals(M).reduce((m, z) => Math.min(m, Math.abs(z.re) / (1 + cAbs(z))), 1);
  if (n1 !== n || margin < 1e-10) {
    throw new RangeError(`${name}: the pencil has eigenvalues on the stability boundary`);
  }
  const U1 = sliceMat(U, 0, n, 0, n);
  const U2 = sliceMat(U, n, 2 * n, 0, n);
  const EU1 = mulMat(p.E, U1);
  const X = transposeMat(solveMatrixSystem(transposeMat(EU1), transposeMat(U2), name));
  return { X: symmetrizeMat(X), T11: sliceMat(T, 0, n, 0, n) };
}

/**
 * Generalized continuous-time Riccati solver for a Hamiltonian pencil (MATLAB `gcare`).
 *
 * The pencil is `H - s J` with
 * `H = [A F S1; G -A^T -S2; S2^T S1^T R]` and `J = [E 0 0; 0 E^T 0; 0 0 0]`. The stable
 * deflating subspace `[x; lambda]` gives `lambda = X E x`.
 *
 * @param H - Hamiltonian matrix (`(2n + m) x (2n + m)`)
 * @param J - Descriptor part of the pencil
 * @param n - State dimension (default: half the pencil size, that is `m = 0`)
 * @returns `{ X, L }`
 *
 * @example
 * // xdot = -x + u, Q = R = 1
 * gcare([[-1, 0, 1], [-1, 1, 0], [0, 1, 1]], [[1, 0, 0], [0, 1, 0], [0, 0, 0]], 1).X;
 * // => [[sqrt(2) - 1]]
 */
export function gcare(
  H: ControlMatrixInput,
  J: ControlMatrixInput,
  n?: number
): PencilRiccatiResult {
  const p = compressPencil(H, J, n, 'gcare');
  let M: number[][];
  try {
    M = solveMatrixSystem(p.J, p.H, 'gcare');
  } catch {
    throw new RangeError('gcare: the pencil has infinite eigenvalues beyond its algebraic part');
  }
  const { X, T11 } = solvePencil(M, p, 'gcare');
  return { X, L: matrixEigvals(T11) };
}

/**
 * Generalized discrete-time Riccati solver for a symplectic pencil (MATLAB `gdare`).
 *
 * The pencil is `H - z J` with `H = [A F B; -Q E^T -S; S^T 0 R]` and
 * `J = [E 0 0; 0 A^T 0; 0 -B^T 0]`. The stable deflating subspace gives `lambda = X E x`.
 *
 * @param H - Left matrix of the pencil (`(2n + m) x (2n + m)`)
 * @param J - Right matrix of the pencil
 * @param n - State dimension (default: half the pencil size, that is `m = 0`)
 * @returns `{ X, L }`
 *
 * @example
 * gdare([[1, 0, 1], [-1, 1, 0], [0, 0, 1]], [[1, 0, 0], [0, 1, 0], [0, -1, 0]], 1).X;
 * // => [[(1 + sqrt(5)) / 2]]
 */
export function gdare(
  H: ControlMatrixInput,
  J: ControlMatrixInput,
  n?: number
): PencilRiccatiResult {
  const p = compressPencil(H, J, n, 'gdare');
  let M: number[][];
  try {
    // The Cayley map (z - 1)/(z + 1) sends the unit disk to the left half-plane.
    M = solveMatrixSystem(addMat(p.H, p.J), subMat(p.H, p.J), 'gdare');
  } catch {
    throw new RangeError('gdare: the pencil has eigenvalues on the unit circle');
  }
  const { X, T11 } = solvePencil(M, p, 'gdare');
  // The inverse Cayley transform of the stable block gives the closed-loop eigenvalues.
  const I = eyeMat(p.n);
  return {
    X,
    L: matrixEigvals(mulMat(invertMatrix(subMat(I, T11), 'gdare'), addMat(I, T11))),
  };
}
