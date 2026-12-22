/**
 * Regularized linear and generalized linear regression — `ridge` (L2), `lasso`
 * (L1 + path / CV), `elasticNet` (L1+L2), and `lassoglm` (penalized GLM).
 *
 * `ridge` defaults to centered, unstandardized data (exact backward compatibility,
 * with WASM SIMD GEMM routing on wide designs) and supports `standardize: true`
 * (MATLAB convention).
 *
 * `lasso` supports both the single-penalty form `lasso(X, y, alpha, opts?)`
 * returning `{ coefficients, intercept }` and the MATLAB path/CV form
 * `lasso(X, y, lambdaArray | pathOptions)` returning `{ B, fitInfo }`.
 *
 * `lassoglm` fits L1/elastic-net penalized GLMs (`normal`, `binomial`, `poisson`,
 * `gamma`) via iteratively reweighted coordinate descent (Friedman, Hastie &
 * Tibshirani 2010).
 *
 * @packageDocumentation
 */
import {
  divideByScale,
  isDeterministic,
  mathTyped,
  norm2,
  powerOfTwoScaleOf,
} from '@danielsimonjr/mathts-core';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import {
  DENSE_MATRIX_MAX_ELEMENTS,
  DenseMatrix,
  backendManager,
  wasmBackend,
} from '@danielsimonjr/mathts-matrix';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { type GlmFamily, type GlmLink, resolveGlmLink } from './glm.js';
import { smMulberry32, smRequireMatrix, smRequireVector, smSolveLinear } from './model-linalg.js';

/** Options for {@link ridge}. */
export interface RidgeOptions {
  /** Center X/y and fit an unpenalized intercept (default `true`). */
  intercept?: boolean;
  /** Standardize predictors to unit variance before applying the penalty (default `false`). */
  standardize?: boolean;
  /**
   * When `standardize: true`, return coefficients on the standardized scale if `true`
   * (matching MATLAB `ridge(y, X, k, 1)`), or restore original predictor scale if `false`
   * (default `false`, matching MATLAB `ridge(y, X, k, 0)`).
   */
  scaled?: boolean;
  /** Degrees-of-freedom divisor for predictor standardization (`1` sample std default, or `0` population). */
  ddof?: number;
}

/**
 * Options for single-lambda {@link lasso} and {@link elasticNet}.
 */
export interface CoordinateDescentOptions extends RidgeOptions {
  /** Standardize predictors before coordinate descent (default `true`). */
  standardize?: boolean;
  /** Maximum coordinate-descent sweeps (default `1000`). */
  maxIter?: number;
  /** Convergence tolerance on max coefficient change per sweep (default `1e-7`). */
  tol?: number;
}

/** Options for path / cross-validated {@link lasso}. */
export interface LassoPathOptions {
  /** Explicit non-negative penalty sequence (descending or arbitrary). */
  lambda?: readonly number[];
  /** Number of auto-generated lambdas when `lambda` is omitted (default `50`). */
  numLambda?: number;
  /** Ratio `lambdaMin / lambdaMax` for auto-generated path (default `1e-4`). */
  lambdaRatio?: number;
  /** Elastic-net mixing in `(0, 1]` (`1` = pure lasso default). */
  alpha?: number;
  /** Optional K-fold cross-validation count (`>= 2`). */
  cv?: number;
  /** Standardize predictors (default `true`). */
  standardize?: boolean;
  /** Fit an unpenalized intercept (default `true`). */
  intercept?: boolean;
  /** Maximum coordinate-descent sweeps per lambda (default `1000`). */
  maxIter?: number;
  /** Convergence tolerance (default `1e-7`). */
  tol?: number;
  /** PRNG seed for CV fold shuffling (default `42`). */
  seed?: number;
}

/** Fit metadata for path / CV {@link lasso}. */
export interface LassoFitInfo {
  /** Fitted intercept for each lambda. */
  intercept: number[];
  /** Penalty values evaluated. */
  lambda: number[];
  /** Elastic-net mixing parameter used. */
  alpha: number;
  /** Number of non-zero coefficients at each lambda. */
  df: number[];
  /** Training (or CV if `cv` set) mean squared error at each lambda. */
  mse: number[];
  /** Cross-validation standard error at each lambda (present when `cv` is set). */
  se?: number[];
  /** Index of the lambda achieving minimum MSE. */
  indexMinMSE: number;
  /** Largest-lambda index within 1 SE of minimum CV MSE (present when `cv` is set). */
  index1SE?: number;
  /** Lambda achieving minimum MSE. */
  lambdaMinMSE: number;
  /** 1-SE rule lambda (present when `cv` is set). */
  lambda1SE?: number;
}

/** Result of path / CV {@link lasso}. */
export interface LassoPathResult {
  /** Coefficient matrix (`p x numLambda`), column `k` corresponds to `fitInfo.lambda[k]`. */
  B: number[][];
  /** Fit and cross-validation metadata. */
  fitInfo: LassoFitInfo;
}

/** Options for {@link lassoglm}. */
export interface LassoGlmOptions extends LassoPathOptions {
  /** Link function (defaults to the family's canonical/standard link). */
  link?: GlmLink;
  /** Optional positive observation weights. */
  weights?: readonly number[];
  /** Optional linear-predictor offset. */
  offset?: readonly number[];
}

/** Fit metadata for {@link lassoglm}. */
export interface LassoGlmFitInfo {
  /** Fitted intercept for each lambda. */
  intercept: number[];
  /** Penalty values evaluated. */
  lambda: number[];
  /** Elastic-net mixing parameter used. */
  alpha: number;
  /** Number of non-zero coefficients at each lambda. */
  df: number[];
  /** Training deviance at each lambda. */
  deviance: number[];
  /** Null (intercept-only) deviance. */
  nullDeviance: number;
  /** Cross-validation mean deviance per observation (present when `cv` is set). */
  cvDeviance?: number[];
  /** Cross-validation standard error (present when `cv` is set). */
  se?: number[];
  /** Index of minimum deviance (CV deviance when `cv` set, else training deviance). */
  indexMinDeviance: number;
  /** 1-SE rule index (present when `cv` is set). */
  index1SE?: number;
  /** Lambda at `indexMinDeviance`. */
  lambdaMinDeviance: number;
  /** Lambda at `index1SE` (present when `cv` is set). */
  lambda1SE?: number;
}

