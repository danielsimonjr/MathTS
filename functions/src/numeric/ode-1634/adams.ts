/**
 * Variable-step, variable-order (1–12) Adams-Bashforth-Moulton (PECE) multistep
 * ODE solver (`ode113` and Mathcad `Adams`) (#1634).
 *
 * Implements Shampine & Gordon's modified divided-difference `DE/STEP` algorithm
 * (the algorithm behind MATLAB `ode113` and Mathcad `Adams`):
 * - Adams-Bashforth predictor of order `k`,
 * - Adams-Moulton local-extrapolation corrector of order `k + 1`,
 * - Automatic order selection across orders 1 through 12,
 * - Smooth variable step-size rescaling via `psi`/`beta` divided-difference ratios,
 * - Step-by-step {@link AdamsStepper} also shared by the LSODA / AdamsBDF stiffness switcher.
 *
 * @packageDocumentation
 */

import { odeAcceptedBudget, odeMaxAttempts, odeMaxStepsError } from '../ode/step-limit.js';
import { IvpSolution, makeHermiteInterpolant } from './dense-output.js';
import type { InternalIvpTrajectory } from './dop853.js';
import type { MathcadOdeResult } from './high-order-rk.js';
import {
  normalizeOdeEvents,
  resolveTolerances,
  scanInterpolantEvents,
  selectInitialStep,
  validateTEval,
  validateTspan,
  validateY0,
  wrapOdeRhs,
  wrmsNorm,
} from './specs.js';
import type {
  EvaluationMonitorFn,
  OdeRhs,
  SolveIvpOptions,
  SolveIvpResult,
  StepInterpolant,
} from './types.js';

const ADAMS_MAX_ORDER = 12;

/** Outcome of a single trial step in {@link AdamsStepper}. */
export interface AdamsStepOutcome {
  accepted: boolean;
  tNew: number;
  yNew: number[];
  fNew: number[];
  errorNorm: number;
  /** Estimated local Lipschitz constant `‖f(tNew, yNew) - f(tNew, yPred)‖ / ‖yNew - yPred‖` (for LSODA stiffness detection). */
  lipschitzEstimate: number;
  hUsed: number;
  nfev: number;
  order: number;
}

/**
 * Stateful variable-step, variable-order (1–12) Adams-Bashforth-Moulton PECE stepper.
 *
 * Exposed internally so both `ode113`/`Adams` and `LSODA`/`AdamsBDF` share one
 * exact Shampine & Gordon divided-difference implementation.
 */
export class AdamsStepper {
  public t: number;
  public y: number[];
  public fCurr: number[];
  public hAbs: number;
  public order: number;
  public readonly dir: number;
  public readonly n: number;

  private phi: number[][];
  private psi: number[];
  private kOld: number;
  private stepsSinceReset: number;
  private consecutiveRejects: number;
  private maxOrder: number;

  constructor(
    t0: number,
    y0: readonly number[],
    f0: readonly number[],
    hAbs: number,
    dir: number,
    maxOrder = ADAMS_MAX_ORDER
  ) {
    this.n = y0.length;
    this.t = t0;
    this.y = y0.slice();
    this.fCurr = f0.slice();
    this.hAbs = hAbs;
    this.dir = dir;
    this.maxOrder = Math.max(1, Math.min(ADAMS_MAX_ORDER, maxOrder));
    this.order = 1;
    this.kOld = 0;
    this.stepsSinceReset = 0;
    this.consecutiveRejects = 0;
    this.phi = Array.from({ length: ADAMS_MAX_ORDER + 3 }, () => new Array<number>(this.n).fill(0));
    this.psi = new Array<number>(ADAMS_MAX_ORDER + 2).fill(0);
    this.phi[1] = f0.slice();
  }

