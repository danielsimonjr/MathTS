/**
 * PTC Mathcad-compatible ODE & BVP solvers:
 * - {@link sbval}: two-point BVP shooting via `load(x1, v)` / `score(x2, y)`
 * - {@link statespace}: exact linear time-invariant state-space solver via `matrixExpm`
 * - {@link Stiffb}: stiff Bulirsch–Stoer (Bader–Deuflhard) wrapper
 * - {@link Stiffr}: stiff Rosenbrock wrapper
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix, matrixExpm } from '@danielsimonjr/mathts-matrix';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { numericJacobian } from '../root-finding/numeric-jacobian.js';
import { bdfSolve } from './bdf.js';
import { hermiteCubic } from './hermite-cubic.js';
import { _resolveStepMonitor } from './ode-options.js';
import { radauSolve } from './radau.js';
import { odeRmsNorm } from './rms-norm.js';
import { odeAcceptedBudget, odeMaxAttempts, odeMaxStepsError } from './step-limit.js';
import { _factorSolver, rodasSolve, rosenbrockSolve } from './stiff.js';
import { stiffbSolve } from './stiffb.js';
import type { ForcingFunction, ODEOptions } from './types.js';

// =============================================================================
// Internal Dormand-Prince RK45 stepper (self-contained in numeric/ layer)
// =============================================================================

const DP_C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1] as const;
const DP_A: readonly (readonly number[])[] = [
  [],
  [1 / 5],
  [3 / 40, 9 / 40],
  [44 / 45, -56 / 15, 32 / 9],
  [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
  [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
];
const DP_B = [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0] as const;
const DP_BHAT = [
  5179 / 57600,
  0,
  7571 / 16695,
  393 / 640,
  -92097 / 339200,
  187 / 2100,
  1 / 40,
] as const;

/**
 * Self-contained adaptive Dormand–Prince RK45 integrator for plain-number vector ODEs.
 * Shared internally by {@link sbval} and `SystemModelSimulate` inside `functions/src/numeric/ode/`.
 *
 * @param f - Vector ODE right-hand side `(t, y) => dy/dt`
 * @param tspan - Interval `[t0, tf]`
 * @param y0 - Initial state vector
 * @param options - Optional {@link ODEOptions}
 * @returns An object `{ t, y }` of accepted times and states
 */
export function _rk45PlainSolve(
  f: (t: number, y: number[]) => number[],
  tspan: readonly [number, number],
  y0: readonly number[],
  options: ODEOptions = {}
): { t: number[]; y: number[][] } {
  const [t0, tf] = tspan;
  const n = y0.length;
  const dir = tf >= t0 ? 1 : -1;
  const rtol = options.tol ?? 1e-8;
  const atol = rtol * 1e-3;
  const maxAccepted = odeAcceptedBudget(options.maxIter);
  const attemptCap = odeMaxAttempts(maxAccepted);
  const onStep = _resolveStepMonitor(options);
  const maxStep = typeof options.maxStep === 'number' ? options.maxStep : undefined;

  const ts: number[] = [t0];
  const ys: number[][] = [y0.slice()];
  if (t0 === tf) return { t: ts, y: ys };

  let t = t0;
  let y = y0.slice();
  const f0 = f(t, y);
  const d0 = odeRmsNorm(y);
  const d1 = odeRmsNorm(f0);
  if (!Number.isFinite(d0) || !Number.isFinite(d1)) {
    throw new RangeError(`RK45: non-finite initial state or derivative at t=${t0}`);
  }
  let h =
    typeof options.firstStep === 'number'
      ? dir * Math.abs(options.firstStep)
      : dir * Math.min(d0 < 1e-5 || d1 < 1e-5 ? 1e-6 : 0.01 * (d0 / d1), Math.abs(tf - t0));
  if (maxStep !== undefined && Math.abs(h) > maxStep) h = dir * maxStep;

  let accepted = 0;
  let attempts = 0;
  const ongoing = (): boolean => (dir > 0 ? t < tf : t > tf);

  while (ongoing() && accepted < maxAccepted) {
    attempts++;
    if (Math.abs(h) > Math.abs(tf - t)) h = tf - t;
    if (t + h === t) {
      throw new Error(`RK45: step size underflow at t=${t} (h=${h})`);
    }
    const k: number[][] = [f(t, y)];
    for (let s = 1; s < 7; s++) {
      const ysStage = y.slice();
      for (let j = 0; j < s; j++) {
        const aij = DP_A[s][j];
        if (aij === 0) continue;
        for (let i = 0; i < n; i++) ysStage[i] += h * aij * k[j][i];
      }
      k.push(f(t + DP_C[s] * h, ysStage));
    }

    const yNew = new Array<number>(n);
    let errNorm = 0;
    for (let i = 0; i < n; i++) {
      let sum5 = 0;
      let errI = 0;
      for (let s = 0; s < 7; s++) {
        sum5 += DP_B[s] * k[s][i];
        errI += (DP_B[s] - DP_BHAT[s]) * k[s][i];
      }
      yNew[i] = y[i] + h * sum5;
      const sc = atol + rtol * Math.max(Math.abs(y[i]), Math.abs(yNew[i]));
      errNorm += ((h * errI) / sc) ** 2;
    }
    errNorm = Math.sqrt(errNorm / n);

    if (Number.isFinite(errNorm) && (errNorm <= 1 || Math.abs(h) <= 1e-14 * Math.abs(t))) {
      t += h;
      y = yNew;
      ts.push(t);
      ys.push(y.slice());
      accepted++;
      onStep?.(t, y.slice(), accepted);
    }
    h *= Number.isFinite(errNorm)
      ? Math.min(5, Math.max(0.2, 0.9 * Math.pow(errNorm || 1e-10, -1 / 5)))
      : 0.2;
    if (maxStep !== undefined && Math.abs(h) > maxStep) h = dir * maxStep;
    if (attempts >= attemptCap && ongoing()) {
      throw odeMaxStepsError({
        method: 'RK45',
        maxIter: maxAccepted,
        acceptedSteps: accepted,
        attempts,
        tStart: t0,
        tCurrent: t,
        tFinal: tf,
        lastStepMag: Math.abs(h),
      });
    }
  }
  if (ongoing()) {
    throw odeMaxStepsError({
      method: 'RK45',
      maxIter: maxAccepted,
      acceptedSteps: accepted,
      attempts,
      tStart: t0,
      tCurrent: t,
      tFinal: tf,
      lastStepMag: Math.abs(h),
    });
  }
  return { t: ts, y: ys };
}

