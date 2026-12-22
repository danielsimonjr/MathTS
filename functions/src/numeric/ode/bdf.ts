import { matMul as _matMul } from '@danielsimonjr/mathts-matrix';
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
// BDF — variable-order (1–5) variable-step backward differentiation (scipy's default stiff method,
// NDF-enhanced per Shampine & Reichelt "The MATLAB ODE Suite"). Faithful port of scipy's
// `scipy.integrate.BDF`: the difference-array representation `D`, quasi-constant step size via
// `change_D`, modified-formula coefficients `kappa`, and simplified-Newton on `(I − c·J)`.
// ---------------------------------------------------------------------------------------------

const BDF_MAX_ORDER = 5;
const BDF_NEWTON_MAXITER = 4;
const BDF_MIN_FACTOR = 0.2;
const BDF_MAX_FACTOR = 10;

const BDF_KAPPA = [0, -0.185, -1 / 9, -0.0823, -0.0415, 0];
// gamma = [0, cumsum(1/1..1/5)]
const BDF_GAMMA = (() => {
  const g = [0];
  let acc = 0;
  for (let i = 1; i <= BDF_MAX_ORDER; i++) {
    acc += 1 / i;
    g.push(acc);
  }
  return g;
})();
const BDF_ALPHA = BDF_KAPPA.map((k, i) => (1 - k) * BDF_GAMMA[i]);
// error_const = kappa*gamma + 1/arange(1, MAX_ORDER+2)  (length MAX_ORDER+1 = 6)
const BDF_ERROR_CONST = BDF_KAPPA.map((k, i) => k * BDF_GAMMA[i] + 1 / (i + 1));

/**
 * `compute_R(order, factor)` from scipy — the (order+1)×(order+1) matrix (cumulative product down
 * columns) used to rescale the difference array `D` when the step size changes.
 */
function _bdfComputeR(order: number, factor: number): number[][] {
  const M: number[][] = Array.from({ length: order + 1 }, () =>
    new Array<number>(order + 1).fill(0)
  );
  for (let j = 0; j <= order; j++) M[0][j] = 1;
  for (let i = 1; i <= order; i++) {
    for (let j = 1; j <= order; j++) M[i][j] = (i - 1 - factor * j) / i;
  }
  // cumulative product down each column
  for (let j = 0; j <= order; j++) {
    for (let i = 1; i <= order; i++) M[i][j] *= M[i - 1][j];
  }
  return M;
}

