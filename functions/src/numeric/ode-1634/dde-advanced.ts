/**
 * Advanced delay differential equation (DDE) solvers: MATLAB-compatible `ddesd`
 * (state-dependent, time-dependent, and distributed delays) and `ddensd`
 * (neutral DDEs with general delays in both `y` and `y'`) (#1634).
 *
 * Uses adaptive Bogacki-Shampine BS23 with C^1 cubic-Hermite continuous extension
 * and Shampine (2005) iterative step refinement for vanishing/small delays that
 * fall inside the current integration step `[t_n, t_{n+1}]`.
 *
 * @packageDocumentation
 */

import { odeAcceptedBudget, odeMaxAttempts, odeMaxStepsError } from '../ode/step-limit.js';
import { IvpSolution, makeHermiteInterpolant } from './dense-output.js';
import {
  normalizeOdeEvents,
  resolveTolerances,
  scanInterpolantEvents,
  validateTEval,
  validateTspan,
  wrmsNorm,
} from './specs.js';
import type {
  DdeAdvancedOptions,
  DdeAdvancedSolution,
  OdeDelaySpec,
  StepInterpolant,
} from './types.js';

// 8-point Gauss-Legendre nodes and weights on [-1, 1] for distributed delay quadrature
const GL8_X: readonly number[] = [
  -0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498,
  0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363,
];
const GL8_W: readonly number[] = [
  0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.362683783378362, 0.362683783378362,
  0.3137066458778873, 0.2223810344533745, 0.1012285362903763,
];

/** History specification: function `(t) => number[] | number` or constant scalar/vector. */
export type DdeHistoryInput = ((t: number) => number[] | number) | number | readonly number[];

/** Delay specification for `ddesd`: function `(t, y) => d_k`, constant lags, or `OdeDelaySpec`. */
export type DdesdDelayInput =
  ((t: number, y: number[]) => number[] | number) | readonly number[] | number | OdeDelaySpec;

/** Coerce scalar/vector value into a validated finite `number[]`. */
function toVec(v: number[] | readonly number[] | number, label: string): number[] {
  const arr = typeof v === 'number' ? [v] : Array.isArray(v) ? v.slice() : null;
  if (!arr || arr.length === 0) {
    throw new TypeError(`${label}: expected a finite number or non-empty numeric array`);
  }
  return arr;
}

/** Build history state evaluator `phi(t)` and history derivative evaluator `phi'(t)` for `t <= t0`. */
function buildHistoryEvaluators(
  history: DdeHistoryInput,
  t0: number,
  historyDeriv?: DdeHistoryInput
): { evalState: (t: number) => number[]; evalDeriv: (t: number) => number[]; n: number } {
  const evalState = (t: number): number[] => {
    if (typeof history === 'function') return toVec(history(t), 'history');
    return toVec(history, 'history');
  };
  const y0 = evalState(t0);
  if (!y0.every(Number.isFinite)) {
    throw new RangeError('DDE: history(t0) must contain finite numbers');
  }
  const n = y0.length;

  const evalDeriv = (t: number): number[] => {
    if (historyDeriv !== undefined) {
      if (typeof historyDeriv === 'function') return toVec(historyDeriv(t), 'historyDeriv');
      return toVec(historyDeriv, 'historyDeriv');
    }
    if (typeof history !== 'function') {
      return new Array<number>(n).fill(0);
    }
    // Central finite difference for smooth history functions (backward if at t0)
    const eps = 1e-6 * Math.max(1, Math.abs(t));
    const fm = evalState(t - eps);
    const f0 = evalState(t);
    if (t + eps <= t0) {
      const fp = evalState(t + eps);
      return fp.map((v, i) => (v - fm[i]) / (2 * eps));
    }
    return f0.map((v, i) => (v - fm[i]) / eps);
  };

  return { evalState, evalDeriv, n };
}