// =============================================================================
// Shared validation & dense trajectory sampling helpers
// =============================================================================

function requireFiniteNumber(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite (got ${value})`);
  }
  return value;
}

function requireFiniteVector(fn: string, name: string, input: ScientificVector): number[] {
  const vec = vectorCoordinates(fn, input);
  if (vec.length === 0) {
    throw new RangeError(`${fn}: ${name} must be non-empty`);
  }
  for (let i = 0; i < vec.length; i++) {
    if (!Number.isFinite(vec[i])) {
      throw new RangeError(`${fn}: ${name} contains non-finite value at index ${i}`);
    }
  }
  return vec;
}

function requireMatrix(fn: string, name: string, input: NativeMatrixInput<number[][]>): number[][] {
  const rows = nativeMatrixRows(input);
  if (rows.length === 0 || rows[0].length === 0) {
    throw new RangeError(`${fn}: ${name} must be a non-empty 2-D matrix`);
  }
  const cols = rows[0].length;
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].length !== cols) {
      throw new RangeError(`${fn}: ${name} has ragged row ${i}`);
    }
    for (let j = 0; j < cols; j++) {
      if (!Number.isFinite(rows[i][j])) {
        throw new RangeError(`${fn}: ${name}[${i}][${j}] is not finite`);
      }
    }
  }
  return rows;
}

/**
 * Sample an adaptive ODE solution `(ts, ys)` onto arbitrary target times `tGrid` using C¹
 * cubic-Hermite interpolation (`hermiteCubic`) with endpoint derivatives `f(t, y)`.
 *
 * @param f - ODE forcing function
 * @param ts - Monotone accepted step times
 * @param ys - Accepted state vectors aligned with `ts`
 * @param tGrid - Target evaluation times within `[ts[0], ts[last]]`
 * @returns Matrix of interpolated states aligned with `tGrid`
 */
export function _sampleTrajectoryHermite(
  f: (t: number, y: number[]) => number[],
  ts: readonly number[],
  ys: readonly number[][],
  tGrid: readonly number[]
): number[][] {
  const m = ts.length;
  const dir = ts[m - 1] >= ts[0] ? 1 : -1;
  const fs: (number[] | undefined)[] = new Array<number[] | undefined>(m);
  const fAt = (idx: number): number[] => {
    let val = fs[idx];
    if (val === undefined) {
      val = f(ts[idx], ys[idx]);
      fs[idx] = val;
    }
    return val;
  };

  let seg = 0;
  return tGrid.map((tq) => {
    if (tq === ts[0]) return ys[0].slice();
    if (tq === ts[m - 1]) return ys[m - 1].slice();
    while (seg < m - 2 && (dir > 0 ? ts[seg + 1] < tq : ts[seg + 1] > tq)) {
      seg++;
    }
    while (seg > 0 && (dir > 0 ? ts[seg] > tq : ts[seg] < tq)) {
      seg--;
    }
    if (tq === ts[seg]) return ys[seg].slice();
    if (tq === ts[seg + 1]) return ys[seg + 1].slice();
    return hermiteCubic(ts[seg], ts[seg + 1], ys[seg], ys[seg + 1], fAt(seg), fAt(seg + 1), tq);
  });
}

// =============================================================================
// 1. sbval — Mathcad shooting BVP solver with load / score interface (Row 1)
// =============================================================================

/** Options for {@link sbval}. */
export interface SbvalOptions {
  /** Residual infinity-norm convergence tolerance (default `1e-10`). */
  tol?: number;
  /** ODE integrator error tolerance for each shooting pass (default `min(tol / 100, 1e-11)`). */
  odeTol?: number;
  /** Maximum damped Newton iterations (default `50`). */
  maxIter?: number;
  /** ODE integration method used during shooting (default `'RK45'`). */
  method?: 'RK45' | 'Rosenbrock' | 'RODAS' | 'BDF' | 'Radau' | 'Stiffb' | 'Stiffr';
  /** Analytic Jacobian `∂D/∂y` forwarded to stiff methods when `method` is stiff. */
  jac?: (t: number, y: number[]) => number[][];
}

function integrateShooting(
  D: (x: number, y: number[]) => number[],
  tspan: [number, number],
  y0: number[],
  method: NonNullable<SbvalOptions['method']>,
  odeTol: number,
  jac?: (t: number, y: number[]) => number[][]
): number[] {
  const fWrap: ForcingFunction = (t, y) =>
    D(Number(t), Array.isArray(y) ? (y as number[]) : [Number(y)]);
  const opts: ODEOptions = { tol: odeTol, jac };
  let sol: { t: number[]; y: number[][] };
  switch (method) {
    case 'RK45':
      sol = _rk45PlainSolve(D, tspan, y0, opts);
      break;
    case 'Rosenbrock':
    case 'Stiffr':
      sol = rosenbrockSolve(fWrap, tspan, y0, opts);
      break;
    case 'RODAS':
      sol = rodasSolve(fWrap, tspan, y0, opts);
      break;
    case 'BDF':
      sol = bdfSolve(fWrap, tspan, y0, opts);
      break;
    case 'Radau':
      sol = radauSolve(fWrap, tspan, y0, opts);
      break;
    case 'Stiffb':
      sol = stiffbSolve(fWrap, tspan, y0, opts);
      break;
  }
  return sol.y[sol.y.length - 1];
}

/**
 * Mathcad-compatible two-point boundary-value shooting solver (`sbval`).
 *
 * Converts a two-point BVP `y'(x) = D(x, y)` on `[x1, x2]` into a root-finding problem on the
 * unknown initial parameters `v`:
 * 1. `y0 = load(x1, v)` constructs the complete initial state vector at `x1` from guess `v`.
 * 2. The IVP is integrated from `x1` to `x2` via adaptive high-order integration.
 * 3. `r = score(x2, y(x2))` measures the boundary-condition discrepancies at `x2`.
 * 4. Damped Newton–Raphson with Armijo backtracking drives `score(x2, y(x2)) → 0`.
 *
 * Returns the converged parameter vector `v` matching PTC Mathcad `sbval(v, x1, x2, D, load, score)`.
 *
 * @param vInput - Initial guess vector of missing initial values (length `k >= 1`)
 * @param x1 - Starting endpoint of the boundary interval
 * @param x2 - Terminal endpoint of the boundary interval (`x2 !== x1`)
 * @param D - First-order ODE system `(x, y) => dy/dx`
 * @param load - Initial-state constructor `(x1, v) => y(x1)`
 * @param score - Terminal boundary residual function `(x2, yEnd) => residuals` (length `k`)
 * @param options - Optional {@link SbvalOptions}
 * @returns The converged initial-parameter vector `number[]` of length `k`
 */
export function sbval(
  vInput: ScientificVector,
  x1: number,
  x2: number,
  D: (x: number, y: number[]) => number[],
  load: (x1: number, v: number[]) => number[],
  score: (x2: number, y: number[]) => number[],
  options: SbvalOptions = {}
): number[] {
  const v = requireFiniteVector('sbval', 'v', vInput).slice();
  const a = requireFiniteNumber('sbval', 'x1', x1);
  const b = requireFiniteNumber('sbval', 'x2', x2);
  if (a === b) {
    throw new RangeError('sbval: x1 and x2 must be distinct');
  }
  if (typeof D !== 'function') throw new TypeError('sbval: D must be a function');
  if (typeof load !== 'function') throw new TypeError('sbval: load must be a function');
  if (typeof score !== 'function') throw new TypeError('sbval: score must be a function');

  const tol = options.tol ?? 1e-10;
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol <= 0) {
    throw new RangeError('sbval: tol must be finite and positive');
  }
  const odeTol = options.odeTol ?? Math.min(tol * 1e-2, 1e-12);
  const maxIter = options.maxIter ?? 50;
  const method = options.method ?? 'RK45';
  const k = v.length;

  const evalResidual = (params: number[]): number[] => {
    const y0 = load(a, params);
    if (!Array.isArray(y0) || y0.length === 0 || !y0.every(Number.isFinite)) {
      throw new RangeError('sbval: load(x1, v) must return a non-empty finite numeric vector');
    }
    const yEnd = integrateShooting(D, [a, b], y0, method, odeTol, options.jac);
    const res = score(b, yEnd);
    if (!Array.isArray(res) || res.length !== k || !res.every(Number.isFinite)) {
      throw new RangeError(
        `sbval: score(x2, y) must return a finite numeric vector of length ${k}`
      );
    }
    return res;
  };

  const infNorm = (vec: readonly number[]): number => {
    let m = 0;
    for (let i = 0; i < vec.length; i++) m = Math.max(m, Math.abs(vec[i]));
    return m;
  };
  const l2Sq = (vec: readonly number[]): number => {
    let s = 0;
    for (let i = 0; i < vec.length; i++) s += vec[i] * vec[i];
    return s;
  };

  let r = evalResidual(v);
  for (let iter = 0; iter < maxIter; iter++) {
    if (infNorm(r) <= tol) break;
    const J = numericJacobian(evalResidual, v, { h: 1e-7, scheme: 'central', f0: r });
    const negR = r.map((val) => -val);

    let dv = _factorSolver(J, k)(negR);
    if (!dv.every(Number.isFinite)) {
      // Levenberg-Marquardt regularized fallback for nearly singular shooting Jacobian
      const JtJ: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
      const rhs = new Array<number>(k).fill(0);
      for (let i = 0; i < k; i++) {
        for (let j = 0; j < k; j++) {
          let sum = 0;
          for (let row = 0; row < k; row++) sum += J[row][i] * J[row][j];
          JtJ[i][j] = sum + (i === j ? 1e-8 : 0);
        }
        let sumR = 0;
        for (let row = 0; row < k; row++) sumR += J[row][i] * negR[row];
        rhs[i] = sumR;
      }
      dv = _factorSolver(JtJ, k)(rhs);
      if (!dv.every(Number.isFinite)) break;
    }

    // Backtracking line search ensuring residual decrease
    const fOld = l2Sq(r);
    let alpha = 1;
    let accepted = false;
    let vNext = v;
    let rNext = r;
    for (let ls = 0; ls < 12; ls++) {
      const cand = v.map((vi, idx) => vi + alpha * dv[idx]);
      try {
        const rCand = evalResidual(cand);
        if (l2Sq(rCand) < fOld || infNorm(rCand) <= tol) {
          vNext = cand;
          rNext = rCand;
          accepted = true;
          break;
        }
      } catch {
        // Halve step on failed trial integration
      }
      alpha *= 0.5;
    }
    if (!accepted) {
      vNext = v.map((vi, idx) => vi + alpha * dv[idx]);
      rNext = evalResidual(vNext);
    }
    for (let i = 0; i < k; i++) v[i] = vNext[i];
    r = rNext;
    if (infNorm(dv) * alpha <= 1e-14 * Math.max(1, infNorm(v))) break;
  }

  return v;
}

