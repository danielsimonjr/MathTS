/**
 * Fully implicit differential-algebraic equation (DAE) solver `ode15i`
 * (`F(t, y, y') = 0`) and consistent initial-condition solver `decic` (#1634).
 *
 * - `decic`: MATLAB-compatible consistent initial condition solver holding user-specified
 *   fixed entries of `y0` and `yp0` constant while solving `F(t0, y0, yp0) = 0` via
 *   damped Gauss-Newton / minimum-norm SVD on the free variables.
 * - `ode15i`: MATLAB-compatible variable-step, variable-order (1–5) BDF integrator for
 *   fully implicit index-1 DAEs `F(t, y, y') = 0` with variable-step Lagrange derivative
 *   discretization, simplified Newton on `dF/dy + alpha_0 * dF/dyp`, adaptive order/step
 *   control, events, `tEval`, and C^1 Hermite dense output (`IvpSolution`).
 *
 * @packageDocumentation
 */

import { DenseMatrix, svd } from '@danielsimonjr/mathts-matrix';
import { odeAcceptedBudget, odeMaxAttempts, odeMaxStepsError } from '../ode/step-limit.js';
import { IvpSolution, makeHermiteInterpolant } from './dense-output.js';
import {
  factorLinearSystem,
  normalizeOdeEvents,
  resolveTolerances,
  scanInterpolantEvents,
  solveOdeLinearSystem,
  validateTEval,
  validateTspan,
  validateY0,
  wrmsNorm,
} from './specs.js';
import type {
  DecicOptions,
  DecicResult,
  Ode15iOptions,
  Ode15iResult,
  StepInterpolant,
} from './types.js';

/** Coerce implicit DAE residual `F(t, y, yp)` to a length-`n` numeric array. */
function evalImplicitResidual(
  odefun: (t: number, y: number[], yp: number[]) => number[] | number,
  t: number,
  y: readonly number[],
  yp: readonly number[],
  n: number
): number[] {
  const r = odefun(t, y.slice(), yp.slice());
  if (typeof r === 'number') {
    if (n !== 1) throw new RangeError(`ode15i/decic: F returned scalar for ${n}-dimensional DAE`);
    return [r];
  }
  if (!Array.isArray(r) || r.length !== n) {
    throw new RangeError(
      `ode15i/decic: F returned length ${Array.isArray(r) ? r.length : 'non-array'}, expected ${n}`
    );
  }
  return r.slice();
}

/** Compute partial Jacobians `(dF/dy, dF/dyp)` analytically or via finite differences. */
function implicitJacobians(
  odefun: (t: number, y: number[], yp: number[]) => number[] | number,
  t: number,
  y: readonly number[],
  yp: readonly number[],
  f0: readonly number[],
  jac?: (t: number, y: number[], yp: number[]) => { dfdy: number[][]; dfdyp: number[][] }
): { dfdy: number[][]; dfdyp: number[][]; nfev: number; njev: number } {
  const n = y.length;
  if (jac) {
    const res = jac(t, y.slice(), yp.slice());
    return { dfdy: res.dfdy, dfdyp: res.dfdyp, nfev: 0, njev: 1 };
  }
  const eps = Math.sqrt(Number.EPSILON);
  const dfdy: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const dfdyp: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));

  const yP = y.slice();
  for (let j = 0; j < n; j++) {
    const h = eps * Math.max(1, Math.abs(y[j]));
    yP[j] = y[j] + h;
    const step = yP[j] - y[j];
    const fp = evalImplicitResidual(odefun, t, yP, yp, n);
    for (let i = 0; i < n; i++) dfdy[i][j] = (fp[i] - f0[i]) / step;
    yP[j] = y[j];
  }

  const ypP = yp.slice();
  for (let j = 0; j < n; j++) {
    const h = eps * Math.max(1, Math.abs(yp[j]));
    ypP[j] = yp[j] + h;
    const step = ypP[j] - yp[j];
    const fp = evalImplicitResidual(odefun, t, y, ypP, n);
    for (let i = 0; i < n; i++) dfdyp[i][j] = (fp[i] - f0[i]) / step;
    ypP[j] = yp[j];
  }

  return { dfdy, dfdyp, nfev: 2 * n, njev: 0 };
}

