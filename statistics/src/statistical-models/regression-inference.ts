/**
 * Regression design builders and post-estimation inference diagnostics (Group R):
 * `regress`, `x2fx`, `designMatrix`, `coefCI`, `coefTest`, `devianceTest`,
 * `testDeviance`, `glmval`, `invpred`, `polyconf`, and `regstats`.
 *
 * @packageDocumentation
 */
import { type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  chiSquaredQuantile,
  chiSquaredSF,
  fQuantile,
  fSF,
  normalQuantile,
  studentTQuantile,
  studentTTwoSidedP,
} from '../distribution-functions/cdf-quantile.js';
import { type GlmLink, resolveGlmLink } from './glm.js';
import {
  smDot,
  smInvertMatrix,
  smLstsq,
  smMatMul,
  smMatVec,
  smMean,
  smQrThin,
  smRequireFiniteScalar,
  smRequireMatrix,
  smRequireVector,
  smTranspose,
} from './model-linalg.js';

/** Named design-matrix model specifications for {@link x2fx} and {@link designMatrix}. */
export type DesignModelSpec =
  | 'constant'
  | 'linear'
  | 'interaction'
  | 'interactions'
  | 'purequadratic'
  | 'quadratic'
  | readonly (readonly number[])[];

/** Options for {@link designMatrix}. */
export interface DesignMatrixOptions {
  /** Model specification (default `'linear'`). */
  model?: DesignModelSpec;
  /** Include constant intercept column (default `true`). */
  intercept?: boolean;
  /** 0-based indices of categorical columns to dummy-encode. */
  categoricalVars?: readonly number[];
  /** Categorical coding scheme: `'reference'` (default), `'effects'`, or `'full'`. */
  coding?: 'reference' | 'effects' | 'full';
  /** Optional predictor names for `termNames`. */
  varNames?: readonly string[];
}

/** Result of {@link designMatrix}. */
export interface DesignMatrixResult {
  /** Constructed design matrix (`n x m`). */
  matrix: number[][];
  /** Alias for `matrix`. */
  design: number[][];
  /** Exponent/term matrix (`m x p`) for continuous terms. */
  terms: number[][];
  /** Human-readable name for each design column. */
  termNames: string[];
}

/** Result of MATLAB-compatible {@link regress}. */
export interface RegressResult {
  /** OLS coefficient estimates (length `p`). */
  b: number[];
  /** `100*(1 - alpha)%` coefficient confidence intervals (`p x 2`). */
  bint: [number, number][];
  /** Residuals `y - X * b` (length `n`). */
  r: number[];
  /** `100*(1 - alpha)%` externally studentized outlier-diagnostic residual intervals (`n x 2`). */
  rint: [number, number][];
  /** `[R2, F, pValue, errorVariance]` summary vector. */
  stats: [number, number, number, number];
}

/** Minimal structural model shape accepted by {@link coefCI}. */
export interface CoefCIModelInput {
  /** Fitted coefficients. */
  coefficients: readonly number[];
  /** Standard errors of coefficients. */
  stderr: readonly number[];
  /** Residual degrees of freedom (if finite and dispersion estimated, uses t-quantile; else z-quantile). */
  dfResidual?: number;
  /** Whether dispersion is estimated from data (default `true` when `dfResidual` is finite). */
  dispersionEstimated?: boolean;
}

/** Minimal structural model shape accepted by {@link coefTest}. */
export interface CoefTestModelInput {
  /** Fitted coefficients. */
  coefficients: readonly number[];
  /** Coefficient covariance matrix (`p x p`). */
  covb: readonly (readonly number[])[];
  /** Residual degrees of freedom. */
  dfResidual?: number;
  /** Whether dispersion is estimated from data (default `true` when `dfResidual` is finite). */
  dispersionEstimated?: boolean;
  /** Whether column 0 is an intercept (default `true`). */
  intercept?: boolean;
}

/** Result of {@link coefTest}. */
export interface CoefTestResult {
  /** Upper-tail p-value for `H0: H * beta = c`. */
  pValue: number;
  /** Test F-statistic (`W / df1`, or Wald chi-square divided by `df1` for fixed dispersion). */
  fStat: number;
  /** Numerator degrees of freedom (number of constraints). */
  df1: number;
  /** Denominator degrees of freedom (`Infinity` for asymptotic chi-square test). */
  df2: number;
}

/** Structural GLM input accepted by {@link devianceTest} and {@link testDeviance}. */
export interface DevianceTestModelInput {
  /** Residual deviance of the model. */
  deviance: number;
  /** Null (intercept-only) deviance. */
  nullDeviance: number;
  /** Residual degrees of freedom. */
  dfResidual: number;
  /** Fitted coefficients. */
  coefficients: readonly number[];
  /** Scale / dispersion parameter. */
  dispersion: number;
  /** Whether dispersion was estimated from data. */
  dispersionEstimated: boolean;
  /** Whether an intercept was included. */
  intercept?: boolean;
}

/** Result of {@link devianceTest} / {@link testDeviance}. */
export interface DevianceTestResult {
  /** Change in deviance `D_null - D_full`. */
  devianceDiff: number;
  /** Degrees of freedom difference. */
  df: number;
  /** Chi-square or F test statistic. */
  statistic: number;
  /** Upper-tail p-value. */
  pValue: number;
  /** Test distribution used (`'chi2'` or `'F'`). */
  testType: 'chi2' | 'F';
  /** Deviance of the full model. */
  devianceFull: number;
  /** Deviance of the null/reduced model. */
  devianceNull: number;
}

/** Custom link callback tuple for {@link glmval}. */
export interface CustomGlmLink {
  /** Forward link `g(mu)`. */
  linkFn: (mu: number) => number;
  /** Inverse link `g^{-1}(eta)`. */
  linkInv: (eta: number) => number;
}

/** Inference statistics accepted by {@link glmval} for confidence bounds. */
export interface GlmValStats {
  /** Coefficient covariance matrix (`p x p`). */
  covb: readonly (readonly number[])[];
  /** Residual degrees of freedom. */
  dfe?: number;
  /** Whether dispersion was estimated (`true` uses t/F bounds; `false` uses z/chi2 bounds). */
  estdisp?: boolean;
}

