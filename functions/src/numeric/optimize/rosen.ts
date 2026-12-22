/**
 * N-dimensional Rosenbrock benchmark objective and its analytic derivatives:
 * `rosen`, `rosenDer`, `rosenHess`, and `rosenHessProd`, matching
 * `scipy.optimize.rosen`, `rosen_der`, `rosen_hess`, and `rosen_hess_prod`.
 *
 * @packageDocumentation
 */

import { toNumberArray } from './validation.js';

/**
 * The N-dimensional Rosenbrock function:
 * `sum_{i=0}^{n-2} (100 * (x[i+1] - x[i]^2)^2 + (1 - x[i])^2)`.
 *
 * Returns `0` for arrays of length 0 or 1, matching `scipy.optimize.rosen`.
 *
 * @param x - Coordinate vector.
 * @returns Value of the Rosenbrock function at `x`.
 *
 * @example
 * rosen([1, 1]) // => 0
 * rosen([0, 0, 0]) // => 2
 */
export function rosen(x: readonly number[] | Float64Array): number {
  const arr = toNumberArray('rosen', x, 'x');
  const n = arr.length;
  let sum = 0;
  for (let i = 0; i < n - 1; i++) {
    const t1 = arr[i + 1] - arr[i] * arr[i];
    const t2 = 1 - arr[i];
    sum += 100 * t1 * t1 + t2 * t2;
  }
  return sum;
}

/**
 * Analytic gradient of the N-dimensional Rosenbrock function,
 * matching `scipy.optimize.rosen_der`.
 *
 * @param x - Coordinate vector.
 * @returns Gradient vector of length `x.length`.
 *
 * @example
 * rosenDer([1, 1]) // => [0, 0]
 */
export function rosenDer(x: readonly number[] | Float64Array): number[] {
  const arr = toNumberArray('rosenDer', x, 'x');
  const n = arr.length;
  const der = new Array<number>(n).fill(0);
  if (n < 2) return der;

  der[0] = -400 * arr[0] * (arr[1] - arr[0] * arr[0]) - 2 * (1 - arr[0]);
  for (let i = 1; i < n - 1; i++) {
    der[i] =
      200 * (arr[i] - arr[i - 1] * arr[i - 1]) -
      400 * arr[i] * (arr[i + 1] - arr[i] * arr[i]) -
      2 * (1 - arr[i]);
  }
  der[n - 1] = 200 * (arr[n - 1] - arr[n - 2] * arr[n - 2]);
  return der;
}

/**
 * Analytic tridiagonal Hessian matrix of the N-dimensional Rosenbrock function,
 * matching `scipy.optimize.rosen_hess`.
 *
 * @param x - Coordinate vector.
 * @returns Symmetric `n x n` Hessian matrix.
 */
export function rosenHess(x: readonly number[] | Float64Array): number[][] {
  const arr = toNumberArray('rosenHess', x, 'x');
  const n = arr.length;
  const H: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  if (n < 2) return H;

  H[0][0] = 1200 * arr[0] * arr[0] - 400 * arr[1] + 2;
  for (let i = 1; i < n - 1; i++) {
    H[i][i] = 202 + 1200 * arr[i] * arr[i] - 400 * arr[i + 1];
  }
  H[n - 1][n - 1] = 200;

  for (let i = 0; i < n - 1; i++) {
    const off = -400 * arr[i];
    H[i][i + 1] = off;
    H[i + 1][i] = off;
  }
  return H;
}

/**
 * Analytic Hessian-vector product `H(x) * p` of the N-dimensional Rosenbrock function
 * computed in O(n) time without forming the full Hessian, matching
 * `scipy.optimize.rosen_hess_prod`.
 *
 * @param x - Point at which the Hessian is evaluated.
 * @param p - Direction vector multiplied by the Hessian (same length as `x`).
 * @returns Product vector `H(x) * p`.
 */
export function rosenHessProd(
  x: readonly number[] | Float64Array,
  p: readonly number[] | Float64Array
): number[] {
  const xv = toNumberArray('rosenHessProd', x, 'x');
  const pv = toNumberArray('rosenHessProd', p, 'p');
  const n = xv.length;
  if (pv.length !== n) {
    throw new RangeError(`rosenHessProd: length of p (${pv.length}) must match length of x (${n})`);
  }
  const out = new Array<number>(n).fill(0);
  if (n < 2) return out;

  out[0] = (1200 * xv[0] * xv[0] - 400 * xv[1] + 2) * pv[0] - 400 * xv[0] * pv[1];
  for (let i = 1; i < n - 1; i++) {
    out[i] =
      -400 * xv[i - 1] * pv[i - 1] +
      (202 + 1200 * xv[i] * xv[i] - 400 * xv[i + 1]) * pv[i] -
      400 * xv[i] * pv[i + 1];
  }
  out[n - 1] = -400 * xv[n - 2] * pv[n - 2] + 200 * pv[n - 1];
  return out;
}
