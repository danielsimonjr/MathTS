/**
 * Mathematica-compatible dynamical system simulation ({@link SystemModelSimulate}).
 *
 * Simulates continuous-time state-space models, discrete-time state-space models, SISO transfer
 * functions, and nonlinear ODE systems with parameter overrides, custom inputs, and dense
 * trajectory interpolation (`evaluate(t)` and `outputAt(t)`).
 *
 * @packageDocumentation
 */

import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { bdfSolve } from './bdf.js';
import { hermiteCubic } from './hermite-cubic.js';
import { _rk45PlainSolve, statespace, type StateSpaceInputForcing } from './mathcad-ode.js';
import { radauSolve } from './radau.js';
import { rodasSolve, rosenbrockSolve } from './stiff.js';
import { stiffbSolve } from './stiffb.js';
import type { ForcingFunction, ODEOptions, StepMonitorCallback, StepMonitorSpec } from './types.js';

/** State-space dynamical model accepted by {@link SystemModelSimulate}. */
export interface StateSpaceSystemModel {
  /** Optional model discriminant. */
  kind?: 'StateSpace' | 'SystemModel';
  /** State matrix `A` (`n x n`). */
  A: NativeMatrixInput<number[][]>;
  /** Input matrix `B` (`n x m` or length-`n` vector). */
  B: NativeMatrixInput<number[][]> | ScientificVector;
  /** Output matrix `C` (`p x n` or length-`n` vector). */
  C: NativeMatrixInput<number[][]> | ScientificVector;
  /** Feedthrough matrix `D` (`p x m` or scalar). */
  D: NativeMatrixInput<number[][]> | number;
  /** Default initial state vector `x0` (defaults to zeros). */
  x0?: ScientificVector;
  /** Default input forcing `u`. */
  input?: StateSpaceInputForcing;
  /** Sampling period `Ts > 0` for discrete-time state-space systems (omit or `0` for continuous). */
  sampleTime?: number;
  /** Optional default parameter map. */
  parameters?: Record<string, number>;
}

/** SISO transfer-function model accepted by {@link SystemModelSimulate}. */
export interface TransferFunctionSystemModel {
  /** Optional model discriminant. */
  kind?: 'TransferFunction';
  /** Numerator polynomial coefficients (descending powers of `s`). */
  num: ScientificVector;
  /** Denominator polynomial coefficients (descending powers of `s`). */
  den: ScientificVector;
  /** Default initial state vector in controllable canonical form. */
  x0?: ScientificVector;
  /** Default scalar input forcing. */
  input?: StateSpaceInputForcing;
  /** Optional default parameter map. */
  parameters?: Record<string, number>;
}

/** Nonlinear ODE system model accepted by {@link SystemModelSimulate}. */
export interface NonlinearOdeSystemModel {
  /** Optional model discriminant. */
  kind?: 'NonlinearODE' | 'ODE';
  /** State derivative `dx/dt = rhs(t, x, params)`. */
  rhs: (t: number, x: number[], params: Record<string, number>) => number[];
  /** Default initial state vector. */
  x0: ScientificVector;
  /** Optional output map `y = output(t, x, params)` (defaults to identity `x`). */
  output?: (t: number, x: number[], params: Record<string, number>) => number[];
  /** Optional analytic state Jacobian `∂rhs/∂x`. */
  jac?: (t: number, x: number[], params: Record<string, number>) => number[][];
  /** Optional default parameter map. */
  parameters?: Record<string, number>;
  /** Default integration method (default `'RK45'`). */
  method?: 'RK45' | 'Rosenbrock' | 'RODAS' | 'BDF' | 'Radau' | 'Stiffb' | 'Stiffr';
}

/** Supported model representations for {@link SystemModelSimulate}. */
export type SystemModelInput =
  StateSpaceSystemModel | TransferFunctionSystemModel | NonlinearOdeSystemModel;

