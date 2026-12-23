/**
 * Options and results of `polyfit`.
 *
 * @packageDocumentation
 */

import type { PolynomialOrder, RealVectorInput } from './helpers.js';

/** MATLAB-compatible fit structure `S` returned by `polyfit` when `full` or `normalize` is enabled. */
export interface PolyFitStructure {
  /** Upper-triangular factor `R` from the QR decomposition of the (weighted) Vandermonde matrix. */
  R: number[][];
  /** Degrees of freedom `max(0, n - (deg + 1))`. */
  df: number;
  /** 2-norm of the (weighted) residuals `||w * (y - y_hat)||_2`. */
  normr: number;
}

/** Options for `polyfit` (and the 4-argument form of `polyFit`). */
export interface PolyFitOptions {
  /** Weights `w[i]` applied to unsquared residuals `y[i] - y_hat[i]` (`w = 1/sigma`, matching NumPy). */
  w?: RealVectorInput;
  /** Relative cutoff for small singular values (default `x.length * Number.EPSILON`, matching NumPy). */
  rcond?: number;
  /** When `true`, return a full diagnostic {@link PolyFitResult} instead of just coefficients. */
  full?: boolean;
  /**
   * Covariance matrix option (matching `numpy.polyfit`):
   * - `true`: return covariance scaled by `chi2 / (n - (deg + 1))`
   * - `'unscaled'`: return unscaled `(V^T V)^(-1)` covariance
   * - `false` (default): omit covariance
   */
  cov?: boolean | 'unscaled';
  /**
   * Coefficient ordering: `'ascending'` (default, `numpy.polynomial.polynomial.polyfit` / MathTS)
   * or `'descending'` (`numpy.polyfit` / MATLAB `polyfit`).
   */
  order?: PolynomialOrder;
  /**
   * When `true`, center and scale `x` via `x_hat = (x - mean(x)) / std(x)` (sample std, `ddof = 1`)
   * and include `mu = [mean(x), std(x)]` and `S` in the returned {@link PolyFitResult}
   * (matching MATLAB `[p, S, mu] = polyfit(x, y, n)`).
   */
  normalize?: boolean;
}

/** Diagnostic result returned by `polyfit` when `full`, `cov`, or `normalize` is requested. */
export interface PolyFitResult {
  /** Fitted polynomial coefficients in the requested power order. */
  coefficients: number[];
  /**
   * Sum of squared (weighted) residuals `[rss]`, or `[]` when `rank < deg + 1` or
   * `x.length <= deg + 1` (matching NumPy `polyfit(..., full=True)`).
   */
  residuals: number[];
  /** Numerical rank of the column-scaled Vandermonde matrix. */
  rank: number;
  /** Singular values of the column-scaled Vandermonde matrix (descending). */
  singularValues: number[];
  /** Relative condition-number cutoff actually used. */
  rcond: number;
  /** Estimated `(deg + 1) × (deg + 1)` covariance matrix (present when `cov` is `true` or `'unscaled'`). */
  cov?: number[][];
  /** Centering/scaling parameters `[mean(x), sampleStd(x)]` (present when `normalize: true`). */
  mu?: [number, number];
  /** MATLAB-style QR residual structure `{ R, df, normr }`. */
  S: PolyFitStructure;
}
