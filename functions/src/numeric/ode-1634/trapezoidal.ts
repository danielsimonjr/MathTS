/**
 * Implicit trapezoidal (`ode23t`) and TR-BDF2 (`ode23tb`) adaptive stiff / DAE
 * integrators with mass-matrix support (#1634).
 *
 * - `ode23t`: A-stable, 2nd-order trapezoidal rule (zero numerical damping; ideal for
 *   moderately stiff oscillatory systems and index-1 DAEs in mass-matrix form
 *   `M(t, y) y' = f(t, y)`). Uses Shampine-Hosea-Bogacki free-interpolant local error
 *   estimation filtered through the iteration matrix.
 * - `ode23tb`: L-stable, stiffly accurate 2-stage TR-BDF2 (Bank et al. 1985; Hosea &
 *   Shampine 1996) with `gamma = 2 - sqrt(2)`, shared Newton matrix `M - d*h*J`
 *   across both stages (`d = gamma / 2`), and filtered embedded 3rd-order error estimate.
 *
 * @packageDocumentation
 */

import { odeAcceptedBudget, odeMaxAttempts, odeMaxStepsError } from '../ode/step-limit.js';
import { IvpSolution, makeHermiteInterpolant } from './dense-output.js';
import type { InternalIvpTrajectory } from './dop853.js';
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
  validateTEval,
  validateTspan,
  validateY0,
  wrapOdeRhs,
  wrmsNorm,
} from './specs.js';
import type {
  EvaluationMonitorFn,
  OdeJacobianSpec,
  OdeMassMatrixSpec,
  OdeRhs,
  SolveIvpOptions,
  SolveIvpResult,
  StepInterpolant,
} from './types.js';

const TR_GAMMA = 2 - Math.SQRT2;
const TR_D = 0.5 * TR_GAMMA; // = (1 - gamma) / (2 - gamma) = 1 - sqrt(2)/2
const TR_W1 = 0.5 * (1 + Math.SQRT2); // = 1 / (gamma * (2 - gamma))
const TR_W0 = 0.5 * (1 - Math.SQRT2); // = -(1 - gamma)^2 / (gamma * (2 - gamma))
// Exact Hosea-Shampine TR-BDF2 embedded error weights (b - b_hat)
const TR_E0 = (Math.SQRT2 - 1) / 3;
const TR_E1 = -1 / 3;
const TR_E2 = (2 - Math.SQRT2) / 3;

const NEWTON_MAX_ITER = 5;

/** Multiply matrix `M` (`n x n`) by vector `v` (`n`). */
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

/** Build `M - alpha * J` (or `I - alpha * J` when `M` is `null`). */
function buildIterationMatrix(
  M: readonly (readonly number[])[] | null,
  J: readonly (readonly number[])[],
  alpha: number
): number[][] {
  const n = J.length;
  const W: number[][] = Array.from({ length: n }, () => new Array<number>(n));
  for (let i = 0; i < n; i++) {
    const jRow = J[i];
    const mRow = M ? M[i] : null;
    for (let j = 0; j < n; j++) {
      const mij = mRow ? mRow[j] : i === j ? 1 : 0;
      W[i][j] = mij - alpha * jRow[j];
    }
  }
  return W;
}

/** Compute initial derivative estimate `z0` satisfying `M z0 = f0` (falls back to `f0` if `M` singular). */
function initialDerivative(
  M: readonly (readonly number[])[] | null,
  f0: readonly number[]
): number[] {
  if (!M) return f0.slice();
  const solved = solveOdeLinearSystem(M, f0);
  return solved ?? f0.slice();
}

