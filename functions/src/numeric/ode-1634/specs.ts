/**
 * MATLAB/SciPy ODE specification helpers (`odeEvent`, `odeJacobian`, `odeMassMatrix`,
 * `odeDelay`, `evaluationMonitor`) and shared numerical utilities (input validation,
 * graph-colored sparse finite-difference Jacobians, linear solvers, and continuous
 * event detection) for #1634.
 *
 * @packageDocumentation
 */

import { DenseMatrix, lu, luSolve } from '@danielsimonjr/mathts-matrix';
import type {
  EvaluationMonitorFn,
  EvaluationMonitorHandle,
  EvaluationMonitorRecord,
  MassStateDependence,
  OdeDelaySpec,
  OdeEventFunction,
  OdeEventOptions,
  OdeEventSpec,
  OdeEventsInput,
  OdeJacobianFn,
  OdeJacobianOptions,
  OdeJacobianSpec,
  OdeMassMatrixOptions,
  OdeMassMatrixSpec,
  OdeRhs,
  StepInterpolant,
} from './types.js';

const LU_ROUTE_THRESHOLD = 8;

/**
 * Construct a normalized ODE event descriptor (MATLAB `odeEvent` parity).
 *
 * Accepts either a MATLAB-style options object (`{ EventFcn, Direction, Response, CallbackFcn }`)
 * or a function `(t, y) => number` with optional `{ terminal, direction, response, callback }`.
 *
 * @param specOrFn - Event options object or scalar event function `g(t, y)`.
 * @param opts - Optional overrides when the first argument is a function.
 * @returns Normalized {@link OdeEventSpec} (or array of specs when `EventFcn` returns multiple values).
 */
export function odeEvent(
  specOrFn: OdeEventOptions | ((t: number, y: number[]) => number),
  opts?: Omit<OdeEventOptions, 'EventFcn' | 'event'>
): OdeEventSpec {
  const isFn = typeof specOrFn === 'function';
  if (!isFn && (!specOrFn || typeof specOrFn !== 'object')) {
    throw new TypeError('odeEvent: expected an event function or an options object');
  }
  const raw: OdeEventOptions = isFn ? { ...(opts ?? {}), event: specOrFn } : specOrFn;
  const fn = raw.EventFcn ?? raw.event;
  if (typeof fn !== 'function') {
    throw new TypeError('odeEvent: "EventFcn" (or "event") must be a function');
  }

  const rawDir = raw.Direction ?? raw.direction ?? 0;
  let direction = 0;
  if (rawDir === 'ascending' || rawDir === 1) direction = 1;
  else if (rawDir === 'descending' || rawDir === -1) direction = -1;
  else if (rawDir === 'both' || rawDir === 0) direction = 0;
  else if (typeof rawDir === 'number' && Number.isFinite(rawDir)) direction = Math.sign(rawDir);
  else {
    throw new TypeError(
      'odeEvent: "Direction" must be "both", "ascending", "descending", 0, 1, or -1'
    );
  }

  const response = raw.Response ?? raw.response;
  if (
    response !== undefined &&
    response !== 'proceed' &&
    response !== 'stop' &&
    response !== 'callback'
  ) {
    throw new TypeError('odeEvent: "Response" must be "proceed", "stop", or "callback"');
  }

  let terminal: boolean | number = raw.terminal ?? false;
  if (response === 'stop') terminal = true;
  else if (response === 'proceed' && raw.terminal === undefined) terminal = false;

  const scalarEvent = (t: number, y: number[]): number => {
    const v = fn(t, y);
    return Array.isArray(v) ? v[0] : v;
  };

  return {
    event: scalarEvent,
    terminal,
    direction,
    response: response ?? (terminal ? 'stop' : 'proceed'),
    callback: raw.CallbackFcn,
  };
}

/**
 * Construct a normalized Jacobian specification (MATLAB `odeJacobian` parity).
 *
 * Supports an analytic Jacobian function `(t, y) => number[][]`, a constant Jacobian
 * matrix, a binary sparsity pattern matrix for Curtis-Powell-Reid graph-colored
 * compressed finite differencing, and a `vectorized` flag.
 *
 * @param specOrJac - Options object, analytic Jacobian function, or constant `n x n` matrix.
 * @param opts - Optional sparsity pattern / vectorized flags when first argument is a function or matrix.
 * @returns Normalized {@link OdeJacobianSpec}.
 */
