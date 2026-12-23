/**
 * Extended correlation, covariance-matrix, cross-correlation, and linear-solve
 * functions for MATLAB and Wolfram Language parity (#1683).
 *
 * Covers:
 * - `corrcov` (Row 31), `cholcov` (Row 28), `nearcorr` (Row 53), `robustcov` (Row 59)
 * - `partialcorr` (Row 54), `partialcorri` (Row 55)
 * - `xcorr` (Row 22), `xcov` (Row 66)
 * - `AbsoluteCorrelation` (Row 68), `BlomqvistBeta` (Row 81)
 * - `mldivide` (Row 11), `mrdivide` (Row 13)
 *
 * @packageDocumentation
 */
import {
  cholesky,
  DenseMatrix,
  lu,
  luSolve,
  lstsq,
  SparseMatrix,
  transposeNestedArray,
} from '@danielsimonjr/mathts-matrix';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import {
  chiSquaredCDF,
  chiSquaredQuantile,
  normalQuantile,
  studentTCDF,
} from '../distribution-functions/cdf-quantile.js';
import { rankdata } from '../descriptive-measures/moments.js';
import { _kendallTauCore } from '../descriptive-measures/descriptive-stats.js';
import { normalCDF } from '../api-bindings/densities.js';

type NumericSequence = readonly number[] | Float64Array | VectorMatrix;
type NumericMatrix2D = readonly (readonly number[])[];

/** Result of MATLAB-compatible {@link corrcov}. */
export interface CorrCovResult {
  /** Correlation matrix `R` with unit diagonal (when `sigma[i] > 0`). */
  R: number[][];
  /** Standard deviations `sqrt(diag(C))`. */
  sigma: number[];
}

/** Result of MATLAB-compatible {@link cholcov}. */
export interface CholCovResult {
  /** Factor `T` such that `T^T * T = Sigma` (empty if indefinite or non-symmetric). */
  T: number[][];
  /** `0` if PSD, count of negative eigenvalues if indefinite, `NaN` if non-symmetric. */
  numNonPositive: number;
}

/** Options for {@link nearcorr}. */
export interface NearCorrOptions {
  /** Frobenius-norm convergence tolerance (default `1e-10`). */
  tol?: number;
  /** Maximum alternating-projection iterations (default `200`). */
  maxIter?: number;
  /** Minimum eigenvalue floor (default `0`). */
  minEig?: number;
}

/** Method for {@link robustcov}. */
export type RobustCovMethod = 'fmcd' | 'ogk';

/** Options for {@link robustcov}. */
export interface RobustCovOptions {
  /** Estimator: `'fmcd'` (Fast-MCD, default) or `'ogk'` (Orthogonalized GK). */
  method?: RobustCovMethod;
  /** Expected fraction of outliers in `[0, 0.5]` (default `0.25`). */
  outlierFraction?: number;
  /** Deterministic PRNG seed for Fast-MCD initial subsets (default `0`). */
  seed?: number;
  /** Number of initial subsets for Fast-MCD (default scales with dimension). */
  numTrials?: number;
}

/** Result of MATLAB-compatible {@link robustcov}. */
export interface RobustCovResult {
  /** Robust covariance matrix estimate (`p x p`). */
  cov: number[][];
  /** Robust location (mean) estimate (length `p`). */
  mean: number[];
  /** Robust Mahalanobis distance for each observation (length `n`). */
  mahalanobis: number[];
  /** Boolean outlier indicator for each observation (chi-squared 0.975 cutoff). */
  outliers: boolean[];
}

/** Correlation type for {@link partialcorr} and {@link partialcorri}. */
export type PartialCorrType =
  'Pearson' | 'Spearman' | 'Kendall' | 'pearson' | 'spearman' | 'kendall';

/** Tail option for {@link partialcorr} and {@link partialcorri}. */
export type PartialCorrTail = 'both' | 'right' | 'left';

/** Missing-value handling for {@link partialcorr} and {@link partialcorri}. */
export type PartialCorrRows = 'all' | 'complete' | 'pairwise';

/** Options for {@link partialcorr} and {@link partialcorri}. */
export interface PartialCorrOptions {
  /** Correlation type (default `'Pearson'`). */
  type?: PartialCorrType;
  /** MATLAB capitalization alias for {@link type}. */
  Type?: PartialCorrType;
  /** Alternative hypothesis tail (default `'both'`). */
  tail?: PartialCorrTail;
  /** MATLAB capitalization alias for {@link tail}. */
  Tail?: PartialCorrTail;
  /** Missing-row handling (default `'all'`). */
  rows?: PartialCorrRows;
  /** MATLAB capitalization alias for {@link rows}. */
  Rows?: PartialCorrRows;
}

/** Result of {@link partialcorr} and {@link partialcorri}. */
export interface PartialCorrResult<T = number | number[][]> {
  /** Partial correlation coefficient(s). */
  rho: T;
  /** Two-sided or one-sided p-value(s). */
  pval: T;
}

/** Scaling mode for MATLAB-compatible {@link xcorr} and {@link xcov}. */
export type XCorrScale = 'none' | 'biased' | 'unbiased' | 'coeff' | 'normalized';

/** Options for {@link xcorr} and {@link xcov}. */
export interface XCorrOptions {
  /** Maximum lag `>= 0` (default `max(x.length, y.length) - 1`). */
  maxlag?: number;
  /** Normalization mode (default `'none'`). */
  scale?: XCorrScale;
}

/** Result of MATLAB-compatible {@link xcorr} and {@link xcov}. */
export interface XCorrResult {
  /** Cross-correlation / cross-covariance values at each lag. */
  values: number[];
  /** Integer lags from `-maxlag` to `+maxlag`. */
  lags: number[];
}

const NEARCORR_KEYS = new Set(['tol', 'maxIter', 'minEig']);
const ROBUSTCOV_KEYS = new Set(['method', 'outlierFraction', 'seed', 'numTrials']);
const PARTIALCORR_KEYS = new Set(['type', 'Type', 'tail', 'Tail', 'rows', 'Rows']);
const XCORR_KEYS = new Set(['maxlag', 'scale']);

function assertKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

function is2DArray(x: unknown): x is NumericMatrix2D {
  return Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
}

function toRectMatrix(fn: string, m: NumericMatrix2D): number[][] {
  const nrows = m.length;
  const ncols = m[0].length;
  if (nrows === 0 || ncols === 0) {
    throw new RangeError(`${fn}: matrix must be non-empty`);
  }
  const out: number[][] = new Array(nrows);
  for (let i = 0; i < nrows; i++) {
    const row = m[i];
    if (!Array.isArray(row) || row.length !== ncols) {
      throw new TypeError(`${fn}: matrix must be rectangular`);
    }
    const copy = new Array<number>(ncols);
    for (let j = 0; j < ncols; j++) {
      const v = row[j];
      if (typeof v !== 'number') throw new TypeError(`${fn}: matrix entries must be numbers`);
      copy[j] = v;
    }
    out[i] = copy;
  }
  return out;
}

function toSquareMatrix(fn: string, m: NumericMatrix2D): number[][] {
  const mat = toRectMatrix(fn, m);
  if (mat.length !== mat[0].length) {
    throw new RangeError(`${fn}: matrix must be square (got ${mat.length}x${mat[0].length})`);
  }
  return mat;
}

/**
 * Real symmetric eigendecomposition via cyclic Jacobi rotations.
 * Returns eigenvalues sorted descending and orthogonal matrix `vectors` (columns = eigenvectors).
 */
export function symmetricJacobiEigen(A: readonly (readonly number[])[]): {
  values: number[];
  vectors: number[][];
} {
  const n = A.length;
  const M: number[][] = Array.from({ length: n }, (_, i) => Array.from(A[i]));
  const V: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );
  // Symmetrize input
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const avg = 0.5 * (M[i][j] + M[j][i]);
      M[i][j] = avg;
      M[j][i] = avg;
    }
  }

  const maxSweeps = Math.max(100, 10 * n * n);
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let maxOff = 0;
    let p = 0;
    let q = 1;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const aij = Math.abs(M[i][j]);
        if (aij > maxOff) {
          maxOff = aij;
          p = i;
          q = j;
        }
      }
    }
    if (maxOff <= 1e-15) break;

    const app = M[p][p];
    const aqq = M[q][q];
    const apq = M[p][q];
    const tau = (aqq - app) / (2 * apq);
    const t =
      tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;

    M[p][p] = app - t * apq;
    M[q][q] = aqq + t * apq;
    M[p][q] = 0;
    M[q][p] = 0;

    for (let k = 0; k < n; k++) {
      if (k === p || k === q) continue;
      const mkp = M[k][p];
      const mkq = M[k][q];
      const newP = c * mkp - s * mkq;
      const newQ = s * mkp + c * mkq;
      M[k][p] = newP;
      M[p][k] = newP;
      M[k][q] = newQ;
      M[q][k] = newQ;
    }
    for (let k = 0; k < n; k++) {
      const vkp = V[k][p];
      const vkq = V[k][q];
      V[k][p] = c * vkp - s * vkq;
      V[k][q] = s * vkp + c * vkq;
    }
  }

  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => M[b][b] - M[a][a]);
  const values = order.map((idx) => M[idx][idx]);
  const vectors: number[][] = Array.from({ length: n }, (_, r) => order.map((idx) => V[r][idx]));
  return { values, vectors };
}

