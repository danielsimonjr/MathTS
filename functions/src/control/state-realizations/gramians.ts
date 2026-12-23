/**
 * Gramians, square-root Lyapunov factors, Hankel singular values and steady-state
 * covariance of LTI systems.
 *
 * @packageDocumentation
 */

import {
  addMat,
  assertSquareMat,
  invertMatrix,
  matrixEigvals,
  matrixSingularValues,
  mulMat,
  symmetrizeMat,
  toFiniteMatrix,
  transposeMat,
  cAbs,
  frobeniusNorm,
  zerosMat,
} from '../linalg-helpers.js';
import { type LtiModelInput, absorbed, isLtiModel } from '../models.js';
import type { ControlMatrixInput, NormalizedStateSpace } from '../types.js';
import {
  isStableMatrix,
  lyapunovFactorFor,
  solveLyapunovFor,
  splitInvariantSubspace,
} from '../system-kernels/equations.js';
import { channelDelays, toStateSpaceModel } from '../system-kernels/model-access.js';

/** Gramian selector of {@link gram}: solution `'c'`/`'o'`, or its square-root factor `'cf'`/`'of'`. */
export type GramianType = 'c' | 'o' | 'cf' | 'of';

/** Result of {@link covar}. */
export interface CovarianceResult {
  /** Output covariance `C Q C^T + D W D^T` (`Infinity` entries when continuous noise passes through `D`). */
  P: number[][];
  /** State covariance `Q`. */
  Q: number[][];
}

function squareRootLyapunov(
  A0: ControlMatrixInput,
  B0: ControlMatrixInput,
  E0: ControlMatrixInput | undefined,
  dt: number,
  name: string
): number[][] {
  let A = toFiniteMatrix(A0, name);
  let B = toFiniteMatrix(B0, name);
  const n = assertSquareMat(A, name);
  if (B.length !== n) throw new RangeError(`${name}: B must have ${n} rows, got ${B.length}`);
  if (n === 0) return [];
  if (B[0].length === 0) return zerosMat(n, n);
  if (E0 !== undefined) {
    const E = toFiniteMatrix(E0, name);
    if (assertSquareMat(E, name) !== n) throw new RangeError(`${name}: E must be ${n} x ${n}`);
    const Ei = invertMatrix(E, `${name}: E`);
    A = mulMat(Ei, A);
    B = mulMat(Ei, B);
  }
  return lyapunovFactorFor(A, B, dt, name);
}

/**
 * Square-root solution of the continuous Lyapunov equation (MATLAB `lyapchol`).
 *
 * Returns the upper-triangular `R` with a non-negative diagonal such that `X = R^T R`
 * solves `A X + X A^T + B B^T = 0`, or `A X E^T + E X A^T + B B^T = 0` when `E` is
 * given. `X` is never formed (Hammarling's method), so tiny eigenvalues of `X` keep
 * their relative accuracy. `A` (or `E^-1 A`) must be stable.
 *
 * @param A - State matrix (`n x n`)
 * @param B - Input factor (`n x m`)
 * @param E - Optional nonsingular descriptor matrix (`n x n`)
 * @returns Upper-triangular factor `R`
 *
 * @example
 * lyapchol([[-0.5]], [[2]]); // => [[2]]  (X = 4)
 */
export function lyapchol(
  A: ControlMatrixInput,
  B: ControlMatrixInput,
  E?: ControlMatrixInput
): number[][] {
  return squareRootLyapunov(A, B, E, 0, 'lyapchol');
}

/**
 * Square-root solution of the discrete Lyapunov equation (MATLAB `dlyapchol`).
 *
 * Returns the upper-triangular `R` with a non-negative diagonal such that `X = R^T R`
 * solves `A X A^T - X + B B^T = 0`, or `A X A^T - E X E^T + B B^T = 0` when `E` is given.
 *
 * @param A - State matrix (`n x n`), spectral radius below one
 * @param B - Input factor (`n x m`)
 * @param E - Optional nonsingular descriptor matrix (`n x n`)
 * @returns Upper-triangular factor `R`
 *
 * @example
 * dlyapchol([[0.6]], [[0.8]]); // => [[1]]  (X = 1)
 */
