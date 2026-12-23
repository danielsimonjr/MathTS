import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type f64 } from '../families/types.js';
import { tDist } from '../families/student-t.js';
import { normalIsfStd, normalQuantileStdAccurate } from '../families/family-core/tail-math.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { nearcorr } from '../correlation-measures/correlation-extra.js';
import { kendallTau } from '../descriptive-measures/descriptive-stats.js';
import {
  invertPositiveDefinite,
  minimizeLikelihood,
  numericHessian,
} from '../named-distributions/maximum-likelihood.js';
import { copulaOf, familyArg, pointsArg, type CopulaFamily } from './copula-functions.js';
import { parameterFromRank } from './rank-correlations.js';

/** Options of {@link copulafit}. */
export interface CopulafitOptions {
  /** Significance level of the limits: the confidence is `1 - alpha` (default 0.05). */
  alpha?: number;
  /**
   * `'ML'` (default) maximizes the likelihood over all parameters. `'ApproximateML'`, for the
   * Gaussian and t copulas, is faster for many points: the correlations are the Pearson correlations
   * of the normal scores for the Gaussian copula, and `sin(pi tau / 2)` with Kendall's `tau` for the
   * t copula, where only `nu` maximizes the likelihood.
   */
  method?: 'ML' | 'ApproximateML';
}

/** Fit of a Gaussian copula. */
export interface GaussianCopulaFit {
  /** Correlation matrix. */
  rho: number[][];
  /** Negative log-likelihood of the points. */
  negativeLogLikelihood: number;
}

/** Fit of a t copula. */
export interface StudentCopulaFit extends GaussianCopulaFit {
  /** Degrees of freedom; `Infinity` when the likelihood is that of a Gaussian copula at best. */
  nu: number;
  /** Lower and upper limit of `nu`: normal limits of `ln nu`; NaN when `nu` is infinite. */
  nuci: [number, number];
}

/** Fit of a Clayton, Frank or Gumbel copula. */
export interface ArchimedeanCopulaFit {
  /** The parameter. */
  param: number;
  /** Lower and upper limit: normal limits, cut to the parameter space; NaN at its end. */
  paramci: [number, number];
  /** Negative log-likelihood of the points. */
  negativeLogLikelihood: number;
}

type Matrix = f64[][];

const identity = (d: number): Matrix =>
  Array.from({ length: d }, (_, i) => Array.from({ length: d }, (__, j) => (i === j ? 1 : 0)));

/** Logarithm of the determinant of a positive definite matrix. */
function logDeterminant(matrix: Matrix): f64 {
  // The diagonal of the Cholesky factor holds the square roots of the pivots.
  const L: Matrix = matrix.map(() => []);
  let sum = 0;
  matrix.forEach((row, i) => {
    for (let j = 0; j <= i; j++) {
      let s = row[j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j];
    }
    sum += 2 * Math.log(L[i][i]);
  });
  return sum;
}

/** Elliptical log-likelihood of scores `x` in the correlation matrix, without its margins. */
interface CorrelationObjective {
  /** Value at `R`. */
  value: f64;
  /** Inverse of `R`. */
  K: Matrix;
  /** `K S K` for the (weighted) second moments `S` of the scores. */
  M: Matrix;
  /** Extra Hessian term from the weights, by pairs; absent for the Gaussian copula. */
  curvature?: (i: number, j: number, k: number, l: number) => f64;
}

/** Evaluate `n/2 ln|R| + sum rho_nu(x' K x)`; `null` when `R` is not positive definite. */
function correlationObjective(x: Matrix, R: Matrix, nu: f64): CorrelationObjective | null {
  const K = invertPositiveDefinite(R);
  if (!K) return null;
  const [n, d] = [x.length, R.length];
  const M = identity(d).map((row) => row.map(() => 0));
  const scores: { y: f64[]; weight: f64 }[] = [];
  let value = (n / 2) * logDeterminant(R);
  for (const point of x) {
    const y = K.map((row) => row.reduce((acc, v, j) => acc + v * point[j], 0));
    const q = y.reduce((acc, v, j) => acc + v * point[j], 0);
    const weight = nu === Infinity ? 1 : (nu + d) / (nu + q);
    value += nu === Infinity ? q / 2 : ((nu + d) / 2) * Math.log1p(q / nu);
    for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) M[i][j] += (weight * y[i] * y[j]) / n;
    scores.push({ y, weight });
  }
  if (nu === Infinity) return { value, K, M };
  return {
    value,
    K,
    M,
    curvature: (i, j, k, l) =>
      (-2 * scores.reduce((a, { y, weight }) => a + weight ** 2 * y[i] * y[j] * y[k] * y[l], 0)) /
      (nu + d),
  };
}