// =============================================================================
// 2. statespace — Mathcad linear state-space ODE solver via matrixExpm (Row 6)
// =============================================================================

/** Input forcing accepted by {@link statespace}. */
export type StateSpaceInputForcing =
  | null
  | undefined
  | number
  | readonly number[]
  | readonly (readonly number[])[]
  | ((t: number) => number | readonly number[]);

/** Options for {@link statespace}. */
export interface StateSpaceOptions {
  /** Number of output intervals when `tspan` is `[t0, tf]` (default `100`, giving `101` points). */
  nPoints?: number;
  /** Fixed output time step when `tspan` is `[t0, tf]` (overrides `nPoints`). */
  dt?: number;
  /**
   * Hold interpolation for sampled array inputs `u`: `'foh'` (piecewise-linear first-order hold,
   * matching `scipy.signal.lsim`, default) or `'zoh'` (piecewise-constant zero-order hold).
   */
  hold?: 'foh' | 'zoh';
  /** Number of exponential Gauss–Legendre sub-steps per output interval for function inputs `u(t)` (default `4`). */
  subSteps?: number;
}

/** Result of {@link statespace}. */
export interface StateSpaceSolution {
  /** Evaluation time vector (length `N`). */
  t: number[];
  /** State trajectory `x[k]` (`N x n`). */
  x: number[][];
  /** Output trajectory `y[k] = C x[k] + D u[k]` (`N x p`). */
  y: number[][];
  /** Input trajectory `u[k]` (`N x m`). */
  u: number[][];
  /** State matrix `A` (`n x n`). */
  A: number[][];
  /** Input matrix `B` (`n x m`). */
  B: number[][];
  /** Output matrix `C` (`p x n`). */
  C: number[][];
  /** Feedthrough matrix `D` (`p x m`). */
  D: number[][];
}