/** Result of {@link lassoglm}. */
export interface LassoGlmResult {
  /** Coefficient matrix (`p x numLambda`). */
  B: number[][];
  /** Fit and cross-validation metadata. */
  fitInfo: LassoGlmFitInfo;
}

/** Result of a single-penalty regularized regression (`ridge`, `lasso`, `elasticNet`). */
export interface RegularizedRegressionResult {
  /** Fitted coefficients, one per predictor column (intercept excluded). */
  coefficients: number[];
  /** Fitted intercept (`0` if `opts.intercept === false` or `opts.scaled === true`). */
  intercept: number;
}

function validate(X: number[][], y: number[], name: string): { n: number; p: number } {
  const n = X.length;
  if (n === 0) throw new Error(`${name}: empty design matrix`);
  if (y.length !== n) {
    throw new Error(`${name}: length mismatch (X has ${n} rows, y has ${y.length})`);
  }
  const p = X[0].length;
  if (p === 0) throw new Error(`${name}: X must have at least one predictor column`);
  return { n, p };
}

function colMeans(X: number[][], n: number, p: number): number[] {
  const means = new Array<number>(p).fill(0);
  for (const row of X) {
    for (let j = 0; j < p; j++) means[j] += row[j];
  }
  for (let j = 0; j < p; j++) means[j] /= n;
  return means;
}

function meanArr(y: number[]): number {
  return y.reduce((s, v) => s + v, 0) / y.length;
}

function center(
  X: number[][],
  y: number[],
  n: number,
  p: number,
  useIntercept: boolean
): { Xc: number[][]; yc: number[]; xMean: number[]; yMean: number } {
  const xMean = useIntercept ? colMeans(X, n, p) : new Array<number>(p).fill(0);
  const yMean = useIntercept ? meanArr(y) : 0;
  const Xc = X.map((row) => row.map((v, j) => v - xMean[j]));
  const yc = y.map((v) => v - yMean);
  return { Xc, yc, xMean, yMean };
}

function dot(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function softThreshold(a: number, lambda: number): number {
  if (a > lambda) return a - lambda;
  if (a < -lambda) return a + lambda;
  return 0;
}

/**
 * Ridge regression (L2-penalized least squares) with closed-form solution on
 * centered data: `β = (XᵀX + αI)⁻¹Xᵀy`. The intercept is never penalized.
 *
 * By default predictors are centered but NOT standardized (preserving existing
 * MathTS behavior). Pass `{ standardize: true }` for MATLAB's standardized ridge
 * convention (and `{ standardize: true, scaled: true }` for coefficients on the
 * standardized scale).
 *
 * @param XInput - Design matrix (`n x p`)
 * @param response - Response vector (`n`)
 * @param alpha - L2 penalty strength (`alpha >= 0`; `alpha = 0` is OLS)
 * @param opts - Optional {@link RidgeOptions}
 * @returns `{ coefficients, intercept }`
 *
 * @example
 * ridge([[1], [2], [3], [4]], [2, 4, 6, 8], 0)
 * // => { coefficients: [2], intercept: 0 }
 */
export const ridge = /* @__PURE__ */ mathTyped('ridge', {
  'any, any, number': ridgeValue,
  'any, any, number, any': ridgeValue,
}) as typeof ridgeValue;

function tryRidgeNormalEquationsGemm(
  Xc: number[][],
  yc: number[],
  n: number,
  p: number,
  alpha: number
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
    const row = Xc[i];
    const xyOff = i * colsXy;
    for (let j = 0; j < p; j++) {
      const v = row[j];
      xtBuf[j * n + i] = v;
      xyBuf[xyOff + j] = v;
    }
    xyBuf[xyOff + p] = yc[i];
  }

  const product = backendManager.multiply(
    new DenseMatrix(p, n, xtBuf),
    new DenseMatrix(n, colsXy, xyBuf)
  );
  const out = product.toFloat64Array();
  const XtX: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const Xty = new Array<number>(p);
  for (let j = 0; j < p; j++) {
    const off = j * colsXy;
    for (let k = j; k < p; k++) {
      const v = out[off + k];
      XtX[j][k] = v;
      XtX[k][j] = v;
    }
    XtX[j][j] += alpha;
    Xty[j] = out[off + p];
  }
  return { XtX, Xty };
}

