/**
 * Ordinary least-squares regression for a general design matrix (Wave — ML primitives).
 *
 * `linearRegression` (`../statistics/statistical-models/linear-regression.ts`) only handles a single predictor
 * (`y ≈ slope·x + intercept`, matching `scipy.stats.linregress`). `ols` generalizes
 * to an arbitrary number of predictors via the normal equations, with the same
 * `studentTTwoSidedP`-based significance testing (the tail computed directly).
 */
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import {
  isDeterministic,
  mathTyped,
  pairwiseDot,
  sumSquaredDeviations,
} from '@danielsimonjr/mathts-core';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import {
  DENSE_MATRIX_MAX_ELEMENTS,
  DenseMatrix,
  backendManager,
  matMul as matmul,
  wasmBackend,
} from '@danielsimonjr/mathts-matrix';
import { studentTTwoSidedP } from '../distribution-functions/cdf-quantile.js';

/** Options for `ols`. */
export interface OlsOptions {
  /** Prepend a column of ones (default true). */
  intercept?: boolean;
}

/** Result of `ols`: the coefficients and their inference statistics. */
export interface OlsResult {
  /** Fitted coefficients (intercept first, if included). */
  coefficients: number[];
  /** Standard error of each coefficient. */
  stderr: number[];
  /** t-statistic for each coefficient (H0: coefficient = 0). */
  tValues: number[];
  /** Two-sided p-value for each coefficient's t-statistic. */
  pValues: number[];
  /** Coefficient of determination. */
  r2: number;
  /** R² adjusted for the number of predictors. */
  adjR2: number;
  /** Overall model F-statistic (H0: all slope coefficients = 0). */
  fStat: number;
  /** Residuals y - Xβ. */
  residuals: number[];
}

function transpose(m: number[][]): number[][] {
  const rows = m.length;
  const cols = m[0].length;
  const out: number[][] = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      out[j][i] = m[i][j];
    }
  }
  return out;
}

function matVec(a: number[][], v: number[]): number[] {
  return a.map((row) => row.reduce((sum, val, j) => sum + val * v[j], 0));
}

/**
 * Invert a symmetric positive matrix via Gauss-Jordan elimination with partial
 * pivoting, after equilibrating it by its diagonal (`A' = D⁻¹ A D⁻¹`,
 * `D = diag(√Aᵢᵢ)`), so the singularity test is scale-free: an SI-scaled design
 * (columns of order 1e-20) is as far from singular as a unit one, and a pivot
 * below 1e-12 on the equilibrated matrix is a genuinely collinear design.
 * A zero diagonal entry is an all-zero column and is singular outright.
 */
function invert(a: number[][]): number[][] {
  const scale = a.map((row, i) => Math.sqrt(Math.abs(row[i])));
  if (scale.some((s) => !(s > 0) || !Number.isFinite(s))) {
    throw new NumericError({
      reason: 'singular',
      fn: 'ols',
      message: 'ols: X^T X is singular (predictors are collinear)',
    });
  }
  const equilibrated = a.map((row, i) => row.map((v, j) => v / (scale[i] * scale[j])));
  const inv = invertUnscaled(equilibrated);
  return inv.map((row, i) => row.map((v, j) => v / (scale[i] * scale[j])));
}

function invertUnscaled(a: number[][]): number[][] {
  const n = a.length;
  // Augment [A | I]
  const M = a.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > maxVal) {
        maxVal = Math.abs(M[row][col]);
        pivotRow = row;
      }
    }
    if (maxVal < 1e-12)
      throw new NumericError({
        reason: 'singular',
        fn: 'ols',
        message: 'ols: X^T X is singular (predictors are collinear)',
      });
    if (pivotRow !== col) [M[col], M[pivotRow]] = [M[pivotRow], M[col]];

    const pivot = M[col][col];
    for (let j = 0; j < 2 * n; j++) M[col][j] /= pivot;

    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = M[row][col];
      if (factor === 0) continue;
      for (let j = 0; j < 2 * n; j++) {
        M[row][j] -= factor * M[col][j];
      }
    }
  }

  return M.map((row) => row.slice(n));
}

