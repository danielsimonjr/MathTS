/**
 * Hairer, Norsett & Wanner DOP853 (Dormand-Prince 8(5,3)) explicit adaptive
 * Runge-Kutta integrator with exact 7th-order dense output (#1634).
 *
 * Faithful port of `scipy.integrate.DOP853`: 12 primary stages, combined 5th- and
 * 3rd-order embedded error norm, FSAL reuse, and 3 extra stages (computed lazily
 * only when dense output, `tEval`, or `events` are active) for C^1 7th-order
 * continuous interpolation.
 *
 * @packageDocumentation
 */

import { odeAcceptedBudget, odeMaxAttempts, odeMaxStepsError } from '../ode/step-limit.js';
import {
  DOP853_A,
  DOP853_A_EXTRA,
  DOP853_B,
  DOP853_C,
  DOP853_C_EXTRA,
  DOP853_D,
  DOP853_E3,
  DOP853_E5,
  DOP853_INTERPOLATOR_POWER,
  DOP853_N_STAGES,
  DOP853_N_STAGES_EXTENDED,
} from './dop853-coeffs.js';
import { IvpSolution, makeDop853Interpolant } from './dense-output.js';
import {
  resolveTolerances,
  selectInitialStep,
  validateTspan,
  validateY0,
  wrapOdeRhs,
} from './specs.js';
import type {
  EvaluationMonitorFn,
  OdeRhs,
  SolveIvpOptions,
  SolveIvpResult,
  StepInterpolant,
} from './types.js';

const SAFETY = 0.9;
const MIN_FACTOR = 0.2;
const MAX_FACTOR = 10;
const ERROR_EXPONENT = -1 / 8;

/** Internal run output shared by `dop853`, `solveIvp`, and `solveODE`. */
export interface InternalIvpTrajectory {
  t: number[];
  y: number[][];
  interpolants: StepInterpolant[];
  nfev: number;
  njev: number;
  nlu: number;
  nsteps: number;
  nrejected: number;
  methodHistory?: number[];
}

/**
 * Perform one 12-stage DOP853 explicit RK step of size `h` (reused by `ode89` Richardson extrapolation).
 *
 * @param f - Wrapped vector RHS `(t, y) => number[]`.
 * @param t - Current time.
 * @param y - Current state vector.
 * @param h - Signed step size.
 * @param f0 - Precomputed `f(t, y)`.
 * @returns `{ yNew, K }` where `K[0..11]` are the 12 stage derivatives.
 */
export function dop853RawStep(
  f: (t: number, y: number[]) => number[],
  t: number,
  y: readonly number[],
  h: number,
  f0: readonly number[]
): { yNew: number[]; K: number[][] } {
  const n = y.length;
  const K: number[][] = new Array<number[]>(DOP853_N_STAGES);
  K[0] = f0.slice();
  const yStage = new Array<number>(n);

  for (let s = 1; s < DOP853_N_STAGES; s++) {
    const aRow = DOP853_A[s];
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let j = 0; j < s; j++) {
        const aij = aRow[j];
        if (aij !== 0) acc += aij * K[j][i];
      }
      yStage[i] = y[i] + h * acc;
    }
    K[s] = f(t + DOP853_C[s] * h, yStage.slice());
  }

  const yNew = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let s = 0; s < DOP853_N_STAGES; s++) {
      const bs = DOP853_B[s];
      if (bs !== 0) acc += bs * K[s][i];
    }
    yNew[i] = y[i] + h * acc;
  }
  return { yNew, K };
}

/** Build the 7th-order DOP853 dense-output interpolant for an accepted step (3 extra `f` evals). */
function buildDop853StepInterpolant(
  f: (t: number, y: number[]) => number[],
  tOld: number,
  tNew: number,
  yOld: readonly number[],
  yNew: readonly number[],
  fNew: readonly number[],
  KPrimary: readonly (readonly number[])[]
): { interp: StepInterpolant; extraNfev: number } {
  const h = tNew - tOld;
  const n = yOld.length;
  const KExt: number[][] = new Array<number[]>(DOP853_N_STAGES_EXTENDED);
  for (let s = 0; s < DOP853_N_STAGES; s++) {
    KExt[s] = KPrimary[s].slice();
  }
  KExt[DOP853_N_STAGES] = fNew.slice();

  const yStage = new Array<number>(n);
  for (let ex = 0; ex < 3; ex++) {
    const s = DOP853_N_STAGES + 1 + ex;
    const aRow = DOP853_A_EXTRA[ex];
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let j = 0; j < s; j++) {
        const aij = aRow[j];
        if (aij !== 0) acc += aij * KExt[j][i];
      }
      yStage[i] = yOld[i] + h * acc;
    }
    KExt[s] = f(tOld + DOP853_C_EXTRA[ex] * h, yStage.slice());
  }

  const F: number[][] = Array.from({ length: DOP853_INTERPOLATOR_POWER }, () =>
    new Array<number>(n).fill(0)
  );
  const fOld = KExt[0];
  for (let i = 0; i < n; i++) {
    const dy = yNew[i] - yOld[i];
    F[0][i] = dy;
    F[1][i] = h * fOld[i] - dy;
    F[2][i] = 2 * dy - h * (fNew[i] + fOld[i]);
  }
  for (let row = 0; row < 4; row++) {
    const dRow = DOP853_D[row];
    const target = F[3 + row];
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let j = 0; j < DOP853_N_STAGES_EXTENDED; j++) {
        const dj = dRow[j];
        if (dj !== 0) acc += dj * KExt[j][i];
      }
      target[i] = h * acc;
    }
  }

  return {
    interp: makeDop853Interpolant(tOld, tNew, yOld, F),
    extraNfev: 3,
  };
}