/** Options for {@link glmval}. */
export interface GlmValOptions {
  /** Include constant intercept column (`'on'` default, or `'off'`). */
  constant?: 'on' | 'off';
  /** Confidence level in `(0, 1)` (default `0.95`). */
  confidence?: number;
  /** Compute simultaneous Working–Hotelling bounds instead of pointwise (default `false`). */
  simultaneous?: boolean;
  /** Known linear-predictor offset vector (length `m`). */
  offset?: readonly number[];
  /** Binomial trial counts `N_i` multiplying predicted probabilities (default `1`). */
  size?: number | readonly number[];
}

/** Result of {@link glmval}. */
export interface GlmValResult {
  /** Predicted mean responses. */
  yhat: number[];
  /** Lower bound half-widths `yhat - lower` (present when `stats` is supplied). */
  dylo?: number[];
  /** Upper bound half-widths `upper - yhat` (present when `stats` is supplied). */
  dyhi?: number[];
  /** Lower confidence bounds (present when `stats` is supplied). */
  lower?: number[];
  /** Upper confidence bounds (present when `stats` is supplied). */
  upper?: number[];
}

/** Options for inverse calibration ({@link invpred}). */
export interface InvPredOptions {
  /** Significance level in `(0, 1)` (default `0.05` -> 95% CI). */
  alpha?: number;
  /** Number of replicate observations averaged in `y0` (default `1`). */
  m?: number;
}

/** Result of inverse prediction ({@link invpred}). */
export interface InvPredResult {
  /** Predicted `x0` values corresponding to `y0`. */
  xhat: number[];
  /** Lower Fieller confidence bounds for `x0`. */
  lower: number[];
  /** Upper Fieller confidence bounds for `x0`. */
  upper: number[];
  /** Fitted slope `b1`. */
  slope: number;
  /** Fitted intercept `b0`. */
  intercept: number;
  /** Residual standard error `s`. */
  stderr: number;
  /** Residual degrees of freedom `n - 2`. */
  df: number;
}

/** Error structure accepted by {@link polyconf} (MATLAB `polyfit` `S` struct or covariance). */
export interface PolyConfStructure {
  /** Upper-triangular QR factor `R` of the Vandermonde matrix (`(d+1) x (d+1)`). */
  R?: readonly (readonly number[])[];
  /** Residual degrees of freedom `n - (d + 1)`. */
  df: number;
  /** Euclidean norm of training residuals `||y - yhat||_2`. */
  normr?: number;
  /** Alternative explicit coefficient covariance matrix (`(d+1) x (d+1)`). */
  cov?: readonly (readonly number[])[];
}

/** Options for {@link polyconf}. */
export interface PolyConfOptions {
  /** Significance level in `(0, 1)` (default `0.05` -> 95% band). */
  alpha?: number;
  /** Interval type: `'observation'` (prediction interval, default) or `'functional'` (curve CI). */
  predopt?: 'observation' | 'functional';
  /** Simultaneous Working–Hotelling band: `'off'` (default) or `'on'`. */
  simopt?: 'off' | 'on';
  /** Set `true` if `p` is in ascending power order `[a0, a1, ..., ad]` (default `false`, MATLAB descending). */
  ascending?: boolean;
}

/** Result of {@link polyconf}. */
export interface PolyConfResult {
  /** Evaluated polynomial values `p(x)`. */
  y: number[];
  /** Half-widths of the confidence / prediction intervals (zeros if `S` omitted). */
  delta: number[];
  /** Lower interval bounds `y - delta`. */
  lower: number[];
  /** Upper interval bounds `y + delta`. */
  upper: number[];
}

/** Comprehensive diagnostics returned by {@link regstats} (matching MATLAB `regstats`). */
export interface RegStatsResult {
  /** Orthonormal factor `Q` from thin QR of design matrix (`n x p`). */
  Q: number[][];
  /** Upper-triangular factor `R` (`p x p`). */
  R: number[][];
  /** OLS coefficient vector (length `p`). */
  beta: number[];
  /** Covariance matrix of `beta` (`p x p`). */
  covb: number[][];
  /** Fitted values `X * beta` (length `n`). */
  yhat: number[];
  /** Residuals `y - yhat` (length `n`). */
  r: number[];
  /** Mean squared error `RSS / dfe`. */
  mse: number;
  /** Coefficient of determination `R^2`. */
  rsquare: number;
  /** Adjusted `R^2`. */
  adjrsquare: number;
  /** Hat-matrix diagonal `h_ii` (length `n`). */
  leverage: number[];
  /** Full projection hat matrix `H = Q Q^T` (`n x n`). */
  hatmat: number[][];
  /** Leave-one-out residual variances `s2_(i)` (length `n`). */
  s2_i: number[];
  /** Leave-one-out coefficient estimates `beta_(i)` (`p x n`, column `i` omits row `i`). */
  beta_i: number[][];
  /** Internally standardized residuals `r_i / (s * sqrt(1 - h_ii))`. */
  standres: number[];
  /** Externally studentized residuals `r_i / (s_(i) * sqrt(1 - h_ii))`. */
  studres: number[];
  /** Scaled leave-one-out coefficient changes (`n x p`). */
  dfbetas: number[][];
  /** Unscaled leave-one-out fitted value changes (length `n`). */
  dffit: number[];
  /** Scaled leave-one-out fitted value changes (length `n`). */
  dffits: number[];
  /** Covariance determinant ratios (length `n`). */
  covratio: number[];
  /** Cook's distance per observation (length `n`). */
  cookd: number[];
  /** Coefficient t-test table. */
  tstat: {
    beta: number[];
    se: number[];
    t: number[];
    pval: number[];
    dfe: number;
  };
  /** Overall ANOVA F-test table. */
  fstat: {
    sse: number;
    dfe: number;
    dfr: number;
    ssr: number;
    f: number;
    pval: number;
  };
  /** Durbin–Watson autocorrelation statistic. */
  dwstat: {
    dw: number;
  };
}

// =============================================================================
// 1. x2fx & designMatrix
// =============================================================================