/**
 * Convert a covariance matrix `C` into a correlation matrix `R` and standard deviation
 * vector `sigma`, matching MATLAB `[R, sigma] = corrcov(C)`.
 *
 * @param C - Square symmetric positive-semidefinite covariance matrix
 * @returns `{ R, sigma }`
 * @throws RangeError if `C` is not square, asymmetric, or has negative diagonal entries
 */
export function corrcov(C: NumericMatrix2D): CorrCovResult {
  const mat = toSquareMatrix('corrcov', C);
  const n = mat.length;
  let maxDiag = 0;
  for (let i = 0; i < n; i++) {
    const d = mat[i][i];
    if (!Number.isFinite(d)) throw new RangeError('corrcov: matrix entries must be finite');
    if (d < -1e-12) {
      throw new RangeError('corrcov: covariance matrix must have non-negative diagonal');
    }
    if (d > maxDiag) maxDiag = d;
  }
  const symTol = 1e-10 * Math.max(1, maxDiag);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(mat[i][j] - mat[j][i]) > symTol) {
        throw new RangeError('corrcov: covariance matrix must be symmetric');
      }
    }
  }

  const sigma = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    sigma[i] = mat[i][i] <= 0 ? 0 : Math.sqrt(mat[i][i]);
  }
  const R: number[][] = Array.from({ length: n }, () => new Array<number>(n));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (sigma[i] === 0 || sigma[j] === 0) {
        R[i][j] = NaN;
      } else if (i === j) {
        R[i][j] = 1;
      } else {
        R[i][j] = (0.5 * (mat[i][j] + mat[j][i])) / (sigma[i] * sigma[j]);
      }
    }
  }
  return { R, sigma };
}

/**
 * Cholesky-like decomposition for positive-definite AND positive-semidefinite covariance
 * matrices, matching MATLAB `[T, p] = cholcov(Sigma)`.
 *
 * Returns `T` such that `T^T * T = Sigma`. For strictly positive-definite matrices, `T` is
 * upper-triangular (`n x n`). For rank-`r` positive-semidefinite matrices, `T` is `r x n`
 * constructed from the positive eigenspace (`numNonPositive = 0`). If `Sigma` is indefinite,
 * `T = []` and `numNonPositive` is the count of negative eigenvalues. If non-symmetric,
 * `numNonPositive = NaN`.
 *
 * @param Sigma - Square matrix
 * @returns `{ T, numNonPositive }`
 */
export function cholcov(Sigma: NumericMatrix2D): CholCovResult {
  const mat = toSquareMatrix('cholcov', Sigma);
  const n = mat.length;
  let maxAbs = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(mat[i][j])) {
        throw new RangeError('cholcov: matrix entries must be finite');
      }
      const a = Math.abs(mat[i][j]);
      if (a > maxAbs) maxAbs = a;
    }
  }
  const eps = 2.220446049250313e-16;
  const symTol = 10 * eps * Math.max(1, maxAbs);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(mat[i][j] - mat[j][i]) > symTol) {
        return { T: [], numNonPositive: NaN };
      }
    }
  }

  // Try strict Cholesky first (fast path for SPD matrices).
  try {
    const { L } = cholesky(mat);
    const lArr = L.toArray();
    const T = transposeNestedArray(lArr);
    return { T, numNonPositive: 0 };
  } catch {
    // Fall back to symmetric eigendecomposition for PSD / indefinite matrices.
  }

  const { values, vectors } = symmetricJacobiEigen(mat);
  const maxEig = Math.max(0, ...values.map((v) => Math.abs(v)));
  const eigTol = 10 * eps * n * Math.max(1, maxEig);

  let negCount = 0;
  for (const v of values) {
    if (v < -eigTol) negCount++;
  }
  if (negCount > 0) {
    return { T: [], numNonPositive: negCount };
  }

  const T: number[][] = [];
  for (let k = 0; k < n; k++) {
    if (values[k] > eigTol) {
      const s = Math.sqrt(values[k]);
      const row = new Array<number>(n);
      for (let j = 0; j < n; j++) row[j] = s * vectors[j][k];
      T.push(row);
    }
  }
  return { T, numNonPositive: 0 };
}

/**
 * Nearest symmetric positive-semidefinite correlation matrix in the Frobenius norm
 * via Higham (2002) alternating projections with Dykstra's correction, matching MATLAB `nearcorr`.
 *
 * @param A - Square input matrix
 * @param opts - Optional `{ tol, maxIter, minEig }`
 * @returns Nearest correlation matrix (`n x n`) with unit diagonal and eigenvalues `>= minEig`
 */
export function nearcorr(A: NumericMatrix2D, opts?: NearCorrOptions): number[][] {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('nearcorr: options must be a plain object');
    }
    assertKeys('nearcorr', opts, NEARCORR_KEYS);
  }
  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? 200;
  const minEig = opts?.minEig ?? 0;
  if (!(tol > 0) || !Number.isFinite(tol)) {
    throw new RangeError('nearcorr: tol must be a positive finite number');
  }
  if (!Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError('nearcorr: maxIter must be a positive integer');
  }
  if (!Number.isFinite(minEig) || minEig < 0 || minEig > 1) {
    throw new RangeError('nearcorr: minEig must be in [0, 1]');
  }

  const mat = toSquareMatrix('nearcorr', A);
  const n = mat.length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(mat[i][j])) {
        throw new RangeError('nearcorr: matrix entries must be finite');
      }
    }
  }
  if (n === 1) return [[1]];

  // Symmetrize initial matrix
  let Y: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => 0.5 * (mat[i][j] + mat[j][i]))
  );
  const dS: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let X: number[][] = Array.from({ length: n }, (_, i) => Array.from(Y[i]));

  const frobNorm = (M: readonly (readonly number[])[]): number => {
    let s = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) s += M[i][j] * M[i][j];
    }
    return Math.sqrt(s);
  };

  for (let iter = 0; iter < maxIter; iter++) {
    // R = Y - dS
    const R: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => Y[i][j] - dS[i][j])
    );

    // Project R onto PSD cone: X = V * diag(max(lambda, minEig)) * V^T
    const { values, vectors } = symmetricJacobiEigen(R);
    const nextX: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let k = 0; k < n; k++) {
      const lam = values[k] > minEig ? values[k] : minEig;
      if (lam === 0) continue;
      for (let i = 0; i < n; i++) {
        const lvi = lam * vectors[i][k];
        for (let j = i; j < n; j++) {
          nextX[i][j] += lvi * vectors[j][k];
        }
      }
    }
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        nextX[j][i] = nextX[i][j];
      }
    }

    // Dykstra increment: dS = X - R
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        dS[i][j] = nextX[i][j] - R[i][j];
      }
    }

    // Project onto unit diagonal: Y = P_U(X)
    const nextY: number[][] = Array.from({ length: n }, (_, i) => Array.from(nextX[i]));
    for (let i = 0; i < n; i++) nextY[i][i] = 1;

    // Convergence check
    let diffX2 = 0;
    let diffY2 = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const dx = nextX[i][j] - X[i][j];
        const dy = nextY[i][j] - Y[i][j];
        diffX2 += dx * dx;
        diffY2 += dy * dy;
      }
    }
    const relX = Math.sqrt(diffX2) / Math.max(1, frobNorm(nextX));
    const relY = Math.sqrt(diffY2) / Math.max(1, frobNorm(nextY));
    X = nextX;
    Y = nextY;
    if (Math.max(relX, relY) <= tol) break;
  }

  // Final cleanup: exact symmetry, PSD floor guarantee, and unit diagonal
  for (let i = 0; i < n; i++) {
    Y[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      const avg = 0.5 * (Y[i][j] + Y[j][i]);
      const clamped = Math.max(-1, Math.min(1, avg));
      Y[i][j] = clamped;
      Y[j][i] = clamped;
    }
  }
  const finalEig = symmetricJacobiEigen(Y);
  const smallest = finalEig.values[n - 1];
  if (smallest < minEig) {
    // Shift diagonally by (-smallest + max(minEig, 1e-13)) and renormalize to unit diagonal
    const shift = Math.max(0, minEig - smallest) + 1e-13;
    const scale = 1 / (1 + shift);
    for (let i = 0; i < n; i++) {
      Y[i][i] = 1;
      for (let j = i + 1; j < n; j++) {
        const v = Y[i][j] * scale;
        Y[i][j] = v;
        Y[j][i] = v;
      }
    }
  }
  return Y;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function meanAndCovSubset(
  X: readonly (readonly number[])[],
  indices: readonly number[]
): { mean: number[]; cov: number[][] } {
  const m = indices.length;
  const p = X[0].length;
  const mean = new Array<number>(p).fill(0);
  for (let k = 0; k < m; k++) {
    const row = X[indices[k]];
    for (let j = 0; j < p; j++) mean[j] += row[j];
  }
  for (let j = 0; j < p; j++) mean[j] /= m;
  const cov: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const denom = Math.max(1, m - 1);
  for (let k = 0; k < m; k++) {
    const row = X[indices[k]];
    for (let a = 0; a < p; a++) {
      const da = row[a] - mean[a];
      for (let b = a; b < p; b++) {
        cov[a][b] += da * (row[b] - mean[b]);
      }
    }
  }
  for (let a = 0; a < p; a++) {
    for (let b = a; b < p; b++) {
      cov[a][b] /= denom;
      cov[b][a] = cov[a][b];
    }
  }
  return { mean, cov };
}