function ridgeValue(
  XInput: NativeMatrixInput<number[][]>,
  response: ScientificVector,
  alpha: number,
  opts?: RidgeOptions
): RegularizedRegressionResult {
  const y = vectorCoordinates('ridge', response);
  const X: number[][] = nativeMatrixRows(XInput);
  const { n, p } = validate(X, y, 'ridge');
  if (!Number.isFinite(alpha) || alpha < 0) {
    throw new RangeError('ridge: alpha must be non-negative');
  }
  const useIntercept = opts?.intercept !== false;
  const doStandardize = opts?.standardize === true;

  const { Xc, yc, xMean, yMean } = center(X, y, n, p, useIntercept);

  let Xwork = Xc;
  let colScale: number[] | null = null;
  if (doStandardize) {
    const ddof = opts?.ddof ?? 1;
    const denom = Math.max(1, n - ddof);
    const scaleArr = new Array<number>(p);
    for (let j = 0; j < p; j++) {
      let ss = 0;
      for (let i = 0; i < n; i++) ss += Xc[i][j] * Xc[i][j];
      const s = Math.sqrt(ss / denom);
      scaleArr[j] = s === 0 ? 1 : s;
    }
    colScale = scaleArr;
    Xwork = Xc.map((row) => row.map((v, j) => v / scaleArr[j]));
  }

  const gemm = tryRidgeNormalEquationsGemm(Xwork, yc, n, p, alpha);
  let XtX: number[][];
  let Xty: number[];
  if (gemm !== null) {
    XtX = gemm.XtX;
    Xty = gemm.Xty;
  } else {
    XtX = Array.from({ length: p }, () => new Array<number>(p).fill(0));
    Xty = new Array<number>(p).fill(0);
    for (let j = 0; j < p; j++) {
      for (let k = j; k < p; k++) {
        let s = 0;
        for (let i = 0; i < n; i++) s += Xwork[i][j] * Xwork[i][k];
        XtX[j][k] = s;
        XtX[k][j] = s;
      }
      XtX[j][j] += alpha;
      for (let i = 0; i < n; i++) Xty[j] += Xwork[i][j] * yc[i];
    }
  }

  const betaSolved = smSolveLinear(XtX, Xty, 'ridge');
  if (doStandardize && colScale !== null) {
    if (opts?.scaled === true) {
      return { coefficients: betaSolved, intercept: 0 };
    }
    const scaleArr = colScale;
    const coefficients = betaSolved.map((b, j) => b / scaleArr[j]);
    const intercept = useIntercept ? yMean - dot(xMean, coefficients) : 0;
    return { coefficients, intercept };
  }
  const intercept = useIntercept ? yMean - dot(xMean, betaSolved) : 0;
  return { coefficients: betaSolved, intercept };
}

/** Standardize centered columns to unit RMS (population, ddof=0). Constant columns keep scale 1. */
function standardizeColumns(
  Xc: number[][],
  n: number,
  p: number
): { Xs: number[][]; scale: number[] } {
  const scale = new Array<number>(p);
  for (let j = 0; j < p; j++) {
    const column = Xc.map((row) => row[j]);
    const unit = powerOfTwoScaleOf(column);
    const rms = norm2(divideByScale(column, unit)) / Math.sqrt(n);
    scale[j] = rms === 0 ? 1 : rms * unit || unit;
  }
  const Xs = Xc.map((row) => row.map((v, j) => v / scale[j]));
  return { Xs, scale };
}

function coordinateDescent(
  Xs: number[][],
  yc: number[],
  n: number,
  p: number,
  l1: number,
  l2: number,
  maxIter: number,
  tol: number,
  colNormSq?: number[],
  warmStart?: readonly number[]
): number[] {
  const beta = warmStart ? [...warmStart] : new Array<number>(p).fill(0);
  const z = colNormSq ?? new Array<number>(p).fill(n);
  const residual = [...yc];
  if (warmStart) {
    for (let i = 0; i < n; i++) {
      let xb = 0;
      for (let j = 0; j < p; j++) xb += Xs[i][j] * beta[j];
      residual[i] -= xb;
    }
  }

  const cols: number[][] = Array.from({ length: p }, (_, j) => Xs.map((row) => row[j]));

  for (let iter = 0; iter < maxIter; iter++) {
    let maxChange = 0;
    for (let j = 0; j < p; j++) {
      const col = cols[j];
      const oldBeta = beta[j];
      const denom = z[j] + l2;
      if (denom === 0) continue;
      let rho = 0;
      for (let i = 0; i < n; i++) rho += col[i] * (residual[i] + col[i] * oldBeta);

      const newBeta = softThreshold(rho, l1) / denom;
      if (newBeta !== oldBeta) {
        const delta = newBeta - oldBeta;
        for (let i = 0; i < n; i++) residual[i] -= col[i] * delta;
        beta[j] = newBeta;
        maxChange = Math.max(maxChange, Math.abs(delta));
      }
    }
    if (maxChange < tol) break;
  }
  return beta;
}

function finishPenalized(
  X: number[][],
  y: number[],
  n: number,
  p: number,
  l1: number,
  l2: number,
  opts?: CoordinateDescentOptions
): RegularizedRegressionResult {
  const useIntercept = opts?.intercept !== false;
  const doStandardize = opts?.standardize !== false;
  const maxIter = opts?.maxIter ?? 1000;
  const tol = opts?.tol ?? 1e-7;

  const { Xc, yc, xMean, yMean } = center(X, y, n, p, useIntercept);
  if (doStandardize) {
    const { Xs, scale } = standardizeColumns(Xc, n, p);
    const betaStd = coordinateDescent(Xs, yc, n, p, l1, l2, maxIter, tol);
    const coefficients = betaStd.map((b, j) => b / scale[j]);
    const intercept = useIntercept ? yMean - dot(xMean, coefficients) : 0;
    return { coefficients, intercept };
  }
  const colSq = new Array<number>(p).fill(0);
  for (let j = 0; j < p; j++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += Xc[i][j] * Xc[i][j];
    colSq[j] = s;
  }
  const coefficients = coordinateDescent(Xc, yc, n, p, l1, l2, maxIter, tol, colSq);
  const intercept = useIntercept ? yMean - dot(xMean, coefficients) : 0;
  return { coefficients, intercept };
}

function buildLambdaPath(
  Xs: number[][],
  yc: number[],
  alpha: number,
  numLambda: number,
  lambdaRatio: number
): number[] {
  const n = Xs.length;
  const p = Xs[0].length;
  let maxCorr = 0;
  for (let j = 0; j < p; j++) {
    let c = 0;
    for (let i = 0; i < n; i++) c += Xs[i][j] * yc[i];
    maxCorr = Math.max(maxCorr, Math.abs(c) / n);
  }
  const lamMax = maxCorr / Math.max(alpha, 1e-3);
  if (numLambda <= 1 || lamMax === 0) return [lamMax];
  const logMax = Math.log(lamMax);
  const logMin = Math.log(lamMax * lambdaRatio);
  const step = (logMax - logMin) / (numLambda - 1);
  return Array.from({ length: numLambda }, (_, k) => Math.exp(logMax - k * step));
}

