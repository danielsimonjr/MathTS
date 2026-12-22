/**
 * Automatic stiffness-switching LSODA / AdamsBDF solver and SciPy-compatible
 * `odeint` (`tfirst`, `fullOutput`, `Dfun`, `args`) (#1634).
 *
 * Implements Petzold's LSODA switching strategy between:
 * - Non-stiff mode (`1`): variable-order (1–12) Adams-Bashforth-Moulton PECE ({@link AdamsStepper}),
 * - Stiff mode (`2`): variable-order (1–5) NDF-enhanced BDF ({@link BdfStepper}) with
 *   analytic/sparse/vectorized Jacobian and simplified Newton iteration.
 *
 * Also exposes {@link BdfStepper} for `solveIvp(..., { method: 'BDF' })` with exact
 * SciPy `BdfDenseOutput` polynomial interpolation and mass-matrix support.
 *
 * @packageDocumentation
 */

import { matMul } from '@danielsimonjr/mathts-matrix';
import { odeAcceptedBudget, odeMaxAttempts, odeMaxStepsError } from '../ode/step-limit.js';
import { AdamsStepper } from './adams.js';
import {
  IvpSolution,
  makeBdfInterpolant,
  makeHermiteInterpolant,
  makeQuinticHermiteInterpolant,
} from './dense-output.js';
import type { InternalIvpTrajectory } from './dop853.js';
import type { MathcadOdeResult } from './high-order-rk.js';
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
  validateTEval,
  validateTspan,
  validateY0,
  wrapOdeRhs,
  wrmsNorm,
} from './specs.js';
import type {
  EvaluationMonitorFn,
  OdeintFullResult,
  OdeintInfo,
  OdeintOptions,
  OdeJacobianSpec,
  OdeMassMatrixSpec,
  OdeRhs,
  SolveIvpOptions,
  SolveIvpResult,
  StepInterpolant,
} from './types.js';

// =============================================================================
// BDF (NDF-enhanced, orders 1..5) stateful stepper shared by BDF and LSODA
// =============================================================================

const BDF_MAX_ORDER = 5;
const BDF_NEWTON_MAX_ITER = 4;
const BDF_KAPPA = [0, -0.185, -1 / 9, -0.0823, -0.0415, 0];
const BDF_GAMMA = [0, 1, 1.5, 11 / 6, 25 / 12, 137 / 60];
const BDF_ALPHA = BDF_KAPPA.map((k, i) => (1 - k) * BDF_GAMMA[i]);
const BDF_ERROR_CONST = BDF_KAPPA.map((k, i) => k * BDF_GAMMA[i] + 1 / (i + 1));

function bdfComputeR(order: number, factor: number): number[][] {
  const M: number[][] = Array.from({ length: order + 1 }, () =>
    new Array<number>(order + 1).fill(0)
  );
  for (let j = 0; j <= order; j++) M[0][j] = 1;
  for (let i = 1; i <= order; i++) {
    for (let j = 1; j <= order; j++) M[i][j] = (i - 1 - factor * j) / i;
  }
  for (let j = 0; j <= order; j++) {
    for (let i = 1; i <= order; i++) M[i][j] *= M[i - 1][j];
  }
  return M;
}

function bdfChangeD(D: number[][], order: number, factor: number): void {
  const R = bdfComputeR(order, factor);
  const U = bdfComputeR(order, 1);
  const RU = matMul(R, U);
  const n = D[0].length;
  const newTop: number[][] = Array.from({ length: order + 1 }, () => new Array<number>(n).fill(0));
  for (let i = 0; i <= order; i++) {
    for (let j = 0; j <= order; j++) {
      const c = RU[j][i];
      if (c === 0) continue;
      const Dj = D[j];
      const row = newTop[i];
      for (let k = 0; k < n; k++) row[k] += c * Dj[k];
    }
  }
  for (let i = 0; i <= order; i++) D[i] = newTop[i];
}

/** Infinity matrix norm `max_i sum_j |A[i][j]|`. */
function matrixInfNorm(A: readonly (readonly number[])[]): number {
  let maxRow = 0;
  for (let i = 0; i < A.length; i++) {
    let s = 0;
    for (let j = 0; j < A[i].length; j++) s += Math.abs(A[i][j]);
    if (s > maxRow) maxRow = s;
  }
  return maxRow;
}

/** Multiply `n x n` matrix by length-`n` vector. */
function matVec(M: readonly (readonly number[])[], v: readonly number[]): number[] {
  const n = v.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    const row = M[i];
    for (let j = 0; j < n; j++) s += row[j] * v[j];
    out[i] = s;
  }
  return out;
}