export function odeJacobian(
  specOrJac: OdeJacobianOptions | OdeJacobianFn | number[][],
  opts?: Omit<OdeJacobianOptions, 'Jacobian' | 'jacobian'>
): OdeJacobianSpec {
  if (typeof specOrJac === 'function' || Array.isArray(specOrJac)) {
    return odeJacobian({ ...(opts ?? {}), Jacobian: specOrJac });
  }
  if (!specOrJac || typeof specOrJac !== 'object') {
    throw new TypeError(
      'odeJacobian: expected a Jacobian function, constant matrix, or options object'
    );
  }
  const jac = specOrJac.Jacobian ?? specOrJac.jacobian;
  const pattern = specOrJac.SparsityPattern ?? specOrJac.sparsityPattern;
  const vectorized = Boolean(specOrJac.Vectorized ?? specOrJac.vectorized ?? false);
  if (jac !== undefined && typeof jac !== 'function' && !Array.isArray(jac)) {
    throw new TypeError('odeJacobian: "Jacobian" must be a function or a 2D numeric matrix');
  }
  if (pattern !== undefined && !Array.isArray(pattern)) {
    throw new TypeError('odeJacobian: "SparsityPattern" must be a 2D numeric matrix');
  }
  return {
    jacobian: jac,
    sparsityPattern: pattern,
    vectorized,
  };
}

/**
 * Construct a normalized mass matrix specification for `M(t, y) y' = f(t, y)`
 * (MATLAB `odeMassMatrix` parity).
 *
 * @param specOrMatrix - Constant matrix `M`, callable `M(t, y)`, or MATLAB options object.
 * @param opts - Optional state-dependence and singularity flags when first arg is a matrix/function.
 * @returns Normalized {@link OdeMassMatrixSpec}.
 */
export function odeMassMatrix(
  specOrMatrix: OdeMassMatrixOptions | number[][] | ((t: number, y: number[]) => number[][]),
  opts?: Omit<OdeMassMatrixOptions, 'MassMatrix' | 'massMatrix'>
): OdeMassMatrixSpec {
  if (Array.isArray(specOrMatrix) || typeof specOrMatrix === 'function') {
    return odeMassMatrix({ ...(opts ?? {}), MassMatrix: specOrMatrix });
  }
  if (!specOrMatrix || typeof specOrMatrix !== 'object') {
    throw new TypeError('odeMassMatrix: expected a matrix, function, or options object');
  }
  const mm = specOrMatrix.MassMatrix ?? specOrMatrix.massMatrix;
  if (!Array.isArray(mm) && typeof mm !== 'function') {
    throw new TypeError('odeMassMatrix: "MassMatrix" must be a 2D matrix or function (t, y) => M');
  }
  const constant = Array.isArray(mm);
  const stateDependence: MassStateDependence =
    specOrMatrix.StateDependence ?? specOrMatrix.stateDependence ?? (constant ? 'none' : 'weak');
  if (stateDependence !== 'none' && stateDependence !== 'weak' && stateDependence !== 'strong') {
    throw new TypeError('odeMassMatrix: "StateDependence" must be "none", "weak", or "strong"');
  }
  const rawSing = specOrMatrix.Singular ?? specOrMatrix.singular ?? 'maybe';
  const singular: 'yes' | 'no' | 'maybe' =
    rawSing === true ? 'yes' : rawSing === false ? 'no' : rawSing;
  if (singular !== 'yes' && singular !== 'no' && singular !== 'maybe') {
    throw new TypeError('odeMassMatrix: "Singular" must be "yes", "no", "maybe", or boolean');
  }
  return {
    massMatrix: mm,
    stateDependence,
    singular,
    constant,
  };
}

/**
 * Construct a normalized delay specification (MATLAB `odeDelay` parity) supporting
 * constant lags, state-dependent delays, neutral derivative delays, and distributed delays.
 *
 * @param spec - Constant lags array, delay function `(t, y) => number[]`, or full {@link OdeDelaySpec}.
 * @returns Normalized {@link OdeDelaySpec}.
 */
