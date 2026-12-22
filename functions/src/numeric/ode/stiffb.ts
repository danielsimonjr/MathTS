/**
 * Stiff Bulirsch–Stoer ODE solver (Bader & Deuflhard 1983 semi-implicit midpoint rule with
 * polynomial Richardson extrapolation in `h²`), matching PTC Mathcad `Stiffb` and Hairer & Wanner
 * *Solving Ordinary Differential Equations II*, Section IV.9.
 *
 * For a macro-step `H` and even step-count sequence `n_k ∈ {2, 6, 10, 14, 22, 34, 50, 70}`
 * (`h = H / n_k`, `n_k ≡ 2 (mod 4)`), each sub-integration solves `(I − h J)` once via
 * `_factorSolver` and advances the semi-implicit midpoint recurrence with the Bader–Deuflhard
 * smoothing end-step and non-autonomous `h² ∂f/∂t` first-step term. Polynomial extrapolation in
 * `h²` eliminates `O(h²), O(h⁴), ...` error terms while retaining L-stability on stiff modes.
 *
 * @packageDocumentation
 */

import { odeRmsNorm } from './rms-norm.js';
import { odeAcceptedBudget, odeMaxAttempts, odeMaxStepsError } from './step-limit.js';
import { _resolveStepMonitor } from './ode-options.js';
import {
  _allFinite,
  _fAccepted,
  _fArr,
  _factorSolver,
  _fdTimeDerivative,
  _jacobianAt,
  _underflowError,
} from './stiff.js';
import type { ForcingFunction, ODEOptions } from './types.js';

/** Bader–Deuflhard even step-number sequence (`n_k ≡ 2 (mod 4)` for pure `h²` expansion). */
const BADER_DEUF_NSEQ = [2, 6, 10, 14, 22, 34, 50, 70] as const;
const MAX_K = BADER_DEUF_NSEQ.length;

/**
 * Execute one Bader–Deuflhard semi-implicit midpoint rule sweep of `m` substeps across macro-step
 * `H` from `(t0, y0)`, reusing the frozen Jacobian `J` and time derivative `ft = ∂f/∂t`.
 *
 * @param f - ODE forcing function
 * @param t0 - Start time of the macro-step
 * @param y0 - State at `t0`
 * @param F0 - Derivative `f(t0, y0)`
 * @param J - Jacobian `∂f/∂y` at `(t0, y0)`
 * @param ft - Time derivative `∂f/∂t` at `(t0, y0)`
 * @param H - Signed macro-step length
 * @param m - Even substep count (`m >= 2`)
 * @returns Smoothed state approximation at `t0 + H`
 */
function semiImplicitMidpoint(
  f: ForcingFunction,
  t0: number,
  y0: number[],
  F0: number[],
  J: number[][],
  ft: number[],
  H: number,
  m: number
): number[] {
  const n = y0.length;
  const h = H / m;
  const h2 = h * h;
  const E: number[][] = J.map((row, i) => row.map((v, j) => (i === j ? 1 : 0) - h * v));
  const solveE = _factorSolver(E, n);

  // First step: (I - h J) delta_0 = h f(t0, y0) + h^2 f_t
  const rhs0 = new Array<number>(n);
  for (let i = 0; i < n; i++) rhs0[i] = h * F0[i] + h2 * ft[i];
  let delta = solveE(rhs0);
  const y = new Array<number>(n);
  for (let i = 0; i < n; i++) y[i] = y0[i] + delta[i];
  if (!_allFinite(y)) return y;

  // Interior steps k = 1 .. m - 1:
  // z_k = (I - h J)^{-1} (h f(t0 + k h, y_k) - delta_{k-1})
  // delta_k = delta_{k-1} + 2 z_k,  y_{k+1} = y_k + delta_k
  const rhs = new Array<number>(n);
  for (let k = 1; k < m; k++) {
    const fk = _fArr(f, t0 + k * h, y);
    if (!_allFinite(fk)) return new Array<number>(n).fill(NaN);
    for (let i = 0; i < n; i++) rhs[i] = h * fk[i] - delta[i];
    const z = solveE(rhs);
    for (let i = 0; i < n; i++) {
      delta[i] += 2 * z[i];
      y[i] += delta[i];
    }
    if (!_allFinite(y)) return y;
  }

  // Final smoothing step k = m:
  // delta_m = (I - h J)^{-1} (h f(t0 + H, y_m) - delta_{m-1}),  yBar = y_m + delta_m
  const fm = _fArr(f, t0 + H, y);
  if (!_allFinite(fm)) return new Array<number>(n).fill(NaN);
  for (let i = 0; i < n; i++) rhs[i] = h * fm[i] - delta[i];
  const dLast = solveE(rhs);
  for (let i = 0; i < n; i++) y[i] += dLast[i];
  return y;
}

