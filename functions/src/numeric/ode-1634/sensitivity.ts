/**
 * Forward parameter sensitivity analysis (`odeSensitivity`) for parameterized
 * ODE systems `dy/dt = f(t, y, p)` (#1634).
 *
 * Augments the state vector `y` (length `n`) with the flattened sensitivity matrix
 * `S(t) = dy(t) / dp` (shape `n x m`, `n * m` entries) and integrates the coupled
 * forward sensitivity system:
 *
 *     dy/dt = f(t, y, p),                          y(t0) = y0(p)
 *     dS/dt = (df/dy)(t, y, p) * S + (df/dp)(t, y, p),  S(t0) = dy0/dp(p)
 *
 * using any `solveIvp` method (`RK45`, `DOP853`, `BDF`, `Radau`, `LSODA`, etc.).
 *
 * @packageDocumentation
 */

import { solveIvp } from './solve-ivp.js';
import { coerceRhs, validateTspan, validateY0 } from './specs.js';
import type { OdeSensitivityOptions, OdeSensitivityResult } from './types.js';

/**
 * Compute forward parameter sensitivities `S(t) = dy(t) / dp` alongside the ODE
 * trajectory `y(t)` for `dy/dt = fun(t, y, p)` (MATLAB `odeSensitivity` parity).
 *
 * @param fun - Parameterized ODE RHS `(t, y, p) => dy/dt`.
 * @param tSpan - Integration interval `[t0, tf]`.
 * @param y0 - Constant initial state vector or parameter-dependent function `(p) => y0(p)`.
 * @param parameters - Nominal parameter vector `p` (length `m`).
 * @param options - {@link OdeSensitivityOptions} (`method`, `rtol`, `atol`, `tEval`, `dfdy`, `dfdp`, `dy0dp`, `fdStep`).
 * @returns {@link OdeSensitivityResult} containing `{ t, y, sensitivity, parameters, sol }`,
 *          where `sensitivity[k][i][j] = dy_i(t_k) / dp_j`.
 */