/** Core adaptive DOP853 driver returning trajectory and optional 7th-order step interpolants. */
export function runDop853(
  f: (t: number, y: number[]) => number[],
  t0: number,
  tf: number,
  y0: readonly number[],
  config: {
    rtol: number;
    atol: readonly number[];
    firstStep?: number;
    maxStep?: number;
    minStep?: number;
    maxIter?: number;
    needDense: boolean;
    evaluationMonitor?: EvaluationMonitorFn;
  }
): InternalIvpTrajectory {
  const n = y0.length;
  const dir = tf >= t0 ? 1 : -1;
  const maxStep = config.maxStep ?? Infinity;
  const minStepOpt = config.minStep ?? 0;
  const maxIter = odeAcceptedBudget(config.maxIter);
  const attemptCap = odeMaxAttempts(maxIter);

  let t = t0;
  let y = y0.slice();
  let fCurr = f(t, y);
  let nfev = 1;
  if (!fCurr.every(Number.isFinite)) {
    throw new Error(`solveODE DOP853: the derivative is not finite at t=${t}`);
  }
  if (config.evaluationMonitor) {
    config.evaluationMonitor(t, y.slice(), { step: 0, stage: 'init' });
  }

  const tOut: number[] = [t];
  const yOut: number[][] = [y.slice()];
  const interpolants: StepInterpolant[] = [];
  if (t0 === tf) {
    return { t: tOut, y: yOut, interpolants, nfev, njev: 0, nlu: 0, nsteps: 0, nrejected: 0 };
  }

  let hAbs: number;
  if (config.firstStep !== undefined) {
    hAbs = Math.min(Math.abs(config.firstStep), Math.abs(tf - t0), maxStep);
  } else {
    const init = selectInitialStep(f, t0, y, fCurr, tf, 8, config.rtol, config.atol, maxStep);
    hAbs = init.hAbs;
    nfev += init.nfev;
  }

  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;
  let stepRejected = false;

  while ((dir > 0 ? t < tf : t > tf) && nsteps < maxIter) {
    attempts++;
    const minStep = Math.max(minStepOpt, 10 * Number.EPSILON * Math.max(Math.abs(t), Math.abs(tf)));
    if (hAbs > maxStep) hAbs = maxStep;
    if (hAbs < minStep) hAbs = minStep;

    let h = hAbs * dir;
    let tNew = t + h;
    if (dir * (tNew - tf) > 0) {
      tNew = tf;
      h = tNew - t;
      hAbs = Math.abs(h);
    }
    if (h === 0 || !Number.isFinite(h) || t + h === t) {
      throw new Error(
        `solveODE DOP853: step size underflow at t=${t} (h=${h}); the step does not advance the independent variable.`
      );
    }

    const { yNew, K } = dop853RawStep(f, t, y, h, fCurr);
    nfev += DOP853_N_STAGES - 1;
    const fNew = f(tNew, yNew);
    nfev += 1;

    // Combined 5th/3rd-order Hairer DOP853 error norm
    let err5Sq = 0;
    let err3Sq = 0;
    let finite = yNew.every(Number.isFinite) && fNew.every(Number.isFinite);
    if (finite) {
      for (let i = 0; i < n; i++) {
        const sc = config.atol[i] + Math.max(Math.abs(y[i]), Math.abs(yNew[i])) * config.rtol;
        let e5 = DOP853_E5[DOP853_N_STAGES] * fNew[i];
        let e3 = DOP853_E3[DOP853_N_STAGES] * fNew[i];
        for (let s = 0; s < DOP853_N_STAGES; s++) {
          const ksi = K[s][i];
          if (DOP853_E5[s] !== 0) e5 += DOP853_E5[s] * ksi;
          if (DOP853_E3[s] !== 0) e3 += DOP853_E3[s] * ksi;
        }
        const r5 = e5 / sc;
        const r3 = e3 / sc;
        err5Sq += r5 * r5;
        err3Sq += r3 * r3;
      }
      if (!Number.isFinite(err5Sq) || !Number.isFinite(err3Sq)) finite = false;
    }

    let errorNorm: number;
    if (!finite) {
      errorNorm = Infinity;
    } else if (err5Sq === 0 && err3Sq === 0) {
      errorNorm = 0;
    } else {
      const denom = err5Sq + 0.01 * err3Sq;
      errorNorm = (hAbs * err5Sq) / Math.sqrt(denom * n);
    }

    if (errorNorm <= 1) {
      if (config.needDense) {
        const { interp, extraNfev } = buildDop853StepInterpolant(f, t, tNew, y, yNew, fNew, K);
        interpolants.push(interp);
        nfev += extraNfev;
      }
      t = tNew;
      y = yNew;
      fCurr = fNew;
      tOut.push(t);
      yOut.push(y.slice());
      nsteps++;
      if (config.evaluationMonitor) {
        config.evaluationMonitor(t, y.slice(), { step: nsteps, stage: 'accept' });
      }

      const factor =
        errorNorm === 0
          ? MAX_FACTOR
          : Math.min(MAX_FACTOR, SAFETY * Math.pow(errorNorm, ERROR_EXPONENT));
      hAbs *= stepRejected ? Math.min(1, factor) : Math.max(MIN_FACTOR, factor);
      stepRejected = false;
    } else {
      nrejected++;
      stepRejected = true;
      if (minStepOpt > 0 && hAbs <= minStepOpt) {
        throw new Error(
          `solveODE DOP853: step size underflow at t=${t} (h=${h}); the last error estimate is ${errorNorm} times its tolerance.`
        );
      }
      const factor = Number.isFinite(errorNorm)
        ? Math.max(MIN_FACTOR, SAFETY * Math.pow(errorNorm, ERROR_EXPONENT))
        : MIN_FACTOR;
      hAbs *= Math.min(1, factor);
    }

    if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
      throw odeMaxStepsError({
        method: 'DOP853',
        maxIter,
        acceptedSteps: nsteps,
        attempts,
        tStart: t0,
        tCurrent: t,
        tFinal: tf,
        lastStepMag: hAbs,
        fastestDecayRate: 0,
      });
    }
  }

  if (dir > 0 ? t < tf : t > tf) {
    throw odeMaxStepsError({
      method: 'DOP853',
      maxIter,
      acceptedSteps: nsteps,
      attempts,
      tStart: t0,
      tCurrent: t,
      tFinal: tf,
      lastStepMag: hAbs,
      fastestDecayRate: 0,
    });
  }

  return { t: tOut, y: yOut, interpolants, nfev, njev: 0, nlu: 0, nsteps, nrejected };
}