const GL3_NODES = [0.5 - Math.sqrt(15) / 10, 0.5, 0.5 + Math.sqrt(15) / 10] as const;
const GL3_WEIGHTS = [5 / 18, 4 / 9, 5 / 18] as const;

function matVec(M: readonly (readonly number[])[], v: readonly number[]): number[] {
  const out = new Array<number>(M.length).fill(0);
  for (let i = 0; i < M.length; i++) {
    let s = 0;
    const row = M[i];
    for (let j = 0; j < v.length; j++) s += row[j] * v[j];
    out[i] = s;
  }
  return out;
}

function expmRows(M: number[][]): number[][] {
  const n = M.length;
  if (n === 0) return [];
  return matrixExpm(DenseMatrix.fromArray(M)).toArray();
}

function normalizeStateSpaceMatrices(
  AInput: NativeMatrixInput<number[][]>,
  BInput: NativeMatrixInput<number[][]> | ScientificVector,
  CInput: NativeMatrixInput<number[][]> | ScientificVector,
  DInput: NativeMatrixInput<number[][]> | number
): { A: number[][]; B: number[][]; C: number[][]; D: number[][]; n: number; m: number; p: number } {
  const A = requireMatrix('statespace', 'A', AInput);
  const n = A.length;
  if (A[0].length !== n) {
    throw notSquareError(`statespace: A must be square (got ${n}x${A[0].length})`);
  }

  let B: number[][];
  if (Array.isArray(BInput) && BInput.length > 0 && typeof BInput[0] === 'number') {
    const bv = requireFiniteVector('statespace', 'B', [...(BInput as number[])]);
    B = bv.map((v) => [v]);
  } else {
    B = requireMatrix('statespace', 'B', BInput as NativeMatrixInput<number[][]>);
  }
  if (B.length !== n) {
    throw new RangeError(`statespace: B row count (${B.length}) must match A (${n})`);
  }
  const m = B[0].length;

  let C: number[][];
  if (Array.isArray(CInput) && CInput.length > 0 && typeof CInput[0] === 'number') {
    const cv = requireFiniteVector('statespace', 'C', [...(CInput as number[])]);
    C = [cv];
  } else {
    C = requireMatrix('statespace', 'C', CInput as NativeMatrixInput<number[][]>);
  }
  if (C[0].length !== n) {
    throw new RangeError(`statespace: C column count (${C[0].length}) must match A (${n})`);
  }
  const p = C.length;

  let D: number[][];
  if (typeof DInput === 'number') {
    const dVal = requireFiniteNumber('statespace', 'D', DInput);
    D = Array.from({ length: p }, () => new Array<number>(m).fill(dVal));
  } else {
    D = requireMatrix('statespace', 'D', DInput);
    if (D.length !== p || D[0].length !== m) {
      throw new RangeError(`statespace: D must be ${p}x${m} (got ${D.length}x${D[0].length})`);
    }
  }
  return { A, B, C, D, n, m, p };
}

