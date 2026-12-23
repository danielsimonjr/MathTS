/**
 * Balancing, model-order reduction and minimal realizations.
 *
 * @packageDocumentation
 */

import {
  addMat,
  cAbs,
  ctrlCSub,
  eyeMat,
  invertMatrix,
  matrixSvd,
  mulMat,
  scaleMat,
  subMat,
  transposeMat,
  polyFromRootsReal,
  ctrlPolyScale,
  polyRootsReal,
  zerosMat,
} from '../linalg-helpers.js';
import {
  type LtiModel,
  type LtiModelInput,
  StateSpaceModel,
  TransferFunctionModel,
  ZerosPolesGainModel,
  toLtiModel,
} from '../models.js';
import { parallelSsRaw } from '../kernels-analysis.js';
import type { ComplexPoint, ControlMatrixInput, NormalizedStateSpace } from '../types.js';
import { isStableMatrix } from '../system-kernels/equations.js';
import {
  ioMetadata,
  rebuildStateSpace,
  toStateSpaceModel,
} from '../system-kernels/model-access.js';
import { controllabilityStaircase } from '../system-kernels/structure.js';
import { gramianFactors, stablePart } from './gramians.js';
import { abcdNormalize } from '../conversions.js';

/** Default tolerance of the rank decisions, `sqrt(eps)` as in MATLAB `minreal`. */
export const MINREAL_TOLERANCE = 1.4901161193847656e-8;

/** How reduction treats the discarded states: keep the DC gain, or drop them. */
export type StateEliminationMethod = 'matchdc' | 'truncate';

/** Options of {@link balred}. */
export interface BalredOptions {
  /** `'matchdc'` (default) preserves the DC gain; `'truncate'` drops the states. */
  method?: StateEliminationMethod;
}

/** Result of {@link balreal}. */
export interface BalancedRealizationResult {
  /** Balanced realization: both Gramians equal `diag(g)`. */
  sys: StateSpaceModel;
  /** Hankel singular values, largest first. */
  g: number[];
  /** Transformation `x_balanced = T x`. */
  T: number[][];
  /** Inverse of `T`. */
  Ti: number[][];
}

/** Eliminate the states listed in `drop` from a realization. */
export function eliminateStates(
  sys: NormalizedStateSpace,
  drop: ReadonlySet<number>,
  method: StateEliminationMethod,
  dt: number,
  name: string
): NormalizedStateSpace {
  const n = sys.A.length;
  const m = sys.D[0].length;
  const keep: number[] = [];
  const gone: number[] = [];
  for (let i = 0; i < n; i++) (drop.has(i) ? gone : keep).push(i);
  const pick = (M: number[][], r: number[], c: number[]): number[][] =>
    r.map((i) => c.map((j) => M[i][j]));
  const all = Array.from({ length: m }, (_, j) => j);
  const outs = Array.from({ length: sys.D.length }, (_, i) => i);
  const A11 = pick(sys.A, keep, keep);
  const B1 = pick(sys.B, keep, all);
  const C1 = pick(sys.C, outs, keep);
  if (method === 'truncate' || gone.length === 0) return { A: A11, B: B1, C: C1, D: sys.D };
  const A12 = pick(sys.A, keep, gone);
  const A21 = pick(sys.A, gone, keep);
  const A22 = pick(sys.A, gone, gone);
  const B2 = pick(sys.B, gone, all);
  const C2 = pick(sys.C, outs, gone);
  // Hold x2 at its steady state: 0 = A21 x1 + (A22 - lambda0 I) x2 + B2 u.
  const F = dt === 0 ? scaleMat(A22, -1) : subMat(eyeMat(gone.length), A22);
  let X: number[][];
  try {
    X = invertMatrix(F, name);
  } catch {
    throw new RangeError(
      `${name}: 'matchdc' needs eliminated states without a pole at DC; use 'truncate'`
    );
  }
  const XA = mulMat(X, A21, keep.length);
  const XB = mulMat(X, B2, m);
  return {
    A: keep.length === 0 ? [] : addMat(A11, mulMat(A12, XA, keep.length)),
    B: keep.length === 0 ? [] : addMat(B1, mulMat(A12, XB, m)),
    C: addMat(C1, mulMat(C2, XA, keep.length)),
    D: addMat(sys.D, mulMat(C2, XB, m)),
  };
}