/** Rescale the difference array `D[0..order]` in place for a step-size change by `factor`. */
function _bdfChangeD(D: number[][], order: number, factor: number): void {
  const R = _bdfComputeR(order, factor);
  const U = _bdfComputeR(order, 1);
  const RU = _matMul(R, U); // (order+1)×(order+1)
  // newTop[i] = Σ_j RU[j][i] · D[j]   (i.e. RUᵀ · D[:order+1])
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

/**
 * Solve the implicit BDF algebraic system by simplified Newton on `(I − c·J)`, given a pre-factored
 * solver `solveW`. Faithful port of scipy's `solve_bdf_system` (rate-based convergence test).
 */
function _bdfNewton(
  f: ForcingFunction,
  tNew: number,
  yPredict: number[],
  c: number,
  psi: number[],
  solveW: (b: number[]) => number[],
  scale: number[],
  tol: number
): { converged: boolean; nIter: number; y: number[]; d: number[] } {
  const n = yPredict.length;
  const d = new Array<number>(n).fill(0);
  const y = yPredict.slice();
  let dyNormOld: number | null = null;
  let converged = false;
  let k = 0;
  for (; k < BDF_NEWTON_MAXITER; k++) {
    const fv = _fArr(f, tNew, y);
    if (!fv.every((v) => Number.isFinite(v))) break;
    const rhs = fv.map((v, i) => c * v - psi[i] - d[i]);
    const dy = solveW(rhs);
    const dyNorm = _rms(dy.map((v, i) => v / scale[i]));
    const rate = dyNormOld === null ? null : dyNorm / dyNormOld;
    if (
      rate !== null &&
      (rate >= 1 || (Math.pow(rate, BDF_NEWTON_MAXITER - k) / (1 - rate)) * dyNorm > tol)
    ) {
      break;
    }
    for (let i = 0; i < n; i++) {
      y[i] += dy[i];
      d[i] += dy[i];
    }
    if (dyNorm === 0 || (rate !== null && (rate / (1 - rate)) * dyNorm < tol)) {
      converged = true;
      k++;
      break;
    }
    dyNormOld = dyNorm;
  }
  return { converged, nIter: k, y, d };
}

/**
 * BDF variable-order (1–5) variable-step stiff solver — scipy's default `method='BDF'`. Adaptive
 * local-error control drives step size and order (1–5) automatically; Newton iteration on the
 * implicit BDF formula reuses the shared Jacobian machinery and the `(I − c·J)` dense LU solve
 * (`_factorSolver`) the Rosenbrock/RODAS paths use. Plain-number state only.
 *
 * Module-level for the same reason as `rosenbrockSolve`/`rodasSolve`: a pure-numeric engine with no
 * factory-scope dependency, routed from `createSolveODE`'s `BDF` method branch.
 */
export function bdfSolve(
  f: ForcingFunction,
  tspan: unknown[],
  y0raw: unknown[],
  options: ODEOptions = {}
): { t: number[]; y: number[][] } {
  const t0 = tspan[0] as number;
  const tf = tspan[1] as number;
  if (!(typeof t0 === 'number' && typeof tf === 'number')) {
    throw new Error('The "BDF" stiff method requires numeric tspan');
  }
  if (!(y0raw as unknown[]).every((v) => typeof v === 'number')) {
    throw new Error('The "BDF" stiff method requires plain-number state (y0)');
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
  const f0 = _fAccepted('BDF', f, t, y);
  let hAbs = options.firstStep
    ? Math.abs(options.firstStep as number)
    : _selectInitialStep(f, t0, y0, tf, maxStep, f0, dir, 1, rtol, atol);

  // Difference array D (MAX_ORDER+3 rows × n); D[0]=y, D[1]=h·f (scaled first difference).
  const D: number[][] = Array.from({ length: BDF_MAX_ORDER + 3 }, () =>
    new Array<number>(n).fill(0)
  );
  D[0] = y.slice();
  D[1] = f0.map((v) => v * hAbs * dir);

  let order = 1;
  let nEqualSteps = 0;

  const tOut: number[] = [t];
  const yOut: number[][] = [y.slice()];
  const onStep = _resolveStepMonitor(options);
  let acceptedSteps = 0;
  let attempts = 0;
  const attemptCap = odeMaxAttempts(maxIter);

  while ((dir > 0 ? t < tf : t > tf) && acceptedSteps < maxIter) {
    attempts++;
    const minStep = _minStep(t);
    if (hAbs > maxStep) {
      _bdfChangeD(D, order, maxStep / hAbs);
      hAbs = maxStep;
      nEqualSteps = 0;
    } else if (hAbs < minStep) {
      _bdfChangeD(D, order, minStep / hAbs);
      hAbs = minStep;
      nEqualSteps = 0;
    }

    // Jacobian is recomputed at the start of each step (analytic `jac` or finite-difference),
    // reused across the accept/reject retries below — simpler and more robust than scipy's lazy-J
    // (which only refreshes on Newton failure); efficiency-only difference, same numerics.
    const F0 = _fAccepted('BDF', f, t, y);
    const J = _jacobianAt(f, t, y, F0, options);

    let stepAccepted = false;
    let yNew: number[];
    let dVec: number[] = new Array<number>(n).fill(0);
    let errorNorm = 0;
    let nIter = 1;
    let scale: number[] = new Array<number>(n).fill(1);

    while (!stepAccepted) {
      if (!(hAbs >= minStep)) throw _underflowError('BDF', t, hAbs);
      let h = hAbs * dir;
      let tNew = t + h;
      if (dir * (tNew - tf) > 0) {
        tNew = tf;
        _bdfChangeD(D, order, Math.abs(tNew - t) / hAbs);
        nEqualSteps = 0;
      }
      h = tNew - t;
      hAbs = Math.abs(h);

      const yPredict = new Array<number>(n).fill(0);
      for (let j = 0; j <= order; j++) for (let k = 0; k < n; k++) yPredict[k] += D[j][k];

      scale = yPredict.map((v) => atol + rtol * Math.abs(v));
      const psi = new Array<number>(n).fill(0);
      for (let k = 0; k < n; k++) {
        let s = 0;
        for (let j = 1; j <= order; j++) s += D[j][k] * BDF_GAMMA[j];
        psi[k] = s / BDF_ALPHA[order];
      }

      const c = h / BDF_ALPHA[order];
      // W = I − c·J, factored once and reused across Newton iterations.
      const W = J.map((rowv, i) => rowv.map((v, j) => (i === j ? 1 : 0) - c * v));
      const solveW = _factorSolver(W, n);
      const res = _bdfNewton(f, tNew, yPredict, c, psi, solveW, scale, newtonTol);

      if (!res.converged) {
        hAbs *= 0.5;
        _bdfChangeD(D, order, 0.5);
        nEqualSteps = 0;
        continue;
      }
      nIter = res.nIter;
      yNew = res.y;
      dVec = res.d;
      const safety = (0.9 * (2 * BDF_NEWTON_MAXITER + 1)) / (2 * BDF_NEWTON_MAXITER + nIter);
      scale = yNew.map((v) => atol + rtol * Math.abs(v));
      errorNorm = _rms(dVec.map((v, i) => (BDF_ERROR_CONST[order] * v) / scale[i]));
      if (!Number.isFinite(errorNorm)) errorNorm = Infinity;
      if (errorNorm > 1) {
        const factor = Math.max(BDF_MIN_FACTOR, safety * Math.pow(errorNorm, -1 / (order + 1)));
        hAbs *= factor;
        _bdfChangeD(D, order, factor);
        nEqualSteps = 0;
      } else {
        stepAccepted = true;
      }

      // Advance time only on acceptance (uses the accepted h implicitly via tNew).
      if (stepAccepted) {
        t = tNew;
        y = yNew;
        tOut.push(t);
        yOut.push(y.slice());
        acceptedSteps++;
        onStep?.(t, y.slice(), acceptedSteps);
      }
    }

    nEqualSteps++;
    const safety = (0.9 * (2 * BDF_NEWTON_MAXITER + 1)) / (2 * BDF_NEWTON_MAXITER + nIter);

    // Update the difference array: D^{order+2} = d − D^{order+1}; D^{order+1} = d; roll down.
    for (let k = 0; k < n; k++) {
      D[order + 2][k] = dVec[k] - D[order + 1][k];
      D[order + 1][k] = dVec[k];
    }
    for (let i = order; i >= 0; i--) for (let k = 0; k < n; k++) D[i][k] += D[i + 1][k];

    // Hold the order/step for order+1 equal steps before reconsidering (quasi-constant stepping).
    if (nEqualSteps < order + 1) continue;

    const errM =
      order > 1
        ? _rms(D[order].map((v, i) => (BDF_ERROR_CONST[order - 1] * v) / scale[i]))
        : Infinity;
    const errP =
      order < BDF_MAX_ORDER
        ? _rms(D[order + 2].map((v, i) => (BDF_ERROR_CONST[order + 1] * v) / scale[i]))
        : Infinity;
    const errNorms = [errM, errorNorm, errP];
    const factors = errNorms.map((e, i) => Math.pow(e, -1 / (order + i)));
    let best = 0;
    for (let i = 1; i < 3; i++) if (factors[i] > factors[best]) best = i;
    order += best - 1;

    const factor = Math.min(BDF_MAX_FACTOR, safety * factors[best]);
    hAbs *= factor;
    _bdfChangeD(D, order, factor);
    nEqualSteps = 0;

    if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
      throw odeMaxStepsError({
        method: 'BDF',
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
      method: 'BDF',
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