/** Outcome of one BDF step attempt. */
export interface BdfStepOutcome {
  accepted: boolean;
  tNew: number;
  yNew: number[];
  fNew: number[];
  interp?: StepInterpolant;
  jacInfNorm: number;
  nfev: number;
  njev: number;
  nlu: number;
  order: number;
  hUsed: number;
}

/**
 * Stateful variable-order (1–5) NDF-enhanced BDF stepper (SciPy `BDF` algorithm)
 * with component-wise `atol`, mass-matrix support, and exact polynomial dense output.
 */
export class BdfStepper {
  public t: number;
  public y: number[];
  public fCurr: number[];
  public hAbs: number;
  public order: number;
  public readonly dir: number;
  public readonly n: number;

  private D: number[][];
  private nEqualSteps: number;
  private cachedJ: number[][] | null;
  private cachedJInfNorm: number;
  private jacAge: number;

  constructor(t0: number, y0: readonly number[], f0: readonly number[], hAbs: number, dir: number) {
    this.n = y0.length;
    this.t = t0;
    this.y = y0.slice();
    this.fCurr = f0.slice();
    this.hAbs = hAbs;
    this.dir = dir;
    this.order = 1;
    this.nEqualSteps = 0;
    this.cachedJ = null;
    this.cachedJInfNorm = 0;
    this.jacAge = 0;
    this.D = Array.from({ length: BDF_MAX_ORDER + 3 }, () => new Array<number>(this.n).fill(0));
    this.D[0] = y0.slice();
    this.D[1] = f0.map((v) => v * hAbs * dir);
  }

  /** Reinitialize BDF history at `(t, y, fCurr, hAbs)` after a mode switch. */
  public reset(t: number, y: readonly number[], fCurr: readonly number[], hAbs: number): void {
    this.t = t;
    this.y = y.slice();
    this.fCurr = fCurr.slice();
    this.hAbs = hAbs;
    this.order = 1;
    this.nEqualSteps = 0;
    this.cachedJ = null;
    this.cachedJInfNorm = 0;
    this.jacAge = 0;
    for (let i = 0; i < this.D.length; i++) this.D[i].fill(0);
    this.D[0] = y.slice();
    this.D[1] = fCurr.map((v) => v * hAbs * this.dir);
  }

  /** Attempt one BDF step bounded by `tf`, `maxStep`, and `minStep`. */
  public step(
    f: (t: number, y: number[]) => number[],
    tf: number,
    rtol: number,
    atol: readonly number[],
    maxStep: number,
    minStep: number,
    jacSpec: OdeJacobianSpec,
    massSpec: OdeMassMatrixSpec | null,
    needDense: boolean,
    rawVectorizedFun?: (t: number, Y: number[][]) => number[][]
  ): BdfStepOutcome {
    const n = this.n;
    const newtonTol = Math.max((10 * Number.EPSILON) / rtol, Math.min(0.03, Math.sqrt(rtol)));
    let nfev = 0;
    let njev = 0;
    let nlu = 0;

    if (this.hAbs > maxStep) {
      bdfChangeD(this.D, this.order, maxStep / this.hAbs);
      this.hAbs = maxStep;
      this.nEqualSteps = 0;
    } else if (this.hAbs < minStep) {
      bdfChangeD(this.D, this.order, minStep / this.hAbs);
      this.hAbs = minStep;
      this.nEqualSteps = 0;
    }

    // Refresh Jacobian every few steps or when missing
    if (this.cachedJ === null || this.jacAge >= 5) {
      const jr = computeOdeJacobian(f, this.t, this.y, this.fCurr, jacSpec, rawVectorizedFun);
      this.cachedJ = jr.J;
      this.cachedJInfNorm = matrixInfNorm(jr.J);
      nfev += jr.nfev;
      njev += jr.njev;
      this.jacAge = 0;
    }

    let J = this.cachedJ;
    let refreshedThisStep = this.jacAge === 0;
    const MStep = massSpec ? evaluateMassMatrix(massSpec, this.t, this.y) : null;

    let h = this.hAbs * this.dir;
    let tNew = this.t + h;
    if (this.dir * (tNew - tf) > 0) {
      tNew = tf;
      const factor = Math.abs(tNew - this.t) / this.hAbs;
      if (Number.isFinite(factor) && factor > 0) {
        bdfChangeD(this.D, this.order, factor);
      }
      this.nEqualSteps = 0;
      h = tNew - this.t;
      this.hAbs = Math.abs(h);
    }

    const order = this.order;
    const yPredict = new Array<number>(n).fill(0);
    for (let j = 0; j <= order; j++) {
      const dj = this.D[j];
      for (let k = 0; k < n; k++) yPredict[k] += dj[k];
    }
    const scalePred = yPredict.map((v, i) => atol[i] + rtol * Math.abs(v));
    const psi = new Array<number>(n).fill(0);
    for (let k = 0; k < n; k++) {
      let s = 0;
      for (let j = 1; j <= order; j++) s += this.D[j][k] * BDF_GAMMA[j];
      psi[k] = s / BDF_ALPHA[order];
    }

    const c = h / BDF_ALPHA[order];
    let converged = false;
    let yNew = yPredict.slice();
    let dVec = new Array<number>(n).fill(0);
    let nIter = 0;

    for (let jacTry = 0; jacTry < 2 && !converged; jacTry++) {
      const W: number[][] = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (__, j) => {
          const mij = MStep ? MStep[i][j] : i === j ? 1 : 0;
          return mij - c * J[i][j];
        })
      );
      const solveW = factorLinearSystem(W);
      nlu++;
      if (!solveW) {
        if (!refreshedThisStep) {
          const jr = computeOdeJacobian(f, this.t, this.y, this.fCurr, jacSpec, rawVectorizedFun);
          J = jr.J;
          this.cachedJ = J;
          this.cachedJInfNorm = matrixInfNorm(J);
          nfev += jr.nfev;
          njev += jr.njev;
          refreshedThisStep = true;
          this.jacAge = 0;
          continue;
        }
        break;
      }

