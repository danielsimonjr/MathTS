/**
 * Standalone distribution CDF / quantile functions (Wave B / bridge C4).
 *
 * The distribution *objects* (`normalDist(μ,σ)`, `chiSquaredDist(k)`, …) already
 * expose `.cdf`/`.quantile`/`.pdf` — backed by the accurate `betainc`/`gammainc`/
 * `erfcScalar` primitives. These free functions are thin wrappers giving the
 * SciPy-style standalone surface (`chi2.cdf(x, k)` → `chiSquaredCDF(x, k)`) and the
 * quantile symmetry the gap analysis flagged (`normalCDF` existed; `normalQuantile`
 * did not). No distribution math is re-implemented here.
 */
import { normalDist as normal } from '../families/normal.js';
import { tDist as studentT } from '../families/student-t.js';
import { chiSquaredDist as chiSquared } from '../families/chi-squared.js';
import { fDist as fisherF } from '../families/fisher-f.js';
import { gammaDist as gammaD, type GammaDistOptions } from '../families/gamma.js';
import { betaDist as betaD } from '../families/beta.js';
import { betaincClosedScalar, gammaincpScalar } from '@danielsimonjr/mathts-core/special';

/** True when any argument is NaN. The distribution constructors throw on a NaN parameter. */
function nanIn(...xs: number[]): boolean {
  return xs.some((x) => Number.isNaN(x));
}

/** Standard (or general) normal quantile (inverse CDF). */
export const normalQuantile = (p: number, mu = 0, sigma = 1): number =>
  normal(mu, sigma).quantile(p);

/** Student-t CDF and quantile with `df` degrees of freedom. */
export const studentTCDF = (x: number, df: number): number => studentT(df).cdf(x);
export const studentTQuantile = (p: number, df: number): number =>
  nanIn(p, df) ? NaN : studentT(df).quantile(p);

/** Chi-squared PDF / CDF / quantile with `df` degrees of freedom. */
export const chiSquaredCDF = (x: number, df: number): number => chiSquared(df).cdf(x);
export const chiSquaredQuantile = (p: number, df: number): number => chiSquared(df).quantile(p);

/**
 * Chi-square survival function P(X > x) with `df` degrees of freedom, computed directly
 * in the tail as Q(df/2, x/2). `1 - chiSquaredCDF(x, df)` rounds a far tail to 0.
 */
export const chiSquaredSF = (x: number, df: number): number => {
  if (!(df > 0) || Number.isNaN(x)) return NaN;
  if (x <= 0) return 1;
  return gammaincpScalar(df / 2, x / 2);
};

/** F-distribution CDF / quantile with `d1`, `d2` degrees of freedom. */
export const fCDF = (x: number, d1: number, d2: number): number => fisherF(d1, d2).cdf(x);
export const fQuantile = (p: number, d1: number, d2: number): number =>
  nanIn(p, d1, d2) ? NaN : fisherF(d1, d2).quantile(p);

/**
 * F survival function P(X > x) with `d1`, `d2` degrees of freedom, computed directly
 * in the tail as I_{d2/(d2 + d1·x)}(d2/2, d1/2). `1 - fCDF(x, d1, d2)` rounds a far
 * tail to 0.
 */
export const fSF = (x: number, d1: number, d2: number): number => {
  if (!(d1 > 0) || !(d2 > 0) || Number.isNaN(x)) return NaN;
  if (x <= 0) return 1;
  if (x === Number.POSITIVE_INFINITY) return 0;
  const s = d2 + d1 * x;
  return betaincClosedScalar(d2 / s, d2 / 2, d1 / 2, (d1 * x) / s);
};

/**
 * Gamma CDF / quantile (shape `k`, rate `θ⁻¹`).
 * A non-finite argument returns NaN. `gammaDist` throws on invalid parameters;
 * this free function keeps the plain-scalar NaN contract.
 */
export const gammaCDF = (x: number, shape: number, rate: number | GammaDistOptions = 1): number =>
  !Number.isFinite(shape) || (typeof rate === 'number' && !Number.isFinite(rate)) || Number.isNaN(x)
    ? NaN
    : gammaD(shape, rate).cdf(x);
