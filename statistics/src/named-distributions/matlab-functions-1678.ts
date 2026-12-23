/**
 * The MATLAB Statistics Toolbox names of issue #1678: random numbers of further families, and the
 * noncentral chi-square, F and t laws.
 *
 * Every `*rnd` function takes its parameters (numbers or arrays, which broadcast), then an optional
 * size (`n` for `n x n`, `m, n, ...` or `[m, n, ...]`), then optional `{ seed }` or `{ stream }`.
 * An invalid parameter value gives `NaN` at its position.
 *
 * @packageDocumentation
 */
import {
  densityFunction,
  distributionFunction,
  quantileFunction,
  randomFunction,
  statisticsFunction,
} from './family-functions.js';
import { MATLAB_FAMILIES } from './matlab-families.js';
import { SHAPE_FAMILIES } from './shape-family-names.js';

/**
 * Lognormal random numbers: `lognrnd(mu, sigma, ...size)`; `mu` and `sigma` are those of `ln x`.
 *
 * @example
 * ```ts
 * lognrnd([0, 10], 0.1, { seed: 1 }); // two numbers, near 1 and near e^10
 * ```
 */
export const lognrnd = /* @__PURE__ */ randomFunction('lognrnd', () => MATLAB_FAMILIES.lognormal);
/** Negative binomial random numbers (failures) for any real `R > 0`: `nbinrnd(R, p, ...size)`. */
export const nbinrnd = /* @__PURE__ */ randomFunction(
  'nbinrnd',
  () => MATLAB_FAMILIES.negativeBinomial
);
/** Poisson random numbers: `poissrnd(lambda, ...size)`. `lambda = 0` gives 0. */
export const poissrnd = /* @__PURE__ */ randomFunction('poissrnd', () => MATLAB_FAMILIES.poisson);
/** Rayleigh random numbers: `raylrnd(b, ...size)`. */
export const raylrnd = /* @__PURE__ */ randomFunction('raylrnd', () => MATLAB_FAMILIES.rayleigh);
/** Student t random numbers: `trnd(nu, ...size)`. */
export const trnd = /* @__PURE__ */ randomFunction('trnd', () => MATLAB_FAMILIES.studentT);
/** Random integers of `1 ... N` with equal probability: `unidrnd(N, ...size)`. */
export const unidrnd = /* @__PURE__ */ randomFunction(
  'unidrnd',
  () => MATLAB_FAMILIES.discreteUniform
);
/** Weibull random numbers with the *scale* `a` and the shape `b`: `wblrnd(a, b, ...size)`. */
export const wblrnd = /* @__PURE__ */ randomFunction('wblrnd', () => MATLAB_FAMILIES.weibull);

/** Noncentral F quantile: `ncfinv(p, nu1, nu2, delta)`. */
export const ncfinv = /* @__PURE__ */ quantileFunction('ncfinv', () => SHAPE_FAMILIES.noncentralF);
/**
 * Noncentral F density: `ncfpdf(x, nu1, nu2, delta)`.
 *
 * @example
 * ```ts
 * ncfpdf([0.5, 1], 5, 20, 10); // [0.0458..., 0.1433...]
 * ```
 */
export const ncfpdf = /* @__PURE__ */ densityFunction('ncfpdf', () => SHAPE_FAMILIES.noncentralF);
/** Noncentral F random numbers: `ncfrnd(nu1, nu2, delta, ...size)`. */
export const ncfrnd = /* @__PURE__ */ randomFunction('ncfrnd', () => SHAPE_FAMILIES.noncentralF);
/**
 * Mean and variance of the noncentral F law: `ncfstat(nu1, nu2, delta)`. The mean is infinite for
 * `nu2 <= 2` and the variance for `nu2 <= 4` (MATLAB shows `NaN` there).
 */
export const ncfstat = /* @__PURE__ */ statisticsFunction(
  'ncfstat',
  () => SHAPE_FAMILIES.noncentralF
);

/** Noncentral t quantile: `nctinv(p, nu, delta)`. */
export const nctinv = /* @__PURE__ */ quantileFunction('nctinv', () => SHAPE_FAMILIES.noncentralT);
/** Noncentral t density: `nctpdf(x, nu, delta)`. */
export const nctpdf = /* @__PURE__ */ densityFunction('nctpdf', () => SHAPE_FAMILIES.noncentralT);
/** Noncentral t random numbers: `nctrnd(nu, delta, ...size)`. */
export const nctrnd = /* @__PURE__ */ randomFunction('nctrnd', () => SHAPE_FAMILIES.noncentralT);
/**
 * Mean and variance of the noncentral t law: `nctstat(nu, delta)`. The mean is `NaN` for
 * `nu <= 1`, and the variance is infinite for `nu <= 2` (`NaN` for `nu <= 1`).
 */
export const nctstat = /* @__PURE__ */ statisticsFunction(
  'nctstat',
  () => SHAPE_FAMILIES.noncentralT
);

/** Noncentral chi-square quantile: `ncx2inv(p, nu, delta)`. */
export const ncx2inv = /* @__PURE__ */ quantileFunction(
  'ncx2inv',
  () => SHAPE_FAMILIES.noncentralChiSquare
);
/** Noncentral chi-square random numbers: `ncx2rnd(nu, delta, ...size)`. */
export const ncx2rnd = /* @__PURE__ */ randomFunction(
  'ncx2rnd',
  () => SHAPE_FAMILIES.noncentralChiSquare
);
/** Mean `nu + delta` and variance `2 (nu + 2 delta)`: `ncx2stat(nu, delta)`. */
export const ncx2stat = /* @__PURE__ */ statisticsFunction(
  'ncx2stat',
  () => SHAPE_FAMILIES.noncentralChiSquare
);

/**
 * Density of the Pearson system: `pearspdf(x, mu, sigma, skew, kurt)`. `kurt` is the kurtosis
 * (3 for the normal law), above `skew^2 + 1`. The type of the law is that of `pearsonDist`.
 *
 * @example
 * ```ts
 * pearspdf(0, 0, 1, 0, 3); // 0.3989422804014327
 * ```
 */
export const pearspdf = /* @__PURE__ */ densityFunction('pearspdf', () => SHAPE_FAMILIES.pearson);
/** Distribution function of the Pearson system: `pearscdf(x, mu, sigma, skew, kurt)`. */
export const pearscdf = /* @__PURE__ */ distributionFunction(
  'pearscdf',
  () => SHAPE_FAMILIES.pearson
);
/** Pearson random numbers: `pearsrnd(mu, sigma, skew, kurt, ...size)`. */
export const pearsrnd = /* @__PURE__ */ randomFunction('pearsrnd', () => SHAPE_FAMILIES.pearson);