function fitLassoPathOnData(
  X: number[][],
  y: number[],
  lambdas: readonly number[],
  alpha: number,
  useIntercept: boolean,
  doStandardize: boolean,
  maxIter: number,
  tol: number
): { B: number[][]; intercepts: number[]; mse: number[]; df: number[] } {
  const n = X.length;
  const p = X[0].length;
  const L = lambdas.length;
  const { Xc, yc, xMean, yMean } = center(X, y, n, p, useIntercept);
  let Xwork: number[][];
  let scale: number[];
  let colSq: number[];
  if (doStandardize) {
    const std = standardizeColumns(Xc, n, p);
    Xwork = std.Xs;
    scale = std.scale;
    colSq = new Array<number>(p).fill(n);
  } else {
    Xwork = Xc;
    scale = new Array<number>(p).fill(1);
    colSq = new Array<number>(p).fill(0);
    for (let j = 0; j < p; j++) {
      let s = 0;
      for (let i = 0; i < n; i++) s += Xc[i][j] * Xc[i][j];
      colSq[j] = s;
    }
  }

  const B: number[][] = Array.from({ length: p }, () => new Array<number>(L));
  const intercepts = new Array<number>(L);
  const mse = new Array<number>(L);
  const df = new Array<number>(L);

  let warm = new Array<number>(p).fill(0);
  for (let k = 0; k < L; k++) {
    const lam = lambdas[k];
    if (!Number.isFinite(lam) || lam < 0) {
      throw new RangeError('lasso: lambda values must be finite and non-negative');
    }
    const l1 = n * lam * alpha;
    const l2 = n * lam * (1 - alpha);
    const betaStd = coordinateDescent(Xwork, yc, n, p, l1, l2, maxIter, tol, colSq, warm);
    warm = betaStd;

    const coef = betaStd.map((b, j) => b / scale[j]);
    const b0 = useIntercept ? yMean - dot(xMean, coef) : 0;
    intercepts[k] = b0;
    let nonZero = 0;
    for (let j = 0; j < p; j++) {
      B[j][k] = coef[j];
      if (coef[j] !== 0) nonZero++;
    }
    df[k] = nonZero;
    let rss = 0;
    for (let i = 0; i < n; i++) {
      const pred = b0 + dot(X[i], coef);
      const r = y[i] - pred;
      rss += r * r;
    }
    mse[k] = rss / n;
  }

  return { B, intercepts, mse, df };
}

function makeFoldAssignments(n: number, kFolds: number, seed: number): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  const rng = smMulberry32(seed);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = idx[i];
    idx[i] = idx[j];
    idx[j] = tmp;
  }
  const folds = new Array<number>(n);
  for (let i = 0; i < n; i++) folds[idx[i]] = i % kFolds;
  return folds;
}

function runLassoPath(
  XInput: NativeMatrixInput<number[][]>,
  response: ScientificVector,
  opts: LassoPathOptions
): LassoPathResult {
  const X = smRequireMatrix('lasso', XInput);
  const y = smRequireVector('lasso', response);
  const { n, p } = validate(X, y, 'lasso');

  const alpha = opts.alpha ?? 1;
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha > 1) {
    throw new RangeError('lasso: alpha must be in (0, 1]');
  }
  const useIntercept = opts.intercept !== false;
  const doStandardize = opts.standardize !== false;
  const maxIter = opts.maxIter ?? 1000;
  const tol = opts.tol ?? 1e-7;

  let lambdas: number[];
  if (opts.lambda !== undefined) {
    lambdas = smRequireVector('lasso', opts.lambda);
  } else {
    const numLambda = opts.numLambda ?? 50;
    const lambdaRatio = opts.lambdaRatio ?? 1e-4;
    const { Xc, yc } = center(X, y, n, p, useIntercept);
    const Xwork = doStandardize ? standardizeColumns(Xc, n, p).Xs : Xc;
    lambdas = buildLambdaPath(Xwork, yc, alpha, numLambda, lambdaRatio);
  }

  const fullFit = fitLassoPathOnData(
    X,
    y,
    lambdas,
    alpha,
    useIntercept,
    doStandardize,
    maxIter,
    tol
  );
  const L = lambdas.length;

  let mseOut = fullFit.mse;
  let seOut: number[] | undefined;
  let index1SE: number | undefined;
  let lambda1SE: number | undefined;

  if (opts.cv !== undefined) {
    const kFolds = opts.cv;
    if (!Number.isInteger(kFolds) || kFolds < 2 || kFolds > n) {
      throw new RangeError(`lasso: cv must be an integer in [2, ${n}]`);
    }
    const folds = makeFoldAssignments(n, kFolds, opts.seed ?? 42);
    const foldErrors: number[][] = Array.from({ length: L }, () => new Array<number>(n));

    for (let f = 0; f < kFolds; f++) {
      const trainX: number[][] = [];
      const trainY: number[] = [];
      const testIdx: number[] = [];
      for (let i = 0; i < n; i++) {
        if (folds[i] === f) {
          testIdx.push(i);
        } else {
          trainX.push(X[i]);
          trainY.push(y[i]);
        }
      }
      const foldFit = fitLassoPathOnData(
        trainX,
        trainY,
        lambdas,
        alpha,
        useIntercept,
        doStandardize,
        maxIter,
        tol
      );
      for (let k = 0; k < L; k++) {
        const b0 = foldFit.intercepts[k];
        for (const ti of testIdx) {
          let pred = b0;
          for (let j = 0; j < p; j++) pred += X[ti][j] * foldFit.B[j][k];
          const err = y[ti] - pred;
          foldErrors[k][ti] = err * err;
        }
      }
    }

    mseOut = new Array<number>(L);
    seOut = new Array<number>(L);
    for (let k = 0; k < L; k++) {
      const m = meanArr(foldErrors[k]);
      mseOut[k] = m;
      let ss = 0;
      for (let i = 0; i < n; i++) ss += (foldErrors[k][i] - m) ** 2;
      seOut[k] = Math.sqrt(ss / (n * Math.max(1, n - 1)));
    }
  }

  let indexMinMSE = 0;
  for (let k = 1; k < L; k++) {
    if (mseOut[k] < mseOut[indexMinMSE]) indexMinMSE = k;
  }

  if (seOut) {
    const threshold = mseOut[indexMinMSE] + seOut[indexMinMSE];
    index1SE = indexMinMSE;
    let bestLam = lambdas[indexMinMSE];
    for (let k = 0; k < L; k++) {
      if (mseOut[k] <= threshold && lambdas[k] >= bestLam) {
        bestLam = lambdas[k];
        index1SE = k;
      }
    }
    lambda1SE = lambdas[index1SE];
  }

  return {
    B: fullFit.B,
    fitInfo: {
      intercept: fullFit.intercepts,
      lambda: lambdas,
      alpha,
      df: fullFit.df,
      mse: mseOut,
      se: seOut,
      indexMinMSE,
      index1SE,
      lambdaMinMSE: lambdas[indexMinMSE],
      lambda1SE,
    },
  };
}