/** Solve simplified Newton for `M (y - base) - alpha * (f(tNew, y) + rhsExtra) = 0`. */
function solveImplicitStage(
  f: (t: number, y: number[]) => number[],
  tNew: number,
  yInit: readonly number[],
  base: readonly number[],
  rhsExtra: readonly number[],
  alpha: number,
  massSpec: OdeMassMatrixSpec | null,
  MConst: readonly (readonly number[])[] | null,
  solveW: (b: readonly number[]) => number[] | null,
  scale: readonly number[],
  newtonTol: number
): { converged: boolean; y: number[]; fVal: number[]; nfev: number; nIter: number } {
  const n = yInit.length;
  const y = yInit.slice();
  let fVal = f(tNew, y);
  let nfev = 1;
  let dyNormOld: number | null = null;

  const maxIter = massSpec && !massSpec.constant ? 8 : NEWTON_MAX_ITER;
  for (let iter = 0; iter < maxIter; iter++) {
    if (!fVal.every(Number.isFinite)) {
      return { converged: false, y, fVal, nfev, nIter: iter };
    }
    const M = massSpec ? (MConst ?? evaluateMassMatrix(massSpec, tNew, y)) : null;
    const diff = new Array<number>(n);
    for (let i = 0; i < n; i++) diff[i] = y[i] - base[i];
    const Mdiff = M ? matVec(M, diff) : diff;
    const res = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      res[i] = -(Mdiff[i] - alpha * fVal[i] - rhsExtra[i]);
    }
    const dy = solveW(res);
    if (!dy || !dy.every(Number.isFinite)) {
      return { converged: false, y, fVal, nfev, nIter: iter };
    }
    const dyNorm = wrmsNorm(dy, scale);
    const rate = dyNormOld === null ? null : dyNorm / dyNormOld;
    if (
      rate !== null &&
      (rate >= 1 || (Math.pow(rate, maxIter - iter) / (1 - rate)) * dyNorm > newtonTol)
    ) {
      return { converged: false, y, fVal, nfev, nIter: iter };
    }
    for (let i = 0; i < n; i++) y[i] += dy[i];
    fVal = f(tNew, y);
    nfev++;
    if (dyNorm <= newtonTol || (rate !== null && (rate / (1 - rate)) * dyNorm < newtonTol)) {
      return { converged: true, y, fVal, nfev, nIter: iter + 1 };
    }
    dyNormOld = dyNorm;
  }
  return { converged: false, y, fVal, nfev, nIter: maxIter };
}