export function odeDelay(
  spec: number | number[] | ((t: number, y: number[]) => number[]) | OdeDelaySpec
): OdeDelaySpec {
  if (typeof spec === 'number') {
    if (!Number.isFinite(spec) || spec <= 0) {
      throw new RangeError('odeDelay: constant lag must be finite and positive');
    }
    return { type: 'constant', lags: [spec] };
  }
  if (Array.isArray(spec)) {
    if (
      spec.length === 0 ||
      !spec.every((v) => typeof v === 'number' && Number.isFinite(v) && v > 0)
    ) {
      throw new RangeError('odeDelay: constant lags must be non-empty positive finite numbers');
    }
    return { type: 'constant', lags: spec.slice() };
  }
  if (typeof spec === 'function') {
    return { type: 'state-dependent', delayFn: spec };
  }
  if (!spec || typeof spec !== 'object') {
    throw new TypeError('odeDelay: expected lag(s), delay function, or delay specification object');
  }
  if (
    spec.type !== 'constant' &&
    spec.type !== 'state-dependent' &&
    spec.type !== 'neutral' &&
    spec.type !== 'distributed'
  ) {
    throw new TypeError(
      'odeDelay: "type" must be "constant", "state-dependent", "neutral", or "distributed"'
    );
  }
  if (spec.type === 'distributed') {
    if (
      !spec.distributedBounds ||
      spec.distributedBounds.length !== 2 ||
      !Number.isFinite(spec.distributedBounds[0]) ||
      !Number.isFinite(spec.distributedBounds[1]) ||
      spec.distributedBounds[0] < 0 ||
      spec.distributedBounds[1] <= spec.distributedBounds[0]
    ) {
      throw new RangeError(
        'odeDelay: distributed delay requires finite bounds [tauMin, tauMax] with 0 <= tauMin < tauMax'
      );
    }
  }
  return { ...spec };
}

/**
 * Create an evaluation monitor handle (Mathematica `EvaluationMonitor` parity) that records
 * `(t, y, step, stage)` snapshots during ODE/BVP/DDE/DAE integration and optionally invokes
 * a user callback.
 *
 * @param userCallback - Optional callback invoked on each monitored step/evaluation.
 * @returns The {@link EvaluationMonitorHandle} with `.callback`, `.records`, and `.clear()`.
 */
export function evaluationMonitor(userCallback?: EvaluationMonitorFn): EvaluationMonitorHandle {
  if (userCallback !== undefined && typeof userCallback !== 'function') {
    throw new TypeError('evaluationMonitor: callback must be a function');
  }
  const records: EvaluationMonitorRecord[] = [];
  const callback: EvaluationMonitorFn = (t, y, info) => {
    const snap = y.slice();
    records.push({ t, y: snap, step: info?.step, stage: info?.stage });
    if (userCallback) userCallback(t, snap, info);
  };
  return {
    callback,
    records,
    clear(): void {
      records.length = 0;
    },
  };
}

// =============================================================================
// Shared internal validation, linear algebra, Jacobian, and event helpers
// =============================================================================

/** Reject unknown option keys with a descriptive `TypeError`. */
export function validateNoUnknownKeys(
  caller: string,
  options: Record<string, unknown>,
  allowed: ReadonlySet<string>
): void {
  for (const key of Object.keys(options)) {
    if (!allowed.has(key)) {
      throw new TypeError(`${caller}: unknown option "${key}"`);
    }
  }
}

/** Validate a finite numeric 2-element time span `[t0, tf]`. */
export function validateTspan(caller: string, tspan: readonly number[]): [number, number] {
  if (!Array.isArray(tspan) || tspan.length !== 2) {
    throw new TypeError(`${caller}: tspan must be a 2-element numeric array [tStart, tEnd]`);
  }
  const [t0, tf] = tspan;
  if (typeof t0 !== 'number' || typeof tf !== 'number') {
    throw new TypeError(`${caller}: tspan entries must be numbers`);
  }
  if (!Number.isFinite(t0) || !Number.isFinite(tf)) {
    throw new RangeError(`${caller}: tspan entries must be finite numbers`);
  }
  return [t0, tf];
}

/** Validate and normalize an initial state scalar or vector to a finite `number[]`. */
export function validateY0(caller: string, y0: number | readonly number[]): number[] {
  const arr = typeof y0 === 'number' ? [y0] : Array.isArray(y0) ? y0.slice() : null;
  if (arr === null || arr.length === 0) {
    throw new TypeError(`${caller}: y0 must be a finite number or non-empty numeric array`);
  }
  for (let i = 0; i < arr.length; i++) {
    if (typeof arr[i] !== 'number') {
      throw new TypeError(`${caller}: y0[${i}] must be a number`);
    }
    if (!Number.isFinite(arr[i])) {
      throw new RangeError(`${caller}: y0 must contain finite numbers`);
    }
  }
  return arr;
}