function buildTermExponents(p: number, model: DesignModelSpec, fn: string): number[][] {
  if (Array.isArray(model)) {
    const mat = smRequireMatrix(fn, model);
    if (mat[0].length !== p) {
      throw new RangeError(
        `${fn}: term matrix columns (${mat[0].length}) must match X columns (${p})`
      );
    }
    return mat;
  }
  const zero = () => new Array<number>(p).fill(0);
  const terms: number[][] = [zero()];
  if (model === 'constant') return terms;

  if (
    model === 'linear' ||
    model === 'interaction' ||
    model === 'interactions' ||
    model === 'purequadratic' ||
    model === 'quadratic'
  ) {
    for (let j = 0; j < p; j++) {
      const t = zero();
      t[j] = 1;
      terms.push(t);
    }
    if (model === 'interaction' || model === 'interactions' || model === 'quadratic') {
      for (let i = 0; i < p; i++) {
        for (let j = i + 1; j < p; j++) {
          const t = zero();
          t[i] = 1;
          t[j] = 1;
          terms.push(t);
        }
      }
    }
    if (model === 'purequadratic' || model === 'quadratic') {
      for (let j = 0; j < p; j++) {
        const t = zero();
        t[j] = 2;
        terms.push(t);
      }
    }
    return terms;
  }
  throw new TypeError(`${fn}: unknown model specification ${JSON.stringify(model)}`);
}

function evalTermsMatrix(X: number[][], terms: number[][]): number[][] {
  const n = X.length;
  const p = X[0].length;
  const m = terms.length;
  return Array.from({ length: n }, (_, i) => {
    const row = X[i];
    return Array.from({ length: m }, (_, k) => {
      const exp = terms[k];
      let prod = 1;
      for (let j = 0; j < p; j++) {
        const e = exp[j];
        if (e !== 0) prod *= Math.pow(row[j], e);
      }
      return prod;
    });
  });
}

function formatTermName(exp: readonly number[], varNames: readonly string[]): string {
  const parts: string[] = [];
  for (let j = 0; j < exp.length; j++) {
    const e = exp[j];
    if (e === 0) continue;
    parts.push(e === 1 ? varNames[j] : `${varNames[j]}^${e}`);
  }
  return parts.length === 0 ? '(Intercept)' : parts.join(':');
}

/**
 * Convert a predictor matrix `X` (`n x p`) into a regression design matrix,
 * matching MATLAB `x2fx(X, model)`.
 *
 * Supports `'constant'`, `'linear'` (default), `'interaction'` / `'interactions'`,
 * `'purequadratic'`, `'quadratic'`, or an explicit exponent matrix (`m x p`).
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param model - Model specification (default `'linear'`)
 * @returns Design matrix (`n x m`)
 *
 * @example
 * x2fx([[1, 2], [3, 4]], 'quadratic')
 * // => [[1, 1, 2, 2, 1, 4], [1, 3, 4, 12, 9, 16]]
 */
export function x2fx(
  XInput: NativeMatrixInput<number[][]>,
  model: DesignModelSpec = 'linear'
): number[][] {
  const X = smRequireMatrix('x2fx', XInput);
  const p = X[0].length;
  const terms = buildTermExponents(p, model, 'x2fx');
  return evalTermsMatrix(X, terms);
}

/**
 * Construct a regression design matrix with term metadata and optional
 * categorical dummy/effects coding.
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param options - Optional {@link DesignMatrixOptions}
 * @returns The {@link DesignMatrixResult} (`{ matrix, design, terms, termNames }`)
 *
 * @example
 * designMatrix([[1, 2], [3, 4]], { model: 'interaction', varNames: ['a', 'b'] })
 */
export function designMatrix(
  XInput: NativeMatrixInput<number[][]>,
  options: DesignMatrixOptions = {}
): DesignMatrixResult {
  const X = smRequireMatrix('designMatrix', XInput);
  const n = X.length;
  const p = X[0].length;
  const varNames =
    options.varNames && options.varNames.length === p
      ? [...options.varNames]
      : Array.from({ length: p }, (_, j) => `x${j + 1}`);
  const includeIntercept = options.intercept !== false;
  const catSet = new Set(options.categoricalVars ?? []);
  const coding = options.coding ?? 'reference';

  if (catSet.size === 0) {
    let terms = buildTermExponents(p, options.model ?? 'linear', 'designMatrix');
    if (!includeIntercept) {
      terms = terms.filter((t) => t.some((e) => e !== 0));
    }
    const matrix = evalTermsMatrix(X, terms);
    const termNames = terms.map((t) => formatTermName(t, varNames));
    return { matrix, design: matrix, terms, termNames };
  }

  // Mixed continuous + categorical encoding
  const cols: number[][] = [];
  const termNames: string[] = [];
  const terms: number[][] = [];

  if (includeIntercept) {
    cols.push(new Array<number>(n).fill(1));
    termNames.push('(Intercept)');
    terms.push(new Array<number>(p).fill(0));
  }

  for (let j = 0; j < p; j++) {
    if (!catSet.has(j)) {
      cols.push(X.map((row) => row[j]));
      termNames.push(varNames[j]);
      const t = new Array<number>(p).fill(0);
      t[j] = 1;
      terms.push(t);
    } else {
      const levels = [...new Set(X.map((row) => row[j]))].sort((a, b) => a - b);
      const startIdx = coding === 'full' ? 0 : 1;
      const refLevel = levels[0];
      for (let li = startIdx; li < levels.length; li++) {
        const lvl = levels[li];
        const dummy = X.map((row) => {
          if (row[j] === lvl) return 1;
          if (coding === 'effects' && row[j] === refLevel) return -1;
          return 0;
        });
        cols.push(dummy);
        termNames.push(`${varNames[j]}_${lvl}`);
        const t = new Array<number>(p).fill(0);
        t[j] = 1;
        terms.push(t);
      }
    }
  }

  const m = cols.length;
  const matrix: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (_, k) => cols[k][i])
  );
  return { matrix, design: matrix, terms, termNames };
}

// =============================================================================
// 2. regress (P0 Row 2 — MATLAB [b, bint, r, rint, stats] = regress(y, X, alpha))
// =============================================================================