/** Look up `y(tQuery)` in history (`<= t0`), accepted segments, or current tentative step interpolant. */
function evalDelayedState(
  tQuery: number,
  t0: number,
  tNodes: readonly number[],
  interps: readonly StepInterpolant[],
  evalHistory: (t: number) => number[],
  tentative?: StepInterpolant
): number[] {
  if (tQuery <= t0) return evalHistory(tQuery);
  if (tentative && tQuery > tentative.tOld) {
    return tentative.eval(tQuery);
  }
  const m = interps.length;
  if (m === 0) return evalHistory(t0);
  if (tQuery >= tNodes[m]) return interps[m - 1].eval(tQuery);
  // Binary search in ascending tNodes[0..m]
  let lo = 0;
  let hi = m;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >>> 1;
    if (tNodes[mid] <= tQuery) lo = mid;
    else hi = mid;
  }
  return interps[lo].eval(tQuery);
}

/** Look up `y'(tQuery)` in history derivative (`<= t0`), accepted segments, or tentative step interpolant. */
function evalDelayedDerivative(
  tQuery: number,
  t0: number,
  tNodes: readonly number[],
  interps: readonly StepInterpolant[],
  evalHistoryDeriv: (t: number) => number[],
  tentative?: StepInterpolant
): number[] {
  if (tQuery <= t0) return evalHistoryDeriv(tQuery);
  if (tentative && tQuery > tentative.tOld) {
    return tentative.evalDerivative(tQuery);
  }
  const m = interps.length;
  if (m === 0) return evalHistoryDeriv(t0);
  if (tQuery >= tNodes[m]) return interps[m - 1].evalDerivative(tQuery);
  let lo = 0;
  let hi = m;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >>> 1;
    if (tNodes[mid] <= tQuery) lo = mid;
    else hi = mid;
  }
  return interps[lo].evalDerivative(tQuery);
}

/**
 * MATLAB-compatible `ddesd(ddefun, delay, history, tspan, options?)` for delay
 * differential equations with general state-dependent, time-dependent, constant, or
 * distributed delays.
 *
 * Solves `y'(t) = ddefun(t, y(t), Z)` where:
 * - For function `delay(t, y) => d_1, ..., d_p`: `Z[k] = y(d_k(t, y))` with `d_k(t, y) <= t`
 *   (MATLAB `ddesd` convention; handles vanishing/small delays via iterative step refinement).
 * - For constant lag(s) `tau`: `d_k(t) = t - tau_k`, so `Z[k] = y(t - tau_k)`.
 * - For distributed delay `odeDelay({ type: 'distributed', distributedBounds: [a, b], kernel })`:
 *   `Z[0] = integral_a^b kernel(tau) * y(t - tau) dtau` via 8-point Gauss-Legendre quadrature.
 *
 * @param ddefun - RHS `(t, y, Z) => y'` where `Z` is `number[][]` (one delayed state vector per delay).
 * @param delay - Delay time function `(t, y) => number[] | number`, constant lag(s), or `OdeDelaySpec`.
 * @param history - History function `phi(t)` for `t <= t0`, or constant state scalar/vector.
 * @param tspan - Forward integration interval `[t0, tf]` (`tf >= t0`).
 * @param options - {@link DdeAdvancedOptions}.
 * @returns {@link DdeAdvancedSolution} with continuous `sol` interpolant compatible with `deval`.
 */