function logDetAndInvSPD(cov: number[][]): {
  logDet: number;
  inv: number[][];
} | null {
  const p = cov.length;
  try {
    const { L } = cholesky(cov);
    const lArr = L.toArray();
    let logDet = 0;
    for (let i = 0; i < p; i++) {
      const d = lArr[i][i];
      if (!(d > 0) || !Number.isFinite(d)) return null;
      logDet += 2 * Math.log(d);
    }
    // Invert L by forward substitution, then inv = L^{-T} L^{-1}
    const lInv: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
    for (let i = 0; i < p; i++) {
      lInv[i][i] = 1 / lArr[i][i];
      for (let j = 0; j < i; j++) {
        let s = 0;
        for (let k = j; k < i; k++) s += lArr[i][k] * lInv[k][j];
        lInv[i][j] = -s / lArr[i][i];
      }
    }
    const inv: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
    for (let i = 0; i < p; i++) {
      for (let j = i; j < p; j++) {
        let s = 0;
        for (let k = j; k < p; k++) s += lInv[k][i] * lInv[k][j];
        inv[i][j] = s;
        inv[j][i] = s;
      }
    }
    return { logDet, inv };
  } catch {
    return null;
  }
}

function mahalanobisSqAll(
  X: readonly (readonly number[])[],
  mean: readonly number[],
  inv: readonly (readonly number[])[]
): number[] {
  const n = X.length;
  const p = mean.length;
  const d2 = new Array<number>(n);
  const diff = new Array<number>(p);
  for (let i = 0; i < n; i++) {
    const row = X[i];
    for (let j = 0; j < p; j++) diff[j] = row[j] - mean[j];
    let s = 0;
    for (let a = 0; a < p; a++) {
      let inner = 0;
      for (let b = 0; b < p; b++) inner += inv[a][b] * diff[b];
      s += diff[a] * inner;
    }
    d2[i] = Math.max(0, s);
  }
  return d2;
}

function medianVec(xs: readonly number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[m] : 0.5 * (s[m - 1] + s[m]);
}

function madNormalScale(xs: readonly number[]): number {
  const med = medianVec(xs);
  const devs = xs.map((v) => Math.abs(v - med));
  const raw = medianVec(devs);
  return raw / normalQuantile(0.75);
}

function robustcovOGK(X: readonly (readonly number[])[]): RobustCovResult {
  const n = X.length;
  const p = X[0].length;
  // Standardize each column by robust median/MAD scale
  const scales = new Array<number>(p);
  const Y: number[][] = Array.from({ length: n }, () => new Array<number>(p));
  for (let j = 0; j < p; j++) {
    const col = X.map((row) => row[j]);
    let sc = madNormalScale(col);
    if (!(sc > 0)) {
      const m = col.reduce((s, v) => s + v, 0) / n;
      sc = Math.sqrt(col.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, n - 1)) || 1;
    }
    scales[j] = sc;
    for (let i = 0; i < n; i++) Y[i][j] = X[i][j] / sc;
  }

  // Pairwise Gnanadesikan-Kettenring correlation matrix U
  const U: number[][] = Array.from({ length: p }, (_, i) =>
    Array.from({ length: p }, (_, j) => (i === j ? 1 : 0))
  );
  for (let j = 0; j < p; j++) {
    for (let k = j + 1; k < p; k++) {
      const plus = new Array<number>(n);
      const minus = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        plus[i] = Y[i][j] + Y[i][k];
        minus[i] = Y[i][j] - Y[i][k];
      }
      const sp = madNormalScale(plus);
      const sm = madNormalScale(minus);
      const u = 0.25 * (sp * sp - sm * sm);
      U[j][k] = u;
      U[k][j] = u;
    }
  }

  // Eigenvectors of U -> project Z = Y * E, compute robust location & variance of Z
  const { vectors: E } = symmetricJacobiEigen(U);
  const Z: number[][] = Array.from({ length: n }, (_, i) => {
    const row = new Array<number>(p).fill(0);
    for (let k = 0; k < p; k++) {
      let s = 0;
      for (let j = 0; j < p; j++) s += Y[i][j] * E[j][k];
      row[k] = s;
    }
    return row;
  });

  const zMean = new Array<number>(p);
  const zVar = new Array<number>(p);
  for (let k = 0; k < p; k++) {
    const col = Z.map((r) => r[k]);
    zMean[k] = medianVec(col);
    const sc = madNormalScale(col);
    zVar[k] = sc * sc;
  }

  // Transform back: A = D * E, mean = A * zMean, cov = A * diag(zVar) * A^T
  const A: number[][] = Array.from({ length: p }, (_, j) =>
    Array.from({ length: p }, (_, k) => scales[j] * E[j][k])
  );
  const mean = new Array<number>(p).fill(0);
  for (let j = 0; j < p; j++) {
    for (let k = 0; k < p; k++) mean[j] += A[j][k] * zMean[k];
  }
  const cov: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let j = 0; j < p; j++) {
    for (let l = j; l < p; l++) {
      let s = 0;
      for (let k = 0; k < p; k++) s += A[j][k] * zVar[k] * A[l][k];
      cov[j][l] = s;
      cov[l][j] = s;
    }
  }

  const invRes = logDetAndInvSPD(cov);
  const d2 = invRes ? mahalanobisSqAll(X, mean, invRes.inv) : new Array<number>(n).fill(NaN);
  const cutoff = chiSquaredQuantile(0.975, p);
  return {
    cov,
    mean,
    mahalanobis: d2.map((v) => Math.sqrt(v)),
    outliers: d2.map((v) => v > cutoff),
  };
}

/**
 * Robust multivariate location and covariance estimation via Fast-MCD or OGK,
 * matching MATLAB `robustcov(X)`.
 *
 * @param X - Observation matrix (`n x p`, with `n > p`)
 * @param opts - Optional `{ method: 'fmcd' | 'ogk', outlierFraction, seed, numTrials }`
 * @returns `{ cov, mean, mahalanobis, outliers }`
 */