/**
 * Multiple linear regression matching MATLAB `[b, bint, r, rint, stats] = regress(y, X, alpha)`.
 *
 * Unlike `ols`, `regress` does NOT automatically prepend an intercept column (include a
 * leading column of ones in `X` if an intercept is desired).
 *
 * @param yInput - Response vector (`n`)
 * @param XInput - Design matrix (`n x p`)
 * @param alpha - Significance level in `(0, 1)` for confidence/residual intervals (default `0.05`)
 * @returns The {@link RegressResult} (`{ b, bint, r, rint, stats }`)
 *
 * @example
 * const res = regress([3, 5, 7, 9], [[1, 1], [1, 2], [1, 3], [1, 4]]);
 * res.b // [1, 2]
 */
export function regress(
  yInput: ScientificVector,
  XInput: NativeMatrixInput<number[][]>,
  alpha = 0.05
): RegressResult {
  const y = smRequireVector('regress', yInput);
  const X = smRequireMatrix('regress', XInput);
  const aVal = smRequireFiniteScalar('regress', 'alpha', alpha);
  if (!(aVal > 0 && aVal < 1)) {
    throw new RangeError('regress: alpha must lie strictly in (0, 1)');
  }
  const n = X.length;
  const p = X[0].length;
  if (y.length !== n) {
    throw new RangeError(`regress: y length (${y.length}) must match X rows (${n})`);
  }
  if (n < p) {
    throw new RangeError(`regress: need at least as many observations (${n}) as parameters (${p})`);
  }

  const b = smLstsq(X, y);
  const { Q, R } = smQrThin(X);

  // Determine numerical rank from R diagonal
  let maxDiag = 0;
  for (let j = 0; j < p; j++) maxDiag = Math.max(maxDiag, Math.abs(R[j][j]));
  const rankTol = Math.max(n, p) * 2.220446049250313e-16 * maxDiag;
  let rank = 0;
  for (let j = 0; j < p; j++) {
    if (Math.abs(R[j][j]) > rankTol) rank++;
  }

  const yhat = smMatVec(X, b);
  const r = y.map((yi, i) => yi - yhat[i]);
  const rss = smDot(r, r);
  const nu = Math.max(0, n - rank);
  const s2 = nu > 0 ? rss / nu : 0;

  // Leverage h_ii = sum_{k=0}^{rank-1} Q[i][k]^2
  const leverage = Q.map((row) => {
    let h = 0;
    for (let k = 0; k < rank; k++) h += row[k] * row[k];
    return Math.min(1, Math.max(0, h));
  });

  // Coefficient covariance: s2 * (X^T X)^{-1}
  const XtX = smMatMul(smTranspose(X), X);
  let se: number[];
  if (rank === p && nu > 0) {
    const invXtX = smInvertMatrix(XtX, 'regress');
    se = invXtX.map((row, j) => Math.sqrt(Math.max(0, s2 * row[j])));
  } else {
    se = new Array<number>(p).fill(NaN);
  }

  const tCrit = nu > 0 ? studentTQuantile(1 - aVal / 2, nu) : NaN;
  const bint: [number, number][] = b.map((bj, j) => {
    const hw = tCrit * se[j];
    return [bj - hw, bj + hw];
  });

  // Externally studentized residual intervals (MATLAB regress rint)
  const tCritOut = nu > 1 ? studentTQuantile(1 - aVal / 2, nu - 1) : NaN;
  const rint: [number, number][] = r.map((ri, i) => {
    const oneMinusH = 1 - leverage[i];
    if (nu <= 1 || oneMinusH <= 1e-12) {
      return [ri, ri];
    }
    const s2i = Math.max(0, (rss - (ri * ri) / oneMinusH) / (nu - 1));
    const hw = tCritOut * Math.sqrt(s2i * oneMinusH);
    return [ri - hw, ri + hw];
  });

  // Summary stats: [R2, F, pValue, errorVariance]
  const yBar = smMean(y);
  let tss = 0;
  for (let i = 0; i < n; i++) tss += (y[i] - yBar) ** 2;
  const r2 = tss > 0 ? 1 - rss / tss : 1;
  const dfModel = rank > 1 ? rank - 1 : rank;
  let fStat = NaN;
  let pVal = NaN;
  if (nu > 0 && dfModel > 0 && rss > 0) {
    fStat = (tss - rss) / dfModel / (rss / nu);
    pVal = fStat >= 0 ? fSF(fStat, dfModel, nu) : NaN;
  } else if (nu > 0 && dfModel > 0 && rss === 0 && tss > 0) {
    fStat = Infinity;
    pVal = 0;
  }

  return {
    b,
    bint,
    r,
    rint,
    stats: [r2, fStat, pVal, s2],
  };
}

// =============================================================================
// 3. coefCI
// =============================================================================

/**
 * Compute `100*(1 - alpha)%` confidence intervals for regression model coefficients.
 *
 * Uses Student's t critical value when finite `dfResidual` is available and dispersion
 * is estimated; uses the standard normal quantile when dispersion is fixed (e.g.
 * Binomial or Poisson GLMs).
 *
 * @param model - Fitted regression model exposing `coefficients` and `stderr`
 * @param alpha - Significance level in `(0, 1)` (default `0.05`)
 * @returns Array of `[lower, upper]` confidence intervals
 *
 * @example
 * coefCI(ols([[1], [2], [3], [4]], [2.1, 3.9, 6.2, 7.8]))
 */
export function coefCI(model: CoefCIModelInput, alpha = 0.05): [number, number][] {
  if (typeof model !== 'object' || model === null || !Array.isArray(model.coefficients)) {
    throw new TypeError(
      'coefCI: model must be a fitted regression result with coefficients and stderr'
    );
  }
  const aVal = smRequireFiniteScalar('coefCI', 'alpha', alpha);
  if (!(aVal > 0 && aVal < 1)) {
    throw new RangeError('coefCI: alpha must lie strictly in (0, 1)');
  }
  const coefs = smRequireVector('coefCI', model.coefficients);
  const ses = smRequireVector('coefCI', model.stderr);
  if (coefs.length !== ses.length) {
    throw new RangeError('coefCI: coefficients and stderr lengths must match');
  }

  const df = model.dfResidual;
  const useT =
    model.dispersionEstimated !== false && df !== undefined && Number.isFinite(df) && df > 0;

  const crit = useT ? studentTQuantile(1 - aVal / 2, df) : normalQuantile(1 - aVal / 2);

  return coefs.map((b, j) => [b - crit * ses[j], b + crit * ses[j]]);
}

