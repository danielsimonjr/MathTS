/**
 * Regression with a rational function (Mathcad `rationalfit`, `rationalfitnp`).
 */

import {
  realPolynomialRoots,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';
import {
  requireProbability,
  centralJacobian,
  finiteVector,
  factorGram,
  minimizeResiduals,
  solveDesign,
  sumSquares,
  tFactor,
} from './fit-kernel.js';
import { rationalStart } from './library-models.js';
import { readBounds, readDeviations } from './named-curve-fits.js';

/** Options for {@link rationalfit} and {@link rationalfitnp}. */
export interface RationalFitOptions {
  /** Standard deviations of the data; they give weights `1 / σ²`. */
  Stdy?: SplineVectorInput;
  /** Bounds `[lower, upper]` for each of the `m + n + 1` coefficients. */
  LBUB?: readonly (readonly [number, number])[];
  /** Relative accuracy of the coefficients (default `1e-11`; Mathcad uses `1e-7`). */
  Acc?: number;
  /** Fit in coordinates scaled to unit size (default `true`; Mathcad `"noscale"` is `false`). */
  scale?: boolean;
}

/** One coefficient with its confidence limits: `[value, lower, upper]`. */
export type CoefficientRow = [number, number, number];

const evaluate = (c: readonly number[], m: number, x: number): number => {
  let p = 0;
  for (let k = m; k >= 0; k--) p = p * x + c[k];
  return p / denominatorAt(c, m, x);
};

const denominatorAt = (c: readonly number[], m: number, x: number): number => {
  let q = 0;
  for (let k = c.length - 1; k > m; k--) q = (q + c[k]) * x;
  return 1 + q;
};

interface Task {
  fnName: string;
  x: number[];
  y: number[];
  weight: number[];
  lower?: number[];
  upper?: number[];
  tol?: number;
}

interface Solution {
  c: number[];
  rss: number;
}

/** Least-squares coefficients; the starting point is a linearized fit. */
function fitRational(task: Task, m: number, n: number): Solution {
  const { x, y, weight, lower, upper, tol, fnName } = task;
  const root = weight.map(Math.sqrt);
  const start = rationalStart(x, y, weight, m, n, true);
  const residual = (c: number[]): number[] => x.map((v, i) => root[i] * (evaluate(c, m, v) - y[i]));
  const polynomial = [...rationalStart(x, y, weight, m, 0, true), ...new Array<number>(n).fill(0)];
  let best: Solution | null = null;
  for (const from of [start, polynomial]) {
    if (from.length !== m + n + 1) continue;
    try {
      const fit = minimizeResiduals(fnName, residual, from, { lower, upper, tol });
      const rss = sumSquares(fit.residuals);
      if (best === null || rss < best.rss) best = { c: fit.params, rss };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error; // a pole on a data point: next start
    }
  }
  if (best === null) throw new RangeError(`${fnName}: no usable starting point`);
  return best;
}

/** The denominator has a zero in the closed interval. */
function hasPole(c: readonly number[], m: number, lo: number, hi: number): boolean {
  const q = [1, ...c.slice(m + 1)];
  if (q.slice(1).every((v) => v === 0)) return false;
  const ends = [denominatorAt(c, m, lo), denominatorAt(c, m, hi)];
  if (!(ends[0] * ends[1] > 0)) return true;
  return realPolynomialRoots([...q].reverse()).some((r) => r >= lo && r <= hi);
}

const multiply = (a: readonly number[], b: readonly number[]): number[] => {
  const out = new Array<number>(Math.max(0, a.length + b.length - 1)).fill(0);
  a.forEach((u, i) => b.forEach((v, j) => (out[i + j] += u * v)));
  return out;
};

const addTo = (a: readonly number[], b: readonly number[]): number[] =>
  Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) + (b[i] ?? 0));

/** Smallest denominator of a pole-free fit, relative to its mean size on the interval. */
const POLE_MARGIN = 1e-3;

/**
 * Fit with a denominator that is positive on `[lo, hi]`.
 *
 * With `u` in `[0, 1]`, a polynomial of degree `n` that is non-negative there is
 * `A² + u (1 - u) B²` (even `n`) or `u A² + (1 - u) B²` (odd `n`), so the
 * constraint disappears in the coefficients of `A` and `B` (Markov-Lukács).
 */