function checkMethod(method: unknown, name: string): StateEliminationMethod {
  if (method !== 'matchdc' && method !== 'truncate') {
    throw new RangeError(
      `${name}: method must be 'matchdc' or 'truncate', got '${String(method)}'`
    );
  }
  return method;
}

/** Square-root balancing of a stable realization, keeping the states with `sigma > tol * sigma_1`. */
function balanceStable(
  sys: NormalizedStateSpace,
  dt: number,
  tol: number,
  name: string
): { sys: NormalizedStateSpace; g: number[]; T: number[][]; Ti: number[][] } {
  const { Rc, Ro } = gramianFactors(sys, dt, name);
  const { U, S, V } = matrixSvd(mulMat(Ro, transposeMat(Rc)), false);
  const k = S.filter((s) => s > tol * S[0]).length;
  const n = sys.A.length;
  const T = Array.from({ length: k }, (_, i) =>
    Array.from({ length: n }, (_2, j) => {
      let v = 0;
      for (let r = 0; r < n; r++) v += U[r][i] * Ro[r][j];
      return v / Math.sqrt(S[i]);
    })
  );
  const Ti = Array.from({ length: n }, (_, i) =>
    Array.from({ length: k }, (_2, j) => {
      let v = 0;
      for (let r = 0; r < n; r++) v += Rc[r][i] * V[r][j];
      return v / Math.sqrt(S[j]);
    })
  );
  return {
    sys: {
      A: mulMat(mulMat(T, sys.A), Ti),
      B: mulMat(T, sys.B),
      C: mulMat(sys.C, Ti),
      D: sys.D,
    },
    g: S.slice(0, k),
    T,
    Ti,
  };
}

/**
 * Gramian-balanced realization of a stable minimal system (MATLAB `balreal`).
 *
 * After `x_b = T x`, both Gramians equal `diag(g)`, where `g` holds the Hankel
 * singular values. The signs of the balanced states are not unique.
 *
 * @param sys - Stable LTI model or state-space record
 * @returns `{ sys, g, T, Ti }`
 *
 * @example
 * balreal(ss([[-1]], [[2]], [[1]], [[0]])).g; // => [1]
 */
export function balreal(sys: LtiModelInput): BalancedRealizationResult {
  const model = toStateSpaceModel(sys, 'balreal');
  if (!isStableMatrix(model.A, model.dt)) {
    throw new RangeError('balreal: the system must be stable; split it with stabsep first');
  }
  if (model.states === 0) return { sys: model.toSs(), g: [], T: [], Ti: [] };
  const res = balanceStable(model, model.dt, 1e-14, 'balreal');
  if (res.g.length < model.states) {
    throw new RangeError('balreal: the realization is not minimal; apply minreal first');
  }
  return { sys: rebuildStateSpace(res.sys, model), g: res.g, T: res.T, Ti: res.Ti };
}

/**
 * Balanced model-order reduction (MATLAB `balred`).
 *
 * Unstable modes are kept; the stable part is balanced and its states with the
 * smallest Hankel singular values are eliminated. `orders` counts all states.
 *
 * @param sys - LTI model or state-space record
 * @param orders - Target order, or a list of orders
 * @param options - `{ method: 'matchdc' | 'truncate' }`
 * @returns Reduced model, or one model per requested order
 *
 * @example
 * balred(sys, 2, { method: 'truncate' }).states; // => 2
 */
export function balred(
  sys: LtiModelInput,
  orders: number,
  options?: BalredOptions
): StateSpaceModel;
export function balred(
  sys: LtiModelInput,
  orders: readonly number[],
  options?: BalredOptions
): StateSpaceModel[];
/** Implementation of the `balred` overloads. */
export function balred(
  sys: LtiModelInput,
  orders: number | readonly number[],
  options: BalredOptions = {}
): StateSpaceModel | StateSpaceModel[] {
  const model = toStateSpaceModel(sys, 'balred');
  const method = checkMethod(options.method ?? 'matchdc', 'balred');
  const { stable, unstable } = stablePart(model, model.dt, 'balred');
  const nu = unstable.A.length;
  const balanced =
    stable.A.length === 0
      ? { sys: stable, g: [] }
      : balanceStable(stable, model.dt, 1e-14, 'balred');
  const reduce = (order: number): StateSpaceModel => {
    if (!Number.isInteger(order) || order < 0 || order > model.states) {
      throw new RangeError(
        `balred: order must be an integer in 0..${model.states}, got ${String(order)}`
      );
    }
    if (order < nu) {
      throw new RangeError(`balred: order ${order} is below the number of unstable modes (${nu})`);
    }
    const drop = new Set<number>();
    for (let i = order - nu; i < balanced.g.length; i++) drop.add(i);
    const small = eliminateStates(balanced.sys, drop, method, model.dt, 'balred');
    return rebuildStateSpace(nu === 0 ? small : parallelSsRaw(unstable, small), model);
  };
  return typeof orders === 'number' ? reduce(orders) : orders.map(reduce);
}