/**
 * Lasso regression (L1-penalized least squares) via cyclic coordinate descent.
 *
 * Supports two calling forms:
 * 1. Single penalty: `lasso(X, y, alpha, opts?)` returning `{ coefficients, intercept }`
 *    (exact backward compatibility).
 * 2. Regularization path & K-fold cross-validation: `lasso(X, y, lambdaArray | pathOpts)`
 *    returning `{ B, fitInfo }` (MATLAB `[B, FitInfo] = lasso(X, y, ...)`).
 *
 * @param XInput - Design matrix (`n x p`)
 * @param response - Response vector (`n`)
 * @param alphaOrPath - Scalar L1 penalty `alpha >= 0`, array of lambdas, or {@link LassoPathOptions}
 * @param opts - Optional {@link CoordinateDescentOptions} or {@link LassoPathOptions}
 * @returns `{ coefficients, intercept }` for scalar penalty, or {@link LassoPathResult} for path/CV mode
 *
 * @example
 * lasso([[1], [2], [3], [4]], [2, 4, 6, 8], 100)
 * // => coefficients[0] === 0
 */
export function lasso(
  XInput: NativeMatrixInput<number[][]>,
  response: ScientificVector,
  alpha: number,
  opts?: CoordinateDescentOptions
): RegularizedRegressionResult;
export function lasso(
  XInput: NativeMatrixInput<number[][]>,
  response: ScientificVector,
  lambdaOrOpts?: readonly number[] | LassoPathOptions,
  opts?: LassoPathOptions
): LassoPathResult;
export function lasso(
  XInput: NativeMatrixInput<number[][]>,
  response: ScientificVector,
  alphaOrPath?: number | readonly number[] | LassoPathOptions,
  opts?: CoordinateDescentOptions | LassoPathOptions
): RegularizedRegressionResult | LassoPathResult {
  if (alphaOrPath === undefined && opts === undefined) {
    return lassoTyped(XInput, response);
  }
  if (opts === undefined) {
    return lassoTyped(XInput, response, alphaOrPath);
  }
  return lassoTyped(XInput, response, alphaOrPath, opts);
}

const lassoTyped = /* @__PURE__ */ mathTyped('lasso', {
  'any, any': (X: NativeMatrixInput<number[][]>, y: ScientificVector) => runLassoPath(X, y, {}),
  'any, any, number': (X: NativeMatrixInput<number[][]>, y: ScientificVector, alpha: number) =>
    lassoSingleValue(X, y, alpha),
  'any, any, number, any': (
    X: NativeMatrixInput<number[][]>,
    y: ScientificVector,
    alpha: number,
    opts?: CoordinateDescentOptions
  ) => lassoSingleValue(X, y, alpha, opts),
  'any, any, Array': (
    X: NativeMatrixInput<number[][]>,
    y: ScientificVector,
    lambdas: readonly number[]
  ) => runLassoPath(X, y, { lambda: lambdas }),
  'any, any, Array, any': (
    X: NativeMatrixInput<number[][]>,
    y: ScientificVector,
    lambdas: readonly number[],
    opts?: LassoPathOptions
  ) => runLassoPath(X, y, { ...opts, lambda: lambdas }),
  'any, any, Object': (
    X: NativeMatrixInput<number[][]>,
    y: ScientificVector,
    opts: LassoPathOptions
  ) => runLassoPath(X, y, opts),
}) as (
  XInput: NativeMatrixInput<number[][]>,
  response: ScientificVector,
  alphaOrPath?: number | readonly number[] | LassoPathOptions,
  opts?: CoordinateDescentOptions | LassoPathOptions
) => RegularizedRegressionResult | LassoPathResult;

function lassoSingleValue(
  XInput: NativeMatrixInput<number[][]>,
  response: ScientificVector,
  alpha: number,
  opts?: CoordinateDescentOptions
): RegularizedRegressionResult {
  const y = vectorCoordinates('lasso', response);
  const X: number[][] = nativeMatrixRows(XInput);
  const { n, p } = validate(X, y, 'lasso');
  if (alpha < 0) throw new Error('lasso: alpha must be non-negative');
  return finishPenalized(X, y, n, p, alpha, 0, opts);
}