function buildTimeGrid(tspanInput: ScientificVector, options: StateSpaceOptions): number[] {
  const raw = requireFiniteVector('statespace', 'tspan', tspanInput);
  if (raw.length < 2) {
    throw new RangeError('statespace: tspan must have at least 2 time points');
  }
  if (raw.length > 2) {
    for (let i = 1; i < raw.length; i++) {
      if (raw[i] < raw[i - 1]) {
        throw new RangeError('statespace: explicit time grid must be non-decreasing');
      }
    }
    return raw.slice();
  }
  const [t0, tf] = raw;
  if (tf < t0) {
    throw new RangeError('statespace: tspan end must be >= start');
  }
  if (tf === t0) return [t0];
  let nIntervals: number;
  if (options.dt !== undefined) {
    const dt = requireFiniteNumber('statespace', 'dt', options.dt);
    if (dt <= 0) throw new RangeError('statespace: dt must be positive');
    nIntervals = Math.max(1, Math.round((tf - t0) / dt));
  } else {
    const nPts = options.nPoints ?? 100;
    if (!Number.isInteger(nPts) || nPts < 1) {
      throw new RangeError('statespace: nPoints must be a positive integer');
    }
    nIntervals = nPts;
  }
  const grid = new Array<number>(nIntervals + 1);
  const step = (tf - t0) / nIntervals;
  for (let i = 0; i <= nIntervals; i++) {
    grid[i] = i === nIntervals ? tf : t0 + i * step;
  }
  return grid;
}

/**
 * Exact continuous-time linear state-space ODE solver (`statespace`):
 *
 *   x'(t) = A x(t) + B u(t),   y(t) = C x(t) + D u(t),   x(t_0) = x_0.
 *
 * Uses MathTS's Padé scaling-and-squaring `matrixExpm` via Van Loan block exponentials:
 * - Zero / constant / ZOH inputs: exact `exp([[A, B], [0, 0]] dt)` propagation.
 * - Sampled array inputs (`hold: 'foh'`, default): exact piecewise-linear Van Loan exponential
 *   matching `scipy.signal.lsim` to machine precision.
 * - Continuous callable inputs `u(t)`: 6th-order 3-point Gauss–Legendre exponential quadrature
 *   over exact `exp(A dt)` (unconditionally L-stable for arbitrarily stiff `A`).
 *
 * @param AInput - Square state matrix `A` (`n x n`)
 * @param BInput - Input matrix `B` (`n x m` or length-`n` vector)
 * @param CInput - Output matrix `C` (`p x n` or length-`n` vector)
 * @param DInput - Feedthrough matrix `D` (`p x m` or scalar broadcast)
 * @param uInput - Input forcing: `0`/omitted, constant scalar/vector, sampled array, or `(t) => u(t)`
 * @param tspanInput - `[t0, tf]` span or explicit non-decreasing time grid
 * @param x0Input - Optional initial state vector (length `n`, defaults to zeros)
 * @param options - Optional {@link StateSpaceOptions}
 * @returns The {@link StateSpaceSolution} `{ t, x, y, u, A, B, C, D }`
 */
