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
  _mean,
  _variance,
  _tPValue,
  type TTestResult,
} from './shared.js';

// =============================================================================
// Wave 4 — paired t-test, proportion z-test, binomial test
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

/**
 * Exact binomial test — is the observed success count consistent with success
 * probability `p`? The two-tailed p-value is the total probability of all
 * outcomes no more likely than the observed one (scipy's method-of-small-p).
 * Pinned to `scipy.stats.binomtest`.
 *
 * @example binomialTest(8, 20, 0.5) // { pValue: 0.5034446716 }
 */
export function binomialTest(
  successes: number,
  n: number,
  p: f64 = 0.5
): { statistic: f64; pValue: f64 } {
  if (!Number.isInteger(successes) || !Number.isInteger(n) || successes < 0 || successes > n) {
    throw new Error('binomialTest: successes must be an integer in [0, n]');
  }
  // A p outside (0, 1) or NaN makes every log-gamma term NaN, so the p-value is NaN.
  if (!(p > 0 && p < 1)) return { statistic: successes / n, pValue: NaN };
  assertLoopOrder('binomialTest', 'n', n, MAX_BINOMIAL_TEST_N);
  const dObs = _binomPmf(successes, n, p);
  const rel = 1 + 1e-7;
  // Each log-gamma pmf term carries a rounding error, so the n + 1 terms do
  // not sum to exactly 1 (the sum is 0.9999999999998926 at n = 1000). Divide
  // the included mass by the computed total: the common error cancels, and
  // when every outcome is included the two sums are the same float, so p = 1.
  // Every k with |k - n p| > sqrt(375 n) has pmf <= exp(-2 (k - n p)^2 / n) < e^-750
  // (Hoeffding), which the log-gamma pmf rounds to exactly 0. The loop skips those terms,
  // so the sums do not change.
  const half = Math.sqrt(375 * n) + 1;
  const centre = n * p;
  const lo = Math.max(0, Math.floor(centre - half));
  const hi = Math.min(n, Math.ceil(centre + half));
  let included = 0;
  let total = 0;
  for (let k = lo; k <= hi; k++) {
    const pk = _binomPmf(k, n, p);
    total += pk;
    if (pk <= dObs * rel) included += pk;
  }
  return { statistic: successes / n, pValue: included / total };
}