export const gammaQuantile = (
  p: number,
  shape: number,
  rate: number | GammaDistOptions = 1
): number =>
  nanIn(p, shape) || (typeof rate === 'number' && Number.isNaN(rate))
    ? NaN
    : gammaD(shape, rate).quantile(p);

/** Beta CDF / quantile with shape parameters `a`, `b`. */
export const betaCDF = (x: number, a: number, b: number): number => betaD(a, b).cdf(x);
export const betaQuantile = (p: number, a: number, b: number): number => betaD(a, b).quantile(p);

// --- Distribution breadth (Wave D): closed-form heavy-tail / location families ---

// A scale that is not positive gives NaN, as a probability outside [0, 1] does.

/** Cauchy (Lorentz) PDF / CDF / quantile — location `x0`, scale `gamma`. */
export const cauchyPDF = (x: number, x0 = 0, gamma = 1): number =>
  gamma > 0 ? 1 / (Math.PI * gamma * (1 + ((x - x0) / gamma) ** 2)) : NaN;
/** Cauchy CDF; `atan2` keeps the relative precision of the lower tail. */
export const cauchyCDF = (x: number, x0 = 0, gamma = 1): number =>
  gamma > 0 ? Math.atan2(1, -(x - x0) / gamma) / Math.PI : NaN;
/** Cauchy quantile; near 0 and 1 the cotangent of the small tail angle replaces `tan`. */
export const cauchyQuantile = (p: number, x0 = 0, gamma = 1): number => {
  if (!(p >= 0 && p <= 1 && gamma > 0)) return NaN;
  if (p < 0.25) return x0 - gamma / Math.tan(Math.PI * p);
  if (p > 0.75) return x0 + gamma / Math.tan(Math.PI * (1 - p));
  return x0 + gamma * Math.tan(Math.PI * (p - 0.5));
};

/** Laplace (double-exponential) PDF / CDF / quantile — location `mu`, scale `b`. */
export const laplacePDF = (x: number, mu = 0, b = 1): number =>
  b > 0 ? Math.exp(-Math.abs(x - mu) / b) / (2 * b) : NaN;
/** Laplace CDF. */
export const laplaceCDF = (x: number, mu = 0, b = 1): number => {
  if (!(b > 0)) return NaN;
  return x < mu ? 0.5 * Math.exp((x - mu) / b) : 1 - 0.5 * Math.exp(-(x - mu) / b);
};
/** Laplace quantile. */
export const laplaceQuantile = (p: number, mu = 0, b = 1): number => {
  if (!(b > 0)) return NaN;
  return p < 0.5 ? mu + b * Math.log(2 * p) : mu - b * Math.log(2 - 2 * p);
};

/** Logistic PDF / CDF / quantile — location `mu`, scale `s`. */
export const logisticPDF = (x: number, mu = 0, s = 1): number => {
  if (!(s > 0)) return NaN;
  // The density is even; the exponential of a negative number does not overflow.
  const e = Math.exp(-Math.abs(x - mu) / s);
  return e / (s * (1 + e) ** 2);
};
/** Logistic CDF. */
export const logisticCDF = (x: number, mu = 0, s = 1): number =>
  s > 0 ? 1 / (1 + Math.exp(-(x - mu) / s)) : NaN;
/** Logistic quantile (scaled logit); near `p = 1/2` as `2 atanh(2p - 1)`, which does not cancel. */
export const logisticQuantile = (p: number, mu = 0, s = 1): number => {
  if (!(s > 0)) return NaN;
  const logit = Math.abs(p - 0.5) < 0.25 ? 2 * Math.atanh(2 * p - 1) : Math.log(p / (1 - p));
  return mu + s * logit;
};

/**
 * Two-sided p-value of a Student-t statistic `t` with `df` degrees of freedom,
 * computed DIRECTLY in the tail as the regularized incomplete beta
 * `I_{df/(df+t²)}(df/2, 1/2)`. `2·(1 − studentTCDF(|t|, df))` rounds a far
 * tail to 0, and a steep regression's slope test IS that tail.
 */
export function studentTTwoSidedP(t: number, df: number): number {
  if (!(df > 0)) return NaN;
  if (Number.isNaN(t)) return NaN;
  if (!Number.isFinite(t)) return 0;
  if (t === 0) return 1;
  return betaincClosedScalar(df / (df + t * t), df / 2, 0.5, (t * t) / (df + t * t));
}