export function dlyapchol(
  A: ControlMatrixInput,
  B: ControlMatrixInput,
  E?: ControlMatrixInput
): number[][] {
  return squareRootLyapunov(A, B, E, 1, 'dlyapchol');
}

/** Upper factors `Rc`, `Ro` of the controllability and observability Gramians (`W = R^T R`). */
export function gramianFactors(
  sys: NormalizedStateSpace,
  dt: number,
  name: string
): { Rc: number[][]; Ro: number[][] } {
  return {
    Rc: lyapunovFactorFor(sys.A, sys.B, dt, name),
    Ro: lyapunovFactorFor(transposeMat(sys.A), transposeMat(sys.C, sys.A.length), dt, name),
  };
}

/**
 * Controllability or observability Gramian (MATLAB `gram`).
 *
 * Continuous time: `A W + W A^T + B B^T = 0` (`'c'`) and `A^T W + W A + C^T C = 0` (`'o'`).
 * Discrete time: `A W A^T - W + B B^T = 0` and `A^T W A - W + C^T C = 0`.
 * `'cf'` and `'of'` return the upper-triangular factor `R` with `W = R^T R`.
 * The system must be stable.
 *
 * @param sys - LTI model or state-space record
 * @param type - `'c'` (controllability), `'o'` (observability), `'cf'` or `'of'` (factors)
 * @returns Gramian, or its factor (`n x n`)
 *
 * @example
 * gram(ss([[-1]], [[2]], [[1]], [[0]]), 'c'); // => [[2]]
 */
export function gram(sys: LtiModelInput, type: GramianType): number[][] {
  if (type !== 'c' && type !== 'o' && type !== 'cf' && type !== 'of') {
    throw new RangeError(`gram: type must be 'c', 'o', 'cf' or 'of', got '${String(type)}'`);
  }
  const model = toStateSpaceModel(sys, 'gram');
  if (!isStableMatrix(model.A, model.dt)) {
    throw new RangeError('gram: the system must be stable');
  }
  const n = model.states;
  const ctrl = type === 'c' || type === 'cf';
  const A = ctrl ? model.A : transposeMat(model.A);
  const F = ctrl ? model.B : transposeMat(model.C, n);
  if (type === 'cf' || type === 'of') return lyapunovFactorFor(A, F, model.dt, 'gram');
  return solveLyapunovFor(A, mulMat(F, transposeMat(F)), model.dt);
}

/** Hankel singular values of a stable realization, largest first. */
export function stableHankelValues(sys: NormalizedStateSpace, dt: number, name: string): number[] {
  if (sys.A.length === 0) return [];
  const { Rc, Ro } = gramianFactors(sys, dt, name);
  return matrixSingularValues(mulMat(Ro, transposeMat(Rc)));
}

/** Split off the stable part of a realization (stable states first after the transformation). */
export function stablePart(
  sys: NormalizedStateSpace,
  dt: number,
  name: string
): { stable: NormalizedStateSpace; unstable: NormalizedStateSpace } {
  const n = sys.A.length;
  const p = sys.D.length;
  const m = p > 0 ? sys.D[0].length : 0;
  const inside = (z: { re: number; im: number }): boolean => (dt === 0 ? z.re < 0 : cAbs(z) < 1);
  const split = splitInvariantSubspace(sys.A, inside, name);
  const B = mulMat(split.Ti, sys.B, m);
  const C = mulMat(sys.C, split.T, n);
  const n1 = split.n1;
  return {
    stable: {
      A: split.A1,
      B: B.slice(0, n1),
      C: C.map((r) => r.slice(0, n1)),
      D: sys.D,
    },
    unstable: {
      A: split.A2,
      B: B.slice(n1),
      C: C.map((r) => r.slice(n1)),
      D: zerosMat(p, m),
    },
  };
}

/**
 * Hankel singular values of an LTI system (MATLAB `hsvd`), largest first.
 *
 * Each unstable mode counts as `Infinity`; the finite values belong to the stable
 * part. They are the singular values of `Ro Rc^T` with square-root Gramian factors,
 * so small values keep their accuracy.
 *
 * @param sys - LTI model or state-space record
 * @returns Hankel singular values (`states` entries)
 *
 * @example
 * hsvd(ss([[-1]], [[2]], [[1]], [[0]])); // => [1]
 */