/**
 * Multiple linear regression `y ≈ Xβ` by ordinary least squares (normal equations),
 * with full inference: standard errors, t/p-values per coefficient, R²/adjusted-R²,
 * the overall model F-statistic, and residuals.
 *
 * @param XInput - Design matrix (rows = observations, cols = predictors)
 * @param response - Response vector (length = number of observations)
 * @param opts - `intercept` (default true) prepends a column of ones to X
 *
 * @example
 * ols([[1, 1], [2, 0], [3, 1], [4, 0]], [6, 5, 10, 9])
 * // => coefficients ~= [1, 2, 3] (y = 1 + 2*x1 + 3*x2), r2 = 1
 */
export const ols = /* @__PURE__ */ mathTyped('ols', {
  'any, any': olsValue,
  'any, any, any': olsValue,
}) as typeof olsValue;

function tryOlsNormalEquationsGemm(
  design: number[][],
  y: number[],
  n: number,
  p: number
): { XtX: number[][]; Xty: number[] } | null {
  if (isDeterministic() || !wasmBackend.isReady()) return null;
  if (backendManager.selectBackend(p * n * p, 'multiply').type !== 'wasm') return null;
  const colsXy = p + 1;
  if (
    p * n > DENSE_MATRIX_MAX_ELEMENTS ||
    n * colsXy > DENSE_MATRIX_MAX_ELEMENTS ||
    p * colsXy > DENSE_MATRIX_MAX_ELEMENTS
  ) {
    return null;
  }

  const xtBuf = new Float64Array(p * n);
  const xyBuf = new Float64Array(n * colsXy);
  for (let i = 0; i < n; i++) {
    const row = design[i];
    const xyOff = i * colsXy;
    for (let j = 0; j < p; j++) {
      const v = row[j];
      xtBuf[j * n + i] = v;
      xyBuf[xyOff + j] = v;
    }
    xyBuf[xyOff + p] = y[i];
  }

  const product = backendManager.multiply(
    new DenseMatrix(p, n, xtBuf),
    new DenseMatrix(n, colsXy, xyBuf)
  );
  const out = product.toFloat64Array();
  const XtX: number[][] = new Array(p);
  const Xty = new Array<number>(p);
  for (let j = 0; j < p; j++) {
    const rowOut = new Array<number>(p);
    const off = j * colsXy;
    for (let k = 0; k < p; k++) rowOut[k] = out[off + k];
    XtX[j] = rowOut;
    Xty[j] = out[off + p];
  }
  return { XtX, Xty };
}

function olsValue(
  XInput: NativeMatrixInput<number[][]>,
  response: ScientificVector,
  opts?: OlsOptions
): OlsResult {
  const y = vectorCoordinates('ols', response);
  const X: number[][] = nativeMatrixRows(XInput);
  const n = X.length;
  if (n === 0) throw new Error('ols: empty design matrix');
  if (y.length !== n) throw new Error(`ols: length mismatch (X has ${n} rows, y has ${y.length})`);

  const useIntercept = opts?.intercept !== false;
  const design: number[][] = useIntercept ? X.map((row) => [1, ...row]) : X.map((row) => [...row]);
  const p = design[0].length;
  if (n <= p) throw new Error(`ols: need more observations (${n}) than parameters (${p})`);

  const gemm = tryOlsNormalEquationsGemm(design, y, n, p);
  let XtX: number[][];
  let Xty: number[];
  if (gemm !== null) {
    XtX = gemm.XtX;
    Xty = gemm.Xty;
  } else {
    const Xt = transpose(design);
    XtX = matmul(Xt, design);
    Xty = matVec(Xt, y);
  }
  const XtXinv = invert(XtX);
  const coefficients = matVec(XtXinv, Xty);

  const fitted = matVec(design, coefficients);
  const residuals = y.map((yi, i) => yi - fitted[i]);
  const rss = pairwiseDot(residuals, residuals);

  const tss = sumSquaredDeviations(y);

  const dfResid = n - p;
  const sigma2 = rss / dfResid;

  const stderr = XtXinv.map((row, j) => Math.sqrt(sigma2 * row[j]));
  const tValues = coefficients.map((b, j) => b / stderr[j]);
  const pValues = tValues.map((t) => studentTTwoSidedP(t, dfResid));

  const r2 = tss === 0 ? 1 : 1 - rss / tss;
  const adjR2 = 1 - ((1 - r2) * (n - 1)) / dfResid;
  const fStat = p > 1 ? (tss - rss) / (p - 1) / (rss / dfResid) : NaN;

  return { coefficients, stderr, tValues, pValues, r2, adjR2, fStat, residuals };
}
