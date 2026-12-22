/**
 * Unified `solveIvp` (SciPy `scipy.integrate.solve_ivp` parity), Mathcad `odesolve`
 * (callable interpolating function return with Unit support across all methods),
 * and MATLAB `odextend` (#1634).
 *
 * Supports all 14 ODE/stiff/DAE methods: `RK23`, `RK45`, `DOP853`, `Radau`, `BDF`,
 * `LSODA`, `Adams` (`ode113`), `AdamsBDF`, `TR` (`ode23t`), `TRBDF2` (`ode23tb`),
 * `RK78` (`ode78`), `RK89` (`ode89`), `Bulstoer`, `Rosenbrock`, and `RODAS`, with
 * method-native continuous dense output (`IvpSolution`), `tEval`, `events`,
 * `vectorized` RHS, sparse/analytic Jacobians, mass matrices, and `evaluationMonitor`.
 *
 * @packageDocumentation
 */

import type { Unit } from '@danielsimonjr/mathts-core';
import { isUnitValue as isUnit } from '@danielsimonjr/mathts-matrix/internal';
import { odeAcceptedBudget, odeMaxAttempts, odeMaxStepsError } from '../ode/step-limit.js';
import { rosenbrockSolve, rodasSolve } from '../ode/stiff.js';
import { runAdams } from './adams.js';
import {
  buildHermiteSolution,
  IvpSolution,
  makeHermiteInterpolant,
  makeRadauInterpolant,
  makeRk45Interpolant,
} from './dense-output.js';
import { runDop853, type InternalIvpTrajectory } from './dop853.js';
import { runBulstoer, runRk78, runRk89 } from './high-order-rk.js';
import { BdfStepper, runLsoda } from './lsoda.js';
import {
  computeOdeJacobian,
  evaluateMassMatrix,
  factorLinearSystem,
  normalizeJacobianSpec,
  normalizeMassMatrix,
  normalizeOdeEvents,
  resolveTolerances,
  scanInterpolantEvents,
  selectInitialStep,
  solveOdeLinearSystem,
  validateNoUnknownKeys,
  validateTEval,
  validateTspan,
  validateY0,
  wrapOdeRhs,
  wrmsNorm,
} from './specs.js';
import { runTrBdf2, runTrapezoidal } from './trapezoidal.js';
import type {
  CanonicalOdeMethod,
  EvaluationMonitorFn,
  IvpSolutionLike,
  OdeJacobianSpec,
  OdeMassMatrixSpec,
  OdeMethod,
  OdeRhs,
  SolveIvpOptions,
  SolveIvpResult,
  StepInterpolant,
  VectorizedOdeRhs,
} from './types.js';

const SOLVE_IVP_ALLOWED_KEYS = new Set<string>([
  'method',
  'tEval',
  'denseOutput',
  'events',
  'vectorized',
  'args',
  'rtol',
  'atol',
  'tol',
  'firstStep',
  'maxStep',
  'minStep',
  'maxIter',
  'jac',
  'jacSparsity',
  'jacPattern',
  'massMatrix',
  'evaluationMonitor',
]);

/** Normalize user method string (case-insensitive + MATLAB/Mathcad aliases) to canonical form. */
export function normalizeOdeMethod(method: string | undefined): CanonicalOdeMethod {
  if (method === undefined) return 'RK45';
  const key = method.toUpperCase();
  switch (key) {
    case 'RK23':
    case 'ODE23':
      return 'RK23';
    case 'RK45':
    case 'ODE45':
      return 'RK45';
    case 'DOP853':
      return 'DOP853';
    case 'RADAU':
      return 'RADAU';
    case 'BDF':
    case 'ODE15S':
      return 'BDF';
    case 'LSODA':
    case 'ADAMSBDF':
      return 'LSODA';
    case 'ADAMS':
    case 'ODE113':
      return 'ADAMS';
    case 'TR':
    case 'ODE23T':
      return 'TR';
    case 'TRBDF2':
    case 'ODE23TB':
      return 'TRBDF2';
    case 'RK78':
    case 'ODE78':
      return 'RK78';
    case 'RK89':
    case 'ODE89':
      return 'RK89';
    case 'BULSTOER':
      return 'BULSTOER';
    case 'ROSENBROCK':
    case 'ODE23S':
      return 'ROSENBROCK';
    case 'RODAS':
      return 'RODAS';
    default:
      throw new RangeError(
        `solveIvp: unknown method "${method}". Available methods are RK23, RK45, DOP853, Radau, BDF, LSODA, Adams, AdamsBDF, TR (ode23t), TRBDF2 (ode23tb), RK78 (ode78), RK89 (ode89), Bulstoer, Rosenbrock, and RODAS.`
      );
  }
}

// =============================================================================
// RK23 (BS23) and RK45 (Dormand-Prince) with exact continuous extensions
// =============================================================================

const RK23_C = [0, 0.5, 0.75, 1];
const RK23_A: readonly (readonly number[])[] = [[], [0.5], [0, 0.75], [2 / 9, 1 / 3, 4 / 9]];
const RK23_B = [2 / 9, 1 / 3, 4 / 9, 0];
const RK23_E = [2 / 9 - 7 / 24, 1 / 3 - 1 / 4, 4 / 9 - 1 / 3, -1 / 8];