function fitWithoutPoles(task: Task, m: number, n: number): Solution {
  const { x, y, weight, tol, fnName } = task;
  const lo = Math.min(...x);
  const hi = Math.max(...x);
  const root = weight.map(Math.sqrt);
  const sizeA = Math.floor(n / 2) + 1;
  const sizeB = n % 2 === 0 ? sizeA - 1 : sizeA;
  const denominator = (g: readonly number[]): number[] => {
    const a = g.slice(0, sizeA);
    const b = g.slice(sizeA, sizeA + sizeB);
    const [aa, bb] = [multiply(a, a), multiply(b, b)];
    const q =
      n % 2 === 0
        ? addTo(aa, multiply([0, 1, -1], bb))
        : addTo(multiply([0, 1], aa), multiply([1, -1], bb));
    // Integral over the unit interval: the mean size.
    const mean = q.reduce((acc, v, k) => acc + v / (k + 1), 0);
    return addTo(
      q.map((v) => v / mean),
      [POLE_MARGIN]
    );
  };
  const u = x.map((v) => (v - lo) / (hi - lo));
  const horner = (p: readonly number[], t: number): number =>
    p.reduceRight((acc, v) => acc * t + v, 0);
  // For a given denominator the numerator is a linear problem (variable projection).
  const project = (g: readonly number[]): { p: number[]; q: number[]; residuals: number[] } => {
    const q = denominator(g);
    const design = u.map((t, i) => {
      const scale = root[i] / horner(q, t);
      return Array.from({ length: m + 1 }, (_, k) => scale * t ** k);
    });
    const rhs = y.map((v, i) => root[i] * v);
    if (!design.every((row) => row.every(Number.isFinite))) {
      return { p: [], q, residuals: rhs.map(() => NaN) };
    }
    const { beta } = solveDesign(design, rhs);
    return {
      p: beta,
      q,
      residuals: rhs.map((v, i) => design[i].reduce((acc, d, k) => acc + d * beta[k], 0) - v),
    };
  };
  const size = sizeA + sizeB;
  const starts = Array.from({ length: 6 * size + 1 }, (_, s) =>
    Array.from({ length: size }, (__, k) =>
      s === 0 ? (k === 0 || k === sizeA ? 1 : 0) : Math.cos((s * (k + 1) * (k + 2) * Math.PI) / 7.3)
    )
  );
  let best: { g: number[]; rss: number } | null = null;
  for (const from of starts) {
    try {
      const fit = minimizeResiduals(fnName, (g) => project(g).residuals, from, {
        tol,
        maxIter: 200,
      });
      const rss = sumSquares(fit.residuals);
      if (best === null || rss < best.rss) best = { g: fit.params, rss };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  if (best === null) throw new RangeError(`${fnName}: no usable starting point`);
  const { p, q } = project(best.g);
  // Back to powers of x with the denominator 1 + q1 x + ...
  const expand = (list: readonly number[]): number[] =>
    list.reduceRight<number[]>(
      (acc, v) => addTo(multiply(acc, [-lo / (hi - lo), 1 / (hi - lo)]), [v]),
      []
    );
  const [px, qx] = [expand(p), expand(q)];
  if (qx[0] === 0) throw new RangeError(`${fnName}: the denominator vanishes at x = 0`);
  const c = [
    ...Array.from({ length: m + 1 }, (_, k) => (px[k] ?? 0) / qx[0]),
    ...Array.from({ length: n }, (_, k) => (qx[k + 1] ?? 0) / qx[0]),
  ];
  return { c, rss: best.rss };
}

function rationalRegression(
  fnName: string,
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  conf: number,
  m: number | undefined,
  n: number | undefined,
  options: RationalFitOptions,
  withoutPoles: boolean
): CoefficientRow[] {
  const x = finiteVector(fnName, vx, 'vx');
  const y = finiteVector(fnName, vy, 'vy');
  if (x.length !== y.length) throw new RangeError(`${fnName}: vx and vy must have the same length`);
  const level = requireProbability(fnName, 'conf', conf);
  if ((m === undefined) !== (n === undefined)) {
    throw new RangeError(`${fnName}: give both orders or none`);
  }
  for (const order of [m, n]) {
    if (order !== undefined && (!Number.isInteger(order) || order < 0)) {
      throw new RangeError(`${fnName}: the orders must be non-negative integers`);
    }
  }
  const sigma = readDeviations(fnName, options.Stdy, x.length);
  const scaled = options.scale ?? true;
  const sx = scaled ? Math.max(...x.map(Math.abs)) || 1 : 1;
  const sy = scaled ? Math.max(...y.map(Math.abs)) || 1 : 1;
  const smallest = sigma === null ? 1 : Math.min(...sigma);
  const task: Task = {
    fnName,
    x: x.map((v) => v / sx),
    y: y.map((v) => v / sy),
    weight: x.map((_, i) => (sigma === null ? 1 : (smallest / sigma[i]) ** 2)),
    tol: options.Acc,
  };
  const unit = (k: number, order: number): number =>
    k <= order ? sy / sx ** k : 1 / sx ** (k - order);
  const solve = (p: number, q: number): Solution => {
    if (x.length <= p + q + 1) {
      throw new RangeError(`${fnName}: need more than ${p + q + 1} data points`);
    }
    const bounds = readBounds(fnName, options.LBUB, p + q + 1);
    const limited: Task = {
      ...task,
      lower: bounds.lower?.map((v, k) => v / unit(k, p)),
      upper: bounds.upper?.map((v, k) => v / unit(k, p)),
    };
    const plain = fitRational(limited, p, q);
    const lo = Math.min(...task.x);
    const hi = Math.max(...task.x);
    if (!withoutPoles || !hasPole(plain.c, p, lo, hi)) return plain;
    if (options.LBUB !== undefined) {
      throw new RangeError(`${fnName}: LBUB cannot be combined with the pole constraint`);
    }
    return fitWithoutPoles(task, p, q);
  };
  let order = m ?? 0;
  let solution: Solution | null = null;
  if (m !== undefined && n !== undefined) {
    solution = solve(m, n);
  } else {
    // Rising total order until the reduced chi-square is acceptable or stops falling. Without
    // standard deviations the corrected Akaike criterion takes its place.
    let bestScore = Infinity;
    const limit = Math.min(10, x.length - 3);
    let idle = 0;
    for (let total = 0; total <= limit && idle < 2; total++) {
      let accepted = false;
      idle++;
      for (let q = 0; q <= total; q++) {
        const p = total - q;
        const trial = solve(p, q);
        const k = total + 1;
        const dof = x.length - k;
        const chi2 = (trial.rss * sy * sy) / (smallest * smallest) / dof;
        const aicc =
          x.length * Math.log(Math.max(trial.rss, 1e-300) / x.length) +
          2 * (k + 1) +
          (2 * (k + 1) * (k + 2)) / Math.max(1e-3, x.length - k - 2);
        const score = sigma === null ? aicc : chi2;
        if (score < bestScore) {
          bestScore = score;
          idle = 0;
          solution = trial;
          order = p;
        }
        accepted ||= sigma === null ? trial.rss <= 1e-24 * sumSquares(task.y) : chi2 <= 1;
      }
      if (accepted) break;
    }
  }
  if (solution === null) throw new RangeError(`${fnName}: need at least 3 data points`);
  const { c } = solution;
  const root = task.weight.map(Math.sqrt);
  const jacobian = centralJacobian((q) => task.x.map((v, i) => root[i] * evaluate(q, order, v)), c);
  const dof = x.length - c.length;
  const { factor } = solveDesign(jacobian, root);
  const covariance = factorGram(factor, solution.rss / dof);
  const t = tFactor(level, dof);
  return c.map((v, k): CoefficientRow => {
    const s = unit(k, order);
    const half = t * Math.sqrt(covariance[k][k]);
    return [v * s, (v - half) * s, (v + half) * s];
  });
}

/**
 * Least-squares fit of a rational function (Mathcad `rationalfit`):
 *
 * `y = (p0 + p1 x + ... + pm x^m) / (1 + q1 x + ... + qn x^n)`.
 *
 * Without `m` and `n` the total order rises until the reduced chi-square is at
 * most 1 or two more orders do not lower it. Without `Stdy` the corrected Akaike
 * criterion takes the place of the reduced chi-square.
 *
 * @param vx - Abscissae
 * @param vy - Values
 * @param conf - Confidence level of the limits (default `0.95`)
 * @param m - Order of the numerator
 * @param n - Order of the denominator
 * @param options - `Stdy`, `LBUB`, `Acc`, `scale`
 * @returns Rows `[value, lower limit, upper limit]` for `p0 ... pm, q1 ... qn`
 *
 * @example
 * rationalfit(vx, vy, 0.95, 1, 1).map((row) => row[0]); // [p0, p1, q1]
 */
export function rationalfit(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  conf = 0.95,
  m?: number,
  n?: number,
  options: RationalFitOptions = {}
): CoefficientRow[] {
  return rationalRegression('rationalfit', vx, vy, conf, m, n, options, false);
}

/**
 * Least-squares fit of a rational function without poles in the range of the
 * data (Mathcad `rationalfitnp`).
 *
 * When the fit of {@link rationalfit} has no pole there, it is the result. Otherwise
 * the denominator is kept at or above 0.1 % of its mean size on the interval.
 * The limits come from the linearized model and do not account for the constraint.
 *
 * @param vx - Abscissae
 * @param vy - Values
 * @param conf - Confidence level of the limits (default `0.95`)
 * @param m - Order of the numerator
 * @param n - Order of the denominator
 * @param options - `Stdy`, `LBUB`, `Acc`, `scale`
 * @returns Rows `[value, lower limit, upper limit]` for `p0 ... pm, q1 ... qn`
 *
 * @example
 * rationalfitnp(vx, vy, 0.95, 2, 2);
 */
export function rationalfitnp(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  conf = 0.95,
  m?: number,
  n?: number,
  options: RationalFitOptions = {}
): CoefficientRow[] {
  return rationalRegression('rationalfitnp', vx, vy, conf, m, n, options, true);
}