export function robustcov(X: NumericMatrix2D, opts?: RobustCovOptions): RobustCovResult {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('robustcov: options must be a plain object');
    }
    assertKeys('robustcov', opts, ROBUSTCOV_KEYS);
  }
  const data = toRectMatrix('robustcov', X);
  const n = data.length;
  const p = data[0].length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) {
      if (!Number.isFinite(data[i][j])) {
        throw new RangeError('robustcov: input matrix must contain only finite numbers');
      }
    }
  }
  if (n <= p) {
    throw new RangeError(`robustcov: requires more observations (${n}) than variables (${p})`);
  }

  const method: RobustCovMethod = opts?.method ?? 'fmcd';
  if (method !== 'fmcd' && method !== 'ogk') {
    throw new TypeError("robustcov: method must be 'fmcd' or 'ogk'");
  }
  if (method === 'ogk') {
    return robustcovOGK(data);
  }

  const outlierFraction = opts?.outlierFraction ?? 0.25;
  if (
    typeof outlierFraction !== 'number' ||
    !Number.isFinite(outlierFraction) ||
    outlierFraction < 0 ||
    outlierFraction > 0.5
  ) {
    throw new RangeError('robustcov: outlierFraction must be in [0, 0.5]');
  }

  const hMin = Math.floor((n + p + 1) / 2);
  const h = Math.min(n, Math.max(hMin, Math.ceil((1 - outlierFraction) * n)));
  const allIndices = Array.from({ length: n }, (_, i) => i);

  if (h === n) {
    const { mean, cov } = meanAndCovSubset(data, allIndices);
    const invRes = logDetAndInvSPD(cov);
    const d2 = invRes ? mahalanobisSqAll(data, mean, invRes.inv) : new Array<number>(n).fill(NaN);
    const cutoff = chiSquaredQuantile(0.975, p);
    return {
      cov,
      mean,
      mahalanobis: d2.map((v) => Math.sqrt(v)),
      outliers: d2.map((v) => v > cutoff),
    };
  }

  const rng = mulberry32(opts?.seed ?? 0);
  const numTrials = opts?.numTrials ?? Math.min(300, Math.max(40, 25 * p));
  if (!Number.isInteger(numTrials) || numTrials < 1) {
    throw new RangeError('robustcov: numTrials must be a positive integer');
  }

  let bestLogDet = Number.POSITIVE_INFINITY;
  let bestMean: number[] | null = null;
  let bestCov: number[][] | null = null;

  const sampleIndices = (k: number): number[] => {
    const pool = [...allIndices];
    for (let i = 0; i < k; i++) {
      const r = i + Math.floor(rng() * (n - i));
      const tmp = pool[i];
      pool[i] = pool[r];
      pool[r] = tmp;
    }
    return pool.slice(0, k);
  };

  const runCSteps = (
    initIdx: number[],
    maxSteps: number
  ): { logDet: number; mean: number[]; cov: number[][] } | null => {
    let subset = initIdx;
    let cur = meanAndCovSubset(data, subset);
    let invInfo = logDetAndInvSPD(cur.cov);
    let addTries = 0;
    while (!invInfo && subset.length < n && addTries < n) {
      addTries++;
      const chosen = new Set(subset);
      for (let i = 0; i < n; i++) {
        if (!chosen.has(i)) {
          subset = [...subset, i];
          break;
        }
      }
      cur = meanAndCovSubset(data, subset);
      invInfo = logDetAndInvSPD(cur.cov);
    }
    if (!invInfo) return null;

    let prevLogDet = invInfo.logDet;
    for (let step = 0; step < maxSteps; step++) {
      const d2 = mahalanobisSqAll(data, cur.mean, invInfo.inv);
      const order = [...allIndices].sort((a, b) => d2[a] - d2[b]);
      subset = order.slice(0, h);
      cur = meanAndCovSubset(data, subset);
      invInfo = logDetAndInvSPD(cur.cov);
      if (!invInfo) return null;
      if (Math.abs(invInfo.logDet - prevLogDet) <= 1e-12) break;
      prevLogDet = invInfo.logDet;
    }

    return { logDet: invInfo.logDet, mean: cur.mean, cov: cur.cov };
  };

  for (let trial = 0; trial < numTrials; trial++) {
    const cand = runCSteps(sampleIndices(Math.min(n, p + 1)), 15);
    if (cand && cand.logDet < bestLogDet) {
      bestLogDet = cand.logDet;
      bestMean = cand.mean;
      bestCov = cand.cov;
    }
  }

  if (!bestMean || !bestCov) {
    // Fallback to OGK if all subsets were singular
    return robustcovOGK(data);
  }

  // Consistency factor c_alpha = (h / n) / F_{chi2, p+2}(chi2^{-1}_p(h / n))
  const alphaRatio = h / n;
  const qAlpha = chiSquaredQuantile(alphaRatio, p);
  const cFactor = alphaRatio / chiSquaredCDF(qAlpha, p + 2);
  const scaledCov = bestCov.map((row) => row.map((v) => v * cFactor));

  // Reweighting step (Rousseeuw & Van Driessen 1999)
  const scaledInv = logDetAndInvSPD(scaledCov);
  const cutoff = chiSquaredQuantile(0.975, p);
  let finalMean = bestMean;
  let finalCov = scaledCov;

  if (scaledInv) {
    const rawD2 = mahalanobisSqAll(data, bestMean, scaledInv.inv);
    const inliers: number[] = [];
    for (let i = 0; i < n; i++) {
      if (rawD2[i] <= cutoff) inliers.push(i);
    }
    if (inliers.length > p) {
      const rw = meanAndCovSubset(data, inliers);
      const rwInv = logDetAndInvSPD(rw.cov);
      if (rwInv) {
        finalMean = rw.mean;
        finalCov = rw.cov;
      }
    }
  }

  const finalInv = logDetAndInvSPD(finalCov);
  const finalD2 = finalInv
    ? mahalanobisSqAll(data, finalMean, finalInv.inv)
    : new Array<number>(n).fill(NaN);
  return {
    cov: finalCov,
    mean: finalMean,
    mahalanobis: finalD2.map((v) => Math.sqrt(v)),
    outliers: finalD2.map((v) => v > cutoff),
  };
}

function pearsonVectors(a: readonly number[], b: readonly number[]): number {
  const n = a.length;
  if (n < 2) return NaN;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - ma;
    const db = b[i] - mb;
    sab += da * db;
    saa += da * da;
    sbb += db * db;
  }
  const denom = Math.sqrt(saa * sbb);
  if (!(denom > 0)) return NaN;
  return Math.max(-1, Math.min(1, sab / denom));
}

function partialResidual(
  target: readonly number[],
  controls: readonly (readonly number[])[]
): number[] {
  const n = target.length;
  const k = controls.length;
  if (k === 0) {
    const m = target.reduce((s, v) => s + v, 0) / n;
    return target.map((v) => v - m);
  }
  // Design matrix [1, controls...] (n x (k + 1))
  const design: number[][] = new Array(n);
  for (let i = 0; i < n; i++) {
    const row = new Array<number>(k + 1);
    row[0] = 1;
    for (let j = 0; j < k; j++) row[j + 1] = controls[j][i];
    design[i] = row;
  }
  const beta = lstsq(design, target);
  const resid = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let pred = beta[0];
    for (let j = 0; j < k; j++) pred += beta[j + 1] * controls[j][i];
    resid[i] = target[i] - pred;
  }
  return resid;
}

function partialCorrPValue(r: number, n: number, k: number, tail: PartialCorrTail): number {
  if (Number.isNaN(r)) return NaN;
  const df = n - 2 - k;
  if (df <= 0) return NaN;
  if (Math.abs(r) >= 1) {
    if (tail === 'both') return 0;
    if (tail === 'right') return r >= 1 ? 0 : 1;
    return r <= -1 ? 0 : 1;
  }
  const t = r * Math.sqrt(df / (1 - r * r));
  if (tail === 'right') return 1 - studentTCDF(t, df);
  if (tail === 'left') return studentTCDF(t, df);
  return 2 * Math.min(1, 1 - studentTCDF(Math.abs(t), df));
}

function kendallPartialPair(
  x: readonly number[],
  y: readonly number[],
  controls: readonly (readonly number[])[],
  tail: PartialCorrTail
): { r: number; p: number } {
  const n = x.length;
  const k = controls.length;
  if (n < 3) return { r: NaN, p: NaN };
  // Recursive Kendall partial correlation via precision matrix of Kendall tau matrix
  const cols: (readonly number[])[] = [x, y, ...controls];
  const m = cols.length;
  const T: number[][] = Array.from({ length: m }, (_, i) =>
    Array.from({ length: m }, (_, j) => (i === j ? 1 : 0))
  );
  for (let i = 0; i < m; i++) {
    for (let j = i + 1; j < m; j++) {
      const { tau } = _kendallTauCore(Array.from(cols[i]), Array.from(cols[j]));
      T[i][j] = tau;
      T[j][i] = tau;
    }
  }
  let r: number;
  if (k === 0) {
    r = T[0][1];
  } else if (k === 1) {
    const rxy = T[0][1];
    const rxz = T[0][2];
    const ryz = T[1][2];
    const denom = Math.sqrt(Math.max(0, (1 - rxz * rxz) * (1 - ryz * ryz)));
    r = denom > 0 ? Math.max(-1, Math.min(1, (rxy - rxz * ryz) / denom)) : NaN;
  } else {
    // Schur complement on the Kendall tau matrix
    const Zmat: number[][] = Array.from({ length: k }, (_, a) =>
      Array.from({ length: k }, (_, b) => T[a + 2][b + 2])
    );
    const rxz = Array.from({ length: k }, (_, a) => T[0][a + 2]);
    const ryz = Array.from({ length: k }, (_, a) => T[1][a + 2]);
    const wx = lstsq(Zmat, rxz);
    const wy = lstsq(Zmat, ryz);
    let num = T[0][1];
    let vx = 1;
    let vy = 1;
    for (let a = 0; a < k; a++) {
      num -= rxz[a] * wy[a];
      vx -= rxz[a] * wx[a];
      vy -= ryz[a] * wy[a];
    }
    const denom = Math.sqrt(Math.max(0, vx * vy));
    r = denom > 0 ? Math.max(-1, Math.min(1, num / denom)) : NaN;
  }
  if (Number.isNaN(r)) return { r: NaN, p: NaN };
  const dfN = n - k;
  if (dfN < 3) return { r, p: NaN };
  const se = Math.sqrt((2 * (2 * dfN + 5)) / (9 * dfN * (dfN - 1)));
  const z = r / se;
  const cdfVal = normalCDF(z) as number;
  let p: number;
  if (tail === 'right') p = 1 - cdfVal;
  else if (tail === 'left') p = cdfVal;
  else p = 2 * Math.min(1, 1 - (normalCDF(Math.abs(z)) as number));
  return { r, p };
}

