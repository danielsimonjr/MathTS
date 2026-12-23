import { odeRmsNorm } from './rms-norm.js';
import {
  odeAcceptedBudget,
  odeForwardJacobian,
  odeMaxAttempts,
  odeMaxStepsError,
} from './step-limit.js';
import { DenseMatrix, lu, luSolve } from '@danielsimonjr/mathts-matrix';
import { _resolveStepMonitor } from './ode-options.js';
import type { ForcingFunction, ODEOptions } from './types.js';

/**
 * Inline dense solve of `A·x = b` by Gaussian elimination with partial pivoting (A and b copied,
 * not mutated). Retained for the *small* iteration matrices the stiff solvers actually use.
 */
function _inlineLuSolve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r) => r.slice());
  const x = b.slice();
  for (let k = 0; k < n; k++) {
    let piv = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[piv][k])) piv = i;
    [M[k], M[piv]] = [M[piv], M[k]];
    [x[k], x[piv]] = [x[piv], x[k]];
    const akk = M[k][k];
    for (let i = k + 1; i < n; i++) {
      const factor = M[i][k] / akk;
      for (let j = k; j < n; j++) M[i][j] -= factor * M[k][j];
      x[i] -= factor * x[k];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = x[i];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
  }
  return x;
}

/**
 * Threshold (state dimension) at or above which the stiff step routes its per-step linear solve
 * onto the maintained `@danielsimonjr/mathts-matrix` LU primitive. Measured crossover: for the
 * tiny iteration matrices typical of stiff ODEs (n = 1–3 across the whole test corpus) the inline
 * elimination is 1.8×–8× faster — the matrix `DenseMatrix`/`lu()` allocation overhead dwarfs the
 * trivial O(n³) factorisation. Factor-once via the matrix primitive only overtakes it at n ≈ 8
 * (up to 4× faster by n = 40), the same crossover the `matrix-functions/acceleration/native-det-eigs.ts` `det`/`inv`
 * fast-paths use. So we keep inline below and route above.
 */
const LU_ROUTE_THRESHOLD = 8;

/**
 * Return a solver for `A·x = b` reused across the 3–6 right-hand sides a single stiff step solves
 * against the same iteration matrix (W for Rosenbrock, E for RODAS).
 *
 * Small systems (n < {@link LU_ROUTE_THRESHOLD}) use the allocation-light inline elimination.
 * Large systems factor `A` **once** with the matrix `lu()` primitive (per
 * project-two-decomposition-layers-prefer-matrix) and solve each RHS with `luSolve` — one O(n³)
 * factorisation instead of the old inline's re-factorisation per RHS.
 *
 * Numerics are unchanged on the small path (identical inline code) and, on the large path, the
 * matrix `lu()` uses the same partial-pivoting strategy and elimination arithmetic, so results
 * match to rounding (well within the solver's `tol`). The one edge case — a singular iteration
 * matrix — made the inline solve emit NaN/Inf (division by zero), which fails the embedded error
 * test and rejects the step (h is then reduced); the matrix `lu()` throws "singular" instead, so
 * we catch it and return a NaN vector to preserve that step-rejection behaviour.
 */
export function _factorSolver(A: number[][], n: number): (b: number[]) => number[] {
  if (n < LU_ROUTE_THRESHOLD) {
    return (b: number[]) => _inlineLuSolve(A, b);
  }
  try {
    const fac = lu(DenseMatrix.fromArray(A));
    return (b: number[]) => luSolve(fac, b);
  } catch {
    return () => new Array<number>(n).fill(NaN);
  }
}

/**
 * Evaluate the forcing function and coerce the result to a plain-number array. A scalar ODE's
 * state is internally the wrapped `[v]`, but a scalar `f` returns a bare number (JS coerces
 * `-[v]`→`-v`), so every stiff-solver evaluation normalises the shape.
 */