/** Validate relative and absolute tolerances, expanding scalar `atol` to length `n`. */
export function resolveTolerances(
  caller: string,
  n: number,
  rtolIn: number | undefined,
  atolIn: number | readonly number[] | undefined,
  tolIn: number | undefined,
  defaultRtol = 1e-3,
  defaultAtol = 1e-6
): { rtol: number; atol: number[] } {
  const rtol = rtolIn ?? tolIn ?? defaultRtol;
  if (typeof rtol !== 'number' || !Number.isFinite(rtol) || rtol <= 0) {
    throw new RangeError(`${caller}: rtol must be a finite positive number`);
  }
  const effRtol = Math.max(rtol, 100 * Number.EPSILON);
  if (atolIn === undefined) {
    const scalarAtol = tolIn !== undefined ? tolIn * 1e-3 : defaultAtol;
    return { rtol: effRtol, atol: new Array<number>(n).fill(scalarAtol) };
  }
  if (typeof atolIn === 'number') {
    if (!Number.isFinite(atolIn) || atolIn < 0) {
      throw new RangeError(`${caller}: atol must be a finite non-negative number`);
    }
    return { rtol: effRtol, atol: new Array<number>(n).fill(atolIn) };
  }
  if (!Array.isArray(atolIn) || atolIn.length !== n) {
    throw new RangeError(`${caller}: atol array length must match state dimension (${n})`);
  }
  const atol = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const v = atolIn[i];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
      throw new RangeError(`${caller}: atol[${i}] must be a finite non-negative number`);
    }
    atol[i] = v;
  }
  return { rtol: effRtol, atol };
}

/** Validate `tEval` array lies monotonically within `[t0, tf]`. */
export function validateTEval(
  caller: string,
  tEval: readonly number[],
  t0: number,
  tf: number
): number[] {
  if (!Array.isArray(tEval)) {
    throw new TypeError(`${caller}: tEval must be an array of numbers`);
  }
  const dir = tf >= t0 ? 1 : -1;
  const lo = Math.min(t0, tf);
  const hi = Math.max(t0, tf);
  const out = new Array<number>(tEval.length);
  for (let i = 0; i < tEval.length; i++) {
    const v = tEval[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new RangeError(`${caller}: tEval entries must be finite numbers`);
    }
    if (v < lo || v > hi) {
      throw new RangeError(`${caller}: tEval[${i}] = ${v} lies outside tspan [${t0}, ${tf}]`);
    }
    if (i > 0 && dir * (v - tEval[i - 1]) < 0) {
      throw new RangeError(`${caller}: tEval must be sorted in integration direction`);
    }
    out[i] = v;
  }
  return out;
}

/** Coerce scalar-or-vector RHS return to a fresh `number[]` of expected length `n`. */
export function coerceRhs(val: number[] | number, n: number): number[] {
  if (typeof val === 'number') {
    if (n !== 1) {
      throw new RangeError(`ODE RHS returned a scalar for ${n}-dimensional system`);
    }
    return [val];
  }
  if (!Array.isArray(val) || val.length !== n) {
    throw new RangeError(
      `ODE RHS returned length ${Array.isArray(val) ? val.length : 'non-array'}, expected ${n}`
    );
  }
  return val.slice();
}

/** Weighted RMS norm `sqrt(mean((v[i] / scale[i])^2))`. */
export function wrmsNorm(v: readonly number[], scale: readonly number[]): number {
  const n = v.length;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const q = v[i] / scale[i];
    sum += q * q;
  }
  return Math.sqrt(sum / n);
}

/** Hairer & Wanner II.4 / SciPy `select_initial_step` with component-wise `atol`. */
export function selectInitialStep(
  f: (t: number, y: number[]) => number[],
  t0: number,
  y0: readonly number[],
  f0: readonly number[],
  tBound: number,
  order: number,
  rtol: number,
  atol: readonly number[],
  maxStep: number
): { hAbs: number; nfev: number } {
  const n = y0.length;
  const intervalLength = Math.abs(tBound - t0);
  if (intervalLength === 0) return { hAbs: 0, nfev: 0 };
  const dir = tBound >= t0 ? 1 : -1;
  const scale = y0.map((v, i) => atol[i] + Math.abs(v) * rtol);
  const d0 = wrmsNorm(y0, scale);
  const d1 = wrmsNorm(f0, scale);
  const h0 = d0 < 1e-5 || d1 < 1e-5 ? 1e-6 : 0.01 * (d0 / d1);
  const y1 = new Array<number>(n);
  for (let i = 0; i < n; i++) y1[i] = y0[i] + h0 * dir * f0[i];
  const f1 = f(t0 + h0 * dir, y1);
  const diff = new Array<number>(n);
  for (let i = 0; i < n; i++) diff[i] = f1[i] - f0[i];
  const d2 = wrmsNorm(diff, scale) / h0;
  let h1: number;
  if (d1 <= 1e-15 && d2 <= 1e-15) {
    h1 = Math.max(1e-6, h0 * 1e-3);
  } else {
    h1 = Math.pow(0.01 / Math.max(d1, d2), 1 / (order + 1));
  }
  const hAbs = Math.min(100 * h0, h1, intervalLength, maxStep);
  return {
    hAbs: Number.isFinite(hAbs) && hAbs > 0 ? hAbs : Math.min(1e-6, intervalLength),
    nfev: 1,
  };
}

