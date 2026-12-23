/**
 * State-coordinate transformations, canonical and companion realizations, scaling,
 * and random stable models.
 *
 * @packageDocumentation
 */

import { createRng } from '../../probability/rng/seeded.js';
import {
  assertSquareMat,
  charPolyFromMatrix,
  ctrlPolyAdd,
  ctrlPolyMul,
  invertMatrix,
  matrixQr,
  matrixSvd,
  mulMat,
  solveMatrixSystem,
  toComplexPoint,
  toFiniteMatrix,
  transposeMat,
  zerosMat,
  eyeMat,
  vcatMat,
  cAbs,
} from '../linalg-helpers.js';
import { ctrbRaw } from '../kernels-analysis.js';
import {
  type LtiModelInput,
  StateSpaceModel,
  TransferFunctionModel,
  toLtiModel,
} from '../models.js';
import type { ComplexPoint, ControlComplexInput, ControlMatrixInput } from '../types.js';
import {
  ioMetadata,
  rebuildStateSpace,
  toStateSpaceModel,
} from '../system-kernels/model-access.js';
import { blockDiagonalSchur, normalizeModalBasis } from './block-schur.js';
import { transposeRealization } from './reduction.js';
import { assertAllocSize } from '../../shared/limits.js';

/**
 * Largest state count `rss` and `drss` accept.
 *
 * Both build a random orthogonal basis with a full QR factorization. `rss(1024)` took
 * 8.9 s on this host; `rss(2000)` did not finish in 20 s.
 */
const MAX_RANDOM_MODEL_STATES = 1024;

/**
 * Largest nested matrix `rss` and `drss` allocate (`n×n`, `n×m`, `p×n`, or `p×m`).
 *
 * `rss(2, 1e6, 1)` took 3.0 s and about 817 MB. `rss(2, 1e7, 1)` did not finish in 20 s.
 */
const MAX_RANDOM_MODEL_ELEMENTS = 2_000_000;

/** Result of {@link canon}. */
export interface CanonicalFormResult {
  /** Realization in canonical coordinates. */
  sys: StateSpaceModel;
  /** Transformation `x_canonical = T x`. */
  T: number[][];
}

/** Realization type of {@link compreal}. */
export type CompanionType = 'c' | 'o';

/** Result of {@link dsort} and {@link esort}. */
export interface PoleSortResult {
  /** Sorted poles. */
  s: ComplexPoint[];
  /** Zero-based positions of the sorted poles in the input. */
  ndx: number[];
}

/** Result of {@link prescale}. */
export interface PrescaleResult {
  /** Scaled model. */
  sys: StateSpaceModel;
  /** Diagonal of the left scaling: `A_scaled = diag(SL) A diag(SR)`. */
  SL: number[];
  /** Diagonal of the right scaling (`1 / SL`). */
  SR: number[];
}

/** Options of {@link rss} and {@link drss}. */
export interface RandomModelOptions {
  /** Seed for a reproducible draw. */
  seed?: number | string;
  /** `true` forces `D = 0`. */
  strictlyProper?: boolean;
}

/**
 * State-coordinate transformation `x_new = T x` (MATLAB `ss2ss`).
 *
 * Returns `(T A T^-1, T B, C T^-1, D)`.
 *
 * @param sys - LTI model or state-space record
 * @param T - Nonsingular transformation (`n x n`)
 * @returns Transformed state-space model
 *
 * @example
 * ss2ss(ss([[-1]], [[1]], [[1]], [[0]]), [[2]]).B; // => [[2]]
 */
export function ss2ss(sys: LtiModelInput, T: ControlMatrixInput): StateSpaceModel {
  const model = toStateSpaceModel(sys, 'ss2ss');
  const M = toFiniteMatrix(T, 'ss2ss');
  const n = model.states;
  if (assertSquareMat(M, 'ss2ss') !== n) {
    throw new RangeError(`ss2ss: T must be ${n} x ${n}`);
  }
  if (n === 0) return model.toSs();
  const Mt = transposeMat(M);
  let A: number[][];
  let C: number[][];
  try {
    // X T^-1 = (T^-T X^T)^T, by one factorization instead of an explicit inverse.
    A = transposeMat(solveMatrixSystem(Mt, transposeMat(mulMat(M, model.A)), 'ss2ss'));
    C = transposeMat(solveMatrixSystem(Mt, transposeMat(model.C, n), 'ss2ss'));
  } catch {
    throw new RangeError('ss2ss: T must be nonsingular');
  }
  return rebuildStateSpace({ A, B: mulMat(M, model.B), C, D: model.D }, model);
}