// =============================================================================
// 4. coefTest
// =============================================================================

/**
 * Linear hypothesis test `H0: H * beta = c` on regression model coefficients,
 * matching MATLAB `[p, F, r] = coefTest(mdl, H, c)`.
 *
 * When `H` is omitted, tests the overall significance hypothesis that all non-intercept
 * coefficients are simultaneously zero.
 *
 * @param model - Fitted regression model exposing `coefficients` and `covb`
 * @param HInput - Optional contrast matrix (`q x p`)
 * @param cInput - Optional right-hand side vector (`q`, default zeros)
 * @returns The {@link CoefTestResult} (`{ pValue, fStat, df1, df2 }`)
 *
 * @example
 * coefTest(LinearModel([[1, 0], [2, 1], [3, 0], [4, 2]], [3, 7, 7, 13]))
 */
export function coefTest(
  model: CoefTestModelInput,
  HInput?: NativeMatrixInput<number[][]>,
  cInput?: ScientificVector
): CoefTestResult {
  if (typeof model !== 'object' || model === null || !Array.isArray(model.coefficients)) {
    throw new TypeError(
      'coefTest: model must be a fitted regression result with coefficients and covb'
    );
  }
  const beta = smRequireVector('coefTest', model.coefficients);
  const covb = smRequireMatrix('coefTest', model.covb);
  const p = beta.length;
  if (covb.length !== p || covb[0].length !== p) {
    throw new RangeError(`coefTest: covb must be ${p} x ${p}`);
  }

  let H: number[][];
  if (HInput !== undefined) {
    H = smRequireMatrix('coefTest', HInput);
    if (H[0].length !== p) {
      throw new RangeError(
        `coefTest: H columns (${H[0].length}) must match parameter count (${p})`
      );
    }
  } else {
    const hasIntercept = model.intercept !== false && p > 1;
    const start = hasIntercept ? 1 : 0;
    H = Array.from({ length: p - start }, (_, r) =>
      Array.from({ length: p }, (_, col) => (col === r + start ? 1 : 0))
    );
  }

  const q = H.length;
  const c =
    cInput !== undefined ? smRequireVector('coefTest', cInput) : new Array<number>(q).fill(0);
  if (c.length !== q) {
    throw new RangeError(`coefTest: c length (${c.length}) must match H rows (${q})`);
  }

  const Hbeta = smMatVec(H, beta);
  const diff = Hbeta.map((v, i) => v - c[i]);
  const HCovHt = smMatMul(smMatMul(H, covb), smTranspose(H));
  const invHCovHt = smInvertMatrix(HCovHt, 'coefTest');
  const wald = Math.max(0, smDot(diff, smMatVec(invHCovHt, diff)));
  const fStat = wald / q;

  const df = model.dfResidual;
  if (model.dispersionEstimated !== false && df !== undefined && Number.isFinite(df) && df > 0) {
    return { pValue: fSF(fStat, q, df), fStat, df1: q, df2: df };
  }
  return { pValue: chiSquaredSF(wald, q), fStat, df1: q, df2: Infinity };
}

// =============================================================================
// 5. devianceTest & testDeviance
// =============================================================================

/**
 * Likelihood-ratio / deviance goodness-of-fit test comparing a fitted GLM against
 * its intercept-only null model or a supplied nested reduced model.
 *
 * @param model - Full GLM result (`GlmResult` or `GeneralizedLinearModel`)
 * @param nullModel - Optional nested reduced GLM result (defaults to intercept-only null model)
 * @returns The {@link DevianceTestResult}
 *
 * @example
 * const m = glm([[1], [2], [3], [4], [5]], [1, 2, 3, 5, 8], { family: 'poisson' });
 * devianceTest(m).pValue // small p-value rejecting null model
 */
export function devianceTest(
  model: DevianceTestModelInput,
  nullModel?: DevianceTestModelInput
): DevianceTestResult {
  if (typeof model !== 'object' || model === null || typeof model.deviance !== 'number') {
    throw new TypeError('devianceTest: model must be a fitted GLM result');
  }
  const devFull = model.deviance;
  let devNull: number;
  let dfDiff: number;

  if (nullModel !== undefined) {
    if (
      typeof nullModel !== 'object' ||
      nullModel === null ||
      typeof nullModel.deviance !== 'number'
    ) {
      throw new TypeError('devianceTest: nullModel must be a fitted GLM result');
    }
    devNull = nullModel.deviance;
    dfDiff = nullModel.dfResidual - model.dfResidual;
    if (dfDiff <= 0) {
      throw new RangeError(
        'devianceTest: nullModel must have strictly more residual df than model'
      );
    }
  } else {
    devNull = model.nullDeviance;
    const nParams = model.coefficients.length;
    dfDiff = model.intercept === false ? nParams : nParams - 1;
    if (dfDiff <= 0) {
      throw new RangeError('devianceTest: model has no non-intercept predictors to test');
    }
  }

  const devianceDiff = Math.max(0, devNull - devFull);
  if (model.dispersionEstimated) {
    const disp = Math.max(model.dispersion, 1e-15);
    const stat = devianceDiff / dfDiff / disp;
    const pValue = fSF(stat, dfDiff, model.dfResidual);
    return {
      devianceDiff,
      df: dfDiff,
      statistic: stat,
      pValue,
      testType: 'F',
      devianceFull: devFull,
      devianceNull: devNull,
    };
  }
  const pValue = chiSquaredSF(devianceDiff, dfDiff);
  return {
    devianceDiff,
    df: dfDiff,
    statistic: devianceDiff,
    pValue,
    testType: 'chi2',
    devianceFull: devFull,
    devianceNull: devNull,
  };
}

/** Alias of {@link devianceTest} (MATLAB `testDeviance`). */
export const testDeviance = devianceTest;

// =============================================================================
// 6. glmval
// =============================================================================