/** Inline partial-pivoting Gaussian elimination for small dense linear systems. */
function inlineLuSolve(A: readonly (readonly number[])[], b: readonly number[]): number[] | null {
  const n = b.length;
  const M = A.map((r) => r.slice());
  const x = b.slice();
  for (let k = 0; k < n; k++) {
    let piv = k;
    let maxVal = Math.abs(M[k][k]);
    for (let i = k + 1; i < n; i++) {
      const av = Math.abs(M[i][k]);
      if (av > maxVal) {
        maxVal = av;
        piv = i;
      }
    }
    if (maxVal === 0 || !Number.isFinite(maxVal)) return null;
    if (piv !== k) {
      [M[k], M[piv]] = [M[piv], M[k]];
      [x[k], x[piv]] = [x[piv], x[k]];
    }
    const akk = M[k][k];
    for (let i = k + 1; i < n; i++) {
      const factor = M[i][k] / akk;
      M[i][k] = 0;
      for (let j = k + 1; j < n; j++) M[i][j] -= factor * M[k][j];
      x[i] -= factor * x[k];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = x[i];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    const d = M[i][i];
    if (d === 0 || !Number.isFinite(d)) return null;
    x[i] = s / d;
  }
  return x;
}

/** Solve `A x = b`, returning `null` if `A` is singular. */
export function solveOdeLinearSystem(
  A: readonly (readonly number[])[],
  b: readonly number[]
): number[] | null {
  const n = b.length;
  if (n < LU_ROUTE_THRESHOLD) {
    return inlineLuSolve(A, b);
  }
  try {
    const fac = lu(DenseMatrix.fromArray(A.map((r) => r.slice())));
    return luSolve(fac, b.slice());
  } catch {
    return null;
  }
}

/** Factor `A` once and return a reusable solver `(b) => x | null` (null if singular). */
export function factorLinearSystem(
  A: readonly (readonly number[])[]
): ((b: readonly number[]) => number[] | null) | null {
  const n = A.length;
  if (n < LU_ROUTE_THRESHOLD) {
    // Factor in-place LU with partial pivoting once for reuse across RHS solves
    const U = A.map((r) => r.slice());
    const L: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
    );
    const perm = Array.from({ length: n }, (_, i) => i);
    for (let k = 0; k < n; k++) {
      let piv = k;
      let maxVal = Math.abs(U[k][k]);
      for (let i = k + 1; i < n; i++) {
        const av = Math.abs(U[i][k]);
        if (av > maxVal) {
          maxVal = av;
          piv = i;
        }
      }
      if (maxVal === 0 || !Number.isFinite(maxVal)) return null;
      if (piv !== k) {
        [U[k], U[piv]] = [U[piv], U[k]];
        [perm[k], perm[piv]] = [perm[piv], perm[k]];
        for (let j = 0; j < k; j++) {
          [L[k][j], L[piv][j]] = [L[piv][j], L[k][j]];
        }
      }
      const ukk = U[k][k];
      for (let i = k + 1; i < n; i++) {
        const factor = U[i][k] / ukk;
        L[i][k] = factor;
        U[i][k] = 0;
        for (let j = k + 1; j < n; j++) U[i][j] -= factor * U[k][j];
      }
    }
    return (b: readonly number[]): number[] | null => {
      const y = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        let s = b[perm[i]];
        for (let j = 0; j < i; j++) s -= L[i][j] * y[j];
        y[i] = s;
      }
      const x = new Array<number>(n);
      for (let i = n - 1; i >= 0; i--) {
        let s = y[i];
        for (let j = i + 1; j < n; j++) s -= U[i][j] * x[j];
        const d = U[i][i];
        if (d === 0 || !Number.isFinite(d)) return null;
        x[i] = s / d;
      }
      return x;
    };
  }
  try {
    const fac = lu(DenseMatrix.fromArray(A.map((r) => r.slice())));
    return (b: readonly number[]): number[] | null => {
      try {
        return luSolve(fac, b.slice());
      } catch {
        return null;
      }
    };
  } catch {
    return null;
  }
}

