import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  type ScientificVector,
  type VectorMatrix,
  vectorCoordinates,
} from '@danielsimonjr/mathts-matrix/internal';
import { numericJacobian } from '../../numeric/root-finding/numeric-jacobian.js';
import { rosenbrockSolve } from '../../numeric/ode/solveODE.js';
import { odeRmsNorm } from '../../numeric/ode/rms-norm.js';
import {
  odeAcceptedBudget,
  odeFastestDecayRate,
  odeMaxAttempts,
  odeMaxStepsError,
} from '../../numeric/ode/step-limit.js';
import type { f64, i32 } from './types.js';
import { linsolve } from './root-finding.js';

// =============================================================================
// ODE Solvers
// =============================================================================

/**
 * ODE solution result.
 */
export interface ODESolution {
  t: number[];
  y: number[][];
}

/**
 * Embedded Dormand-Prince RK45 tableau (the same 5(4) pair `solveODE`'s RK45 uses) for the
 * adaptive path of `solveODESystem`. `b` is the 5th-order weight row (FSAL: equals the last stage
 * row `a7`), `bhat` the embedded 4th-order weight row; their difference is the local error estimate.
 */
const _DP_C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1];
const _DP_A: number[][] = [
  [],
  [1 / 5],
  [3 / 40, 9 / 40],
  [44 / 45, -56 / 15, 32 / 9],
  [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
  [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
];
const _DP_B = [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0];
const _DP_BHAT = [5179 / 57600, 0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40];

/**
 * Adaptive embedded RK45 (Dormand-Prince) integrator for a plain-number first-order system — the
 * default (no explicit `dt`) path of `solveODESystem`. Keeps the scaled-RMS local error under the
 * tolerance `atol + rtol·|y|` (rtol = `tol`, atol = `tol·1e-3`), adjusting the step per accepted
 * step; the last output point lands exactly on `tf`. Non-stiff use only — stiff systems should use
 * `stiffODESolver` or `solveODE(..., {method:'BDF'|'Radau'})`.
 *
 * `maxSteps` is a budget of **accepted** steps, as `maxIter` is in `solveODE`: a rejected attempt
 * does not use it, and a run that needs exactly `maxSteps` accepted steps succeeds. A separate cap
 * on the attempts (`odeMaxAttempts`) stops a run that rejects every step. A zero `maxSteps` takes
 * the default budget.
 */
function _adaptiveRK45System(
  f: (t: f64, y: number[]) => number[],
  y0: number[],
  tspan: [f64, f64],
  tol: f64,
  maxSteps: i32 | undefined
): ODESolution {
  const n = y0.length;
  const [t0, tf] = tspan;
  const dir = tf >= t0 ? 1 : -1;
  const rtol = tol;
  const atol = tol * 1e-3;

  const ts: number[] = [t0];
  const ys: number[][] = [y0.slice()];
  let t = t0;
  let y = y0.slice();

  // Initial step: Hairer heuristic h₀ ≈ 0.01·‖y0‖/‖f(t0,y0)‖ (same as solveODE's JS path).
  const f0 = f(t, y);
  const d0 = odeRmsNorm(y);
  const d1 = odeRmsNorm(f0);
  // A non-finite start gives a NaN step, and a NaN step never advances: reject it here. A finite
  // state of 1e154 or more has a finite norm (`odeRmsNorm` scales the squares).
  if (!Number.isFinite(d0) || !Number.isFinite(d1)) {
    throw new RangeError(
      `solveODESystem: the initial state or f(t0, y0) is not finite (t0=${t0}); check y0 and f`
    );
  }
  let h = dir * Math.min(d0 < 1e-5 || d1 < 1e-5 ? 1e-6 : 0.01 * (d0 / d1), Math.abs(tf - t0));

  const maxAccepted = odeAcceptedBudget(maxSteps);
  const attemptCap = odeMaxAttempts(maxAccepted);
  let attempts = 0;
  const ongoing = (): boolean => (dir > 0 ? t < tf : t > tf);
  const stepLimitError = (): Error =>
    odeMaxStepsError({
      method: 'RK45',
      caller: 'solveODESystem',
      budgetOption: 'maxSteps',
      maxIter: maxAccepted,
      acceptedSteps: ts.length - 1,
      attempts,
      tStart: t0,
      tCurrent: t,
      tFinal: tf,
      lastStepMag: Math.abs(h),
      fastestDecayRate: odeFastestDecayRate((yj) => f(t, yj), y, tf - t),
    });

  while (ongoing() && ts.length - 1 < maxAccepted) {
    attempts++;
    if (Math.abs(h) > Math.abs(tf - t)) h = tf - t; // don't overshoot
    // A step below the spacing of t does not advance it. The shrink below reaches this point when
    // f returns a non-finite value, so the run stops here and does not spin to the attempt cap.
    if (t + h === t) {
      throw new Error(
        `solveODESystem RK45: step size underflow at t=${t} (h=${h}); the step does not advance the independent variable.`
      );
    }

    const k: number[][] = [f(t, y)];
    for (let s = 1; s < 7; s++) {
      const ys_: number[] = y.slice();
      for (let j = 0; j < s; j++) {
        const aij = _DP_A[s][j];
        if (aij === 0) continue;
        for (let i = 0; i < n; i++) ys_[i] += h * aij * k[j][i];
      }
      k.push(f(t + _DP_C[s] * h, ys_));
    }

    const yNew = y.slice();
    let errNorm = 0;
    for (let i = 0; i < n; i++) {
      let sum5 = 0;
      let errI = 0;
      for (let s = 0; s < 7; s++) {
        sum5 += _DP_B[s] * k[s][i];
        errI += (_DP_B[s] - _DP_BHAT[s]) * k[s][i];
      }
      yNew[i] = y[i] + h * sum5;
      const sc = atol + rtol * Math.max(Math.abs(y[i]), Math.abs(yNew[i]));
      errNorm += ((h * errI) / sc) ** 2;
    }
    errNorm = Math.sqrt(errNorm / n);

    if (errNorm <= 1 || Math.abs(h) <= 1e-14 * Math.abs(t)) {
      t += h;
      y = yNew;
      ts.push(t);
      ys.push(y.slice());
    }
    // Step-size control (order-5 embedded → exponent 1/5), clamped to avoid wild swings. A
    // non-finite error estimate (NaN or infinite state) rejects the step and takes the smallest
    // factor: `NaN || 1e-10` would otherwise grow the step by the largest factor.
    h *= Number.isFinite(errNorm)
      ? Math.min(5, Math.max(0.2, 0.9 * Math.pow(errNorm || 1e-10, -1 / 5)))
      : 0.2;
    if (attempts >= attemptCap && ongoing()) throw stepLimitError();
  }

  // The loop ends on tf (done) or on the budget. Only an unfinished run is an error.
  if (ongoing()) throw stepLimitError();
  return { t: ts, y: ys };
}

/**
 * Solve a system of ODEs dy/dt = f(t, y).
 *
 * By default (no `dt`) it uses **adaptive** embedded RK45 (Dormand-Prince) with local-error control
 * — the step size is chosen automatically to keep the scaled RMS error under `tol`. Passing an
 * explicit `dt` selects the legacy **fixed-step** RK4 integrator instead (unchanged, for callers
 * that want a prescribed step, e.g. the BVP shooting driver).
 *
 * @param f - System function (t, y) => dy/dt
 * @param y0Input - Initial state vector
 * @param tspanInput - [t0, tf] time span
 * @param opts - Options: `tol` (adaptive local-error tolerance, default 1e-6), `maxSteps` (budget
 *   of accepted steps of the adaptive path, default 100000, counted as `maxIter` is in `solveODE`;
 *   ignored by the fixed-step path), `dt` (fixed step — selects the legacy fixed-step RK4 path)
 * @returns Solution { t, y }
 */
function solveODESystemImpl(
  f: (t: f64, y: number[]) => number[],
  y0Input: ScientificVector,
  tspanInput: [f64, f64] | VectorMatrix,
  opts?: { tol?: f64; maxSteps?: i32; dt?: f64 }
): ODESolution {
  const y0 = vectorCoordinates('solveODESystem', y0Input);
  const tspan = vectorCoordinates('solveODESystem', tspanInput);
  if (!_isNumericTspan(tspan)) {
    throw new TypeError('solveODESystem: tspan must be a finite numeric pair [tStart, tEnd]');
  }
  // Adaptive path when no explicit fixed step is requested (embedded RK45 error control).
  if (opts?.dt === undefined) {
    return _adaptiveRK45System(f, y0, tspan, opts?.tol ?? 1e-6, opts?.maxSteps);
  }

  const n = y0.length;
  const dt = opts.dt;
  const span = tspan[1] - tspan[0];
  const whole = _wholeStepCount(span, dt);
  const nSteps = whole ?? Math.ceil(span / dt);
  const h = span / nSteps;

  const ts: number[] = [tspan[0]];
  const ys: number[][] = [y0.slice()];
  let t = tspan[0];
  let y = y0.slice();

  function vadd(a: number[], b: number[], s: f64): number[] {
    return a.map((v, i) => v + s * b[i]);
  }

  for (let step = 0; step < nSteps; step++) {
    // RK4 step
    const k1 = f(t, y);
    const k2 = f(t + h / 2, vadd(y, k1, h / 2));
    const k3 = f(t + h / 2, vadd(y, k2, h / 2));
    const k4 = f(t + h, vadd(y, k3, h));

    // RK4 combination step
    const yNew: number[] = new Array(n);
    for (let i = 0; i < n; i++) {
      yNew[i] = y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    }

    t += h;
    // n steps of span/n end on tspan[1]; the running sum of h can miss it by ulps. The `ceil`
    // path keeps its running sum, so its output is unchanged.
    if (whole !== null && step === nSteps - 1) t = tspan[1];
    y = yNew;
    ts.push(t);
    ys.push(y.slice());
  }

  return { t: ts, y: ys };
}

export const solveODESystem = /* @__PURE__ */ mathTyped('solveODESystem', {
  'any, any, any': solveODESystemImpl,
  'any, any, any, any': solveODESystemImpl,
}) as typeof solveODESystemImpl;

/**
 * The step count n when `span/dt` is a positive integer n up to rounding, else `null` (the caller
 * then takes `ceil(span/dt)`). "Up to rounding" is within `4·ε·n` (relative 4ε, ε = 2⁻⁵²).
 *
 * A caller who passes `dt = span/n` gets back a quotient that differs from n by its rounding:
 * `dt` is rounded once and the division once, at most ε relative together, so
 * `1e-3 / (1e-3/1000)` is `1000.0000000000001`. Taking `ceil` of that adds a step and shrinks
 * every step to `span/(n+1)`. The factor 4 leaves room for a `dt` derived through one or two
 * further operations. A quotient inside the band but not from rounding would have bought, from
 * `ceil`, one extra step of at most `4·ε·n·dt`, so no requested resolution is lost.
 */
function _wholeStepCount(span: f64, dt: f64): f64 | null {
  const q = span / dt;
  const nearest = Math.round(q);
  return nearest >= 1 && Math.abs(q - nearest) <= 4 * Number.EPSILON * nearest ? nearest : null;
}

/** Options for {@link stiffODESolver} positional argument layout (#691). */
export interface StiffODESolverOptions {
  /**
   * @deprecated Use `(f, tspan, y0)` — the same layout as `solveODE`. When `true`, keeps the
   * pre-0.85 positional order `(f, y0, tspan)`.
   */
  legacyArgumentOrder?: boolean;
}

function _isNumericTspan(v: number[]): v is [f64, f64] {
  return v.length === 2 && v.every((x) => typeof x === 'number' && Number.isFinite(x));
}

function _resolveStiffODEArgs(
  arg1: number[],
  arg2: number[],
  options?: StiffODESolverOptions
): { tspan: [f64, f64]; y0: number[] } {
  if (options?.legacyArgumentOrder === true) {
    return { y0: arg1, tspan: arg2 as [f64, f64] };
  }
  if (options?.legacyArgumentOrder === false) {
    return { tspan: arg1 as [f64, f64], y0: arg2 };
  }
  const a1T = _isNumericTspan(arg1);
  const a2T = _isNumericTspan(arg2);
  // A 2-element state looks like a time span. Guessing from which pair is
  // ordered misfires (y0 = [1, 0] versus tspan = [0, 1], or y0 = [1, 1] versus
  // a zero-length span). Only one pair is unambiguous: that pair is tspan.
  // Both pairs follow the documented order, (tspan, y0).
  if (a2T && !a1T) {
    return { y0: arg1, tspan: arg2 as [f64, f64] };
  }
  if (a1T) {
    return { tspan: arg1 as [f64, f64], y0: arg2 };
  }
  throw new TypeError(
    'stiffODESolver(f, tspan, y0): pass [t0, t1] then the state vector (same order as solveODE). For the old (f, y0, tspan) layout use { legacyArgumentOrder: true }.'
  );
}

/**
 * Solve stiff ODE systems.
 *
 * Delegates to the shared L-stable Rosenbrock (ode23s) engine (`rosenbrockSolve`,
 * `functions/src/numeric/ode/solveODE.ts` — the same engine `solveODE(..., {method:'Rosenbrock'})`
 * uses). The previous implementation was fixed-step implicit Euler solved by fixed-point
 * iteration, which cannot converge when `h·|∂f/∂y|` is large — exactly the stiff regime this
 * function targets (71% error on `y'=-15y`; `null`/NaN on the stiff mode of `diag(-1,-1000)`).
 *
 * @param f - System function
 * @param arg1Input - With default layout, time span `[t0, t1]` (same as `solveODE`); with
 *   `{ legacyArgumentOrder: true }`, initial state `y0`
 * @param arg2Input - With default layout, initial state `y0`; with `{ legacyArgumentOrder: true }`,
 *   time span `[t0, t1]`
 * @param options - When omitted, `(f, tspan, y0)`. A state that is not a length-2
 *   numeric pair is still read as the old `(f, y0, tspan)` call. When both
 *   arguments are length-2 pairs, the documented order is used and the old
 *   order is not guessed. Set `legacyArgumentOrder: true` for `(f, y0, tspan)`.
 * @returns Solution
 */
function stiffODESolverImpl(
  f: (t: f64, y: number[]) => number[],
  arg1Input: ScientificVector,
  arg2Input: ScientificVector,
  options?: StiffODESolverOptions
): ODESolution {
  const arg1 = vectorCoordinates('stiffODESolver', arg1Input);
  const arg2 = vectorCoordinates('stiffODESolver', arg2Input);
  const { tspan, y0 } = _resolveStiffODEArgs(arg1, arg2, options);
  if (!_isNumericTspan(tspan)) {
    throw new TypeError('stiffODESolver: tspan must be a finite numeric pair [tStart, tEnd]');
  }
  if (!Array.isArray(y0) || y0.length === 0 || !y0.every((v) => typeof v === 'number')) {
    throw new TypeError('stiffODESolver: y0 must be a non-empty numeric state vector');
  }
  if (!y0.every((v) => Number.isFinite(v))) {
    throw new RangeError(
      'stiffODESolver: y0 must contain finite numbers (NaN and Infinity are not allowed)'
    );
  }
  return rosenbrockSolve((t, y) => f(t as number, y as number[]), tspan, y0, { tol: 1e-7 });
}

export const stiffODESolver = /* @__PURE__ */ mathTyped('stiffODESolver', {
  'any, any, any': stiffODESolverImpl,
  'any, any, any, any': stiffODESolverImpl,
}) as typeof stiffODESolverImpl;

/**
 * Solve a boundary value problem for a general first-order system
 * `y' = f(t, y)` with two-point boundary condition `bc(y(t0), y(tf)) = 0`,
 * via single shooting + Newton iteration on the initial state.
 *
 * The unknowns are the full initial state `y(t0)` (length `n`); Newton's
 * method adjusts them until `bc` (the boundary residual, length `n`) is
 * driven to zero, using a forward-difference numerical Jacobian of `shoot`
 * (re-integrating the IVP per Jacobian column) and `linsolve` for the
 * Newton step. `n` defaults to 2 (the original
 * hardcoded case — a single 2nd-order ODE cast as the 2-state system
 * `[y, y']`, the most common BVP shape) but generalizes to any state
 * dimension via `y0Guess`, whose length becomes `n`. This makes `solveBVP`
 * applicable to any first-order system, not just 2-state ones — pass an
 * `n`-length initial guess for higher-order/coupled systems.
 *
 * @param f - System function (t, y) => dy/dt
 * @param bc - Boundary condition function (y0, yf) => residuals (length n)
 * @param meshInput - Initial mesh points (only the endpoints are used — [mesh[0], mesh[last]])
 * @param y0GuessInput - Initial guess for the shooting unknowns y(t0); its length sets
 *   the state dimension n. Defaults to `[0, 0]` (back-compat 2-state case).
 * @returns Solution
 */
function solveBVPImpl(
  f: (t: f64, y: number[]) => number[],
  bc: (y0: number[], yf: number[]) => number[],
  meshInput: ScientificVector,
  y0GuessInput: ScientificVector = [0, 0]
): ODESolution {
  const mesh = vectorCoordinates('solveBVP', meshInput);
  const y0Guess = vectorCoordinates('solveBVP', y0GuessInput);
  const n = y0Guess.length;
  const tspan: [f64, f64] = [mesh[0], mesh[mesh.length - 1]];

  // Shooting method: adjust initial conditions to satisfy BC
  function shoot(guess: number[]): number[] {
    const sol = solveODESystem(f, guess, tspan, { dt: (tspan[1] - tspan[0]) / 50 });
    const yf = sol.y[sol.y.length - 1];
    return bc(guess, yf);
  }

  // Use simple Newton iteration, starting from the caller's guess (defaults
  // to the zero vector, matching the original hardcoded n=2 behavior).
  const s = y0Guess.slice();

  for (let iter = 0; iter < 50; iter++) {
    const r = shoot(s);
    let maxR = 0;
    for (const ri of r) maxR = Math.max(maxR, Math.abs(ri));
    if (maxR < 1e-8) break;

    const J = numericJacobian(shoot, s, { h: 1e-7, scheme: 'forward', f0: r });

    try {
      const ds = linsolve(
        J,
        r.map((v) => -v)
      );
      for (let i = 0; i < n; i++) s[i] += ds[i];
    } catch {
      break;
    }
  }

  return solveODESystem(f, s, tspan, { dt: (tspan[1] - tspan[0]) / 50 });
}

export const solveBVP = /* @__PURE__ */ mathTyped('solveBVP', {
  'any, any, any': solveBVPImpl,
  'any, any, any, any': solveBVPImpl,
}) as typeof solveBVPImpl;

/**
 * Single adaptive RK step returning (y_new, error_estimate).
 *
 * @param f - System function
 * @param y0Input - Current state
 * @param t0 - Current time
 * @param h - Step size
 * @param tol - Error tolerance
 * @returns `{ y: number[], t: number, h: number }` with updated step size
 */
function odeAdaptiveStepImpl(
  f: (t: f64, y: number[]) => number[],
  y0Input: ScientificVector,
  t0: f64,
  h: f64,
  tol: f64 = 1e-6
): { y: number[]; t: f64; h: f64 } {
  const y0 = vectorCoordinates('odeAdaptiveStep', y0Input);
  const n = y0.length;

  function vadd(a: number[], b: number[], s: f64): number[] {
    return a.map((v, i) => v + s * b[i]);
  }

  // RK4 full step
  const k1 = f(t0, y0);
  const k2 = f(t0 + h / 2, vadd(y0, k1, h / 2));
  const k3 = f(t0 + h / 2, vadd(y0, k2, h / 2));
  const k4 = f(t0 + h, vadd(y0, k3, h));

  const y4: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    y4[i] = y0[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  }

  // Two half-steps
  const hh = h / 2;
  const k2a = f(t0 + hh / 2, vadd(y0, k1, hh / 2));
  const k3a = f(t0 + hh / 2, vadd(y0, k2a, hh / 2));
  const k4a = f(t0 + hh, vadd(y0, k3a, hh));
  const yMid: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    yMid[i] = y0[i] + (hh / 6) * (k1[i] + 2 * k2a[i] + 2 * k3a[i] + k4a[i]);
  }

  const k1b = f(t0 + hh, yMid);
  const k2b = f(t0 + hh + hh / 2, vadd(yMid, k1b, hh / 2));
  const k3b = f(t0 + hh + hh / 2, vadd(yMid, k2b, hh / 2));
  const k4b = f(t0 + h, vadd(yMid, k3b, hh));
  const y8: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    y8[i] = yMid[i] + (hh / 6) * (k1b[i] + 2 * k2b[i] + 2 * k3b[i] + k4b[i]);
  }

  let err = 0;
  for (let i = 0; i < n; i++) err = Math.max(err, Math.abs(y8[i] - y4[i]));

  // Richardson extrapolation
  const yNew = y8.map((v, i) => v + (v - y4[i]) / 15);

  // Adjust step size
  const safety = 0.9;
  const hNew = err > 0 ? h * safety * Math.pow(tol / err, 0.2) : h * 2;

  return { y: yNew, t: t0 + h, h: Math.min(hNew, h * 5) };
}