export function odeSensitivity(
  fun: (t: number, y: number[], p: number[]) => number[] | number,
  tSpan: readonly number[],
  y0: number | readonly number[] | ((p: number[]) => number[] | number),
  parameters: readonly number[],
  options: OdeSensitivityOptions = {}
): OdeSensitivityResult {
  if (typeof fun !== 'function') {
    throw new TypeError('odeSensitivity: fun must be a function (t, y, p) => dy/dt');
  }
  const [t0, tf] = validateTspan('odeSensitivity', tSpan);
  if (!Array.isArray(parameters) || parameters.length === 0) {
    throw new TypeError('odeSensitivity: parameters must be a non-empty numeric array');
  }
  if (!parameters.every((v) => typeof v === 'number' && Number.isFinite(v))) {
    throw new RangeError('odeSensitivity: parameters must contain finite numbers');
  }

  const pNom = parameters.slice();
  const m = pNom.length;
  const fdStep = options.fdStep ?? 1e-7;
  if (!Number.isFinite(fdStep) || fdStep <= 0) {
    throw new RangeError('odeSensitivity: fdStep must be finite and positive');
  }

  const evalY0 = (p: number[]): number[] => {
    if (typeof y0 === 'function') {
      const r = y0(p.slice());
      return validateY0('odeSensitivity (y0(p))', r);
    }
    return validateY0('odeSensitivity (y0)', y0);
  };

  const y0Nom = evalY0(pNom);
  const n = y0Nom.length;

  // Compute initial sensitivity matrix S0 = dy0 / dp (n x m)
  let S0: number[][];
  if (options.dy0dp !== undefined) {
    S0 =
      typeof options.dy0dp === 'function'
        ? options.dy0dp(pNom.slice())
        : options.dy0dp.map((r) => r.slice());
    if (S0.length !== n || !S0.every((r) => r.length === m)) {
      throw new RangeError(`odeSensitivity: dy0dp must have shape ${n}x${m}`);
    }
  } else if (typeof y0 === 'function') {
    S0 = Array.from({ length: n }, () => new Array<number>(m).fill(0));
    for (let j = 0; j < m; j++) {
      const h = fdStep * Math.max(1, Math.abs(pNom[j]));
      const pPlus = pNom.slice();
      const pMinus = pNom.slice();
      pPlus[j] += h;
      pMinus[j] -= h;
      const yp = evalY0(pPlus);
      const ym = evalY0(pMinus);
      const denom = pPlus[j] - pMinus[j];
      for (let i = 0; i < n; i++) S0[i][j] = (yp[i] - ym[i]) / denom;
    }
  } else {
    S0 = Array.from({ length: n }, () => new Array<number>(m).fill(0));
  }

  // Pack augmented state z = [y_0..y_{n-1}, S_{0,0}..S_{n-1,m-1}] of length n * (1 + m)
  const z0 = new Array<number>(n * (1 + m));
  for (let i = 0; i < n; i++) z0[i] = y0Nom[i];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      z0[n + i * m + j] = S0[i][j];
    }
  }

  const evalF = (t: number, y: number[], p: number[]): number[] => coerceRhs(fun(t, y, p), n);

  const computeDfDy = (t: number, y: number[]): number[][] => {
    if (options.dfdy) return options.dfdy(t, y.slice(), pNom.slice());
    const J: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const yPlus = y.slice();
    const yMinus = y.slice();
    for (let j = 0; j < n; j++) {
      const h = fdStep * Math.max(1, Math.abs(y[j]));
      yPlus[j] = y[j] + h;
      yMinus[j] = y[j] - h;
      const denom = yPlus[j] - yMinus[j];
      const fp = evalF(t, yPlus, pNom);
      const fm = evalF(t, yMinus, pNom);
      for (let i = 0; i < n; i++) J[i][j] = (fp[i] - fm[i]) / denom;
      yPlus[j] = y[j];
      yMinus[j] = y[j];
    }
    return J;
  };

  const computeDfDp = (t: number, y: number[]): number[][] => {
    if (options.dfdp) return options.dfdp(t, y.slice(), pNom.slice());
    const Jp: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(0));
    const pPlus = pNom.slice();
    const pMinus = pNom.slice();
    for (let j = 0; j < m; j++) {
      const h = fdStep * Math.max(1, Math.abs(pNom[j]));
      pPlus[j] = pNom[j] + h;
      pMinus[j] = pNom[j] - h;
      const denom = pPlus[j] - pMinus[j];
      const fp = evalF(t, y, pPlus);
      const fm = evalF(t, y, pMinus);
      for (let i = 0; i < n; i++) Jp[i][j] = (fp[i] - fm[i]) / denom;
      pPlus[j] = pNom[j];
      pMinus[j] = pNom[j];
    }
    return Jp;
  };

  const augRhs = (t: number, z: number[]): number[] => {
    const y = z.slice(0, n);
    const dy = evalF(t, y, pNom);
    const fy = computeDfDy(t, y);
    const fp = computeDfDp(t, y);

    const dz = new Array<number>(n * (1 + m));
    for (let i = 0; i < n; i++) dz[i] = dy[i];
    // dS/dt = fy * S + fp
    for (let i = 0; i < n; i++) {
      const fyRow = fy[i];
      for (let j = 0; j < m; j++) {
        let sum = fp[i][j];
        for (let r = 0; r < n; r++) {
          sum += fyRow[r] * z[n + r * m + j];
        }
        dz[n + i * m + j] = sum;
      }
    }
    return dz;
  };

  const solved = solveIvp(augRhs, [t0, tf], z0, {
    method: options.method ?? 'RK45',
    rtol: options.rtol ?? 1e-6,
    atol: options.atol ?? 1e-9,
    tEval: options.tEval,
    denseOutput: true,
  });

  const yTraj: number[][] = [];
  const sensitivity: number[][][] = [];
  for (let k = 0; k < solved.t.length; k++) {
    const zk = solved.y[k];
    yTraj.push(zk.slice(0, n));
    const Sk: number[][] = Array.from({ length: n }, (_, i) => {
      const row = new Array<number>(m);
      for (let j = 0; j < m; j++) row[j] = zk[n + i * m + j];
      return row;
    });
    sensitivity.push(Sk);
  }

  return {
    t: solved.t,
    y: yTraj,
    sensitivity,
    parameters: pNom,
    sol: solved.sol,
  };
}
