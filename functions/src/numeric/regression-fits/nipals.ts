/**
 * Principal components by the NIPALS algorithm (Mathcad `Nipals`, `Nipals2`)
 * and the accessors for its result.
 */

import { convergenceError } from '../optimize/validation.js';
import { toNumericMatrix } from '../splines-and-interpolation/helpers.js';
import { finiteVector, sumSquares } from './fit-kernel.js';

/** Options for {@link Nipals}. */
export interface NipalsOptions {
  /** Largest number of iterations per component (default `10000`). */
  maxiter?: number;
  /** Divide each column by its standard deviation (default `true`; Mathcad `"scale"`). */
  scale?: boolean;
  /** Relative change of the scores at which a component is accepted (default `1e-12`). */
  Acc?: number;
}

/** Result of {@link Nipals}. */
export interface NipalsResult {
  /** Scores, one row per observation and one column per component. */
  readonly scores: number[][];
  /** Loadings, one row per variable and one column per component; the columns have unit length. */
  readonly loadings: number[][];
  /** Cumulative fraction of the variance per component. */
  readonly variance: number[];
  /** Eigenvalues of the covariance (or correlation) matrix, one per component. */
  readonly eigenvalues: number[];
  /** Means and scales of the columns. */
  readonly center: number[];
  readonly scales: number[];
  /** Rest of the data after the removal of the components; {@link Nipals2} continues here. */
  readonly residual: number[][];
  /** Sum of squares of the centred data. */
  readonly totalSumOfSquares: number;
}

function extract(
  fnName: string,
  start: NipalsResult,
  count: number,
  maxiter: number,
  accuracy: number
): NipalsResult {
  const n = start.residual.length;
  const p = start.residual[0].length;
  const rest = start.residual.map((r) => [...r]);
  const scores = start.scores.map((r) => [...r]);
  const loadings = start.loadings.map((r) => [...r]);
  const variance = [...start.variance];
  const eigenvalues = [...start.eigenvalues];
  const floor = 1e-28 * start.totalSumOfSquares;
  for (let k = 0; k < count; k++) {
    const sizes = Array.from({ length: p }, (_, j) => sumSquares(rest.map((r) => r[j])));
    const pivot = sizes.indexOf(Math.max(...sizes));
    let t = rest.map((r) => r[pivot]);
    let v = new Array<number>(p).fill(0);
    if (!(sizes[pivot] > floor)) {
      throw new RangeError(`${fnName}: the data have only ${eigenvalues.length} components`);
    }
    let done = false;
    for (let iter = 0; iter < maxiter && !done; iter++) {
      v = v.map((_, j) => rest.reduce((acc, r, i) => acc + r[j] * t[i], 0));
      // Keep the loadings orthogonal to the earlier ones against rounding drift.
      for (let q = 0; q < loadings[0].length; q++) {
        const s = v.reduce((acc, e, j) => acc + e * loadings[j][q], 0);
        v = v.map((e, j) => e - s * loadings[j][q]);
      }
      const norm = Math.sqrt(sumSquares(v));
      v = v.map((e) => e / norm);
      const next = rest.map((r) => r.reduce((acc, e, j) => acc + e * v[j], 0));
      const change = sumSquares(next.map((e, i) => e - t[i]));
      done = change <= accuracy ** 2 * sumSquares(next);
      t = next;
    }
    if (!done) {
      throw convergenceError(
        fnName,
        `${fnName}: component ${eigenvalues.length + 1} did not converge in ${maxiter} iterations`
      );
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < p; j++) rest[i][j] -= t[i] * v[j];
      scores[i].push(t[i]);
    }
    v.forEach((e, j) => loadings[j].push(e));
    eigenvalues.push(sumSquares(t) / (n - 1));
    variance.push((variance[variance.length - 1] ?? 0) + sumSquares(t) / start.totalSumOfSquares);
  }
  return { ...start, scores, loadings, variance, eigenvalues, residual: rest };
}

function assertCount(fnName: string, label: string, value: unknown, limit: number): void {
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > limit) {
    throw new RangeError(`${fnName}: ${label} must be an integer in [1, ${limit}]`);
  }
}

/**
 * Principal component analysis by nonlinear iterative partial least squares
 * (Mathcad `Nipals`).
 *
 * The columns are centred, and divided by their standard deviations unless
 * `scale` is `false`. The components come out one after another, so a few
 * components of a wide matrix are cheap.
 *
 * @param DATA - Data, one row per observation
 * @param NumPC - Number of components
 * @param options - `maxiter`, `scale`, `Acc`
 * @returns Scores, loadings, cumulative variance and eigenvalues
 *
 * @example
 * const pca = Nipals([[1, 2], [2, 3.9], [3, 6.1], [4, 8]], 1);
 * scores(pca);
 * loadings(pca);
 */