/** Correlation matrix that maximizes the likelihood of the scores, for fixed `nu`. */
function solveCorrelation(fn: string, x: Matrix, start: Matrix, nu: f64): Matrix {
  const [n, d] = [x.length, start.length];
  const pairs: [number, number][] = [];
  for (let i = 0; i < d; i++) for (let j = 0; j < i; j++) pairs.push([i, j]);
  let R = start;
  let at = correlationObjective(x, R, nu);
  let last = Infinity;
  for (let iteration = 0; at && iteration < 200; iteration++) {
    const { K, M, curvature, value } = at;
    const gradient = pairs.map(([i, j]) => n * (K[i][j] - M[i][j]));
    const cross = (A: Matrix, B: Matrix, [i, j]: number[], [k, l]: number[]): f64 =>
      A[i][k] * B[l][j] + A[i][l] * B[k][j];
    const expected = pairs.map((p) => pairs.map((q) => n * cross(K, K, p, q)));
    const observed = pairs.map((p, a) =>
      pairs.map(
        (q, b) =>
          n * (cross(K, M, p, q) + cross(M, K, p, q)) -
          expected[a][b] +
          (curvature?.(p[0], p[1], q[0], q[1]) ?? 0)
      )
    );
    // The expected information of the Gaussian copula is always positive definite.
    const inverse = invertPositiveDefinite(observed) ?? invertPositiveDefinite(expected);
    if (!inverse) break;
    const step = inverse.map((row) => -row.reduce((acc, v, b) => acc + v * gradient[b], 0));
    const decrement = -step.reduce((acc, v, a) => acc + v * gradient[a], 0);
    const near = decrement < 1e-8;
    if (near && !(decrement > 0 && decrement < last)) return R;
    last = near ? decrement : Infinity;
    let accepted = false;
    for (let scale = 1; scale > 1e-9; scale /= 2) {
      const trial = R.map((row) => row.slice());
      pairs.forEach(([i, j], a) => {
        trial[i][j] += scale * step[a];
        trial[j][i] = trial[i][j];
      });
      const next = correlationObjective(x, trial, nu);
      if (next && (near || next.value <= value - 1e-4 * scale * decrement)) {
        [R, at] = [trial, next];
        accepted = true;
        break;
      }
    }
    if (!accepted) break;
  }
  throw new RangeError(`${fn}: the likelihood has no maximum for these points`);
}

/** Pearson correlations of the columns. */
function pearson(x: Matrix): Matrix {
  const d = x[0].length;
  const mean = identity(d).map((_, j) => x.reduce((acc, row) => acc + row[j], 0) / x.length);
  const moment = (i: number, j: number): f64 =>
    x.reduce((acc, row) => acc + (row[i] - mean[i]) * (row[j] - mean[j]), 0);
  const sd = mean.map((_, j) => Math.sqrt(moment(j, j)));
  return mean.map((_, i) => mean.map((__, j) => (i === j ? 1 : moment(i, j) / (sd[i] * sd[j]))));
}

/** `sin(pi tau / 2)` for each pair, moved to a positive definite matrix when it is not one. */
function kendallCorrelation(u: Matrix): Matrix {
  const columns = u[0].map((_, j) => u.map((row) => row[j]));
  const R = columns.map((a, i) =>
    columns.map((b, j) =>
      i === j ? 1 : parameterFromRank('t', 'Kendall', kendallTau(a, b), Infinity)
    )
  );
  const inside = R.map((row, i) => row.map((v, j) => (i === j ? 1 : 0.999 * v)));
  if (invertPositiveDefinite(R)) return R;
  if (invertPositiveDefinite(inside)) return inside;
  return nearcorr(R).map((row, i) => row.map((v, j) => (i === j ? 1 : 0.999 * v)));
}

function gaussianFit(fn: string, u: Matrix, approximate: boolean): GaussianCopulaFit {
  const x = u.map((row) => row.map(normalQuantileStdAccurate));
  const start = pearson(x);
  const rho = approximate ? start : solveCorrelation(fn, x, start, Infinity);
  const at = correlationObjective(x, rho, Infinity);
  if (!at) throw new RangeError(`${fn}: the correlation matrix of the points is singular`);
  const margins = x.reduce((acc, row) => acc + row.reduce((a, v) => a + (v * v) / 2, 0), 0);
  return { rho, negativeLogLikelihood: at.value - margins };
}

/** Derivative at 0 from three central differences, with an error of order `h^6`. */
function slopeAtZero(f: (t: number) => number, h: number): number {
  const d = (s: number): number => (f(s) - f(-s)) / (2 * s);
  const [a, b, c] = [d(h), d(h / 2), d(h / 4)];
  return (16 * ((4 * c - b) / 3) - (4 * b - a) / 3) / 15;
}