  /** Reset multistep history to order 1 at the current `(t, y, fCurr)` (e.g. after a stiffness switch). */
  public reset(t: number, y: readonly number[], fCurr: readonly number[], hAbs: number): void {
    this.t = t;
    this.y = y.slice();
    this.fCurr = fCurr.slice();
    this.hAbs = hAbs;
    this.order = 1;
    this.kOld = 0;
    this.stepsSinceReset = 0;
    this.consecutiveRejects = 0;
    for (let i = 0; i < this.phi.length; i++) this.phi[i].fill(0);
    this.psi.fill(0);
    this.phi[1] = fCurr.slice();
  }

  /** Attempt one PECE step bounded by `tf`, `maxStep`, and `minStep`. */
  public tryStep(
    f: (t: number, y: number[]) => number[],
    tf: number,
    rtol: number,
    atol: readonly number[],
    maxStep: number,
    minStep: number
  ): AdamsStepOutcome {
    const n = this.n;
    const k = this.order;
    if (this.hAbs > maxStep) this.hAbs = maxStep;
    if (this.hAbs < minStep) this.hAbs = minStep;

    let h = this.hAbs * this.dir;
    let tNew = this.t + h;
    if (this.dir * (tNew - tf) > 0) {
      tNew = tf;
      h = tNew - this.t;
      this.hAbs = Math.abs(h);
    }

    // Compute updated step-span sums psiNew[1..k+1]
    const psiNew = new Array<number>(ADAMS_MAX_ORDER + 2).fill(0);
    psiNew[1] = h;
    for (let i = 2; i <= k + 1; i++) {
      psiNew[i] = h + this.psi[i - 1];
    }

    // Rescale modified divided differences phiStar[1..k]
    const phiStar: number[][] = Array.from({ length: k + 1 }, () => new Array<number>(n).fill(0));
    phiStar[1] = this.phi[1].slice();
    let beta = 1;
    for (let i = 2; i <= k; i++) {
      const denom = this.psi[i - 1];
      beta *= denom === 0 ? 1 : psiNew[i - 1] / denom;
      const src = this.phi[i];
      const dst = phiStar[i];
      for (let j = 0; j < n; j++) dst[j] = beta * src[j];
    }

    // Shampine-Gordon integration coefficients g[1..k+1]
    const c = new Array<number>(k + 2).fill(0);
    for (let q = 1; q <= k + 1; q++) c[q] = 1 / q;
    const g = new Array<number>(k + 2).fill(0);
    g[1] = 1;
    for (let i = 2; i <= k + 1; i++) {
      const ratio = h / psiNew[i - 1];
      const limit = k + 2 - i;
      for (let q = 1; q <= limit; q++) {
        c[q] = c[q] - ratio * c[q + 1];
      }
      g[i] = c[1];
    }

    // Predict (Adams-Bashforth order k)
    const yPred = this.y.slice();
    for (let i = 1; i <= k; i++) {
      const hg = h * g[i];
      const ps = phiStar[i];
      for (let j = 0; j < n; j++) yPred[j] += hg * ps[j];
    }

    // Evaluate at predictor
    const fPred = f(tNew, yPred);
    let nfev = 1;
    if (!fPred.every(Number.isFinite)) {
      this.consecutiveRejects++;
      this.hAbs *= 0.25;
      if (this.consecutiveRejects >= 3 && this.order > 1) {
        this.order = 1;
        this.kOld = 0;
        this.stepsSinceReset = 0;
        this.phi[1] = this.fCurr.slice();
      }
      return {
        accepted: false,
        tNew,
        yNew: yPred,
        fNew: fPred,
        errorNorm: Infinity,
        lipschitzEstimate: Infinity,
        hUsed: h,
        nfev,
        order: k,
      };
    }

    // phiSum = sum_{i=1}^k phiStar[i], phiE = fPred - phiSum
    const phiSum = new Array<number>(n).fill(0);
    for (let i = 1; i <= k; i++) {
      const ps = phiStar[i];
      for (let j = 0; j < n; j++) phiSum[j] += ps[j];
    }
    const phiE = new Array<number>(n);
    for (let j = 0; j < n; j++) phiE[j] = fPred[j] - phiSum[j];

    // Correct (Adams-Moulton local extrapolation order k+1)
    const yNew = new Array<number>(n);
    const errVec = new Array<number>(n);
    const scale = new Array<number>(n);
    const hgCorr = h * g[k + 1];
    const hgErr = h * (g[k + 1] - g[k]);
    for (let j = 0; j < n; j++) {
      yNew[j] = yPred[j] + hgCorr * phiE[j];
      errVec[j] = hgErr * phiE[j];
      scale[j] = atol[j] + Math.max(Math.abs(this.y[j]), Math.abs(yNew[j])) * rtol;
    }

    const errNorm = yNew.every(Number.isFinite) ? wrmsNorm(errVec, scale) : Infinity;

    if (errNorm <= 1) {
      // Final evaluation (the second E in PECE)
      const fNew = f(tNew, yNew);
      nfev++;
      if (!fNew.every(Number.isFinite)) {
        this.consecutiveRejects++;
        this.hAbs *= 0.25;
        return {
          accepted: false,
          tNew,
          yNew,
          fNew,
          errorNorm: Infinity,
          lipschitzEstimate: Infinity,
          hUsed: h,
          nfev,
          order: k,
        };
      }

      // Estimate local Lipschitz constant L = ||fNew - fPred|| / ||yNew - yPred||
      let dfSq = 0;
      let dySq = 0;
      for (let j = 0; j < n; j++) {
        const df = fNew[j] - fPred[j];
        const dy = yNew[j] - yPred[j];
        dfSq += df * df;
        dySq += dy * dy;
      }
      const lipschitzEstimate = dySq > 1e-30 ? Math.sqrt(dfSq / dySq) : 0;

      // Update divided-difference table phi[1..k+2]
      const phiNew: number[][] = Array.from({ length: ADAMS_MAX_ORDER + 3 }, () =>
        new Array<number>(n).fill(0)
      );
      for (let j = 0; j < n; j++) {
        phiNew[k + 1][j] = fNew[j] - phiSum[j];
      }
      if (this.kOld >= k) {
        for (let j = 0; j < n; j++) {
          phiNew[k + 2][j] = phiNew[k + 1][j] - this.phi[k + 1][j];
        }
      }
      for (let i = k; i >= 1; i--) {
        const ps = phiStar[i];
        const nextRow = phiNew[i + 1];
        const dst = phiNew[i];
        for (let j = 0; j < n; j++) dst[j] = ps[j] + nextRow[j];
      }

      this.phi = phiNew;
      this.psi = psiNew;
      this.kOld = k;
      this.t = tNew;
      this.y = yNew;
      this.fCurr = fNew;
      this.stepsSinceReset++;
      this.consecutiveRejects = 0;

      // Order selection (raise, keep, or lower in 1..maxOrder)
      let errM1 = Infinity;
      if (k > 1) {
        const vM1 = new Array<number>(n);
        for (let j = 0; j < n; j++) vM1[j] = h * g[k] * phiNew[k][j];
        errM1 = wrmsNorm(vM1, scale);
      }
      let errP1 = Infinity;
      if (k < this.maxOrder && this.stepsSinceReset > k + 1) {
        const vP1 = new Array<number>(n);
        for (let j = 0; j < n; j++) vP1[j] = h * g[k + 1] * phiNew[k + 2][j];
        errP1 = wrmsNorm(vP1, scale);
      }

      if (k < this.maxOrder && this.stepsSinceReset >= k && errP1 < 0.5 * errNorm) {
        this.order = k + 1;
      } else if (k > 1 && errM1 < 0.5 * errNorm) {
        this.order = k - 1;
      }

      const factor =
        errNorm === 0
          ? 2.0
          : Math.min(
              2.0,
              Math.max(0.5, 0.9 * Math.pow(Math.max(errNorm, 1e-16), -1 / (this.order + 1)))
            );
      this.hAbs *= factor;

      return {
        accepted: true,
        tNew,
        yNew,
        fNew,
        errorNorm: errNorm,
        lipschitzEstimate,
        hUsed: h,
        nfev,
        order: k,
      };
    }

    // Rejected step: shrink step size and drop order if repeatedly rejected
    this.consecutiveRejects++;
    const factor = Number.isFinite(errNorm)
      ? Math.max(0.2, Math.min(0.5, 0.9 * Math.pow(errNorm, -1 / (k + 1))))
      : 0.25;
    this.hAbs *= factor;
    if (this.consecutiveRejects >= 3 && this.order > 1) {
      this.order = Math.max(1, this.order - 1);
    }
    if (this.consecutiveRejects >= 5) {
      this.reset(this.t, this.y, this.fCurr, this.hAbs);
    }

    // Estimate true local Lipschitz constant ||f(tNew, yNew) - f(tNew, yPred)|| / ||yNew - yPred||
    // only when yNew is finite and differs meaningfully from yPred.
    let lipschitzEstimate = 0;
    if (yNew.every(Number.isFinite)) {
      let dySq = 0;
      let yScaleSq = 0;
      for (let j = 0; j < n; j++) {
        dySq += (yNew[j] - yPred[j]) ** 2;
        yScaleSq += (1 + Math.abs(yNew[j])) ** 2;
      }
      if (dySq > 1e-24 * yScaleSq) {
        const fCorr = f(tNew, yNew);
        nfev++;
        if (fCorr.every(Number.isFinite)) {
          let dfSq = 0;
          for (let j = 0; j < n; j++) dfSq += (fCorr[j] - fPred[j]) ** 2;
          lipschitzEstimate = Math.sqrt(dfSq / dySq);
        }
      }
    }

    return {
      accepted: false,
      tNew,
      yNew,
      fNew: fPred,
      errorNorm: errNorm,
      lipschitzEstimate,
      hUsed: h,
      nfev,
      order: k,
    };
  }
}