function _fArr(f: ForcingFunction, t: number, y: number[]): number[] {
  const r = f(t, y);
  return (Array.isArray(r) ? r : [r]) as number[];
}

function _allFinite(v: number[]): boolean {
  for (let i = 0; i < v.length; i++) if (!Number.isFinite(v[i])) return false;
  return true;
}

function _notFiniteError(method: string, t: unknown): Error {
  return new Error(`solveODE ${method}: the derivative is not finite at t=${t}`);
}

/** A step is too small to advance the independent variable. */
function _underflowError(method: string, t: unknown, h: unknown, errorRatio?: number): Error {
  const base = `solveODE ${method}: step size underflow at t=${t} (h=${h}); the step does not advance the independent variable`;
  if (errorRatio === undefined || !Number.isFinite(errorRatio)) return new Error(`${base}.`);
  return new Error(`${base}; the last error estimate is ${errorRatio} times its tolerance.`);
}

/** `f` at a point the solver accepts. A non-finite value there cannot be stepped around. */
function _fAccepted(method: string, f: ForcingFunction, t: number, y: number[]): number[] {
  const r = _fArr(f, t, y);
  if (!_allFinite(r)) throw _notFiniteError(method, t);
  return r;
}

/** Finite-difference Jacobian ∂fᵢ/∂yⱼ of the forcing function at (t, y), for the stiff method. */
function _fdJacobian(f: ForcingFunction, t: number, y: number[], f0: number[]): number[][] {
  return odeForwardJacobian((yj) => _fArr(f, t, yj), y, f0);
}

/**
 * Jacobian ∂fᵢ/∂yⱼ at (t, y) for the stiff methods: the user-supplied analytic `jac` when present
 * (validated to be n×n, throwing clearly on a shape mismatch), otherwise the finite-difference
 * Jacobian. Keeping the FD path when `jac` is omitted preserves backward compatibility.
 */
function _jacobianAt(
  f: ForcingFunction,
  t: number,
  y: number[],
  f0: number[],
  options: ODEOptions
): number[][] {
  const n = y.length;
  if (options.jac) {
    const rawJac =
      typeof options.jac === 'function'
        ? options.jac(t, y)
        : Array.isArray(options.jac)
          ? options.jac
          : typeof options.jac.jacobian === 'function'
            ? options.jac.jacobian(t, y)
            : options.jac.jacobian;
    if (rawJac !== undefined) {
      const ok =
        Array.isArray(rawJac) &&
        rawJac.length === n &&
        rawJac.every((row) => Array.isArray(row) && row.length === n);
      if (!ok) {
        throw new Error(
          `The "jac" option must return an ${n}×${n} matrix (n = state dimension); got a mismatched shape`
        );
      }
      return rawJac;
    }
  }
  return _fdJacobian(f, t, y, f0);
}

/** Finite-difference ∂f/∂t at (t, y), used by RODAS to retain 4th order on non-autonomous systems. */
function _fdTimeDerivative(f: ForcingFunction, t: number, y: number[], f0: number[]): number[] {
  const delt = Math.sqrt(Number.EPSILON * Math.max(1e-5, Math.abs(t)));
  const fp = _fArr(f, t + delt, y);
  return f0.map((v, i) => (fp[i] - v) / delt);
}