function partialPair(
  x: readonly number[],
  y: readonly number[],
  controls: readonly (readonly number[])[],
  type: 'pearson' | 'spearman' | 'kendall',
  tail: PartialCorrTail,
  rowsMode: PartialCorrRows
): { r: number; p: number } {
  const nRaw = x.length;
  const keepIdx: number[] = [];
  for (let i = 0; i < nRaw; i++) {
    let ok = !Number.isNaN(x[i]) && !Number.isNaN(y[i]);
    if (ok) {
      for (let c = 0; c < controls.length; c++) {
        if (Number.isNaN(controls[c][i])) {
          ok = false;
          break;
        }
      }
    }
    if (ok) {
      keepIdx.push(i);
    } else if (rowsMode === 'all') {
      return { r: NaN, p: NaN };
    }
  }
  const xf = keepIdx.map((i) => x[i]);
  const yf = keepIdx.map((i) => y[i]);
  const cf = controls.map((col) => keepIdx.map((i) => col[i]));
  const n = xf.length;
  if (n <= controls.length + 2) {
    return { r: NaN, p: NaN };
  }
  if (type === 'kendall') {
    return kendallPartialPair(xf, yf, cf, tail);
  }
  const rx = type === 'spearman' ? (rankdata(xf) as number[]) : xf;
  const ry = type === 'spearman' ? (rankdata(yf) as number[]) : yf;
  const rc = type === 'spearman' ? cf.map((col) => rankdata(col) as number[]) : cf;
  const ex = partialResidual(rx, rc);
  const ey = partialResidual(ry, rc);
  const r = pearsonVectors(ex, ey);
  const p = partialCorrPValue(r, n, cf.length, tail);
  return { r, p };
}

function toColumnList(
  fn: string,
  input: NumericSequence | NumericMatrix2D
): {
  isVector: boolean;
  cols: number[][];
} {
  if (is2DArray(input)) {
    const mat = toRectMatrix(fn, input);
    const nrows = mat.length;
    const ncols = mat[0].length;
    const cols: number[][] = Array.from({ length: ncols }, (_, c) =>
      Array.from({ length: nrows }, (_, r) => mat[r][c])
    );
    return { isVector: false, cols };
  }
  const vec = numberVector(fn, input);
  return { isVector: true, cols: [vec] };
}

function isPlainOptions(x: unknown): x is PartialCorrOptions {
  return (
    x !== undefined &&
    x !== null &&
    typeof x === 'object' &&
    !Array.isArray(x) &&
    !(x instanceof Float64Array) &&
    typeof (x as { toArray?: unknown }).toArray !== 'function'
  );
}

function parsePartialCorrOptions(
  fn: string,
  opts?: PartialCorrOptions
): {
  type: 'pearson' | 'spearman' | 'kendall';
  tail: PartialCorrTail;
  rows: PartialCorrRows;
} {
  if (opts === undefined) return { type: 'pearson', tail: 'both', rows: 'all' };
  assertKeys(fn, opts, PARTIALCORR_KEYS);
  const rawType = (opts.type ?? opts.Type ?? 'Pearson').toLowerCase();
  if (rawType !== 'pearson' && rawType !== 'spearman' && rawType !== 'kendall') {
    throw new TypeError(`${fn}: Type must be 'Pearson', 'Spearman', or 'Kendall'`);
  }
  const tail = opts.tail ?? opts.Tail ?? 'both';
  if (tail !== 'both' && tail !== 'right' && tail !== 'left') {
    throw new TypeError(`${fn}: Tail must be 'both', 'right', or 'left'`);
  }
  const rows = opts.rows ?? opts.Rows ?? 'all';
  if (rows !== 'all' && rows !== 'complete' && rows !== 'pairwise') {
    throw new TypeError(`${fn}: Rows must be 'all', 'complete', or 'pairwise'`);
  }
  return { type: rawType, tail, rows };
}

/**
 * Compute linear or rank partial correlation coefficients and p-values,
 * matching MATLAB `[rho, pval] = partialcorr(...)`.
 *
 * Supported call forms:
 * - `partialcorr(X, opts?)` — pairwise partial correlations between columns of `X`,
 *   controlling for all remaining columns.
 * - `partialcorr(X, Z, opts?)` — partial correlations between columns of `X` controlling for `Z`.
 * - `partialcorr(X, Y, Z, opts?)` — partial correlations between columns/vectors `X` and `Y`
 *   controlling for vector or matrix `Z`.
 *
 * @returns `{ rho, pval }` (scalars for two vectors, matrices otherwise)
 */