export const odeAdaptiveStep = /* @__PURE__ */ mathTyped('odeAdaptiveStep', {
  'any, any, any, any': odeAdaptiveStepImpl,
  'any, any, any, any, any': odeAdaptiveStepImpl,
}) as typeof odeAdaptiveStepImpl;

/**
 * ODE integration with event detection.
 * Stops when event(t, y) crosses zero.
 *
 * @param f - System function
 * @param y0Input - Initial state
 * @param tspanInput - Time span
 * @param event - Event function; integration stops when this crosses zero
 * @returns Solution up to event
 */
function eventDetectionImpl(
  f: (t: f64, y: number[]) => number[],
  y0Input: ScientificVector,
  tspanInput: [f64, f64] | VectorMatrix,
  event: (t: f64, y: number[]) => f64
): ODESolution & { eventTime?: f64 } {
  const y0 = vectorCoordinates('eventDetection', y0Input);
  const tspan = vectorCoordinates('eventDetection', tspanInput);
  const nSteps = 1000;
  const h = (tspan[1] - tspan[0]) / nSteps;
  const n = y0.length;

  const ts: number[] = [tspan[0]];
  const ys: number[][] = [y0.slice()];
  let y = y0.slice();
  let t = tspan[0];
  let prevE = event(t, y);

  for (let step = 0; step < nSteps; step++) {
    const k1 = f(t, y);
    const k2 = f(
      t + h / 2,
      y.map((v, i) => v + (h / 2) * k1[i])
    );
    const k3 = f(
      t + h / 2,
      y.map((v, i) => v + (h / 2) * k2[i])
    );
    const k4 = f(
      t + h,
      y.map((v, i) => v + h * k3[i])
    );

    const yNew: number[] = new Array(n);
    for (let i = 0; i < n; i++) {
      yNew[i] = y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    }

    const tNew = t + h;
    const curE = event(tNew, yNew);

    if (prevE * curE < 0) {
      // Event detected between t and tNew; bisect
      let tLo = t,
        tHi = tNew;
      let yLo = y,
        yHi = yNew;
      for (let bi = 0; bi < 50; bi++) {
        const tMid = (tLo + tHi) / 2;
        const hMid = tMid - tLo;
        const km1 = f(tLo, yLo);
        const km2 = f(
          tLo + hMid / 2,
          yLo.map((v, i) => v + (hMid / 2) * km1[i])
        );
        const yMid = yLo.map((v, i) => v + hMid * km2[i]);
        const eMid = event(tMid, yMid);
        if (Math.abs(eMid) < 1e-12 || tHi - tLo < 1e-14) {
          ts.push(tMid);
          ys.push(yMid);
          return { t: ts, y: ys, eventTime: tMid };
        }
        if (prevE * eMid < 0) {
          tHi = tMid;
          yHi = yMid;
        } else {
          tLo = tMid;
          yLo = yMid;
          prevE = eMid;
        }
      }
      ts.push(tHi);
      ys.push(yHi);
      return { t: ts, y: ys, eventTime: tHi };
    }

    t = tNew;
    y = yNew;
    ts.push(t);
    ys.push(y.slice());
    prevE = curE;
  }

  return { t: ts, y: ys };
}

export const eventDetection = /* @__PURE__ */ mathTyped('eventDetection', {
  'any, any, any, any': eventDetectionImpl,
}) as typeof eventDetectionImpl;
