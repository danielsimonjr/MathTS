import { mathTyped, divideByScale, scaleForVariance } from '@danielsimonjr/mathts-core';
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { erfcScalar } from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '@danielsimonjr/mathts-core/internal';
import {
  numberVector,
  type ScientificVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector } from '@danielsimonjr/mathts-geometry/internal';
import {
  MAX_BINOMIAL_TEST_N,
  type f64,
  type TestAlternative,
  _mean,
  _variance,
  _tPValue,
  _assertAllowedOptionKeys,
  _assertAlternative,
  _zPValue,
  type TTestResult,
} from './shared.js';

// =============================================================================
// Wave 4 — paired t-test, proportion z-test, binomial test, paired z-test
// =============================================================================

/**
 * Paired (dependent-samples) t-test: tests whether the mean of the paired
 * differences x−y is zero. Distinct from the two-sample Welch test in
 * {@link studentTTest}, which assumes independent samples. Pinned to
 * `scipy.stats.ttest_rel`.
 *
 * @example studentTTestPaired([1.2,2.3,3.1], [1.0,2.0,3.5]) // { statistic, pValue, degreesOfFreedom }
 */
export const studentTTestPaired = /* @__PURE__ */ mathTyped('studentTTestPaired', {
  'any, any': pairedTTestValue,
}) as typeof pairedTTestValue;

function pairedTTestValue(first: ScientificVector, second: ScientificVector): TTestResult {
  const sample1 = matrixVector(first) ? numberVector('studentTTestPaired', first) : first;
  const sample2 = matrixVector(second) ? numberVector('studentTTestPaired', second) : second;
  const n = sample1.length;
  if (n < 2 || sample2.length !== n) {
    throw new Error('studentTTestPaired: samples must be the same length ≥ 2');
  }
  let d = sample1.map((x, i) => x - sample2[i]);
  let v = _variance(d, 1);
  // The statistic does not change when the differences are divided by an exact power of 2. A
  // variance outside [2^-400, 2^400] gets that scale (#1280).
  const scale = scaleForVariance(v, d);
  if (scale !== 1) {
    d = divideByScale(d, scale);
    v = _variance(d, 1);
  }
  const dBar = _mean(d);
  const sd = Math.sqrt(v);
  const df = n - 1;
  const t = dBar / (sd / Math.sqrt(n));
  return { statistic: t, pValue: _tPValue(t, df), degreesOfFreedom: df };
}