/**
 * Explicit 8th-order Dormand-Prince DOP853 solver (SciPy `scipy.integrate.DOP853` parity).
 *
 * Ideal for high-accuracy non-stiff ODEs (e.g., orbital mechanics, tight tolerances `rtol = 1e-12`).
 *
 * @param fun - Right-hand side `f(t, y)` returning `dy/dt`.
 * @param tSpan - Integration interval `[t0, tf]`.
 * @param y0 - Initial state scalar or vector.
 * @param options - Tolerance, step, `tEval`, `denseOutput`, `events`, and monitor options.
 * @returns The {@link SolveIvpResult} with optional 7th-order `sol` dense output.
 */
export function dop853(
  fun: OdeRhs,
  tSpan: readonly number[],
  y0: number | readonly number[],
  options: Omit<SolveIvpOptions, 'method'> = {}
): SolveIvpResult {
  if (typeof fun !== 'function') {
    throw new TypeError('dop853: fun must be a function');
  }
  const [t0, tf] = validateTspan('dop853', tSpan);
  const y0Vec = validateY0('dop853', y0);
  const n = y0Vec.length;
  const { rtol, atol } = resolveTolerances('dop853', n, options.rtol, options.atol, options.tol);
  const wrapped = wrapOdeRhs(fun, n, options.args ?? []);
  const needDense = Boolean(options.denseOutput || options.tEval);

  const traj = runDop853(wrapped, t0, tf, y0Vec, {
    rtol,
    atol,
    firstStep: options.firstStep,
    maxStep: options.maxStep,
    minStep: options.minStep,
    maxIter: options.maxIter,
    needDense,
    evaluationMonitor: options.evaluationMonitor,
  });

  const sol = needDense ? new IvpSolution(traj.t, traj.interpolants, y0Vec) : undefined;
  let tOut = traj.t;
  let yOut = traj.y;
  if (options.tEval && sol) {
    tOut = options.tEval.slice();
    yOut = sol.evalMany(tOut);
  }

  return {
    t: tOut,
    y: yOut,
    sol: options.denseOutput ? sol : undefined,
    nfev: traj.nfev,
    njev: 0,
    nlu: 0,
    status: 0,
    message: 'The solver successfully reached the end of the integration interval.',
    success: true,
    method: 'DOP853',
  };
}