/** Minimum-norm least-squares solve `A x = b` for general `m x p` matrix via SVD (or LU if square). */
function solveMinNorm(A: readonly (readonly number[])[], b: readonly number[]): number[] | null {
  const m = A.length;
  const p = m > 0 ? A[0].length : 0;
  if (p === 0) return [];
  if (m === p) {
    const direct = solveOdeLinearSystem(A, b);
    if (direct && direct.every(Number.isFinite)) return direct;
  }
  try {
    const { U, S, V } = svd(DenseMatrix.fromArray(A.map((r) => r.slice())));
    const sMax = S.length > 0 ? Math.max(...S) : 0;
    const cutoff = sMax * Math.max(m, p) * 1e-13;
    const uArr = U;
    const vArr = V;
    const k = S.length;
    // utb = U^T b (length k)
    const utb = new Array<number>(k).fill(0);
    for (let j = 0; j < k; j++) {
      let s = 0;
      for (let i = 0; i < m; i++) s += uArr[i][j] * b[i];
      utb[j] = s;
    }
    const x = new Array<number>(p).fill(0);
    for (let j = 0; j < k; j++) {
      if (S[j] <= cutoff) continue;
      const coeff = utb[j] / S[j];
      for (let i = 0; i < p; i++) x[i] += vArr[i][j] * coeff;
    }
    return x.every(Number.isFinite) ? x : null;
  } catch {
    return null;
  }
}

/**
 * MATLAB-compatible consistent initial condition solver `decic` for fully implicit
 * DAEs `F(t0, y0, yp0) = 0`.
 *
 * Holds components marked `1` / `true` in `fixedY0` and `fixedYp0` fixed while solving
 * `F(t0, y0, yp0) = 0` over the free components using damped Gauss-Newton / SVD.
 *
 * @param odefun - Implicit DAE residual `F(t, y, yp) => number[]`.
 * @param t0 - Initial time.
 * @param y0 - Initial guess for state `y(t0)`.
 * @param fixedY0 - Flags (`1`/`true` = fixed, `0`/`false` = free) for each component of `y0`.
 * @param yp0 - Initial guess for derivative `y'(t0)`.
 * @param fixedYp0 - Flags (`1`/`true` = fixed, `0`/`false` = free) for each component of `yp0`.
 * @param options - {@link DecicOptions} (`rtol`, `atol`, `maxIter`, `jac`).
 * @returns {@link DecicResult} containing consistent `{ y0, yp0, residualNorm, converged, iterations }`.
 */