/**
 * Elastic-net regression combining L1 (`alpha * l1Ratio`) and L2 (`alpha * (1 - l1Ratio)`)
 * penalties via cyclic coordinate descent.
 *
 * @param XInput - Design matrix (`n x p`)
 * @param response - Response vector (`n`)
 * @param alpha - Overall penalty strength (`alpha >= 0`)
 * @param l1Ratio - Mixing parameter in `[0, 1]` (`1` = pure lasso, `0` = ridge)
 * @param opts - Optional {@link CoordinateDescentOptions}
 * @returns `{ coefficients, intercept }`
 *
 * @example
 * elasticNet([[1], [2], [3], [4]], [2, 4, 6, 8], 0.1, 0.5)
 */
export const elasticNet = /* @__PURE__ */ mathTyped('elasticNet', {
  'any, any, number, number': elasticNetValue,
  'any, any, number, number, any': elasticNetValue,
}) as typeof elasticNetValue;

function elasticNetValue(
  XInput: NativeMatrixInput<number[][]>,
  response: ScientificVector,
  alpha: number,
  l1Ratio: number,
  opts?: CoordinateDescentOptions
): RegularizedRegressionResult {
  const y = vectorCoordinates('elasticNet', response);
  const X: number[][] = nativeMatrixRows(XInput);
  const { n, p } = validate(X, y, 'elasticNet');
  if (alpha < 0) throw new Error('elasticNet: alpha must be non-negative');
  if (l1Ratio < 0 || l1Ratio > 1) throw new Error('elasticNet: l1Ratio must be in [0, 1]');
  return finishPenalized(X, y, n, p, alpha * l1Ratio, alpha * (1 - l1Ratio), opts);
}

interface GlmPenalizedFamily {
  defaultLink: GlmLink;
  variance: (mu: number) => number;
  unitDeviance: (y: number, mu: number) => number;
  validateY: (y: readonly number[]) => void;
}

function getPenalizedGlmFamily(distr: GlmFamily): GlmPenalizedFamily {
  if (distr === 'normal' || distr === 'gaussian') {
    return {
      defaultLink: 'identity',
      variance: () => 1,
      unitDeviance: (y, mu) => (y - mu) * (y - mu),
      validateY: () => {},
    };
  }
  if (distr === 'binomial') {
    return {
      defaultLink: 'logit',
      variance: (mu) => {
        const m = Math.min(1 - 1e-12, Math.max(1e-12, mu));
        return m * (1 - m);
      },
      unitDeviance: (y, mu) => {
        const m = Math.min(1 - 1e-12, Math.max(1e-12, mu));
        const a = y > 0 ? y * Math.log(y / m) : 0;
        const b = y < 1 ? (1 - y) * Math.log((1 - y) / (1 - m)) : 0;
        return 2 * (a + b);
      },
      validateY: (y) => {
        if (y.some((v) => v < 0 || v > 1)) {
          throw new RangeError('lassoglm: binomial family requires y in [0, 1]');
        }
      },
    };
  }
  if (distr === 'poisson') {
    return {
      defaultLink: 'log',
      variance: (mu) => Math.max(mu, 1e-12),
      unitDeviance: (y, mu) => {
        const m = Math.max(mu, 1e-12);
        const term = y > 0 ? y * Math.log(y / m) : 0;
        return 2 * (term - (y - m));
      },
      validateY: (y) => {
        if (y.some((v) => v < 0)) {
          throw new RangeError('lassoglm: poisson family requires non-negative y');
        }
      },
    };
  }
  if (distr === 'gamma') {
    return {
      defaultLink: 'log',
      variance: (mu) => Math.max(mu * mu, 1e-24),
      unitDeviance: (y, mu) => {
        const m = Math.max(mu, 1e-12);
        return 2 * (-Math.log(y / m) + (y - m) / m);
      },
      validateY: (y) => {
        if (y.some((v) => v <= 0)) {
          throw new RangeError('lassoglm: gamma family requires strictly positive y');
        }
      },
    };
  }
  throw new TypeError(
    `lassoglm: unsupported distribution ${JSON.stringify(distr)}; expected 'normal', 'gaussian', 'binomial', 'poisson', or 'gamma'`
  );
}

