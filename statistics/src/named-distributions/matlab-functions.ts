/**
 * The MATLAB Statistics Toolbox names `*rnd`, `*pdf`, `*cdf`, `*inv` and `*stat` of the families in
 * this package. Parameters broadcast, and an invalid parameter value gives `NaN` at its position.
 *
 * Every `*rnd` function takes its parameters (numbers or arrays), then an optional size (`n` for
 * `n x n`, `m, n, ...` or `[m, n, ...]`), then optional `{ seed }` or `{ stream }`. It draws from
 * the global stream that `rng(seed)` sets.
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

/**
 * Normal random numbers: `normrnd(mu, sigma, ...size)`. `sigma = 0` gives `mu`.
 *
 * @example
 * ```ts
 * normrnd([0, 100], 1, { seed: 1 }); // two numbers, near 0 and near 100
 * ```
 */
export const normrnd = randomFunction('normrnd', MATLAB_FAMILIES.normal);
/** Uniform random numbers on `(a, b)`: `unifrnd(a, b, ...size)`. */
export const unifrnd = randomFunction('unifrnd', MATLAB_FAMILIES.uniform);
/** Beta random numbers: `betarnd(a, b, ...size)`. */
export const betarnd = randomFunction('betarnd', MATLAB_FAMILIES.beta);
/** Binomial random numbers: `binornd(n, p, ...size)`. */
export const binornd = randomFunction('binornd', MATLAB_FAMILIES.binomial);
/** Chi-square random numbers for any real `nu > 0`: `chi2rnd(nu, ...size)`. */
export const chi2rnd = randomFunction('chi2rnd', MATLAB_FAMILIES.chiSquare);
/** Type I (minimum) extreme value random numbers: `evrnd(mu, sigma, ...size)`. */
export const evrnd = randomFunction('evrnd', MATLAB_FAMILIES.extremeValue);
/** Exponential random numbers with the *mean* `mu`: `exprnd(mu, ...size)`. */
export const exprnd = randomFunction('exprnd', MATLAB_FAMILIES.exponential);
/** F random numbers: `frnd(nu1, nu2, ...size)`. */
export const frnd = randomFunction('frnd', MATLAB_FAMILIES.f);
/** Gamma random numbers with the shape `a` and the *scale* `b`: `gamrnd(a, b, ...size)`. */
export const gamrnd = randomFunction('gamrnd', MATLAB_FAMILIES.gamma);
/** Geometric random numbers, the failures before a success (from 0): `geornd(p, ...size)`. */
export const geornd = randomFunction('geornd', MATLAB_FAMILIES.geometric);
/** Generalized extreme value random numbers: `gevrnd(k, sigma, mu, ...size)`. */
export const gevrnd = randomFunction('gevrnd', MATLAB_FAMILIES.generalizedExtremeValue);
/** Generalized Pareto random numbers: `gprnd(k, sigma, theta, ...size)`. */
export const gprnd = randomFunction('gprnd', MATLAB_FAMILIES.generalizedPareto);
/**
 * Hypergeometric random numbers: `hygernd(M, K, N, ...size)` for `N` draws from `M` items of which
 * `K` are successes.
 */
export const hygernd = randomFunction('hygernd', MATLAB_FAMILIES.hypergeometric);

/** Chi-square quantile: `chi2inv(p, nu)`. */
export const chi2inv = quantileFunction('chi2inv', MATLAB_FAMILIES.chiSquare);

/**
 * Geometric distribution function of the failures before a success: `geocdf(x, p)`, or
 * `geocdf(x, p, 'upper')` for the upper tail.
 *
 * @example
 * ```ts
 * geocdf(0, 0.25); // 0.25
 * ```
 */
export const geocdf = distributionFunction('geocdf', MATLAB_FAMILIES.geometric);
/** Geometric quantile (failures, from 0): `geoinv(y, p)`. */
export const geoinv = quantileFunction('geoinv', MATLAB_FAMILIES.geometric);
/** Mean and variance of the geometric distribution (failures): `geostat(p)`. */
export const geostat = statisticsFunction('geostat', MATLAB_FAMILIES.geometric);

/** Generalized extreme value quantile: `gevinv(p, k, sigma, mu)`, by default `0, 1, 0`. */
export const gevinv = quantileFunction('gevinv', MATLAB_FAMILIES.generalizedExtremeValue);
/** Mean and variance of the generalized extreme value distribution: `gevstat(k, sigma, mu)`. */
export const gevstat = statisticsFunction('gevstat', MATLAB_FAMILIES.generalizedExtremeValue);

/** Generalized Pareto distribution function: `gpcdf(x, k, sigma, theta)`, optionally `'upper'`. */
export const gpcdf = distributionFunction('gpcdf', MATLAB_FAMILIES.generalizedPareto);
/** Generalized Pareto quantile: `gpinv(p, k, sigma, theta)`. */
export const gpinv = quantileFunction('gpinv', MATLAB_FAMILIES.generalizedPareto);
/** Generalized Pareto density: `gppdf(x, k, sigma, theta)`. */
export const gppdf = densityFunction('gppdf', MATLAB_FAMILIES.generalizedPareto);
/** Mean and variance of the generalized Pareto distribution: `gpstat(k, sigma, theta)`. */
export const gpstat = statisticsFunction('gpstat', MATLAB_FAMILIES.generalizedPareto);