      dVec = new Array<number>(n).fill(0);
      yNew = yPredict.slice();
      let dyNormOld: number | null = null;
      nIter = 0;

      const maxNewtonIter = massSpec && !massSpec.constant ? 8 : BDF_NEWTON_MAX_ITER;
      for (let iter = 0; iter < maxNewtonIter; iter++) {
        const fv = f(tNew, yNew);
        nfev++;
        if (!fv.every(Number.isFinite)) break;
        // Residual: c * f(tNew, yNew) - M(tNew, yNew) * (psi + d)
        const psiPlusD = psi.map((v, i) => v + dVec[i]);
        const MCurr = massSpec
          ? massSpec.constant
            ? MStep
            : evaluateMassMatrix(massSpec, tNew, yNew)
          : null;
        const MTerm = MCurr ? matVec(MCurr, psiPlusD) : psiPlusD;
        const rhs = fv.map((v, i) => c * v - MTerm[i]);
        const dy = solveW(rhs);
        if (!dy || !dy.every(Number.isFinite)) break;
        const dyNorm = wrmsNorm(dy, scalePred);
        const rate = dyNormOld === null ? null : dyNorm / dyNormOld;
        if (
          rate !== null &&
          (rate >= 1 || (Math.pow(rate, maxNewtonIter - iter) / (1 - rate)) * dyNorm > newtonTol)
        ) {
          break;
        }
        for (let i = 0; i < n; i++) {
          yNew[i] += dy[i];
          dVec[i] += dy[i];
        }
        if (dyNorm === 0 || (rate !== null && (rate / (1 - rate)) * dyNorm < newtonTol)) {
          converged = true;
          nIter = iter + 1;
          break;
        }
        dyNormOld = dyNorm;
      }