function fitLassoGlmPathOnData(
  X: number[][],
  y: number[],
  priorW: number[],
  offset: number[],
  fam: GlmPenalizedFamily,
  linkName: GlmLink,
  lambdas: readonly number[],
  alpha: number,
  useIntercept: boolean,
  doStandardize: boolean,
  maxIter: number,
  tol: number
): { B: number[][]; intercepts: number[]; deviance: number[]; df: number[]; nullDeviance: number } {
  const n = X.length;
  const p = X[0].length;
  const L = lambdas.length;
  const linkFns = resolveGlmLink(linkName, 'lassoglm');

  // Center & optionally standardize X
  const xMean = useIntercept ? colMeans(X, n, p) : new Array<number>(p).fill(0);
  const Xc = X.map((row) => row.map((v, j) => v - xMean[j]));
  let Xwork: number[][];
  let scale: number[];
  if (doStandardize) {
    const std = standardizeColumns(Xc, n, p);
    Xwork = std.Xs;
    scale = std.scale;
  } else {
    Xwork = Xc;
    scale = new Array<number>(p).fill(1);
  }
  const cols: number[][] = Array.from({ length: p }, (_, j) => Xwork.map((row) => row[j]));

  let wSum = 0;
  let wySum = 0;
  for (let i = 0; i < n; i++) {
    wSum += priorW[i];
    wySum += priorW[i] * y[i];
  }
  const yBar = linkFns.clampMu(wySum / wSum);
  let nullDeviance = 0;
  for (let i = 0; i < n; i++) {
    nullDeviance += priorW[i] * Math.max(0, fam.unitDeviance(y[i], yBar));
  }

  const B: number[][] = Array.from({ length: p }, () => new Array<number>(L));
  const intercepts = new Array<number>(L);
  const deviance = new Array<number>(L);
  const df = new Array<number>(L);

  let betaStd = new Array<number>(p).fill(0);
  let b0Std = useIntercept ? linkFns.linkFn(yBar) : 0;

  for (let k = 0; k < L; k++) {
    const lam = lambdas[k];
    if (!Number.isFinite(lam) || lam < 0) {
      throw new RangeError('lassoglm: lambda values must be finite and non-negative');
    }
    const l1 = wSum * lam * alpha;
    const l2 = wSum * lam * (1 - alpha);

    // Outer IRLS loop with inner weighted coordinate descent
    const outerMax = Math.min(50, maxIter);
    for (let outer = 0; outer < outerMax; outer++) {
      const prevBeta = [...betaStd];
      const prevB0 = b0Std;

      const eta = new Array<number>(n);
      const w = new Array<number>(n);
      const z = new Array<number>(n);
      let sw = 0;
      for (let i = 0; i < n; i++) {
        const lin = b0Std + offset[i] + dot(Xwork[i], betaStd);
        eta[i] = lin;
        const mu = linkFns.clampMu(linkFns.linkInv(lin));
        const dm = linkFns.dMuDEta(lin, mu);
        const v = fam.variance(mu);
        w[i] = Math.min(1e6, Math.max((priorW[i] * dm * dm) / v, 1e-6));
        z[i] = lin - offset[i] + (y[i] - mu) / dm;
        sw += w[i];
      }

      // Residual of working response: r_i = z_i - b0Std - Xwork_i * betaStd
      const resid = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        resid[i] = z[i] - b0Std - dot(Xwork[i], betaStd);
      }

      // Inner weighted cyclic coordinate descent
      const innerMax = Math.min(200, maxIter);
      for (let inner = 0; inner < innerMax; inner++) {
        let maxDelta = 0;
        if (useIntercept) {
          let num = 0;
          for (let i = 0; i < n; i++) num += w[i] * (resid[i] + b0Std);
          const newB0 = num / sw;
          const db0 = newB0 - b0Std;
          if (Math.abs(db0) > 0) {
            for (let i = 0; i < n; i++) resid[i] -= db0;
            b0Std = newB0;
            maxDelta = Math.max(maxDelta, Math.abs(db0));
          }
        }
        for (let j = 0; j < p; j++) {
          const col = cols[j];
          const oldB = betaStd[j];
          let rho = 0;
          let zj = 0;
          for (let i = 0; i < n; i++) {
            const wi = w[i];
            const xij = col[i];
            rho += wi * xij * (resid[i] + xij * oldB);
            zj += wi * xij * xij;
          }
          const denom = zj + l2;
          const newB = denom > 0 ? softThreshold(rho, l1) / denom : 0;
          if (newB !== oldB) {
            const d = newB - oldB;
            for (let i = 0; i < n; i++) resid[i] -= col[i] * d;
            betaStd[j] = newB;
            maxDelta = Math.max(maxDelta, Math.abs(d));
          }
        }
        if (maxDelta < tol) break;
      }

      let outerDiff = Math.abs(b0Std - prevB0);
      for (let j = 0; j < p; j++) {
        outerDiff = Math.max(outerDiff, Math.abs(betaStd[j] - prevBeta[j]));
      }
      if (outerDiff < tol) break;
    }

    const coef = betaStd.map((b, j) => b / scale[j]);
    const b0 = useIntercept ? b0Std - dot(xMean, coef) : 0;
    intercepts[k] = b0;
    let nz = 0;
    for (let j = 0; j < p; j++) {
      B[j][k] = coef[j];
      if (coef[j] !== 0) nz++;
    }
    df[k] = nz;
    let dev = 0;
    for (let i = 0; i < n; i++) {
      const lin = b0 + offset[i] + dot(X[i], coef);
      const mu = linkFns.clampMu(linkFns.linkInv(lin));
      dev += priorW[i] * Math.max(0, fam.unitDeviance(y[i], mu));
    }
    deviance[k] = dev;
  }

  return { B, intercepts, deviance, df, nullDeviance };
}

/**
 * L1 / elastic-net penalized generalized linear model (`lassoglm`).
 *
 * Fits a regularization path across `lambda` values for `'normal'`, `'binomial'`,
 * `'poisson'`, or `'gamma'` distributions using iteratively reweighted coordinate
 * descent, with optional K-fold cross-validation (`cv`).
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param response - Response vector (`n`)
 * @param distr - Distribution family (default `'normal'`)
 * @param opts - Optional {@link LassoGlmOptions}
 * @returns The {@link LassoGlmResult} (`{ B, fitInfo }`)
 *
 * @example
 * const res = lassoglm([[1, 0], [2, 1], [3, 0], [4, 2], [5, 1]], [0, 0, 1, 1, 1], 'binomial');
 * res.B.length // 2
 */