export function decic(
  odefun: (t: number, y: number[], yp: number[]) => number[] | number,
  t0: number,
  y0: number | readonly number[],
  fixedY0: readonly (number | boolean)[],
  yp0: number | readonly number[],
  fixedYp0: readonly (number | boolean)[],
  options: DecicOptions = {}
): DecicResult {
  if (typeof odefun !== 'function') throw new TypeError('decic: odefun must be a function');
  if (typeof t0 !== 'number' || !Number.isFinite(t0)) {
    throw new RangeError('decic: t0 must be a finite number');
  }
  const y = validateY0('decic (y0)', y0);
  const yp = validateY0('decic (yp0)', yp0);
  const n = y.length;
  if (yp.length !== n) {
    throw new RangeError(`decic: yp0 length (${yp.length}) must match y0 length (${n})`);
  }
  if (!Array.isArray(fixedY0) || fixedY0.length !== n) {
    throw new RangeError(`decic: fixedY0 must be an array of length ${n}`);
  }
  if (!Array.isArray(fixedYp0) || fixedYp0.length !== n) {
    throw new RangeError(`decic: fixedYp0 must be an array of length ${n}`);
  }

  const freeY: number[] = [];
  const freeYp: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!fixedY0[i]) freeY.push(i);
    if (!fixedYp0[i]) freeYp.push(i);
  }
  const nFixed = 2 * n - (freeY.length + freeYp.length);
  if (nFixed > n) {
    throw new RangeError(
      `decic: cannot fix more than ${n} components (got ${nFixed} fixed across y0 and yp0)`
    );
  }

  const rtol = options.rtol ?? 1e-6;
  const atol = options.atol ?? 1e-9;
  const maxIter = options.maxIter ?? 50;

  let res = evalImplicitResidual(odefun, t0, y, yp, n);
  let resNorm = Math.max(...res.map(Math.abs));
  const tolThreshold = Math.max(atol, rtol * 1e-3);
  if (resNorm <= tolThreshold) {
    return { y0: y, yp0: yp, residualNorm: resNorm, converged: true, iterations: 0 };
  }

  let converged = false;
  let iter = 0;
  const nFree = freeY.length + freeYp.length;

  while (iter < maxIter) {
    iter++;
    const { dfdy, dfdyp } = implicitJacobians(odefun, t0, y, yp, res, options.jac);
    // Assemble n x nFree reduced Jacobian over free variables
    const Jfree: number[][] = Array.from({ length: n }, () => new Array<number>(nFree));
    for (let i = 0; i < n; i++) {
      let col = 0;
      for (const j of freeY) Jfree[i][col++] = dfdy[i][j];
      for (const j of freeYp) Jfree[i][col++] = dfdyp[i][j];
    }

    const delta = solveMinNorm(
      Jfree,
      res.map((v) => -v)
    );
    if (!delta || !delta.every(Number.isFinite)) break;

    // Backtracking line search on residual norm
    let alpha = 1.0;
    let improved = false;
    for (let ls = 0; ls < 12; ls++) {
      const yT = y.slice();
      const ypT = yp.slice();
      let col = 0;
      for (const j of freeY) yT[j] += alpha * delta[col++];
      for (const j of freeYp) ypT[j] += alpha * delta[col++];
      const resT = evalImplicitResidual(odefun, t0, yT, ypT, n);
      const normT = Math.max(...resT.map(Math.abs));
      if (Number.isFinite(normT) && normT < resNorm) {
        for (let i = 0; i < n; i++) {
          y[i] = yT[i];
          yp[i] = ypT[i];
        }
        res = resT;
        resNorm = normT;
        improved = true;
        break;
      }
      alpha *= 0.5;
    }

    if (!improved) {
      let col = 0;
      for (const j of freeY) y[j] += alpha * delta[col++];
      for (const j of freeYp) yp[j] += alpha * delta[col++];
      res = evalImplicitResidual(odefun, t0, y, yp, n);
      resNorm = Math.max(...res.map(Math.abs));
    }

    if (resNorm <= tolThreshold) {
      converged = true;
      break;
    }
  }

  return {
    y0: y,
    yp0: yp,
    residualNorm: resNorm,
    converged,
    iterations: iter,
  };
}

/**
 * Compute variable-step Lagrange BDF derivative weights `c[0..k]` at `nodes[0] = tNew`
 * over `nodes = [tNew, t_n, ..., t_{n-k+1}]` so `y'(tNew) = sum_{j=0}^k c[j] * y(nodes[j])`.
 */
function variableStepBdfCoeffs(nodes: readonly number[]): number[] {
  const m = nodes.length;
  const c = new Array<number>(m).fill(0);
  const tNew = nodes[0];
  let c0 = 0;
  for (let j = 1; j < m; j++) {
    c0 += 1 / (tNew - nodes[j]);
  }
  c[0] = c0;
  for (let j = 1; j < m; j++) {
    let num = 1;
    let den = nodes[j] - tNew;
    for (let r = 1; r < m; r++) {
      if (r === j) continue;
      num *= tNew - nodes[r];
      den *= nodes[j] - nodes[r];
    }
    c[j] = num / den;
  }
  return c;
}

/** Evaluate Lagrange polynomial passing through `(nodes[j], values[j])` at query point `tQuery`. */
function lagrangePredict(
  nodes: readonly number[],
  values: readonly (readonly number[])[],
  tQuery: number
): number[] {
  const m = nodes.length;
  const n = values[0].length;
  const out = new Array<number>(n).fill(0);
  for (let j = 0; j < m; j++) {
    let basis = 1;
    for (let r = 0; r < m; r++) {
      if (r === j) continue;
      basis *= (tQuery - nodes[r]) / (nodes[j] - nodes[r]);
    }
    const vj = values[j];
    for (let i = 0; i < n; i++) out[i] += basis * vj[i];
  }
  return out;
}