/** Options for {@link pairedZTest}. */
export interface PairedZTestOptions {
  /** Hypothesized mean of paired differences (default `0`). */
  mu0?: number;
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

const PAIRED_Z_ALLOWED_KEYS = new Set(['mu0', 'alternative']);

/**
 * Paired Z-test for dependent samples with known population standard deviation `sigma`
 * of the paired differences `d_i = x_i - y_i` (Mathematica `PairedZTest`).
 *
 * Computes `z = (mean(x - y) - mu0) / (sigma / sqrt(n))` and exact normal tail p-value.
 *
 * @param sample1 - First paired sample
 * @param sample2 - Second paired sample (same length as `sample1`)
 * @param sigma   - Known positive population standard deviation of paired differences
 * @param opts    - Optional `{ mu0?: number; alternative?: 'two-sided' | 'less' | 'greater' }`
 * @returns `{ statistic, pValue }`
 */
export function pairedZTest(
  sample1: ScientificVector | Float64Array,
  sample2: ScientificVector | Float64Array,
  sigma: number,
  opts?: PairedZTestOptions
): ProportionZResult {
  _assertAllowedOptionKeys('pairedZTest', opts, PAIRED_Z_ALLOWED_KEYS);
  const alternative = _assertAlternative('pairedZTest', opts?.alternative);
  const mu0Raw: unknown = opts?.mu0;
  let mu0 = 0;
  if (mu0Raw !== undefined) {
    if (typeof mu0Raw !== 'number' || !Number.isFinite(mu0Raw)) {
      throw new TypeError('pairedZTest: mu0 must be a finite number');
    }
    mu0 = mu0Raw;
  }
  if (typeof sigma !== 'number') {
    throw new TypeError('pairedZTest: sigma must be a number');
  }
  if (Number.isNaN(sigma)) return { statistic: NaN, pValue: NaN };
  if (!(sigma > 0 && Number.isFinite(sigma))) {
    throw new RangeError('pairedZTest: sigma must be a positive finite number');
  }
  const a = numberVector('pairedZTest', sample1);
  const b = numberVector('pairedZTest', sample2);
  const n = a.length;
  if (n < 1 || b.length !== n) {
    throw new RangeError('pairedZTest: samples must be non-empty and of equal length');
  }
  let sumD = 0;
  for (let i = 0; i < n; i++) sumD += a[i] - b[i];
  const dBar = sumD / n;
  const z = (dBar - mu0) / (sigma / Math.sqrt(n));
  return { statistic: z, pValue: _zPValue(z, alternative) };
}

/** z-test result (statistic + two-tailed p-value). */
export interface ProportionZResult {
  statistic: f64;
  pValue: f64;
}

/**
 * Proportion z-test (large-sample, two-tailed).
 * - **One-sample**: `proportionZTest(successes, n, p0)` tests p̂ = successes/n
 *   against a hypothesized proportion `p0`.
 * - **Two-sample**: `proportionZTest([s1, s2], [n1, n2])` tests p̂₁ = p̂₂ using
 *   the pooled-variance z (equivalent to `statsmodels.proportions_ztest`).
 *
 * @example proportionZTest(40, 100, 0.5)        // one-sample: z=-2, p≈0.0455
 * @example proportionZTest([40, 30], [100, 100]) // two-sample: z≈1.482, p≈0.138
 */
export const proportionZTest = /* @__PURE__ */ mathTyped('proportionZTest', {
  'any, any': proportionZTestValue,
  'any, any, any': proportionZTestValue,
}) as typeof proportionZTestValue;

function proportionZTestValue(
  countInput: number | [number, number] | VectorMatrix,
  nobsInput: number | [number, number] | VectorMatrix,
  value?: number
): ProportionZResult {
  const count = matrixVector(countInput) ? numberVector('proportionZTest', countInput) : countInput;
  const nobs = matrixVector(nobsInput) ? numberVector('proportionZTest', nobsInput) : nobsInput;
  let z: f64;
  if (Array.isArray(count) && Array.isArray(nobs)) {
    const [c1, c2] = count;
    const [n1, n2] = nobs;
    const p1 = c1 / n1;
    const p2 = c2 / n2;
    const pPool = (c1 + c2) / (n1 + n2);
    z = (p1 - p2) / Math.sqrt(pPool * (1 - pPool) * (1 / n1 + 1 / n2));
  } else if (typeof count === 'number' && typeof nobs === 'number') {
    const p0 = value ?? 0.5;
    const pHat = count / nobs;
    z = (pHat - p0) / Math.sqrt((p0 * (1 - p0)) / nobs);
  } else {
    throw new Error('proportionZTest: count and nobs must both be numbers or both be [a, b] pairs');
  }
  // Two-tailed p = 2·(1 − Φ(|z|)) = erfc(|z|/√2); use the accurate erfc
  // (continued-fraction tail, ~1e-15) rather than the ~1e-7 A&S _normalCDF.
  const pValue = erfcScalar(Math.abs(z) / Math.SQRT2);
  return { statistic: z, pValue };
}

/** Exact binomial pmf C(n,k) p^k (1−p)^(n−k) via log-gamma (stable for large n). */
function _binomPmf(k: number, n: number, p: f64): f64 {
  if (k < 0 || k > n) return 0;
  const logC = _lgamma(n + 1) - _lgamma(k + 1) - _lgamma(n - k + 1);
  return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

/** Options for {@link binomialTest}. */
export interface BinomialTestOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

const BINOMIAL_TEST_ALLOWED_KEYS = new Set(['alternative']);

/**
 * Exact binomial test — is the observed success count consistent with success
 * probability `p`? Supports `'two-sided'` (default, scipy's method-of-small-p),
 * `'less'` (`P(X <= successes)`), and `'greater'` (`P(X >= successes)`).
 * Pinned to `scipy.stats.binomtest`.
 *
 * @example binomialTest(8, 20, 0.5) // { statistic: 0.4, pValue: 0.5034446716 }
 * @example binomialTest(4, 6, 0.5, { alternative: 'greater' }) // { statistic: 0.6667, pValue: 0.34375 }
 */
export function binomialTest(
  successes: number,
  n: number,
  p: f64 = 0.5,
  optsOrAlt?: BinomialTestOptions | TestAlternative
): { statistic: f64; pValue: f64 } {
  let alternative: TestAlternative = 'two-sided';
  if (optsOrAlt !== undefined) {
    if (typeof optsOrAlt === 'string') {
      alternative = _assertAlternative('binomialTest', optsOrAlt);
    } else {
      _assertAllowedOptionKeys('binomialTest', optsOrAlt, BINOMIAL_TEST_ALLOWED_KEYS);
      alternative = _assertAlternative('binomialTest', optsOrAlt.alternative);
    }
  }
  if (!Number.isInteger(successes) || !Number.isInteger(n) || successes < 0 || successes > n) {
    throw new Error('binomialTest: successes must be an integer in [0, n]');
  }
  // A p outside (0, 1) or NaN makes every log-gamma term NaN, so the p-value is NaN.
  if (!(p > 0 && p < 1)) return { statistic: successes / n, pValue: NaN };
  assertLoopOrder('binomialTest', 'n', n, MAX_BINOMIAL_TEST_N);
  const dObs = _binomPmf(successes, n, p);
  const rel = 1 + 1e-7;
  const half = Math.sqrt(375 * n) + 1;
  const centre = n * p;
  const lo = Math.max(0, Math.floor(centre - half));
  const hi = Math.min(n, Math.ceil(centre + half));
  let included = 0;
  let total = 0;
  for (let k = lo; k <= hi; k++) {
    const pk = _binomPmf(k, n, p);
    total += pk;
    if (alternative === 'two-sided') {
      if (pk <= dObs * rel) included += pk;
    } else if (alternative === 'less') {
      if (k <= successes) included += pk;
    } else {
      if (k >= successes) included += pk;
    }
  }
  return { statistic: successes / n, pValue: Math.min(1, included / total) };
}