/**
 * Evaluate GLM predictions and optional confidence bounds, matching MATLAB
 * `[yhat, dylo, dyhi] = glmval(b, X, link, stats, ...)`.
 *
 * @param bInput - Fitted coefficient vector (length `p` or `p + 1`)
 * @param XInput - Predictor matrix (`m x p`)
 * @param link - Link name (`'logit'`, `'probit'`, `'cloglog'`, `'log'`, `'identity'`, `'inverse'`, `'reciprocal'`, `'sqrt'`) or custom `{ linkFn, linkInv }`
 * @param stats - Optional {@link GlmValStats} (`covb`, `dfe`, `estdisp`) to compute confidence bounds
 * @param options - Optional {@link GlmValOptions}
 * @returns The {@link GlmValResult}
 *
 * @example
 * glmval([-0.3741, 0.4927], [[1], [5]], 'log').yhat
 */
export function glmval(
  bInput: ScientificVector,
  XInput: NativeMatrixInput<number[][]>,
  link: GlmLink | CustomGlmLink,
  stats?: GlmValStats,
  options: GlmValOptions = {}
): GlmValResult {
  const b = smRequireVector('glmval', bInput);
  const X = smRequireMatrix('glmval', XInput);
  const m = X.length;
  const includeConst = options.constant !== 'off';
  const D: number[][] = includeConst ? X.map((row) => [1, ...row]) : X.map((row) => [...row]);
  const p = D[0].length;
  if (b.length !== p) {
    throw new RangeError(`glmval: b length (${b.length}) must match design columns (${p})`);
  }

  const linkInv =
    typeof link === 'string'
      ? resolveGlmLink(link, 'glmval').linkInv
      : typeof link === 'object' && link !== null && typeof link.linkInv === 'function'
        ? link.linkInv
        : (() => {
            throw new TypeError('glmval: link must be a valid link name or { linkFn, linkInv }');
          })();

  const offset = options.offset
    ? smRequireVector('glmval', options.offset)
    : new Array<number>(m).fill(0);
  if (offset.length !== m) {
    throw new RangeError(`glmval: offset length (${offset.length}) must match rows (${m})`);
  }

  let sizeVec: number[];
  if (options.size === undefined) {
    sizeVec = new Array<number>(m).fill(1);
  } else if (typeof options.size === 'number') {
    const s = smRequireFiniteScalar('glmval', 'size', options.size);
    sizeVec = new Array<number>(m).fill(s);
  } else {
    sizeVec = smRequireVector('glmval', options.size);
    if (sizeVec.length !== m) {
      throw new RangeError(`glmval: size length (${sizeVec.length}) must match rows (${m})`);
    }
  }

  const eta = D.map((row, i) => offset[i] + smDot(row, b));
  const yhat = eta.map((e, i) => sizeVec[i] * linkInv(e));

  if (!stats) {
    return { yhat };
  }

  const covb = smRequireMatrix('glmval', stats.covb);
  if (covb.length !== p || covb[0].length !== p) {
    throw new RangeError(`glmval: stats.covb must be ${p} x ${p}`);
  }
  const conf = smRequireFiniteScalar('glmval', 'confidence', options.confidence ?? 0.95);
  if (!(conf > 0 && conf < 1)) {
    throw new RangeError('glmval: confidence must lie strictly in (0, 1)');
  }
  const alpha = 1 - conf;
  const estdisp = stats.estdisp === true;
  const dfe = stats.dfe;

  let crit: number;
  if (options.simultaneous === true) {
    if (estdisp && dfe !== undefined && Number.isFinite(dfe) && dfe > 0) {
      crit = Math.sqrt(p * fQuantile(1 - alpha, p, dfe));
    } else {
      crit = Math.sqrt(chiSquaredQuantile(1 - alpha, p));
    }
  } else if (estdisp && dfe !== undefined && Number.isFinite(dfe) && dfe > 0) {
    crit = studentTQuantile(1 - alpha / 2, dfe);
  } else {
    crit = normalQuantile(1 - alpha / 2);
  }

  const lower = new Array<number>(m);
  const upper = new Array<number>(m);
  const dylo = new Array<number>(m);
  const dyhi = new Array<number>(m);

  for (let i = 0; i < m; i++) {
    const varEta = Math.max(0, smDot(D[i], smMatVec(covb, D[i])));
    const hw = crit * Math.sqrt(varEta);
    const v1 = sizeVec[i] * linkInv(eta[i] - hw);
    const v2 = sizeVec[i] * linkInv(eta[i] + hw);
    const lo = Math.min(v1, v2);
    const hi = Math.max(v1, v2);
    lower[i] = lo;
    upper[i] = hi;
    dylo[i] = yhat[i] - lo;
    dyhi[i] = hi - yhat[i];
  }

  return { yhat, dylo, dyhi, lower, upper };
}

// =============================================================================
// 7. invpred (Inverse Prediction / Fieller Calibration Interval)
// =============================================================================

/**
 * Inverse prediction (calibration) for simple linear regression `y = b0 + b1 * x`.
 *
 * Estimates `x0 = (y0 - b0) / b1` and computes exact Fieller-type `100*(1 - alpha)%`
 * confidence intervals for `x0`.
 *
 * @param xInput - Calibration predictor vector (length `n >= 3`)
 * @param yInput - Calibration response vector (length `n`)
 * @param y0Input - Observed response value(s) to invert (scalar or vector)
 * @param options - Optional {@link InvPredOptions} (`alpha` default `0.05`, `m` default `1`)
 * @returns The {@link InvPredResult}
 *
 * @example
 * invpred([1, 2, 3, 4, 5], [2.1, 3.9, 6.1, 7.9, 10.1], 5.0)
 */