export function partialcorr(
  x: NumericSequence,
  y: NumericSequence,
  z: NumericSequence | NumericMatrix2D,
  opts?: PartialCorrOptions
): PartialCorrResult<number>;
export function partialcorr(
  X: NumericMatrix2D,
  opts?: PartialCorrOptions
): PartialCorrResult<number[][]>;
export function partialcorr(
  X: NumericMatrix2D,
  Z: NumericSequence | NumericMatrix2D,
  opts?: PartialCorrOptions
): PartialCorrResult<number[][]>;
export function partialcorr(
  X: NumericSequence | NumericMatrix2D,
  Y: NumericSequence | NumericMatrix2D,
  Z: NumericSequence | NumericMatrix2D,
  opts?: PartialCorrOptions
): PartialCorrResult<number | number[][]>;
export function partialcorr(
  arg1: NumericSequence | NumericMatrix2D,
  arg2?: NumericSequence | NumericMatrix2D | PartialCorrOptions,
  arg3?: NumericSequence | NumericMatrix2D | PartialCorrOptions,
  arg4?: PartialCorrOptions
): PartialCorrResult<number | number[][]> {
  // Dispatch call forms
  if (arg2 === undefined || isPlainOptions(arg2)) {
    // Form 1: partialcorr(X, opts?)
    const opts = parsePartialCorrOptions('partialcorr', arg2);
    const { cols } = toColumnList('partialcorr', arg1);
    const p = cols.length;
    if (p < 2) throw new RangeError('partialcorr: X must have at least 2 columns');
    const n = cols[0].length;
    let workingCols = cols;
    if (opts.rows === 'complete') {
      const keep: number[] = [];
      for (let i = 0; i < n; i++) {
        if (cols.every((c) => !Number.isNaN(c[i]))) keep.push(i);
      }
      workingCols = cols.map((c) => keep.map((i) => c[i]));
    }
    const rho: number[][] = Array.from({ length: p }, (_, i) =>
      Array.from({ length: p }, (_, j) => (i === j ? 1 : NaN))
    );
    const pval: number[][] = Array.from({ length: p }, (_, i) =>
      Array.from({ length: p }, (_, j) => (i === j ? 1 : NaN))
    );
    for (let i = 0; i < p; i++) {
      for (let j = i + 1; j < p; j++) {
        const controls = workingCols.filter((_, idx) => idx !== i && idx !== j);
        const res = partialPair(
          workingCols[i],
          workingCols[j],
          controls,
          opts.type,
          opts.tail,
          opts.rows === 'complete' ? 'all' : opts.rows
        );
        rho[i][j] = res.r;
        rho[j][i] = res.r;
        pval[i][j] = res.p;
        pval[j][i] = res.p;
      }
    }
    return { rho, pval };
  }

  if (arg3 === undefined || isPlainOptions(arg3)) {
    // Form 2: partialcorr(X, Z, opts?)
    const opts = parsePartialCorrOptions('partialcorr', arg3);
    const xList = toColumnList('partialcorr', arg1);
    const zList = toColumnList('partialcorr', arg2);
    const n = xList.cols[0].length;
    if (zList.cols[0].length !== n) {
      throw new RangeError('partialcorr: X and Z must have the same number of rows');
    }
    let xCols = xList.cols;
    let zCols = zList.cols;
    if (opts.rows === 'complete') {
      const keep: number[] = [];
      for (let i = 0; i < n; i++) {
        if (xCols.every((c) => !Number.isNaN(c[i])) && zCols.every((c) => !Number.isNaN(c[i]))) {
          keep.push(i);
        }
      }
      xCols = xCols.map((c) => keep.map((i) => c[i]));
      zCols = zCols.map((c) => keep.map((i) => c[i]));
    }
    const p = xCols.length;
    const rho: number[][] = Array.from({ length: p }, (_, i) =>
      Array.from({ length: p }, (_, j) => (i === j ? 1 : NaN))
    );
    const pval: number[][] = Array.from({ length: p }, (_, i) =>
      Array.from({ length: p }, (_, j) => (i === j ? 1 : NaN))
    );
    for (let i = 0; i < p; i++) {
      for (let j = i + 1; j < p; j++) {
        const res = partialPair(
          xCols[i],
          xCols[j],
          zCols,
          opts.type,
          opts.tail,
          opts.rows === 'complete' ? 'all' : opts.rows
        );
        rho[i][j] = res.r;
        rho[j][i] = res.r;
        pval[i][j] = res.p;
        pval[j][i] = res.p;
      }
    }
    return { rho, pval };
  }

  // Form 3: partialcorr(X, Y, Z, opts?)
  const opts = parsePartialCorrOptions('partialcorr', arg4);
  const xList = toColumnList('partialcorr', arg1);
  const yList = toColumnList('partialcorr', arg2);
  const zList = toColumnList('partialcorr', arg3);
  const n = xList.cols[0].length;
  if (yList.cols[0].length !== n || zList.cols[0].length !== n) {
    throw new RangeError('partialcorr: X, Y, and Z must have the same number of rows');
  }
  let xCols = xList.cols;
  let yCols = yList.cols;
  let zCols = zList.cols;
  if (opts.rows === 'complete') {
    const keep: number[] = [];
    for (let i = 0; i < n; i++) {
      if (
        xCols.every((c) => !Number.isNaN(c[i])) &&
        yCols.every((c) => !Number.isNaN(c[i])) &&
        zCols.every((c) => !Number.isNaN(c[i]))
      ) {
        keep.push(i);
      }
    }
    xCols = xCols.map((c) => keep.map((i) => c[i]));
    yCols = yCols.map((c) => keep.map((i) => c[i]));
    zCols = zCols.map((c) => keep.map((i) => c[i]));
  }

  if (xList.isVector && yList.isVector) {
    const res = partialPair(
      xCols[0],
      yCols[0],
      zCols,
      opts.type,
      opts.tail,
      opts.rows === 'complete' ? 'all' : opts.rows
    );
    return { rho: res.r, pval: res.p };
  }

  const px = xCols.length;
  const py = yCols.length;
  const rho: number[][] = Array.from({ length: px }, () => new Array<number>(py));
  const pval: number[][] = Array.from({ length: px }, () => new Array<number>(py));
  for (let i = 0; i < px; i++) {
    for (let j = 0; j < py; j++) {
      const res = partialPair(
        xCols[i],
        yCols[j],
        zCols,
        opts.type,
        opts.tail,
        opts.rows === 'complete' ? 'all' : opts.rows
      );
      rho[i][j] = res.r;
      pval[i][j] = res.p;
    }
  }
  return { rho, pval };
}

/**
 * MATLAB-compatible `partialcorri(X, index?, opts?)`: computes partial correlation
 * coefficients controlling for all other variables in `X`, or for a selected subset
 * of variable indices `index` (0-based) adjusted for the remaining columns of `X`.
 *
 * @param X - Observation matrix (`n x p`, with `p >= 2`)
 * @param indexOrOpts - Optional 0-based column index / index array to adjust, or options
 * @param opts - Optional `{ type, tail, rows }`
 * @returns `{ rho, pval }`
 */
export function partialcorri(
  X: NumericMatrix2D,
  indexOrOpts?: number | readonly number[] | PartialCorrOptions,
  opts?: PartialCorrOptions
): PartialCorrResult<number[][]> {
  if (indexOrOpts === undefined || isPlainOptions(indexOrOpts)) {
    return partialcorr(X, indexOrOpts);
  }
  const mat = toRectMatrix('partialcorri', X);
  const nrows = mat.length;
  const ncols = mat[0].length;
  const indices = typeof indexOrOpts === 'number' ? [indexOrOpts] : Array.from(indexOrOpts);
  const idxSet = new Set<number>();
  for (const idx of indices) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= ncols) {
      throw new RangeError(`partialcorri: column index ${idx} out of range [0, ${ncols - 1}]`);
    }
    idxSet.add(idx);
  }
  const targetCols = Array.from(idxSet);
  const controlCols: number[] = [];
  for (let c = 0; c < ncols; c++) {
    if (!idxSet.has(c)) controlCols.push(c);
  }
  if (targetCols.length === 0) {
    throw new RangeError('partialcorri: index list must be non-empty');
  }
  if (controlCols.length === 0) {
    return partialcorr(X, opts);
  }
  const subX = Array.from({ length: nrows }, (_, r) => targetCols.map((c) => mat[r][c]));
  const subZ = Array.from({ length: nrows }, (_, r) => controlCols.map((c) => mat[r][c]));
  return partialcorr(subX, subZ, opts);
}

const VALID_XCORR_SCALES = new Set<XCorrScale>([
  'none',
  'biased',
  'unbiased',
  'coeff',
  'normalized',
]);

function isXCorrScale(v: unknown): v is XCorrScale {
  return typeof v === 'string' && VALID_XCORR_SCALES.has(v as XCorrScale);
}

/**
 * MATLAB-compatible cross-correlation `[r, lags] = xcorr(x, y?, maxlag?, scaleopt?)`.
 *
 * Computes `R_xy[lag] = sum_n x[n + lag] * y[n]` for `lag = -maxlag .. +maxlag`,
 * zero-padding the shorter sequence to `N = max(x.length, y.length)`.
 *
 * @param x - First sequence
 * @param arg2 - Optional second sequence `y`, `maxlag`, `scale`, or `{ maxlag, scale }`
 * @param arg3 - Optional `maxlag`, `scale`, or `{ maxlag, scale }`
 * @param arg4 - Optional `scale`
 * @returns `{ values, lags }`
 */
export function xcorr(
  x: NumericSequence,
  arg2?: NumericSequence | number | XCorrScale | XCorrOptions,
  arg3?: number | XCorrScale | XCorrOptions,
  arg4?: XCorrScale
): XCorrResult {
  const xv = numberVector('xcorr', x);
  if (xv.length === 0) throw new RangeError('xcorr: input sequence must be non-empty');

  let yv: number[] | null = null;
  let maxlag: number | undefined;
  let scale: XCorrScale = 'none';

  const parseOptArg = (
    a: unknown,
    curMaxlag: number | undefined,
    curScale: XCorrScale
  ): { maxlag: number | undefined; scale: XCorrScale } => {
    if (a === undefined) return { maxlag: curMaxlag, scale: curScale };
    if (typeof a === 'number') {
      return { maxlag: a, scale: curScale };
    }
    if (typeof a === 'string') {
      if (!isXCorrScale(a)) {
        throw new TypeError(
          `xcorr: scale must be 'none', 'biased', 'unbiased', 'coeff', or 'normalized', got '${a}'`
        );
      }
      return { maxlag: curMaxlag, scale: a };
    }
    if (a !== null && typeof a === 'object' && !Array.isArray(a)) {
      const o = a as XCorrOptions;
      assertKeys('xcorr', o, XCORR_KEYS);
      let nextScale = curScale;
      if (o.scale !== undefined) {
        if (!isXCorrScale(o.scale)) {
          throw new TypeError(`xcorr: invalid scale '${String(o.scale)}'`);
        }
        nextScale = o.scale;
      }
      return {
        maxlag: o.maxlag !== undefined ? o.maxlag : curMaxlag,
        scale: nextScale,
      };
    }
    throw new TypeError('xcorr: invalid option argument');
  };

  const isSecondSequence =
    arg2 !== undefined &&
    (Array.isArray(arg2) ||
      arg2 instanceof Float64Array ||
      (typeof arg2 === 'object' &&
        arg2 !== null &&
        typeof (arg2 as { toArray?: unknown }).toArray === 'function'));

  if (isSecondSequence) {
    yv = numberVector('xcorr', arg2 as NumericSequence);
    if (yv.length === 0) throw new RangeError('xcorr: second sequence must be non-empty');
    ({ maxlag, scale } = parseOptArg(arg3, maxlag, scale));
    ({ maxlag, scale } = parseOptArg(arg4, maxlag, scale));
  } else {
    ({ maxlag, scale } = parseOptArg(arg2, maxlag, scale));
    ({ maxlag, scale } = parseOptArg(arg3, maxlag, scale));
  }

  const isAuto = yv === null;
  const N = isAuto ? xv.length : Math.max(xv.length, yv!.length);
  const ml = maxlag === undefined ? N - 1 : maxlag;
  if (!Number.isInteger(ml) || ml < 0) {
    throw new RangeError('xcorr: maxlag must be a non-negative integer');
  }

  // Zero-pad to length N
  const xp = new Float64Array(N);
  const yp = new Float64Array(N);
  for (let i = 0; i < xv.length; i++) xp[i] = xv[i];
  if (isAuto) {
    for (let i = 0; i < xv.length; i++) yp[i] = xv[i];
  } else {
    for (let i = 0; i < yv!.length; i++) yp[i] = yv![i];
  }

  let normDenom = 1;
  if (scale === 'coeff' || scale === 'normalized') {
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < N; i++) {
      sx += xp[i] * xp[i];
      sy += yp[i] * yp[i];
    }
    normDenom = Math.sqrt(sx * sy);
  }

  const totalLags = 2 * ml + 1;
  const lags = new Array<number>(totalLags);
  const values = new Array<number>(totalLags);

  for (let idx = 0; idx < totalLags; idx++) {
    const lag = idx - ml;
    lags[idx] = lag;
    let sum = 0;
    if (Math.abs(lag) < N) {
      if (lag >= 0) {
        const limit = N - lag;
        for (let n = 0; n < limit; n++) {
          sum += xp[n + lag] * yp[n];
        }
      } else {
        const shift = -lag;
        const limit = N - shift;
        for (let n = 0; n < limit; n++) {
          sum += xp[n] * yp[n + shift];
        }
      }
    }

    if (scale === 'biased') {
      values[idx] = sum / N;
    } else if (scale === 'unbiased') {
      const denom = N - Math.abs(lag);
      values[idx] = denom > 0 ? sum / denom : 0;
    } else if (scale === 'coeff' || scale === 'normalized') {
      values[idx] = normDenom > 0 ? sum / normDenom : NaN;
    } else {
      values[idx] = sum;
    }
  }
  return { values, lags };
}