function studentFit(fn: string, u: Matrix, approximate: boolean, alpha: number): StudentCopulaFit {
  const [n, d] = [u.length, u[0].length];
  const initial = kendallCorrelation(u);
  const scores = (nu: f64): Matrix => {
    if (nu === Infinity) return u.map((row) => row.map(normalQuantileStdAccurate));
    const { quantile } = tDist(nu);
    return u.map((row) => row.map(quantile));
  };
  const value = (nu: f64, R: Matrix): f64 => {
    const x = scores(nu);
    const at = correlationObjective(x, R, nu);
    if (!at) return Infinity;
    const constant = _lgamma((nu + d) / 2) + (d - 1) * _lgamma(nu / 2) - d * _lgamma((nu + 1) / 2);
    const margins = x.reduce(
      (acc, row) => acc + row.reduce((a, v) => a + Math.log1p((v * v) / nu), 0),
      0
    );
    return at.value - n * constant - ((nu + 1) / 2) * margins;
  };
  let near = initial;
  const correlationAt = (s: number): Matrix => {
    if (!approximate) near = solveCorrelation(fn, scores(Math.exp(s)), near, Math.exp(s));
    return near;
  };
  /** Derivative of the profile likelihood in `s = ln nu` (the correlations are at their optimum). */
  const slope = (s: number): number => {
    const R = correlationAt(s);
    return slopeAtZero((t) => value(Math.exp(s + t), R), 0.04);
  };

  // Lowest point of a grid from nu = 0.1 to nu = 10^4, at which a t copula is a Gaussian one.
  const grid = Array.from({ length: 24 }, (_, i) => Math.log(0.1) + 0.5 * i);
  const values = grid.map((s) => value(Math.exp(s), initial));
  let index = values.reduce((best, v, i) => (v < values[best] ? i : best), 0);
  let [lo, flo] = [grid[index], slope(grid[index])];
  const direction = flo > 0 ? -1 : 1;
  let [hi, fhi] = [lo, flo];
  while (Math.sign(fhi) === Math.sign(flo) && fhi !== 0) {
    index += direction;
    if (index < 0) throw new RangeError(`${fn}: the likelihood has no maximum with nu above 0.1`);
    if (index >= grid.length) {
      const gaussian = gaussianFit(fn, u, approximate);
      const rho = approximate ? initial : gaussian.rho;
      const x = scores(Infinity);
      const margins = x.reduce((acc, row) => acc + row.reduce((a, v) => a + (v * v) / 2, 0), 0);
      return {
        rho,
        nu: Infinity,
        nuci: [NaN, NaN],
        negativeLogLikelihood:
          (correlationObjective(x, rho, Infinity)?.value ?? Infinity) - margins,
      };
    }
    [lo, flo] = [hi, fhi];
    hi = grid[index];
    fhi = slope(hi);
  }
  // Illinois rule on the slope.
  let s = fhi === 0 ? hi : lo;
  for (let i = 0; i < 60 && Math.abs(hi - lo) > 1e-11 && flo !== 0 && fhi !== 0; i++) {
    const next = i % 5 === 4 ? (lo + hi) / 2 : hi - (fhi * (hi - lo)) / (fhi - flo);
    const f = slope(next);
    const moved = Math.abs(next - s);
    s = next;
    if (Math.sign(f) === Math.sign(fhi)) {
      [hi, fhi] = [next, f];
      flo /= 2;
    } else {
      [lo, flo] = [hi, fhi];
      [hi, fhi] = [next, f];
    }
    if (f === 0 || moved < 1e-11) break;
  }
  const nu = Math.exp(s);
  const rho = correlationAt(s).map((row) => row.slice());
  const curvature = slopeAtZero((t) => slope(s + t), 0.08);
  const factor = Math.exp(normalIsfStd(alpha / 2) / Math.sqrt(curvature));
  return {
    rho,
    nu,
    nuci: curvature > 0 ? [nu / factor, nu * factor] : [NaN, NaN],
    negativeLogLikelihood: value(nu, rho),
  };
}

