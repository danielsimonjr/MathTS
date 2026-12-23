import { digammaScalar, _lgamma } from '@danielsimonjr/mathts-core/special';
import { type MultivariateDistribution, type f64 } from '../types.js';
import { averageOverScale } from './scale-average.js';
import { gammaSampleRng } from '../../probability-laws/gamma-sample.js';
import { tDist } from '../student-t.js';
import { multivariateNormal } from '../multivariate-normal.js';
import {
  normalRectangle,
  type MvnCdfOptions,
  type RectangleProbability,
} from './normal-orthant.js';
import { studentLattice } from './student-lattice.js';
import { vectorSampler } from './vector-sampler.js';

/** A multivariate Student t distribution. */
export interface MultivariateTDistribution extends MultivariateDistribution {
  /** Location vector. */
  readonly loc: number[];
  /** Scale (shape) matrix; the covariance is `df/(df - 2)` times it. */
  readonly shape: number[][];
  /** Degrees of freedom; `Infinity` is the normal law. */
  readonly df: number;
  /**
   * `P(X <= x)`, or `P(lower < X <= x)` with `options.lower`. Up to three dimensions the error is
   * about 1e-12; from four on it is an estimate with the absolute error `options.absTol`.
   */
  cdf: (x: ArrayLike<number>, options?: MvnCdfOptions) => f64;
  /** Synchronous sampling. */
  sampleWith: NonNullable<MultivariateDistribution['sampleWith']>;
}

/**
 * Probability that a multivariate t vector is in the rectangle `lower < x < upper`.
 *
 * The vector is `loc + Z / s` with `Z` normal and `df s^2` chi-square, so the value is the normal
 * rectangle probability of the limits scaled by `s`, averaged over `s`. Up to three dimensions the
 * average is an adaptive integral over `ln s`; from four on see `student-lattice.ts`.
 */
export function studentRectangle(
  loc: readonly f64[],
  shape: readonly (readonly f64[])[],
  df: number,
  lower: readonly f64[],
  upper: readonly f64[],
  options: MvnCdfOptions = {}
): RectangleProbability {
  if (df === Infinity) return normalRectangle(loc, shape, lower, upper, options);
  if ([...lower, ...upper].some(Number.isNaN)) return { value: NaN, error: NaN };
  const sd = shape.map((row, i) => Math.sqrt(row[i]));
  const a = lower.map((v, i) => (v - loc[i]) / sd[i]);
  const b = upper.map((v, i) => (v - loc[i]) / sd[i]);
  if (a.some((v, i) => !(b[i] > v))) return { value: 0, error: 0 };
  const active = a.map((_, i) => i).filter((i) => a[i] !== -Infinity || b[i] !== Infinity);
  if (active.length === 0) return { value: 1, error: 0 };
  if (active.length === 1) {
    const [lo, hi] = [a[active[0]], b[active[0]]];
    const law = tDist(df);
    // Subtract in the tail that the interval is in, so a far interval keeps its digits.
    return { value: lo > 0 ? law.sf(lo) - law.sf(hi) : law.cdf(hi) - law.cdf(lo), error: 1e-15 };
  }
  const zero = active.map(() => 0);
  const corr = active.map((i) => active.map((j) => shape[i][j] / (sd[i] * sd[j])));
  const scaled = (limits: readonly f64[], s: f64): f64[] =>
    active.map((i) => (Number.isFinite(limits[i]) ? limits[i] * s : limits[i]));

  if (active.length <= 3) {
    const value = averageOverScale(
      (s) => normalRectangle(zero, corr, scaled(a, s), scaled(b, s)).value,
      df
    );
    return { value: Math.min(1, value), error: 1e-12 };
  }

  // u = ln s has the log density c + df (u - exp(2 u) / 2), with the mode 0 and curvature 2 df.
  const c = Math.LN2 + (df / 2) * Math.log(df / 2) - _lgamma(df / 2);
  const density = (u: f64): f64 => Math.exp(c + df * (u - Math.exp(2 * u) / 2));
  // Outside these ends the density is below exp(-40) of its maximum.
  const end = (side: -1 | 1): f64 => {
    const inside = (r: f64): boolean => side * r - Math.exp(2 * side * r) / 2 + 0.5 > -40 / df;
    let r = 1 / Math.sqrt(df);
    while (inside(r)) r *= 1.25;
    return side * r;
  };
  const left = end(-1);
  const right = end(1);

  return studentLattice(
    active.map((i) => a[i]),
    active.map((i) => b[i]),
    corr,
    { density, left, right },
    options
  );
}

/**
 * Create a multivariate Student t distribution object.
 *
 * SciPy: `scipy.stats.multivariate_t(loc, shape, df)`; Wolfram: `MultivariateTDistribution`.
 *
 * @param loc - Location vector
 * @param shape - Symmetric positive definite scale matrix
 * @param df - Degrees of freedom > 0 (`Infinity` for the normal law)
 * @returns A {@link MultivariateTDistribution}
 *
 * @example
 * ```ts
 * multivariateTDist([0, 0], [[1, 0], [0, 1]], 2).pdf([0, 0]); // 0.15915494309189535
 * ```
 */
export function multivariateTDist(
  loc: number[],
  shape: number[][],
  df: number
): MultivariateTDistribution {
  const fn = 'multivariateTDist';
  if (typeof df !== 'number') throw new TypeError(`${fn}: df must be a number`);
  if (!(df > 0)) throw new RangeError(`${fn}: df must be positive`);
  // The normal object checks loc and shape, and gives the quadratic form and ln det.
  const normal = multivariateNormal(loc, shape);
  const k = normal.mean.length;
  const logAtLoc = normal.logpdf(normal.mean);
  const logDet = -2 * logAtLoc - k * Math.log(2 * Math.PI);
  const logC = _lgamma((df + k) / 2) - _lgamma(df / 2) - (k / 2) * Math.log(df * Math.PI);
  const logpdf = (x: number[]): f64 => {
    if (x.length !== k) throw new RangeError(`${fn}: x must have length ${k}`);
    if (df === Infinity) return normal.logpdf(x);
    const quad = 2 * (logAtLoc - normal.logpdf(x));
    return logC - logDet / 2 - ((df + k) / 2) * Math.log1p(quad / df);
  };
  const factor = df > 2 ? (df === Infinity ? 1 : df / (df - 2)) : NaN;
  return {
    loc: normal.mean,
    shape: normal.cov,
    df,
    mean: normal.mean.map((v) => (df > 1 ? v : NaN)),
    cov: normal.cov.map((row) => row.map((v) => v * factor)),
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    cdf: (x, options = {}) => {
      const upper = Array.from(x);
      const lower = options.lower ? Array.from(options.lower) : upper.map(() => -Infinity);
      if (upper.length !== k || lower.length !== k) {
        throw new RangeError(`${fn}: x and lower must have length ${k}`);
      }
      return studentRectangle(normal.mean, normal.cov, df, lower, upper, options).value;
    },
    entropy: () => {
      if (df === Infinity) return normal.entropy();
      const half = (df + k) / 2;
      return -logC + logDet / 2 + half * (digammaScalar(half) - digammaScalar(df / 2));
    },
    sampleWith: vectorSampler((uniform) => {
      const z = normal.sampleWith?.(uniform) ?? [];
      if (df === Infinity) return z;
      const s = Math.sqrt((2 * gammaSampleRng(df / 2, uniform)) / df);
      return z.map((v, i) => normal.mean[i] + (v - normal.mean[i]) / s);
    }),
  };
}