/**
 * Curtis-Powell-Reid greedy column coloring for a sparsity pattern `S` (`n x n`).
 * Columns in the same color group share no common nonzero row, so one perturbed
 * RHS evaluation simultaneously determines all columns in that group.
 */
export function colorSparsityColumns(pattern: readonly (readonly number[])[]): number[][] {
  const n = pattern.length;
  const groups: number[][] = [];
  const colRows: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (pattern[i][j] !== 0) colRows[j].add(i);
    }
  }
  for (let j = 0; j < n; j++) {
    let placed = false;
    for (const grp of groups) {
      let conflict = false;
      for (const existing of grp) {
        for (const r of colRows[j]) {
          if (colRows[existing].has(r)) {
            conflict = true;
            break;
          }
        }
        if (conflict) break;
      }
      if (!conflict) {
        grp.push(j);
        placed = true;
        break;
      }
    }
    if (!placed) groups.push([j]);
  }
  return groups;
}

/** Normalize a user `jac` option (function, matrix, or `OdeJacobianSpec`) plus `jacSparsity`/`vectorized`. */
export function normalizeJacobianSpec(
  jac: OdeJacobianFn | number[][] | OdeJacobianSpec | undefined,
  jacSparsity?: number[][],
  vectorized?: boolean
): OdeJacobianSpec {
  if (jac && typeof jac === 'object' && !Array.isArray(jac)) {
    return {
      jacobian: jac.jacobian,
      sparsityPattern: jac.sparsityPattern ?? jacSparsity,
      vectorized: jac.vectorized ?? vectorized ?? false,
    };
  }
  return {
    jacobian: jac,
    sparsityPattern: jacSparsity,
    vectorized: vectorized ?? false,
  };
}

/**
 * Compute Jacobian `J = df/dy` at `(t, y)` honoring analytic `jac`, constant matrix,
 * vectorized `f(t, Y)`, and sparse Curtis-Powell-Reid graph coloring when provided.
 */
export function computeOdeJacobian(
  f: (t: number, y: number[]) => number[],
  t: number,
  y: readonly number[],
  f0: readonly number[],
  spec: OdeJacobianSpec,
  rawVectorizedFun?: (t: number, Y: number[][]) => number[][]
): { J: number[][]; nfev: number; njev: number } {
  const n = y.length;
  if (spec.jacobian !== undefined) {
    const J = Array.isArray(spec.jacobian)
      ? spec.jacobian.map((r) => r.slice())
      : spec.jacobian(t, y.slice());
    if (
      !Array.isArray(J) ||
      J.length !== n ||
      !J.every((r) => Array.isArray(r) && r.length === n)
    ) {
      throw new RangeError(`Jacobian must have shape ${n}x${n}`);
    }
    return { J, nfev: 0, njev: 1 };
  }

  const eps = Math.sqrt(Number.EPSILON);
  const J: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));

  // Sparse compressed finite differences via Curtis-Powell-Reid column coloring
  if (spec.sparsityPattern) {
    const pattern = spec.sparsityPattern;
    if (pattern.length !== n || !pattern.every((r) => r.length === n)) {
      throw new RangeError(`Sparsity pattern must have shape ${n}x${n}`);
    }
    const groups = colorSparsityColumns(pattern);
    if (spec.vectorized && rawVectorizedFun && groups.length > 0) {
      const m = groups.length;
      const Y: number[][] = Array.from({ length: n }, (_, i) => new Array<number>(m).fill(y[i]));
      const hsList: Array<Map<number, number>> = [];
      for (let gIdx = 0; gIdx < m; gIdx++) {
        const hs = new Map<number, number>();
        for (const j of groups[gIdx]) {
          const h = eps * Math.max(1, Math.abs(y[j]));
          Y[j][gIdx] = y[j] + h;
          hs.set(j, Y[j][gIdx] - y[j]);
        }
        hsList.push(hs);
      }
      const F = rawVectorizedFun(t, Y);
      for (let gIdx = 0; gIdx < m; gIdx++) {
        const hs = hsList[gIdx];
        for (const j of groups[gIdx]) {
          const h = hs.get(j) ?? eps;
          for (let i = 0; i < n; i++) {
            if (pattern[i][j] !== 0) {
              J[i][j] = (F[i][gIdx] - f0[i]) / h;
            }
          }
        }
      }
      return { J, nfev: 1, njev: 0 };
    }

    let nfev = 0;
    for (const grp of groups) {
      const yPert = y.slice();
      const hs = new Map<number, number>();
      for (const j of grp) {
        const h = eps * Math.max(1, Math.abs(y[j]));
        yPert[j] = y[j] + h;
        hs.set(j, yPert[j] - y[j]);
      }
      const fp = f(t, yPert);
      nfev++;
      for (const j of grp) {
        const h = hs.get(j) ?? eps;
        for (let i = 0; i < n; i++) {
          if (pattern[i][j] !== 0) {
            J[i][j] = (fp[i] - f0[i]) / h;
          }
        }
      }
    }
    return { J, nfev, njev: 0 };
  }

  // Vectorized batch column evaluation: pass Y of shape [n][n] in a single call
  if (spec.vectorized && rawVectorizedFun) {
    const Y: number[][] = Array.from({ length: n }, (_, i) => new Array<number>(n).fill(y[i]));
    const hs = new Array<number>(n);
    for (let j = 0; j < n; j++) {
      const h = eps * Math.max(1, Math.abs(y[j]));
      Y[j][j] = y[j] + h;
      hs[j] = Y[j][j] - y[j];
    }
    const F = rawVectorizedFun(t, Y);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        J[i][j] = (F[i][j] - f0[i]) / hs[j];
      }
    }
    return { J, nfev: 1, njev: 0 };
  }

  // Standard column-by-column forward finite differences
  const yPert = y.slice();
  for (let j = 0; j < n; j++) {
    const yj = y[j];
    const h = eps * Math.max(1, Math.abs(yj));
    yPert[j] = yj + h;
    const step = yPert[j] - yj;
    const fp = f(t, yPert);
    for (let i = 0; i < n; i++) {
      J[i][j] = (fp[i] - f0[i]) / step;
    }
    yPert[j] = yj;
  }
  return { J, nfev: n, njev: 0 };
}