export function lassoglm(
  XInput: NativeMatrixInput<number[][]>,
  response: ScientificVector,
  distr: GlmFamily = 'normal',
  opts: LassoGlmOptions = {}
): LassoGlmResult {
  const X = smRequireMatrix('lassoglm', XInput);
  const y = smRequireVector('lassoglm', response);
  const { n, p } = validate(X, y, 'lassoglm');
  const fam = getPenalizedGlmFamily(distr);
  fam.validateY(y);

  const linkName = opts.link ?? fam.defaultLink;
  const linkFns = resolveGlmLink(linkName, 'lassoglm');

  const priorW = opts.weights
    ? smRequireVector('lassoglm', opts.weights)
    : new Array<number>(n).fill(1);
  if (priorW.length !== n) {
    throw new RangeError(`lassoglm: weights length (${priorW.length}) must match rows (${n})`);
  }
  if (priorW.some((w) => !(w > 0))) {
    throw new RangeError('lassoglm: weights must be strictly positive');
  }
  const offset = opts.offset
    ? smRequireVector('lassoglm', opts.offset)
    : new Array<number>(n).fill(0);
  if (offset.length !== n) {
    throw new RangeError(`lassoglm: offset length (${offset.length}) must match rows (${n})`);
  }

  const alpha = opts.alpha ?? 1;
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha > 1) {
    throw new RangeError('lassoglm: alpha must be in (0, 1]');
  }
  const useIntercept = opts.intercept !== false;
  const doStandardize = opts.standardize !== false;
  const maxIter = opts.maxIter ?? 500;
  const tol = opts.tol ?? 1e-6;

  let lambdas: number[];
  if (opts.lambda !== undefined) {
    lambdas = smRequireVector('lassoglm', opts.lambda);
  } else {
    const numLambda = opts.numLambda ?? 30;
    const lambdaRatio = opts.lambdaRatio ?? 1e-3;
    // Compute null score gradient at yBar for lambda_max
    let wSum = 0;
    let wySum = 0;
    for (let i = 0; i < n; i++) {
      wSum += priorW[i];
      wySum += priorW[i] * y[i];
    }
    const yBar = linkFns.clampMu(wySum / wSum);
    const eta0 = linkFns.linkFn(yBar);
    const dm0 = linkFns.dMuDEta(eta0, yBar);
    const v0 = fam.variance(yBar);
    const residScaled = y.map((yi, i) => (priorW[i] * (yi - yBar) * dm0) / v0);
    const { Xc } = center(X, y, n, p, useIntercept);
    const Xwork = doStandardize ? standardizeColumns(Xc, n, p).Xs : Xc;
    let maxScore = 0;
    for (let j = 0; j < p; j++) {
      let s = 0;
      for (let i = 0; i < n; i++) s += Xwork[i][j] * residScaled[i];
      maxScore = Math.max(maxScore, Math.abs(s) / wSum);
    }
    const lamMax = Math.max(maxScore / Math.max(alpha, 1e-3), 1e-6);
    if (numLambda <= 1) {
      lambdas = [lamMax];
    } else {
      const logMax = Math.log(lamMax);
      const logMin = Math.log(lamMax * lambdaRatio);
      const step = (logMax - logMin) / (numLambda - 1);
      lambdas = Array.from({ length: numLambda }, (_, k) => Math.exp(logMax - k * step));
    }
  }

  const fullFit = fitLassoGlmPathOnData(
    X,
    y,
    priorW,
    offset,
    fam,
    linkName,
    lambdas,
    alpha,
    useIntercept,
    doStandardize,
    maxIter,
    tol
  );
  const L = lambdas.length;

  let cvDeviance: number[] | undefined;
  let seOut: number[] | undefined;
  let index1SE: number | undefined;
  let lambda1SE: number | undefined;

  if (opts.cv !== undefined) {
    const kFolds = opts.cv;
    if (!Number.isInteger(kFolds) || kFolds < 2 || kFolds > n) {
      throw new RangeError(`lassoglm: cv must be an integer in [2, ${n}]`);
    }
    const folds = makeFoldAssignments(n, kFolds, opts.seed ?? 42);
    const foldDevs: number[][] = Array.from({ length: L }, () => new Array<number>(n));

    for (let f = 0; f < kFolds; f++) {
      const trX: number[][] = [];
      const trY: number[] = [];
      const trW: number[] = [];
      const trOff: number[] = [];
      const testIdx: number[] = [];
      for (let i = 0; i < n; i++) {
        if (folds[i] === f) {
          testIdx.push(i);
        } else {
          trX.push(X[i]);
          trY.push(y[i]);
          trW.push(priorW[i]);
          trOff.push(offset[i]);
        }
      }
      const foldFit = fitLassoGlmPathOnData(
        trX,
        trY,
        trW,
        trOff,
        fam,
        linkName,
        lambdas,
        alpha,
        useIntercept,
        doStandardize,
        maxIter,
        tol
      );
      for (let k = 0; k < L; k++) {
        const b0 = foldFit.intercepts[k];
        for (const ti of testIdx) {
          let lin = b0 + offset[ti];
          for (let j = 0; j < p; j++) lin += X[ti][j] * foldFit.B[j][k];
          const mu = linkFns.clampMu(linkFns.linkInv(lin));
          foldDevs[k][ti] = priorW[ti] * Math.max(0, fam.unitDeviance(y[ti], mu));
        }
      }
    }

    cvDeviance = new Array<number>(L);
    seOut = new Array<number>(L);
    for (let k = 0; k < L; k++) {
      const m = meanArr(foldDevs[k]);
      cvDeviance[k] = m;
      let ss = 0;
      for (let i = 0; i < n; i++) ss += (foldDevs[k][i] - m) ** 2;
      seOut[k] = Math.sqrt(ss / (n * Math.max(1, n - 1)));
    }
  }

  const criterion = cvDeviance ?? fullFit.deviance;
  let indexMinDeviance = 0;
  for (let k = 1; k < L; k++) {
    if (criterion[k] < criterion[indexMinDeviance]) indexMinDeviance = k;
  }

  if (seOut && cvDeviance) {
    const threshold = cvDeviance[indexMinDeviance] + seOut[indexMinDeviance];
    index1SE = indexMinDeviance;
    let bestLam = lambdas[indexMinDeviance];
    for (let k = 0; k < L; k++) {
      if (cvDeviance[k] <= threshold && lambdas[k] >= bestLam) {
        bestLam = lambdas[k];
        index1SE = k;
      }
    }
    lambda1SE = lambdas[index1SE];
  }

  return {
    B: fullFit.B,
    fitInfo: {
      intercept: fullFit.intercepts,
      lambda: lambdas,
      alpha,
      df: fullFit.df,
      deviance: fullFit.deviance,
      nullDeviance: fullFit.nullDeviance,
      cvDeviance,
      se: seOut,
      indexMinDeviance,
      index1SE,
      lambdaMinDeviance: lambdas[indexMinDeviance],
      lambda1SE,
    },
  };
}
