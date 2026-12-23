import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { eig } from '@danielsimonjr/mathts-matrix';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { quadGK } from '../families/family-core/quadrature.js';
import { normalSfStd } from '../families/family-core/tail-math.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { durbinWatson } from '../statistical-models/timeseries-diagnostics.js';
import { readTail, type TestTail } from './location-scale-tests.js';

/** Options of {@link dwtest}. */
export interface DwtestOptions {
  /** `'exact'` (default below 400 residuals) or `'approximate'` (normal approximation). */
  method?: 'exact' | 'approximate';
  /** `'right'` tests for positive, `'left'` for negative serial correlation (default `'both'`). */
  tail?: TestTail;
}

/** Result of {@link dwtest}. */
export interface DwtestResult {
  /** p-value. */
  pValue: number;
  /** Durbin-Watson statistic. */
  statistic: number;
}

/** Orthonormal basis (as rows) of the column space of `x`; the columns must be independent. */
function columnBasis(fn: string, x: readonly (readonly number[])[]): number[][] {
  const basis: number[][] = [];
  for (let c = 0; c < x[0].length; c++) {
    const v = x.map((row) => row[c]);
    const size = Math.hypot(...v);
    // Two passes keep the basis orthogonal to rounding.
    for (let pass = 0; pass < 2; pass++) {
      for (const q of basis) {
        const s = q.reduce((a, b, i) => a + b * v[i], 0);
        for (let i = 0; i < v.length; i++) v[i] -= s * q[i];
      }
    }
    const rest = Math.hypot(...v);
    if (!(rest > 1e-10 * size)) throw new RangeError(`${fn}: the columns of X must be independent`);
    basis.push(v.map((a) => a / rest));
  }
  return basis;
}

/** Multiply by the matrix `A` of the statistic: `r' A r` is the sum of the squared differences. */
function timesDifference(v: readonly number[]): number[] {
  const last = v.length - 1;
  return v.map((a, i) => (i > 0 ? a - v[i - 1] : 0) + (i < last ? a - v[i + 1] : 0));
}

/** The `n - k` eigenvalues of `A` restricted to the residual space. */
function residualEigenvalues(basis: readonly (readonly number[])[], n: number): number[] {
  const k = basis.length;
  const project = (v: number[]): number[] => {
    for (const q of basis) {
      const s = q.reduce((a, b, i) => a + b * v[i], 0);
      for (let i = 0; i < n; i++) v[i] -= s * q[i];
    }
    return v;
  };
  // M A M - H: the column space of X gets the eigenvalue -1, all others are >= 0.
  const matrix = Array.from({ length: n }, (_, c) => {
    const unit = new Array<number>(n).fill(0);
    unit[c] = 1;
    const h = new Array<number>(n).fill(0);
    for (const q of basis) for (let i = 0; i < n; i++) h[i] += q[c] * q[i];
    return project(timesDifference(project(unit))).map((v, i) => v - h[i]);
  });
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      const mean = (matrix[i][j] + matrix[j][i]) / 2;
      matrix[i][j] = mean;
      matrix[j][i] = mean;
    }
  }
  const values = eig(matrix, { computeVectors: false }).values.map((v) =>
    typeof v === 'number' ? v : v.re
  );
  return values.sort((a, b) => a - b).slice(k);
}

/**
 * `P(sum(weights[i] * Z_i^2) < 0)` for independent standard normal `Z_i`, by the inversion formula
 * of Imhof (1961).
 */
function negativeQuadraticForm(weights: readonly number[]): number {
  const largest = Math.max(...weights.map(Math.abs));
  if (largest === 0) return 0;
  const w = weights.map((v) => v / largest);
  if (w.every((v) => v >= 0)) return 0;
  if (w.every((v) => v <= 0)) return 1;
  const integrand = (u: number): number => {
    if (u === 0) return w.reduce((a, b) => a + b, 0) / 2;
    let angle = 0;
    let logSize = 0;
    for (const v of w) {
      angle += Math.atan(v * u);
      logSize += Math.log1p((v * u) ** 2);
    }
    return Math.sin(angle / 2) / (u * Math.exp(logSize / 4));
  };
  const integral = quadGK(integrand, 0, Infinity, {
    absTol: 1e-12,
    relTol: 1e-12,
    maxSubdivisions: 2000,
  });
  return Math.min(1, Math.max(0, 0.5 - integral / Math.PI));
}