/**
 * MATLAB-compatible fully implicit DAE solver `ode15i(odefun, tspan, y0, yp0, options?)`.
 *
 * Solves index-1 fully implicit differential-algebraic systems `F(t, y, y') = 0` on
 * `tspan = [t0, tf]` using variable-step, variable-order (1–5) BDF with simplified
 * Newton iteration on `dF/dy + alpha_0 * dF/dyp`.
 *
 * Initial conditions `(y0, yp0)` must satisfy `F(t0, y0, yp0) = 0` (use {@link decic}
 * beforehand to compute consistent initial conditions).
 *
 * @param odefun - Implicit DAE residual `F(t, y, yp) => number[]`.
 * @param tspan - Time interval `[t0, tf]` (forward or backward).
 * @param y0 - Consistent initial state vector `y(t0)`.
 * @param yp0 - Consistent initial derivative vector `y'(t0)`.
 * @param options - {@link Ode15iOptions} (`rtol`, `atol`, `maxOrder`, `jac`, `events`, `tEval`).
 * @returns {@link Ode15iResult} with `t`, `y`, `yp`, continuous `sol` interpolant, and `stats`.
 */
export function ode15i(
  odefun: (t: number, y: number[], yp: number[]) => number[] | number,
  tspan: readonly number[],
  y0: number | readonly number[],
  yp0: number | readonly number[],
  options: Ode15iOptions = {}
): Ode15iResult {
  if (typeof odefun !== 'function') throw new TypeError('ode15i: odefun must be a function');
  const [t0, tf] = validateTspan('ode15i', tspan);
  const y0Vec = validateY0('ode15i (y0)', y0);
  const yp0Vec = validateY0('ode15i (yp0)', yp0);
  const n = y0Vec.length;
  if (yp0Vec.length !== n) {
    throw new RangeError(`ode15i: yp0 length (${yp0Vec.length}) must match y0 length (${n})`);
  }

  const { rtol, atol } = resolveTolerances(
    'ode15i',
    n,
    options.rtol,
    options.atol,
    options.tol,
    1e-4,
    1e-7
  );
  const maxOrder = options.maxOrder ?? 5;
  const maxStep = options.maxStep ?? Infinity;
  const minStepOpt = options.minStep ?? 0;
  const maxIter = odeAcceptedBudget(options.maxIter);
  const attemptCap = odeMaxAttempts(maxIter);
  const newtonTol = Math.max((10 * Number.EPSILON) / rtol, Math.min(0.03, Math.sqrt(rtol)));

  // Verify initial consistency F(t0, y0, yp0) ~= 0
  const f0 = evalImplicitResidual(odefun, t0, y0Vec, yp0Vec, n);
  let nfev = 1;
  let njev = 0;
  let nlu = 0;
  const initScale = y0Vec.map(
    (v, i) => atol[i] + rtol * Math.max(Math.abs(v), Math.abs(yp0Vec[i]), 1)
  );
  const initResNorm = wrmsNorm(f0, initScale);
  if (!Number.isFinite(initResNorm) || initResNorm > 1e3) {
    throw new RangeError(
      `ode15i: initial conditions (y0, yp0) are not consistent with F(t0, y0, yp0) = 0 (residual norm ${Math.max(...f0.map(Math.abs)).toExponential(3)}). Call decic() first.`
    );
  }

  const dir = tf >= t0 ? 1 : -1;
  const tOut: number[] = [t0];
  const yOut: number[][] = [y0Vec.slice()];
  const ypOut: number[][] = [yp0Vec.slice()];
  const interps: StepInterpolant[] = [];
  if (options.evaluationMonitor) {
    options.evaluationMonitor(t0, y0Vec.slice(), { step: 0, stage: 'init' });
  }

  if (t0 === tf) {
    return {
      t: tOut,
      y: yOut,
      yp: ypOut,
      sol: new IvpSolution(tOut, interps, y0Vec),
      stats: { nfev, njev, nlu, nsteps: 0, nrejected: 0 },
      status: 0,
      message: 'The solver successfully reached the end of the integration interval.',
      success: true,
    };
  }

  const span = Math.abs(tf - t0);
  const y0Norm = wrmsNorm(
    y0Vec,
    y0Vec.map((v, i) => atol[i] + rtol * Math.abs(v))
  );
  const yp0Norm = wrmsNorm(
    yp0Vec,
    y0Vec.map((v, i) => atol[i] + rtol * Math.abs(v))
  );
  let hAbs =
    options.firstStep !== undefined
      ? Math.min(Math.abs(options.firstStep), span, maxStep)
      : Math.min(
          span,
          maxStep,
          Math.max(1e-6, Math.min(span * 0.01, yp0Norm > 1e-5 ? 0.01 * (y0Norm / yp0Norm) : 1e-4))
        );

  let t = t0;
  let y = y0Vec.slice();
  let yp = yp0Vec.slice();
  let order = 1;
  let stepsAtOrder = 0;
  let consecutiveRejects = 0;
  let nsteps = 0;
  let nrejected = 0;
  let attempts = 0;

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
    if (h === 0 || t + h === t) {
      throw new Error(`ode15i: step size underflow at t=${t} (h=${h}).`);
    }

    // Effective BDF order cannot exceed available accepted history points
    const k = Math.min(order, tOut.length, maxOrder);
    const histLen = tOut.length;
    const bdfNodes: number[] = [tNew];
    const bdfYs: number[][] = [];
    for (let j = 0; j < k; j++) {
      bdfNodes.push(tOut[histLen - 1 - j]);
      bdfYs.push(yOut[histLen - 1 - j]);
    }
    const coeffs = variableStepBdfCoeffs(bdfNodes);
    const alpha0 = coeffs[0];

    // History part of y'(tNew): betaHist = sum_{j=1}^k coeffs[j] * y_{n+1-j}
    const betaHist = new Array<number>(n).fill(0);
    for (let j = 1; j <= k; j++) {
      const cj = coeffs[j];
      const yj = bdfYs[j - 1];
      for (let i = 0; i < n; i++) betaHist[i] += cj * yj[i];
    }

    // Predictor yPred at tNew: degree-k Lagrange extrapolation (uses k+1 past points if available)
    let yPred: number[];
    let predSpan: number;
    if (histLen >= k + 1) {
      const pNodes: number[] = [];
      const pVals: number[][] = [];
      for (let j = 0; j <= k; j++) {
        pNodes.push(tOut[histLen - 1 - j]);
        pVals.push(yOut[histLen - 1 - j]);
      }
      yPred = lagrangePredict(pNodes, pVals, tNew);
      predSpan = Math.abs(tNew - pNodes[k]);
    } else {
      // First step: Hermite linear predictor y + h * yp
      yPred = y.map((yi, i) => yi + h * yp[i]);
      predSpan = Math.abs(h) * 2;
    }

    const ypPred = yPred.map((yi, i) => alpha0 * yi + betaHist[i]);
    const fPred = evalImplicitResidual(odefun, tNew, yPred, ypPred, n);
    nfev += 1;

    // Build Newton iteration matrix J = dF/dy + alpha0 * dF/dyp
    const jacRes = implicitJacobians(odefun, tNew, yPred, ypPred, fPred, options.jac);
    nfev += jacRes.nfev;
    njev += jacRes.njev;
    const Jmat: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (__, j) => jacRes.dfdy[i][j] + alpha0 * jacRes.dfdyp[i][j])
    );
    const solveJ = factorLinearSystem(Jmat);
    nlu++;
    if (!solveJ) {
      hAbs *= 0.5;
      nrejected++;
      consecutiveRejects++;
      stepsAtOrder = 0;
      if (consecutiveRejects >= 3 && k > 1) order = k - 1;
      continue;
    }

    // Simplified Newton iteration for F(tNew, yNew, alpha0 * yNew + betaHist) = 0
    const yNew = yPred.slice();
    const scale = yPred.map((v, i) => atol[i] + Math.max(Math.abs(y[i]), Math.abs(v)) * rtol);
    let converged = false;
    let dOld: number | null = null;
    let ypNew = ypPred;

    for (let iter = 0; iter < 6; iter++) {
      ypNew = yNew.map((yi, i) => alpha0 * yi + betaHist[i]);
      const Fv = iter === 0 ? fPred : evalImplicitResidual(odefun, tNew, yNew, ypNew, n);
      if (iter > 0) nfev += 1;
      if (!Fv.every(Number.isFinite)) break;

      const dy = solveJ(Fv.map((v) => -v));
      if (!dy || !dy.every(Number.isFinite)) break;
      const dyNorm = wrmsNorm(dy, scale);
      const rate = dOld === null ? null : dyNorm / dOld;
      if (rate !== null && rate >= 1) break;

      for (let i = 0; i < n; i++) yNew[i] += dy[i];
      if (dyNorm <= newtonTol || (rate !== null && (rate / (1 - rate)) * dyNorm < newtonTol)) {
        ypNew = yNew.map((yi, i) => alpha0 * yi + betaHist[i]);
        converged = true;
        break;
      }
      dOld = dyNorm;
    }

    if (!converged) {
      hAbs *= 0.5;
      nrejected++;
      consecutiveRejects++;
      stepsAtOrder = 0;
      if (consecutiveRejects >= 3 && order > 1) order--;
      continue;
    }

    // Exact variable-step BDF(k) local truncation error:
    // LTE_k = (yNew - yPred) / (1 + |alpha0| * predSpan)
    const errScale = yNew.map((v, i) => atol[i] + Math.max(Math.abs(y[i]), Math.abs(v)) * rtol);
    const lteFactor = predSpan > 0 ? 1 / (1 + Math.abs(alpha0) * predSpan) : 0.5;
    const errVec = yNew.map((v, i) => lteFactor * (v - yPred[i]));
    const errNorm = errVec.every(Number.isFinite) ? wrmsNorm(errVec, errScale) : Infinity;

    if (errNorm <= 1) {
      interps.push(makeHermiteInterpolant(t, tNew, y, yNew, yp, ypNew));
      t = tNew;
      y = yNew;
      yp = ypNew;
      tOut.push(t);
      yOut.push(y.slice());
      ypOut.push(yp.slice());
      nsteps++;
      stepsAtOrder++;
      consecutiveRejects = 0;
      if (options.evaluationMonitor) {
        options.evaluationMonitor(t, y.slice(), { step: nsteps, stage: `ode15i(k=${k})` });
      }

      // Variable-order BDF order selection (DASSL/ode15i strategy):
      // Compare predicted optimal step-size factors for orders k-1, k, and k+1
      // once enough steps have accumulated at the current order.
      let chosenOrder = k;
      let bestFactor = errNorm === 0 ? 2 : Math.pow(Math.max(errNorm, 1e-16), -1 / (k + 1));

      if (stepsAtOrder >= k + 1) {
        const curLen = tOut.length; // includes the newly accepted tNew at curLen - 1
        // Candidate order k - 1 (degree-(k-1) predictor using k points before tNew)
        if (k > 1 && curLen >= k + 1) {
          const mNodes: number[] = [];
          const mVals: number[][] = [];
          for (let j = 0; j < k; j++) {
            mNodes.push(tOut[curLen - 2 - j]);
            mVals.push(yOut[curLen - 2 - j]);
          }
          const yPredM = lagrangePredict(mNodes, mVals, tNew);
          const spanM = Math.abs(tNew - mNodes[k - 1]);
          const bdfMNodes = [tNew, ...mNodes.slice(0, k - 1)];
          const a0M = Math.abs(variableStepBdfCoeffs(bdfMNodes)[0]);
          const facMScale = 1 / (1 + a0M * spanM);
          const errM = wrmsNorm(
            yNew.map((v, i) => facMScale * (v - yPredM[i])),
            errScale
          );
          const facM = errM === 0 ? 2 : Math.pow(Math.max(errM, 1e-16), -1 / k);
          if (facM > 1.15 * bestFactor) {
            chosenOrder = k - 1;
            bestFactor = facM;
          }
        }
        // Candidate order k + 1 (degree-(k+1) predictor using k+2 points before tNew)
        if (k < maxOrder && curLen >= k + 3) {
          const pNodes: number[] = [];
          const pVals: number[][] = [];
          for (let j = 0; j < k + 2; j++) {
            pNodes.push(tOut[curLen - 2 - j]);
            pVals.push(yOut[curLen - 2 - j]);
          }
          const yPredP = lagrangePredict(pNodes, pVals, tNew);
          const spanP = Math.abs(tNew - pNodes[k + 1]);
          const bdfPNodes = [tNew, ...pNodes.slice(0, k + 1)];
          const a0P = Math.abs(variableStepBdfCoeffs(bdfPNodes)[0]);
          const facPScale = 1 / (1 + a0P * spanP);
          const errP = wrmsNorm(
            yNew.map((v, i) => facPScale * (v - yPredP[i])),
            errScale
          );
          const facP = errP === 0 ? 2 : Math.pow(Math.max(errP, 1e-16), -1 / (k + 2));
          if (facP > 1.05 * bestFactor) {
            chosenOrder = k + 1;
            bestFactor = facP;
          }
        }
        if (chosenOrder !== order) {
          order = chosenOrder;
          stepsAtOrder = 0;
        }
      }

      // Limit single-step growth to 2x (standard zero-stability bound for variable-step BDF3-5)
      const factor = Math.min(2, Math.max(0.5, 0.85 * bestFactor));
      hAbs *= factor;
    } else {
      nrejected++;
      consecutiveRejects++;
      stepsAtOrder = 0;
      const factor = Number.isFinite(errNorm)
        ? Math.max(0.25, 0.85 * Math.pow(errNorm, -1 / (k + 1)))
        : 0.25;
      hAbs *= Math.min(0.8, factor);
      if (consecutiveRejects >= 3 && order > 1) order--;
    }

    if (attempts >= attemptCap && (dir > 0 ? t < tf : t > tf)) {
      throw odeMaxStepsError({
        method: 'ode15i',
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
      method: 'ode15i',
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

  let finalT = tOut;
  let finalY = yOut;
  let finalYp = ypOut;
  let finalInterps = interps;
  let tEvents: number[][] | undefined;
  let yEvents: number[][][] | undefined;
  let status: 0 | 1 = 0;
  let message = 'The solver successfully reached the end of the integration interval.';

  if (options.events !== undefined) {
    const evs = normalizeOdeEvents(options.events);
    const evRes = scanInterpolantEvents(finalInterps, t0, y0Vec, evs, dir);
    tEvents = evRes.tEvents;
    yEvents = evRes.yEvents;
    if (evRes.trunc) {
      status = 1;
      message = 'A termination event occurred.';
      const keep = evRes.trunc.stepIndex + 1;
      finalT = [...finalT.slice(0, keep), evRes.trunc.tStar];
      finalY = [...finalY.slice(0, keep), evRes.trunc.yStar];
      finalYp = [
        ...finalYp.slice(0, keep),
        finalInterps[evRes.trunc.stepIndex].evalDerivative(evRes.trunc.tStar),
      ];
      finalInterps = finalInterps.slice(0, keep);
    }
  }

  const sol = new IvpSolution(finalT, finalInterps, y0Vec);
  if (options.tEval !== undefined) {
    const tEval = validateTEval('ode15i', options.tEval, t0, tf);
    const tMaxCovered = finalT[finalT.length - 1];
    const filtered =
      status === 1
        ? tEval.filter((tv) => (dir >= 0 ? tv <= tMaxCovered : tv >= tMaxCovered))
        : tEval;
    finalT = filtered;
    finalY = sol.evalMany(filtered);
    finalYp = filtered.map((tv) => sol.evalDerivative(tv));
  }

  const out: Ode15iResult = {
    t: finalT,
    y: finalY,
    yp: finalYp,
    sol,
    stats: { nfev, njev, nlu, nsteps, nrejected },
    status,
    message,
    success: true,
  };
  if (tEvents !== undefined) {
    out.tEvents = tEvents;
    out.yEvents = yEvents;
  }
  return out;
}