/** Core variable-step, variable-order (1–12) Adams-Bashforth-Moulton driver. */
export function runAdams(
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
  const dir = tf >= t0 ? 1 : -1;
  const maxStep = config.maxStep ?? Infinity;
  const minStepOpt = config.minStep ?? 0;
  const maxIter = odeAcceptedBudget(config.maxIter);
  const attemptCap = odeMaxAttempts(maxIter);

  const f0 = f(t0, y0.slice());
  let nfev = 1;
  if (!f0.every(Number.isFinite)) {
    throw new Error(`solveODE Adams: the derivative is not finite at t=${t0}`);
  }
  if (config.evaluationMonitor) {
    config.evaluationMonitor(t0, y0.slice(), { step: 0, stage: 'init' });
  }

  const tOut: number[] = [t0];
  const yOut: number[][] = [y0.slice()];
  const interpolants: StepInterpolant[] = [];
  if (t0 === tf) {
    return { t: tOut, y: yOut, interpolants, nfev, njev: 0, nlu: 0, nsteps: 0, nrejected: 0 };
  }

  let hAbs: number;
  if (config.firstStep !== undefined) {
    hAbs = Math.min(Math.abs(config.firstStep), Math.abs(tf - t0), maxStep);
  } else {
    const init = selectInitialStep(f, t0, y0, f0, tf, 1, config.rtol, config.atol, maxStep);
    hAbs = init.hAbs;
    nfev += init.nfev;
  }

  const stepper = new AdamsStepper(t0, y0, f0, hAbs, dir);
  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;

  while ((dir > 0 ? stepper.t < tf : stepper.t > tf) && nsteps < maxIter) {
    attempts++;
    const minStep = Math.max(
      minStepOpt,
      10 * Number.EPSILON * Math.max(Math.abs(stepper.t), Math.abs(tf))
    );
    if (stepper.hAbs < minStep && minStepOpt > 0) {
      throw new Error(`solveODE Adams: step size underflow at t=${stepper.t} (h=${stepper.hAbs}).`);
    }
    const tPrev = stepper.t;
    const yPrev = stepper.y.slice();
    const fPrev = stepper.fCurr.slice();

    const stepRes = stepper.tryStep(f, tf, config.rtol, config.atol, maxStep, minStep);
    nfev += stepRes.nfev;

    if (stepRes.accepted) {
      if (config.needDense) {
        interpolants.push(
          makeHermiteInterpolant(tPrev, stepRes.tNew, yPrev, stepRes.yNew, fPrev, stepRes.fNew)
        );
      }
      tOut.push(stepRes.tNew);
      yOut.push(stepRes.yNew.slice());
      nsteps++;
      if (config.evaluationMonitor) {
        config.evaluationMonitor(stepRes.tNew, stepRes.yNew.slice(), {
          step: nsteps,
          stage: `accept(k=${stepRes.order})`,
        });
      }
    } else {
      nrejected++;
      if (tPrev + stepRes.hUsed === tPrev) {
        throw new Error(`solveODE Adams: step size underflow at t=${tPrev} (h=${stepRes.hUsed}).`);
      }
    }

    if (attempts >= attemptCap && (dir > 0 ? stepper.t < tf : stepper.t > tf)) {
      throw odeMaxStepsError({
        method: 'Adams',
        maxIter,
        acceptedSteps: nsteps,
        attempts,
        tStart: t0,
        tCurrent: stepper.t,
        tFinal: tf,
        lastStepMag: stepper.hAbs,
        fastestDecayRate: 0,
      });
    }
  }

  if (dir > 0 ? stepper.t < tf : stepper.t > tf) {
    throw odeMaxStepsError({
      method: 'Adams',
      maxIter,
      acceptedSteps: nsteps,
      attempts,
      tStart: t0,
      tCurrent: stepper.t,
      tFinal: tf,
      lastStepMag: stepper.hAbs,
      fastestDecayRate: 0,
    });
  }

  return { t: tOut, y: yOut, interpolants, nfev, njev: 0, nlu: 0, nsteps, nrejected };
}