/** Options for {@link SystemModelSimulate}. */
export interface SystemModelSimulateOptions {
  /** Override initial state vector `x0`. */
  initialValues?: ScientificVector;
  /** Override named model parameters. */
  parameterValues?: Record<string, number>;
  /** Override input forcing `u`. */
  input?: StateSpaceInputForcing;
  /** Integration method for nonlinear ODE models (default `'RK45'`). */
  method?: 'RK45' | 'Rosenbrock' | 'RODAS' | 'BDF' | 'Radau' | 'Stiffb' | 'Stiffr';
  /** Error tolerance for adaptive ODE integration (default `1e-8`). */
  tol?: number;
  /** Maximum accepted steps for ODE integration. */
  maxIter?: number;
  /** Number of uniform output intervals for continuous state-space models (default `100`). */
  nPoints?: number;
  /** Fixed output time step for state-space models. */
  dt?: number;
  /** Hold mode (`'foh'` or `'zoh'`) for sampled inputs in state-space models. */
  hold?: 'foh' | 'zoh';
  /** Optional step monitor callback or {@link StepMonitor} descriptor. */
  stepMonitor?: StepMonitorCallback | StepMonitorSpec;
  /** Mathematica-style alias for {@link stepMonitor}. */
  StepMonitor?: StepMonitorCallback | StepMonitorSpec;
}

/** Simulation trajectory result returned by {@link SystemModelSimulate}. */
export interface SystemModelSimulationResult {
  /** Simulation time points. */
  t: number[];
  /** State trajectory `x[k]`. */
  x: number[][];
  /** Output trajectory `y[k]`. */
  y: number[][];
  /** Input trajectory `u[k]` (empty rows for autonomous nonlinear ODE models). */
  u: number[][];
  /** Effective `[tStart, tEnd]` simulation interval. */
  tspan: [number, number];
  /** Method / engine used (`'expm'`, `'discrete'`, `'RK45'`, `'BDF'`, `'Stiffb'`, etc.). */
  method: string;
  /** Effective parameter values used in the simulation. */
  parameterValues: Record<string, number>;
  /** Interpolate the state vector at any time `tQuery` within `tspan`. */
  evaluate: (tQuery: number) => number[];
  /** Interpolate the output vector at any time `tQuery` within `tspan`. */
  outputAt: (tQuery: number) => number[];
}

function isStateSpaceModel(model: SystemModelInput): model is StateSpaceSystemModel {
  return 'A' in model && 'B' in model && 'C' in model && 'D' in model;
}

function isTransferFunctionModel(model: SystemModelInput): model is TransferFunctionSystemModel {
  return 'num' in model && 'den' in model;
}

function isNonlinearOdeModel(model: SystemModelInput): model is NonlinearOdeSystemModel {
  return 'rhs' in model && typeof model.rhs === 'function';
}

function sisoTfToStateSpace(
  numInput: ScientificVector,
  denInput: ScientificVector
): { A: number[][]; B: number[][]; C: number[][]; D: number[][] } {
  const numRaw = vectorCoordinates('SystemModelSimulate', numInput);
  const denRaw = vectorCoordinates('SystemModelSimulate', denInput);
  if (denRaw.length === 0 || !Number.isFinite(denRaw[0]) || denRaw[0] === 0) {
    throw new RangeError(
      'SystemModelSimulate: transfer-function denominator leading coefficient must be finite and non-zero'
    );
  }
  const a0 = denRaw[0];
  const an = denRaw.map((v) => v / a0);
  const bn = numRaw.map((v) => v / a0);
  if (bn.length > an.length) {
    throw new RangeError(
      'SystemModelSimulate: transfer function must be proper (deg(num) <= deg(den))'
    );
  }
  const n = an.length - 1;
  const padded = new Array<number>(an.length - bn.length).fill(0).concat(bn);
  const d0 = padded[0];
  if (n === 0) {
    return { A: [[0]], B: [[0]], C: [[0]], D: [[d0]] };
  }
  const A: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const B: number[][] = Array.from({ length: n }, () => [0]);
  const C: number[][] = [new Array<number>(n).fill(0)];
  for (let j = 0; j < n; j++) A[0][j] = -an[j + 1];
  for (let i = 1; i < n; i++) A[i][i - 1] = 1;
  B[0][0] = 1;
  for (let j = 0; j < n; j++) C[0][j] = padded[j + 1] - d0 * an[j + 1];
  return { A, B, C, D: [[d0]] };
}