/** Shared configuration for `runTrapezoidal` and `runTrBdf2`. */
export interface ImplicitTrConfig {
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

/**
 * Core adaptive Trapezoidal Rule (`ode23t`) engine supporting mass matrices `M(t, y) y' = f(t, y)`.
 */
export function runTrapezoidal(
  f: (t: number, y: number[]) => number[],
  t0: number,
  tf: number,
  y0: readonly number[],
  config: ImplicitTrConfig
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
    throw new Error(`solveODE ode23t: the derivative is not finite at t=${t}`);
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

  const MConst =
    config.massSpec && config.massSpec.constant
      ? evaluateMassMatrix(config.massSpec, t0, y0)
      : null;
  const M0 = config.massSpec ? (MConst ?? evaluateMassMatrix(config.massSpec, t0, y0)) : null;
  let zCurr = initialDerivative(M0, fCurr);
  const isSingularMass = config.massSpec?.singular === 'yes';

  let hAbs: number;
  if (config.firstStep !== undefined) {
    hAbs = Math.min(Math.abs(config.firstStep), Math.abs(tf - t0), maxStep);
  } else if (isSingularMass) {
    hAbs = Math.min(1e-4, Math.abs(tf - t0) * 0.01, maxStep);
  } else {
    const init = selectInitialStep(f, t0, y, zCurr, tf, 2, config.rtol, config.atol, maxStep);
    hAbs = init.hAbs;
    nfev += init.nfev;
  }

  // Track previous step for Shampine free-interpolant O(h^3) error estimate
  let prevH: number | null = null;
  let prevZ: number[] | null = null;
  let prevY: number[] | null = null;

  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;

  while ((dir > 0 ? t < tf : t > tf) && nsteps < maxIter) {
    attempts++;
    const minStep = Math.max(minStepOpt, 10 * Number.EPSILON * Math.max(Math.abs(t), Math.abs(tf)));
    if (hAbs > maxStep) hAbs = maxStep;
    if (hAbs < minStep) hAbs = minStep;

    const jacRes = computeOdeJacobian(f, t, y, fCurr, config.jacSpec, config.rawVectorizedFun);
    const J = jacRes.J;
    nfev += jacRes.nfev;
    njev += jacRes.njev;

    const MStep = config.massSpec ? (MConst ?? evaluateMassMatrix(config.massSpec, t, y)) : null;

    let accepted = false;
    while (!accepted) {
      if (hAbs < minStep) {
        throw new Error(`solveODE ode23t: step size underflow at t=${t} (h=${hAbs}).`);
      }
      let h = hAbs * dir;
      let tNew = t + h;
      if (dir * (tNew - tf) > 0) {
        tNew = tf;
        h = tNew - t;
        hAbs = Math.abs(h);
      }

      const alpha = 0.5 * h;
      const W = buildIterationMatrix(MStep, J, alpha);
      const solveW = factorLinearSystem(W);
      nlu++;
      if (!solveW) {
        hAbs *= 0.5;
        nrejected++;
        continue;
      }

      // Linear predictor yPred = y + h * zCurr
      const yPred = new Array<number>(n);
      const scale = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        yPred[i] = y[i] + h * zCurr[i];
        scale[i] = config.atol[i] + Math.max(Math.abs(y[i]), Math.abs(yPred[i])) * config.rtol;
      }

      // Exact trapezoidal equation: M(tNew, yNew) * ((yNew - y) - (h/2) zCurr) - (h/2) f(tNew, yNew) = 0
      // Folding alpha * zCurr into base ensures M(tNew, yNew) multiplies the exact derivative zNew.
      const zeroExtra = new Array<number>(n).fill(0);
      const baseTr = y.map((yi, i) => yi + alpha * zCurr[i]);

      const res = solveImplicitStage(
        f,
        tNew,
        yPred,
        baseTr,
        zeroExtra,
        alpha,
        config.massSpec,
        MConst,
        solveW,
        scale,
        newtonTol
      );
      nfev += res.nfev;

      if (!res.converged) {
        hAbs *= 0.5;
        nrejected++;
        continue;
      }

      const yNew = res.y;
      const fNew = res.fVal;
      // Trapezoidal derivative at tNew: zNew = (2/h) * (yNew - y) - zCurr
      const zNew = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        zNew[i] = (2 / h) * (yNew[i] - y[i]) - zCurr[i];
      }

      // Local error estimation:
      // On steps >= 1 use cubic divided-difference estimate of -(h^3 / 12) y'''
      // filtered through W^{-1} M. On the first step compare against two half steps.
      let errVec: number[];
      if (prevH !== null && prevZ !== null && prevY !== null) {
        // Estimate second derivatives at t_n and t_{n+1}, then y''' = (y''_{n+1} - y''_n) / hAvg
        const zDotCurr = new Array<number>(n);
        const zDotPrev = new Array<number>(n);
        for (let i = 0; i < n; i++) {
          zDotCurr[i] = (zNew[i] - zCurr[i]) / h;
          zDotPrev[i] = (zCurr[i] - prevZ[i]) / prevH;
        }
        const hAvg = 0.5 * (h + prevH);
        const rawErr = new Array<number>(n);
        for (let i = 0; i < n; i++) {
          const y3 = (zDotCurr[i] - zDotPrev[i]) / hAvg;
          rawErr[i] = -(h * h * h * y3) / 12;
        }
        // Filter through W^{-1} M for stiff damping stability
        const mRaw = MStep ? matVec(MStep, rawErr) : rawErr;
        errVec = solveW(mRaw) ?? rawErr;
      } else {
        // First step: compare full trapezoidal step against two half trapezoidal steps
        const hh = 0.5 * h;
        const alphaH = 0.5 * hh;
        const Wh = buildIterationMatrix(MStep, J, alphaH);
        const solveWh = factorLinearSystem(Wh);
        nlu++;
        if (solveWh) {
          const yMidPred = y.map((yi, i) => yi + hh * zCurr[i]);
          const baseH1 = y.map((yi, i) => yi + alphaH * zCurr[i]);
          const r1 = solveImplicitStage(
            f,
            t + hh,
            yMidPred,
            baseH1,
            zeroExtra,
            alphaH,
            config.massSpec,
            MConst,
            solveWh,
            scale,
            newtonTol
          );
          nfev += r1.nfev;
          if (r1.converged) {
            const zMid = r1.y.map((ym, i) => (2 / hh) * (ym - y[i]) - zCurr[i]);
            const yEndPred = r1.y.map((ym, i) => ym + hh * zMid[i]);
            const baseH2 = r1.y.map((ym, i) => ym + alphaH * zMid[i]);
            const r2 = solveImplicitStage(
              f,
              tNew,
              yEndPred,
              baseH2,
              zeroExtra,
              alphaH,
              config.massSpec,
              MConst,
              solveWh,
              scale,
              newtonTol
            );
            nfev += r2.nfev;
            errVec = r2.converged
              ? r2.y.map((v, i) => (v - yNew[i]) / 3)
              : new Array<number>(n).fill(Infinity);
          } else {
            errVec = new Array<number>(n).fill(Infinity);
          }
        } else {
          errVec = new Array<number>(n).fill(Infinity);
        }
      }

      const escale = yNew.map(
        (v, i) => config.atol[i] + Math.max(Math.abs(y[i]), Math.abs(v)) * config.rtol
      );
      const errNorm = errVec.every(Number.isFinite) ? wrmsNorm(errVec, escale) : Infinity;

      if (errNorm <= 1) {
        accepted = true;
        if (config.needDense) {
          interpolants.push(makeHermiteInterpolant(t, tNew, y, yNew, zCurr, zNew));
        }
        prevY = y;
        prevZ = zCurr;
        prevH = h;
        t = tNew;
        y = yNew;
        fCurr = fNew;
        zCurr = zNew;
        tOut.push(t);
        yOut.push(y.slice());
        nsteps++;
        if (config.evaluationMonitor) {
          config.evaluationMonitor(t, y.slice(), { step: nsteps, stage: 'accept' });
        }
        const factor =
          errNorm === 0 ? 4 : Math.min(4, Math.max(0.2, 0.85 * Math.pow(errNorm, -1 / 3)));
        hAbs *= factor;
      } else {
        nrejected++;
        const factor = Number.isFinite(errNorm)
          ? Math.max(0.2, 0.85 * Math.pow(errNorm, -1 / 3))
          : 0.25;
        hAbs *= Math.min(0.8, factor);
      }

      attempts++;
      if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
        throw odeMaxStepsError({
          method: 'ode23t',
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
      method: 'ode23t',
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
 * Core adaptive TR-BDF2 (`ode23tb`) L-stable 2-stage implicit solver supporting mass matrices.
 */
export function runTrBdf2(
  f: (t: number, y: number[]) => number[],
  t0: number,
  tf: number,
  y0: readonly number[],
  config: ImplicitTrConfig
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
    throw new Error(`solveODE ode23tb: the derivative is not finite at t=${t}`);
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

  const MConst =
    config.massSpec && config.massSpec.constant
      ? evaluateMassMatrix(config.massSpec, t0, y0)
      : null;
  const M0 = config.massSpec ? (MConst ?? evaluateMassMatrix(config.massSpec, t0, y0)) : null;
  let zCurr = initialDerivative(M0, fCurr);
  const isSingularMass = config.massSpec?.singular === 'yes';

  let hAbs: number;
  if (config.firstStep !== undefined) {
    hAbs = Math.min(Math.abs(config.firstStep), Math.abs(tf - t0), maxStep);
  } else if (isSingularMass) {
    hAbs = Math.min(1e-4, Math.abs(tf - t0) * 0.01, maxStep);
  } else {
    const init = selectInitialStep(f, t0, y, zCurr, tf, 2, config.rtol, config.atol, maxStep);
    hAbs = init.hAbs;
    nfev += init.nfev;
  }

  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;

  while ((dir > 0 ? t < tf : t > tf) && nsteps < maxIter) {
    attempts++;
    const minStep = Math.max(minStepOpt, 10 * Number.EPSILON * Math.max(Math.abs(t), Math.abs(tf)));
    if (hAbs > maxStep) hAbs = maxStep;
    if (hAbs < minStep) hAbs = minStep;

    const jacRes = computeOdeJacobian(f, t, y, fCurr, config.jacSpec, config.rawVectorizedFun);
    const J = jacRes.J;
    nfev += jacRes.nfev;
    njev += jacRes.njev;

    const MStep = config.massSpec ? (MConst ?? evaluateMassMatrix(config.massSpec, t, y)) : null;

    let accepted = false;
    while (!accepted) {
      if (hAbs < minStep) {
        throw new Error(`solveODE ode23tb: step size underflow at t=${t} (h=${hAbs}).`);
      }
      let h = hAbs * dir;
      let tNew = t + h;
      if (dir * (tNew - tf) > 0) {
        tNew = tf;
        h = tNew - t;
        hAbs = Math.abs(h);
      }

      const alpha = TR_D * h;
      // Single LU factorization shared across Stage 1 (TR), Stage 2 (BDF2), AND error filter!
      const W = buildIterationMatrix(MStep, J, alpha);
      const solveW = factorLinearSystem(W);
      nlu++;
      if (!solveW) {
        hAbs *= 0.5;
        nrejected++;
        continue;
      }

      const tGam = t + TR_GAMMA * h;
      const yGamPred = y.map((yi, i) => yi + TR_GAMMA * h * zCurr[i]);
      const scale1 = y.map(
        (yi, i) => config.atol[i] + Math.max(Math.abs(yi), Math.abs(yGamPred[i])) * config.rtol
      );
      const zeroExtra = new Array<number>(n).fill(0);
      const base1 = y.map((yi, i) => yi + alpha * zCurr[i]);

      // Stage 1: M(tGam, yGam) * ((yGam - y) - d * h * zCurr) - d * h * f(tGam, yGam) = 0
      const s1 = solveImplicitStage(
        f,
        tGam,
        yGamPred,
        base1,
        zeroExtra,
        alpha,
        config.massSpec,
        MConst,
        solveW,
        scale1,
        newtonTol
      );
      nfev += s1.nfev;
      if (!s1.converged) {
        hAbs *= 0.5;
        nrejected++;
        continue;
      }

      const yGam = s1.y;
      const fGam = s1.fVal;
      const zGam = yGam.map((yg, i) => (yg - base1[i]) / alpha);
      // Stage 2 (BDF2): M(tNew, yNew) * (yNew - base2) - d * h * f(tNew, yNew) = 0
      // where base2 = w1 * yGam + w0 * y
      const base2 = new Array<number>(n);
      const yNewPred = new Array<number>(n);
      const scale2 = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        base2[i] = TR_W1 * yGam[i] + TR_W0 * y[i];
        // Linear extrapolation through y and yGam to tNew
        yNewPred[i] = y[i] + (yGam[i] - y[i]) / TR_GAMMA;
        scale2[i] = config.atol[i] + Math.max(Math.abs(y[i]), Math.abs(yNewPred[i])) * config.rtol;
      }

      const s2 = solveImplicitStage(
        f,
        tNew,
        yNewPred,
        base2,
        zeroExtra,
        alpha,
        config.massSpec,
        MConst,
        solveW,
        scale2,
        newtonTol
      );
      nfev += s2.nfev;
      if (!s2.converged) {
        hAbs *= 0.5;
        nrejected++;
        continue;
      }

      const yNew = s2.y;
      const fNew = s2.fVal;
      const zNew = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        zNew[i] = (yNew[i] - base2[i]) / alpha;
      }

      // Hosea-Shampine filtered embedded error estimate:
      // err = W^{-1} * h * M * (e0 * zCurr + e1 * zGam + e2 * zNew)
      // (reduces to e0 * M zCurr + e1 * fGam + e2 * fNew when M is constant)
      const rawErr = new Array<number>(n);
      if (config.massSpec && !config.massSpec.constant) {
        const zComb = new Array<number>(n);
        for (let i = 0; i < n; i++) {
          zComb[i] = h * (TR_E0 * zCurr[i] + TR_E1 * zGam[i] + TR_E2 * zNew[i]);
        }
        const mComb = MStep ? matVec(MStep, zComb) : zComb;
        for (let i = 0; i < n; i++) rawErr[i] = mComb[i];
      } else {
        const Mz = MStep ? matVec(MStep, zCurr) : fCurr;
        for (let i = 0; i < n; i++) {
          rawErr[i] = h * (TR_E0 * Mz[i] + TR_E1 * fGam[i] + TR_E2 * fNew[i]);
        }
      }
      const filtErr = solveW(rawErr) ?? rawErr;
      const escale = yNew.map(
        (v, i) => config.atol[i] + Math.max(Math.abs(y[i]), Math.abs(v)) * config.rtol
      );
      const errNorm = filtErr.every(Number.isFinite) ? wrmsNorm(filtErr, escale) : Infinity;

      if (errNorm <= 1) {
        accepted = true;
        if (config.needDense) {
          interpolants.push(makeHermiteInterpolant(t, tNew, y, yNew, zCurr, zNew));
        }
        t = tNew;
        y = yNew;
        fCurr = fNew;
        zCurr = zNew;
        tOut.push(t);
        yOut.push(y.slice());
        nsteps++;
        if (config.evaluationMonitor) {
          config.evaluationMonitor(t, y.slice(), { step: nsteps, stage: 'accept' });
        }
        const factor =
          errNorm === 0 ? 5 : Math.min(5, Math.max(0.2, 0.9 * Math.pow(errNorm, -1 / 3)));
        hAbs *= factor;
      } else {
        nrejected++;
        const factor = Number.isFinite(errNorm)
          ? Math.max(0.2, 0.9 * Math.pow(errNorm, -1 / 3))
          : 0.25;
        hAbs *= Math.min(0.8, factor);
      }

      attempts++;
      if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
        throw odeMaxStepsError({
          method: 'ode23tb',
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
      method: 'ode23tb',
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

/** Shared post-processing helper for `ode23t` and `ode23tb`. */
function finalizeImplicitResult(
  methodName: 'ode23t' | 'ode23tb',
  fun: OdeRhs,
  tSpan: readonly number[],
  y0: number | readonly number[],
  options: Omit<SolveIvpOptions, 'method'>,
  runner: typeof runTrapezoidal
): SolveIvpResult {
  if (typeof fun !== 'function') throw new TypeError(`${methodName}: fun must be a function`);
  const [t0, tf] = validateTspan(methodName, tSpan);
  const y0Vec = validateY0(methodName, y0);
  const n = y0Vec.length;
  const { rtol, atol } = resolveTolerances(
    methodName,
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

  const traj = runner(wrapped, t0, tf, y0Vec, {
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
 * MATLAB-compatible adaptive Trapezoidal Rule solver (`ode23t`).
 *
 * A-stable 2nd-order implicit solver with zero numerical damping — ideal for moderately stiff
 * oscillatory problems and index-1 DAEs specified via `options.massMatrix`.
 *
 * @param fun - Right-hand side `f(t, y) => dy/dt`.
 * @param tSpan - Integration interval `[t0, tf]`.
 * @param y0 - Initial state scalar or vector.
 * @param options - Tolerance, Jacobian, mass matrix, event, and dense-output options.
 * @returns {@link SolveIvpResult}.
 */
export function ode23t(
  fun: OdeRhs,
  tSpan: readonly number[],
  y0: number | readonly number[],
  options: Omit<SolveIvpOptions, 'method'> = {}
): SolveIvpResult {
  return finalizeImplicitResult('ode23t', fun, tSpan, y0, options, runTrapezoidal);
}

/**
 * MATLAB-compatible adaptive TR-BDF2 solver (`ode23tb`).
 *
 * L-stable, stiffly accurate 2-stage implicit solver (Trapezoidal + BDF2) with shared
 * Newton matrix factorization and full mass-matrix / DAE support.
 *
 * @param fun - Right-hand side `f(t, y) => dy/dt`.
 * @param tSpan - Integration interval `[t0, tf]`.
 * @param y0 - Initial state scalar or vector.
 * @param options - Tolerance, Jacobian, mass matrix, event, and dense-output options.
 * @returns {@link SolveIvpResult}.
 */
export function ode23tb(
  fun: OdeRhs,
  tSpan: readonly number[],
  y0: number | readonly number[],
  options: Omit<SolveIvpOptions, 'method'> = {}
): SolveIvpResult {
  return finalizeImplicitResult('ode23tb', fun, tSpan, y0, options, runTrBdf2);
}
