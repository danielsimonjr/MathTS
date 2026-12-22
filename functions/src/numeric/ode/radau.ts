import { odeAcceptedBudget, odeMaxAttempts, odeMaxStepsError } from './step-limit.js';
import {
  _factorSolver,
  _fAccepted,
  _fArr,
  _jacobianAt,
  _minStep,
  _newtonTol,
  _rms,
  _selectInitialStep,
  _underflowError,
} from './stiff.js';
import { _resolveStepMonitor } from './ode-options.js';
import type { ForcingFunction, ODEOptions } from './types.js';

// ---------------------------------------------------------------------------------------------
// Radau IIA — 3-stage, order-5, L-stable implicit Runge-Kutta (scipy's `method='Radau'`). scipy
// diagonalises the 3×3 tableau `A` into one real + one complex eigenvalue and solves an n×n real
// and an n×n complex system per Newton step; we instead solve the full real 3n×3n collocation
// system by simplified Newton (real arithmetic throughout — the matrix package's dense LU is real).
// The error estimate reproduces scipy's exactly: `(MU_REAL/h·I − J)⁻¹ (f + Eᵀ·Z/h)`.
// ---------------------------------------------------------------------------------------------

const RADAU_NEWTON_MAXITER = 6;
const RADAU_MIN_FACTOR = 0.2;
const RADAU_MAX_FACTOR = 10;
const _S6 = Math.sqrt(6);
// Butcher tableau A (rows sum to C; last row is stiffly-accurate b), nodes C, error weights E.
const RADAU_A = [
  [(88 - 7 * _S6) / 360, (296 - 169 * _S6) / 1800, (-2 + 3 * _S6) / 225],
  [(296 + 169 * _S6) / 1800, (88 + 7 * _S6) / 360, (-2 - 3 * _S6) / 225],
  [(16 - _S6) / 36, (16 + _S6) / 36, 1 / 9],
];
const RADAU_C = [(4 - _S6) / 10, (4 + _S6) / 10, 1];
const RADAU_E = [(-13 - 7 * _S6) / 3, (-13 + 7 * _S6) / 3, -1 / 3];
const RADAU_MU_REAL = 3 + Math.pow(3, 2 / 3) - Math.pow(3, 1 / 3);

/** Hairer & Wanner IV.8 step-size predictor (scipy's `predict_factor`). */
function _radauPredictFactor(
  hAbs: number,
  hAbsOld: number | null,
  errNorm: number,
  errNormOld: number | null
): number {
  const mult =
    errNormOld === null || hAbsOld === null || errNorm === 0
      ? 1
      : (hAbs / hAbsOld) * Math.pow(errNormOld / errNorm, 0.25);
  return Math.min(1, mult) * Math.pow(errNorm, -0.25);
}

/**
 * Simplified-Newton solve of the 3-stage Radau IIA collocation system for the stage increments
 * `Z` (so `Y_i = y + Z_i`), with the Jacobian `J` frozen at `(t, y)`. The 3n×3n Newton matrix
 * `Mᵢₖ = δᵢₖ I − h·Aᵢₖ·J` is factored once and reused across iterations.
 */
