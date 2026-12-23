import { studentTCDF as _studentTCDF } from '../distribution-functions/cdf-quantile.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  attachUnitScale,
  derivedUnitScale,
  extractNumericOrUnitVector,
  hasNaN,
  holdsUnits,
  numberVector,
  offsetFreeUnit,
  type NumericOrUnit,
  type NumericOrUnitVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { mean as _mean } from '@danielsimonjr/mathts-arithmetic/internal';
import { spearman, _kendallTauCore } from '@danielsimonjr/mathts-statistics/kernels';
export {
  spearman,
  kendallTau,
  gmean,
  hmean,
  iqr,
  sem,
  zscore,
  ptp,
  variation,
  trimmedMean,
  describe,
  histogram,
  type NaNPolicyOptions,
  type DescribeResult,
  type HistogramResult,
} from '@danielsimonjr/mathts-statistics/kernels';
const mean = (x: number[]): number => _mean(x) as number;
type Vec = readonly number[] | Float64Array;
import { betaincScalar } from '@danielsimonjr/mathts-core/special';
import {
  fitLineScaled,
  linregressFromFit,
  unscaleLinregress,
} from '../statistical-models/linear-regression.js';
import { normalCDF as _normalCDF } from '../api-bindings/densities.js';
import { kendallPExact, kendallShouldUseExact } from '@danielsimonjr/mathts-statistics/kernels';
// ===========================================================================
// Regression & inference — Wave B (statistics gap-closure)
// ===========================================================================

/** Two-tailed Student-t p-value: 2·(1 − T_df(|t|)). */
function _tTwoTail(t: number, df: number): number {
  return 2 * (1 - (_studentTCDF(Math.abs(t), df) as number));
}

/** Result of a simple linear regression with inference. */
export interface LinRegressResult {
  slope: number;
  intercept: number;
  rValue: number;
  pValue: number;
  stdErr: number;
  interceptStdErr: number;
}

/** Result of {@link linregress} for Unit samples. */
export interface UnitLinRegressResult {
  /** Slope, with the unit of `y` over the unit of `x`. */
  slope: NumericOrUnit;
  /** Intercept, with the unit of `y`. */
  intercept: NumericOrUnit;
  rValue: number;
  pValue: number;
  /** Standard error of the slope, with the unit of the slope. */
  stdErr: NumericOrUnit;
  /** Standard error of the intercept, with the unit of `y`. */
  interceptStdErr: NumericOrUnit;
}

/**
 * OLS simple linear regression **with inference** — `y ≈ slope·x + intercept`,
 * plus the correlation coefficient, the slope p-value (t-test, df = n−2), and
 * the slope/intercept standard errors. Matches `scipy.stats.linregress`.
 *
 * Slope inference (p-value, slope standard error) is delegated to
 * {@link linregressFromFit} (`studentTTwoSidedP`, same incomplete-beta tail as SciPy
 * `t.sf`). Unlike `linearRegression`, a zero-variance predictor does not throw.
 *
 * Samples may be Units: the slope and its error then have the unit of `y` over the unit of `x`,
 * and the intercept and its error have the unit of `y`.
 */
export const linregress = /* @__PURE__ */ mathTyped('linregress', {
  'any, any': linregressValue,
}) as typeof linregressValue;

function linregressValue(x: Vec | VectorMatrix, y: Vec | VectorMatrix): LinRegressResult;
function linregressValue(x: NumericOrUnitVector, y: NumericOrUnitVector): UnitLinRegressResult;
function linregressValue(
  x: Vec | VectorMatrix | NumericOrUnitVector,
  y: Vec | VectorMatrix | NumericOrUnitVector
): LinRegressResult | UnitLinRegressResult {
  if (holdsUnits(x) || holdsUnits(y)) {
    const xs = extractNumericOrUnitVector('linregress', x, 'x');
    const ys = extractNumericOrUnitVector('linregress', y, 'y');
    const fit = linregressNumbers(xs.values, ys.values);
    const slope = derivedUnitScale(ys.unit, xs.unit);
    const intercept = derivedUnitScale(ys.unit, null);
    return {
      slope: attachUnitScale(fit.slope, slope),
      intercept: attachUnitScale(fit.intercept, intercept),
      rValue: fit.rValue,
      pValue: fit.pValue,
      stdErr: attachUnitScale(fit.stdErr, slope),
      interceptStdErr: attachUnitScale(
        fit.interceptStdErr,
        derivedUnitScale(ys.unit === null ? null : offsetFreeUnit(ys.unit), null)
      ),
    };
  }
  return linregressNumbers(x as Vec | VectorMatrix, y as Vec | VectorMatrix);
}