/**
 * MATLAB-compatible cross-covariance `xcov(x, y?, maxlag?, scaleopt?)`:
 * removes the sample means from `x` (and `y`) and computes {@link xcorr}.
 *
 * @param x - First sequence
 * @param arg2 - Optional second sequence `y`, `maxlag`, `scale`, or options
 * @param arg3 - Optional `maxlag`, `scale`, or options
 * @param arg4 - Optional `scale`
 * @returns `{ values, lags }`
 */
export function xcov(
  x: NumericSequence,
  arg2?: NumericSequence | number | XCorrScale | XCorrOptions,
  arg3?: number | XCorrScale | XCorrOptions,
  arg4?: XCorrScale
): XCorrResult {
  const xv = numberVector('xcov', x);
  if (xv.length === 0) throw new RangeError('xcov: input sequence must be non-empty');
  const mx = xv.reduce((s, v) => s + v, 0) / xv.length;
  const xc = xv.map((v) => v - mx);

  const isSecondSequence =
    arg2 !== undefined &&
    (Array.isArray(arg2) ||
      arg2 instanceof Float64Array ||
      (typeof arg2 === 'object' &&
        arg2 !== null &&
        typeof (arg2 as { toArray?: unknown }).toArray === 'function'));

  if (isSecondSequence) {
    const yv = numberVector('xcov', arg2 as NumericSequence);
    if (yv.length === 0) throw new RangeError('xcov: second sequence must be non-empty');
    const my = yv.reduce((s, v) => s + v, 0) / yv.length;
    const yc = yv.map((v) => v - my);
    return xcorr(xc, yc, arg3, arg4);
  }
  return xcorr(xc, arg2, arg3, arg4);
}

/**
 * Wolfram Language `AbsoluteCorrelation`: sample uncentered second cross-moment
 * `(1 / n) * sum(v[i] * w[i])` for two vectors, `(1 / n) * A^T * A` for one matrix,
 * or `(1 / n) * A^T * B` for two matrices.
 *
 * @param a - Vector or `n x p` matrix
 * @param b - Optional second vector or `n x q` matrix
 * @returns Scalar (for two vectors) or matrix of uncentered cross-moments
 */
export function AbsoluteCorrelation(a: NumericSequence, b: NumericSequence): number;
export function AbsoluteCorrelation(a: NumericMatrix2D, b?: NumericMatrix2D): number[][];
export function AbsoluteCorrelation(
  a: NumericSequence | NumericMatrix2D,
  b?: NumericSequence | NumericMatrix2D
): number | number[][] {
  if (is2DArray(a)) {
    const A = toRectMatrix('AbsoluteCorrelation', a);
    const n = A.length;
    const p = A[0].length;
    if (b === undefined) {
      const out: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
      for (let j = 0; j < p; j++) {
        for (let k = j; k < p; k++) {
          let s = 0;
          for (let i = 0; i < n; i++) s += A[i][j] * A[i][k];
          out[j][k] = s / n;
          out[k][j] = out[j][k];
        }
      }
      return out;
    }
    if (!is2DArray(b)) {
      throw new TypeError('AbsoluteCorrelation: both arguments must be matrices or both vectors');
    }
    const B = toRectMatrix('AbsoluteCorrelation', b);
    if (B.length !== n) {
      throw new RangeError('AbsoluteCorrelation: matrices must have the same number of rows');
    }
    const q = B[0].length;
    const out: number[][] = Array.from({ length: p }, () => new Array<number>(q).fill(0));
    for (let j = 0; j < p; j++) {
      for (let k = 0; k < q; k++) {
        let s = 0;
        for (let i = 0; i < n; i++) s += A[i][j] * B[i][k];
        out[j][k] = s / n;
      }
    }
    return out;
  }

  const v = numberVector('AbsoluteCorrelation', a);
  if (v.length === 0) throw new RangeError('AbsoluteCorrelation: input must be non-empty');
  const w = b === undefined ? v : numberVector('AbsoluteCorrelation', b as NumericSequence);
  if (v.length !== w.length) {
    throw new RangeError('AbsoluteCorrelation: vectors must have the same length');
  }
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i] * w[i];
  return s / v.length;
}

function blomqvistPair(x: readonly number[], y: readonly number[]): number {
  const n = x.length;
  if (n < 2) return NaN;
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(x[i]) || Number.isNaN(y[i])) return NaN;
  }
  const mx = medianVec(x);
  const my = medianVec(y);
  const sx = new Array<number>(n);
  const sy = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    sx[i] = Math.sign(x[i] - mx);
    sy[i] = Math.sign(y[i] - my);
  }
  return pearsonVectors(sx, sy);
}

/**
 * Wolfram Language `BlomqvistBeta`: Blomqvist's medial correlation coefficient,
 * defined as `Correlation(sign(x - median(x)), sign(y - median(y)))`.
 *
 * @param a - First vector or `n x p` matrix
 * @param b - Optional second vector or `n x q` matrix
 * @returns Scalar coefficient in `[-1, 1]` (two vectors) or matrix of pairwise coefficients
 */
export function BlomqvistBeta(a: NumericSequence, b: NumericSequence): number;
export function BlomqvistBeta(a: NumericMatrix2D, b?: NumericMatrix2D): number[][];
export function BlomqvistBeta(
  a: NumericSequence | NumericMatrix2D,
  b?: NumericSequence | NumericMatrix2D
): number | number[][] {
  if (is2DArray(a)) {
    const A = toRectMatrix('BlomqvistBeta', a);
    const n = A.length;
    const p = A[0].length;
    const aCols = Array.from({ length: p }, (_, j) => Array.from({ length: n }, (_, i) => A[i][j]));
    if (b === undefined) {
      const out: number[][] = Array.from({ length: p }, (_, i) =>
        Array.from({ length: p }, (_, j) => (i === j ? 1 : NaN))
      );
      for (let i = 0; i < p; i++) {
        for (let j = i + 1; j < p; j++) {
          const beta = blomqvistPair(aCols[i], aCols[j]);
          out[i][j] = beta;
          out[j][i] = beta;
        }
      }
      return out;
    }
    if (!is2DArray(b)) {
      throw new TypeError('BlomqvistBeta: both arguments must be matrices or both vectors');
    }
    const B = toRectMatrix('BlomqvistBeta', b);
    if (B.length !== n) {
      throw new RangeError('BlomqvistBeta: matrices must have the same number of rows');
    }
    const q = B[0].length;
    const bCols = Array.from({ length: q }, (_, j) => Array.from({ length: n }, (_, i) => B[i][j]));
    return Array.from({ length: p }, (_, i) =>
      Array.from({ length: q }, (_, j) => blomqvistPair(aCols[i], bCols[j]))
    );
  }

  if (b === undefined || is2DArray(b)) {
    throw new TypeError('BlomqvistBeta: expected two vectors or one/two matrices');
  }
  const x = numberVector('BlomqvistBeta', a);
  const y = numberVector('BlomqvistBeta', b);
  if (x.length !== y.length) {
    throw new RangeError('BlomqvistBeta: vectors must have the same length');
  }
  return blomqvistPair(x, y);
}

