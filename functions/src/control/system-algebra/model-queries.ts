/**
 * Structural queries and decompositions with Mathematica names: controllability and
 * observability tests, output controllability, and state-space decompositions.
 *
 * @packageDocumentation
 */

import { jordanDecomposition } from '@danielsimonjr/mathts-matrix';
import {
  blockDiagMat,
  cloneMat,
  frobeniusNorm,
  invertMatrix,
  matrixRankTol,
  mulMat,
  toFiniteMatrix,
  transposeMat,
} from '../linalg-helpers.js';
import { type LtiModelInput, StateSpaceModel } from '../models.js';
import type { ControlMatrixInput } from '../types.js';
import { splitInvariantSubspace } from '../system-kernels/equations.js';
import { rebuildStateSpace, toStateSpaceModel } from '../system-kernels/model-access.js';
import { controllabilityStaircase } from '../system-kernels/structure.js';
import { modalreal } from '../state-realizations/block-schur.js';
import {
  MINREAL_TOLERANCE,
  balreal,
  controllablePart,
  minimalRealization,
  transposeRealization,
} from '../state-realizations/reduction.js';
import { outputControllabilityRows } from './block-operations.js';

/** Result of the state-space decompositions. */
export interface ModelDecomposition {
  /** Transformation: `x = P z`, so the new system is `(P^+ A P, P^+ B, C P, D)`. */
  P: number[][];
  /** Transformed (sub)system. */
  sys: StateSpaceModel;
}

/** Result of {@link internallyBalancedDecomposition}. */
export interface BalancedDecomposition extends ModelDecomposition {
  /** Hankel singular values. */
  singularValues: number[];
}

const DEFAULT_TOL = 1e-12;

function checkTol(tol: number, name: string): number {
  if (typeof tol !== 'number' || !(tol >= 0) || tol >= 1) {
    throw new RangeError(`${name}: tol must be in [0, 1), got ${String(tol)}`);
  }
  return tol;
}

/**
 * Whether every state is controllable (Mathematica `ControllableModelQ`).
 *
 * @param sys - LTI model; a transfer function is tested in its state-space realization
 * @param tol - Relative rank tolerance (default `1e-12`)
 * @returns `true` when the system is controllable
 *
 * @example
 * controllableModelQ(ss([[1, 0], [0, 2]], [[1], [0]], [[1, 1]], [[0]])); // => false
 */
export function controllableModelQ(sys: LtiModelInput, tol = DEFAULT_TOL): boolean {
  const g = toStateSpaceModel(sys, 'controllableModelQ');
  checkTol(tol, 'controllableModelQ');
  return g.states === 0 || controllabilityStaircase(g.A, g.B, tol).nc === g.states;
}

/**
 * Whether every state is observable (Mathematica `ObservableModelQ`).
 *
 * @param sys - LTI model; a transfer function is tested in its state-space realization
 * @param tol - Relative rank tolerance (default `1e-12`)
 * @returns `true` when the system is observable
 *
 * @example
 * observableModelQ(ss([[1, 0], [0, 2]], [[1], [1]], [[1, 0]], [[0]])); // => false
 */
export function observableModelQ(sys: LtiModelInput, tol = DEFAULT_TOL): boolean {
  const g = toStateSpaceModel(sys, 'observableModelQ');
  checkTol(tol, 'observableModelQ');
  if (g.states === 0) return true;
  return (
    controllabilityStaircase(transposeMat(g.A), transposeMat(g.C, g.states), tol).nc === g.states
  );
}

/**
 * Output controllability matrix `[C B, C A B, ..., C A^(n-1) B, D]` (Mathematica
 * `OutputControllabilityMatrix`).
 *
 * @param sys - LTI model
 * @returns Matrix with one row per output and `m (n + 1)` columns
 *
 * @example
 * outputControllabilityMatrix(ss([[0, 1], [0, 0]], [[0], [1]], [[1, 0]], [[0]])); // => [[0, 1, 0]]
 */
export function outputControllabilityMatrix(sys: LtiModelInput): number[][] {
  return outputControllabilityRows(toStateSpaceModel(sys, 'outputControllabilityMatrix'));
}

/**
 * Whether the outputs can be steered to any value (Mathematica `OutputControllableModelQ`):
 * the output controllability matrix has full row rank.
 *
 * @param sys - LTI model
 * @param tol - Relative rank tolerance (default `1e-12`)
 * @returns `true` when the system is output controllable
 *
 * @example
 * outputControllableModelQ(ss([[0, 1], [0, 0]], [[0], [1]], [[1, 0]], [[0]])); // => true
 */
export function outputControllableModelQ(sys: LtiModelInput, tol = DEFAULT_TOL): boolean {
  const g = toStateSpaceModel(sys, 'outputControllableModelQ');
  checkTol(tol, 'outputControllableModelQ');
  const M = outputControllabilityRows(g);
  return matrixRankTol(M, tol * frobeniusNorm(M)) === g.outputs;
}

function subspaceModel(
  g: StateSpaceModel,
  part: { A: number[][]; B: number[][]; C: number[][]; D: number[][] }
): StateSpaceModel {
  return rebuildStateSpace(part, g);
}

/**
 * Controllable subsystem and its orthonormal basis (Mathematica `ControllableDecomposition`).
 *
 * @param sys - LTI model
 * @param tol - Relative rank tolerance
 * @returns `{ P, sys }` with orthonormal columns in `P` that span the controllable subspace
 *
 * @example
 * controllableDecomposition(ss([[1, 0], [0, 2]], [[1], [0]], [[1, 1]], [[0]])).sys.states; // => 1
 */