function _linearlyImplicitDriver(
  name: 'Rosenbrock' | 'RODAS',
  f: ForcingFunction,
  tspan: unknown[],
  y0raw: unknown[],
  options: ODEOptions,
  control: { growMax: number; shrinkMin: number; exponent: number },
  step: (
    t: number,
    y: number[],
    h: number,
    F0: number[],
    J: number[][]
  ) => { yNew: number[]; err: number[] }
): { t: number[]; y: number[][] } {
  const t0 = tspan[0] as number;
  const tf = tspan[1] as number;
  if (!(typeof t0 === 'number' && typeof tf === 'number')) {
    throw new Error(`The "${name}" stiff method requires numeric tspan`);
  }
  if (!(y0raw as unknown[]).every((v) => typeof v === 'number')) {
    throw new Error(`The "${name}" stiff method requires plain-number state (y0)`);
  }
  const y0 = y0raw as number[];
  const n = y0.length;
  const dir = tf >= t0 ? 1 : -1;
  const rtol = options.tol ? (options.tol as number) : 1e-4;
  const atol = rtol * 1e-3;
  const maxIter = odeAcceptedBudget(options.maxIter as number | undefined);
  const span = Math.abs(tf - t0);

  let t = t0;
  let y = y0.slice();
  let h: number;
  if (options.firstStep) {
    h = dir * Math.abs(options.firstStep as number);
  } else {
    const f0 = _fAccepted(name, f, t, y);
    const d0 = odeRmsNorm(y);
    const d1 = odeRmsNorm(f0);
    h = dir * Math.min(d0 < 1e-5 || d1 < 1e-5 ? 1e-6 : 0.01 * (d0 / d1), span);
  }

  const tOut: number[] = [t];
  const yOut: number[][] = [y.slice()];
  const onStep = _resolveStepMonitor(options);
  let acceptedSteps = 0;
  let attempts = 0;
  const attemptCap = odeMaxAttempts(maxIter);

  while ((dir > 0 ? t < tf : t > tf) && acceptedSteps < maxIter) {
    attempts++;
    if (Math.abs(h) > Math.abs(tf - t)) h = tf - t;
    if (t + h === t) throw _underflowError(name, t, h);
    const F0 = _fAccepted(name, f, t, y);
    const J = _jacobianAt(f, t, y, F0, options);
    const { yNew, err } = step(t, y, h, F0, J);

    let errNorm = 0;
    for (let i = 0; i < n; i++) {
      const sc = atol + rtol * Math.max(Math.abs(y[i]), Math.abs(yNew[i]));
      errNorm += (err[i] / sc) ** 2;
    }
    errNorm = Math.sqrt(errNorm / n);

    // A non-finite trial (a stage outside the domain of f) is rejected and the step shrinks.
    // At the minimum step no smaller trial exists, so the run fails (#991).
    const minStepR = options.minStep as number | undefined;
    const trialFinite = Number.isFinite(errNorm) && _allFinite(yNew);
    if (!trialFinite) {
      if (minStepR && Math.abs(h) <= minStepR) throw _underflowError(name, t, h);
      errNorm = Infinity;
    }

    if (trialFinite && (errNorm <= 1 || Math.abs(h) <= 1e-14 * Math.abs(t))) {
      t += h;
      y = yNew;
      tOut.push(t);
      yOut.push(y.slice());
      acceptedSteps++;
      onStep?.(t, y.slice(), acceptedSteps);
    }
    h *= Math.min(
      control.growMax,
      Math.max(control.shrinkMin, 0.9 * Math.pow(errNorm || 1e-10, control.exponent))
    );
    const maxStepR = options.maxStep as number | undefined;
    if (maxStepR && Math.abs(h) > maxStepR) h = dir * maxStepR;
    else if (minStepR && Math.abs(h) < minStepR) h = dir * minStepR;
    if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
      throw odeMaxStepsError({
        method: name,
        maxIter,
        acceptedSteps,
        attempts,
        tStart: t0,
        tCurrent: t,
        tFinal: tf,
        lastStepMag: Math.abs(h),
      });
    }
  }
  if ((dir > 0 ? t < tf : t > tf) && acceptedSteps >= maxIter) {
    throw odeMaxStepsError({
      method: name,
      maxIter,
      acceptedSteps,
      attempts,
      tStart: t0,
      tCurrent: t,
      tFinal: tf,
      lastStepMag: Math.abs(h),
    });
  }
  return { t: tOut, y: yOut };
}