/** Return payload from a registered symbolic divide hook. */
export type DivideHookResult = { handled: true; value: unknown } | null;

/** Hooks registered by `@danielsimonjr/mathts-functions` for symbolic `mldivide`/`mrdivide`. */
export interface SymbolicDivideHooks {
  mldivide?: (a: unknown, b: unknown) => DivideHookResult;
  mrdivide?: (a: unknown, b: unknown) => DivideHookResult;
}

let symbolicDivideHooks: SymbolicDivideHooks = {};

/**
 * Register symbolic dispatch hooks for {@link mldivide} and {@link mrdivide}.
 * Exported only via `@danielsimonjr/mathts-statistics/internal/analysis`.
 */
export function _registerDivideHandlers(hooks: SymbolicDivideHooks): void {
  symbolicDivideHooks = { ...symbolicDivideHooks, ...hooks };
}

function unwrapMatrixLike(x: unknown): unknown {
  if (x instanceof DenseMatrix || x instanceof SparseMatrix) {
    return x.toArray();
  }
  return x;
}

function assertNonEmptyMatrix(fn: string, m: unknown): void {
  if (Array.isArray(m) && (m.length === 0 || (Array.isArray(m[0]) && m[0].length === 0))) {
    throw new TypeError(`${fn}: matrix must be non-empty`);
  }
}

/**
 * MATLAB matrix left division `A \ B`: solves `A * X = B` via LU with partial pivoting
 * for square nonsingular `A`, and minimum-norm linear least squares (`lstsq`) for
 * rectangular or rank-deficient `A`. Accepts `number`, nested arrays, `DenseMatrix`,
 * `SparseMatrix`, and (when the CAS layer is loaded) symbolic operands.
 *
 * @param A - Scalar or `m x n` matrix
 * @param B - Scalar, length-`m` vector, or `m x k` matrix
 * @returns Solution `X` (matching shape of `B`)
 */
export function mldivide(A: number, B: number): number;
export function mldivide(A: number, B: NumericSequence): number[];
export function mldivide(A: number, B: NumericMatrix2D | DenseMatrix | SparseMatrix): number[][];
export function mldivide(
  A: NumericMatrix2D | DenseMatrix | SparseMatrix,
  B: NumericSequence
): number[];
export function mldivide(
  A: NumericMatrix2D | DenseMatrix | SparseMatrix,
  B: NumericMatrix2D | DenseMatrix | SparseMatrix
): number[][];
export function mldivide(A: unknown, B: unknown): unknown;
export function mldivide(A: unknown, B: unknown): unknown {
  if (symbolicDivideHooks.mldivide) {
    const res = symbolicDivideHooks.mldivide(A, B);
    if (res !== null) return res.value;
  }
  const uA = unwrapMatrixLike(A);
  const uB = unwrapMatrixLike(B);
  if (typeof uA === 'number') {
    if (typeof uB === 'number') return uB / uA;
    if (is2DArray(uB)) {
      return toRectMatrix('mldivide', uB).map((row) => row.map((v) => v / uA));
    }
    return numberVector('mldivide', uB as NumericSequence).map((v) => v / uA);
  }
  assertNonEmptyMatrix('mldivide', uA);
  if (!is2DArray(uA)) {
    throw new TypeError('mldivide: left-hand side A must be a scalar or 2-D matrix');
  }
  const matA = toRectMatrix('mldivide', uA);
  const m = matA.length;
  const n = matA[0].length;
  if (typeof uB === 'number') {
    throw new TypeError(
      'mldivide: right-hand side B must be a vector or matrix when A is a matrix'
    );
  }
  assertNonEmptyMatrix('mldivide', uB);
  const isMatrixB = is2DArray(uB);
  if (m === n) {
    // Try direct LU solve first for square nonsingular matrices.
    try {
      const fac = lu(matA);
      if (isMatrixB) {
        const matB = toRectMatrix('mldivide', uB);
        if (matB.length !== m) {
          throw new RangeError(`mldivide: B row count (${matB.length}) must match A (${m})`);
        }
        const k = matB[0].length;
        const cols: number[][] = [];
        for (let c = 0; c < k; c++) {
          const rhs = matB.map((r) => r[c]);
          cols.push(luSolve(fac, rhs));
        }
        return Array.from({ length: n }, (_, i) => cols.map((col) => col[i]));
      }
      const vecB = numberVector('mldivide', uB as NumericSequence);
      if (vecB.length !== m) {
        throw new RangeError(`mldivide: B length (${vecB.length}) must match A rows (${m})`);
      }
      return luSolve(fac, vecB);
    } catch (err) {
      if (err instanceof RangeError) throw err;
      // Singular square matrix: fall through to minimum-norm least-squares solve.
    }
  }

  if (isMatrixB) {
    const matB = toRectMatrix('mldivide', uB);
    if (matB.length !== m) {
      throw new RangeError(`mldivide: B row count (${matB.length}) must match A (${m})`);
    }
    return lstsq(matA, matB);
  }
  const vecB = numberVector('mldivide', uB as NumericSequence);
  if (vecB.length !== m) {
    throw new RangeError(`mldivide: B length (${vecB.length}) must match A rows (${m})`);
  }
  return lstsq(matA, vecB);
}

/**
 * MATLAB matrix right division `A / B`: solves `X * B = A`, computed as `(B^T \ A^T)^T`.
 * Accepts `number`, nested arrays, `DenseMatrix`, `SparseMatrix`, and (when the CAS layer
 * is loaded) symbolic operands.
 *
 * @param A - Scalar, row vector (length `n`), or `m x n` matrix
 * @param B - Scalar or `k x n` matrix
 * @returns Solution `X` (`m x k`, or length-`k` vector when `A` is a vector)
 */
export function mrdivide(A: number, B: number): number;
export function mrdivide(A: NumericSequence, B: number): number[];
export function mrdivide(A: NumericMatrix2D | DenseMatrix | SparseMatrix, B: number): number[][];
export function mrdivide(
  A: NumericSequence,
  B: NumericMatrix2D | DenseMatrix | SparseMatrix
): number[];
export function mrdivide(
  A: NumericMatrix2D | DenseMatrix | SparseMatrix,
  B: NumericMatrix2D | DenseMatrix | SparseMatrix
): number[][];
export function mrdivide(A: unknown, B: unknown): unknown;
export function mrdivide(A: unknown, B: unknown): unknown {
  if (symbolicDivideHooks.mrdivide) {
    const res = symbolicDivideHooks.mrdivide(A, B);
    if (res !== null) return res.value;
  }
  const uA = unwrapMatrixLike(A);
  const uB = unwrapMatrixLike(B);
  if (typeof uB === 'number') {
    if (typeof uA === 'number') return uA / uB;
    if (is2DArray(uA)) {
      return toRectMatrix('mrdivide', uA).map((row) => row.map((v) => v / uB));
    }
    return numberVector('mrdivide', uA as NumericSequence).map((v) => v / uB);
  }
  if (typeof uA === 'number') {
    throw new TypeError('mrdivide: left-hand side A must be a vector or matrix when B is a matrix');
  }
  assertNonEmptyMatrix('mrdivide', uB);
  if (!is2DArray(uB)) {
    throw new TypeError('mrdivide: right-hand side B must be a scalar or 2-D matrix');
  }
  const matB = toRectMatrix('mrdivide', uB);
  const Bt = transposeNestedArray(matB);
  assertNonEmptyMatrix('mrdivide', uA);
  if (is2DArray(uA)) {
    const matA = toRectMatrix('mrdivide', uA);
    if (matA[0].length !== matB[0].length) {
      throw new RangeError(
        `mrdivide: A column count (${matA[0].length}) must match B column count (${matB[0].length})`
      );
    }
    const At = transposeNestedArray(matA);
    const Xt = mldivide(Bt, At) as number[][];
    return transposeNestedArray(Xt);
  }
  const vecA = numberVector('mrdivide', uA as NumericSequence);
  if (vecA.length !== matB[0].length) {
    throw new RangeError(
      `mrdivide: A length (${vecA.length}) must match B column count (${matB[0].length})`
    );
  }
  return mldivide(Bt, vecA);
}
