import { mathTyped } from '@danielsimonjr/mathts-core';
import { chooseScalar } from '@danielsimonjr/mathts-core/special';
import { hasNaN, numberVector, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { type f64, type KSTestResult } from './shared.js';

// =============================================================================
// kolmogorovSmirnov2Test — two-sample KS (Wave 1, GC-stats completeness)
// =============================================================================

/**
 * Survival function of the limiting Kolmogorov distribution (`kstwobign` in
 * scipy): Q(x) = 2 Σ_{k=1}^∞ (-1)^(k-1) e^(-2 k² x²), clamped to [0, 1]. This is
 * the large-sample asymptotic used for the two-sample KS p-value.
 */
function _kstwobignSf(x: f64): f64 {
  if (x <= 0) return 1;
  let sum = 0;
  for (let k = 1; k <= 100; k++) {
    const term = 2 * (k % 2 === 1 ? 1 : -1) * Math.exp(-2 * k * k * x * x);
    sum += term;
    if (Math.abs(term) < 1e-15) break;
  }
  return Math.max(0, Math.min(1, sum));
}

/**
 * Exact two-sample KS p-value (Kim & Jennrich 1970 lattice-path method,
 * matching `scipy.stats.ks_2samp(..., method='exact')`): count the paths from
 * (0,0) to (n1,n2) — each step advancing one sample's empirical CDF by one
 * observation — whose max deviation |i/n1 - j/n2| never reaches `D`. The
 * p-value is `1 - (paths staying strictly inside the D-band) / C(n1+n2, n1)`.
 * A small epsilon guards the floating-point boundary comparison so a path
 * that reaches exactly `D` counts as "outside" (as extreme as observed).
 */
function _ks2ExactPValue(n1: number, n2: number, D: f64): f64 {
  const eps = 1e-9;
  const dp: Float64Array[] = Array.from({ length: n1 + 1 }, () => new Float64Array(n2 + 1));
  dp[0][0] = 1;
  for (let i = 0; i <= n1; i++) {
    for (let j = 0; j <= n2; j++) {
      if (i === 0 && j === 0) continue;
      const dev = Math.abs(i / n1 - j / n2);
      if (dev >= D - eps) continue; // leave at 0 — outside the band
      let v = 0;
      if (i > 0) v += dp[i - 1][j];
      if (j > 0) v += dp[i][j - 1];
      dp[i][j] = v;
    }
  }
  const total = chooseScalar(n1 + n2, n1);
  const inside = dp[n1][n2];
  return Math.max(0, Math.min(1, 1 - inside / total));
}

/** Options for {@link kolmogorovSmirnov2Test}. */
export interface KS2Options {
  /**
   * `'auto'` (default): exact lattice-path p-value when n₁·n₂ ≤ 10000, else
   * the asymptotic approximation. Matches SciPy `ks_2samp` `method='auto'`.
   * `'exact'`: always the lattice-path p-value (Kim & Jennrich).
   * `'asymp'`: large-sample `kstwobign` survival only.
   */
  method?: 'auto' | 'exact' | 'asymp';
}

/**
 * Two-sample Kolmogorov–Smirnov test: are two samples drawn from the same
 * continuous distribution? The statistic is the maximum gap between the two
 * empirical CDFs, D = maxₓ |F₁(x) − F₂(x)|. By default the p-value is the
 * SciPy `method='auto'` p-value: the exact lattice-path count when
 * n₁·n₂ ≤ 10000, otherwise the large-sample `kstwobign` survival
 * Q(√(n₁n₂/(n₁+n₂))·D). Pass `{ method: 'asymp' }` for the asymptotic
 * p-value only, or `{ method: 'exact' }` to force the lattice path.
 * Distinct from the one-sample {@link kolmogorovSmirnovTest}, which compares
 * one sample to a CDF *function*.
 *
 * @param sample1 - first sample (non-empty)
 * @param sample2 - second sample (non-empty)
 * @param opts    - `{ method: 'auto' | 'exact' | 'asymp' }` (default `auto`, SciPy-aligned)
 * @returns `{ statistic: D, pValue }`
 *
 * @example
 * kolmogorovSmirnov2Test([0.1, 0.4, 0.6], [0.3, 0.5, 0.9]) // { statistic, pValue } (auto)
 * kolmogorovSmirnov2Test(a, b, { method: 'asymp' }) // kstwobign only
 */
export const kolmogorovSmirnov2Test = /* @__PURE__ */ mathTyped('kolmogorovSmirnov2Test', {
  'any, any': ksTwoSamples,
  'any, any, any': ksTwoSamples,
}) as typeof ksTwoSamples;

function ksTwoSamples(
  first: ScientificVector,
  second: ScientificVector,
  opts?: KS2Options
): KSTestResult {
  // The merge walk needs two flat lists of numbers: an element that is not a number (a nested
  // row of `[[4, 1], [1, 3]]`) compares false with everything, and the walk never advanced.
  const sample1 = numberVector('kolmogorovSmirnov2Test', first);
  const sample2 = numberVector('kolmogorovSmirnov2Test', second);
  const n1 = sample1.length;
  const n2 = sample2.length;
  if (n1 < 1 || n2 < 1) {
    throw new Error('kolmogorovSmirnov2Test: both samples must be non-empty');
  }
  // NaN has no order, so the merge walk below never passes it.
  if (hasNaN(sample1) || hasNaN(sample2)) return { statistic: NaN, pValue: NaN };
  const a = sample1.slice().sort((x, y) => x - y);
  const b = sample2.slice().sort((x, y) => x - y);

  // Merge-walk the two sorted samples, advancing past all ties at each distinct
  // value so the empirical-CDF comparison is evaluated only at step points.
  let i = 0;
  let j = 0;
  let d = 0;
  // Each pass advances i or j (x is a[i] or b[j]), so the walk ends after at most n1 + n2
  // passes. The bound states it: a pass that advances neither would repeat forever.
  for (let pass = 0; i < n1 && j < n2; pass++) {
    if (pass >= n1 + n2) {
      throw new Error('kolmogorovSmirnov2Test: the samples could not be ordered');
    }
    const x = Math.min(a[i], b[j]);
    while (i < n1 && a[i] <= x) i++;
    while (j < n2 && b[j] <= x) j++;
    d = Math.max(d, Math.abs(i / n1 - j / n2));
  }

  const method = opts?.method ?? 'auto';
  const useExact = method === 'exact' || (method === 'auto' && n1 * n2 <= 10000);
  if (useExact) {
    return { statistic: d, pValue: _ks2ExactPValue(n1, n2, d) };
  }

  // 'asymp', or 'auto' once n₁·n₂ exceeds SciPy's exact-method cutoff.
  const en = Math.sqrt((n1 * n2) / (n1 + n2));
  return { statistic: d, pValue: _kstwobignSf(en * d) };
}