      if (!converged && !refreshedThisStep) {
        const jr = computeOdeJacobian(f, this.t, this.y, this.fCurr, jacSpec, rawVectorizedFun);
        J = jr.J;
        this.cachedJ = J;
        this.cachedJInfNorm = matrixInfNorm(J);
        nfev += jr.nfev;
        njev += jr.njev;
        refreshedThisStep = true;
        this.jacAge = 0;
      } else {
        break;
      }
    }

    if (!converged) {
      this.hAbs *= 0.5;
      bdfChangeD(this.D, this.order, 0.5);
      this.nEqualSteps = 0;
      return {
        accepted: false,
        tNew,
        yNew,
        fNew: this.fCurr,
        jacInfNorm: this.cachedJInfNorm,
        nfev,
        njev,
        nlu,
        order: this.order,
        hUsed: h,
      };
    }

    const safety = (0.9 * (2 * BDF_NEWTON_MAX_ITER + 1)) / (2 * BDF_NEWTON_MAX_ITER + nIter);
    const scale = yNew.map((v, i) => atol[i] + rtol * Math.abs(v));
    const errNorm = wrmsNorm(
      dVec.map((v) => BDF_ERROR_CONST[order] * v),
      scale
    );

    if (errNorm > 1 || !Number.isFinite(errNorm)) {
      const factor = Number.isFinite(errNorm)
        ? Math.max(0.2, safety * Math.pow(errNorm, -1 / (order + 1)))
        : 0.2;
      this.hAbs *= factor;
      bdfChangeD(this.D, this.order, factor);
      this.nEqualSteps = 0;
      return {
        accepted: false,
        tNew,
        yNew,
        fNew: this.fCurr,
        jacInfNorm: this.cachedJInfNorm,
        nfev,
        njev,
        nlu,
        order: this.order,
        hUsed: h,
      };
    }

    // Step accepted! Update difference table D
    const tOld = this.t;
    this.t = tNew;
    this.y = yNew;
    const fNew = f(tNew, yNew);
    nfev++;
    this.fCurr = fNew;
    this.nEqualSteps++;
    this.jacAge++;

    this.D[order + 2] = dVec.map((v, i) => v - this.D[order + 1][i]);
    this.D[order + 1] = dVec.slice();
    for (let i = order; i >= 0; i--) {
      const prev = this.D[i + 1];
      const row = this.D[i];
      for (let k = 0; k < n; k++) row[k] += prev[k];
    }

    const interp = needDense ? makeBdfInterpolant(tOld, tNew, order, this.D, h) : undefined;

    // Order selection when enough equal steps have been taken
    if (this.nEqualSteps >= order + 1) {
      const errM =
        order > 1
          ? wrmsNorm(
              this.D[order].map((v) => BDF_ERROR_CONST[order - 1] * v),
              scale
            )
          : Infinity;
      const errP =
        order < BDF_MAX_ORDER
          ? wrmsNorm(
              this.D[order + 2].map((v) => BDF_ERROR_CONST[order + 1] * v),
              scale
            )
          : Infinity;
      const factors = [
        errM === 0 ? 10 : Math.pow(errM, -1 / order),
        errNorm === 0 ? 10 : Math.pow(errNorm, -1 / (order + 1)),
        errP === 0 ? 10 : Math.pow(errP, -1 / (order + 2)),
      ];
      let bestIdx = 1;
      if (factors[0] > factors[bestIdx]) bestIdx = 0;
      if (factors[2] > factors[bestIdx]) bestIdx = 2;
      const deltaOrder = bestIdx - 1;
      this.order += deltaOrder;
      const rawFactor = Math.min(10, safety * factors[bestIdx]);
      if (rawFactor > 1.1 || deltaOrder !== 0) {
        const applied = Math.max(0.2, Math.min(10, rawFactor));
        this.hAbs *= applied;
        bdfChangeD(this.D, this.order, applied);
        this.nEqualSteps = 0;
      }
    }

    return {
      accepted: true,
      tNew,
      yNew,
      fNew,
      interp,
      jacInfNorm: this.cachedJInfNorm,
      nfev,
      njev,
      nlu,
      order,
      hUsed: h,
    };
  }
}

/**
 * Core LSODA / AdamsBDF automatic stiffness-switching integrator.
 *
 * Starts in non-stiff Adams-Bashforth-Moulton (orders 1–12) and automatically switches
 * to stiff NDF/BDF (orders 1–5) when stiffness is detected, switching back when the
 * problem becomes non-stiff again.
 */