/**
 * Rosenbrock stiff ODE solver — the linearly-implicit ode23s method (Shampine & Reichelt),
 * L-stable, with an embedded error estimate for adaptive stepping. Unlike the explicit RK23/RK45
 * methods, it stays stable on stiff systems (chemical kinetics, circuits, control) where explicit
 * methods need vanishingly small steps or blow up. One finite-difference Jacobian and one LU
 * factorisation of `W = I − h·γ·J` per step, reused for its three stage solves. Plain-number
 * state only (the Jacobian/linear solve are numeric).
 *
 * This form omits the `h·γ·∂f/∂t` term, so it is exact-2nd-order for **autonomous** systems
 * `f(y)`; for time-dependent `f(t, y)` it drops to 1st order (the adaptive stepper still holds
 * the result to `tol`, just with more steps). The default maxIter is 1e5 for this reason.
 *
 * Module-level (not factory-nested) so it can be called directly both by `createSolveODE`'s
 * `Rosenbrock` method branch and by `stiffODESolver` (`functions/src/typed/numeric/ode.ts`) — a
 * single shared engine instead of two divergent implementations.
 */
export function rosenbrockSolve(
  f: ForcingFunction,
  tspan: unknown[],
  y0raw: unknown[],
  options: ODEOptions = {}
): { t: number[]; y: number[][] } {
  const gamma = 1 / (2 + Math.SQRT2);
  const c32 = 6 + Math.SQRT2;
  const n = (y0raw as unknown[]).length;
  const identityMinus = (J: number[][], hg: number): number[][] =>
    J.map((row, i) => row.map((v, j) => (i === j ? 1 : 0) - hg * v));

  return _linearlyImplicitDriver(
    'Rosenbrock',
    f,
    tspan,
    y0raw,
    options,
    { growMax: 4, shrinkMin: 0.25, exponent: -1 / 3 },
    (t, y, h, F0, J) => {
      const W = identityMinus(J, h * gamma);
      const solveW = _factorSolver(W, n);

      const k1 = solveW(F0);
      const y1 = y.map((yi, i) => yi + 0.5 * h * k1[i]);
      const F1 = _fArr(f, t + 0.5 * h, y1);
      const dk = solveW(F1.map((v, i) => v - k1[i]));
      const k2 = k1.map((v, i) => v + dk[i]);
      const yNew = y.map((yi, i) => yi + h * k2[i]);
      const F2 = _fArr(f, t + h, yNew);
      const k3 = solveW(F2.map((v, i) => v - c32 * (k2[i] - F1[i]) - 2 * (k1[i] - F0[i])));

      const err = k1.map((_, i) => (h / 6) * (k1[i] - 2 * k2[i] + k3[i]));
      return { yNew, err };
    }
  );
}

/**
 * RODAS coefficient tableau (Hairer & Wanner, "Solving Ordinary Differential Equations II",
 * Section IV.7) — the 4th-order, 6-stage, L-stable, stiffly-accurate Rosenbrock method. The
 * `a_ij` combine the stage states, the `c_ij` combine the stage increments (divided by h), the
 * `d_i` weight the ∂f/∂t term, `alpha_i` are the internal time points, and `gamma` is the common
 * diagonal. The propagated solution is stiffly accurate — y_{n+1} = y_n + a51·k1 + a52·k2 +
 * a53·k3 + a54·k4 + k5 + k6 — and the last increment k6 is exactly the embedded 3rd-order error
 * estimate. Verified numerically to integrate a linear stiff system to 4th order (halving h drops
 * the error ~16×) and to match scipy Radau on the Robertson problem.
 */