/**
 * Reorder the states of a state-space model (MATLAB `xperm`).
 *
 * @param sys - LTI model or state-space record
 * @param order - Permutation of `0..n-1`; new state `i` is old state `order[i]`
 * @returns Model with permuted states (state names follow)
 *
 * @example
 * xperm(ss([[1, 2], [3, 4]], [[5], [6]], [[7, 8]], [[0]]), [1, 0]).A; // => [[4, 3], [2, 1]]
 */
export function xperm(sys: LtiModelInput, order: readonly number[]): StateSpaceModel {
  const model = toStateSpaceModel(sys, 'xperm');
  const n = model.states;
  if (!Array.isArray(order)) throw new TypeError('xperm: order must be an array of indices');
  const seen = new Set<number>(order);
  if (
    order.length !== n ||
    seen.size !== n ||
    order.some((i) => !Number.isInteger(i) || i < 0 || i >= n)
  ) {
    throw new RangeError(`xperm: order must be a permutation of 0..${n - 1}`);
  }
  return rebuildStateSpace(
    {
      A: order.map((i) => order.map((j) => model.A[i][j])),
      B: order.map((i) => model.B[i].slice()),
      C: model.C.map((row) => order.map((j) => row[j])),
      D: model.D,
    },
    model,
    { stateName: order.map((i) => model.stateName[i]) }
  );
}

/**
 * Canonical realization of an LTI model (MATLAB `canon`).
 *
 * - `'modal'` (default): block-diagonal `A` with `1 x 1` real modes and
 *   `[sigma omega; -omega sigma]` complex pairs.
 * - `'companion'`: `A` holds the characteristic polynomial in its last column and
 *   `B` starts with the first unit vector. The pair of `A` and the first input must
 *   be controllable; this form is often badly conditioned.
 *
 * @param sys - LTI model or state-space record
 * @param type - `'modal'` or `'companion'`
 * @param condmax - Condition bound of the modal transformation (default `1e8`)
 * @returns `{ sys, T }` with `x_canonical = T x`
 *
 * @example
 * canon(ss([[0, 1], [-2, -3]], [[0], [1]], [[1, 0]], [[0]]), 'companion').sys.A;
 * // => [[0, -2], [1, -3]]
 */
export function canon(
  sys: LtiModelInput,
  type: 'modal' | 'companion' = 'modal',
  condmax = 1e8
): CanonicalFormResult {
  const model = toStateSpaceModel(sys, 'canon');
  const n = model.states;
  if (type === 'modal') {
    if (typeof condmax !== 'number' || !(condmax >= 1)) {
      throw new RangeError(`canon: condmax must be a number >= 1, got ${String(condmax)}`);
    }
    const res = normalizeModalBasis(blockDiagonalSchur(model.A, condmax, 'canon'));
    return {
      sys: rebuildStateSpace(
        {
          A: res.B,
          B: mulMat(res.Ti, model.B, model.inputs),
          C: mulMat(model.C, res.T, n),
          D: model.D,
        },
        model
      ),
      T: res.Ti,
    };
  }
  if (type !== 'companion') {
    throw new RangeError(`canon: type must be 'modal' or 'companion', got '${String(type)}'`);
  }
  if (n === 0) return { sys: model.toSs(), T: [] };
  const P = ctrbRaw(
    model.A,
    model.B.map((r) => [r[0]])
  );
  let T: number[][];
  try {
    T = invertMatrix(P, 'canon');
  } catch {
    throw new RangeError('canon: the companion form needs controllability from the first input');
  }
  const p = charPolyFromMatrix(model.A);
  const A = zerosMat(n, n);
  for (let i = 0; i < n; i++) {
    if (i > 0) A[i][i - 1] = 1;
    A[i][n - 1] = -p[n - i];
  }
  const B = mulMat(T, model.B);
  for (let i = 0; i < n; i++) B[i][0] = i === 0 ? 1 : 0;
  return { sys: rebuildStateSpace({ A, B, C: mulMat(model.C, P), D: model.D }, model), T };
}