export function ddesd(
  ddefun: (t: number, y: number[], Z: number[][]) => number[] | number,
  delay: DdesdDelayInput,
  history: DdeHistoryInput,
  tspan: readonly number[],
  options: DdeAdvancedOptions = {}
): DdeAdvancedSolution {
  if (typeof ddefun !== 'function') throw new TypeError('ddesd: ddefun must be a function');
  const [t0, tf] = validateTspan('ddesd', tspan);
  if (tf < t0) throw new RangeError('ddesd: require tf >= t0 (forward integration)');

  const { evalState: evalHist, n } = buildHistoryEvaluators(history, t0);
  const { rtol, atol } = resolveTolerances(
    'ddesd',
    n,
    options.rtol,
    options.atol,
    options.tol,
    1e-6,
    1e-9
  );
  const maxStep = options.maxStep ?? Infinity;
  const minStepOpt = options.minStep ?? 0;
  const maxIter = odeAcceptedBudget(options.maxIter);
  const attemptCap = odeMaxAttempts(maxIter);

  // Normalize delay specification
  const isDelaySpec = (d: DdesdDelayInput): d is OdeDelaySpec =>
    typeof d === 'object' && d !== null && !Array.isArray(d);
  const isDistributed = isDelaySpec(delay) && delay.type === 'distributed';

  const evalDelayTimes = (t: number, y: number[]): number[] => {
    if (typeof delay === 'function') {
      const r = delay(t, y);
      return Array.isArray(r) ? r.slice() : [r];
    }
    if (typeof delay === 'number') {
      return [t - delay];
    }
    if (isDelaySpec(delay)) {
      if (delay.type === 'constant' && delay.lags) {
        return delay.lags.map((lag) => t - lag);
      }
      if (delay.delayFn) {
        return delay.delayFn(t, y);
      }
      return [];
    }
    return delay.map((lag) => t - lag);
  };

  const tNodes: number[] = [t0];
  const yNodes: number[][] = [evalHist(t0)];
  const interps: StepInterpolant[] = [];

  const evalZ = (
    t: number,
    y: number[],
    tentative?: StepInterpolant
  ): { Z: number[][]; hasOverlap: boolean } => {
    if (isDistributed) {
      const spec = delay as OdeDelaySpec;
      const [a, b] = spec.distributedBounds!;
      const kernel = spec.kernel ?? (() => 1);
      const mid = 0.5 * (a + b);
      const half = 0.5 * (b - a);
      const integral = new Array<number>(n).fill(0);
      let overlap = false;
      for (let q = 0; q < GL8_X.length; q++) {
        const tau = mid + half * GL8_X[q];
        const tDel = t - tau;
        if (tentative && tDel > tentative.tOld) overlap = true;
        const yDel = evalDelayedState(tDel, t0, tNodes, interps, evalHist, tentative);
        const w = half * GL8_W[q] * kernel(tau);
        for (let i = 0; i < n; i++) integral[i] += w * yDel[i];
      }
      return { Z: [integral], hasOverlap: overlap };
    }

    const dTimes = evalDelayTimes(t, y);
    let hasOverlap = false;
    const Z: number[][] = new Array<number[]>(dTimes.length);
    for (let k = 0; k < dTimes.length; k++) {
      const tk = dTimes[k];
      if (!Number.isFinite(tk)) {
        throw new RangeError(`ddesd: delay[${k}] evaluated to non-finite time ${tk} at t=${t}`);
      }
      if (tk > t + 1e-12 * Math.max(1, Math.abs(t))) {
        throw new RangeError(
          `ddesd: delay time ${tk} exceeds current time t=${t} (future delay not supported)`
        );
      }
      const clampedTk = Math.min(tk, t);
      if (tentative && clampedTk > tentative.tOld) hasOverlap = true;
      Z[k] = evalDelayedState(clampedTk, t0, tNodes, interps, evalHist, tentative);
    }
    return { Z, hasOverlap };
  };

  let t = t0;
  let y = yNodes[0].slice();
  const { Z: z0 } = evalZ(t0, y);
  let fCurr = toVec(ddefun(t0, y.slice(), z0), 'ddefun');
  const ypNodes: number[][] = [fCurr.slice()];
  let nfev = 1;
  if (!fCurr.every(Number.isFinite)) {
    throw new RangeError(`ddesd: initial derivative is not finite at t0=${t0}`);
  }
  if (options.evaluationMonitor) {
    options.evaluationMonitor(t0, y.slice(), { step: 0, stage: 'init' });
  }

  // Known jumps sorted within (t0, tf)
  const jumps = (options.jumps ?? [])
    .filter((v) => typeof v === 'number' && Number.isFinite(v) && v > t0 && v < tf)
    .sort((a, b) => a - b);
  let jumpIdx = 0;

  let h =
    options.firstStep !== undefined
      ? Math.min(Math.abs(options.firstStep), tf - t0, maxStep)
      : Math.min((tf - t0) * 0.05, maxStep, 0.1);
  if (h <= 0) h = tf - t0;

  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;

  while (t < tf && nsteps < maxIter) {
    attempts++;
    const minStep = Math.max(minStepOpt, 10 * Number.EPSILON * Math.max(Math.abs(t), Math.abs(tf)));
    while (jumpIdx < jumps.length && jumps[jumpIdx] <= t) jumpIdx++;
    const nextStop = jumpIdx < jumps.length ? Math.min(tf, jumps[jumpIdx]) : tf;

    if (h > maxStep) h = maxStep;
    if (h < minStep) h = minStep;
    if (t + h > nextStop) h = nextStop - t;
    if (h === 0 || t + h === t) {
      throw new Error(`ddesd: step size underflow at t=${t} (h=${h}).`);
    }

    const tNew = t + h;
    // Initial tentative linear interpolant for overlapping / vanishing delays inside [t, tNew]
    let yPredEnd = y.map((yi, i) => yi + h * fCurr[i]);
    let tentative: StepInterpolant = makeHermiteInterpolant(t, tNew, y, yPredEnd, fCurr, fCurr);

    let yNew = yPredEnd;
    let fNew = fCurr;
    let errVec = new Array<number>(n).fill(0);
    let finite = true;

    // Iterative refinement when any delay falls inside (t, tNew] (Shampine 2005 ddesd)
    for (let corr = 0; corr < 6; corr++) {
      let stepOverlap = false;
      const k1 = fCurr;
      const y2 = y.map((yi, i) => yi + 0.5 * h * k1[i]);
      const z2 = evalZ(t + 0.5 * h, y2, tentative);
      if (z2.hasOverlap) stepOverlap = true;
      const k2 = toVec(ddefun(t + 0.5 * h, y2, z2.Z), 'ddefun');

      const y3 = y.map((yi, i) => yi + 0.75 * h * k2[i]);
      const z3 = evalZ(t + 0.75 * h, y3, tentative);
      if (z3.hasOverlap) stepOverlap = true;
      const k3 = toVec(ddefun(t + 0.75 * h, y3, z3.Z), 'ddefun');

      const yCand = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        yCand[i] = y[i] + h * ((2 / 9) * k1[i] + (1 / 3) * k2[i] + (4 / 9) * k3[i]);
      }
      const z4 = evalZ(tNew, yCand, tentative);
      if (z4.hasOverlap) stepOverlap = true;
      const k4 = toVec(ddefun(tNew, yCand, z4.Z), 'ddefun');
      nfev += 3;

      finite = yCand.every(Number.isFinite) && k4.every(Number.isFinite);
      if (!finite) break;

      for (let i = 0; i < n; i++) {
        errVec[i] =
          h *
          ((2 / 9 - 7 / 24) * k1[i] +
            (1 / 3 - 1 / 4) * k2[i] +
            (4 / 9 - 1 / 3) * k3[i] -
            (1 / 8) * k4[i]);
      }

      const prevEnd = yNew;
      yNew = yCand;
      fNew = k4;
      tentative = makeHermiteInterpolant(t, tNew, y, yNew, fCurr, fNew);

      if (!stepOverlap) break;
      const sc = yNew.map((v, i) => atol[i] + Math.max(Math.abs(y[i]), Math.abs(v)) * rtol);
      const diff = yNew.map((v, i) => v - prevEnd[i]);
      if (corr > 0 && wrmsNorm(diff, sc) <= 0.1) break;
    }

    const scale = yNew.map((v, i) => atol[i] + Math.max(Math.abs(y[i]), Math.abs(v)) * rtol);
    const errNorm = finite ? wrmsNorm(errVec, scale) : Infinity;

    if (errNorm <= 1) {
      interps.push(makeHermiteInterpolant(t, tNew, y, yNew, fCurr, fNew));
      t = tNew;
      y = yNew;
      fCurr = fNew;
      tNodes.push(t);
      yNodes.push(y.slice());
      ypNodes.push(fCurr.slice());
      nsteps++;
      if (options.evaluationMonitor) {
        options.evaluationMonitor(t, y.slice(), { step: nsteps, stage: 'accept' });
      }
      const factor =
        errNorm === 0 ? 4 : Math.min(4, Math.max(0.2, 0.9 * Math.pow(errNorm, -1 / 3)));
      h *= factor;
    } else {
      nrejected++;
      const factor = Number.isFinite(errNorm)
        ? Math.max(0.2, 0.9 * Math.pow(errNorm, -1 / 3))
        : 0.25;
      h *= Math.min(0.8, factor);
    }

    if (attempts >= attemptCap && t < tf) {
      throw odeMaxStepsError({
        method: 'ddesd',
        maxIter,
        acceptedSteps: nsteps,
        attempts,
        tStart: t0,
        tCurrent: t,
        tFinal: tf,
        lastStepMag: h,
        fastestDecayRate: 0,
      });
    }
  }

  if (t < tf) {
    throw odeMaxStepsError({
      method: 'ddesd',
      maxIter,
      acceptedSteps: nsteps,
      attempts,
      tStart: t0,
      tCurrent: t,
      tFinal: tf,
      lastStepMag: h,
      fastestDecayRate: 0,
    });
  }

  let tOut = tNodes;
  let yOut = yNodes;
  let ypOut = ypNodes;
  let finalInterps = interps;
  let tEvents: number[][] | undefined;
  let yEvents: number[][][] | undefined;

  if (options.events !== undefined) {
    const evs = normalizeOdeEvents(options.events);
    const evRes = scanInterpolantEvents(finalInterps, t0, yNodes[0], evs, 1);
    tEvents = evRes.tEvents;
    yEvents = evRes.yEvents;
    if (evRes.trunc) {
      const keep = evRes.trunc.stepIndex + 1;
      tOut = [...tOut.slice(0, keep), evRes.trunc.tStar];
      yOut = [...yOut.slice(0, keep), evRes.trunc.yStar];
      ypOut = [
        ...ypOut.slice(0, keep),
        finalInterps[evRes.trunc.stepIndex].evalDerivative(evRes.trunc.tStar),
      ];
      finalInterps = finalInterps.slice(0, keep);
    }
  }

  const sol = new IvpSolution(tOut, finalInterps, yNodes[0]);
  if (options.tEval !== undefined) {
    const tEval = validateTEval('ddesd', options.tEval, t0, tf);
    const tMaxCovered = tOut[tOut.length - 1];
    const filtered = tEval.filter((tv) => tv <= tMaxCovered);
    tOut = filtered;
    yOut = sol.evalMany(filtered);
    ypOut = filtered.map((tv) => sol.evalDerivative(tv));
  }

  const out: DdeAdvancedSolution = {
    t: tOut,
    y: yOut,
    yp: ypOut,
    sol,
    yInterp: (tq: number) => sol.eval(tq),
    stats: { nfev, njev: 0, nlu: 0, nsteps, nrejected },
  };
  if (tEvents !== undefined) {
    out.tEvents = tEvents;
    out.yEvents = yEvents;
  }
  return out;
}

