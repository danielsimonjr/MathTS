/**
 * Numerics shared by the regression fits: linear least squares with the factor
 * for the covariance, damped Gauss-Newton with box bounds, and Student-t limits.
 *
 * @internal
 */

import { fQuantile, studentTQuantile } from '@danielsimonjr/mathts-statistics/internal/analysis';
import {
  isNestedSequence,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';

/** Predictors: a vector, or one row per observation. */
export type PredictorInput = SplineVectorInput | readonly (readonly number[])[];

/** Solution of a linear least-squares problem. @internal */
export interface LinearSolution {
  /** Coefficients; `0` for the columns that the rank test drops. */
  beta: number[];
  /** Matrix `G` with `(XᵀX)⁻¹ = G Gᵀ`; the rows of dropped columns are zero. */
  factor: number[][];
  /** Numerical rank of the design. */
  rank: number;
}

/**
 * Least squares by Householder QR with column scaling and column pivoting.
 *
 * @internal
 */
export function solveDesign(
  design: readonly (readonly number[])[],
  rhs: readonly number[],
  rankTolerance = 1e-13
): LinearSolution {
  const m = design.length;
  const p = m === 0 ? 0 : design[0].length;
  const scale = new Array<number>(p).fill(0);
  for (const row of design) for (let j = 0; j < p; j++) scale[j] = Math.hypot(scale[j], row[j]);
  const a = design.map((row) => row.map((v, j) => (scale[j] > 0 ? v / scale[j] : 0)));
  const b = [...rhs];
  const order = Array.from({ length: p }, (_, j) => j);
  let rank = 0;
  let largest = 0;
  for (let k = 0; k < Math.min(m, p); k++) {
    let pivot = k;
    let best = -1;
    for (let j = k; j < p; j++) {
      let s = 0;
      for (let i = k; i < m; i++) s += a[i][j] * a[i][j];
      if (s > best) {
        best = s;
        pivot = j;
      }
    }
    const norm = Math.sqrt(best);
    if (k === 0) largest = norm;
    if (!(norm > rankTolerance * largest)) break;
    if (pivot !== k) {
      for (const row of a) [row[k], row[pivot]] = [row[pivot], row[k]];
      [order[k], order[pivot]] = [order[pivot], order[k]];
    }
    const alpha = a[k][k] >= 0 ? -norm : norm;
    const v = Array.from({ length: m - k }, (_, i) => a[k + i][k]);
    v[0] -= alpha;
    let vv = 0;
    for (const e of v) vv += e * e;
    const reflect = (get: (i: number) => number, set: (i: number, x: number) => void): void => {
      let s = 0;
      for (let i = 0; i < v.length; i++) s += v[i] * get(k + i);
      s *= 2 / vv;
      for (let i = 0; i < v.length; i++) set(k + i, get(k + i) - s * v[i]);
    };
    for (let j = k + 1; j < p; j++) {
      reflect(
        (i) => a[i][j],
        (i, x) => {
          a[i][j] = x;
        }
      );
    }
    reflect(
      (i) => b[i],
      (i, x) => {
        b[i] = x;
      }
    );
    a[k][k] = alpha;
    for (let i = k + 1; i < m; i++) a[i][k] = 0;
    rank++;
  }
  // Back substitution for the solution and for the inverse of the triangular factor.
  const solve = (y: readonly number[]): number[] => {
    const z = new Array<number>(rank).fill(0);
    for (let i = rank - 1; i >= 0; i--) {
      let s = y[i];
      for (let j = i + 1; j < rank; j++) s -= a[i][j] * z[j];
      z[i] = s / a[i][i];
    }
    return z;
  };
  const beta = new Array<number>(p).fill(0);
  solve(b).forEach((v, k) => {
    beta[order[k]] = v / scale[order[k]];
  });
  const factor = Array.from({ length: p }, () => new Array<number>(rank).fill(0));
  for (let c = 0; c < rank; c++) {
    const unit = new Array<number>(rank).fill(0);
    unit[c] = 1;
    solve(unit).forEach((v, k) => {
      factor[order[k]][c] = v / scale[order[k]];
    });
  }
  return { beta, factor, rank };
}

/** `scale · G Gᵀ` @internal */
export function factorGram(factor: readonly (readonly number[])[], scale = 1): number[][] {
  return factor.map((a) =>
    factor.map((b) => {
      let s = 0;
      for (let i = 0; i < a.length; i++) s += a[i] * b[i];
      return scale * s;
    })
  );
}

/** `Σ v²` @internal */
export function sumSquares(v: readonly number[]): number {
  let s = 0;
  for (const e of v) s += e * e;
  return s;
}

/** Row times matrix times row: `xᵀ S x`. @internal */
export function quadraticForm(s: readonly (readonly number[])[], x: readonly number[]): number {
  let total = 0;
  for (let i = 0; i < x.length; i++) {
    for (let j = 0; j < x.length; j++) total += x[i] * s[i][j] * x[j];
  }
  return Math.max(0, total);
}

/** Jacobian by the five-point central difference. @internal */
export function centralJacobian(
  f: (p: number[]) => readonly number[],
  p: readonly number[]
): number[][] {
  const columns = p.map((v, j) => {
    const h = v === 0 ? 2e-4 : 2e-4 * Math.abs(v);
    const at = (k: number): readonly number[] => {
      const q = [...p];
      q[j] = v + k * h;
      return f(q);
    };
    const [a, b, c, d] = [at(-2), at(-1), at(1), at(2)];
    return a.map((_, i) => (a[i] - d[i] + 8 * (c[i] - b[i])) / (12 * h));
  });
  return columns.length === 0 ? [] : columns[0].map((_, i) => columns.map((col) => col[i]));
}

/** Options of {@link minimizeResiduals}. @internal */
export interface ResidualMinimizerOptions {
  /** Largest number of iterations. */
  maxIter?: number;
  /** Relative step at which the iteration stops. */
  tol?: number;
  /** Bounds per parameter. */
  lower?: readonly number[];
  upper?: readonly number[];
  /** Exact Jacobian of the residuals. */
  jacobian?: (p: number[]) => number[][];
}

/** Result of {@link minimizeResiduals}. @internal */
export interface ResidualMinimum {
  params: number[];
  residuals: number[];
  jacobian: number[][];
  iterations: number;
  converged: boolean;
}

/**
 * Minimize `Σ r(p)²` with the Levenberg-Marquardt method inside a box.
 *
 * The damped steps come from a QR factorization of the augmented Jacobian, so
 * the condition number is not squared. A trial point with a non-finite residual
 * is refused like one that increases the sum.
 *
 * @internal
 */
export function minimizeResiduals(
  fnName: string,
  f: (p: number[]) => number[],
  start: readonly number[],
  options: ResidualMinimizerOptions = {}
): ResidualMinimum {
  const { maxIter = 400, tol = 1e-11, lower, upper } = options;
  const n = start.length;
  const lo = (j: number): number => lower?.[j] ?? -Infinity;
  const hi = (j: number): number => upper?.[j] ?? Infinity;
  const jac = options.jacobian ?? ((p: number[]): number[][] => centralJacobian(f, p));
  let p = start.map((v, j) => Math.min(hi(j), Math.max(lo(j), v)));
  let r = f([...p]);
  if (!r.every(Number.isFinite)) {
    throw new RangeError(`${fnName}: the model is not finite at the initial parameters`);
  }
  let cost = sumSquares(r);
  let j = jac([...p]);
  let damping = 1e-3;
  const column = new Array<number>(n).fill(0);
  let converged = n === 0 || cost === 0;
  let iterations = 0;
  while (!converged && iterations < maxIter) {
    iterations++;
    if (!j.every((row) => row.every(Number.isFinite))) break;
    const grad = column.map((_, k) => j.reduce((acc, row, i) => acc + row[k] * r[i], 0));
    for (let k = 0; k < n; k++) {
      column[k] = Math.max(column[k], Math.sqrt(j.reduce((acc, row) => acc + row[k] ** 2, 0)));
    }
    // Parameters at a bound whose descent direction leaves the box stay fixed.
    const free = p
      .map((_, k) => k)
      .filter((k) => !((p[k] <= lo(k) && grad[k] >= 0) || (p[k] >= hi(k) && grad[k] <= 0)));
    if (free.length === 0) {
      converged = true;
      break;
    }
    let moved = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      const design = j.map((row) => free.map((k) => row[k]));
      const rhs = r.map((v) => -v);
      free.forEach((k, at) => {
        const row = new Array<number>(free.length).fill(0);
        row[at] = Math.sqrt(damping) * (column[k] > 0 ? column[k] : 1);
        design.push(row);
        rhs.push(0);
      });
      const { beta } = solveDesign(design, rhs, 0);
      const next = [...p];
      free.forEach((k, at) => {
        next[k] = Math.min(hi(k), Math.max(lo(k), p[k] + beta[at]));
      });
      const small = next.every((v, k) => Math.abs(v - p[k]) <= tol * (Math.abs(p[k]) + tol));
      const trial = f([...next]);
      const value = trial.every(Number.isFinite) ? sumSquares(trial) : Infinity;
      if (value < cost || (small && value <= cost)) {
        const gain = cost - value;
        p = next;
        r = trial;
        cost = value;
        damping = Math.max(damping / 10, 1e-14);
        moved = true;
        converged = small || cost === 0 || (gain <= 1e-15 * cost && damping <= 1e-9);
        break;
      }
      if (small) {
        converged = true;
        break;
      }
      damping = Math.min(damping * (damping < 1e-6 ? 100 : 4), 1e20);
    }
    if (!moved && !converged) break;
    if (moved) j = jac([...p]);
  }
  // The cost is flat to rounding within sqrt(eps) of the minimum. Undamped steps that shrink
  // reduce the error of the parameters further.
  let last = Infinity;
  for (let polish = 0; polish < 8 && converged && cost > 0; polish++) {
    const inside = p.map((_, k) => k).filter((k) => p[k] > lo(k) && p[k] < hi(k));
    if (inside.length === 0) break;
    const { beta, rank } = solveDesign(
      j.map((row) => inside.map((k) => row[k])),
      r.map((v) => -v)
    );
    const size = Math.max(...beta.map((v, at) => Math.abs(v) * column[inside[at]]));
    if (rank < inside.length || !(size < 0.5 * last)) break;
    const next = [...p];
    inside.forEach((k, at) => {
      next[k] = Math.min(hi(k), Math.max(lo(k), p[k] + beta[at]));
    });
    const trial = f([...next]);
    if (!trial.every(Number.isFinite) || !(sumSquares(trial) <= cost * (1 + 1e-13))) break;
    const slopes = jac([...next]);
    if (!slopes.every((row) => row.every(Number.isFinite))) break;
    p = next;
    r = trial;
    cost = sumSquares(r);
    j = slopes;
    last = size;
  }
  return { params: p, residuals: r, jacobian: j, iterations, converged };
}