function rootsClose(a: readonly number[], b: readonly number[]): boolean {
  return (
    a.length === b.length &&
    a.every((v, i) => Math.abs(v - b[i]) <= 1e-13 * Math.max(1, Math.abs(v), Math.abs(b[i])))
  );
}

/**
 * Companion realization of a transfer function (MATLAB `compreal`).
 *
 * `'c'` gives the controllable form: `A` has ones on its superdiagonal and the
 * negated denominator coefficients in its last row, `B = [0; ...; 1]`, and `C` holds
 * the numerator coefficients in ascending powers. `'o'` gives the transposed
 * (observable) form. Multi-channel models get one block per column (`'c'`) or per
 * row (`'o'`), built on the common denominator of that column or row.
 *
 * @param sys - Proper LTI model
 * @param type - `'c'` (default) or `'o'`
 * @returns Companion state-space model
 *
 * @example
 * compreal(tf([5, 4], [1, 3, 2])).A; // => [[0, 1], [-2, -3]]
 */
export function compreal(sys: LtiModelInput, type: CompanionType = 'c'): StateSpaceModel {
  if (type !== 'c' && type !== 'o') {
    throw new RangeError(`compreal: type must be 'c' or 'o', got '${String(type)}'`);
  }
  const model = toLtiModel(sys, 'any', 'compreal');
  if (!model.isProper) throw new RangeError('compreal: the system must be proper');
  const g = model instanceof TransferFunctionModel ? model : model.toTf();
  const obs = type === 'o';
  const p = obs ? g.inputs : g.outputs;
  const m = obs ? g.outputs : g.inputs;
  const num = (i: number, j: number): readonly number[] =>
    obs ? g.numMatrix[j][i] : g.numMatrix[i][j];
  const den = (i: number, j: number): readonly number[] =>
    obs ? g.denMatrix[j][i] : g.denMatrix[i][j];
  const D = zerosMat(p, m);
  const blocks: { a: number[]; c: number[][] }[] = [];
  for (let j = 0; j < m; j++) {
    const distinct: (readonly number[])[] = [];
    const owner: number[] = [];
    for (let i = 0; i < p; i++) {
      const at = distinct.findIndex((d) => rootsClose(d, den(i, j)));
      owner.push(at < 0 ? distinct.push(den(i, j)) - 1 : at);
    }
    const common = distinct.reduce<number[]>((acc, d) => ctrlPolyMul(acc, d), [1]);
    const order = common.length - 1;
    const c: number[][] = [];
    for (let i = 0; i < p; i++) {
      let poly = num(i, j).slice();
      distinct.forEach((d, k) => {
        if (k !== owner[i]) poly = ctrlPolyMul(poly, d);
      });
      while (poly.length < order + 1) poly.unshift(0);
      D[i][j] = poly[0];
      const rem = ctrlPolyAdd(
        poly,
        common.map((v) => -D[i][j] * v)
      );
      while (rem.length < order + 1) rem.unshift(0);
      c.push(rem.slice(1).reverse());
    }
    blocks.push({ a: common, c });
  }
  const n = blocks.reduce((s, b) => s + b.a.length - 1, 0);
  const A = zerosMat(n, n);
  const B = zerosMat(n, m);
  const C = zerosMat(p, n);
  let at = 0;
  blocks.forEach((b, j) => {
    const order = b.a.length - 1;
    for (let i = 0; i < order; i++) {
      if (i + 1 < order) A[at + i][at + i + 1] = 1;
      A[at + order - 1][at + i] = -b.a[order - i];
      for (let q = 0; q < p; q++) C[q][at + i] = b.c[q][i];
    }
    if (order > 0) B[at + order - 1][j] = 1;
    at += order;
  });
  const parts = { A, B, C, D };
  return rebuildStateSpace(obs ? transposeRealization(parts) : parts, model);
}

