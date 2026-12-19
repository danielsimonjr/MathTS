import { NumericError } from '@danielsimonjr/mathts-core/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { type f64, _mean, _fPValue } from './shared.js';

// =============================================================================
// Wave H — multivariate: Mahalanobis distance, Hotelling's T^2
// =============================================================================

/** Inverse of a square matrix via Gauss-Jordan elimination with partial pivoting. */
function _matInverse(m: number[][]): number[][] {
  const n = m.length;
  const a = m.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r;
    if (Math.abs(a[pivot][col]) < 1e-15)
      throw new NumericError({ reason: 'singular', message: 'matrix inverse: singular matrix' });
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const d = a[col][col];
    for (let j = 0; j < 2 * n; j++) a[col][j] /= d;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = a[r][col];
      for (let j = 0; j < 2 * n; j++) a[r][j] -= f * a[col][j];
    }
  }
  return a.map((row) => row.slice(n));
}

/** Quadratic form dᵀ·M·d. */
function _quadForm(d: number[], M: number[][]): f64 {
  const n = d.length;
  let s = 0;
  for (let i = 0; i < n; i++) {
    let mi = 0;
    for (let j = 0; j < n; j++) mi += M[i][j] * d[j];
    s += d[i] * mi;
  }
  return s;
}

/**
 * Mahalanobis distance between two vectors `u` and `v` under covariance `cov`:
 * √((u−v)ᵀ Σ⁻¹ (u−v)). Matches `scipy.spatial.distance.mahalanobis(u, v, inv(cov))`
 * (this form takes the covariance directly and inverts it internally).
 *
 * @example mahalanobis([1,2], [2.5,1], [[2,0.5],[0.5,1]]) // 1.8126539343
 */
function mahalanobisImpl(
  uInput: ScientificVector,
  vInput: ScientificVector,
  covInput: NativeMatrixInput<number[][]>
): f64 {
  const u = vectorCoordinates('mahalanobis', uInput);
  const v = vectorCoordinates('mahalanobis', vInput);
  const cov: number[][] = nativeMatrixRows(covInput);
  if (u.length !== v.length || cov.length !== u.length) {
    throw new Error('mahalanobis: u, v, and cov dimensions must match');
  }
  const inv = _matInverse(cov);
  const d = u.map((ui, i) => ui - v[i]);
  return Math.sqrt(_quadForm(d, inv));
}

export const mahalanobis = /* @__PURE__ */ mathTyped('mahalanobis', {
  'any, any, any': mahalanobisImpl,
}) as typeof mahalanobisImpl;

/** One-sample Hotelling's T² result. */
export interface HotellingResult {
  statistic: f64;
  fStatistic: f64;
  pValue: f64;
  degreesOfFreedom: [number, number];
}

/**
 * One-sample Hotelling's T² test — the multivariate generalization of the
 * one-sample t-test: is the mean vector of `data` (rows = observations, columns
 * = variables) equal to `mu0`? T² = n·(x̄−μ₀)ᵀ S⁻¹ (x̄−μ₀), and
 * F = (n−p)/(p(n−1))·T² ~ F(p, n−p) under H₀.
 *
 * @example hotellingT2(data, [5, 7]) // { statistic, fStatistic, pValue, degreesOfFreedom }
 */
function hotellingT2Impl(
  dataInput: NativeMatrixInput<f64[][]>,
  mu0Input: ScientificVector
): HotellingResult {
  const mu0 = vectorCoordinates('hotellingT2', mu0Input);
  const data: f64[][] = nativeMatrixRows(dataInput);
  const n = data.length;
  const p = mu0.length;
  if (n <= p) throw new Error('hotellingT2: need more observations than variables');
  if (data.some((row) => row.length !== p))
    throw new Error('hotellingT2: every row must have length p');
  const xbar = Array.from({ length: p }, (_, j) => _mean(data.map((row) => row[j])));
  // Sample covariance matrix S (ddof=1).
  const S = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (const row of data) {
    for (let i = 0; i < p; i++) {
      for (let j = 0; j < p; j++) S[i][j] += (row[i] - xbar[i]) * (row[j] - xbar[j]);
    }
  }
  for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) S[i][j] /= n - 1;
  const diff = xbar.map((x, i) => x - mu0[i]);
  const t2 = n * _quadForm(diff, _matInverse(S));
  const f = ((n - p) / (p * (n - 1))) * t2;
  return {
    statistic: t2,
    fStatistic: f,
    pValue: _fPValue(f, p, n - p),
    degreesOfFreedom: [p, n - p],
  };
}

export const hotellingT2 = /* @__PURE__ */ mathTyped('hotellingT2', {
  'any, any': hotellingT2Impl,
}) as typeof hotellingT2Impl;