const RODAS = {
  gamma: 0.25,
  alpha2: 0.386,
  alpha3: 0.21,
  alpha4: 0.63,
  d1: 0.25,
  d2: -0.1043,
  d3: 0.1035,
  d4: -0.03620000000000023,
  a21: 1.544,
  a31: 0.9466785280815826,
  a32: 0.2557011698983284,
  a41: 3.314825187068521,
  a42: 2.896124015972201,
  a43: 0.9986419139977817,
  a51: 1.221224509226641,
  a52: 6.019134481288629,
  a53: 12.53708332932087,
  a54: -0.687886036105895,
  C21: -5.6688,
  C31: -2.430093356833875,
  C32: -0.2063599157091915,
  C41: -0.1073529058151375,
  C42: -9.594562251023355,
  C43: -20.47028614809616,
  C51: 7.496443313967647,
  C52: -10.24680431464352,
  C53: -33.99990352819905,
  C54: 11.7089089320616,
  C61: 8.083246795921522,
  C62: -7.981132988064893,
  C63: -31.52159432874371,
  C64: 16.31930543123136,
  C65: -6.058818238834054,
} as const;

/**
 * RODAS stiff ODE solver — Hairer & Wanner's 4th-order, 6-stage, L-stable Rosenbrock method. Like
 * the 2nd-order `rosenbrockSolve` (ode23s) it is linearly implicit: it forms the iteration matrix
 * `E = I/(γh) − J` once per step (Jacobian J analytic via `options.jac` or finite-differenced),
 * LU-factorises it, and solves it against six successive right-hand sides. Being 4th order it
 * reaches tight tolerances (rtol < 1e-6) in far fewer steps than ode23s, whose 2nd order forces
 * many small steps there. It retains the `h·d_i·∂f/∂t` term (∂f/∂t finite-differenced once per
 * step) so it stays 4th order on non-autonomous systems `f(t, y)`.
 *
 * Module-level (not factory-nested) for the same reason as `rosenbrockSolve`: pure numeric helpers
 * with no factory-scope dependency. Plain-number state only (the Jacobian/linear solve are numeric).
 */
export function rodasSolve(
  f: ForcingFunction,
  tspan: unknown[],
  y0raw: unknown[],
  options: ODEOptions = {}
): { t: number[]; y: number[][] } {
  const g = RODAS.gamma;
  const n = (y0raw as unknown[]).length;

  return _linearlyImplicitDriver(
    'RODAS',
    f,
    tspan,
    y0raw,
    options,
    { growMax: 6, shrinkMin: 0.2, exponent: -1 / 4 },
    (t, y, h, F0, J) => {
      const fx = _fdTimeDerivative(f, t, y, F0);
      const E = J.map((row, i) => row.map((v, j) => (i === j ? 1 / (g * h) : 0) - v));
      const solveE = _factorSolver(E, n);

      const k1 = solveE(F0.map((v, i) => v + h * RODAS.d1 * fx[i]));
      const g2 = y.map((yi, i) => yi + RODAS.a21 * k1[i]);
      const f2 = _fArr(f, t + RODAS.alpha2 * h, g2);
      const k2 = solveE(f2.map((v, i) => v + (RODAS.C21 * k1[i]) / h + h * RODAS.d2 * fx[i]));
      const g3 = y.map((yi, i) => yi + RODAS.a31 * k1[i] + RODAS.a32 * k2[i]);
      const f3 = _fArr(f, t + RODAS.alpha3 * h, g3);
      const k3 = solveE(
        f3.map((v, i) => v + (RODAS.C31 * k1[i] + RODAS.C32 * k2[i]) / h + h * RODAS.d3 * fx[i])
      );
      const g4 = y.map((yi, i) => yi + RODAS.a41 * k1[i] + RODAS.a42 * k2[i] + RODAS.a43 * k3[i]);
      const f4 = _fArr(f, t + RODAS.alpha4 * h, g4);
      const k4 = solveE(
        f4.map(
          (v, i) =>
            v +
            (RODAS.C41 * k1[i] + RODAS.C42 * k2[i] + RODAS.C43 * k3[i]) / h +
            h * RODAS.d4 * fx[i]
        )
      );
      const g5 = y.map(
        (yi, i) =>
          yi + RODAS.a51 * k1[i] + RODAS.a52 * k2[i] + RODAS.a53 * k3[i] + RODAS.a54 * k4[i]
      );
      const f5 = _fArr(f, t + h, g5);
      const k5 = solveE(
        f5.map(
          (v, i) =>
            v + (RODAS.C51 * k1[i] + RODAS.C52 * k2[i] + RODAS.C53 * k3[i] + RODAS.C54 * k4[i]) / h
        )
      );
      const g6 = g5.map((v, i) => v + k5[i]);
      const f6 = _fArr(f, t + h, g6);
      const k6 = solveE(
        f6.map(
          (v, i) =>
            v +
            (RODAS.C61 * k1[i] +
              RODAS.C62 * k2[i] +
              RODAS.C63 * k3[i] +
              RODAS.C64 * k4[i] +
              RODAS.C65 * k5[i]) /
              h
        )
      );
      const yNew = g6.map((v, i) => v + k6[i]);
      return { yNew, err: k6 };
    }
  );
}