/** Shared pole sorter: larger keys first, positive imaginary part before its conjugate. */
function sortPoles(
  poles: readonly ControlComplexInput[],
  key: (z: ComplexPoint) => number,
  name: string
): PoleSortResult {
  if (!Array.isArray(poles)) throw new TypeError(`${name}: expected an array of poles`);
  const pts = poles.map((p: ControlComplexInput) => toComplexPoint(p, name));
  const close = (a: number, b: number): boolean =>
    Math.abs(a - b) <= 1e-13 * Math.max(Math.abs(a), Math.abs(b));
  const ndx = pts.map((_, i) => i);
  ndx.sort((i, j) => {
    const [a, b] = [pts[i], pts[j]];
    const [ka, kb] = [key(a), key(b)];
    if (!close(ka, kb)) return kb - ka;
    if (!close(a.re, b.re)) return b.re - a.re;
    const [ia, ib] = [Math.abs(a.im), Math.abs(b.im)];
    if (!close(ia, ib)) return ib - ia;
    return b.im - a.im || i - j;
  });
  return { s: ndx.map((i) => pts[i]), ndx };
}

/**
 * Sort discrete-time poles by decreasing magnitude, unstable poles first (MATLAB `dsort`).
 *
 * @param poles - Real or complex poles
 * @returns `{ s, ndx }`: sorted poles and their zero-based positions in the input
 *
 * @example
 * dsort([0.1, -2, 0.5]).ndx; // => [1, 2, 0]
 */
export function dsort(poles: readonly ControlComplexInput[]): PoleSortResult {
  return sortPoles(poles, cAbs, 'dsort');
}

/**
 * Sort continuous-time poles by decreasing real part, unstable poles first (MATLAB `esort`).
 *
 * @param poles - Real or complex poles
 * @returns `{ s, ndx }`: sorted poles and their zero-based positions in the input
 *
 * @example
 * esort([-10, 1, -2]).ndx; // => [1, 2, 0]
 */
export function esort(poles: readonly ControlComplexInput[]): PoleSortResult {
  return sortPoles(poles, (z) => z.re, 'esort');
}

/**
 * Append the state vector to the outputs of a model (MATLAB `augstate`).
 *
 * The result has outputs `[y; x]`; the added outputs take the state names.
 *
 * @param sys - State-space model or record
 * @returns Model with `C_new = [C; I]` and `D_new = [D; 0]`
 *
 * @example
 * augstate(ss([[-1]], [[1]], [[2]], [[3]])).C; // => [[2], [1]]
 */
export function augstate(sys: LtiModelInput): StateSpaceModel {
  const model = toStateSpaceModel(sys, 'augstate');
  const n = model.states;
  if (n === 0) return model.toSs();
  const meta = ioMetadata(model);
  return new StateSpaceModel(
    model.A,
    model.B,
    vcatMat(model.C, eyeMat(n)),
    vcatMat(model.D, zerosMat(n, model.inputs)),
    {
      ...meta,
      stateName: model.stateName,
      outputName: [...model.outputName, ...model.stateName],
      outputDelay: [...model.outputDelay, ...new Array<number>(n).fill(0)],
      ioDelay:
        model.ioDelay === undefined ? undefined : [...model.ioDelay, ...zerosMat(n, model.inputs)],
    }
  );
}

/**
 * Scale the states of a model to improve numerical accuracy (MATLAB `prescale`).
 *
 * Powers of two equalize the row and column norms of `[A B; C 0]` for every state
 * (the balancing of SLICOT `TB01ID`). The transfer function does not change, and
 * the scaling itself causes no rounding.
 *
 * @param sys - LTI model or state-space record
 * @returns `{ sys, SL, SR }` with `A_scaled = diag(SL) A diag(SR)`
 *
 * @example
 * prescale(ss([[-1, 1e6], [1e-6, -2]], [[1e3], [1e-3]], [[1, 0]], [[0]])).sys.A;
 */