/** Two-sided Student-t factor for a confidence level. @internal */
export function tFactor(level: number, dof: number): number {
  return dof > 0 ? studentTQuantile(1 - (1 - level) / 2, dof) : NaN;
}

/** Scheffé factor `sqrt(p F⁻¹(level, p, dof))` of simultaneous bounds. @internal */
export function scheffeFactor(level: number, p: number, dof: number): number {
  return dof > 0 ? Math.sqrt(p * fQuantile(level, p, dof)) : NaN;
}

/** Check a confidence level or a significance level. @internal */
export function requireProbability(fnName: string, label: string, value: unknown): number {
  if (typeof value !== 'number') throw new TypeError(`${fnName}: ${label} must be a number`);
  if (!(value > 0 && value < 1)) throw new RangeError(`${fnName}: ${label} must be in (0, 1)`);
  return value;
}

/** Check a finite vector. @internal */
export function finiteVector(fnName: string, input: unknown, label: string): number[] {
  const v = toNumericArray(fnName, input, label);
  v.forEach((e, i) => {
    if (!Number.isFinite(e)) throw new RangeError(`${fnName}: ${label}[${i}] must be finite`);
  });
  return v;
}

/** Predictors as given to the model function: a number or a row per observation. @internal */
export function readPredictors(
  fnName: string,
  input: PredictorInput,
  label = 'x'
): { rows: (number | number[])[]; width: number } {
  if (!isNestedSequence(input)) {
    return { rows: toNumericArray(fnName, input, label), width: 1 };
  }
  const rows = toNumericMatrix(fnName, input as readonly (readonly number[])[], label);
  return { rows, width: rows[0].length };
}

/** Evaluate a model for one observation and check the type of the result. @internal */
export function numberFrom(fnName: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fnName}: the model function must return a number`);
  }
  return value;
}

/** Number of data points must exceed the number of parameters by `extra`. @internal */
export function assertEnoughData(fnName: string, n: number, p: number, extra = 0): void {
  if (n < p + extra || n === 0) {
    throw new RangeError(`${fnName}: need at least ${p + extra} data points, got ${n}`);
  }
}