function _radauNewton(
  f: ForcingFunction,
  t: number,
  y: number[],
  h: number,
  J: number[][],
  scale: number[],
  tol: number
): { converged: boolean; nIter: number; Z: number[][]; rate: number } {
  const n = y.length;
  const Z = [
    new Array<number>(n).fill(0),
    new Array<number>(n).fill(0),
    new Array<number>(n).fill(0),
  ];
  // Big[3n×3n]: block (i,k) = δᵢₖ·I − h·A[i][k]·J
  const big: number[][] = Array.from({ length: 3 * n }, () => new Array<number>(3 * n).fill(0));
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 3; k++) {
      const a = h * RADAU_A[i][k];
      for (let r = 0; r < n; r++) {
        for (let col = 0; col < n; col++) {
          big[i * n + r][k * n + col] = (i === k && r === col ? 1 : 0) - a * J[r][col];
        }
      }
    }
  }
  const solveBig = _factorSolver(big, 3 * n);

  let dWNormOld: number | null = null;
  let rate = 0;
  let converged = false;
  let k = 0;
  for (; k < RADAU_NEWTON_MAXITER; k++) {
    const F = [
      _fArr(
        f,
        t + RADAU_C[0] * h,
        y.map((yi, r) => yi + Z[0][r])
      ),
      _fArr(
        f,
        t + RADAU_C[1] * h,
        y.map((yi, r) => yi + Z[1][r])
      ),
      _fArr(
        f,
        t + RADAU_C[2] * h,
        y.map((yi, r) => yi + Z[2][r])
      ),
    ];
    if (!F.every((row) => row.every((v) => Number.isFinite(v)))) break;

    // rhs = −G,  Gᵢ = Zᵢ − h·Σⱼ Aᵢⱼ·Fⱼ
    const rhs = new Array<number>(3 * n).fill(0);
    for (let i = 0; i < 3; i++) {
      for (let r = 0; r < n; r++) {
        let acc = Z[i][r];
        for (let j = 0; j < 3; j++) acc -= h * RADAU_A[i][j] * F[j][r];
        rhs[i * n + r] = -acc;
      }
    }
    const dZ = solveBig(rhs);
    let sq = 0;
    for (let i = 0; i < 3; i++) for (let r = 0; r < n; r++) sq += (dZ[i * n + r] / scale[r]) ** 2;
    const dWNorm = Math.sqrt(sq / (3 * n));
    if (dWNormOld !== null) rate = dWNorm / dWNormOld;

    if (
      dWNormOld !== null &&
      (rate >= 1 || (Math.pow(rate, RADAU_NEWTON_MAXITER - k) / (1 - rate)) * dWNorm > tol)
    ) {
      break;
    }
    for (let i = 0; i < 3; i++) for (let r = 0; r < n; r++) Z[i][r] += dZ[i * n + r];
    if (dWNorm === 0 || (dWNormOld !== null && (rate / (1 - rate)) * dWNorm < tol)) {
      converged = true;
      k++;
      break;
    }
    dWNormOld = dWNorm;
  }
  return { converged, nIter: k, Z, rate };
}

/**
 * Radau IIA (order-5, L-stable) stiff solver — scipy's `method='Radau'`. Simplified-Newton on the
 * real 3n×3n collocation system per step (Jacobian analytic via `options.jac` or finite-differenced,
 * reused across the step's Newton iterations), third-order embedded error estimate for adaptive
 * stepping. Plain-number state only.
 *
 * Module-level for the same reason as `rosenbrockSolve`/`rodasSolve`/`bdfSolve`.
 */