export function hsvd(sys: LtiModelInput): number[] {
  const model = toStateSpaceModel(sys, 'hsvd');
  const { stable, unstable } = stablePart(model, model.dt, 'hsvd');
  return [
    ...new Array<number>(unstable.A.length).fill(Number.POSITIVE_INFINITY),
    ...stableHankelValues(stable, model.dt, 'hsvd'),
  ];
}

/** Coerce a scalar or square matrix intensity to `m x m` and check symmetry and definiteness. */
export function toIntensityMatrix(
  W: number | ControlMatrixInput,
  m: number,
  name: string,
  label: string
): number[][] {
  let M: number[][];
  if (typeof W === 'number') {
    if (!Number.isFinite(W)) throw new RangeError(`${name}: ${label} must be finite, got ${W}`);
    M = zerosMat(m, m);
    for (let i = 0; i < m; i++) M[i][i] = W;
  } else {
    M = toFiniteMatrix(W, name);
  }
  if (M.length !== m || (m > 0 && M[0].length !== m)) {
    throw new RangeError(`${name}: ${label} must be ${m} x ${m}`);
  }
  const scale = frobeniusNorm(M);
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < i; j++) {
      if (Math.abs(M[i][j] - M[j][i]) > 1e-10 * scale) {
        throw new RangeError(`${name}: ${label} must be symmetric`);
      }
    }
  }
  const sym = symmetrizeMat(M);
  if (matrixEigvals(sym).some((z) => z.re < -1e-10 * scale)) {
    throw new RangeError(`${name}: ${label} must be positive semidefinite`);
  }
  return sym;
}

/**
 * Steady-state output and state covariance for white-noise input (MATLAB `covar`).
 *
 * The input has intensity `W` (continuous, `E[u(t) u(s)^T] = W delta(t - s)`) or
 * covariance `W` (discrete). In continuous time, an output with direct noise
 * feedthrough has infinite variance, so its entries of `P` are infinite.
 *
 * @param sys - Stable LTI model or state-space record
 * @param W - Noise intensity: `m x m` matrix, or a scalar for `W * I`
 * @returns `{ P, Q }`: output covariance and state covariance
 *
 * @example
 * covar(ss([[-1]], [[1]], [[2]], [[0]]), 1); // => { P: [[2]], Q: [[0.5]] }
 */
export function covar(sys: LtiModelInput, W: number | ControlMatrixInput): CovarianceResult {
  const given = toStateSpaceModel(sys, 'covar');
  const tau = channelDelays(given).flat();
  // A common delay shifts all outputs together; other delays decorrelate the channels.
  const model = tau.some((d) => d !== tau[0]) ? absorbed(given, 'covar') : given;
  const m = model.inputs;
  const w = toIntensityMatrix(W, m, 'covar', 'W');
  if (!isStableMatrix(model.A, model.dt)) {
    throw new RangeError('covar: the system must be stable');
  }
  const n = model.states;
  const p = model.outputs;
  const Q =
    n === 0
      ? []
      : solveLyapunovFor(model.A, mulMat(mulMat(model.B, w), transposeMat(model.B, m)), model.dt);
  const states = n === 0 ? zerosMat(p, p) : mulMat(mulMat(model.C, Q), transposeMat(model.C, n));
  const direct = mulMat(mulMat(model.D, w), transposeMat(model.D, m));
  if (model.dt > 0) return { P: symmetrizeMat(addMat(states, direct)), Q };
  const P = states.map((row, i) =>
    row.map((v, j) => {
      const d = direct[i][j];
      return d === 0 ? v : d > 0 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    })
  );
  return { P, Q };
}

/** Controllability Gramian of a system (Mathematica `ControllabilityGramian[ssm]`); see {@link gram}. */
export function controllabilityGramian(sys: LtiModelInput): number[][] {
  return gram(sys, 'c');
}

/** Observability Gramian of a system (Mathematica `ObservabilityGramian[ssm]`); see {@link gram}. */
export function observabilityGramian(sys: LtiModelInput): number[][] {
  return gram(sys, 'o');
}

/** `true` when the value is an LTI model or a plain `{ A, B, C, D }` record. */
export function isModelLike(value: unknown): value is LtiModelInput {
  return (
    isLtiModel(value) ||
    (typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      'A' in value &&
      'B' in value &&
      'C' in value &&
      'D' in value)
  );
}
