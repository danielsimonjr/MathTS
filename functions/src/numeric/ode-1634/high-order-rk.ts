/**
 * High-order explicit Runge-Kutta solvers (`ode78`, `ode89`), Bulirsch-Stoer
 * rational/polynomial extrapolation (`Bulstoer`), and Mathcad fixed-step RK4
 * (`rkfixed`) (#1634).
 *
 * - `ode78`: 13-stage Fehlberg 7(8) exact-rational pair with secondary 7th-order
 *   quadrature error guard so pure quadratures `y' = f(t)` are controlled too.
 * - `ode89`: 9th-order Richardson-extrapolated DOP853 with embedded 8th-order
 *   error control (`O(h^9)` global accuracy, zero tableau transcription error).
 * - `Bulstoer`: Gragg modified-midpoint method with Aitken-Neville polynomial
 *   extrapolation and adaptive order/step control (Hairer II.9 `ODEX`).
 * - `rkfixed`: Mathcad-order fixed-step classical RK4 `rkfixed(y0, t0, t1, npoints, D)`.
 *
 * @packageDocumentation
 */

import { odeAcceptedBudget, odeMaxAttempts, odeMaxStepsError } from '../ode/step-limit.js';
import { IvpSolution, makeHermiteInterpolant } from './dense-output.js';
import { dop853RawStep, type InternalIvpTrajectory } from './dop853.js';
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

// =============================================================================
// Fehlberg RKF7(8) exact rational Butcher tableau (13 stages, NASA TR R-287)
// =============================================================================

const RKF78_C: readonly number[] = [
  0,
  2 / 27,
  1 / 9,
  1 / 6,
  5 / 12,
  1 / 2,
  5 / 6,
  1 / 6,
  2 / 3,
  1 / 3,
  1,
  0,
  1,
];

const RKF78_A: readonly (readonly number[])[] = [
  [],
  [2 / 27],
  [1 / 36, 1 / 12],
  [1 / 24, 0, 1 / 8],
  [5 / 12, 0, -25 / 16, 25 / 16],
  [1 / 20, 0, 0, 1 / 4, 1 / 5],
  [-25 / 108, 0, 0, 125 / 108, -65 / 27, 125 / 54],
  [31 / 300, 0, 0, 0, 61 / 225, -2 / 9, 13 / 900],
  [2, 0, 0, -53 / 6, 704 / 45, -107 / 9, 67 / 90, 3],
  [-91 / 108, 0, 0, 23 / 108, -976 / 135, 311 / 54, -19 / 60, 17 / 6, -1 / 12],
  [2383 / 4100, 0, 0, -341 / 164, 4496 / 1025, -301 / 82, 2133 / 4100, 45 / 82, 45 / 164, 18 / 41],
  [3 / 205, 0, 0, 0, 0, -6 / 41, -3 / 205, -3 / 41, 3 / 41, 6 / 41, 0],
  [
    -1777 / 4100,
    0,
    0,
    -341 / 164,
    4496 / 1025,
    -289 / 82,
    2193 / 4100,
    51 / 82,
    33 / 164,
    12 / 41,
    0,
    1,
  ],
];

const RKF78_B8: readonly number[] = [
  0,
  0,
  0,
  0,
  0,
  34 / 105,
  9 / 35,
  9 / 35,
  9 / 280,
  9 / 280,
  0,
  41 / 840,
  41 / 840,
];

const RKF78_ERR: readonly number[] = [
  -41 / 840,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -41 / 840,
  41 / 840,
  41 / 840,
];

// Secondary 7th-order quadrature weights on stages [0, 2, 3, 4, 5, 8, 10]
// so pure quadratures y' = f(t) (where RKF78_ERR vanishes) still trigger error control.
const RKF78_QUAD7_IDXS: readonly number[] = [0, 2, 3, 4, 5, 8, 10];
const RKF78_QUAD7_W: readonly number[] = [
  -569 / 4200,
  59049 / 39200,
  -276 / 175,
  3072 / 1225,
  -1724 / 735,
  1347 / 1400,
  9637 / 117600,
];