export function invpred(
  xInput: ScientificVector,
  yInput: ScientificVector,
  y0Input: number | ScientificVector,
  options: InvPredOptions = {}
): InvPredResult {
  const x = smRequireVector('invpred', xInput);
  const y = smRequireVector('invpred', yInput);
  const n = x.length;
  if (y.length !== n) {
    throw new RangeError(`invpred: x (${n}) and y (${y.length}) must have the same length`);
  }
  if (n < 3) {
    throw new RangeError('invpred: need at least 3 calibration points');
  }

  const y0 =
    typeof y0Input === 'number'
      ? [smRequireFiniteScalar('invpred', 'y0', y0Input)]
      : smRequireVector('invpred', y0Input);

  const alpha = smRequireFiniteScalar('invpred', 'alpha', options.alpha ?? 0.05);
  if (!(alpha > 0 && alpha < 1)) {
    throw new RangeError('invpred: alpha must lie strictly in (0, 1)');
  }
  const mRep = smRequireFiniteScalar('invpred', 'm', options.m ?? 1);
  if (!(mRep > 0)) {
    throw new RangeError('invpred: m must be positive');
  }

  const xBar = smMean(x);
  const yBar = smMean(y);
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - xBar;
    const dy = y[i] - yBar;
    sxx += dx * dx;
    sxy += dx * dy;
  }
  if (!(sxx > 0)) {
    throw new RangeError('invpred: x values must have positive variance');
  }
  const slope = sxy / sxx;
  if (Math.abs(slope) === 0) {
    throw new RangeError('invpred: fitted slope is zero; inverse prediction is undefined');
  }
  const intercept = yBar - slope * xBar;

  let rss = 0;
  for (let i = 0; i < n; i++) {
    const r = y[i] - (intercept + slope * x[i]);
    rss += r * r;
  }
  const df = n - 2;
  const s2 = rss / df;
  const stderr = Math.sqrt(s2);
  const tCrit = studentTQuantile(1 - alpha / 2, df);
  const g = (tCrit * tCrit * s2) / (slope * slope * sxx);

  const xhat = new Array<number>(y0.length);
  const lower = new Array<number>(y0.length);
  const upper = new Array<number>(y0.length);

  for (let k = 0; k < y0.length; k++) {
    const xh = (y0[k] - intercept) / slope;
    xhat[k] = xh;
    if (g >= 1) {
      // Slope is not statistically distinguishable from zero at level alpha -> unbounded Fieller CI
      lower[k] = -Infinity;
      upper[k] = Infinity;
    } else {
      const dx = xh - xBar;
      const center = xBar + dx / (1 - g);
      const rad =
        ((tCrit * stderr) / (Math.abs(slope) * (1 - g))) *
        Math.sqrt((1 / mRep + 1 / n) * (1 - g) + (dx * dx) / sxx);
      lower[k] = center - rad;
      upper[k] = center + rad;
    }
  }

  return { xhat, lower, upper, slope, intercept, stderr, df };
}

// =============================================================================
// 8. polyconf
// =============================================================================

/**
 * Evaluate a polynomial and compute prediction or functional confidence intervals,
 * matching MATLAB `[y, delta] = polyconf(p, x, S, ...)`.
 *
 * By default `p` is in descending powers `[c_d, c_{d-1}, ..., c_0]` (MATLAB convention);
 * pass `{ ascending: true }` for `[c_0, c_1, ..., c_d]`.
 *
 * @param pInput - Polynomial coefficients
 * @param xInput - Evaluation points (scalar or vector)
 * @param S - Optional {@link PolyConfStructure} (`{ R, df, normr }` or `{ cov, df }`)
 * @param options - Optional {@link PolyConfOptions}
 * @returns The {@link PolyConfResult} (`{ y, delta, lower, upper }`)
 *
 * @example
 * polyconf([1, 0, 0], [0, 1, 2, 3]).y // [0, 1, 4, 9]
 */
export function polyconf(
  pInput: ScientificVector,
  xInput: number | ScientificVector,
  S?: PolyConfStructure,
  options: PolyConfOptions = {}
): PolyConfResult {
  const coeffsRaw = smRequireVector('polyconf', pInput);
  const xs =
    typeof xInput === 'number'
      ? [smRequireFiniteScalar('polyconf', 'x', xInput)]
      : smRequireVector('polyconf', xInput);
  const ascending = options.ascending === true;
  const k = coeffsRaw.length;
  // Convert to descending powers for Horner evaluation & Vandermonde alignment
  const pDesc = ascending ? [...coeffsRaw].reverse() : [...coeffsRaw];

  const y = xs.map((x) => {
    let acc = 0;
    for (let j = 0; j < k; j++) acc = acc * x + pDesc[j];
    return acc;
  });

  if (!S) {
    const delta = new Array<number>(xs.length).fill(0);
    return { y, delta, lower: [...y], upper: [...y] };
  }

  const alpha = smRequireFiniteScalar('polyconf', 'alpha', options.alpha ?? 0.05);
  if (!(alpha > 0 && alpha < 1)) {
    throw new RangeError('polyconf: alpha must lie strictly in (0, 1)');
  }
  const df = smRequireFiniteScalar('polyconf', 'S.df', S.df);
  if (!(df > 0)) {
    throw new RangeError('polyconf: S.df must be positive');
  }
  const predopt = options.predopt ?? 'observation';
  const simopt = options.simopt ?? 'off';

  let cov: number[][];
  let s2: number;
  if (S.cov !== undefined) {
    cov = smRequireMatrix('polyconf', S.cov);
    if (cov.length !== k || cov[0].length !== k) {
      throw new RangeError(`polyconf: S.cov must be ${k} x ${k}`);
    }
    s2 = S.normr !== undefined ? (S.normr * S.normr) / df : 0;
  } else if (S.R !== undefined && S.normr !== undefined) {
    const R = smRequireMatrix('polyconf', S.R);
    if (R.length !== k || R[0].length !== k) {
      throw new RangeError(`polyconf: S.R must be ${k} x ${k}`);
    }
    const normr = smRequireFiniteScalar('polyconf', 'S.normr', S.normr);
    s2 = (normr * normr) / df;
    const Rinv = smInvertMatrix(R, 'polyconf');
    const RtRinv = smMatMul(Rinv, smTranspose(Rinv));
    cov = RtRinv.map((row) => row.map((v) => v * s2));
  } else {
    throw new RangeError('polyconf: S must provide either { R, df, normr } or { cov, df }');
  }

  const crit =
    simopt === 'on'
      ? Math.sqrt(k * fQuantile(1 - alpha, k, df))
      : studentTQuantile(1 - alpha / 2, df);

  const delta = new Array<number>(xs.length);
  const lower = new Array<number>(xs.length);
  const upper = new Array<number>(xs.length);

  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    // Vandermonde row matching coefficient order
    const v = new Array<number>(k);
    if (ascending) {
      let pow = 1;
      for (let j = 0; j < k; j++) {
        v[j] = pow;
        pow *= x;
      }
    } else {
      let pow = 1;
      for (let j = k - 1; j >= 0; j--) {
        v[j] = pow;
        pow *= x;
      }
    }
    const vCovV = Math.max(0, smDot(v, smMatVec(cov, v)));
    const totalVar = predopt === 'functional' ? vCovV : vCovV + s2;
    const hw = crit * Math.sqrt(Math.max(0, totalVar));
    delta[i] = hw;
    lower[i] = y[i] - hw;
    upper[i] = y[i] + hw;
  }

  return { y, delta, lower, upper };
}