/**
 * MATLAB-compatible variable-step, variable-order (1–12) Adams-Bashforth-Moulton PECE
 * multistep solver (`ode113`).
 *
 * Highly efficient for non-stiff problems with tight tolerances or expensive RHS evaluations
 * (requires only 2 RHS evaluations per accepted step regardless of order up to 12).
 *
 * @param fun - Right-hand side `f(t, y) => dy/dt`.
 * @param tSpan - Integration interval `[t0, tf]`.
 * @param y0 - Initial state scalar or vector.
 * @param options - Tolerance, step, `tEval`, `denseOutput`, `events`, and monitor options.
 * @returns {@link SolveIvpResult}.
 */
export function ode113(
  fun: OdeRhs,
  tSpan: readonly number[],
  y0: number | readonly number[],
  options: Omit<SolveIvpOptions, 'method'> = {}
): SolveIvpResult {
  if (typeof fun !== 'function') throw new TypeError('ode113: fun must be a function');
  const [t0, tf] = validateTspan('ode113', tSpan);
  const y0Vec = validateY0('ode113', y0);
  const { rtol, atol } = resolveTolerances(
    'ode113',
    y0Vec.length,
    options.rtol,
    options.atol,
    options.tol,
    1e-3,
    1e-6
  );
  const wrapped = wrapOdeRhs(fun, y0Vec.length, options.args ?? []);
  const needDense = Boolean(options.denseOutput || options.tEval || options.events !== undefined);

  const traj = runAdams(wrapped, t0, tf, y0Vec, {
    rtol,
    atol,
    firstStep: options.firstStep,
    maxStep: options.maxStep,
    minStep: options.minStep,
    maxIter: options.maxIter,
    needDense,
    evaluationMonitor: options.evaluationMonitor,
  });

  const dir = tf >= t0 ? 1 : -1;
  let tOut = traj.t;
  let yOut = traj.y;
  let interps = traj.interpolants;
  let tEvents: number[][] | undefined;
  let yEvents: number[][][] | undefined;
  let status: 0 | 1 = 0;
  let message = 'The solver successfully reached the end of the integration interval.';

  if (options.events !== undefined) {
    const evs = normalizeOdeEvents(options.events, options.args ?? []);
    const evRes = scanInterpolantEvents(interps, t0, y0Vec, evs, dir);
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
  if (options.tEval && sol) {
    const tEval = validateTEval('ode113', options.tEval, t0, tf);
    const tMaxCovered = tOut[tOut.length - 1];
    const filtered =
      status === 1
        ? tEval.filter((tv) => (dir >= 0 ? tv <= tMaxCovered : tv >= tMaxCovered))
        : tEval;
    tOut = filtered;
    yOut = sol.evalMany(filtered);
  }

  const out: SolveIvpResult = {
    t: tOut,
    y: yOut,
    nfev: traj.nfev,
    njev: 0,
    nlu: 0,
    status,
    message,
    success: true,
    method: 'ode113',
  };
  if (options.denseOutput && sol) out.sol = sol;
  if (tEvents !== undefined) {
    out.tEvents = tEvents;
    out.yEvents = yEvents;
  }
  return out;
}

/**
 * Mathcad-compatible variable-order Adams-Bashforth-Moulton multistep solver
 * `Adams(y0, t0, t1, npoints, D, opts?)`.
 *
 * Uses Mathcad's argument order and returns `{ t, y, table, sol }` evaluated on
 * `npoints + 1` equally spaced points from `t0` to `t1`.
 *
 * @param y0 - Initial state scalar or vector.
 * @param t0 - Start time.
 * @param t1 - End time.
 * @param npoints - Number of output intervals (`>= 1` integer).
 * @param D - Derivative function `D(t, y) => dy/dt`.
 * @param options - Optional tolerance and iteration limit settings.
 * @returns {@link MathcadOdeResult}.
 */
export function Adams(
  y0: number | readonly number[],
  t0: number,
  t1: number,
  npoints: number,
  D: OdeRhs,
  options: { rtol?: number; atol?: number | number[]; tol?: number; maxIter?: number } = {}
): MathcadOdeResult {
  const isScalar = typeof y0 === 'number';
  const y0Vec = validateY0('Adams', y0);
  validateTspan('Adams', [t0, t1]);
  if (!Number.isInteger(npoints) || npoints < 1) {
    throw new RangeError('Adams: npoints must be a positive integer');
  }
  if (typeof D !== 'function') {
    throw new TypeError('Adams: D must be a derivative function (t, y) => dy/dt');
  }
  const { rtol, atol } = resolveTolerances(
    'Adams',
    y0Vec.length,
    options.rtol,
    options.atol,
    options.tol,
    1e-7,
    1e-10
  );
  const wrapped = wrapOdeRhs(D, y0Vec.length);
  const traj = runAdams(wrapped, t0, t1, y0Vec, {
    rtol,
    atol,
    maxIter: options.maxIter,
    needDense: true,
  });
  const sol = new IvpSolution(traj.t, traj.interpolants, y0Vec);
  const tGrid: number[] = new Array<number>(npoints + 1);
  const h = (t1 - t0) / npoints;
  for (let i = 0; i <= npoints; i++) {
    tGrid[i] = i === npoints ? t1 : t0 + i * h;
  }
  const yGrid = sol.evalMany(tGrid);
  const table = tGrid.map((tv, i) => [tv, ...yGrid[i]]);
  return {
    t: tGrid,
    y: isScalar ? yGrid.map((row) => row[0]) : yGrid,
    table,
    sol,
  };
}