/** Internal adaptive RK78 driver. */
export function runRk78(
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
    throw new Error(`solveODE RK78: the derivative is not finite at t=${t}`);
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
    const init = selectInitialStep(f, t0, y, fCurr, tf, 7, config.rtol, config.atol, maxStep);
    hAbs = init.hAbs;
    nfev += init.nfev;
  }

  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;
  let rejected = false;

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
      throw new Error(`solveODE RK78: step size underflow at t=${t} (h=${h}).`);
    }

    const K: number[][] = new Array<number[]>(13);
    K[0] = fCurr;
    const yStage = new Array<number>(n);
    for (let s = 1; s < 13; s++) {
      const aRow = RKF78_A[s];
      for (let i = 0; i < n; i++) {
        let acc = 0;
        for (let j = 0; j < s; j++) {
          const aij = aRow[j];
          if (aij !== 0) acc += aij * K[j][i];
        }
        yStage[i] = y[i] + h * acc;
      }
      K[s] = f(t + RKF78_C[s] * h, yStage.slice());
    }
    nfev += 12;

    const yNew = new Array<number>(n);
    const errMain = new Array<number>(n);
    const errQuad = new Array<number>(n);
    const scale = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      let sum8 = 0;
      let eMain = 0;
      for (let s = 0; s < 13; s++) {
        if (RKF78_B8[s] !== 0) sum8 += RKF78_B8[s] * K[s][i];
        if (RKF78_ERR[s] !== 0) eMain += RKF78_ERR[s] * K[s][i];
      }
      let sumQ7 = 0;
      for (let m = 0; m < RKF78_QUAD7_IDXS.length; m++) {
        sumQ7 += RKF78_QUAD7_W[m] * K[RKF78_QUAD7_IDXS[m]][i];
      }
      yNew[i] = y[i] + h * sum8;
      scale[i] = config.atol[i] + Math.max(Math.abs(y[i]), Math.abs(yNew[i])) * config.rtol;
      errMain[i] = h * eMain;
      errQuad[i] = h * (sum8 - sumQ7);
    }

    const fNew = f(tNew, yNew);
    nfev += 1;

    let errNorm: number;
    if (!yNew.every(Number.isFinite) || !fNew.every(Number.isFinite)) {
      errNorm = Infinity;
    } else {
      const nMain = wrmsNorm(errMain, scale);
      const nQuad = wrmsNorm(errQuad, scale);
      // Use Fehlberg error primarily; fall back to quadrature error when RKF78_ERR vanishes
      errNorm = nMain < 1e-12 * nQuad ? nQuad : Math.max(nMain, 0.05 * nQuad);
    }

    if (errNorm <= 1) {
      if (config.needDense) {
        interpolants.push(makeHermiteInterpolant(t, tNew, y, yNew, fCurr, fNew));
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
      const factor = errNorm === 0 ? 5 : Math.min(5, 0.9 * Math.pow(errNorm, -1 / 8));
      hAbs *= rejected ? Math.min(1, factor) : Math.max(0.2, factor);
      rejected = false;
    } else {
      nrejected++;
      rejected = true;
      if (minStepOpt > 0 && hAbs <= minStepOpt) {
        throw new Error(`solveODE RK78: step size underflow at t=${t} (h=${h}).`);
      }
      const factor = Number.isFinite(errNorm)
        ? Math.max(0.2, 0.9 * Math.pow(errNorm, -1 / 8))
        : 0.2;
      hAbs *= Math.min(1, factor);
    }

    if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
      throw odeMaxStepsError({
        method: 'RK78',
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
      method: 'RK78',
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
 * Internal adaptive 9(8) explicit RK driver using Richardson extrapolation of DOP853.
 *
 * One full DOP853 step `y1` and two half DOP853 steps `y2` yield a genuine 9th-order
 * solution `y9 = y2 + (y2 - y1) / 255` with exact 8th-order error estimate `(y2 - y1) / 255`.
 */
export function runRk89(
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
    throw new Error(`solveODE RK89: the derivative is not finite at t=${t}`);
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
    const init = selectInitialStep(f, t0, y, fCurr, tf, 9, config.rtol, config.atol, maxStep);
    hAbs = init.hAbs;
    nfev += init.nfev;
  }

  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;
  let rejected = false;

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
      throw new Error(`solveODE RK89: step size underflow at t=${t} (h=${h}).`);
    }

    const half = 0.5 * h;
    const full = dop853RawStep(f, t, y, h, fCurr);
    const mid = dop853RawStep(f, t, y, half, fCurr);
    const fMid = f(t + half, mid.yNew);
    const second = dop853RawStep(f, t + half, mid.yNew, half, fMid);
    nfev += 34;

    const yNew = new Array<number>(n);
    const err = new Array<number>(n);
    const scale = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const e = (second.yNew[i] - full.yNew[i]) / 255;
      err[i] = e;
      yNew[i] = second.yNew[i] + e;
      scale[i] = config.atol[i] + Math.max(Math.abs(y[i]), Math.abs(yNew[i])) * config.rtol;
    }

    const fNew = f(tNew, yNew);
    nfev += 1;

    const errNorm =
      yNew.every(Number.isFinite) && fNew.every(Number.isFinite) ? wrmsNorm(err, scale) : Infinity;

    if (errNorm <= 1) {
      if (config.needDense) {
        // Two half-step Hermite segments give O(h^4) C^1 accuracy at half the step size
        interpolants.push(makeHermiteInterpolant(t, t + half, y, mid.yNew, fCurr, fMid));
        interpolants.push(makeHermiteInterpolant(t + half, tNew, mid.yNew, yNew, fMid, fNew));
        tOut.push(t + half);
        yOut.push(mid.yNew.slice());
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
      const factor = errNorm === 0 ? 5 : Math.min(5, 0.9 * Math.pow(errNorm, -1 / 9));
      hAbs *= rejected ? Math.min(1, factor) : Math.max(0.2, factor);
      rejected = false;
    } else {
      nrejected++;
      rejected = true;
      if (minStepOpt > 0 && hAbs <= minStepOpt) {
        throw new Error(`solveODE RK89: step size underflow at t=${t} (h=${h}).`);
      }
      const factor = Number.isFinite(errNorm)
        ? Math.max(0.2, 0.9 * Math.pow(errNorm, -1 / 9))
        : 0.2;
      hAbs *= Math.min(1, factor);
    }

    if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
      throw odeMaxStepsError({
        method: 'RK89',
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
      method: 'RK89',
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
// Bulirsch-Stoer (Gragg modified midpoint + Aitken-Neville polynomial extrapolation)
// =============================================================================

const BS_SEQ: readonly number[] = [2, 4, 6, 8, 10, 12, 14, 16, 18];

/** Gragg's modified midpoint method over `m` substeps across `[t, t + H]`. */
function modifiedMidpoint(
  f: (t: number, y: number[]) => number[],
  t: number,
  y: readonly number[],
  f0: readonly number[],
  H: number,
  m: number
): number[] {
  const n = y.length;
  const h = H / m;
  const h2 = 2 * h;
  let zPrev = y.slice();
  let zCurr = new Array<number>(n);
  for (let i = 0; i < n; i++) zCurr[i] = y[i] + h * f0[i];

  let x = t + h;
  let fCurr = f(x, zCurr);
  for (let k = 1; k < m; k++) {
    const zNext = new Array<number>(n);
    for (let i = 0; i < n; i++) zNext[i] = zPrev[i] + h2 * fCurr[i];
    zPrev = zCurr;
    zCurr = zNext;
    x = t + (k + 1) * h;
    fCurr = f(x, zCurr);
  }
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    out[i] = 0.5 * (zCurr[i] + zPrev[i] + h * fCurr[i]);
  }
  return out;
}

/** Internal adaptive Bulirsch-Stoer driver (Hairer, Norsett & Wanner II.9). */
export function runBulstoer(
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
    throw new Error(`solveODE Bulstoer: the derivative is not finite at t=${t}`);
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

  const span = Math.abs(tf - t0);
  let hAbs =
    config.firstStep !== undefined
      ? Math.min(Math.abs(config.firstStep), span, maxStep)
      : Math.min(span, maxStep, Math.max(1e-4, span * 0.1));

  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;
  const kMax = BS_SEQ.length - 1;

  while ((dir > 0 ? t < tf : t > tf) && nsteps < maxIter) {
    attempts++;
    const minStep = Math.max(minStepOpt, 10 * Number.EPSILON * Math.max(Math.abs(t), Math.abs(tf)));
    if (hAbs > maxStep) hAbs = maxStep;
    if (hAbs < minStep) hAbs = minStep;

    let H = hAbs * dir;
    let tNew = t + H;
    if (dir * (tNew - tf) > 0) {
      tNew = tf;
      H = tNew - t;
      hAbs = Math.abs(H);
    }
    if (H === 0 || !Number.isFinite(H) || t + H === t) {
      throw new Error(`solveODE Bulstoer: step size underflow at t=${t} (h=${H}).`);
    }

    // Build Aitken-Neville polynomial extrapolation tableau T[k][j] in h^2
    const T: number[][][] = [];
    let accepted = false;
    let yBest: number[] = y;
    let convergedK = kMax;
    let lastErr = Infinity;

    for (let k = 0; k <= kMax; k++) {
      const mk = BS_SEQ[k];
      const yMid = modifiedMidpoint(f, t, y, fCurr, H, mk);
      nfev += mk;
      const row: number[][] = [yMid];
      T.push(row);

      if (!yMid.every(Number.isFinite)) {
        lastErr = Infinity;
        break;
      }

      for (let j = 1; j <= k; j++) {
        const ratio = (BS_SEQ[k] / BS_SEQ[k - j]) ** 2 - 1;
        const prev = row[j - 1];
        const prevRow = T[k - 1][j - 1];
        const extrap = new Array<number>(n);
        for (let i = 0; i < n; i++) {
          extrap[i] = prev[i] + (prev[i] - prevRow[i]) / ratio;
        }
        row.push(extrap);
      }

      if (k >= 1) {
        const cur = row[k];
        const prev = row[k - 1];
        const scale = new Array<number>(n);
        const diff = new Array<number>(n);
        for (let i = 0; i < n; i++) {
          scale[i] = config.atol[i] + Math.max(Math.abs(y[i]), Math.abs(cur[i])) * config.rtol;
          diff[i] = cur[i] - prev[i];
        }
        lastErr = wrmsNorm(diff, scale);
        if (Number.isFinite(lastErr) && lastErr <= 1) {
          accepted = true;
          yBest = cur;
          convergedK = k;
          break;
        }
      }
    }

    if (accepted) {
      const fNew = f(tNew, yBest);
      nfev += 1;
      if (!fNew.every(Number.isFinite)) {
        accepted = false;
      } else {
        if (config.needDense) {
          interpolants.push(makeHermiteInterpolant(t, tNew, y, yBest, fCurr, fNew));
        }
        t = tNew;
        y = yBest;
        fCurr = fNew;
        tOut.push(t);
        yOut.push(y.slice());
        nsteps++;
        if (config.evaluationMonitor) {
          config.evaluationMonitor(t, y.slice(), { step: nsteps, stage: 'accept' });
        }
        // Step-size adjustment from convergence column k
        const order = 2 * convergedK + 1;
        const factor =
          lastErr === 0 ? 2.0 : Math.min(2.5, Math.max(0.5, 0.9 * Math.pow(lastErr, -1 / order)));
        hAbs *= convergedK <= 4 ? Math.max(1.0, factor) : factor;
      }
    }

    if (!accepted) {
      nrejected++;
      if (minStepOpt > 0 && hAbs <= minStepOpt) {
        throw new Error(`solveODE Bulstoer: step size underflow at t=${t} (h=${H}).`);
      }
      hAbs *= 0.5;
    }

    if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
      throw odeMaxStepsError({
        method: 'Bulstoer',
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
      method: 'Bulstoer',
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

/** Shared wrapper producing a full {@link SolveIvpResult} with events and `tEval` support. */
function finalizeHighOrderResult(
  methodName: string,
  traj: InternalIvpTrajectory,
  y0Vec: readonly number[],
  t0: number,
  tf: number,
  options: Omit<SolveIvpOptions, 'method'>
): SolveIvpResult {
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

  const sol =
    options.denseOutput || options.tEval || options.events !== undefined
      ? new IvpSolution(tOut, interps, y0Vec)
      : undefined;

  if (options.tEval && sol) {
    const tEval = validateTEval(methodName, options.tEval, t0, tf);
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
    method: methodName,
  };
  if (options.denseOutput && sol) out.sol = sol;
  if (tEvents !== undefined) {
    out.tEvents = tEvents;
    out.yEvents = yEvents;
  }
  return out;
}

/**
 * MATLAB-compatible high-order explicit Runge-Kutta 7(8) solver (`ode78`).
 *
 * Uses the exact-rational 13-stage Fehlberg 7(8) pair with a secondary 7th-order
 * quadrature error guard.
 *
 * @param fun - Right-hand side `f(t, y) => dy/dt`.
 * @param tSpan - Integration interval `[t0, tf]`.
 * @param y0 - Initial state scalar or vector.
 * @param options - Tolerance, step, `tEval`, `denseOutput`, `events`, and monitor options.
 * @returns {@link SolveIvpResult}.
 */
export function ode78(
  fun: OdeRhs,
  tSpan: readonly number[],
  y0: number | readonly number[],
  options: Omit<SolveIvpOptions, 'method'> = {}
): SolveIvpResult {
  if (typeof fun !== 'function') throw new TypeError('ode78: fun must be a function');
  const [t0, tf] = validateTspan('ode78', tSpan);
  const y0Vec = validateY0('ode78', y0);
  const { rtol, atol } = resolveTolerances(
    'ode78',
    y0Vec.length,
    options.rtol,
    options.atol,
    options.tol,
    1e-3,
    1e-6
  );
  const wrapped = wrapOdeRhs(fun, y0Vec.length, options.args ?? []);
  const needDense = Boolean(options.denseOutput || options.tEval || options.events !== undefined);
  const traj = runRk78(wrapped, t0, tf, y0Vec, {
    rtol,
    atol,
    firstStep: options.firstStep,
    maxStep: options.maxStep,
    minStep: options.minStep,
    maxIter: options.maxIter,
    needDense,
    evaluationMonitor: options.evaluationMonitor,
  });
  return finalizeHighOrderResult('ode78', traj, y0Vec, t0, tf, options);
}

/**
 * MATLAB-compatible very-high-order explicit Runge-Kutta 8(9) solver (`ode89`).
 *
 * Uses Richardson-extrapolated DOP853 (genuine 9th-order global accuracy with exact
 * 8th-order embedded error control) for stringent tolerances (`1e-10`–`1e-14`).
 *
 * @param fun - Right-hand side `f(t, y) => dy/dt`.
 * @param tSpan - Integration interval `[t0, tf]`.
 * @param y0 - Initial state scalar or vector.
 * @param options - Tolerance, step, `tEval`, `denseOutput`, `events`, and monitor options.
 * @returns {@link SolveIvpResult}.
 */
export function ode89(
  fun: OdeRhs,
  tSpan: readonly number[],
  y0: number | readonly number[],
  options: Omit<SolveIvpOptions, 'method'> = {}
): SolveIvpResult {
  if (typeof fun !== 'function') throw new TypeError('ode89: fun must be a function');
  const [t0, tf] = validateTspan('ode89', tSpan);
  const y0Vec = validateY0('ode89', y0);
  const { rtol, atol } = resolveTolerances(
    'ode89',
    y0Vec.length,
    options.rtol,
    options.atol,
    options.tol,
    1e-3,
    1e-6
  );
  const wrapped = wrapOdeRhs(fun, y0Vec.length, options.args ?? []);
  const needDense = Boolean(options.denseOutput || options.tEval || options.events !== undefined);
  const traj = runRk89(wrapped, t0, tf, y0Vec, {
    rtol,
    atol,
    firstStep: options.firstStep,
    maxStep: options.maxStep,
    minStep: options.minStep,
    maxIter: options.maxIter,
    needDense,
    evaluationMonitor: options.evaluationMonitor,
  });
  return finalizeHighOrderResult('ode89', traj, y0Vec, t0, tf, options);
}

/**
 * Result returned by Mathcad-convention fixed-grid solvers (`rkfixed`, `Bulstoer`, `Adams`, `AdamsBDF`).
 */
export interface MathcadOdeResult {
  /** Output grid times (`npoints + 1` equally spaced points from `t0` to `t1`). */
  t: number[];
  /** Solution states (`number[]` if `y0` was scalar, `number[][]` if `y0` was a vector). */
  y: number[] | number[][];
  /** Mathcad-style matrix table where `table[i] = [t[i], y_0(t[i]), ..., y_{n-1}(t[i])]`. */
  table: number[][];
  /** Continuous dense-output solution when available. */
  sol?: IvpSolution;
}

/**
 * Mathcad-compatible Bulirsch-Stoer extrapolation integrator `Bulstoer(y0, t0, t1, npoints, D, opts?)`.
 *
 * Uses Gragg's modified midpoint method with Aitken-Neville polynomial extrapolation
 * and evaluates the solution on `npoints + 1` equally spaced points from `t0` to `t1`.
 *
 * @param y0 - Initial state scalar or vector.
 * @param t0 - Start time.
 * @param t1 - End time.
 * @param npoints - Number of output intervals (`>= 1` integer; produces `npoints + 1` rows).
 * @param D - Derivative function `D(t, y) => dy/dt`.
 * @param options - Optional tolerance and step-control settings.
 * @returns {@link MathcadOdeResult} containing `{ t, y, table, sol }`.
 */
export function Bulstoer(
  y0: number | readonly number[],
  t0: number,
  t1: number,
  npoints: number,
  D: OdeRhs,
  options: { rtol?: number; atol?: number | number[]; tol?: number; maxIter?: number } = {}
): MathcadOdeResult {
  const isScalar = typeof y0 === 'number';
  const y0Vec = validateY0('Bulstoer', y0);
  validateTspan('Bulstoer', [t0, t1]);
  if (!Number.isInteger(npoints) || npoints < 1) {
    throw new RangeError('Bulstoer: npoints must be a positive integer');
  }
  if (typeof D !== 'function') {
    throw new TypeError('Bulstoer: D must be a derivative function (t, y) => dy/dt');
  }
  const { rtol, atol } = resolveTolerances(
    'Bulstoer',
    y0Vec.length,
    options.rtol,
    options.atol,
    options.tol,
    1e-8,
    1e-11
  );
  const wrapped = wrapOdeRhs(D, y0Vec.length);
  const traj = runBulstoer(wrapped, t0, t1, y0Vec, {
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

/**
 * Mathcad-compatible fixed-step classical 4th-order Runge-Kutta solver
 * `rkfixed(y0, t0, t1, npoints, D)`.
 *
 * Uses Mathcad's exact positional argument order and takes `npoints` equal RK4 steps
 * of size `(t1 - t0) / npoints`, returning `npoints + 1` points from `t0` to `t1`.
 *
 * @param y0 - Initial state scalar or vector.
 * @param t0 - Start time.
 * @param t1 - End time.
 * @param npoints - Number of equal RK4 steps (`>= 1` integer).
 * @param D - Derivative function `D(t, y) => dy/dt`.
 * @returns {@link MathcadOdeResult} containing `{ t, y, table }`.
 */
export function rkfixed(
  y0: number | readonly number[],
  t0: number,
  t1: number,
  npoints: number,
  D: OdeRhs
): MathcadOdeResult {
  const isScalar = typeof y0 === 'number';
  const y0Vec = validateY0('rkfixed', y0);
  validateTspan('rkfixed', [t0, t1]);
  if (!Number.isInteger(npoints) || npoints < 1) {
    throw new RangeError('rkfixed: npoints must be a positive integer');
  }
  if (typeof D !== 'function') {
    throw new TypeError('rkfixed: D must be a derivative function (t, y) => dy/dt');
  }

  const n = y0Vec.length;
  const wrapped = wrapOdeRhs(D, n);
  const h = (t1 - t0) / npoints;
  const tOut: number[] = new Array<number>(npoints + 1);
  const yVecs: number[][] = new Array<number[]>(npoints + 1);
  let y = y0Vec.slice();
  tOut[0] = t0;
  yVecs[0] = y.slice();

  const yTmp = new Array<number>(n);
  for (let step = 0; step < npoints; step++) {
    const t = t0 + step * h;
    const k1 = wrapped(t, y);
    for (let i = 0; i < n; i++) yTmp[i] = y[i] + 0.5 * h * k1[i];
    const k2 = wrapped(t + 0.5 * h, yTmp.slice());
    for (let i = 0; i < n; i++) yTmp[i] = y[i] + 0.5 * h * k2[i];
    const k3 = wrapped(t + 0.5 * h, yTmp.slice());
    for (let i = 0; i < n; i++) yTmp[i] = y[i] + h * k3[i];
    const k4 = wrapped(t + h, yTmp.slice());

    const yNext = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      yNext[i] = y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    }
    if (!yNext.every(Number.isFinite)) {
      throw new Error(`rkfixed: non-finite state encountered at step ${step + 1} (t=${t + h})`);
    }
    y = yNext;
    tOut[step + 1] = step === npoints - 1 ? t1 : t0 + (step + 1) * h;
    yVecs[step + 1] = y.slice();
  }

  const table = tOut.map((tv, i) => [tv, ...yVecs[i]]);
  return {
    t: tOut,
    y: isScalar ? yVecs.map((row) => row[0]) : yVecs,
    table,
  };
}