export function prescale(sys: LtiModelInput): PrescaleResult {
  const model = toStateSpaceModel(sys, 'prescale');
  const n = model.states;
  const A = model.A.map((r) => r.slice());
  const B = model.B.map((r) => r.slice());
  const C = model.C.map((r) => r.slice());
  const SR = new Array<number>(n).fill(1);
  let changed = true;
  for (let sweep = 0; changed && sweep < 200; sweep++) {
    changed = false;
    for (let i = 0; i < n; i++) {
      let c = 0;
      let r = 0;
      for (let k = 0; k < n; k++) {
        if (k === i) continue;
        c += Math.abs(A[k][i]);
        r += Math.abs(A[i][k]);
      }
      for (const row of C) c += Math.abs(row[i]);
      for (const v of B[i]) r += Math.abs(v);
      if (c === 0 || r === 0) continue;
      const before = c + r;
      let f = 1;
      while (c * f < (r / f) * 0.5) f *= 2;
      while (c * f >= (r / f) * 2) f /= 2;
      if (c * f + r / f >= 0.95 * before) continue;
      changed = true;
      SR[i] *= f;
      for (let k = 0; k < n; k++) A[k][i] *= f;
      for (const row of C) row[i] *= f;
      for (let k = 0; k < n; k++) A[i][k] /= f;
      B[i] = B[i].map((v) => v / f);
    }
  }
  return {
    sys: rebuildStateSpace({ A, B, C, D: model.D }, model, { stateName: model.stateName }),
    SL: SR.map((v) => 1 / v),
    SR,
  };
}

function randomModel(
  n: number,
  p: number,
  m: number,
  options: RandomModelOptions,
  discrete: boolean,
  name: string
): StateSpaceModel {
  for (const [label, v] of [
    ['n', n],
    ['p', p],
    ['m', m],
  ] as const) {
    const lowest = label === 'n' ? 0 : 1;
    if (!Number.isInteger(v) || v < lowest) {
      throw new RangeError(`${name}: ${label} must be an integer >= ${lowest}, got ${String(v)}`);
    }
  }
  if (n > MAX_RANDOM_MODEL_STATES) {
    throw new RangeError(
      `${name}: n = ${n} exceeds the supported maximum of ${MAX_RANDOM_MODEL_STATES}`
    );
  }
  for (const dims of [
    [n, n],
    [n, m],
    [p, n],
    [p, m],
  ] as const) {
    if (dims[0] > 0 && dims[1] > MAX_RANDOM_MODEL_ELEMENTS / dims[0]) {
      throw new RangeError(
        `${name}: result too large (${dims[0]}×${dims[1]} exceeds limit of ${MAX_RANDOM_MODEL_ELEMENTS} elements)`
      );
    }
  }
  assertAllocSize(name, [n, n]);
  assertAllocSize(name, [n, m]);
  assertAllocSize(name, [p, n]);
  assertAllocSize(name, [p, m]);
  const seed = options.seed;
  if (seed !== undefined && typeof seed !== 'number' && typeof seed !== 'string') {
    throw new TypeError(`${name}: seed must be a number or a string`);
  }
  const rng = createRng(seed ?? null);
  const normal = (): number => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
  const fill = (rows: number, cols: number, density: number): number[][] =>
    Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => {
        const v = normal();
        return rng() < density ? v : 0;
      })
    );
  const D = options.strictlyProper === true ? zerosMat(p, m) : fill(p, m, 0.5);
  if (n === 0) return new StateSpaceModel([], [], [], D, discrete ? 1 : 0);
  // Draw real modes and lightly damped pairs, then hide them with a random orthogonal basis.
  const modes = zerosMat(n, n);
  let i = 0;
  while (i < n) {
    const mag = Math.exp(1.5 * normal());
    if (i + 1 < n && rng() < 0.6) {
      const theta = Math.PI * (0.5 + 0.48 * rng());
      let re = mag * Math.cos(theta);
      let im = mag * Math.sin(theta);
      if (discrete) {
        const r = 0.99 * Math.sqrt(rng());
        const ang = Math.PI * rng();
        re = r * Math.cos(ang);
        im = r * Math.sin(ang);
      }
      modes[i][i] = re;
      modes[i + 1][i + 1] = re;
      modes[i][i + 1] = im;
      modes[i + 1][i] = -im;
      i += 2;
    } else {
      modes[i][i] = discrete ? 0.99 * (2 * rng() - 1) : -mag;
      i += 1;
    }
  }
  const { Q } = matrixQr(fill(n, n, 1), 'full');
  const A = mulMat(mulMat(Q, modes), transposeMat(Q));
  return new StateSpaceModel(A, fill(n, m, 0.85), fill(p, n, 0.85), D, discrete ? 1 : 0);
}