export function Nipals(
  DATA: readonly (readonly number[])[],
  NumPC: number,
  options: NipalsOptions = {}
): NipalsResult {
  const fnName = 'Nipals';
  const data = toNumericMatrix(fnName, DATA, 'DATA');
  if (data.length < 2 || data[0].length === 0) {
    throw new RangeError(`${fnName}: DATA must have at least 2 rows`);
  }
  data.forEach((r) => {
    finiteVector(fnName, r, 'DATA');
    if (r.length !== data[0].length) throw new RangeError(`${fnName}: DATA must be rectangular`);
  });
  const [n, p] = [data.length, data[0].length];
  assertCount(fnName, 'NumPC', NumPC, Math.min(n - 1, p));
  const { maxiter = 10000, scale = true, Acc = 1e-12 } = options;
  assertCount(fnName, 'maxiter', maxiter, Infinity);
  if (!(Acc > 0 && Acc < 1)) throw new RangeError(`${fnName}: Acc must be in (0, 1)`);
  const center = data[0].map((_, j) => data.reduce((acc, r) => acc + r[j], 0) / n);
  const scales = center.map((c, j) => {
    if (!scale) return 1;
    const s = Math.sqrt(sumSquares(data.map((r) => r[j] - c)) / (n - 1));
    if (s === 0) throw new RangeError(`${fnName}: column ${j} is constant; use scale: false`);
    return s;
  });
  const residual = data.map((r) => r.map((v, j) => (v - center[j]) / scales[j]));
  const totalSumOfSquares = residual.reduce((acc, r) => acc + sumSquares(r), 0);
  const empty: NipalsResult = {
    scores: data.map(() => []),
    loadings: center.map(() => []),
    variance: [],
    eigenvalues: [],
    center,
    scales,
    residual,
    totalSumOfSquares,
  };
  return extract(fnName, empty, NumPC, maxiter, Acc);
}

/**
 * Add components to a result of {@link Nipals} (Mathcad `Nipals2`).
 *
 * @param nipals - Earlier result; it stays unchanged
 * @param numAddPC - Number of further components
 * @param options - `maxiter`, `Acc`
 * @returns Result with all components
 *
 * @example
 * Nipals2(Nipals(data, 1), 2); // three components
 */
export function Nipals2(
  nipals: NipalsResult,
  numAddPC: number,
  options: Omit<NipalsOptions, 'scale'> = {}
): NipalsResult {
  const fnName = 'Nipals2';
  const from = requireResult(fnName, nipals);
  const limit = Math.min(from.residual.length - 1, from.residual[0].length);
  assertCount(fnName, 'numAddPC', numAddPC, limit - from.eigenvalues.length);
  const { maxiter = 10000, Acc = 1e-12 } = options;
  assertCount(fnName, 'maxiter', maxiter, Infinity);
  if (!(Acc > 0 && Acc < 1)) throw new RangeError(`${fnName}: Acc must be in (0, 1)`);
  return extract(fnName, from, numAddPC, maxiter, Acc);
}

function requireResult(fnName: string, nipals: NipalsResult): NipalsResult {
  if (nipals === null || typeof nipals !== 'object' || !Array.isArray(nipals.eigenvalues)) {
    throw new TypeError(`${fnName}: expected the result of Nipals`);
  }
  return nipals;
}

/**
 * Scores of a principal component analysis (Mathcad `scores`).
 *
 * @param nipals - Result of {@link Nipals}
 * @returns One row per observation, one column per component
 *
 * @example
 * scores(Nipals(data, 2));
 */
export function scores(nipals: NipalsResult): number[][] {
  return requireResult('scores', nipals).scores.map((r) => [...r]);
}

/**
 * Loadings of a principal component analysis (Mathcad `loadings`).
 *
 * @param nipals - Result of {@link Nipals}
 * @returns One row per variable, one column per component
 *
 * @example
 * loadings(Nipals(data, 2));
 */
export function loadings(nipals: NipalsResult): number[][] {
  return requireResult('loadings', nipals).loadings.map((r) => [...r]);
}

/**
 * Eigenvalues of a principal component analysis (Mathcad `PCAeigenvals`).
 *
 * @param nipals - Result of {@link Nipals}
 * @returns Eigenvalues of the covariance or correlation matrix, one per component
 *
 * @example
 * PCAeigenvals(Nipals(data, 2));
 */
export function PCAeigenvals(nipals: NipalsResult): number[] {
  return [...requireResult('PCAeigenvals', nipals).eigenvalues];
}

/**
 * Cumulative variance of a principal component analysis (Mathcad `PCAvariance`).
 *
 * @param nipals - Result of {@link Nipals}
 * @returns Fraction of the variance in the first 1, 2, ... components
 *
 * @example
 * PCAvariance(Nipals(data, 2));
 */
export function PCAvariance(nipals: NipalsResult): number[] {
  return [...requireResult('PCAvariance', nipals).variance];
}