export function statespace(
  AInput: NativeMatrixInput<number[][]>,
  BInput: NativeMatrixInput<number[][]> | ScientificVector,
  CInput: NativeMatrixInput<number[][]> | ScientificVector,
  DInput: NativeMatrixInput<number[][]> | number,
  uInput: StateSpaceInputForcing,
  tspanInput: ScientificVector,
  x0Input?: ScientificVector,
  options: StateSpaceOptions = {}
): StateSpaceSolution {
  const { A, B, C, D, n, m, p } = normalizeStateSpaceMatrices(AInput, BInput, CInput, DInput);
  const t = buildTimeGrid(tspanInput, options);
  const N = t.length;

  let x0: number[];
  if (x0Input === undefined) {
    x0 = new Array<number>(n).fill(0);
  } else {
    x0 = requireFiniteVector('statespace', 'x0', x0Input);
    if (x0.length !== n) {
      throw new RangeError(
        `statespace: x0 length (${x0.length}) must match state dimension (${n})`
      );
    }
  }

  const evalOutput = (xk: readonly number[], uk: readonly number[]): number[] => {
    const cx = matVec(C, xk);
    const du = matVec(D, uk);
    const out = new Array<number>(p);
    for (let i = 0; i < p; i++) out[i] = cx[i] + du[i];
    return out;
  };

  const toInputVec = (val: unknown, label: string): number[] => {
    if (typeof val === 'number') {
      if (!Number.isFinite(val)) throw new RangeError(`statespace: ${label} must be finite`);
      if (m !== 1) {
        throw new RangeError(`statespace: scalar input given for ${m}-input system`);
      }
      return [val];
    }
    if (Array.isArray(val)) {
      if (val.length !== m) {
        throw new RangeError(`statespace: ${label} length (${val.length}) must match m (${m})`);
      }
      const vec = new Array<number>(m);
      for (let j = 0; j < m; j++) {
        const entry: unknown = val[j];
        if (typeof entry !== 'number' || !Number.isFinite(entry)) {
          throw new RangeError(`statespace: ${label}[${j}] must be a finite number`);
        }
        vec[j] = entry;
      }
      return vec;
    }
    throw new TypeError(`statespace: ${label} must be a number or numeric array`);
  };

  // Detect uniform step size for caching matrixExpm blocks
  let isUniform = N >= 2;
  const dt0 = N >= 2 ? t[1] - t[0] : 0;
  for (let k = 2; k < N && isUniform; k++) {
    if (Math.abs(t[k] - t[k - 1] - dt0) > 1e-12 * Math.max(1, Math.abs(dt0))) {
      isUniform = false;
    }
  }

  const xTraj: number[][] = new Array<number[]>(N);
  const yTraj: number[][] = new Array<number[]>(N);
  const uTraj: number[][] = new Array<number[]>(N);
  xTraj[0] = x0.slice();

  // Mode A: Callable u(t) — 6th-order 3-point Gauss-Legendre exponential quadrature
  if (typeof uInput === 'function') {
    const fixedSubSteps = options.subSteps;
    if (fixedSubSteps !== undefined && (!Number.isInteger(fixedSubSteps) || fixedSubSteps < 1)) {
      throw new RangeError('statespace: subSteps must be a positive integer');
    }
    const subStepsFor = (dt: number): number =>
      fixedSubSteps ?? Math.max(8, Math.ceil(Math.abs(dt) * 24));
    uTraj[0] = toInputVec(uInput(t[0]), 'u(t0)');
    yTraj[0] = evalOutput(xTraj[0], uTraj[0]);

    const buildGlBlocks = (h: number) => {
      const phi = expmRows(A.map((row) => row.map((v) => v * h)));
      const qPhi = GL3_NODES.map((c) => expmRows(A.map((row) => row.map((v) => v * h * (1 - c)))));
      return { phi, qPhi };
    };
    const cachedSubSteps = isUniform && dt0 > 0 ? subStepsFor(dt0) : 0;
    const cachedBlocks = isUniform && dt0 > 0 ? buildGlBlocks(dt0 / cachedSubSteps) : null;

    let curX = x0.slice();
    for (let k = 0; k < N - 1; k++) {
      const dt = t[k + 1] - t[k];
      if (dt === 0) {
        xTraj[k + 1] = curX.slice();
      } else {
        const nSub = cachedBlocks !== null ? cachedSubSteps : subStepsFor(dt);
        const h = dt / nSub;
        const blocks = cachedBlocks ?? buildGlBlocks(h);
        for (let s = 0; s < nSub; s++) {
          const ts = t[k] + s * h;
          const nextX = matVec(blocks.phi, curX);
          for (let q = 0; q < 3; q++) {
            const uq = toInputVec(uInput(ts + GL3_NODES[q] * h), 'u(t)');
            const bu = matVec(B, uq);
            const contrib = matVec(blocks.qPhi[q], bu);
            const w = h * GL3_WEIGHTS[q];
            for (let i = 0; i < n; i++) nextX[i] += w * contrib[i];
          }
          curX = nextX;
        }
        xTraj[k + 1] = curX.slice();
      }
      uTraj[k + 1] = toInputVec(uInput(t[k + 1]), 'u(t)');
      yTraj[k + 1] = evalOutput(xTraj[k + 1], uTraj[k + 1]);
    }
    return { t, x: xTraj, y: yTraj, u: uTraj, A, B, C, D };
  }

  // Mode B: Sampled / constant / zero input
  let isConstant = false;
  let constU = new Array<number>(m).fill(0);
  if (uInput === null || uInput === undefined || uInput === 0) {
    isConstant = true;
    for (let k = 0; k < N; k++) uTraj[k] = constU.slice();
  } else if (typeof uInput === 'number') {
    isConstant = true;
    constU = toInputVec(uInput, 'u');
    for (let k = 0; k < N; k++) uTraj[k] = constU.slice();
  } else if (Array.isArray(uInput)) {
    if (uInput.length === N && (m === 1 || Array.isArray(uInput[0]))) {
      for (let k = 0; k < N; k++) {
        uTraj[k] = toInputVec(uInput[k], `u[${k}]`);
      }
    } else if (uInput.length === m && typeof uInput[0] === 'number') {
      isConstant = true;
      constU = toInputVec(uInput, 'u');
      for (let k = 0; k < N; k++) uTraj[k] = constU.slice();
    } else {
      throw new RangeError(
        `statespace: input array length (${uInput.length}) must match time grid length (${N}) or input dimension (${m})`
      );
    }
  } else {
    throw new TypeError('statespace: u must be a number, array, function, or null/undefined');
  }

  yTraj[0] = evalOutput(xTraj[0], uTraj[0]);

  const hold = isConstant ? 'zoh' : (options.hold ?? 'foh');
  if (hold !== 'zoh' && hold !== 'foh') {
    throw new TypeError(`statespace: hold must be 'foh' or 'zoh'`);
  }

  const buildZoh = (dt: number) => {
    const dim = n + m;
    const M: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) M[i][j] = A[i][j] * dt;
      for (let j = 0; j < m; j++) M[i][n + j] = B[i][j] * dt;
    }
    const E = expmRows(M);
    const phi = E.slice(0, n).map((row) => row.slice(0, n));
    const gamma = E.slice(0, n).map((row) => row.slice(n, n + m));
    return { phi, gamma };
  };

  const buildFoh = (dt: number) => {
    // Van Loan (n + 2m) x (n + 2m) block exponential for exact piecewise-linear u(t)
    const dim = n + 2 * m;
    const M: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) M[i][j] = A[i][j] * dt;
      for (let j = 0; j < m; j++) M[i][n + j] = B[i][j] * dt;
    }
    for (let j = 0; j < m; j++) M[n + j][n + m + j] = 1;
    const E = expmRows(M);
    const phi = E.slice(0, n).map((row) => row.slice(0, n));
    const g1 = E.slice(0, n).map((row) => row.slice(n, n + m));
    const g2 = E.slice(0, n).map((row) => row.slice(n + m, n + 2 * m));
    return { phi, g1, g2 };
  };

  const cachedZoh = hold === 'zoh' && isUniform && dt0 > 0 ? buildZoh(dt0) : null;
  const cachedFoh = hold === 'foh' && isUniform && dt0 > 0 ? buildFoh(dt0) : null;

  let curX = x0.slice();
  for (let k = 0; k < N - 1; k++) {
    const dt = t[k + 1] - t[k];
    if (dt === 0) {
      xTraj[k + 1] = curX.slice();
    } else if (hold === 'zoh') {
      const { phi, gamma } = cachedZoh ?? buildZoh(dt);
      const px = matVec(phi, curX);
      const gu = matVec(gamma, uTraj[k]);
      curX = px.map((v, i) => v + gu[i]);
      xTraj[k + 1] = curX.slice();
    } else {
      // Exact FOH: u(t_k + s*dt) = u_k + s*(u_{k+1} - u_k) for s in [0, 1]
      // x(t_{k+1}) = Phi x_k + G1 u_k + G2 (u_{k+1} - u_k)
      const { phi, g1, g2 } = cachedFoh ?? buildFoh(dt);
      const px = matVec(phi, curX);
      const du = uTraj[k + 1].map((v, j) => v - uTraj[k][j]);
      const term1 = matVec(g1, uTraj[k]);
      const term2 = matVec(g2, du);
      curX = px.map((v, i) => v + term1[i] + term2[i]);
      xTraj[k + 1] = curX.slice();
    }
    yTraj[k + 1] = evalOutput(xTraj[k + 1], uTraj[k + 1]);
  }

  return { t, x: xTraj, y: yTraj, u: uTraj, A, B, C, D };
}