/**
 * Eliminate chosen states from a state-space model (MATLAB `modred`).
 *
 * `'matchdc'` (default) holds the eliminated states at steady state and keeps the
 * DC gain; `'truncate'` drops them.
 *
 * @param sys - LTI model or state-space record
 * @param elim - Zero-based indices of the states to remove
 * @param method - `'matchdc'` or `'truncate'`
 * @returns Reduced state-space model
 *
 * @example
 * modred(ss([[-1, 0], [0, -10]], [[1], [10]], [[1, 1]], [[0]]), [1]).D; // => [[1]]
 */
export function modred(
  sys: LtiModelInput,
  elim: readonly number[],
  method: StateEliminationMethod = 'matchdc'
): StateSpaceModel {
  const model = toStateSpaceModel(sys, 'modred');
  const kind = checkMethod(method, 'modred');
  if (!Array.isArray(elim)) throw new TypeError('modred: elim must be an array of state indices');
  for (const i of elim) {
    if (!Number.isInteger(i) || i < 0 || i >= model.states) {
      throw new RangeError(`modred: state index ${String(i)} out of range 0..${model.states - 1}`);
    }
  }
  const drop = new Set<number>(elim);
  const names = model.stateName.filter((_, i) => !drop.has(i));
  return rebuildStateSpace(eliminateStates(model, drop, kind, model.dt, 'modred'), model, {
    stateName: names,
  });
}

/** Result of {@link ctrbf} and {@link obsvf}. */
export interface StaircaseFormResult {
  /** Transformed state matrix `T A T^T`. */
  Abar: number[][];
  /** Transformed input matrix `T B`. */
  Bbar: number[][];
  /** Transformed output matrix `C T^T`. */
  Cbar: number[][];
  /** Orthogonal transformation. */
  T: number[][];
  /** States found at each step of the staircase; the sum is the controllable (observable) order. */
  k: number[];
}

function defaultStaircaseTolerance(n: number): number {
  return 10 * n * 2.220446049250313e-16;
}

function staircaseForm(
  A: ControlMatrixInput,
  B: ControlMatrixInput,
  C: ControlMatrixInput,
  tol: number | undefined,
  name: string
): StaircaseFormResult {
  const s = abcdNormalize(A, B, C, null);
  const n = s.A.length;
  if (tol !== undefined && !(typeof tol === 'number' && tol >= 0)) {
    throw new RangeError(`${name}: tol must be a non-negative number, got ${String(tol)}`);
  }
  const st = controllabilityStaircase(s.A, s.B, tol ?? defaultStaircaseTolerance(n));
  // Reverse the basis so that the controllable states come last.
  const T = transposeMat(st.Q).reverse();
  const Tt = transposeMat(T);
  return {
    Abar: mulMat(mulMat(T, s.A), Tt),
    Bbar: mulMat(T, s.B),
    Cbar: mulMat(s.C, Tt),
    T,
    k: st.steps,
  };
}

/**
 * Controllability staircase form (MATLAB `ctrbf`).
 *
 * `Abar = T A T^T = [Auc 0; A21 Ac]`, `Bbar = T B = [0; Bc]`, `Cbar = C T^T`, with
 * `(Ac, Bc)` controllable and `T` orthogonal.
 *
 * @param A - State matrix (`n x n`)
 * @param B - Input matrix (`n x m`)
 * @param C - Output matrix (`p x n`)
 * @param tol - Relative rank tolerance (default `10 n eps`)
 * @returns `{ Abar, Bbar, Cbar, T, k }`
 *
 * @example
 * ctrbf([[1, 1], [4, -2]], [[1, -1], [1, -1]], [[1, 0], [0, 1]]).k; // => [1]
 */