/** Normalize a mass matrix option into an {@link OdeMassMatrixSpec} or `null`. */
export function normalizeMassMatrix(
  mm: number[][] | ((t: number, y: number[]) => number[][]) | OdeMassMatrixSpec | undefined
): OdeMassMatrixSpec | null {
  if (mm === undefined) return null;
  if (Array.isArray(mm) || typeof mm === 'function') {
    return odeMassMatrix(mm);
  }
  return mm;
}

/** Evaluate `M(t, y)` for a mass matrix spec and validate its `n x n` shape. */
export function evaluateMassMatrix(
  spec: OdeMassMatrixSpec,
  t: number,
  y: readonly number[]
): number[][] {
  const n = y.length;
  const M = Array.isArray(spec.massMatrix) ? spec.massMatrix : spec.massMatrix(t, y.slice());
  if (!Array.isArray(M) || M.length !== n || !M.every((r) => Array.isArray(r) && r.length === n)) {
    throw new RangeError(`Mass matrix must have shape ${n}x${n}`);
  }
  return M;
}

/** Internal normalized event descriptor. */
export interface NormalizedOdeEvent {
  g: (t: number, y: number[]) => number;
  terminal: number;
  direction: number;
  callback?: (t: number, y: number[]) => { stop?: boolean; yNew?: number[] } | void;
}

/** Normalize single or array event inputs (function attributes, `EventSpec`, or `odeEvent`). */
export function normalizeOdeEvents(
  events: OdeEventsInput,
  args: readonly unknown[] = []
): NormalizedOdeEvent[] {
  const list = Array.isArray(events) ? events : [events];
  return list.map((item) => {
    if (typeof item === 'function') {
      const fn = item as OdeEventFunction;
      const term =
        fn.terminal === true
          ? 1
          : typeof fn.terminal === 'number' && fn.terminal > 0
            ? Math.floor(fn.terminal)
            : 0;
      const dir =
        typeof fn.direction === 'number' && fn.direction !== 0 ? Math.sign(fn.direction) : 0;
      return {
        g: (t: number, y: number[]) => fn(t, y, ...args),
        terminal: term,
        direction: dir,
      };
    }
    if (!item || typeof item !== 'object' || typeof item.event !== 'function') {
      throw new TypeError('events: each entry must be a function or an event specification object');
    }
    const term =
      typeof item.terminal === 'number' && item.terminal > 0
        ? Math.floor(item.terminal)
        : item.response === 'stop' || item.terminal === true
          ? 1
          : 0;
    const dir =
      typeof item.direction === 'number' && item.direction !== 0 ? Math.sign(item.direction) : 0;
    return {
      g: (t: number, y: number[]) => item.event(t, y, ...args),
      terminal: term,
      direction: dir,
      callback: item.callback,
    };
  });
}