export function runLsoda(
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
    throw new Error(`solveODE LSODA: the derivative is not finite at t=${t0}`);
  }
  if (config.evaluationMonitor) {
    config.evaluationMonitor(t0, y0.slice(), { step: 0, stage: 'init' });
  }

  const tOut: number[] = [t0];
  const yOut: number[][] = [y0.slice()];
  const interpolants: StepInterpolant[] = [];
  const methodHistory: number[] = [];
  if (t0 === tf) {
    return {
      t: tOut,
      y: yOut,
      interpolants,
      nfev,
      njev,
      nlu,
      nsteps: 0,
      nrejected: 0,
      methodHistory,
    };
  }

  let hAbs: number;
  if (config.firstStep !== undefined) {
    hAbs = Math.min(Math.abs(config.firstStep), Math.abs(tf - t0), maxStep);
  } else {
    const init = selectInitialStep(f, t0, y0, f0, tf, 1, config.rtol, config.atol, maxStep);
    hAbs = init.hAbs;
    nfev += init.nfev;
  }

  const adams = new AdamsStepper(t0, y0, f0, hAbs, dir);
  const bdf = new BdfStepper(t0, y0, f0, hAbs, dir);

  // If a singular or non-trivial mass matrix is supplied, start directly in BDF mode
  let mode: 1 | 2 = config.massSpec ? 2 : 1;
  let stepsInMode = 0;
  let stiffSignals = 0;
  let nonStiffSignals = 0;
  let consecutiveAdamsRejects = 0;

  let t = t0;
  let y = y0.slice();
  let fCurr = f0.slice();
  let prevHist: { t: number; y: number[]; f: number[] } | null = null;
  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;
  const span = Math.abs(tf - t0);
  // Exact real-axis Adams-Moulton stability interval lengths for orders 1..12
  const amStab = [2, 2, 6, 3, 1.84, 1.18, 0.77, 0.52, 0.36, 0.25, 0.18, 0.13, 0.09];

  while ((dir > 0 ? t < tf : t > tf) && nsteps < maxIter) {
    attempts++;
    const minStep = Math.max(minStepOpt, 10 * Number.EPSILON * Math.max(Math.abs(t), Math.abs(tf)));

    if (mode === 1) {
      const tPrev = adams.t;
      const yPrev = adams.y.slice();
      const fPrev = adams.fCurr.slice();
      const res = adams.tryStep(f, tf, config.rtol, config.atol, maxStep, minStep);
      nfev += res.nfev;

      if (res.accepted) {
        if (config.needDense) {
          interpolants.push(
            prevHist
              ? makeQuinticHermiteInterpolant(
                  prevHist.t,
                  prevHist.y,
                  prevHist.f,
                  tPrev,
                  res.tNew,
                  yPrev,
                  res.yNew,
                  fPrev,
                  res.fNew
                )
              : makeHermiteInterpolant(tPrev, res.tNew, yPrev, res.yNew, fPrev, res.fNew)
          );
        }
        prevHist = { t: tPrev, y: yPrev, f: fPrev };
        t = res.tNew;
        y = res.yNew;
        fCurr = res.fNew;
        tOut.push(t);
        yOut.push(y.slice());
        methodHistory.push(1);
        nsteps++;
        stepsInMode++;
        consecutiveAdamsRejects = 0;
        if (config.evaluationMonitor) {
          config.evaluationMonitor(t, y.slice(), { step: nsteps, stage: 'adams' });
        }

        // Petzold stiffness monitor in Adams mode using exact Adams-Moulton stability bounds
        const stabLimit = amStab[Math.min(12, Math.max(1, res.order))];
        const hL = Math.abs(res.hUsed) * res.lipschitzEstimate;
        if (
          hL > 0.75 * stabLimit &&
          span * res.lipschitzEstimate > 500 &&
          Math.abs(res.hUsed) < 0.05 * span
        ) {
          stiffSignals++;
        } else {
          stiffSignals = Math.max(0, stiffSignals - 1);
        }

        // Periodic Jacobian probe when Adams is taking small steps relative to span
        let shouldSwitch = stiffSignals >= 4 && stepsInMode >= 5;
        if (
          !shouldSwitch &&
          stepsInMode >= 15 &&
          stepsInMode % 10 === 0 &&
          adams.hAbs < 0.01 * span
        ) {
          const jr = computeOdeJacobian(f, t, y, fCurr, config.jacSpec, config.rawVectorizedFun);
          nfev += jr.nfev;
          njev += jr.njev;
          const jNorm = matrixInfNorm(jr.J);
          const amBound = amStab[Math.min(12, Math.max(1, adams.order))];
          if (
            adams.hAbs * jNorm > 2.0 ||
            (span * jNorm > 500 && adams.hAbs * jNorm > 0.5 * amBound)
          ) {
            shouldSwitch = true;
          }
        }

        if (shouldSwitch) {
          mode = 2;
          stepsInMode = 0;
          stiffSignals = 0;
          nonStiffSignals = 0;
          prevHist = null;
          bdf.reset(t, y, fCurr, Math.max(adams.hAbs, minStep));
        }
      } else {
        nrejected++;
        consecutiveAdamsRejects++;
        const rejectHL = res.lipschitzEstimate * Math.abs(res.hUsed);
        if (
          (consecutiveAdamsRejects >= 4 && rejectHL > 1.5) ||
          (consecutiveAdamsRejects >= 6 && adams.hAbs < 1e-4 * span)
        ) {
          // Switch to BDF only when rejection burst is genuinely stiffness-induced
          mode = 2;
          stepsInMode = 0;
          stiffSignals = 0;
          nonStiffSignals = 0;
          consecutiveAdamsRejects = 0;
          prevHist = null;
          bdf.reset(t, y, fCurr, Math.max(adams.hAbs * 2, minStep));
        }
      }
    } else {
      // Stiff BDF mode (2)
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
        if (config.needDense && res.interp) {
          interpolants.push(res.interp);
        }
        t = res.tNew;
        y = res.yNew;
        fCurr = res.fNew;
        tOut.push(t);
        yOut.push(y.slice());
        methodHistory.push(2);
        nsteps++;
        stepsInMode++;
        if (config.evaluationMonitor) {
          config.evaluationMonitor(t, y.slice(), { step: nsteps, stage: 'bdf' });
        }

        // Check if problem is now non-stiff enough to switch back to Adams (only without mass matrix)
        if (!config.massSpec && stepsInMode >= 20) {
          const hJ = Math.abs(res.hUsed) * res.jacInfNorm;
          if (hJ < 0.25) {
            nonStiffSignals++;
          } else {
            nonStiffSignals = 0;
          }
          if (nonStiffSignals >= 10) {
            mode = 1;
            stepsInMode = 0;
            nonStiffSignals = 0;
            stiffSignals = 0;
            consecutiveAdamsRejects = 0;
            adams.reset(t, y, fCurr, Math.max(bdf.hAbs * 0.25, minStep));
          }
        }
      } else {
        nrejected++;
        if (bdf.hAbs < minStep) {
          throw new Error(`solveODE LSODA: step size underflow at t=${t} (h=${bdf.hAbs}).`);
        }
      }
    }

    if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
      throw odeMaxStepsError({
        method: 'LSODA',
        maxIter,
        acceptedSteps: nsteps,
        attempts,
        tStart: t0,
        tCurrent: t,
        tFinal: tf,
        lastStepMag: mode === 1 ? adams.hAbs : bdf.hAbs,
        fastestDecayRate: 0,
      });
    }
  }

  if (dir > 0 ? t < tf : t > tf) {
    throw odeMaxStepsError({
      method: 'LSODA',
      maxIter,
      acceptedSteps: nsteps,
      attempts,
      tStart: t0,
      tCurrent: t,
      tFinal: tf,
      lastStepMag: mode === 1 ? adams.hAbs : bdf.hAbs,
      fastestDecayRate: 0,
    });
  }

  return { t: tOut, y: yOut, interpolants, nfev, njev, nlu, nsteps, nrejected, methodHistory };
}