/**
 * MATLAB-compatible `ddensd(ddefun, dely, delyp, history, tspan, options?)` for neutral
 * delay differential equations (NDDEs) with general state-dependent delays in both `y` and `y'`.
 *
 * Solves `y'(t) = ddefun(t, y(t), ydel, ypdel)` where:
 * - `ydel[k] = y(dely_k(t, y))` for state delays `dely`,
 * - `ypdel[m] = y'(delyp_m(t, y))` for derivative delays `delyp`.
 *
 * Delayed derivatives are evaluated analytically from the C^1 cubic-Hermite continuous
 * extension (`evalDerivative`) on `(t0, t]` and from `options.historyDeriv` (or finite
 * differences of `history`) on `(-Inf, t0]`.
 *
 * @param ddefun - Neutral RHS `(t, y, ydel, ypdel) => y'`.
 * @param dely - State delay time function `(t, y) => number[] | number`, constant lag(s), or `null`/`[]`.
 * @param delyp - Derivative delay time function `(t, y) => number[] | number`, constant lag(s), or `null`/`[]`.
 * @param history - History function `phi(t)` for `t <= t0`, or constant state.
 * @param tspan - Forward integration interval `[t0, tf]` (`tf >= t0`).
 * @param options - {@link DdeAdvancedOptions} (supports `historyDeriv`, `jumps`, `events`, `tEval`).
 * @returns {@link DdeAdvancedSolution} with continuous `sol` interpolant compatible with `deval`.
 */