export function radauSolve(
  f: ForcingFunction,
  tspan: unknown[],
  y0raw: unknown[],
  options: ODEOptions = {}
): { t: number[]; y: number[][] } {
  const t0 = tspan[0] as number;
  const tf = tspan[1] as number;
  if (!(typeof t0 === 'number' && typeof tf === 'number')) {
    throw new Error('The "Radau" stiff method requires numeric tspan');
  }
  if (!(y0raw as unknown[]).every((v) => typeof v === 'number')) {
    throw new Error('The "Radau" stiff method requires plain-number state (y0)');
  }
  const y0 = y0raw as number[];
  const n = y0.length;
  const dir = tf >= t0 ? 1 : -1;
  const rtol = options.tol ? (options.tol as number) : 1e-4;
  const atol = rtol * 1e-3;
  const maxIter = odeAcceptedBudget(options.maxIter as number | undefined);
  const maxStep = (options.maxStep as number | undefined) ?? Infinity;
  const newtonTol = _newtonTol(rtol);

  let t = t0;
  let y = y0.slice();
  let hAbs = options.firstStep
    ? Math.abs(options.firstStep as number)
    : _selectInitialStep(f, t0, y0, tf, maxStep, _fAccepted('Radau', f, t, y), dir, 3, rtol, atol);
  let hAbsOld: number | null = null;
  let errNormOld: number | null = null;

  const tOut: number[] = [t];
  const yOut: number[][] = [y.slice()];
  const onStep = _resolveStepMonitor(options);
  let acceptedSteps = 0;
  let attempts = 0;
  const attemptCap = odeMaxAttempts(maxIter);

  while ((dir > 0 ? t < tf : t > tf) && acceptedSteps < maxIter) {
    attempts++;
    const minStep = _minStep(t);
    let hEntry: number;
    if (hAbs > maxStep) {
      hEntry = maxStep;
      hAbs = maxStep;
      hAbsOld = null;
      errNormOld = null;
    } else if (hAbs < minStep) {
      hEntry = minStep;
      hAbs = minStep;
      hAbsOld = null;
      errNormOld = null;
    } else {
      hEntry = hAbs;
    }

    const f0 = _fAccepted('Radau', f, t, y);
    const J = _jacobianAt(f, t, y, f0, options);

    let stepAccepted = false;
    let rejected = false;
    let yNew: number[] = y;
    let errNorm = 0;
    let nIter = 1;
    let tNew = t;

    while (!stepAccepted) {
      if (!(hAbs >= minStep)) throw _underflowError('Radau', t, hAbs);
      let h = hAbs * dir;
      tNew = t + h;
      if (dir * (tNew - tf) > 0) tNew = tf;
      h = tNew - t;
      hAbs = Math.abs(h);

      const scale = y.map((yi) => atol + Math.abs(yi) * rtol);
      const res = _radauNewton(f, t, y, h, J, scale, newtonTol);
      if (!res.converged) {
        hAbs *= 0.5;
        continue;
      }
      nIter = res.nIter;
      const Z = res.Z;
      yNew = y.map((yi, r) => yi + Z[2][r]);
      // error = (MU_REAL/h·I − J)⁻¹ (f0 + Eᵀ·Z / h)
      const ze = new Array<number>(n).fill(0);
      for (let r = 0; r < n; r++) {
        ze[r] = f0[r] + (RADAU_E[0] * Z[0][r] + RADAU_E[1] * Z[1][r] + RADAU_E[2] * Z[2][r]) / h;
      }
      const Merr = J.map((rowv, i) => rowv.map((v, j) => (i === j ? RADAU_MU_REAL / h : 0) - v));
      const solveErr = _factorSolver(Merr, n);
      let error = solveErr(ze);
      const escale = y.map((yi, r) => atol + Math.max(Math.abs(yi), Math.abs(yNew[r])) * rtol);
      errNorm = _rms(error.map((v, r) => v / escale[r]));
      const safety = (0.9 * (2 * RADAU_NEWTON_MAXITER + 1)) / (2 * RADAU_NEWTON_MAXITER + nIter);

      if (!Number.isFinite(errNorm)) errNorm = Infinity;
      else if (rejected && errNorm > 1) {
        const yErr = y.map((yi, r) => yi + error[r]);
        const fErr = _fArr(f, t, yErr);
        const refined = solveErr(fErr.map((v, r) => v + ze[r] - f0[r]));
        const refinedNorm = _rms(refined.map((v, r) => v / escale[r]));
        if (Number.isFinite(refinedNorm)) {
          error = refined;
          errNorm = refinedNorm;
        }
      }

      if (errNorm > 1) {
        const factor = _radauPredictFactor(hAbs, hAbsOld, errNorm, errNormOld);
        hAbs *= Math.max(RADAU_MIN_FACTOR, safety * factor);
        rejected = true;
      } else {
        stepAccepted = true;
      }
    }

    const safety = (0.9 * (2 * RADAU_NEWTON_MAXITER + 1)) / (2 * RADAU_NEWTON_MAXITER + nIter);
    let factor = _radauPredictFactor(hAbs, hAbsOld, errNorm, errNormOld);
    factor = Math.min(RADAU_MAX_FACTOR, safety * factor);
    if (factor < 1.2) factor = 1;

    hAbsOld = hEntry;
    errNormOld = errNorm;

    t = tNew;
    y = yNew;
    tOut.push(t);
    yOut.push(y.slice());
    acceptedSteps++;
    onStep?.(t, y.slice(), acceptedSteps);
    hAbs *= factor;

    if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
      throw odeMaxStepsError({
        method: 'Radau',
        maxIter,
        acceptedSteps,
        attempts,
        tStart: t0,
        tCurrent: t,
        tFinal: tf,
        lastStepMag: hAbs,
      });
    }
  }

  if ((dir > 0 ? t < tf : t > tf) && acceptedSteps >= maxIter) {
    throw odeMaxStepsError({
      method: 'Radau',
      maxIter,
      acceptedSteps,
      attempts,
      tStart: t0,
      tCurrent: t,
      tFinal: tf,
      lastStepMag: hAbs,
    });
  }
  return { t: tOut, y: yOut };
}