/**
 * Automatic stiffness-switching LSODA solver (SciPy `scipy.integrate.LSODA` parity).
 *
 * Automatically switches between non-stiff Adams-Bashforth-Moulton (orders 1–12) and
 * stiff BDF (orders 1–5) as stiffness evolves along the trajectory.
 *
 * @param fun - Right-hand side `f(t, y) => dy/dt`.
 * @param tSpan - Integration interval `[t0, tf]`.
 * @param y0 - Initial state scalar or vector.
 * @param options - Tolerance, Jacobian, mass matrix, event, `tEval`, and `denseOutput` options.
 * @returns The {@link SolveIvpResult} including `methodHistory` (`1` = Adams, `2` = BDF).
 */
export function lsoda(
  fun: OdeRhs,
  tSpan: readonly number[],
  y0: number | readonly number[],
  options: Omit<SolveIvpOptions, 'method'> = {}
): SolveIvpResult {
  if (typeof fun !== 'function') throw new TypeError('lsoda: fun must be a function');
  const [t0, tf] = validateTspan('lsoda', tSpan);
  const y0Vec = validateY0('lsoda', y0);
  const n = y0Vec.length;
  const { rtol, atol } = resolveTolerances(
    'lsoda',
    n,
    options.rtol,
    options.atol,
    options.tol,
    1e-3,
    1e-6
  );
  const wrapped = wrapOdeRhs(fun, n, options.args ?? []);
  const jacSpec = normalizeJacobianSpec(
    options.jac,
    options.jacSparsity ?? options.jacPattern,
    options.vectorized
  );
  const massSpec = normalizeMassMatrix(options.massMatrix);
  const needDense = Boolean(options.denseOutput || options.tEval || options.events !== undefined);

  const traj = runLsoda(wrapped, t0, tf, y0Vec, {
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
    const tEval = validateTEval('lsoda', options.tEval, t0, tf);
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
    njev: traj.njev,
    nlu: traj.nlu,
    status,
    message,
    success: true,
    method: 'LSODA',
    methodHistory: traj.methodHistory,
  };
  if (options.denseOutput && sol) out.sol = sol;
  if (tEvents !== undefined) {
    out.tEvents = tEvents;
    out.yEvents = yEvents;
  }
  return out;
}

/**
 * Mathcad-compatible automatic Adams/BDF stiffness-switching solver
 * `AdamsBDF(y0, t0, t1, npoints, D, opts?)`.
 *
 * Uses Mathcad's positional argument order and evaluates the LSODA/AdamsBDF solution
 * on `npoints + 1` equally spaced points from `t0` to `t1`.
 *
 * @param y0 - Initial state scalar or vector.
 * @param t0 - Start time.
 * @param t1 - End time.
 * @param npoints - Number of output intervals (`>= 1` integer).
 * @param D - Derivative function `D(t, y) => dy/dt`.
 * @param options - Optional tolerance and Jacobian settings.
 * @returns The {@link MathcadOdeResult}.
 */
export function AdamsBDF(
  y0: number | readonly number[],
  t0: number,
  t1: number,
  npoints: number,
  D: OdeRhs,
  options: {
    rtol?: number;
    atol?: number | number[];
    tol?: number;
    maxIter?: number;
    jac?: SolveIvpOptions['jac'];
  } = {}
): MathcadOdeResult {
  const isScalar = typeof y0 === 'number';
  const y0Vec = validateY0('AdamsBDF', y0);
  validateTspan('AdamsBDF', [t0, t1]);
  if (!Number.isInteger(npoints) || npoints < 1) {
    throw new RangeError('AdamsBDF: npoints must be a positive integer');
  }
  if (typeof D !== 'function') {
    throw new TypeError('AdamsBDF: D must be a derivative function (t, y) => dy/dt');
  }
  const { rtol, atol } = resolveTolerances(
    'AdamsBDF',
    y0Vec.length,
    options.rtol,
    options.atol,
    options.tol,
    1e-7,
    1e-10
  );
  const wrapped = wrapOdeRhs(D, y0Vec.length);
  const traj = runLsoda(wrapped, t0, t1, y0Vec, {
    rtol,
    atol,
    maxIter: options.maxIter,
    jacSpec: normalizeJacobianSpec(options.jac),
    massSpec: null,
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

/**
 * SciPy-compatible `odeint(func, y0, t, options?)` backed by LSODA.
 *
 * Follows SciPy's exact argument conventions:
 * - Default `tfirst: false`: `func(y, t, ...args)` receives state `y` first and time `t` second.
 * - With `tfirst: true`: `func(t, y, ...args)` receives time `t` first and state `y` second.
 * - Default tolerances: `rtol = 1.49012e-8`, `atol = 1.49012e-8` (matching SciPy `odeint`).
 * - Returns `number[][]` of shape `[t.length][n]` when `fullOutput` is falsy, or
 *   `{ y, info }` when `fullOutput: true`.
 *
 * @param func - Derivative function `(y, t, ...args)` (or `(t, y, ...args)` if `tfirst: true`).
 * @param y0 - Initial state scalar or vector.
 * @param t - Monotonic array of output times `t[0], t[1], ..., t[m - 1]`.
 * @param options - SciPy `odeint` options (`tfirst`, `fullOutput`, `Dfun`, `args`, `rtol`, `atol`, `h0`, `hmax`, `hmin`, `mxstep`).
 * @returns Trajectory matrix `number[][]`, or `{ y, info }` when `fullOutput: true`.
 */
export function odeint(
  func: (y: number[], t: number, ...args: unknown[]) => number[] | number,
  y0: number | readonly number[],
  t: readonly number[],
  options: OdeintOptions & { tfirst?: false; fullOutput: true }
): OdeintFullResult;
export function odeint(
  func: (t: number, y: number[], ...args: unknown[]) => number[] | number,
  y0: number | readonly number[],
  t: readonly number[],
  options: OdeintOptions & { tfirst: true; fullOutput: true }
): OdeintFullResult;
export function odeint(
  func: (t: number, y: number[], ...args: unknown[]) => number[] | number,
  y0: number | readonly number[],
  t: readonly number[],
  options: OdeintOptions & { tfirst: true; fullOutput?: false }
): number[][];
export function odeint(
  func: (y: number[], t: number, ...args: unknown[]) => number[] | number,
  y0: number | readonly number[],
  t: readonly number[],
  options?: OdeintOptions & { tfirst?: false; fullOutput?: false }
): number[][];
export function odeint(
  func:
    | ((y: number[], t: number, ...args: unknown[]) => number[] | number)
    | ((t: number, y: number[], ...args: unknown[]) => number[] | number),
  y0: number | readonly number[],
  t: readonly number[],
  options?: OdeintOptions
): number[][] | OdeintFullResult;
export function odeint(
  func:
    | ((y: number[], t: number, ...args: unknown[]) => number[] | number)
    | ((t: number, y: number[], ...args: unknown[]) => number[] | number),
  y0: number | readonly number[],
  t: readonly number[],
  options: OdeintOptions = {}
): number[][] | OdeintFullResult {
  if (typeof func !== 'function') {
    throw new TypeError('odeint: func must be a function');
  }
  const y0Vec = validateY0('odeint', y0);
  if (!Array.isArray(t) || t.length === 0) {
    throw new TypeError('odeint: t must be a non-empty numeric array');
  }
  for (let i = 0; i < t.length; i++) {
    if (typeof t[i] !== 'number' || !Number.isFinite(t[i])) {
      throw new RangeError(`odeint: t[${i}] must be a finite number`);
    }
  }
  // Check monotonicity of t
  if (t.length >= 2) {
    const dir = t[t.length - 1] >= t[0] ? 1 : -1;
    for (let i = 1; i < t.length; i++) {
      if (dir * (t[i] - t[i - 1]) < 0) {
        throw new RangeError('odeint: t must be monotonic (non-decreasing or non-increasing)');
      }
    }
  }

  const n = y0Vec.length;
  const tfirst = options.tfirst === true;
  const extraArgs = options.args ?? [];
  const defaultTol = 1.49012e-8;
  const { rtol, atol } = resolveTolerances(
    'odeint',
    n,
    options.rtol,
    options.atol,
    undefined,
    defaultTol,
    defaultTol
  );

  const rhs: OdeRhs = tfirst
    ? (ti, yi) =>
        (func as (t: number, y: number[], ...args: unknown[]) => number[] | number)(
          ti,
          yi,
          ...extraArgs
        )
    : (ti, yi) =>
        (func as (y: number[], t: number, ...args: unknown[]) => number[] | number)(
          yi,
          ti,
          ...extraArgs
        );
  const wrapped = wrapOdeRhs(rhs, n);

  const jacFn = options.Dfun
    ? tfirst
      ? (ti: number, yi: number[]): number[][] =>
          (options.Dfun as (t: number, y: number[], ...args: unknown[]) => number[][])(
            ti,
            yi,
            ...extraArgs
          )
      : (ti: number, yi: number[]): number[][] =>
          (options.Dfun as (y: number[], t: number, ...args: unknown[]) => number[][])(
            yi,
            ti,
            ...extraArgs
          )
    : undefined;

  if (t.length === 1) {
    const yOut = [y0Vec.slice()];
    if (!options.fullOutput) return yOut;
    const info: OdeintInfo = {
      hu: [],
      tcur: [t[0]],
      nfe: 0,
      nje: 0,
      nst: 0,
      mused: [],
      message: 'Integration successful.',
      success: true,
    };
    return { y: yOut, info };
  }

  const t0 = t[0];
  const tf = t[t.length - 1];
  const traj = runLsoda(wrapped, t0, tf, y0Vec, {
    rtol,
    atol,
    firstStep: options.h0 && options.h0 > 0 ? options.h0 : undefined,
    maxStep: options.hmax && options.hmax > 0 ? options.hmax : undefined,
    minStep: options.hmin && options.hmin > 0 ? options.hmin : undefined,
    maxIter: options.mxstep,
    jacSpec: normalizeJacobianSpec(jacFn),
    massSpec: null,
    needDense: true,
  });

  const sol = new IvpSolution(traj.t, traj.interpolants, y0Vec);
  const yOut = sol.evalMany(t);

  if (!options.fullOutput) {
    return yOut;
  }

  const hu: number[] = [];
  for (let i = 1; i < traj.t.length; i++) {
    hu.push(traj.t[i] - traj.t[i - 1]);
  }
  const info: OdeintInfo = {
    hu,
    tcur: traj.t.slice(1),
    nfe: traj.nfev,
    nje: traj.njev,
    nst: traj.nsteps,
    mused: traj.methodHistory ?? [],
    message: 'Integration successful.',
    success: true,
  };
  return { y: yOut, info };
}