// =============================================================================
// 3 & 4. Stiffb & Stiffr — Mathcad stiff ODE wrappers (Rows 8 & 9)
// =============================================================================

/** Options for Mathcad-compatible {@link Stiffb} and {@link Stiffr}. */
export interface MathcadStiffOptions extends ODEOptions {
  /** For `Stiffr`: Rosenbrock order (`2` = ode23s default, `4` = Hairer–Wanner RODAS). */
  order?: 2 | 4;
}

/** Result returned by Mathcad-style {@link Stiffb} and {@link Stiffr} calls. */
export interface MathcadODESolution {
  /** Time points (length `npoints + 1` for Mathcad form, or accepted steps for `solveODE` form). */
  t: number[];
  /** State vectors aligned with `t`. */
  y: number[][];
  /** Mathcad-style `(npoints + 1) x (dim + 1)` matrix with column 0 = `t` and columns `1..dim` = `y`. */
  matrix: number[][];
}

function runMathcadStiff(
  fnName: 'Stiffb' | 'Stiffr',
  solver: (
    f: ForcingFunction,
    tspan: unknown[],
    y0: unknown[],
    options?: ODEOptions
  ) => { t: number[]; y: number[][] },
  args: readonly unknown[]
): MathcadODESolution {
  // Overload A (MathTS solveODE order): (f, tspan, y0, options?)
  if (typeof args[0] === 'function') {
    const f = args[0] as ForcingFunction;
    const tspanRaw = args[1];
    const y0Raw = args[2];
    const opts = (args[3] as MathcadStiffOptions | undefined) ?? {};
    if (!Array.isArray(tspanRaw) || tspanRaw.length !== 2) {
      throw new TypeError(`${fnName}: tspan must be a 2-element numeric array [t0, tf]`);
    }
    const t0 = requireFiniteNumber(fnName, 'tspan[0]', tspanRaw[0]);
    const tf = requireFiniteNumber(fnName, 'tspan[1]', tspanRaw[1]);
    let y0: number[];
    if (typeof y0Raw === 'number') {
      y0 = [requireFiniteNumber(fnName, 'y0', y0Raw)];
    } else if (Array.isArray(y0Raw)) {
      y0 = requireFiniteVector(fnName, 'y0', [...(y0Raw as number[])]);
    } else {
      throw new TypeError(`${fnName}: y0 must be a number or numeric array`);
    }
    const sol = solver(f, [t0, tf], y0, opts);
    const matrix = sol.t.map((ti, idx) => [ti, ...sol.y[idx]]);
    return { t: sol.t, y: sol.y, matrix };
  }

  // Overload B (Mathcad positional order): (y0, x1, x2, npoints, D, J?, options?)
  const y0Arg = args[0];
  let y0: number[];
  if (typeof y0Arg === 'number') {
    y0 = [requireFiniteNumber(fnName, 'y0', y0Arg)];
  } else if (y0Arg !== null && typeof y0Arg === 'object') {
    y0 = requireFiniteVector(fnName, 'y0', y0Arg as ScientificVector);
  } else {
    throw new TypeError(`${fnName}: first argument must be initial state y0 or forcing function D`);
  }
  const x1 = requireFiniteNumber(fnName, 'x1', args[1]);
  const x2 = requireFiniteNumber(fnName, 'x2', args[2]);
  const npoints = requireFiniteNumber(fnName, 'npoints', args[3]);
  if (!Number.isInteger(npoints) || npoints < 1) {
    throw new RangeError(`${fnName}: npoints must be an integer >= 1`);
  }
  const D = args[4];
  if (typeof D !== 'function') {
    throw new TypeError(`${fnName}: D must be a derivative function (x, y) => dy/dx`);
  }
  const maybeJ = args[5];
  let jac: ((t: number, y: number[]) => number[][]) | undefined;
  let opts: MathcadStiffOptions = {};
  if (typeof maybeJ === 'function') {
    jac = maybeJ as (t: number, y: number[]) => number[][];
    opts = (args[6] as MathcadStiffOptions | undefined) ?? {};
  } else if (maybeJ !== undefined && maybeJ !== null && typeof maybeJ === 'object') {
    opts = maybeJ as MathcadStiffOptions;
    jac = typeof opts.jac === 'function' ? opts.jac : undefined;
  } else if (maybeJ !== undefined && maybeJ !== null) {
    throw new TypeError(`${fnName}: J must be a Jacobian function or options object`);
  }

  const dFn = D as (x: number, y: number[]) => number[] | number;
  const fVec = (t: number, y: number[]): number[] => {
    const r = dFn(t, y);
    return Array.isArray(r) ? r : [r];
  };
  const fForcing: ForcingFunction = (t, y) => fVec(Number(t), y as number[]);

  const sol = solver(fForcing, [x1, x2], y0, {
    tol: 1e-7,
    ...opts,
    ...(jac !== undefined ? { jac } : {}),
  });
  const tGrid = new Array<number>(npoints + 1);
  const step = (x2 - x1) / npoints;
  for (let i = 0; i <= npoints; i++) {
    tGrid[i] = i === npoints ? x2 : x1 + i * step;
  }
  const yGrid = _sampleTrajectoryHermite(fVec, sol.t, sol.y, tGrid);
  const matrix = tGrid.map((ti, idx) => [ti, ...yGrid[idx]]);
  return { t: tGrid, y: yGrid, matrix };
}