const RK45_C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1];
const RK45_A: readonly (readonly number[])[] = [
  [],
  [1 / 5],
  [3 / 40, 9 / 40],
  [44 / 45, -56 / 15, 32 / 9],
  [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
  [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
];
const RK45_B = [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0];
const RK45_E = [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40];

/** Adaptive RK23 or RK45 driver with SciPy-exact step control and dense output. */
export function runExplicitRk(
  kind: 'RK23' | 'RK45',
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

  const is23 = kind === 'RK23';
  const C = is23 ? RK23_C : RK45_C;
  const A = is23 ? RK23_A : RK45_A;
  const B = is23 ? RK23_B : RK45_B;
  const E = is23 ? RK23_E : RK45_E;
  const nStages = is23 ? 3 : 6; // primary stages before FSAL stage
  const errExp = is23 ? -1 / 3 : -1 / 5;
  const order = is23 ? 3 : 5;

  let t = t0;
  let y = y0.slice();
  let fCurr = f(t, y);
  let nfev = 1;
  if (!fCurr.every(Number.isFinite)) {
    throw new Error(`solveODE ${kind}: the derivative is not finite at t=${t}`);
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
    const init = selectInitialStep(
      f,
      t0,
      y,
      fCurr,
      tf,
      order - 1,
      config.rtol,
      config.atol,
      maxStep
    );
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
      throw new Error(`solveODE ${kind}: step size underflow at t=${t} (h=${h}).`);
    }

    const K: number[][] = new Array<number[]>(nStages + 1);
    K[0] = fCurr;
    const yStage = new Array<number>(n);
    for (let s = 1; s < nStages; s++) {
      const aRow = A[s];
      for (let i = 0; i < n; i++) {
        let acc = 0;
        for (let j = 0; j < s; j++) {
          if (aRow[j] !== 0) acc += aRow[j] * K[j][i];
        }
        yStage[i] = y[i] + h * acc;
      }
      K[s] = f(t + C[s] * h, yStage.slice());
    }
    const yNew = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let s = 0; s < nStages; s++) {
        if (B[s] !== 0) acc += B[s] * K[s][i];
      }
      yNew[i] = y[i] + h * acc;
    }
    const fNew = f(tNew, yNew);
    K[nStages] = fNew;
    nfev += nStages;

    const err = new Array<number>(n);
    const scale = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      let eAcc = 0;
      for (let s = 0; s <= nStages; s++) {
        if (E[s] !== 0) eAcc += E[s] * K[s][i];
      }
      err[i] = h * eAcc;
      scale[i] = config.atol[i] + Math.max(Math.abs(y[i]), Math.abs(yNew[i])) * config.rtol;
    }

    const errNorm =
      yNew.every(Number.isFinite) && fNew.every(Number.isFinite) ? wrmsNorm(err, scale) : Infinity;

    if (errNorm <= 1) {
      if (config.needDense) {
        interpolants.push(
          is23
            ? makeHermiteInterpolant(t, tNew, y, yNew, fCurr, fNew)
            : makeRk45Interpolant(t, tNew, y, K)
        );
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
      const factor = errNorm === 0 ? 10 : Math.min(10, 0.9 * Math.pow(errNorm, errExp));
      hAbs *= stepRejected ? Math.min(1, factor) : Math.max(0.2, factor);
      stepRejected = false;
    } else {
      nrejected++;
      stepRejected = true;
      if (minStepOpt > 0 && hAbs <= minStepOpt) {
        throw new Error(`solveODE ${kind}: step size underflow at t=${t} (h=${h}).`);
      }
      const factor = Number.isFinite(errNorm)
        ? Math.max(0.2, 0.9 * Math.pow(errNorm, errExp))
        : 0.2;
      hAbs *= Math.min(1, factor);
    }

    if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
      throw odeMaxStepsError({
        method: kind,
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
      method: kind,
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

// =============================================================================
// Full BDF and Radau drivers with dense output, mass matrix, and sparse/vec Jac
// =============================================================================

/** Full adaptive BDF (orders 1–5) driver powered by {@link BdfStepper}. */
export function runBdf(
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
    jacSpec: OdeJacobianSpec;
    massSpec: OdeMassMatrixSpec | null;
    needDense: boolean;
    evaluationMonitor?: EvaluationMonitorFn;
    rawVectorizedFun?: (t: number, Y: number[][]) => number[][];
  }
): InternalIvpTrajectory {
  const dir = tf >= t0 ? 1 : -1;
  const maxStep = config.maxStep ?? Infinity;
  const minStepOpt = config.minStep ?? 0;
  const maxIter = odeAcceptedBudget(config.maxIter);
  const attemptCap = odeMaxAttempts(maxIter);

  const f0 = f(t0, y0.slice());
  let nfev = 1;
  let njev = 0;
  let nlu = 0;
  if (!f0.every(Number.isFinite)) {
    throw new Error(`solveODE BDF: the derivative is not finite at t=${t0}`);
  }
  if (config.evaluationMonitor) {
    config.evaluationMonitor(t0, y0.slice(), { step: 0, stage: 'init' });
  }

  const tOut: number[] = [t0];
  const yOut: number[][] = [y0.slice()];
  const interpolants: StepInterpolant[] = [];
  if (t0 === tf) {
    return { t: tOut, y: yOut, interpolants, nfev, njev, nlu, nsteps: 0, nrejected: 0 };
  }

  let yPrime0 = f0;
  if (config.massSpec && config.massSpec.singular !== 'yes') {
    const M0 = evaluateMassMatrix(config.massSpec, t0, y0);
    const solved = solveOdeLinearSystem(M0, f0);
    if (solved && solved.every(Number.isFinite)) yPrime0 = solved;
  }

  let hAbs: number;
  if (config.firstStep !== undefined) {
    hAbs = Math.min(Math.abs(config.firstStep), Math.abs(tf - t0), maxStep);
  } else if (config.massSpec?.singular === 'yes') {
    hAbs = Math.min(1e-4, Math.abs(tf - t0) * 0.01, maxStep);
  } else {
    const init = selectInitialStep(f, t0, y0, yPrime0, tf, 1, config.rtol, config.atol, maxStep);
    hAbs = init.hAbs;
    nfev += init.nfev;
  }

  const bdf = new BdfStepper(t0, y0, yPrime0, hAbs, dir);
  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;

  while ((dir > 0 ? bdf.t < tf : bdf.t > tf) && nsteps < maxIter) {
    attempts++;
    const minStep = Math.max(
      minStepOpt,
      10 * Number.EPSILON * Math.max(Math.abs(bdf.t), Math.abs(tf))
    );
    const res = bdf.step(
      f,
      tf,
      config.rtol,
      config.atol,
      maxStep,
      minStep,
      config.jacSpec,
      config.massSpec,
      config.needDense,
      config.rawVectorizedFun
    );
    nfev += res.nfev;
    njev += res.njev;
    nlu += res.nlu;

    if (res.accepted) {
      if (config.needDense && res.interp) interpolants.push(res.interp);
      tOut.push(res.tNew);
      yOut.push(res.yNew.slice());
      nsteps++;
      if (config.evaluationMonitor) {
        config.evaluationMonitor(res.tNew, res.yNew.slice(), { step: nsteps, stage: 'accept' });
      }
    } else {
      nrejected++;
      if (bdf.hAbs < minStep) {
        throw new Error(`solveODE BDF: step size underflow at t=${bdf.t} (h=${bdf.hAbs}).`);
      }
    }

    if (attempts >= attemptCap && (dir > 0 ? bdf.t < tf : bdf.t > tf)) {
      throw odeMaxStepsError({
        method: 'BDF',
        maxIter,
        acceptedSteps: nsteps,
        attempts,
        tStart: t0,
        tCurrent: bdf.t,
        tFinal: tf,
        lastStepMag: bdf.hAbs,
        fastestDecayRate: 0,
      });
    }
  }

  if (dir > 0 ? bdf.t < tf : bdf.t > tf) {
    throw odeMaxStepsError({
      method: 'BDF',
      maxIter,
      acceptedSteps: nsteps,
      attempts,
      tStart: t0,
      tCurrent: bdf.t,
      tFinal: tf,
      lastStepMag: bdf.hAbs,
      fastestDecayRate: 0,
    });
  }

  return { t: tOut, y: yOut, interpolants, nfev, njev, nlu, nsteps, nrejected };
}

const S6 = Math.sqrt(6);
const RADAU_A = [
  [(88 - 7 * S6) / 360, (296 - 169 * S6) / 1800, (-2 + 3 * S6) / 225],
  [(296 + 169 * S6) / 1800, (88 + 7 * S6) / 360, (-2 - 3 * S6) / 225],
  [(16 - S6) / 36, (16 + S6) / 36, 1 / 9],
];
const RADAU_A_INV = [
  [2 + S6 / 2, (-36 + 29 * S6) / 30, (6 - 4 * S6) / 15],
  [(-36 - 29 * S6) / 30, 2 - S6 / 2, (6 + 4 * S6) / 15],
  [-1 + (8 * S6) / 3, -1 - (8 * S6) / 3, 5],
];
const RADAU_C = [(4 - S6) / 10, (4 + S6) / 10, 1];
const RADAU_E = [(-13 - 7 * S6) / 3, (-13 + 7 * S6) / 3, -1 / 3];
const RADAU_MU = 3 + Math.pow(3, 2 / 3) - Math.pow(3, 1 / 3);

/** Full adaptive 3-stage Radau IIA (order 5) driver with exact collocation dense output and mass matrix support. */
export function runRadau(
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
    jacSpec: OdeJacobianSpec;
    massSpec: OdeMassMatrixSpec | null;
    needDense: boolean;
    evaluationMonitor?: EvaluationMonitorFn;
    rawVectorizedFun?: (t: number, Y: number[][]) => number[][];
  }
): InternalIvpTrajectory {
  const n = y0.length;
  const dir = tf >= t0 ? 1 : -1;
  const maxStep = config.maxStep ?? Infinity;
  const minStepOpt = config.minStep ?? 0;
  const maxIter = odeAcceptedBudget(config.maxIter);
  const attemptCap = odeMaxAttempts(maxIter);
  const newtonTol = Math.max(
    (10 * Number.EPSILON) / config.rtol,
    Math.min(0.03, Math.sqrt(config.rtol))
  );

  let t = t0;
  let y = y0.slice();
  let fCurr = f(t, y);
  let nfev = 1;
  let njev = 0;
  let nlu = 0;
  if (!fCurr.every(Number.isFinite)) {
    throw new Error(`solveODE Radau: the derivative is not finite at t=${t}`);
  }
  if (config.evaluationMonitor) {
    config.evaluationMonitor(t, y.slice(), { step: 0, stage: 'init' });
  }

  const tOut: number[] = [t];
  const yOut: number[][] = [y.slice()];
  const interpolants: StepInterpolant[] = [];
  if (t0 === tf) {
    return { t: tOut, y: yOut, interpolants, nfev, njev, nlu, nsteps: 0, nrejected: 0 };
  }

  let hAbs: number;
  if (config.firstStep !== undefined) {
    hAbs = Math.min(Math.abs(config.firstStep), Math.abs(tf - t0), maxStep);
  } else if (config.massSpec?.singular === 'yes') {
    hAbs = Math.min(1e-4, Math.abs(tf - t0) * 0.01, maxStep);
  } else {
    const init = selectInitialStep(f, t0, y, fCurr, tf, 3, config.rtol, config.atol, maxStep);
    hAbs = init.hAbs;
    nfev += init.nfev;
  }

  let hAbsOld: number | null = null;
  let errNormOld: number | null = null;
  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;

  while ((dir > 0 ? t < tf : t > tf) && nsteps < maxIter) {
    attempts++;
    const minStep = Math.max(minStepOpt, 10 * Number.EPSILON * Math.max(Math.abs(t), Math.abs(tf)));
    if (hAbs > maxStep) {
      hAbs = maxStep;
      hAbsOld = null;
      errNormOld = null;
    } else if (hAbs < minStep) {
      hAbs = minStep;
      hAbsOld = null;
      errNormOld = null;
    }

    const jr = computeOdeJacobian(f, t, y, fCurr, config.jacSpec, config.rawVectorizedFun);
    const J = jr.J;
    nfev += jr.nfev;
    njev += jr.njev;
    const MStep = config.massSpec ? evaluateMassMatrix(config.massSpec, t, y) : null;
    const varyingMass = Boolean(config.massSpec && !config.massSpec.constant);

    let accepted = false;
    while (!accepted) {
      if (hAbs < minStep) {
        throw new Error(`solveODE Radau: step size underflow at t=${t} (h=${hAbs}).`);
      }
      let h = hAbs * dir;
      let tNew = t + h;
      if (dir * (tNew - tf) > 0) {
        tNew = tf;
        h = tNew - t;
        hAbs = Math.abs(h);
      }

      // Build 3n x 3n Newton block matrix:
      // - Constant/identity mass: block(i,k) = delta_{ik} M - h A_{ik} J
      // - Varying mass M(t,y):    block(i,k) = A^{-1}_{ik} M - h delta_{ik} J
      const big: number[][] = Array.from({ length: 3 * n }, () => new Array<number>(3 * n).fill(0));
      if (varyingMass && MStep) {
        for (let i = 0; i < 3; i++) {
          for (let k = 0; k < 3; k++) {
            const aInv = RADAU_A_INV[i][k];
            for (let r = 0; r < n; r++) {
              for (let col = 0; col < n; col++) {
                big[i * n + r][k * n + col] = aInv * MStep[r][col] - (i === k ? h * J[r][col] : 0);
              }
            }
          }
        }
      } else {
        for (let i = 0; i < 3; i++) {
          for (let k = 0; k < 3; k++) {
            const ha = h * RADAU_A[i][k];
            for (let r = 0; r < n; r++) {
              for (let col = 0; col < n; col++) {
                const mrc = i === k ? (MStep ? MStep[r][col] : r === col ? 1 : 0) : 0;
                big[i * n + r][k * n + col] = mrc - ha * J[r][col];
              }
            }
          }
        }
      }
      const solveBig = factorLinearSystem(big);
      nlu++;
      if (!solveBig) {
        hAbs *= 0.5;
        nrejected++;
        continue;
      }

      const Z: [number[], number[], number[]] = [
        new Array<number>(n).fill(0),
        new Array<number>(n).fill(0),
        new Array<number>(n).fill(0),
      ];
      const scale = y.map((yi, r) => config.atol[r] + Math.abs(yi) * config.rtol);
      let dOld: number | null = null;
      let converged = false;
      let nIter = 0;
      const maxNewtonIter = varyingMass ? 9 : 6;

      for (let iter = 0; iter < maxNewtonIter; iter++) {
        const YStages: [number[], number[], number[]] = [
          y.map((yi, r) => yi + Z[0][r]),
          y.map((yi, r) => yi + Z[1][r]),
          y.map((yi, r) => yi + Z[2][r]),
        ];
        const F: number[][] = [
          f(t + RADAU_C[0] * h, YStages[0]),
          f(t + RADAU_C[1] * h, YStages[1]),
          f(t + RADAU_C[2] * h, YStages[2]),
        ];
        nfev += 3;
        if (!F.every((row) => row.every(Number.isFinite))) break;

        const rhs = new Array<number>(3 * n).fill(0);
        if (varyingMass && config.massSpec) {
          for (let i = 0; i < 3; i++) {
            const Mi = evaluateMassMatrix(config.massSpec, t + RADAU_C[i] * h, YStages[i]);
            // aInvZ[col] = sum_k RADAU_A_INV[i][k] * Z[k][col] = h * Y'_i[col]
            const aInvZ = new Array<number>(n).fill(0);
            for (let k = 0; k < 3; k++) {
              const aInv = RADAU_A_INV[i][k];
              for (let col = 0; col < n; col++) aInvZ[col] += aInv * Z[k][col];
            }
            for (let r = 0; r < n; r++) {
              let mDot = 0;
              for (let col = 0; col < n; col++) mDot += Mi[r][col] * aInvZ[col];
              rhs[i * n + r] = -(mDot - h * F[i][r]);
            }
          }
        } else {
          for (let i = 0; i < 3; i++) {
            for (let r = 0; r < n; r++) {
              let mz = 0;
              if (MStep) {
                for (let col = 0; col < n; col++) mz += MStep[r][col] * Z[i][col];
              } else {
                mz = Z[i][r];
              }
              let hf = 0;
              for (let j = 0; j < 3; j++) hf += h * RADAU_A[i][j] * F[j][r];
              rhs[i * n + r] = -(mz - hf);
            }
          }
        }
        const dZ = solveBig(rhs);
        if (!dZ || !dZ.every(Number.isFinite)) break;
        let sq = 0;
        for (let i = 0; i < 3; i++) {
          for (let r = 0; r < n; r++) sq += (dZ[i * n + r] / scale[r]) ** 2;
        }
        const dNorm = Math.sqrt(sq / (3 * n));
        const rate = dOld === null ? null : dNorm / dOld;
        if (
          rate !== null &&
          (rate >= 1 || (Math.pow(rate, maxNewtonIter - iter) / (1 - rate)) * dNorm > newtonTol)
        ) {
          break;
        }
        for (let i = 0; i < 3; i++) {
          for (let r = 0; r < n; r++) Z[i][r] += dZ[i * n + r];
        }
        if (dNorm === 0 || (rate !== null && (rate / (1 - rate)) * dNorm < newtonTol)) {
          converged = true;
          nIter = iter + 1;
          break;
        }
        dOld = dNorm;
      }

      if (!converged) {
        hAbs *= 0.5;
        nrejected++;
        continue;
      }

      const yNew = y.map((yi, r) => yi + Z[2][r]);
      // Embedded 3rd-order Radau error estimate: (MU/h * M - J)^{-1} * (fCurr + M * (E^T Z) / h)
      const ez = new Array<number>(n);
      for (let r = 0; r < n; r++) {
        ez[r] = (RADAU_E[0] * Z[0][r] + RADAU_E[1] * Z[1][r] + RADAU_E[2] * Z[2][r]) / h;
      }
      const errRhs = new Array<number>(n);
      for (let r = 0; r < n; r++) {
        let mez = 0;
        if (MStep) {
          for (let col = 0; col < n; col++) mez += MStep[r][col] * ez[col];
        } else {
          mez = ez[r];
        }
        errRhs[r] = fCurr[r] + mez;
      }
      const Merr: number[][] = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (__, j) => {
          const mij = MStep ? MStep[i][j] : i === j ? 1 : 0;
          return (RADAU_MU / h) * mij - J[i][j];
        })
      );
      const errVec = solveOdeLinearSystem(Merr, errRhs);
      nlu++;
      const escale = yNew.map(
        (v, r) => config.atol[r] + Math.max(Math.abs(y[r]), Math.abs(v)) * config.rtol
      );
      const errNorm = errVec && errVec.every(Number.isFinite) ? wrmsNorm(errVec, escale) : Infinity;

      const safety = (0.9 * 13) / (12 + nIter);
      if (errNorm <= 1) {
        accepted = true;
        if (config.needDense) {
          interpolants.push(makeRadauInterpolant(t, tNew, y, Z));
        }
        const mult =
          errNormOld === null || hAbsOld === null || errNorm === 0
            ? 1
            : (hAbs / hAbsOld) * Math.pow(errNormOld / errNorm, 0.25);
        const factor =
          errNorm === 0
            ? 10
            : Math.min(10, Math.max(0.2, safety * Math.min(1, mult) * Math.pow(errNorm, -0.25)));
        hAbsOld = hAbs;
        errNormOld = Math.max(errNorm, 1e-4);
        t = tNew;
        y = yNew;
        fCurr = f(t, y);
        nfev++;
        tOut.push(t);
        yOut.push(y.slice());
        nsteps++;
        if (config.evaluationMonitor) {
          config.evaluationMonitor(t, y.slice(), { step: nsteps, stage: 'accept' });
        }
        hAbs *= factor;
      } else {
        nrejected++;
        const factor = Number.isFinite(errNorm)
          ? Math.max(0.2, safety * Math.pow(errNorm, -0.25))
          : 0.2;
        hAbs *= Math.min(0.8, factor);
      }

      attempts++;
      if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
        throw odeMaxStepsError({
          method: 'Radau',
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
  }

  if (dir > 0 ? t < tf : t > tf) {
    throw odeMaxStepsError({
      method: 'Radau',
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

  return { t: tOut, y: yOut, interpolants, nfev, njev, nlu, nsteps, nrejected };
}

/**
 * Wrap a non-singular mass matrix `M(t, y) y' = f(t, y)` into explicit `y' = M^{-1} f(t, y)`
 * for explicit methods (RK23, RK45, DOP853, Adams, RK78, RK89, Bulstoer).
 */
function wrapExplicitMassMatrix(
  f: (t: number, y: number[]) => number[],
  massSpec: OdeMassMatrixSpec
): (t: number, y: number[]) => number[] {
  if (massSpec.singular === 'yes') {
    throw new RangeError(
      'solveIvp: singular mass matrix requires an implicit solver (BDF, Radau, TR/ode23t, or TRBDF2/ode23tb)'
    );
  }
  if (massSpec.constant && Array.isArray(massSpec.massMatrix)) {
    const solver = factorLinearSystem(massSpec.massMatrix);
    if (!solver) {
      throw new RangeError(
        'solveIvp: mass matrix is singular; use an implicit solver (BDF, Radau, ode23t, or ode23tb)'
      );
    }
    return (t: number, y: number[]): number[] => {
      const rhs = f(t, y);
      const res = solver(rhs);
      if (!res) throw new RangeError('solveIvp: failed to invert constant mass matrix');
      return res;
    };
  }
  return (t: number, y: number[]): number[] => {
    const M = evaluateMassMatrix(massSpec, t, y);
    const rhs = f(t, y);
    const res = solveOdeLinearSystem(M, rhs);
    if (!res) {
      throw new RangeError(
        `solveIvp: mass matrix is singular at t=${t}; use an implicit solver (BDF, Radau, ode23t, or ode23tb)`
      );
    }
    return res;
  };
}

/**
 * SciPy-compatible Initial Value Problem solver `solveIvp(fun, tSpan, y0, options?)`.
 *
 * Integrates `dy/dt = fun(t, y)` (or `M(t, y) dy/dt = fun(t, y)` when `massMatrix` is provided)
 * on `tSpan = [t0, tf]` with full support for:
 * - Methods: `'RK45'` (default), `'RK23'`, `'DOP853'`, `'Radau'`, `'BDF'`, `'LSODA'`,
 *   `'Adams'` (`'ode113'`), `'AdamsBDF'`, `'TR'` (`'ode23t'`), `'TRBDF2'` (`'ode23tb'`),
 *   `'RK78'` (`'ode78'`), `'RK89'` (`'ode89'`), `'Bulstoer'`, `'Rosenbrock'`, `'RODAS'`.
 * - Dense output (`denseOutput: true` → `sol: IvpSolution`), `tEval`, `events` (terminal & direction),
 *   `vectorized` RHS, analytic or sparse-colored `jac`, `massMatrix`, and `evaluationMonitor`.
 * - Rejects unknown option keys with a `TypeError`.
 *
 * @param fun - Right-hand side `f(t, y, ...args) => dy/dt`.
 * @param tSpan - Two-element time interval `[t0, tf]`.
 * @param y0 - Initial state scalar or vector.
 * @param options - {@link SolveIvpOptions}.
 * @returns The {@link SolveIvpResult}.
 */
export function solveIvp(
  fun: OdeRhs | VectorizedOdeRhs,
  tSpan: readonly number[],
  y0: number | readonly number[],
  options: SolveIvpOptions = {}
): SolveIvpResult {
  if (typeof fun !== 'function') {
    throw new TypeError('solveIvp: fun must be a function');
  }
  if (options !== null && typeof options === 'object') {
    validateNoUnknownKeys('solveIvp', options as Record<string, unknown>, SOLVE_IVP_ALLOWED_KEYS);
  }
  const [t0, tf] = validateTspan('solveIvp', tSpan);
  const y0Vec = validateY0('solveIvp', y0);
  const n = y0Vec.length;
  const canonical = normalizeOdeMethod(options.method);
  const { rtol, atol } = resolveTolerances(
    'solveIvp',
    n,
    options.rtol,
    options.atol,
    options.tol,
    1e-3,
    1e-6
  );

  if (
    options.firstStep !== undefined &&
    (!Number.isFinite(options.firstStep) || options.firstStep <= 0)
  ) {
    throw new RangeError('solveIvp: firstStep must be finite and positive');
  }
  if (
    options.maxStep !== undefined &&
    (typeof options.maxStep !== 'number' || options.maxStep <= 0 || Number.isNaN(options.maxStep))
  ) {
    throw new RangeError('solveIvp: maxStep must be positive');
  }
  if (options.minStep !== undefined && (!Number.isFinite(options.minStep) || options.minStep < 0)) {
    throw new RangeError('solveIvp: minStep must be finite and non-negative');
  }

  const extraArgs = options.args ?? [];
  const isVectorized = options.vectorized === true;
  const rawVectorizedFun: ((t: number, Y: number[][]) => number[][]) | undefined = isVectorized
    ? (t, Y) => (fun as VectorizedOdeRhs)(t, Y, ...extraArgs)
    : undefined;

  const baseRhs: (t: number, y: number[]) => number[] = isVectorized
    ? (t, y) => {
        const colMat = y.map((v) => [v]);
        const res = (fun as VectorizedOdeRhs)(t, colMat, ...extraArgs);
        return res.map((row) => row[0]);
      }
    : wrapOdeRhs(fun as OdeRhs, n, extraArgs);

  const jacSpec = normalizeJacobianSpec(
    options.jac,
    options.jacSparsity ?? options.jacPattern,
    isVectorized
  );
  const massSpec = normalizeMassMatrix(options.massMatrix);
  const needDense = Boolean(options.denseOutput || options.tEval || options.events !== undefined);

  const tEvalChecked =
    options.tEval !== undefined ? validateTEval('solveIvp', options.tEval, t0, tf) : undefined;
  const normalizedEvents =
    options.events !== undefined ? normalizeOdeEvents(options.events, extraArgs) : undefined;

  let traj: InternalIvpTrajectory;
  switch (canonical) {
    case 'RK23':
    case 'RK45': {
      const fEff = massSpec ? wrapExplicitMassMatrix(baseRhs, massSpec) : baseRhs;
      traj = runExplicitRk(canonical, fEff, t0, tf, y0Vec, {
        rtol,
        atol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        needDense,
        evaluationMonitor: options.evaluationMonitor,
      });
      break;
    }
    case 'DOP853': {
      const fEff = massSpec ? wrapExplicitMassMatrix(baseRhs, massSpec) : baseRhs;
      traj = runDop853(fEff, t0, tf, y0Vec, {
        rtol,
        atol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        needDense,
        evaluationMonitor: options.evaluationMonitor,
      });
      break;
    }
    case 'RK78': {
      const fEff = massSpec ? wrapExplicitMassMatrix(baseRhs, massSpec) : baseRhs;
      traj = runRk78(fEff, t0, tf, y0Vec, {
        rtol,
        atol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        needDense,
        evaluationMonitor: options.evaluationMonitor,
      });
      break;
    }
    case 'RK89': {
      const fEff = massSpec ? wrapExplicitMassMatrix(baseRhs, massSpec) : baseRhs;
      traj = runRk89(fEff, t0, tf, y0Vec, {
        rtol,
        atol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        needDense,
        evaluationMonitor: options.evaluationMonitor,
      });
      break;
    }
    case 'BULSTOER': {
      const fEff = massSpec ? wrapExplicitMassMatrix(baseRhs, massSpec) : baseRhs;
      traj = runBulstoer(fEff, t0, tf, y0Vec, {
        rtol,
        atol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        needDense,
        evaluationMonitor: options.evaluationMonitor,
      });
      break;
    }
    case 'ADAMS': {
      const fEff = massSpec ? wrapExplicitMassMatrix(baseRhs, massSpec) : baseRhs;
      traj = runAdams(fEff, t0, tf, y0Vec, {
        rtol,
        atol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        needDense,
        evaluationMonitor: options.evaluationMonitor,
      });
      break;
    }
    case 'BDF': {
      traj = runBdf(baseRhs, t0, tf, y0Vec, {
        rtol,
        atol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        jacSpec,
        massSpec,
        needDense,
        evaluationMonitor: options.evaluationMonitor,
        rawVectorizedFun,
      });
      break;
    }
    case 'RADAU': {
      traj = runRadau(baseRhs, t0, tf, y0Vec, {
        rtol,
        atol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        jacSpec,
        massSpec,
        needDense,
        evaluationMonitor: options.evaluationMonitor,
        rawVectorizedFun,
      });
      break;
    }
    case 'LSODA': {
      traj = runLsoda(baseRhs, t0, tf, y0Vec, {
        rtol,
        atol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        jacSpec,
        massSpec,
        needDense,
        evaluationMonitor: options.evaluationMonitor,
        rawVectorizedFun,
      });
      break;
    }
    case 'TR': {
      traj = runTrapezoidal(baseRhs, t0, tf, y0Vec, {
        rtol,
        atol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        jacSpec,
        massSpec,
        needDense,
        evaluationMonitor: options.evaluationMonitor,
        rawVectorizedFun,
      });
      break;
    }
    case 'TRBDF2': {
      traj = runTrBdf2(baseRhs, t0, tf, y0Vec, {
        rtol,
        atol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        jacSpec,
        massSpec,
        needDense,
        evaluationMonitor: options.evaluationMonitor,
        rawVectorizedFun,
      });
      break;
    }
    case 'ROSENBROCK':
    case 'RODAS': {
      const fEff = massSpec ? wrapExplicitMassMatrix(baseRhs, massSpec) : baseRhs;
      let calls = 0;
      const counted = (t: unknown, y: unknown): number[] => {
        calls++;
        return fEff(t as number, y as number[]);
      };
      const jacFn =
        typeof jacSpec.jacobian === 'function'
          ? jacSpec.jacobian
          : Array.isArray(jacSpec.jacobian)
            ? () => jacSpec.jacobian as number[][]
            : undefined;
      const legacyOpts = {
        tol: rtol,
        firstStep: options.firstStep,
        maxStep: options.maxStep,
        minStep: options.minStep,
        maxIter: options.maxIter,
        jac: jacFn,
      };
      const raw =
        canonical === 'ROSENBROCK'
          ? rosenbrockSolve(counted, [t0, tf], y0Vec, legacyOpts)
          : rodasSolve(counted, [t0, tf], y0Vec, legacyOpts);
      const fs = needDense ? raw.t.map((ti, idx) => fEff(ti, raw.y[idx])) : [];
      const interps: StepInterpolant[] = [];
      if (needDense) {
        for (let k = 0; k < raw.t.length - 1; k++) {
          interps.push(
            makeHermiteInterpolant(raw.t[k], raw.t[k + 1], raw.y[k], raw.y[k + 1], fs[k], fs[k + 1])
          );
        }
      }
      if (options.evaluationMonitor) {
        for (let k = 0; k < raw.t.length; k++) {
          options.evaluationMonitor(raw.t[k], raw.y[k].slice(), { step: k, stage: 'accept' });
        }
      }
      traj = {
        t: raw.t,
        y: raw.y,
        interpolants: interps,
        nfev: calls + fs.length,
        njev: 0,
        nlu: raw.t.length - 1,
        nsteps: raw.t.length - 1,
        nrejected: 0,
      };
      break;
    }
  }

  const dir = tf >= t0 ? 1 : -1;
  let tOut = traj.t;
  let yOut = traj.y;
  let interps = traj.interpolants;
  let tEvents: number[][] | undefined;
  let yEvents: number[][][] | undefined;
  let status: 0 | 1 = 0;
  let message = 'The solver successfully reached the end of the integration interval.';

  if (normalizedEvents !== undefined) {
    const evRes = scanInterpolantEvents(interps, t0, y0Vec, normalizedEvents, dir);
    tEvents = evRes.tEvents;
    yEvents = evRes.yEvents;
    if (evRes.trunc) {
      status = 1;
      message = 'A termination event occurred.';
      const keep = evRes.trunc.stepIndex + 1;
      tOut = [...tOut.slice(0, keep), evRes.trunc.tStar];
      yOut = [...yOut.slice(0, keep), evRes.trunc.yStar];
      interps = interps.slice(0, keep);
    }
  }

  const sol = needDense ? new IvpSolution(tOut, interps, y0Vec) : undefined;

  if (tEvalChecked !== undefined && sol) {
    const tMaxCovered = tOut[tOut.length - 1];
    const filtered =
      status === 1
        ? tEvalChecked.filter((tv) => (dir >= 0 ? tv <= tMaxCovered : tv >= tMaxCovered))
        : tEvalChecked;
    tOut = filtered;
    yOut = sol.evalMany(filtered);
  }

  const result: SolveIvpResult = {
    t: tOut,
    y: yOut,
    nfev: traj.nfev,
    njev: traj.njev,
    nlu: traj.nlu,
    status,
    message,
    success: true,
    method: options.method ?? canonical,
  };
  if (options.denseOutput && sol) result.sol = sol;
  if (traj.methodHistory !== undefined) result.methodHistory = traj.methodHistory;
  if (tEvents !== undefined) {
    result.tEvents = tEvents;
    result.yEvents = yEvents;
  }
  return result;
}

// =============================================================================
// Unit wrapping helper (shared by odesolve and solveODE for all stiff/explicit methods)
// =============================================================================

/** Clone a MathTS `Unit` and assign a new SI base numeric value. */
export function cloneUnitWithValue(template: Unit, siValue: number): Unit {
  const copy = template.clone();
  copy.value = siValue;
  copy.clearExactSI();
  return copy;
}

/** Extract the SI numeric value of a `Unit` or plain `number`. */
function numericValueOf(v: unknown, label: string): number {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new RangeError(`${label}: expected finite numeric value`);
    return v;
  }
  if (isUnit(v)) {
    const val = v.value;
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new RangeError(`${label}: Unit must carry a finite numeric value`);
    }
    return val;
  }
  throw new TypeError(`${label}: expected a number or Unit`);
}

/** Accepted callback signatures for `odesolve` and unit-aware IVP solving. */
export type OdesolveFun =
  | ((t: number, y: number) => number)
  | ((t: number, y: number[]) => number[] | number)
  | ((t: Unit, y: Unit) => Unit)
  | ((t: Unit, y: Unit[]) => Unit[])
  | ((t: number, y: Unit) => Unit)
  | ((t: number, y: Unit[]) => Unit[])
  | ((t: Unit, y: number) => number | Unit)
  | ((t: Unit, y: number[]) => Array<number | Unit>)
  | ((t: unknown, y: unknown) => unknown);

/**
 * Solve an ODE with Unit-valued `tspan` and/or `y0` using ANY numeric IVP engine
 * (including stiff methods `BDF`, `Radau`, `Rosenbrock`, `RODAS`, `LSODA`, `DOP853`, etc.).
 *
 * Works in SI base values internally (where `d(y.value) / d(t.value) === f(tUnit, yUnit).value`
 * identically because SI base units are coherent) and re-wraps all outputs in the caller's units.
 */
export function solveUnitAwareIvp(
  fun: OdesolveFun,
  tspan: readonly unknown[],
  y0Raw: readonly unknown[],
  options: SolveIvpOptions & { unwrapScalarState?: boolean } = {}
): {
  t: unknown[];
  y: unknown[];
  sol: IvpSolution;
  tUnit: Unit | null;
  yUnits: Array<Unit | null>;
  raw: SolveIvpResult;
} {
  const t0Raw = tspan[0];
  const tfRaw = tspan[1];
  const tUnit = isUnit(t0Raw) ? t0Raw : null;
  if (tUnit !== null) {
    if (!isUnit(tfRaw)) {
      throw new TypeError('Inconsistent type of "t" dependant variables');
    }
    if (!tUnit.equalBase(tfRaw)) {
      throw new Error('tspan units must have compatible dimensions');
    }
  } else if (isUnit(tfRaw)) {
    throw new TypeError('Inconsistent type of "t" dependant variables');
  }

  const t0Num = numericValueOf(t0Raw, 'tspan[0]');
  const tfNum = numericValueOf(tfRaw, 'tspan[1]');
  const yUnits = y0Raw.map((v) => (isUnit(v) ? v : null));
  const y0Num = y0Raw.map((v, i) => numericValueOf(v, `y0[${i}]`));
  const unwrapScalar = options.unwrapScalarState === true && y0Raw.length === 1;
  const invoke = fun as (t: unknown, y: unknown) => unknown;

  const numericFun: OdeRhs = (tNum, yVec): number[] => {
    const tArg: unknown = tUnit ? cloneUnitWithValue(tUnit, tNum) : tNum;
    const yArgArr: unknown[] = yVec.map((val, i) =>
      yUnits[i] ? cloneUnitWithValue(yUnits[i]!, val) : val
    );
    const yArg: unknown = unwrapScalar ? yArgArr[0] : yArgArr;
    const res = invoke(tArg, yArg);
    const resArr = Array.isArray(res) ? res : [res];
    if (resArr.length !== y0Num.length) {
      throw new RangeError(`ODE RHS returned length ${resArr.length}, expected ${y0Num.length}`);
    }
    return resArr.map((v, i) => numericValueOf(v, `f[${i}]`));
  };

  const numOpts: SolveIvpOptions = { ...options, denseOutput: true };
  delete (numOpts as { unwrapScalarState?: boolean }).unwrapScalarState;
  const raw = solveIvp(numericFun, [t0Num, tfNum], y0Num, numOpts);
  const sol = raw.sol as IvpSolution;

  const tOut: unknown[] = tUnit ? raw.t.map((v) => cloneUnitWithValue(tUnit, v)) : raw.t;
  const yOut: unknown[] = raw.y.map((row) =>
    row.map((v, i) => (yUnits[i] ? cloneUnitWithValue(yUnits[i]!, v) : v))
  );

  return { t: tOut, y: yOut, sol, tUnit, yUnits, raw };
}

/** Callable interpolating function returned by Mathcad-style {@link odesolve}. */
export interface OdesolveCallable {
  (t: number | Unit): number | number[] | Unit | Unit[];
  /** Underlying continuous solution interpolant. */
  readonly sol: IvpSolutionLike;
  /** Accepted step times (in original numeric or Unit type). */
  readonly t: readonly unknown[];
  /** Accepted step states (in original scalar/vector and numeric/Unit type). */
  readonly y: readonly unknown[];
  /** Method used to solve the ODE. */
  readonly method: string;
  /** Evaluate the first derivative `y'(t)` at scalar `t`. */
  evalDerivative(t: number | Unit): number | number[];
}

/**
 * Mathcad-compatible `odesolve(fun, tSpan, y0, options?)` returning a callable
 * interpolating function `y(t)` over `[t0, tf]`.
 *
 * Supports both plain numeric and `Unit`-valued `tspan`/`y0` across ALL solver methods
 * (including stiff methods `BDF`, `Radau`, `LSODA`, `Rosenbrock`, `RODAS`, `ode23t`, `ode23tb`).
 *
 * @param fun - Right-hand side `f(t, y) => dy/dt`.
 * @param tSpan - Interval `[t0, tf]` (numbers or `Unit`s).
 * @param y0 - Initial state (scalar or array of numbers or `Unit`s).
 * @param options - {@link SolveIvpOptions} (default method `'LSODA'` for automatic stiffness handling).
 * @returns Callable interpolating function `(t) => y(t)` with `.sol`, `.t`, `.y`, `.evalDerivative`.
 */
export function odesolve(
  fun: (t: number, y: number) => number,
  tSpan: readonly number[],
  y0: number,
  options?: SolveIvpOptions
): OdesolveCallable;
export function odesolve(
  fun: (t: number, y: number[]) => number[] | number,
  tSpan: readonly number[],
  y0: readonly number[],
  options?: SolveIvpOptions
): OdesolveCallable;
export function odesolve(
  fun: (t: Unit, y: Unit) => Unit,
  tSpan: readonly Unit[],
  y0: Unit,
  options?: SolveIvpOptions
): OdesolveCallable;
export function odesolve(
  fun: (t: Unit, y: Unit[]) => Unit[],
  tSpan: readonly Unit[],
  y0: readonly Unit[],
  options?: SolveIvpOptions
): OdesolveCallable;
export function odesolve(
  fun: OdesolveFun,
  tSpan: readonly unknown[],
  y0: unknown,
  options?: SolveIvpOptions
): OdesolveCallable;
export function odesolve(
  fun: OdesolveFun,
  tSpan: readonly unknown[],
  y0: unknown,
  options: SolveIvpOptions = {}
): OdesolveCallable {
  if (typeof fun !== 'function') {
    throw new TypeError('odesolve: fun must be a function');
  }
  if (!Array.isArray(tSpan) || tSpan.length !== 2) {
    throw new TypeError('odesolve: tSpan must be a 2-element array [t0, tf]');
  }
  const isScalar = !Array.isArray(y0);
  const y0Arr = isScalar ? [y0] : (y0 as unknown[]).slice();
  const hasUnits = tSpan.some(isUnit) || y0Arr.some(isUnit);
  const method: OdeMethod = options.method ?? 'LSODA';

  if (hasUnits) {
    const solved = solveUnitAwareIvp(fun, tSpan, y0Arr, {
      ...options,
      method,
      rtol: options.rtol ?? options.tol ?? 1e-6,
      atol: options.atol ?? 1e-9,
      unwrapScalarState: isScalar,
    });
    const evalFn = (tQuery: number | Unit): number | number[] | Unit | Unit[] => {
      const tNum = numericValueOf(tQuery, 'odesolve(t)');
      const vals = solved.sol.eval(tNum);
      const wrapped = vals.map((v, i) =>
        solved.yUnits[i] ? cloneUnitWithValue(solved.yUnits[i]!, v) : v
      );
      return isScalar ? (wrapped[0] as number | Unit) : (wrapped as number[] | Unit[]);
    };
    const callable = Object.assign(evalFn, {
      sol: solved.sol,
      t: solved.t,
      y: isScalar ? solved.y.map((row) => (row as unknown[])[0]) : solved.y,
      method: solved.raw.method,
      evalDerivative(tQuery: number | Unit): number | number[] {
        const tNum = numericValueOf(tQuery, 'odesolve.evalDerivative(t)');
        const d = solved.sol.evalDerivative(tNum);
        return isScalar ? d[0] : d;
      },
    });
    return callable;
  }

  const y0Vec = validateY0('odesolve', y0Arr as number[]);
  const scalarFun = fun as (t: number, y: number) => number;
  const vectorFun = fun as (t: number, y: number[]) => number[] | number;
  const wrappedFun: OdeRhs = isScalar
    ? (ti, yi) => scalarFun(ti, yi[0])
    : (ti, yi) => vectorFun(ti, yi);
  const res = solveIvp(wrappedFun, tSpan as number[], y0Vec, {
    ...options,
    method,
    rtol: options.rtol ?? options.tol ?? 1e-6,
    atol: options.atol ?? 1e-9,
    denseOutput: true,
  });
  const sol = res.sol!;
  const evalFn = (tQuery: number | Unit): number | number[] => {
    const tNum = numericValueOf(tQuery, 'odesolve(t)');
    const vals = sol.eval(tNum);
    return isScalar ? vals[0] : vals;
  };
  return Object.assign(evalFn, {
    sol,
    t: res.t,
    y: isScalar ? res.y.map((row) => row[0]) : res.y,
    method: res.method,
    evalDerivative(tQuery: number | Unit): number | number[] {
      const tNum = numericValueOf(tQuery, 'odesolve.evalDerivative(t)');
      const d = sol.evalDerivative(tNum);
      return isScalar ? d[0] : d;
    },
  });
}

/**
 * MATLAB-compatible `odextend(sol, odefun, tfinal, initval?, options?)`.
 *
 * Extends an existing ODE solution from `sol.t[sol.t.length - 1]` to a new final time
 * `tfinal`, concatenating the time/state trajectories and continuous dense-output
 * segments into a single unified {@link SolveIvpResult}.
 *
 * @param sol - Previous {@link SolveIvpResult} (must contain `t` and `y`; `sol.sol` preserved/extended).
 * @param odefun - ODE right-hand side `f(t, y) => dy/dt` for the extended interval.
 * @param tfinal - New target final time (must extend in the same integration direction).
 * @param initval - Optional replacement initial state at the restart point (default: `sol.y[last]`).
 * @param options - Optional {@link SolveIvpOptions} (defaults to `sol.method` and `denseOutput: true`).
 * @returns Combined extended {@link SolveIvpResult}.
 */
export function odextend(
  sol: SolveIvpResult,
  odefun: OdeRhs,
  tfinal: number,
  initval?: number | readonly number[],
  options: SolveIvpOptions = {}
): SolveIvpResult {
  if (
    !sol ||
    typeof sol !== 'object' ||
    !Array.isArray(sol.t) ||
    !Array.isArray(sol.y) ||
    sol.t.length === 0
  ) {
    throw new TypeError('odextend: first argument must be a non-empty SolveIvpResult');
  }
  if (typeof odefun !== 'function') {
    throw new TypeError('odextend: odefun must be a function');
  }
  if (typeof tfinal !== 'number' || !Number.isFinite(tfinal)) {
    throw new RangeError('odextend: tfinal must be a finite number');
  }

  const tStart = sol.t[0];
  const tEndOld = sol.t[sol.t.length - 1];
  if (sol.t.length >= 2) {
    const oldDir = tEndOld >= tStart ? 1 : -1;
    if (oldDir * (tfinal - tEndOld) < 0) {
      throw new RangeError(
        `odextend: tfinal (${tfinal}) must extend beyond previous endpoint (${tEndOld}) in the same direction`
      );
    }
  }

  const yRestart =
    initval !== undefined ? validateY0('odextend', initval) : sol.y[sol.y.length - 1].slice();
  const method = (options.method ?? sol.method ?? 'RK45') as OdeMethod;
  const ext = solveIvp(odefun, [tEndOld, tfinal], yRestart, {
    ...options,
    method,
    denseOutput: true,
  });

  // Concatenate t and y without duplicating the seam point tEndOld
  const combinedT = [...sol.t, ...ext.t.slice(1)];
  const combinedY = [...sol.y.map((r) => r.slice()), ...ext.y.slice(1).map((r) => r.slice())];

  // Combine dense-output segments if both solutions carry IvpSolution instances
  let combinedSol: IvpSolution | undefined;
  const oldIvp = sol.sol instanceof IvpSolution ? sol.sol : null;
  const newIvp = ext.sol instanceof IvpSolution ? ext.sol : null;
  if (oldIvp && newIvp) {
    const segTs = [...oldIvp.ts, ...newIvp.ts.slice(1)];
    const segInterps = [...oldIvp.interpolants, ...newIvp.interpolants];
    combinedSol = new IvpSolution(segTs, segInterps, combinedY[0]);
  } else if (newIvp) {
    // Reconstruct Hermite segments for old trajectory + append new interpolants
    const fOld = sol.t.map((ti, i) => wrapOdeRhs(odefun, yRestart.length)(ti, sol.y[i]));
    const oldBuilt = buildHermiteSolution(sol.t, sol.y, fOld);
    const segTs = [...oldBuilt.ts, ...newIvp.ts.slice(1)];
    const segInterps = [...oldBuilt.interpolants, ...newIvp.interpolants];
    combinedSol = new IvpSolution(segTs, segInterps, combinedY[0]);
  }

  const out: SolveIvpResult = {
    t: combinedT,
    y: combinedY,
    sol: combinedSol,
    nfev: (sol.nfev ?? 0) + ext.nfev,
    njev: (sol.njev ?? 0) + ext.njev,
    nlu: (sol.nlu ?? 0) + ext.nlu,
    status: ext.status,
    message: ext.message,
    success: ext.success,
    method: ext.method,
  };
  if (sol.tEvents || ext.tEvents) {
    const prevTE = sol.tEvents ?? [];
    const nextTE = ext.tEvents ?? [];
    const prevYE = sol.yEvents ?? [];
    const nextYE = ext.yEvents ?? [];
    const count = Math.max(prevTE.length, nextTE.length);
    out.tEvents = Array.from({ length: count }, (_, i) => [
      ...(prevTE[i] ?? []),
      ...(nextTE[i] ?? []),
    ]);
    out.yEvents = Array.from({ length: count }, (_, i) => [
      ...(prevYE[i] ?? []),
      ...(nextYE[i] ?? []),
    ]);
  }
  return out;
}