export function ctrbf(
  A: ControlMatrixInput,
  B: ControlMatrixInput,
  C: ControlMatrixInput,
  tol?: number
): StaircaseFormResult {
  return staircaseForm(A, B, C, tol, 'ctrbf');
}

/**
 * Observability staircase form (MATLAB `obsvf`).
 *
 * `Abar = T A T^T = [Ano A12; 0 Ao]`, `Cbar = C T^T = [0 Co]`, `Bbar = T B`, with
 * `(Co, Ao)` observable and `T` orthogonal.
 *
 * @param A - State matrix (`n x n`)
 * @param B - Input matrix (`n x m`)
 * @param C - Output matrix (`p x n`)
 * @param tol - Relative rank tolerance (default `10 n eps`)
 * @returns `{ Abar, Bbar, Cbar, T, k }`
 *
 * @example
 * obsvf([[1, 1], [4, -2]], [[1, -1], [1, -1]], [[1, 0], [0, 1]]).k; // => [2]
 */
export function obsvf(
  A: ControlMatrixInput,
  B: ControlMatrixInput,
  C: ControlMatrixInput,
  tol?: number
): StaircaseFormResult {
  const s = abcdNormalize(A, B, C, null);
  const n = s.A.length;
  const dual = staircaseForm(
    transposeMat(s.A),
    transposeMat(s.C, n),
    transposeMat(s.B, s.B[0].length),
    tol,
    'obsvf'
  );
  return {
    Abar: transposeMat(dual.Abar),
    Bbar: transposeMat(dual.Cbar, n),
    Cbar: transposeMat(dual.Bbar),
    T: dual.T,
    k: dual.k,
  };
}

/** Controllable part of a realization with the orthonormal basis that extracts it. */
export function controllablePart(
  sys: NormalizedStateSpace,
  tol: number
): { sys: NormalizedStateSpace; basis: number[][] } {
  const n = sys.A.length;
  const m = sys.D.length > 0 ? sys.D[0].length : 0;
  if (n === 0) return { sys, basis: [] };
  const st = controllabilityStaircase(sys.A, sys.B, tol);
  const V = st.Q.map((r) => r.slice(0, st.nc));
  const Vt = transposeMat(V, st.nc);
  return {
    sys: {
      A: st.nc === 0 ? [] : mulMat(mulMat(Vt, sys.A), V),
      B: st.nc === 0 ? [] : mulMat(Vt, sys.B, m),
      C: st.nc === 0 ? zerosMat(sys.D.length, 0) : mulMat(sys.C, V),
      D: sys.D,
    },
    basis: V,
  };
}

/** Dual realization `(A^T, C^T, B^T, D^T)`. */
export function transposeRealization(sys: NormalizedStateSpace): NormalizedStateSpace {
  const n = sys.A.length;
  const m = sys.D.length > 0 ? sys.D[0].length : 0;
  return {
    A: transposeMat(sys.A),
    B: n === 0 ? [] : transposeMat(sys.C, n),
    C: n === 0 ? zerosMat(m, 0) : transposeMat(sys.B, m),
    D: transposeMat(sys.D, m),
  };
}

/** Minimal realization by two staircase passes. */
export function minimalRealization(sys: NormalizedStateSpace, tol: number): NormalizedStateSpace {
  const c = controllablePart(sys, tol).sys;
  return transposeRealization(controllablePart(transposeRealization(c), tol).sys);
}

/** Cancel zero/pole pairs whose distance is at most `tol * max(1, |pole|)`, closest pairs first. */
export function cancelCommonRoots(
  zeros: readonly ComplexPoint[],
  poles: readonly ComplexPoint[],
  tol: number
): { zeros: ComplexPoint[]; poles: ComplexPoint[] } {
  const pairs: { i: number; j: number; d: number }[] = [];
  zeros.forEach((z, i) =>
    poles.forEach((p, j) => {
      const d = cAbs(ctrlCSub(z, p)) / Math.max(1, cAbs(p));
      if (d <= tol) pairs.push({ i, j, d });
    })
  );
  pairs.sort((a, b) => a.d - b.d || a.i - b.i || a.j - b.j);
  const goneZ = new Set<number>();
  const goneP = new Set<number>();
  for (const { i, j } of pairs) {
    if (goneZ.has(i) || goneP.has(j)) continue;
    goneZ.add(i);
    goneP.add(j);
  }
  return {
    zeros: zeros.filter((_, i) => !goneZ.has(i)),
    poles: poles.filter((_, j) => !goneP.has(j)),
  };
}

