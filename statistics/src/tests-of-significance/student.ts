import { mathTyped, divideByScale, scaleForVariance } from '@danielsimonjr/mathts-core';
import { hasNaN, numberVector, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector } from '@danielsimonjr/mathts-geometry/internal';
import {
  type f64,
  type TestAlternative,
  _mean,
  _variance,
  _tPValueAlt,
  _assertAllowedOptionKeys,
  _assertAlternative,
  type TTestResult,
} from './shared.js';

/** Options for {@link studentTTest}. */
export interface StudentTTestOptions {
  /**
   * Whether to assume equal population variances for a two-sample test.
   * Defaults to `false` (Welch's t-test) to preserve backwards compatibility.
   * Pass `true` for Student's pooled-variance t-test.
   */
  equalVar?: boolean;
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
  /**
   * Proportion of observations in `[0, 0.5)` trimmed from each tail for Yuen's trimmed t-test
   * (two-sample; matches `scipy.stats.ttest_ind(..., trim=...)`). Defaults to `0`.
   */
  trim?: number;
}

/** Options for {@link ttestIndFromStats}. */
export interface TTestFromStatsOptions {
  /** Whether to assume equal population variances (default `true`, matching SciPy). */
  equalVar?: boolean;
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

const STUDENT_T_ALLOWED_KEYS = new Set(['equalVar', 'alternative', 'trim']);
const TTEST_FROM_STATS_ALLOWED_KEYS = new Set(['equalVar', 'alternative']);

/**
 * Compute Yuen's g-times Winsorized variance, trimmed mean, and effective trimmed length
 * matching `scipy.stats._stats_py._ttest_trim_var_mean_len`.
 */
function _trimVarMeanLen(sample: f64[], trim: number): { v: f64; m: f64; n: number } {
  const nRaw = sample.length;
  if (hasNaN(sample)) {
    const g = Math.floor(nRaw * trim);
    return { v: NaN, m: NaN, n: nRaw - 2 * g };
  }
  const sorted = sample.slice().sort((x, y) => x - y);
  const g = Math.floor(nRaw * trim);
  const nTrim = nRaw - 2 * g;
  if (nTrim < 2) {
    throw new RangeError('studentTTest: trim removes too many observations (need >= 2 remaining)');
  }
  let trimSum = 0;
  for (let i = g; i < nRaw - g; i++) trimSum += sorted[i];
  const m = trimSum / nTrim;
  if (g === 0) {
    return { v: _variance(sorted, 1), m, n: nTrim };
  }
  // Winsorize: replace lowest g with sorted[g] and highest g with sorted[nRaw - g - 1].
  const loVal = sorted[g];
  const hiVal = sorted[nRaw - g - 1];
  const win = new Array<f64>(nRaw);
  for (let i = 0; i < g; i++) win[i] = loVal;
  for (let i = g; i < nRaw - g; i++) win[i] = sorted[i];
  for (let i = nRaw - g; i < nRaw; i++) win[i] = hiVal;
  const winMean = _mean(win);
  let sq = 0;
  for (let i = 0; i < nRaw; i++) sq += (win[i] - winMean) ** 2;
  // SciPy ddof = 2 * g + 1 = nRaw - (nTrim - 1), matching Yuen (1974) eq. (1-3).
  const v = sq / (nTrim - 1);
  return { v, m, n: nTrim };
}

// =============================================================================
// studentTTest
// =============================================================================

/**
 * Student's t-test (one-sample, Welch two-sample, pooled Student two-sample, or Yuen trimmed).
 *
 * One-sample: test whether the sample mean differs from a hypothesized mean (`popmean`).
 * Omit the second argument or pass `null` to test against μ = 0; pass a finite number for
 * SciPy `ttest_1samp(x, popmean)`.
 * Two-sample: Welch's t-test (`equalVar: false`, default) or Student's pooled-variance
 * t-test (`equalVar: true`), optionally with Yuen trimming (`trim` in `[0, 0.5)`) and
 * one- or two-sided `alternative` (`'two-sided'`, `'less'`, `'greater'`).
 *
 * @param sample1 - First sample as an array, typed array or matrix vector
 * @param sample2 - Second sample array (two-sample), or hypothesized mean `popmean` (one-sample)
 * @param opts    - Optional `{ equalVar, alternative, trim }`
 * @returns Test result with statistic, pValue, degreesOfFreedom
 *
 * @example
 * studentTTest([1, 2, 3, 4, 5]) // one-sample vs 0
 * studentTTest([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5.5) // one-sample vs 5.5
 * studentTTest([1, 2, 3], [4, 5, 6], { equalVar: true, alternative: 'less' })
 */
export const studentTTest = /* @__PURE__ */ mathTyped('studentTTest', {
  any: studentTTestValue,
  'any, any': studentTTestValue,
  'any, any, any': studentTTestValue,
}) as typeof studentTTestValue;

function studentTTestValue(
  first: ScientificVector | Float64Array,
  sample2?: ScientificVector | Float64Array | number | null,
  opts?: StudentTTestOptions
): TTestResult {
  _assertAllowedOptionKeys('studentTTest', opts, STUDENT_T_ALLOWED_KEYS);
  const alternative = _assertAlternative('studentTTest', opts?.alternative);
  const equalVarRaw: unknown = opts?.equalVar;
  let equalVar = false;
  if (equalVarRaw !== undefined) {
    if (typeof equalVarRaw !== 'boolean') {
      throw new TypeError(`studentTTest: equalVar must be a boolean (got ${typeof equalVarRaw})`);
    }
    equalVar = equalVarRaw;
  }
  const trimRaw: unknown = opts?.trim;
  let trim = 0;
  if (trimRaw !== undefined) {
    if (typeof trimRaw !== 'number' || !Number.isFinite(trimRaw)) {
      throw new TypeError(`studentTTest: trim must be a finite number in [0, 0.5)`);
    }
    if (trimRaw < 0 || trimRaw >= 0.5) {
      throw new RangeError(`studentTTest: trim must be in [0, 0.5) (got ${trimRaw})`);
    }
    trim = trimRaw;
  }

  const sample1 = numberVector('studentTTest', first);
  if (sample1.length < 2) throw new Error('studentTTest: sample1 must have at least 2 elements');

  if (sample2 === undefined || sample2 === null) {
    return _oneSampleTTest(sample1, 0, alternative);
  }

  if (typeof sample2 === 'number') {
    if (!Number.isFinite(sample2)) {
      throw new TypeError(
        'studentTTest: popmean (second argument) must be a finite number for a one-sample test'
      );
    }
    return _oneSampleTTest(sample1, sample2, alternative);
  }

  if (!Array.isArray(sample2) && !ArrayBuffer.isView(sample2) && !matrixVector(sample2)) {
    throw new TypeError(
      'studentTTest: second argument must be a sample vector (two-sample) or a finite number (popmean)'
    );
  }
  const second = numberVector('studentTTest', sample2);
  if (second.length < 2) throw new Error('studentTTest: sample2 must have at least 2 elements');

  let n1: number;
  let n2: number;
  let m1: f64;
  let m2: f64;
  let v1: f64;
  let v2: f64;

  if (trim === 0) {
    n1 = sample1.length;
    n2 = second.length;
    let a = sample1;
    let b = second;
    v1 = _variance(a);
    v2 = _variance(b);
    const scale = scaleForVariance(Math.max(v1, v2), a, b);
    if (scale !== 1) {
      a = divideByScale(a, scale);
      b = divideByScale(b, scale);
      v1 = _variance(a);
      v2 = _variance(b);
    }
    m1 = _mean(a);
    m2 = _mean(b);
  } else {
    const t1 = _trimVarMeanLen(sample1, trim);
    const t2 = _trimVarMeanLen(second, trim);
    v1 = t1.v;
    m1 = t1.m;
    n1 = t1.n;
    v2 = t2.v;
    m2 = t2.m;
    n2 = t2.n;
  }

  let se: f64;
  let df: f64;
  if (equalVar) {
    df = n1 + n2 - 2;
    const sp2 = ((n1 - 1) * v1 + (n2 - 1) * v2) / df;
    se = Math.sqrt(sp2 * (1 / n1 + 1 / n2));
  } else {
    const vn1 = v1 / n1;
    const vn2 = v2 / n2;
    se = Math.sqrt(vn1 + vn2);
    const num = (vn1 + vn2) ** 2;
    const den = (vn1 * vn1) / (n1 - 1) + (vn2 * vn2) / (n2 - 1);
    df = num / den;
  }

  const t = (m1 - m2) / se;
  return { statistic: t, pValue: _tPValueAlt(t, df, alternative), degreesOfFreedom: df };
}

/** One-sample Student's t against hypothesized mean `mu` (SciPy `ttest_1samp`). */
function _oneSampleTTest(sample: f64[], mu: f64, alternative: TestAlternative): TTestResult {
  const n = sample.length;
  let data = sample;
  let popmean = mu;
  let v = _variance(data);
  const scale = scaleForVariance(v, data);
  if (scale !== 1) {
    data = divideByScale(data, scale);
    popmean = mu / scale;
    v = _variance(data);
  }
  const m = _mean(data);
  const s = Math.sqrt(v);
  const t = (m - popmean) / (s / Math.sqrt(n));
  const df = n - 1;
  return { statistic: t, pValue: _tPValueAlt(t, df, alternative), degreesOfFreedom: df };
}

/**
 * Two-sample independent t-test computed directly from descriptive statistics
 * (sample means, sample standard deviations with ddof=1, and sample sizes).
 * Matches `scipy.stats.ttest_ind_from_stats` (default `equalVar: true`).
 *
 * @param mean1 - Sample mean of first group
 * @param std1  - Sample standard deviation (ddof=1) of first group
 * @param nobs1 - Number of observations in first group (> 1)
 * @param mean2 - Sample mean of second group
 * @param std2  - Sample standard deviation (ddof=1) of second group
 * @param nobs2 - Number of observations in second group (> 1)
 * @param opts  - `{ equalVar?: boolean; alternative?: 'two-sided' | 'less' | 'greater' }`
 * @returns Test result with statistic, pValue, and degreesOfFreedom
 */
export function ttestIndFromStats(
  mean1: number,
  std1: number,
  nobs1: number,
  mean2: number,
  std2: number,
  nobs2: number,
  opts?: TTestFromStatsOptions
): TTestResult {
  _assertAllowedOptionKeys('ttestIndFromStats', opts, TTEST_FROM_STATS_ALLOWED_KEYS);
  const alternative = _assertAlternative('ttestIndFromStats', opts?.alternative);
  const equalVarRaw: unknown = opts?.equalVar;
  let equalVar = true;
  if (equalVarRaw !== undefined) {
    if (typeof equalVarRaw !== 'boolean') {
      throw new TypeError(
        `ttestIndFromStats: equalVar must be a boolean (got ${typeof equalVarRaw})`
      );
    }
    equalVar = equalVarRaw;
  }
  for (const [name, val] of [
    ['mean1', mean1],
    ['std1', std1],
    ['nobs1', nobs1],
    ['mean2', mean2],
    ['std2', std2],
    ['nobs2', nobs2],
  ] as const) {
    if (typeof val !== 'number') {
      throw new TypeError(`ttestIndFromStats: ${name} must be a number`);
    }
  }
  if (
    Number.isNaN(mean1) ||
    Number.isNaN(std1) ||
    Number.isNaN(nobs1) ||
    Number.isNaN(mean2) ||
    Number.isNaN(std2) ||
    Number.isNaN(nobs2)
  ) {
    return { statistic: NaN, pValue: NaN, degreesOfFreedom: NaN };
  }
  if (std1 < 0 || std2 < 0) {
    throw new RangeError('ttestIndFromStats: standard deviations must be non-negative');
  }
  if (nobs1 <= 1 || nobs2 <= 1) {
    throw new RangeError('ttestIndFromStats: sample sizes must be greater than 1');
  }
  const v1 = std1 * std1;
  const v2 = std2 * std2;
  let df: f64;
  let se: f64;
  if (equalVar) {
    df = nobs1 + nobs2 - 2;
    const sp2 = ((nobs1 - 1) * v1 + (nobs2 - 1) * v2) / df;
    se = Math.sqrt(sp2 * (1 / nobs1 + 1 / nobs2));
  } else {
    const vn1 = v1 / nobs1;
    const vn2 = v2 / nobs2;
    se = Math.sqrt(vn1 + vn2);
    const num = (vn1 + vn2) ** 2;
    const den = (vn1 * vn1) / (nobs1 - 1) + (vn2 * vn2) / (nobs2 - 1);
    df = num / den;
  }
  const t = (mean1 - mean2) / se;
  return { statistic: t, pValue: _tPValueAlt(t, df, alternative), degreesOfFreedom: df };
}