// =================================================================================================
// Shared numeric helpers for the higher-order implicit stiff methods (BDF, Radau)
// =================================================================================================

const _EPS = Number.EPSILON;

/** scipy-style RMS norm `‖x‖₂ / √n` (used by BDF/Radau error control, matching `solve_ivp`). */
function _rms(v: number[]): number {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i] * v[i];
  return Math.sqrt(s / v.length);
}

/**
 * Empirically-chosen initial step (Hairer & Wanner II.4, the exact routine scipy's `solve_ivp`
 * uses via `select_initial_step`). `order` is the error-estimator order (1 for BDF, 3 for Radau).
 * Costs one extra `f` evaluation. Returns a positive magnitude.
 */
function _selectInitialStep(
  f: ForcingFunction,
  t0: number,
  y0: number[],
  tf: number,
  maxStep: number,
  f0: number[],
  dir: number,
  order: number,
  rtol: number,
  atol: number
): number {
  const interval = Math.abs(tf - t0);
  if (interval === 0) return 0;
  const scale = y0.map((yi) => atol + Math.abs(yi) * rtol);
  const d0 = _rms(y0.map((yi, i) => yi / scale[i]));
  const d1 = _rms(f0.map((fi, i) => fi / scale[i]));
  let h0 = d0 < 1e-5 || d1 < 1e-5 ? 1e-6 : 0.01 * (d0 / d1);
  h0 = Math.min(h0, interval);
  const y1 = y0.map((yi, i) => yi + h0 * dir * f0[i]);
  const f1 = _fArr(f, t0 + h0 * dir, y1);
  // A non-finite probe value would make the first step NaN; the step control then shrinks it.
  const d2 = _allFinite(f1) ? _rms(f1.map((v, i) => (v - f0[i]) / scale[i])) / h0 : 0;
  const h1 =
    d1 <= 1e-15 && d2 <= 1e-15
      ? Math.max(1e-6, h0 * 1e-3)
      : Math.pow(0.01 / Math.max(d1, d2), 1 / (order + 1));
  return Math.min(100 * h0, h1, interval, maxStep);
}

/** Newton tolerance shared by both implicit methods (scipy: `max(10ε/rtol, min(0.03, √rtol))`). */
function _newtonTol(rtol: number): number {
  return Math.max((10 * _EPS) / rtol, Math.min(0.03, Math.sqrt(rtol)));
}

/** Minimum step magnitude guard (scipy uses `10·ulp(t)`; this is the same order of magnitude). */
function _minStep(t: number): number {
  return 10 * _EPS * Math.max(1, Math.abs(t));
}

export {
  _allFinite,
  _fAccepted,
  _fArr,
  _fdTimeDerivative,
  _jacobianAt,
  _minStep,
  _newtonTol,
  _rms,
  _selectInitialStep,
  _underflowError,
  _notFiniteError,
};