/**
 * Mathcad-compatible Stiff Bulirsch–Stoer ODE solver (`Stiffb`), backed by the Bader–Deuflhard
 * semi-implicit midpoint extrapolation solver ({@link stiffbSolve}).
 *
 * Accepts either:
 * - Mathcad signature: `Stiffb(y0, x1, x2, npoints, D, J?, options?)` — returns uniformly
 *   sampled `{ t, y, matrix }` across `npoints + 1` points from `x1` to `x2`.
 * - MathTS `solveODE` signature: `Stiffb(f, tspan, y0, options?)` — returns adaptive `{ t, y, matrix }`.
 *
 * @param args - Mathcad `(y0, x1, x2, npoints, D, J?, options?)` or `(f, tspan, y0, options?)`
 * @returns The {@link MathcadODESolution} `{ t, y, matrix }`
 */
export function Stiffb(
  y0: number | ScientificVector,
  x1: number,
  x2: number,
  npoints: number,
  D: (x: number, y: number[]) => number[] | number,
  J?: ((x: number, y: number[]) => number[][]) | MathcadStiffOptions,
  options?: MathcadStiffOptions
): MathcadODESolution;
export function Stiffb(
  f: ForcingFunction | ((t: number, y: number[]) => number[] | number),
  tspan: [number, number],
  y0: number | number[],
  options?: MathcadStiffOptions
): MathcadODESolution;
export function Stiffb(...args: unknown[]): MathcadODESolution {
  return runMathcadStiff('Stiffb', stiffbSolve, args);
}

/**
 * Mathcad-compatible Stiff Rosenbrock ODE solver (`Stiffr`), backed by MathTS's L-stable
 * Rosenbrock solver ({@link rosenbrockSolve}, or 4th-order {@link rodasSolve} with `{ order: 4 }`).
 *
 * Accepts either:
 * - Mathcad signature: `Stiffr(y0, x1, x2, npoints, D, J?, options?)` — returns uniformly
 *   sampled `{ t, y, matrix }` across `npoints + 1` points from `x1` to `x2`.
 * - MathTS `solveODE` signature: `Stiffr(f, tspan, y0, options?)` — returns adaptive `{ t, y, matrix }`.
 *
 * @param args - Mathcad `(y0, x1, x2, npoints, D, J?, options?)` or `(f, tspan, y0, options?)`
 * @returns The {@link MathcadODESolution} `{ t, y, matrix }`
 */
export function Stiffr(
  y0: number | ScientificVector,
  x1: number,
  x2: number,
  npoints: number,
  D: (x: number, y: number[]) => number[] | number,
  J?: ((x: number, y: number[]) => number[][]) | MathcadStiffOptions,
  options?: MathcadStiffOptions
): MathcadODESolution;
export function Stiffr(
  f: ForcingFunction | ((t: number, y: number[]) => number[] | number),
  tspan: [number, number],
  y0: number | number[],
  options?: MathcadStiffOptions
): MathcadODESolution;
export function Stiffr(...args: unknown[]): MathcadODESolution {
  const lastArg = args[args.length - 1];
  const useRodas =
    typeof lastArg === 'object' && lastArg !== null && Reflect.get(lastArg, 'order') === 4;
  return runMathcadStiff('Stiffr', useRodas ? rodasSolve : rosenbrockSolve, args);
}