/** {@link linregress} of plain numbers. */
function linregressNumbers(x: Vec | VectorMatrix, y: Vec | VectorMatrix): LinRegressResult {
  const xs = numberVector('linregress x', x);
  const ys = numberVector('linregress y', y);
  const n = xs.length;
  if (n !== ys.length) throw new Error('linregress: x and y must have equal length');
  if (n < 3) throw new Error('linregress: need at least 3 points for inference');
  const scaled = fitLineScaled(xs, ys);
  const fit = scaled.fit;
  if (fit.sxx === 0) {
    const nan = Number.NaN;
    return {
      slope: nan,
      intercept: nan,
      rValue: nan,
      pValue: nan,
      stdErr: nan,
      interceptStdErr: nan,
    };
  }
  const df = n - 2;
  const s2 = fit.rss / df;
  const interceptStdErr = Math.sqrt(s2 * (1 / n + (fit.mx * fit.mx) / fit.sxx));
  // The fit may be of data divided by exact powers of 2 (#1280): the result is in the units of
  // the data again.
  const base = unscaleLinregress(linregressFromFit(fit, n), scaled);
  return {
    slope: base.slope,
    intercept: base.intercept,
    rValue: base.rValue,
    pValue: base.pValue,
    stdErr: base.stdErr,
    interceptStdErr: interceptStdErr * scaled.sy,
  };
}

// ===========================================================================
// Correlation TESTS (coefficient + p-value) — Wave C
// ===========================================================================

/** A correlation coefficient with its two-tailed significance p-value. */
export interface CorrelationTestResult {
  coefficient: number;
  pValue: number;
}

/** SciPy `pearsonr` two-sided p from Beta(n/2−1, n/2−1) on (−1, 1). */
function _pearsonPValue(r: number, n: number): number {
  const ab = n / 2 - 1;
  if (n < 3 || !Number.isFinite(r)) return NaN;
  const t = (Math.abs(r) + 1) / 2;
  // SciPy `pearsonr` is Beta.sf on (−1, 1). A clamped |r| = 1 makes the upper
  // argument 0 and the regularized beta a hard 0; one ulp inside the endpoint
  // stays in the representable tail (the perfect-line sample lands there).
  const complement = t >= 1 ? Number.EPSILON : 1 - t;
  if (t > 0.5) return 2 * betaincScalar(ab, ab, complement);
  return 2 * (1 - betaincScalar(ab, ab, t));
}

/** Pearson r with scaled norms (matches SciPy `pearsonr`, avoids r === 1 flush). */
function _pearson(x: Vec, y: Vec): number {
  const xa = numberVector('pearsonr', x);
  const ya = numberVector('pearsonr', y);
  const n = xa.length;
  if (n !== ya.length) throw new Error('pearsonr: inputs must have equal length');
  const mx = mean(xa);
  const my = mean(ya);
  let xmax = 0;
  let ymax = 0;
  const xm = new Array<number>(n);
  const ym = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    xm[i] = xa[i] - mx;
    ym[i] = ya[i] - my;
    xmax = Math.max(xmax, Math.abs(xm[i]));
    ymax = Math.max(ymax, Math.abs(ym[i]));
  }
  let normxm = 0;
  let normym = 0;
  for (let i = 0; i < n; i++) {
    if (xmax > 0) {
      const s = xm[i] / xmax;
      normxm += s * s;
    }
    if (ymax > 0) {
      const s = ym[i] / ymax;
      normym += s * s;
    }
  }
  normxm = Math.sqrt(normxm) * xmax;
  normym = Math.sqrt(normym) * ymax;
  if (normxm === 0 || normym === 0) return NaN;
  let dot = 0;
  for (let i = 0; i < n; i++) dot += (xm[i] / normxm) * (ym[i] / normym);
  return Math.max(-1, Math.min(1, dot));
}