function interpolateLinear(ts: readonly number[], vals: readonly number[][], tq: number): number[] {
  if (!Number.isFinite(tq)) {
    throw new RangeError('SystemModelSimulate.evaluate: query time must be finite');
  }
  const m = ts.length;
  if (m === 1 || tq <= ts[0]) return vals[0].slice();
  if (tq >= ts[m - 1]) return vals[m - 1].slice();
  let lo = 0;
  let hi = m - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (ts[mid] <= tq) lo = mid;
    else hi = mid;
  }
  const dt = ts[hi] - ts[lo];
  if (dt === 0) return vals[lo].slice();
  const alpha = (tq - ts[lo]) / dt;
  return vals[lo].map((v, i) => v + alpha * (vals[hi][i] - v));
}

function interpolateHermite(
  ts: readonly number[],
  xs: readonly number[][],
  f: (t: number, x: number[]) => number[],
  tq: number
): number[] {
  if (!Number.isFinite(tq)) {
    throw new RangeError('SystemModelSimulate.evaluate: query time must be finite');
  }
  const m = ts.length;
  if (m === 1 || tq <= ts[0]) return xs[0].slice();
  if (tq >= ts[m - 1]) return xs[m - 1].slice();
  let lo = 0;
  let hi = m - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (ts[mid] <= tq) lo = mid;
    else hi = mid;
  }
  return hermiteCubic(ts[lo], ts[hi], xs[lo], xs[hi], f(ts[lo], xs[lo]), f(ts[hi], xs[hi]), tq);
}

function matVecMul(M: readonly (readonly number[])[], v: readonly number[]): number[] {
  return M.map((row) => {
    let s = 0;
    for (let j = 0; j < v.length; j++) s += row[j] * v[j];
    return s;
  });
}

function simulateDiscreteStateSpace(
  model: StateSpaceSystemModel,
  tspan: [number, number],
  options: SystemModelSimulateOptions,
  params: Record<string, number>
): SystemModelSimulationResult {
  const Ts = model.sampleTime ?? 1;
  if (!Number.isFinite(Ts) || Ts <= 0) {
    throw new RangeError('SystemModelSimulate: sampleTime must be finite and positive');
  }
  const A = nativeMatrixRows(model.A);
  const n = A.length;
  const B =
    Array.isArray(model.B) && model.B.length > 0 && typeof model.B[0] === 'number'
      ? (model.B as readonly number[]).map((v) => [v])
      : nativeMatrixRows(model.B as NativeMatrixInput<number[][]>);
  const C =
    Array.isArray(model.C) && model.C.length > 0 && typeof model.C[0] === 'number'
      ? [model.C as number[]]
      : nativeMatrixRows(model.C as NativeMatrixInput<number[][]>);
  const m = B[0].length;
  const p = C.length;
  const D =
    typeof model.D === 'number'
      ? Array.from({ length: p }, () => new Array<number>(m).fill(model.D as number))
      : nativeMatrixRows(model.D);

  const [t0, tf] = tspan;
  const nSteps = Math.max(0, Math.floor((tf - t0) / Ts + 1e-12));
  const x0Raw = options.initialValues ?? model.x0;
  let curX = x0Raw
    ? vectorCoordinates('SystemModelSimulate', x0Raw).slice()
    : new Array<number>(n).fill(0);
  if (curX.length !== n) {
    throw new RangeError(
      `SystemModelSimulate: x0 length (${curX.length}) must match state dim (${n})`
    );
  }

  const uSrc = options.input !== undefined ? options.input : model.input;
  const evalU = (tk: number, k: number): number[] => {
    if (uSrc === undefined || uSrc === null || uSrc === 0) return new Array<number>(m).fill(0);
    if (typeof uSrc === 'number') return [uSrc];
    if (typeof uSrc === 'function') {
      const r = uSrc(tk);
      return typeof r === 'number' ? [r] : [...r];
    }
    if (Array.isArray(uSrc)) {
      const entry = uSrc[Math.min(k, uSrc.length - 1)];
      if (typeof entry === 'number') return m === 1 ? [entry] : [...(uSrc as readonly number[])];
      return [...(entry as readonly number[])];
    }
    return new Array<number>(m).fill(0);
  };

  const t: number[] = [];
  const x: number[][] = [];
  const y: number[][] = [];
  const u: number[][] = [];

  for (let k = 0; k <= nSteps; k++) {
    const tk = t0 + k * Ts;
    const uk = evalU(tk, k);
    const cx = matVecMul(C, curX);
    const du = matVecMul(D, uk);
    t.push(tk);
    x.push(curX.slice());
    y.push(cx.map((v, i) => v + du[i]));
    u.push(uk);
    if (k < nSteps) {
      const ax = matVecMul(A, curX);
      const bu = matVecMul(B, uk);
      curX = ax.map((v, i) => v + bu[i]);
    }
  }

  return {
    t,
    x,
    y,
    u,
    tspan: [t[0], t[t.length - 1]],
    method: 'discrete',
    parameterValues: params,
    evaluate: (tq) => interpolateLinear(t, x, tq),
    outputAt: (tq) => interpolateLinear(t, y, tq),
  };
}

