import { mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { acceleration } from '../api-bindings/acceleration.js';
import { assertLoopOrder } from '@danielsimonjr/mathts-core/internal';
import {
  assertNumberScalar,
  vectorCoordinates,
  type ScientificVector,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  type f64,
  type NoBootstrap,
  HYPOTHESIS_THRESHOLD,
  SW_BOOTSTRAP_MAX_WORK,
  _sortedResample,
  _bootstrapSummary,
  _bootstrapCount,
  _mean,
  _normalCDF,
  type ShapiroWilkResult,
  type BootstrapOptions,
  type SWBootstrapResult,
} from './shared.js';

// =============================================================================
// shapiroWilkTest
// =============================================================================

/**
 * Shapiro-Wilk test for normality.
 *
 * Tests the null hypothesis that the data is normally distributed.
 * Implementation uses the simplified algorithm for sample sizes up to 5000.
 *
 * Worker dispatch (Slice 3.10): When `sample.length >= 4096`, the sort stays
 * on the main thread but the W-statistic numerator dot-product
 * `dot(coefficients, sorted_values)` is computed via the pool.
 *
 * @param sampleInput - Array of observations (3 to 5000 elements)
 * @param opts   - Optional bootstrap settings
 * @returns Shapiro-Wilk test result
 *
 * @example
 * shapiroWilkTest([1, 2, 3, 4, 5])
 * shapiroWilkTest(data, { bootstrap: 100, bootstrapSeed: 42 })
 */
export async function shapiroWilkTest(
  sampleInput: ScientificVector,
  opts?: NoBootstrap
): Promise<ShapiroWilkResult>;
export async function shapiroWilkTest(
  sampleInput: ScientificVector,
  opts?: BootstrapOptions
): Promise<ShapiroWilkResult | SWBootstrapResult>;
/** Implementation signature of the overloads above; the documented contract is on the first overload. */
export async function shapiroWilkTest(
  sampleInput: ScientificVector,
  opts?: BootstrapOptions
): Promise<ShapiroWilkResult | SWBootstrapResult> {
  const sample = vectorCoordinates('shapiroWilkTest', sampleInput);
  const B = _bootstrapCount('shapiroWilkTest', opts);
  const n = sample.length;
  if (n < 3) throw new Error('shapiroWilkTest: need at least 3 observations');
  if (n > 5000) throw new Error('shapiroWilkTest: maximum 5000 observations');

  // Sort — sort_f64 AS only when wasmPolicyAllows('sort_f64', n) (n ≥ 1_048_576; policy.ts).
  const sorted = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const value = sample[k];
    assertNumberScalar('shapiroWilkTest', value);
    sorted[k] = value;
  }
  acceleration.sort(sorted);

  const m = _mean(Array.from(sorted));

  // Compute S^2
  let ss = 0;
  for (const x of sorted) ss += (x - m) ** 2;

  if (ss === 0) {
    // All values identical — return early (bootstrap undefined for constant data)
    const baseResult: ShapiroWilkResult = { statistic: 1, pValue: 1 };
    return baseResult;
  }

  // Shapiro-Wilk coefficients per Royston (1995), algorithm AS R94: Blom expected
  // normal order statistics m_i, with polynomial-corrected tail weights a_n (and
  // a_{n-1} for n > 5) and φ-renormalized interior. The former plain-Blom
  // normalization (a = m/‖m‖, no tail correction) biased W low — 0.9014 vs
  // scipy's 0.9166 on an 8-point sample, a 1.7% error in a published statistic.
  const aArr: f64[] = new Array(n).fill(0);
  if (n === 3) {
    // Exact for n = 3: a = (−1/√2, 0, 1/√2).
    aArr[0] = -Math.SQRT1_2;
    aArr[2] = Math.SQRT1_2;
  } else {
    const mArr: f64[] = new Array(n);
    let mm = 0;
    for (let i = 0; i < n; i++) {
      const mi = _approxProbit((i + 1 - 0.375) / (n + 0.25));
      mArr[i] = mi;
      mm += mi * mi;
    }
    const u = 1 / Math.sqrt(n);
    const rmm = Math.sqrt(mm);
    const an =
      -2.706056 * u ** 5 +
      4.434685 * u ** 4 -
      2.07119 * u ** 3 -
      0.147981 * u * u +
      0.221157 * u +
      mArr[n - 1] / rmm;
    if (n > 5) {
      const an1 =
        -3.582633 * u ** 5 +
        5.682633 * u ** 4 -
        1.752461 * u ** 3 -
        0.293762 * u * u +
        0.042981 * u +
        mArr[n - 2] / rmm;
      const phi =
        (mm - 2 * mArr[n - 1] ** 2 - 2 * mArr[n - 2] ** 2) / (1 - 2 * an * an - 2 * an1 * an1);
      const rphi = Math.sqrt(phi);
      for (let i = 2; i < n - 2; i++) aArr[i] = mArr[i] / rphi;
      aArr[n - 1] = an;
      aArr[0] = -an;
      aArr[n - 2] = an1;
      aArr[1] = -an1;
    } else {
      const phi = (mm - 2 * mArr[n - 1] ** 2) / (1 - 2 * an * an);
      const rphi = Math.sqrt(phi);
      for (let i = 1; i < n - 1; i++) aArr[i] = mArr[i] / rphi;
      aArr[n - 1] = an;
      aArr[0] = -an;
    }
  }

  const aF64 = new Float64Array(aArr);

  let b: f64;

  // --- Worker-dispatch path: parallel dot(a, sorted) -------------------------
  if (n >= HYPOTHESIS_THRESHOLD && computePool.shouldParallelize(n, 'shapiroWilkTest')) {
    const dotResult = await computePool.dot(aF64, sorted);
    b = dotResult.result;
  } else {
    // --- Sequential fallback -------------------------------------------------
    b = 0;
    for (let idx = 0; idx < n; idx++) b += aF64[idx] * sorted[idx];
  }

  const W = (b * b) / ss;

  // p-value per Royston (1995) AS R94, branched on n. (The former constants
  // −1.2725 + 1.0521·ln n were the Shapiro-FRANCIA normalization, not the
  // Shapiro-Wilk one — wrong test's transform.)
  let pValue: f64;
  if (n === 3) {
    // Exact small-sample distribution: p = (6/π)(asin(√W) − asin(√¾)).
    pValue = (6 / Math.PI) * (Math.asin(Math.sqrt(W)) - Math.asin(Math.sqrt(0.75)));
  } else if (n <= 11) {
    const g = -2.273 + 0.459 * n;
    const arg = g - Math.log(1 - W);
    if (arg <= 0) {
      pValue = 0; // extreme non-normality — transform out of domain
    } else {
      const mu1 = 0.544 - 0.39978 * n + 0.025054 * n * n - 0.0006714 * n ** 3;
      const sigma1 = Math.exp(1.3822 - 0.77857 * n + 0.062767 * n * n - 0.0020322 * n ** 3);
      pValue = 1 - _normalCDF((-Math.log(arg) - mu1) / sigma1);
    }
  } else {
    const lnN = Math.log(n);
    const mu1 = -1.5861 - 0.31082 * lnN - 0.083751 * lnN * lnN + 0.0038915 * lnN ** 3;
    const sigma1 = Math.exp(-0.4803 - 0.082676 * lnN + 0.0030302 * lnN * lnN);
    pValue = 1 - _normalCDF((Math.log(1 - W) - mu1) / sigma1);
  }

  const baseResult: ShapiroWilkResult = { statistic: W, pValue: Math.max(0, Math.min(1, pValue)) };

  // --- Bootstrap path (Slice 5.11) ------------------------------------------
  if (B === 0) return baseResult;

  // Each resample draws `n` values and sums three passes over them, so the work is B * n (#1154).
  assertLoopOrder('shapiroWilkTest', 'bootstrap * sample size', B * n, SW_BOOTSTRAP_MAX_WORK);

  const rng = opts?.bootstrapSeed !== undefined ? _makeMulberry32(opts.bootstrapSeed) : Math.random;

  /**
   * Compute the Shapiro-Wilk W statistic for a resample of `sorted`.
   * The resample is drawn with replacement from the original sorted data.
   */
  function _swBootstrapOnce(): f64 {
    const resample = _sortedResample(sorted, n, rng);

    let mR = 0;
    for (let i = 0; i < n; i++) mR += resample[i];
    mR /= n;

    let ssR = 0;
    for (let i = 0; i < n; i++) ssR += (resample[i] - mR) ** 2;
    if (ssR === 0) return 1;

    let bR = 0;
    for (let idx = 0; idx < n; idx++) bR += aF64[idx] * resample[idx];
    return (bR * bR) / ssR;
  }

  const bootstrapStats = new Float64Array(B);
  for (let idx = 0; idx < B; idx++) bootstrapStats[idx] = _swBootstrapOnce();

  // Small W → non-normal, so empirical p-value = fraction of resampled W ≤ base W
  let countLe = 0;
  for (let i = 0; i < B; i++) {
    if (bootstrapStats[i] <= W) countLe++;
  }
  const pValueEmpirical = countLe / B;
  const { bootstrapMean, bootstrapStd } = _bootstrapSummary(bootstrapStats);

  return {
    statistic: W,
    pValueEmpirical,
    bootstrapStatistics: bootstrapStats,
    bootstrapMean,
    bootstrapStd,
  } satisfies SWBootstrapResult;
}

/**
 * Approximate inverse normal CDF (probit function).
 */
function _approxProbit(p: f64): f64 {
  // Rational approximation (Beasley-Springer-Moro)
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p === 0.5) return 0;

  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2,
    -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;

  let q: f64;
  let r: f64;

  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  } else if (p <= pHigh) {
    q = p - 0.5;
    r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return (
      -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
}