export function controllableDecomposition(
  sys: LtiModelInput,
  tol = DEFAULT_TOL
): ModelDecomposition {
  const g = toStateSpaceModel(sys, 'controllableDecomposition');
  const part = controllablePart(g, checkTol(tol, 'controllableDecomposition'));
  return { P: part.basis, sys: subspaceModel(g, part.sys) };
}

/**
 * Observable subsystem and its orthonormal basis (Mathematica `ObservableDecomposition`).
 *
 * @param sys - LTI model
 * @param tol - Relative rank tolerance
 * @returns `{ P, sys }`; the columns of `P` span the orthogonal complement of the
 *   unobservable subspace
 *
 * @example
 * observableDecomposition(ss([[1, 0], [0, 2]], [[1], [1]], [[1, 0]], [[0]])).sys.states; // => 1
 */
export function observableDecomposition(sys: LtiModelInput, tol = DEFAULT_TOL): ModelDecomposition {
  const g = toStateSpaceModel(sys, 'observableDecomposition');
  const part = controllablePart(transposeRealization(g), checkTol(tol, 'observableDecomposition'));
  return { P: part.basis, sys: subspaceModel(g, transposeRealization(part.sys)) };
}

/**
 * Minimal state-space realization of any LTI model (Mathematica `MinimalStateSpaceModel`);
 * see {@link minreal}.
 *
 * @param sys - LTI model
 * @param tol - Relative tolerance of the reduction
 * @returns Controllable and observable state-space model with the same transfer matrix
 *
 * @example
 * minimalStateSpaceModel(tf([1, 1], [1, 3, 2])).states; // => 1
 */
export function minimalStateSpaceModel(
  sys: LtiModelInput,
  tol: number = MINREAL_TOLERANCE
): StateSpaceModel {
  const g = toStateSpaceModel(sys, 'minimalStateSpaceModel');
  return subspaceModel(g, minimalRealization(g, checkTol(tol, 'minimalStateSpaceModel')));
}

/**
 * Internally balanced realization (Mathematica `InternallyBalancedDecomposition`); see
 * {@link balreal}.
 *
 * @param sys - Stable minimal LTI model
 * @returns `{ P, sys, singularValues }`; both Gramians of `sys` equal
 *   `diag(singularValues)`
 *
 * @example
 * internallyBalancedDecomposition(tf([1], [1, 3, 2])).singularValues.length; // => 2
 */
export function internallyBalancedDecomposition(sys: LtiModelInput): BalancedDecomposition {
  const r = balreal(sys);
  return {
    P: r.Ti,
    sys: toStateSpaceModel(r.sys, 'internallyBalancedDecomposition'),
    singularValues: r.g,
  };
}

/**
 * Jordan (modal) form of a state-space model (Mathematica `JordanModelDecomposition`).
 *
 * Real eigenvalues give Jordan blocks. Simple complex pairs `sigma +/- j omega` give the real
 * blocks `[sigma omega; -omega sigma]`, so the model stays real.
 *
 * @param sys - LTI model
 * @returns `{ P, sys }` with `sys.A = P^-1 A P`
 * @throws RangeError when a complex pair is repeated and defective
 *
 * @example
 * jordanModelDecomposition(ss([[0, 1], [-2, -3]], [[0], [1]], [[1, 0]], [[0]])).sys.A;
 * // => diag(-2, -1)
 */
export function jordanModelDecomposition(sys: LtiModelInput): ModelDecomposition {
  const name = 'jordanModelDecomposition';
  const g = toStateSpaceModel(sys, name);
  const n = g.states;
  if (n === 0) return { P: [], sys: g };
  const scale = Math.max(1, frobeniusNorm(g.A));
  // A defective real eigenvalue splits into a pair with imaginary parts of order eps^(1/3).
  const split = splitInvariantSubspace(g.A, (z) => Math.abs(z.im) <= 1e-5 * scale, name);
  const { n1 } = split;
  const real = n1 > 0 ? jordanDecomposition(split.A1) : { P: [], J: [] };
  let P2: number[][] = [];
  let J2: number[][] = [];
  if (n1 < n) {
    const m = modalreal({
      A: split.A2,
      B: split.A2.map(() => [1]),
      C: [split.A2.map(() => 1)],
      D: [[0]],
    });
    if (m.blks.some((b) => b > 2)) {
      throw new RangeError(`${name}: repeated complex eigenvalues are not supported`);
    }
    P2 = m.TR;
    J2 = m.sys.A;
  }
  const inner = n1 === 0 ? P2 : n1 === n ? real.P : blockDiagMat(real.P, P2);
  const J = n1 === 0 ? J2 : n1 === n ? real.J : blockDiagMat(real.J, J2);
  const P = mulMat(split.T, inner);
  const Pi = invertMatrix(P, name);
  return {
    P,
    sys: rebuildStateSpace({ A: cloneMat(J), B: mulMat(Pi, g.B), C: mulMat(g.C, P), D: g.D }, g),
  };
}

/** Linear part of `stateSpaceTransform`: `x = P z`, equations premultiplied by `Q` (default `P^-1`). */
export function linearStateTransform(
  sys: LtiModelInput,
  P0: ControlMatrixInput,
  name: string
): StateSpaceModel {
  const g = toStateSpaceModel(sys, name);
  const P = toFiniteMatrix(P0, name);
  if (P.length !== g.states || P[0]?.length !== g.states) {
    throw new RangeError(`${name}: the transformation must be ${g.states} x ${g.states}`);
  }
  let Pi: number[][];
  try {
    Pi = invertMatrix(P, name);
  } catch {
    throw new RangeError(`${name}: the transformation must be invertible`);
  }
  return rebuildStateSpace(
    { A: mulMat(mulMat(Pi, g.A), P), B: mulMat(Pi, g.B), C: mulMat(g.C, P), D: g.D },
    g
  );
}