/** Locate root of `gEval` in `[ta, tb]` via bisection (works forward or backward). */
function bisectRoot(
  gEval: (t: number) => number,
  ta: number,
  tb: number,
  ga: number,
  gb: number
): number {
  if (gb === 0) return tb;
  if (ga === 0) return ta;
  let a = ta;
  let b = tb;
  let fa = ga;
  for (let iter = 0; iter < 100; iter++) {
    const m = 0.5 * (a + b);
    const fm = gEval(m);
    if (fm === 0 || Math.abs(b - a) <= 1e-15 * Math.max(1, Math.abs(m))) return m;
    if (fa < 0 === fm < 0) {
      a = m;
      fa = fm;
    } else {
      b = m;
    }
  }
  return 0.5 * (a + b);
}

/**
 * Scan a sequence of continuous step interpolants for event zero crossings.
 *
 * Returns detected `tEvents`, `yEvents`, and optional truncation info when a terminal event fires.
 */
export function scanInterpolantEvents(
  interpolants: readonly StepInterpolant[],
  t0: number,
  y0: readonly number[],
  events: readonly NormalizedOdeEvent[],
  dir: number
): {
  tEvents: number[][];
  yEvents: number[][][];
  trunc: { stepIndex: number; tStar: number; yStar: number[] } | null;
} {
  const nEv = events.length;
  const tEvents: number[][] = Array.from({ length: nEv }, () => []);
  const yEvents: number[][][] = Array.from({ length: nEv }, () => []);
  const remaining = events.map((e) => e.terminal);
  let trunc: { stepIndex: number; tStar: number; yStar: number[] } | null = null;
  let gPrev = events.map((e) => e.g(t0, y0.slice()));

  for (let stepIdx = 0; stepIdx < interpolants.length && trunc === null; stepIdx++) {
    const interp = interpolants[stepIdx];
    const ta = interp.tOld;
    const tb = interp.tNew;
    const yb = interp.eval(tb);
    const gCurr = events.map((e) => e.g(tb, yb));

    const hits: Array<{ idx: number; tStar: number; yStar: number[] }> = [];
    for (let e = 0; e < nEv; e++) {
      const ga = gPrev[e];
      const gb = gCurr[e];
      const d = events[e].direction;
      // SciPy solve_ivp parity: an exact zero at t0 triggers when leaving zero in the matching direction
      if (stepIdx === 0 && ga === 0 && gb !== 0) {
        if ((gb > 0 && d >= 0) || (gb < 0 && d <= 0)) {
          hits.push({ idx: e, tStar: ta, yStar: y0.slice() });
        }
        continue;
      }
      const up = ga < 0 && gb >= 0;
      const down = ga > 0 && gb <= 0;
      if (!up && !down) continue;
      if (d > 0 && !up) continue;
      if (d < 0 && !down) continue;
      const tStar =
        gb === 0 ? tb : bisectRoot((t) => events[e].g(t, interp.eval(t)), ta, tb, ga, gb);
      const yStar = gb === 0 ? yb.slice() : interp.eval(tStar);
      hits.push({ idx: e, tStar, yStar });
    }

    hits.sort((p, q) => (dir >= 0 ? p.tStar - q.tStar : q.tStar - p.tStar));
    for (const hit of hits) {
      tEvents[hit.idx].push(hit.tStar);
      yEvents[hit.idx].push(hit.yStar);
      let stopNow = false;
      const cb = events[hit.idx].callback;
      if (cb) {
        const res = cb(hit.tStar, hit.yStar.slice());
        if (res?.stop) stopNow = true;
      }
      if (remaining[hit.idx] > 0) {
        remaining[hit.idx] -= 1;
        if (remaining[hit.idx] === 0) stopNow = true;
      }
      if (stopNow) {
        trunc = { stepIndex: stepIdx, tStar: hit.tStar, yStar: hit.yStar };
        break;
      }
    }
    gPrev = gCurr;
  }

  return { tEvents, yEvents, trunc };
}

/** Wrap a possibly scalar/vector RHS + extra args into a strict `(t, y) => number[]` function. */
export function wrapOdeRhs(
  fun: OdeRhs,
  n: number,
  args: readonly unknown[] = []
): (t: number, y: number[]) => number[] {
  return (t: number, y: number[]): number[] => coerceRhs(fun(t, y, ...args), n);
}