/**
 * Random stable continuous-time state-space model (MATLAB `rss(n, p, m)`).
 *
 * Poles are drawn as a mix of real modes and complex pairs in the open left
 * half-plane, then mixed by a random orthogonal basis. The random stream is our own,
 * so the matrices do not reproduce MATLAB draws. Pass a seed for repeatable output.
 *
 * @param n - Number of states (default 1)
 * @param p - Number of outputs (default 1)
 * @param m - Number of inputs (default 1)
 * @param options - `{ seed, strictlyProper }`
 * @returns Stable continuous-time model
 *
 * @example
 * rss(3, 2, 1, { seed: 7 }).states; // => 3
 */
export function rss(n = 1, p = 1, m = 1, options: RandomModelOptions = {}): StateSpaceModel {
  return randomModel(n, p, m, options, false, 'rss');
}

/**
 * Random stable discrete-time state-space model with sample time 1 (MATLAB `drss(n, p, m)`).
 *
 * All poles lie inside the disk of radius 0.99. See {@link rss} for the options.
 *
 * @param n - Number of states (default 1)
 * @param p - Number of outputs (default 1)
 * @param m - Number of inputs (default 1)
 * @param options - `{ seed, strictlyProper }`
 * @returns Stable discrete-time model
 *
 * @example
 * drss(3, 2, 1, { seed: 7 }).dt; // => 1
 */
export function drss(n = 1, p = 1, m = 1, options: RandomModelOptions = {}): StateSpaceModel {
  return randomModel(n, p, m, options, true, 'drss');
}

/**
 * Convert a set of implicit linear relations into an explicit one (MATLAB `imp2exp`).
 *
 * For `A z = 0`, returns the matrix `B` with `z(y) = B z(u)`. When the relations are
 * more numerous than the outputs, `B` is the least-squares solution.
 *
 * @param A - Relation matrix (`r x q`)
 * @param yidx - Zero-based columns of `A` that act as outputs
 * @param uidx - Zero-based columns of `A` that act as inputs
 * @returns Explicit gain `B` (`yidx.length x uidx.length`)
 *
 * @example
 * imp2exp([[1, -1, 7], [0, 1, 2]], [0, 1], [2]); // => [[-9], [-2]]
 */
export function imp2exp(
  A: ControlMatrixInput,
  yidx: readonly number[],
  uidx: readonly number[]
): number[][] {
  const M = toFiniteMatrix(A, 'imp2exp');
  if (M.length === 0) throw new RangeError('imp2exp: A must not be empty');
  const q = M[0].length;
  if (!Array.isArray(yidx) || !Array.isArray(uidx)) {
    throw new TypeError('imp2exp: yidx and uidx must be arrays of column indices');
  }
  const all = [...yidx, ...uidx];
  if (all.some((i) => !Number.isInteger(i) || i < 0 || i >= q)) {
    throw new RangeError(`imp2exp: column indices must be integers in 0..${q - 1}`);
  }
  if (new Set(all).size !== all.length) {
    throw new RangeError('imp2exp: yidx and uidx must not repeat or share a column');
  }
  if (yidx.length === 0) throw new RangeError('imp2exp: yidx must not be empty');
  const unused = Array.from({ length: q }, (_, i) => i).filter((i) => !all.includes(i));
  if (unused.some((j) => M.some((row) => row[j] !== 0))) {
    throw new RangeError('imp2exp: every column with nonzero coefficients must be listed');
  }
  const Ay = M.map((row) => yidx.map((j) => row[j]));
  const Au = M.map((row) => uidx.map((j) => row[j]));
  const { U, S, V } = matrixSvd(Ay, false);
  const tol = 1e-13 * Math.max(M.length, yidx.length) * (S[0] ?? 0);
  if (S.length < yidx.length || S.some((s) => !(s > tol))) {
    throw new RangeError('imp2exp: the relations do not determine the outputs');
  }
  const UtAu = mulMat(transposeMat(U), Au, uidx.length);
  const scaled = UtAu.map((row, i) => row.map((v) => (v === 0 ? 0 : -v / S[i])));
  return mulMat(V, scaled, uidx.length);
}