/**
 * Simulate a dynamical system model over a time horizon (Mathematica `SystemModelSimulate` parity).
 *
 * Supports:
 * - Continuous-time state-space models `{ A, B, C, D, x0?, input? }` via exact `matrixExpm`
 *   ({@link statespace}).
 * - Discrete-time state-space models `{ A, B, C, D, sampleTime > 0, x0?, input? }` via exact
 *   state recurrence.
 * - SISO transfer-function models `{ num, den, x0?, input? }` converted to controllable canonical
 *   state space and simulated via `matrixExpm`.
 * - General nonlinear ODE models `{ rhs, x0, output?, jac?, parameters?, method? }` integrated
 *   with `RK45`, `Rosenbrock`, `RODAS`, `BDF`, `Radau`, `Stiffb`, or `Stiffr`.
 *
 * @param model - Dynamical system model descriptor ({@link SystemModelInput})
 * @param tspanInput - Final time `tmax` (shorthand for `[0, tmax]`), `[tmin, tmax]`, or explicit time grid
 * @param options - Optional {@link SystemModelSimulateOptions}
 * @returns The {@link SystemModelSimulationResult} with trajectories and dense `evaluate`/`outputAt`
 */
export function SystemModelSimulate(
  model: SystemModelInput,
  tspanInput: number | ScientificVector,
  options: SystemModelSimulateOptions = {}
): SystemModelSimulationResult {
  if (typeof model !== 'object' || model === null) {
    throw new TypeError('SystemModelSimulate: model must be a non-null model object');
  }

  let tspanGrid: number[];
  if (typeof tspanInput === 'number') {
    if (!Number.isFinite(tspanInput) || tspanInput < 0) {
      throw new RangeError('SystemModelSimulate: scalar tmax must be finite and >= 0');
    }
    tspanGrid = [0, tspanInput];
  } else {
    tspanGrid = vectorCoordinates('SystemModelSimulate', tspanInput);
    if (tspanGrid.length < 2 || !tspanGrid.every(Number.isFinite)) {
      throw new RangeError('SystemModelSimulate: tspan must contain at least 2 finite time values');
    }
  }
  const tBounds: [number, number] = [tspanGrid[0], tspanGrid[tspanGrid.length - 1]];
  const params: Record<string, number> = {
    ...(model.parameters ?? {}),
    ...(options.parameterValues ?? {}),
  };

  // 1. State-space model (continuous or discrete)
  if (isStateSpaceModel(model)) {
    if (model.sampleTime !== undefined && model.sampleTime > 0) {
      return simulateDiscreteStateSpace(model, tBounds, options, params);
    }
    const u = options.input !== undefined ? options.input : model.input;
    const x0 = options.initialValues ?? model.x0;
    const res = statespace(model.A, model.B, model.C, model.D, u, tspanGrid, x0, {
      nPoints: options.nPoints,
      dt: options.dt,
      hold: options.hold,
    });
    return {
      t: res.t,
      x: res.x,
      y: res.y,
      u: res.u,
      tspan: [res.t[0], res.t[res.t.length - 1]],
      method: 'expm',
      parameterValues: params,
      evaluate: (tq) => interpolateLinear(res.t, res.x, tq),
      outputAt: (tq) => interpolateLinear(res.t, res.y, tq),
    };
  }

  // 2. Transfer-function model
  if (isTransferFunctionModel(model)) {
    const ss = sisoTfToStateSpace(model.num, model.den);
    const u = options.input !== undefined ? options.input : model.input;
    const x0 = options.initialValues ?? model.x0;
    const res = statespace(ss.A, ss.B, ss.C, ss.D, u, tspanGrid, x0, {
      nPoints: options.nPoints,
      dt: options.dt,
      hold: options.hold,
    });
    return {
      t: res.t,
      x: res.x,
      y: res.y,
      u: res.u,
      tspan: [res.t[0], res.t[res.t.length - 1]],
      method: 'expm',
      parameterValues: params,
      evaluate: (tq) => interpolateLinear(res.t, res.x, tq),
      outputAt: (tq) => interpolateLinear(res.t, res.y, tq),
    };
  }

  // 3. Nonlinear ODE system model
  if (isNonlinearOdeModel(model)) {
    const x0 = vectorCoordinates('SystemModelSimulate', options.initialValues ?? model.x0);
    if (x0.length === 0 || !x0.every(Number.isFinite)) {
      throw new RangeError(
        'SystemModelSimulate: initial state x0 must be a non-empty finite vector'
      );
    }
    const method = options.method ?? model.method ?? 'RK45';
    const rhsBound = (tVal: number, xVal: number[]): number[] => model.rhs(tVal, xVal, params);
    const fForcing: ForcingFunction = (tVal, xVal) => rhsBound(Number(tVal), xVal as number[]);
    const jacBound = model.jac
      ? (tVal: number, xVal: number[]): number[][] => model.jac!(tVal, xVal, params)
      : undefined;
    const odeOpts: ODEOptions = {
      tol: options.tol ?? 1e-8,
      maxIter: options.maxIter,
      jac: jacBound,
      stepMonitor: options.stepMonitor ?? options.StepMonitor,
    };

    let sol: { t: number[]; y: number[][] };
    switch (method) {
      case 'RK45':
        sol = _rk45PlainSolve(rhsBound, tBounds, x0, odeOpts);
        break;
      case 'Rosenbrock':
      case 'Stiffr':
        sol = rosenbrockSolve(fForcing, tBounds, x0, odeOpts);
        break;
      case 'RODAS':
        sol = rodasSolve(fForcing, tBounds, x0, odeOpts);
        break;
      case 'BDF':
        sol = bdfSolve(fForcing, tBounds, x0, odeOpts);
        break;
      case 'Radau':
        sol = radauSolve(fForcing, tBounds, x0, odeOpts);
        break;
      case 'Stiffb':
        sol = stiffbSolve(fForcing, tBounds, x0, odeOpts);
        break;
      default:
        throw new RangeError(`SystemModelSimulate: unsupported method "${String(method)}"`);
    }

    const outFn = model.output
      ? (tVal: number, xVal: number[]): number[] => model.output!(tVal, xVal, params)
      : (_tVal: number, xVal: number[]): number[] => xVal.slice();

    const yTraj = sol.t.map((tk, idx) => outFn(tk, sol.y[idx]));
    const emptyU = sol.t.map(() => []);

    return {
      t: sol.t,
      x: sol.y,
      y: yTraj,
      u: emptyU,
      tspan: tBounds,
      method,
      parameterValues: params,
      evaluate: (tq) => interpolateHermite(sol.t, sol.y, rhsBound, tq),
      outputAt: (tq) => outFn(tq, interpolateHermite(sol.t, sol.y, rhsBound, tq)),
    };
  }

  throw new TypeError(
    'SystemModelSimulate: model must specify state-space { A, B, C, D }, transfer function { num, den }, or nonlinear ODE { rhs, x0 }'
  );
}