/**
 * Durbin-Watson test of serial correlation of regression residuals (MATLAB `dwtest`).
 *
 * The exact p-value is the null distribution of the statistic for the design matrix `X`, a ratio of
 * quadratic forms in normal variables. The approximate one is the normal approximation with the
 * exact mean and variance of the statistic. `durbinWatson` gives the statistic alone.
 *
 * @param residuals - Residuals of the regression, in time order
 * @param X - Design matrix of the regression (with its column of ones, when it has an intercept)
 * @param options - `method` and `tail`
 *
 * @example
 * ```ts
 * dwtest([1, -1, 1, -1, 1, -1], [[1], [1], [1], [1], [1], [1]], { tail: 'left' }).pValue; // 0.01901984485556085
 * ```
 */
export function dwtest(
  residuals: ArrayLike<number> | VectorMatrix,
  X: NativeMatrixInput<readonly (readonly number[])[]>,
  options: DwtestOptions = {}
): DwtestResult {
  const fn = 'dwtest';
  assertOptions(fn, options, ['method', 'tail']);
  const tail = readTail(fn, options.tail);
  const r = Array.from(numberVector(fn, residuals));
  const design: readonly (readonly number[])[] = nativeMatrixRows(X);
  const n = r.length;
  if (design.length !== n || !Array.isArray(design[0]) || design[0].length === 0) {
    throw new RangeError(`${fn}: X must have one row for each residual`);
  }
  const k = design[0].length;
  if (
    !r.every(Number.isFinite) ||
    !design.every((row) => row.length === k && row.every(Number.isFinite))
  ) {
    throw new RangeError(`${fn}: residuals and X must be finite numbers`);
  }
  if (n <= k + 1) throw new RangeError(`${fn}: more residuals than columns of X are needed`);
  const method = options.method ?? (n < 400 ? 'exact' : 'approximate');
  if (method !== 'exact' && method !== 'approximate') {
    throw new TypeError(`${fn}: method must be 'exact' or 'approximate'`);
  }
  const statistic = durbinWatson(r);
  if (Number.isNaN(statistic)) throw new RangeError(`${fn}: the residuals are all 0`);
  const basis = columnBasis(fn, design);

  let below: number;
  let above: number;
  if (method === 'exact') {
    const shifted = residualEigenvalues(basis, n).map((v) => v - statistic);
    below = negativeQuadraticForm(shifted);
    above = negativeQuadraticForm(shifted.map((v) => -v));
  } else {
    const images = basis.map((q) => timesDifference(q));
    const dot = (a: readonly number[], b: readonly number[]): number =>
      a.reduce((s, v, i) => s + v * b[i], 0);
    // Traces of B = M A M and of its square.
    let trace = 2 * (n - 1);
    let traceSquare = 2 * (3 * n - 4);
    basis.forEach((q, i) => {
      trace -= dot(q, images[i]);
      traceSquare -= 2 * dot(images[i], images[i]);
      basis.forEach((_, j) => (traceSquare += dot(basis[j], images[i]) ** 2));
    });
    const df = n - k;
    const mean = trace / df;
    const variance = (2 * (traceSquare - trace * mean)) / (df * (df + 2));
    const z = (statistic - mean) / Math.sqrt(variance);
    below = normalSfStd(-z);
    above = normalSfStd(z);
  }
  const pValue =
    tail === 'right' ? below : tail === 'left' ? above : Math.min(1, 2 * Math.min(below, above));
  return { pValue, statistic };
}