function archimedeanFit(
  fn: string,
  family: 'clayton' | 'frank' | 'gumbel',
  u: Matrix,
  alpha: number
): ArchimedeanCopulaFit {
  const d = u[0].length;
  // Distance from independence: positive, except for the Frank copula of two coordinates.
  const origin = family === 'gumbel' ? 1 : 0;
  const isSigned = family === 'frank' && d === 2;
  const objective = (t: number): number => {
    if (!Number.isFinite(t) || (!isSigned && t < 0)) return Infinity;
    const copula = copulaOf(fn, family, origin + t, Infinity, d);
    return u.reduce((acc, point) => acc - (copula.logpdf?.(point) ?? NaN), 0);
  };
  if (!isSigned && !(objective(1e-5) < objective(0))) {
    return { param: origin, paramci: [NaN, NaN], negativeLogLikelihood: objective(0) };
  }
  const taus = u[0].flatMap((_, j) =>
    u[0].slice(0, j).map((__, i) =>
      kendallTau(
        u.map((row) => row[i]),
        u.map((row) => row[j])
      )
    )
  );
  const tau = taus.reduce((a, b) => a + b, 0) / taus.length;
  const bounded = Math.max(isSigned ? -0.95 : 0.02, Math.min(0.95, tau || 0.02));
  const start = parameterFromRank(family, 'Kendall', bounded, Infinity) - origin;
  const [t] = minimizeLikelihood(([v]) => objective(v), [start], [isSigned ? 'real' : 'log']);
  const value = objective(t);
  const step = 0.02 * Math.max(Math.abs(t), isSigned ? 0.5 : 0);
  const [[information]] = numericHessian(([v]) => objective(v), [t], [step]);
  if (!Number.isFinite(value) || !(information > 0) || Math.abs(t) > 1e8) {
    throw new RangeError(`${fn}: the likelihood has no maximum for these points`);
  }
  const half = normalIsfStd(alpha / 2) / Math.sqrt(information);
  const lowest = isSigned ? -Infinity : 0;
  return {
    param: origin + t,
    paramci: [origin + Math.max(lowest, t - half), origin + t + half],
    negativeLogLikelihood: value,
  };
}

/**
 * Fit a copula to points in the unit cube by maximum likelihood (MATLAB `copulafit`).
 *
 * The coordinates must be uniform: apply the distribution function of each marginal law to the data
 * first, a fitted one or the ranks divided by `n + 1`. MATLAB has the Clayton, Frank and Gumbel
 * copulas for two coordinates; here any number is possible. For negative dependence the Clayton
 * and Gumbel fits are the independence copula (0 and 1).
 *
 * @param family - `'Gaussian'`, `'t'`, `'Clayton'`, `'Frank'` or `'Gumbel'`
 * @param u - Points, one row for each observation, with every coordinate in (0, 1)
 * @param options - `alpha` and `method`
 * @returns The estimates (see {@link GaussianCopulaFit}, {@link StudentCopulaFit} and
 *   {@link ArchimedeanCopulaFit})
 *
 * @example
 * ```ts
 * const u = copularnd('Clayton', 2, 500, { seed: 1 });
 * const { param, paramci } = copulafit('Clayton', u);
 * paramci[0] < param && param < paramci[1]; // true
 * ```
 */
export function copulafit(
  family: 'Gaussian',
  u: readonly ArrayLike<number>[],
  options?: CopulafitOptions
): GaussianCopulaFit;
export function copulafit(
  family: 't',
  u: readonly ArrayLike<number>[],
  options?: CopulafitOptions
): StudentCopulaFit;
export function copulafit(
  family: 'Clayton' | 'Frank' | 'Gumbel',
  u: readonly ArrayLike<number>[],
  options?: CopulafitOptions
): ArchimedeanCopulaFit;
export function copulafit(
  family: CopulaFamily,
  u: readonly ArrayLike<number>[],
  options: CopulafitOptions = {}
): GaussianCopulaFit | StudentCopulaFit | ArchimedeanCopulaFit {
  const fn = 'copulafit';
  const name = familyArg(fn, family);
  assertOptions(fn, options, ['alpha', 'method']);
  const { alpha = 0.05, method = 'ML' } = options;
  if (typeof alpha !== 'number') throw new TypeError(`${fn}: alpha must be a number`);
  if (!(alpha > 0 && alpha < 1)) throw new RangeError(`${fn}: alpha must be in (0, 1)`);
  if (method !== 'ML' && method !== 'ApproximateML') {
    throw new RangeError(`${fn}: method must be 'ML' or 'ApproximateML'`);
  }
  const points = pointsArg(fn, u);
  if (points.length < 2) throw new RangeError(`${fn}: u must have at least 2 points`);
  if (points[0].length < 2) throw new RangeError(`${fn}: a point must have at least 2 coordinates`);
  if (points.some((row) => row.some((v) => !(v > 0 && v < 1)))) {
    throw new RangeError(`${fn}: every coordinate must be in (0, 1)`);
  }
  if (name === 'gaussian') return gaussianFit(fn, points, method === 'ApproximateML');
  if (name === 't') return studentFit(fn, points, method === 'ApproximateML', alpha);
  if (method === 'ApproximateML') {
    throw new RangeError(`${fn}: 'ApproximateML' is for the Gaussian and t copulas`);
  }
  return archimedeanFit(fn, name, points, alpha);
}