function minrealChannel(
  num: readonly number[],
  den: readonly number[],
  tol: number
): { num: number[]; den: number[] } {
  if (num.length === 1 && num[0] === 0) return { num: [0], den: [1] };
  const z = polyRootsReal(num);
  const p = polyRootsReal(den);
  const left = cancelCommonRoots(z, p, tol);
  if (left.zeros.length === z.length) return { num: num.slice(), den: den.slice() };
  return {
    num: ctrlPolyScale(polyFromRootsReal(left.zeros, 'minreal'), num[0]),
    den: polyFromRootsReal(left.poles, 'minreal'),
  };
}

/**
 * Minimal realization or pole-zero cancellation (MATLAB `minreal`).
 *
 * State-space models lose their uncontrollable and unobservable states through
 * orthogonal staircase transformations. Transfer functions and zero-pole-gain
 * models lose every zero/pole pair closer than `tol * max(1, |pole|)`. The model
 * type is kept.
 *
 * @param sys - LTI model or state-space record
 * @param tol - Tolerance (default `sqrt(eps)`)
 * @returns Model of the same type with cancelled dynamics
 *
 * @example
 * minreal(tf([1, 1], [1, 3, 2])).den; // => [1, 2]
 */
export function minreal(sys: LtiModelInput, tol: number = MINREAL_TOLERANCE): LtiModel {
  const model = toLtiModel(sys, 'any', 'minreal');
  if (typeof tol !== 'number' || !(tol >= 0)) {
    throw new RangeError(`minreal: tol must be a non-negative number, got ${String(tol)}`);
  }
  if (model instanceof StateSpaceModel) {
    return rebuildStateSpace(minimalRealization(model, tol), model);
  }
  if (model instanceof ZerosPolesGainModel) {
    const left = cancelCommonRoots(model.zerosList, model.polesList, tol);
    return new ZerosPolesGainModel(left.zeros, left.poles, model.gain, ioMetadata(model));
  }
  const cells = model.numMatrix.map((row, i) =>
    row.map((num, j) => minrealChannel(num, model.denMatrix[i][j], tol))
  );
  return model.isSiso
    ? new TransferFunctionModel(cells[0][0].num, cells[0][0].den, ioMetadata(model))
    : new TransferFunctionModel(
        cells.map((r) => r.map((c) => c.num)),
        cells.map((r) => r.map((c) => c.den)),
        ioMetadata(model)
      );
}

/**
 * Structurally minimal realization (MATLAB `sminreal`).
 *
 * Removes the states that no input can reach or that reach no output through the
 * nonzero pattern of `A`, `B` and `C`. The remaining matrix entries do not change.
 *
 * @param sys - LTI model or state-space record
 * @returns State-space model without structurally disconnected states
 *
 * @example
 * sminreal(ss([[-1, 0], [0, -2]], [[1], [0]], [[1, 1]], [[0]])).states; // => 1
 */
export function sminreal(sys: LtiModelInput): StateSpaceModel {
  const model = toStateSpaceModel(sys, 'sminreal');
  const n = model.states;
  const reach = (seed: (i: number) => boolean, edge: (to: number, from: number) => boolean) => {
    const seen = new Set<number>();
    const queue: number[] = [];
    for (let i = 0; i < n; i++) {
      if (seed(i)) {
        seen.add(i);
        queue.push(i);
      }
    }
    for (let q = 0; q < queue.length; q++) {
      for (let i = 0; i < n; i++) {
        if (!seen.has(i) && edge(i, queue[q])) {
          seen.add(i);
          queue.push(i);
        }
      }
    }
    return seen;
  };
  const fromInput = reach(
    (i) => model.B[i].some((v) => v !== 0),
    (to, from) => model.A[to][from] !== 0
  );
  const toOutput = reach(
    (i) => model.C.some((row) => row[i] !== 0),
    (to, from) => model.A[from][to] !== 0
  );
  const drop = new Set<number>();
  for (let i = 0; i < n; i++) if (!fromInput.has(i) || !toOutput.has(i)) drop.add(i);
  return rebuildStateSpace(eliminateStates(model, drop, 'truncate', model.dt, 'sminreal'), model, {
    stateName: model.stateName.filter((_, i) => !drop.has(i)),
  });
}
