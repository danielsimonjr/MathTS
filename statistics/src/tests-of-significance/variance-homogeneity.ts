import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { divideByScale, scaleForVariance } from '@danielsimonjr/mathts-core';
import { type f64, _mean, _variance, _chiSquaredPValue, _fPValue } from './shared.js';

// =============================================================================
// leveneTest / bartlettTest — variance homogeneity (Wave 2)
// =============================================================================

/** Median of an array (sorted copy; average of the two middles when even). */
function _median(arr: f64[]): f64 {
  const s = arr.slice().sort((a, b) => a - b);
  const n = s.length;
  const m = n >> 1;
  return n % 2 === 1 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Variance-homogeneity test result. `degreesOfFreedom` is `[d1, d2]` for the
 *  F-based Levene test, a single number for the χ²-based Bartlett test. */
export interface VarianceTestResult {
  statistic: f64;
  pValue: f64;
  degreesOfFreedom: number | [number, number];
}

/**
 * Levene's test for equality of variances across ≥2 groups (the ANOVA
 * prerequisite). Robust to non-normality — it runs a one-way ANOVA F-test on the
 * absolute deviations from each group's center. `center` defaults to `'median'`
 * (the Brown–Forsythe variant, scipy's default); `'mean'` gives the original
 * Levene test, and `'trimmed'` uses the 10% trimmed mean (5% per tail).
 * Pinned to `scipy.stats.levene`.
 *
 * @example leveneTest([[8.1,8.3,7.9],[9.1,9.5,8.9]]) // { statistic, pValue, degreesOfFreedom }
 */
export function leveneTest(
  groupsInput: NativeMatrixInput<f64[][]>,
  center: 'median' | 'mean' | 'trimmed' = 'median'
): VarianceTestResult {
  if (center !== 'median' && center !== 'mean' && center !== 'trimmed') {
    throw new TypeError(
      `leveneTest: center must be 'median', 'mean', or 'trimmed' (got ${typeof center === 'string' ? JSON.stringify(center) : typeof center})`
    );
  }
  const groups: f64[][] = nativeMatrixRows(groupsInput);
  const k = groups.length;
  if (k < 2) throw new Error('leveneTest: need at least 2 groups');
  let N = 0;
  for (const g of groups) {
    if (g.length < 1) throw new Error('leveneTest: every group must be non-empty');
    N += g.length;
  }
  const _trimmedCenter = (arr: f64[], prop = 0.05): f64 => {
    const s = arr.slice().sort((a, b) => a - b);
    const cut = Math.floor(s.length * prop);
    const slice = s.slice(cut, s.length - cut);
    return _mean(slice.length > 0 ? slice : s);
  };
  // z_ij = |x_ij − center_i|, then a one-way ANOVA F on the z's.
  const z = groups.map((g) => {
    const c =
      center === 'median' ? _median(g) : center === 'mean' ? _mean(g) : _trimmedCenter(g, 0.05);
    return g.map((x) => Math.abs(x - c));
  });
  const allZ: f64[] = [];
  for (const zi of z) for (const v of zi) allZ.push(v);
  const zBarAll = _mean(allZ);
  let num = 0;
  let den = 0;
  for (const zi of z) {
    const zBarI = _mean(zi);
    num += zi.length * (zBarI - zBarAll) * (zBarI - zBarAll);
    for (const v of zi) den += (v - zBarI) * (v - zBarI);
  }
  const W = ((N - k) / (k - 1)) * (num / den);
  return { statistic: W, pValue: _fPValue(W, k - 1, N - k), degreesOfFreedom: [k - 1, N - k] };
}

/**
 * Brown–Forsythe test for equality of variances across ≥2 groups (median-centered
 * Levene test; Mathematica `BrownForsytheTest`). Robust to skewed distributions.
 *
 * @param groupsInput - Array of sample arrays (at least 2 non-empty groups)
 * @returns Test result `{ statistic, pValue, degreesOfFreedom: [k - 1, N - k] }`
 */
export function brownForsytheTest(groupsInput: NativeMatrixInput<f64[][]>): VarianceTestResult {
  return leveneTest(groupsInput, 'median');
}

/**
 * Bartlett's test for equality of variances across ≥2 groups. More powerful than
 * Levene when the data are normal, but sensitive to departures from normality.
 * Statistic is χ²-distributed with k−1 df. Pinned to `scipy.stats.bartlett`.
 *
 * @example bartlettTest([[8.1,8.3,7.9],[9.1,9.5,8.9]]) // { statistic, pValue, degreesOfFreedom }
 */
export function bartlettTest(groupsInput: NativeMatrixInput<f64[][]>): VarianceTestResult {
  const groups: f64[][] = nativeMatrixRows(groupsInput);
  const k = groups.length;
  if (k < 2) throw new Error('bartlettTest: need at least 2 groups');
  let N = 0;
  for (const g of groups) {
    if (g.length < 2) throw new Error('bartlettTest: every group needs ≥2 observations');
    N += g.length;
  }
  // Each group has its own exact power of 2 as a scale when its variance is outside
  // [2^-400, 2^400]: a group that is much smaller or larger than the others left the range
  // while the others did not, and gave a wrong statistic (#1280). A group in the window keeps the
  // scale 1. `vars` are the variances of the scaled groups; the variance of group i is
  // vars[i] * scales[i]^2.
  const scales: number[] = [];
  const vars: number[] = [];
  let top = 0;
  for (const g of groups) {
    const plain = _variance(g, 1); // sample variance (ddof=1)
    const scale = scaleForVariance(plain, g);
    scales.push(scale);
    vars.push(scale === 1 ? plain : _variance(divideByScale(g, scale), 1));
    if (scale > top) top = scale;
  }
  // The pooled variance is read in the frame of the largest scale: a group below it has a weight
  // of 0 there, as it has in the exact sum.
  const pooledVars = vars.map((variance, i) => {
    const ratio = scales[i] / top;
    return variance * ratio * ratio;
  });
  let pooledNum = 0;
  let sumInv = 0;
  for (let i = 0; i < k; i++) {
    const df = groups[i].length - 1;
    pooledNum += df * pooledVars[i];
    sumInv += 1 / df;
  }
  const sp2 = pooledNum / (N - k);
  // The weighted deviations t = si²/sp² - 1 sum to zero. Adding them to each
  // -log1p(t) term leaves the statistic unchanged and avoids cancellation when
  // the input variances are almost equal.
  const lnTop = Math.log2(top);
  let numerator = 0;
  for (let i = 0; i < k; i++) {
    const t = (pooledVars[i] - sp2) / sp2;
    let term: number;
    if (Math.abs(t) < 1e-3) {
      term = t * t * (0.5 + t * (-1 / 3 + t * (1 / 4 + t * (-1 / 5 + t / 6))));
    } else if (t > -0.5) {
      term = t - Math.log1p(t);
    } else {
      const exponent = Math.log2(scales[i]) - lnTop;
      term = t + Math.log(sp2) - Math.log(vars[i]) - 2 * exponent * Math.LN2;
    }
    numerator += (groups[i].length - 1) * term;
  }
  const C = 1 + (sumInv - 1 / (N - k)) / (3 * (k - 1));
  const T = numerator / C;
  return { statistic: T, pValue: _chiSquaredPValue(T, k - 1), degreesOfFreedom: k - 1 };
}