export function ddensd(
  ddefun: (t: number, y: number[], ydel: number[][], ypdel: number[][]) => number[] | number,
  dely: ((t: number, y: number[]) => number[] | number) | readonly number[] | number | null,
  delyp: ((t: number, y: number[]) => number[] | number) | readonly number[] | number | null,
  history: DdeHistoryInput,
  tspan: readonly number[],
  options: DdeAdvancedOptions = {}
): DdeAdvancedSolution {
  if (typeof ddefun !== 'function') throw new TypeError('ddensd: ddefun must be a function');
  const [t0, tf] = validateTspan('ddensd', tspan);
  if (tf < t0) throw new RangeError('ddensd: require tf >= t0 (forward integration)');

  const {
    evalState: evalHist,
    evalDeriv: evalHistDeriv,
    n,
  } = buildHistoryEvaluators(history, t0, options.historyDeriv);
  const { rtol, atol } = resolveTolerances(
    'ddensd',
    n,
    options.rtol,
    options.atol,
    options.tol,
    1e-6,
    1e-9
  );
  const maxStep = options.maxStep ?? Infinity;
  const minStepOpt = options.minStep ?? 0;
  const maxIter = odeAcceptedBudget(options.maxIter);
  const attemptCap = odeMaxAttempts(maxIter);

  const resolveTimes = (
    spec: ((t: number, y: number[]) => number[] | number) | readonly number[] | number | null,
    t: number,
    y: number[]
  ): number[] => {
    if (spec === null || spec === undefined) return [];
    if (typeof spec === 'function') {
      const r = spec(t, y);
      return Array.isArray(r) ? r.slice() : [r];
    }
    if (typeof spec === 'number') return [t - spec];
    return spec.map((lag) => t - lag);
  };

  const tNodes: number[] = [t0];
  const yNodes: number[][] = [evalHist(t0)];
  const interps: StepInterpolant[] = [];

  const evalNeutralArgs = (
    t: number,
    y: number[],
    tentative?: StepInterpolant
  ): { ydel: number[][]; ypdel: number[][]; hasOverlap: boolean } => {
    const dyTimes = resolveTimes(dely, t, y);
    const dypTimes = resolveTimes(delyp, t, y);
    let hasOverlap = false;

    const ydel = dyTimes.map((tk, idx) => {
      if (!Number.isFinite(tk) || tk > t + 1e-12 * Math.max(1, Math.abs(t))) {
        throw new RangeError(`ddensd: dely[${idx}] = ${tk} invalid at t=${t}`);
      }
      const c = Math.min(tk, t);
      if (tentative && c > tentative.tOld) hasOverlap = true;
      return evalDelayedState(c, t0, tNodes, interps, evalHist, tentative);
    });

    const ypdel = dypTimes.map((tk, idx) => {
      if (!Number.isFinite(tk) || tk > t + 1e-12 * Math.max(1, Math.abs(t))) {
        throw new RangeError(`ddensd: delyp[${idx}] = ${tk} invalid at t=${t}`);
      }
      const c = Math.min(tk, t);
      if (tentative && c > tentative.tOld) hasOverlap = true;
      return evalDelayedDerivative(c, t0, tNodes, interps, evalHistDeriv, tentative);
    });

    return { ydel, ypdel, hasOverlap };
  };

  let t = t0;
  let y = yNodes[0].slice();
  const initArgs = evalNeutralArgs(t0, y);
  let fCurr = toVec(ddefun(t0, y.slice(), initArgs.ydel, initArgs.ypdel), 'ddefun');
  const ypNodes: number[][] = [fCurr.slice()];
  let nfev = 1;
  if (!fCurr.every(Number.isFinite)) {
    throw new RangeError(`ddensd: initial derivative is not finite at t0=${t0}`);
  }
  if (options.evaluationMonitor) {
    options.evaluationMonitor(t0, y.slice(), { step: 0, stage: 'init' });
  }

  // Propagate constant-lag discontinuities automatically when lags are constant numbers
  const autoJumps: number[] = [...(options.jumps ?? [])];
  const constantLags: number[] = [];
  if (typeof dely === 'number' && dely > 0) constantLags.push(dely);
  else if (Array.isArray(dely)) constantLags.push(...dely.filter((v) => v > 0));
  if (typeof delyp === 'number' && delyp > 0) constantLags.push(delyp);
  else if (Array.isArray(delyp)) constantLags.push(...delyp.filter((v) => v > 0));

  // Add integer multiples t0 + m * lag inside (t0, tf) (derivative jump propagates in neutral DDEs!)
  for (const lag of constantLags) {
    for (let m = 1; m <= 50; m++) {
      const jt = t0 + m * lag;
      if (jt >= tf) break;
      autoJumps.push(jt);
    }
  }
  const jumps = Array.from(
    new Set(autoJumps.filter((v) => Number.isFinite(v) && v > t0 && v < tf))
  ).sort((a, b) => a - b);
  let jumpIdx = 0;

  let h =
    options.firstStep !== undefined
      ? Math.min(Math.abs(options.firstStep), tf - t0, maxStep)
      : Math.min((tf - t0) * 0.05, maxStep, 0.05);
  if (h <= 0) h = tf - t0;

  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;

  while (t < tf && nsteps < maxIter) {
    attempts++;
    const minStep = Math.max(minStepOpt, 10 * Number.EPSILON * Math.max(Math.abs(t), Math.abs(tf)));
    while (jumpIdx < jumps.length && jumps[jumpIdx] <= t) jumpIdx++;
    const nextStop = jumpIdx < jumps.length ? Math.min(tf, jumps[jumpIdx]) : tf;

    if (h > maxStep) h = maxStep;
    if (h < minStep) h = minStep;
    if (t + h > nextStop) h = nextStop - t;
    if (h === 0 || t + h === t) {
      throw new Error(`ddensd: step size underflow at t=${t} (h=${h}).`);
    }

    const tNew = t + h;
    let yPredEnd = y.map((yi, i) => yi + h * fCurr[i]);
    let tentative: StepInterpolant = makeHermiteInterpolant(t, tNew, y, yPredEnd, fCurr, fCurr);

    let yNew = yPredEnd;
    let fNew = fCurr;
    let errVec = new Array<number>(n).fill(0);
    let finite = true;

    for (let corr = 0; corr < 8; corr++) {
      let stepOverlap = false;
      const k1 = fCurr;
      const y2 = y.map((yi, i) => yi + 0.5 * h * k1[i]);
      const a2 = evalNeutralArgs(t + 0.5 * h, y2, tentative);
      if (a2.hasOverlap) stepOverlap = true;
      const k2 = toVec(ddefun(t + 0.5 * h, y2, a2.ydel, a2.ypdel), 'ddefun');

      const y3 = y.map((yi, i) => yi + 0.75 * h * k2[i]);
      const a3 = evalNeutralArgs(t + 0.75 * h, y3, tentative);
      if (a3.hasOverlap) stepOverlap = true;
      const k3 = toVec(ddefun(t + 0.75 * h, y3, a3.ydel, a3.ypdel), 'ddefun');

      const yCand = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        yCand[i] = y[i] + h * ((2 / 9) * k1[i] + (1 / 3) * k2[i] + (4 / 9) * k3[i]);
      }
      const a4 = evalNeutralArgs(tNew, yCand, tentative);
      if (a4.hasOverlap) stepOverlap = true;
      const k4 = toVec(ddefun(tNew, yCand, a4.ydel, a4.ypdel), 'ddefun');
      nfev += 3;

      finite = yCand.every(Number.isFinite) && k4.every(Number.isFinite);
      if (!finite) break;

      for (let i = 0; i < n; i++) {
        errVec[i] =
          h *
          ((2 / 9 - 7 / 24) * k1[i] +
            (1 / 3 - 1 / 4) * k2[i] +
            (4 / 9 - 1 / 3) * k3[i] -
            (1 / 8) * k4[i]);
      }

      const prevEnd = yNew;
      yNew = yCand;
      fNew = k4;
      tentative = makeHermiteInterpolant(t, tNew, y, yNew, fCurr, fNew);

      if (!stepOverlap) break;
      const sc = yNew.map((v, i) => atol[i] + Math.max(Math.abs(y[i]), Math.abs(v)) * rtol);
      const diff = yNew.map((v, i) => v - prevEnd[i]);
      if (corr > 0 && wrmsNorm(diff, sc) <= 0.1) break;
    }

    const scale = yNew.map((v, i) => atol[i] + Math.max(Math.abs(y[i]), Math.abs(v)) * rtol);
    const errNorm = finite ? wrmsNorm(errVec, scale) : Infinity;

    if (errNorm <= 1) {
      interps.push(makeHermiteInterpolant(t, tNew, y, yNew, fCurr, fNew));
      t = tNew;
      y = yNew;
      // Re-evaluate fCurr at the right limit of a jump point so derivative jump is exact!
      if (
        jumpIdx < jumps.length &&
        Math.abs(t - jumps[jumpIdx]) <= 1e-13 * Math.max(1, Math.abs(t))
      ) {
        const rightArgs = evalNeutralArgs(t, y);
        fCurr = toVec(ddefun(t, y.slice(), rightArgs.ydel, rightArgs.ypdel), 'ddefun');
        nfev += 1;
      } else {
        fCurr = fNew;
      }
      tNodes.push(t);
      yNodes.push(y.slice());
      ypNodes.push(fCurr.slice());
      nsteps++;
      if (options.evaluationMonitor) {
        options.evaluationMonitor(t, y.slice(), { step: nsteps, stage: 'accept' });
      }
      const factor =
        errNorm === 0 ? 4 : Math.min(4, Math.max(0.2, 0.9 * Math.pow(errNorm, -1 / 3)));
      h *= factor;
    } else {
      nrejected++;
      const factor = Number.isFinite(errNorm)
        ? Math.max(0.2, 0.9 * Math.pow(errNorm, -1 / 3))
        : 0.25;
      h *= Math.min(0.8, factor);
    }

    if (attempts >= attemptCap && t < tf) {
      throw odeMaxStepsError({
        method: 'ddensd',
        maxIter,
        acceptedSteps: nsteps,
        attempts,
        tStart: t0,
        tCurrent: t,
        tFinal: tf,
        lastStepMag: h,
        fastestDecayRate: 0,
      });
    }
  }

  if (t < tf) {
    throw odeMaxStepsError({
      method: 'ddensd',
      maxIter,
      acceptedSteps: nsteps,
      attempts,
      tStart: t0,
      tCurrent: t,
      tFinal: tf,
      lastStepMag: h,
      fastestDecayRate: 0,
    });
  }

  let tOut = tNodes;
  let yOut = yNodes;
  let ypOut = ypNodes;
  let finalInterps = interps;
  let tEvents: number[][] | undefined;
  let yEvents: number[][][] | undefined;

  if (options.events !== undefined) {
    const evs = normalizeOdeEvents(options.events);
    const evRes = scanInterpolantEvents(finalInterps, t0, yNodes[0], evs, 1);
    tEvents = evRes.tEvents;
    yEvents = evRes.yEvents;
    if (evRes.trunc) {
      const keep = evRes.trunc.stepIndex + 1;
      tOut = [...tOut.slice(0, keep), evRes.trunc.tStar];
      yOut = [...yOut.slice(0, keep), evRes.trunc.yStar];
      ypOut = [
        ...ypOut.slice(0, keep),
        finalInterps[evRes.trunc.stepIndex].evalDerivative(evRes.trunc.tStar),
      ];
      finalInterps = finalInterps.slice(0, keep);
    }
  }

  const sol = new IvpSolution(tOut, finalInterps, yNodes[0]);
  if (options.tEval !== undefined) {
    const tEval = validateTEval('ddensd', options.tEval, t0, tf);
    const tMaxCovered = tOut[tOut.length - 1];
    const filtered = tEval.filter((tv) => tv <= tMaxCovered);
    tOut = filtered;
    yOut = sol.evalMany(filtered);
    ypOut = filtered.map((tv) => sol.evalDerivative(tv));
  }

  const out: DdeAdvancedSolution = {
    t: tOut,
    y: yOut,
    yp: ypOut,
    sol,
    yInterp: (tq: number) => sol.eval(tq),
    stats: { nfev, njev: 0, nlu: 0, nsteps, nrejected },
  };
  if (tEvents !== undefined) {
    out.tEvents = tEvents;
    out.yEvents = yEvents;
  }
  return out;
}