/** Pearson correlation **test** (coefficient + two-tailed p, t-test). `scipy.stats.pearsonr`. */
export const pearsonr = /* @__PURE__ */ mathTyped('pearsonr', {
  'any, any': pearsonrValue,
}) as typeof pearsonrValue;

function pearsonrValue(x: Vec | VectorMatrix, y: Vec | VectorMatrix): CorrelationTestResult {
  x = numberVector('pearsonr', x);
  y = numberVector('pearsonr', y);
  const r = _pearson(x, y);
  return { coefficient: r, pValue: _pearsonPValue(r, x.length) };
}

/** t-test p-value for rank correlations (asymptotic; Kendall defaults to exact at small n). */
function _corrTPValue(r: number, n: number): number {
  const df = n - 2;
  if (df <= 0) return NaN;
  const TINY = 1e-20;
  const ar = Math.max(-1, Math.min(1, r));
  const t = ar * Math.sqrt(df / ((1 - ar + TINY) * (1 + ar + TINY)));
  return _tTwoTail(t, df);
}

/** Spearman rank-correlation **test** (rho + two-tailed p, t-test). `scipy.stats.spearmanr`. */
export const spearmanr = /* @__PURE__ */ mathTyped('spearmanr', {
  'any, any': spearmanrValue,
}) as typeof spearmanrValue;

function spearmanrValue(x: Vec | VectorMatrix, y: Vec | VectorMatrix): CorrelationTestResult {
  x = numberVector('spearmanr', x);
  y = numberVector('spearmanr', y);
  const rho = spearman(x, y);
  return { coefficient: rho, pValue: _corrTPValue(rho, x.length) };
}

/**
 * Kendall's τ **test** — τ_b coefficient; p-value matches SciPy `method='auto'`
 * (exact enumeration for n ≤ 33 without ties, else normal approximation).
 */
export const kendalltau = /* @__PURE__ */ mathTyped('kendalltau', {
  'any, any': kendalltauValue,
}) as typeof kendalltauValue;

function kendalltauValue(x: Vec | VectorMatrix, y: Vec | VectorMatrix): CorrelationTestResult {
  x = numberVector('kendalltau', x);
  y = numberVector('kendalltau', y);
  const { tau, Q, hasTies, n } = _kendallTauCore(x, y);
  if (n >= 2 && (hasNaN(x) || hasNaN(y))) {
    return { coefficient: NaN, pValue: NaN };
  }
  if (!hasTies && kendallShouldUseExact(n, Q)) {
    const n0 = (n * (n - 1)) / 2;
    return { coefficient: tau, pValue: kendallPExact(n, Math.min(Q, n0 - Q)) };
  }
  const z = (3 * tau * Math.sqrt(n * (n - 1))) / Math.sqrt(2 * (2 * n + 5));
  return { coefficient: tau, pValue: 2 * (1 - (_normalCDF(Math.abs(z)) as number)) };
}

/** Result of {@link kendallTauTest}: the τ_b coefficient plus its p-value. */
export interface KendallTauTestResult {
  tau: number;
  pValue: number;
}

/**
 * Kendall's τ **test** (hypothesis-test naming convenience) — identical to
 * {@link kendalltau} (τ_b coefficient + two-tailed normal-approximation
 * p-value), just returning `{ tau, pValue }` instead of `{ coefficient,
 * pValue }` to match the `*Test` result-object convention used by
 * `mannWhitneyTest`/`kolmogorovSmirnovTest`/etc. Does not duplicate the
 * coefficient/p-value logic — delegates to `kendalltau`.
 *
 * @example kendallTauTest([1,2,3,4,5], [1,2,3,4,5]) // { tau: 1, pValue: <small> }
 */
export const kendallTauTest = /* @__PURE__ */ mathTyped('kendallTauTest', {
  'any, any': kendallTauTestValue,
}) as typeof kendallTauTestValue;

function kendallTauTestValue(x: Vec | VectorMatrix, y: Vec | VectorMatrix): KendallTauTestResult {
  x = numberVector('kendallTauTest', x);
  y = numberVector('kendallTauTest', y);
  const { coefficient, pValue } = kendalltau(x, y);
  return { tau: coefficient, pValue };
}