/**
 * Adaptive Stiff Bulirsch–Stoer ODE solver (Bader–Deuflhard semi-implicit midpoint rule with
 * polynomial extrapolation in `h²`), matching Mathcad `Stiffb` and `solveODE(..., { method: 'Stiffb' })`.
 *
 * Plain-number state only. Honours `tol`, `firstStep`, `minStep`, `maxStep`, `maxIter`, `jac`,
 * and `stepMonitor` / `StepMonitor`.
 *
 * @param f - Forcing function `f(t, y)`
 * @param tspan - Two-element numeric interval `[t0, tf]`
 * @param y0raw - Initial state vector (plain numbers)
 * @param options - Optional {@link ODEOptions}
 * @returns An object `{ t, y }` of accepted times and state vectors
 */
export function stiffbSolve(
  f: ForcingFunction,
  tspan: unknown[],
  y0raw: unknown[],
  options: ODEOptions = {}
): { t: number[]; y: number[][] } {
  const t0 = tspan[0];
  const tf = tspan[1];
  if (typeof t0 !== 'number' || typeof tf !== 'number') {
    throw new Error('The "Stiffb" stiff method requires numeric tspan');
  }
  const y0: number[] = [];
  for (let i = 0; i < y0raw.length; i++) {
    const v = y0raw[i];
    if (typeof v !== 'number') {
      throw new Error('The "Stiffb" stiff method requires plain-number state (y0)');
    }
    y0.push(v);
  }
  const n = y0.length;
  const dir = tf >= t0 ? 1 : -1;
  const rtol = options.tol ?? 1e-4;
  const atol = rtol * 1e-3;
  const maxIter = odeAcceptedBudget(options.maxIter);
  const attemptCap = odeMaxAttempts(maxIter);
  const span = Math.abs(tf - t0);
  const minStep = typeof options.minStep === 'number' ? options.minStep : undefined;
  const maxStep = typeof options.maxStep === 'number' ? options.maxStep : undefined;
  const onStep = _resolveStepMonitor(options);

  let t = t0;
  let y = y0.slice();
  let H: number;
  if (typeof options.firstStep === 'number') {
    H = dir * Math.abs(options.firstStep);
  } else {
    const f0 = _fAccepted('Stiffb', f, t, y);
    const d0 = odeRmsNorm(y);
    const d1 = odeRmsNorm(f0);
    H = dir * Math.min(d0 < 1e-5 || d1 < 1e-5 ? 1e-4 : 0.05 * (d0 / d1), span);
  }
  if (maxStep !== undefined && Math.abs(H) > maxStep) H = dir * maxStep;
  if (minStep !== undefined && Math.abs(H) < minStep) H = dir * minStep;

  const tOut: number[] = [t];
  const yOut: number[][] = [y.slice()];
  let acceptedSteps = 0;
  let attempts = 0;
  let kTarget = 4;

  while ((dir > 0 ? t < tf : t > tf) && acceptedSteps < maxIter) {
    const F0 = _fAccepted('Stiffb', f, t, y);
    const J = _jacobianAt(f, t, y, F0, options);
    const ft = _fdTimeDerivative(f, t, y, F0);

    let accepted = false;
    while (!accepted) {
      attempts++;
      if (Math.abs(H) > Math.abs(tf - t)) H = tf - t;
      if (t + H === t) throw _underflowError('Stiffb', t, H);

      // Build Richardson extrapolation tableau T[k][j] in h^2 = (H / n_k)^2
      const tableau: number[][][] = [];
      let bestY: number[] | null = null;
      let errNorm = Infinity;
      let kConv = 0;
      let nonFiniteEncountered = false;

      for (let k = 0; k < MAX_K; k++) {
        const yRaw = semiImplicitMidpoint(f, t, y, F0, J, ft, H, BADER_DEUF_NSEQ[k]);
        if (!_allFinite(yRaw)) {
          nonFiniteEncountered = true;
          break;
        }
        const row: number[][] = [yRaw];
        for (let j = 1; j <= k; j++) {
          const ratio = BADER_DEUF_NSEQ[k] / BADER_DEUF_NSEQ[k - j];
          const denom = ratio * ratio - 1;
          const prevLeft = row[j - 1];
          const prevUp = tableau[k - 1][j - 1];
          const extrap = new Array<number>(n);
          for (let i = 0; i < n; i++) {
            extrap[i] = prevLeft[i] + (prevLeft[i] - prevUp[i]) / denom;
          }
          row.push(extrap);
        }
        tableau.push(row);

        if (k >= 1) {
          const curr = row[k];
          const prev = row[k - 1];
          let sumSq = 0;
          for (let i = 0; i < n; i++) {
            const sc = atol + rtol * Math.max(Math.abs(y[i]), Math.abs(curr[i]));
            const diff = (curr[i] - prev[i]) / sc;
            sumSq += diff * diff;
          }
          errNorm = Math.sqrt(sumSq / n);
          if (Number.isFinite(errNorm) && _allFinite(curr) && errNorm <= 1) {
            bestY = curr;
            kConv = k;
            accepted = true;
            break;
          }
        }
      }

      if (accepted && bestY !== null) {
        t += H;
        y = bestY;
        tOut.push(t);
        yOut.push(y.slice());
        acceptedSteps++;
        onStep?.(t, y.slice(), acceptedSteps);

        // Adaptive step size & order selection (Hairer & Wanner IV.9)
        const safeErr = Math.max(errNorm, 1e-12);
        const order = 2 * kConv + 1;
        let factor = 0.85 * Math.pow(0.65 / safeErr, 1 / order);
        if (kConv <= kTarget) {
          factor = Math.min(4, Math.max(0.5, factor));
        } else {
          factor = Math.min(2, Math.max(0.5, factor));
        }
        kTarget = Math.min(MAX_K - 2, Math.max(2, kConv + (factor > 1.2 ? 0 : 1)));
        H *= factor;
        if (maxStep !== undefined && Math.abs(H) > maxStep) H = dir * maxStep;
        if (minStep !== undefined && Math.abs(H) < minStep) H = dir * minStep;
      } else {
        if (nonFiniteEncountered && minStep !== undefined && Math.abs(H) <= minStep) {
          throw _underflowError('Stiffb', t, H);
        }
        if (Math.abs(H) <= 1e-14 * Math.max(1, Math.abs(t))) {
          throw _underflowError('Stiffb', t, H, errNorm);
        }
        // Shrink macro-step and retry
        const shrink = nonFiniteEncountered
          ? 0.25
          : Math.max(0.1, Math.min(0.5, 0.7 * Math.pow(Math.max(errNorm, 1.5), -1 / 5)));
        H *= shrink;
        if (minStep !== undefined && Math.abs(H) < minStep) {
          throw _underflowError('Stiffb', t, H, errNorm);
        }
        if (attempts >= attemptCap) {
          throw odeMaxStepsError({
            method: 'Stiffb',
            maxIter,
            acceptedSteps,
            attempts,
            tStart: t0,
            tCurrent: t,
            tFinal: tf,
            lastStepMag: Math.abs(H),
          });
        }
      }
    }
  }

  if ((dir > 0 ? t < tf : t > tf) && acceptedSteps >= maxIter) {
    throw odeMaxStepsError({
      method: 'Stiffb',
      maxIter,
      acceptedSteps,
      attempts,
      tStart: t0,
      tCurrent: t,
      tFinal: tf,
      lastStepMag: Math.abs(H),
    });
  }

  return { t: tOut, y: yOut };
}