// =============================================================================
// 9. regstats
// =============================================================================

/**
 * Comprehensive linear regression diagnostics matching MATLAB `regstats(responses, data, model)`.
 *
 * Computes QR factors, OLS estimates, covariance matrix, residuals, hat matrix & leverage,
 * leave-one-out statistics (`s2_i`, `beta_i`, `dfbetas`, `dffit`, `dffits`, `covratio`),
 * Cook's distance, standardized & externally studentized residuals, t/F-tables, and
 * Durbin–Watson statistic.
 *
 * @param responses - Response vector (`n`)
 * @param dataInput - Predictor matrix (`n x k`)
 * @param model - Design specification for {@link x2fx} (default `'linear'`)
 * @returns The {@link RegStatsResult}
 *
 * @example
 * const st = regstats([3, 5, 7, 9, 11], [[1], [2], [3], [4], [5]]);
 * st.rsquare // 1
 */
export function regstats(
  responses: ScientificVector,
  dataInput: NativeMatrixInput<number[][]>,
  model: DesignModelSpec = 'linear'
): RegStatsResult {
  const y = smRequireVector('regstats', responses);
  const X = x2fx(dataInput, model);
  const n = X.length;
  const p = X[0].length;
  if (y.length !== n) {
    throw new RangeError(`regstats: responses length (${y.length}) must match data rows (${n})`);
  }
  if (n <= p) {
    throw new RangeError(`regstats: need more observations (${n}) than design columns (${p})`);
  }

  const { Q, R } = smQrThin(X);
  const Rinv = smInvertMatrix(R, 'regstats');
  const Qty = smMatVec(smTranspose(Q), y);
  const beta = smMatVec(Rinv, Qty);

  const yhat = smMatVec(X, beta);
  const r = y.map((yi, i) => yi - yhat[i]);
  const sse = smDot(r, r);
  const dfe = n - p;
  const mse = sse / dfe;
  const rmse = Math.sqrt(mse);

  const yBar = smMean(y);
  let sst = 0;
  for (let i = 0; i < n; i++) sst += (y[i] - yBar) ** 2;
  const ssr = Math.max(0, sst - sse);
  const rsquare = sst > 0 ? 1 - sse / sst : 1;
  const adjrsquare = 1 - ((1 - rsquare) * (n - 1)) / dfe;

  const XtXinv = smMatMul(Rinv, smTranspose(Rinv));
  const covb = XtXinv.map((row) => row.map((v) => v * mse));
  const se = covb.map((row, j) => Math.sqrt(Math.max(0, row[j])));
  const t = beta.map((bj, j) => (se[j] > 0 ? bj / se[j] : NaN));
  const pval = t.map((tj) => (Number.isFinite(tj) ? studentTTwoSidedP(tj, dfe) : NaN));

  const hatmat = smMatMul(Q, smTranspose(Q));
  const leverage = hatmat.map((row, i) => Math.min(1, Math.max(0, row[i])));

  // C = (X^T X)^{-1} X^T  (p x n) for exact rank-1 leave-one-out updates
  const C = smMatMul(XtXinv, smTranspose(X));
  const s2_i = new Array<number>(n);
  const beta_i: number[][] = Array.from({ length: p }, () => new Array<number>(n));
  const standres = new Array<number>(n);
  const studres = new Array<number>(n);
  const dfbetas: number[][] = Array.from({ length: n }, () => new Array<number>(p));
  const dffit = new Array<number>(n);
  const dffits = new Array<number>(n);
  const covratio = new Array<number>(n);
  const cookd = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    const hi = leverage[i];
    const oneMinusH = Math.max(1 - hi, 1e-15);
    const ri = r[i];

    const s2Del = dfe > 1 ? Math.max(0, (sse - (ri * ri) / oneMinusH) / (dfe - 1)) : mse;
    const sDel = Math.sqrt(s2Del);
    s2_i[i] = s2Del;

    const stdR = rmse > 0 ? ri / (rmse * Math.sqrt(oneMinusH)) : 0;
    const stuR = sDel > 0 ? ri / (sDel * Math.sqrt(oneMinusH)) : 0;
    standres[i] = stdR;
    studres[i] = stuR;

    const dff = (hi * ri) / oneMinusH;
    dffit[i] = dff;
    dffits[i] = stuR * Math.sqrt(hi / oneMinusH);
    cookd[i] = mse > 0 ? ((ri * ri) / (p * mse)) * (hi / (oneMinusH * oneMinusH)) : 0;
    covratio[i] = mse > 0 ? Math.pow(s2Del / mse, p) / oneMinusH : 1;

    for (let j = 0; j < p; j++) {
      const deltaBeta = (C[j][i] * ri) / oneMinusH;
      beta_i[j][i] = beta[j] - deltaBeta;
      const denom = sDel * Math.sqrt(Math.max(XtXinv[j][j], 0));
      dfbetas[i][j] = denom > 0 ? deltaBeta / denom : 0;
    }
  }

  const dfr = Math.max(1, p - 1);
  const f = mse > 0 ? ssr / dfr / mse : ssr > 0 ? Infinity : NaN;
  const fPval = Number.isFinite(f) ? fSF(f, dfr, dfe) : f === Infinity ? 0 : NaN;

  // Durbin-Watson statistic
  let diffSq = 0;
  for (let i = 1; i < n; i++) {
    const d = r[i] - r[i - 1];
    diffSq += d * d;
  }
  const dw = sse > 0 ? diffSq / sse : NaN;

  return {
    Q,
    R,
    beta,
    covb,
    yhat,
    r,
    mse,
    rsquare,
    adjrsquare,
    leverage,
    hatmat,
    s2_i,
    beta_i,
    standres,
    studres,
    dfbetas,
    dffit,
    dffits,
    covratio,
    cookd,
    tstat: { beta, se, t, pval, dfe },
    fstat: { sse, dfe, dfr, ssr, f, pval: fPval },
    dwstat: { dw },
  };
}
