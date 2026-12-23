import { betaincClosedScalar, gammaincpScalar } from '@danielsimonjr/mathts-core/special';
import { erfcScalar } from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder, MAX_LOOP_ORDER } from '@danielsimonjr/mathts-core/internal';

/** Largest `n` that `binomialTest` accepts (`binomialTest(5e10 + 1e5, 1e11)` takes 7.1 s). */
export const MAX_BINOMIAL_TEST_N = 100_000_000_000;

// =============================================================================
// Type Definitions
// =============================================================================

/** 64-bit float */
type f64 = number;
export type { f64 };

/**
 * Result of `studentTTest` and `studentTTestPaired`: the t statistic, the p-value, and the
 * degrees of freedom.
 */
export interface TTestResult {
  statistic: f64;
  pValue: f64;
  degreesOfFreedom: f64;
}

/**
 * Result of `chiSquareTest` without bootstrap: the chi-squared statistic, the p-value,
 * and the degrees of freedom.
 */
export interface ChiSquareResult {
  statistic: f64;
  pValue: f64;
  degreesOfFreedom: f64;
}

/**
 * Result of `anova`: the F statistic, the p-value, and the between-group and within-group
 * degrees of freedom.
 */
export interface AnovaResult {
  fStatistic: f64;
  pValue: f64;
  dfBetween: f64;
  dfWithin: f64;
}

/** Result of a Kolmogorov-Smirnov test without bootstrap: the D statistic and the p-value. */
export interface KSTestResult {
  statistic: f64;
  pValue: f64;
}

/** Result of `mannWhitneyTest` without bootstrap: the U statistic and the p-value. */
export interface MannWhitneyResult {
  uStatistic: f64;
  pValue: f64;
}

/** Result of `shapiroWilkTest` without bootstrap: the W statistic and the p-value. */
export interface ShapiroWilkResult {
  statistic: f64;
  pValue: f64;
}

/**
 * Result of `principalComponentAnalysis`.
 *
 * `components` holds the principal directions (rows), `coeff` holds them as columns (MATLAB
 * convention), `explained` holds the fraction of total variance for each component, `scores`
 * holds the centered data projected onto the components, `latent` holds the covariance
 * eigenvalues, `tsquared` holds Hotelling's T² statistic per observation, and `mu` holds the
 * estimated variable means.
 */
export interface PCAResult {
  components: f64[][];
  coeff: f64[][];
  explained: f64[];
  scores: f64[][];
  latent: f64[];
  tsquared: f64[];
  mu: f64[];
}

// =============================================================================
// Bootstrap types (Slice 5.11)
// =============================================================================

/**
 * Options for bootstrap resampling.  When `bootstrap` is set, the test is run
 * on `bootstrap` independent permutations of the combined sample data, and the
 * results are aggregated into a `*BootstrapResult` object.
 *
 * @example
 * const r = await kolmogorovSmirnovTest(s1, s2, { bootstrap: 200, bootstrapSeed: 42 });
 * // r.pValueEmpirical  — fraction of permuted statistics ≥ base statistic
 */
export interface BootstrapOptions {
  /**
   * Number of permutation-resampled test runs to execute: a non-negative integer, at most
   * 10,000,000. Any other value (a float, a negative number, NaN, an infinity, a string, or a
   * count above the maximum) throws.
   * `0` or `undefined` = fall back to the ordinary (non-bootstrap) result.
   */
  bootstrap?: number;
  /**
   * Integer seed for the Mulberry32 PRNG so that permutations are
   * deterministic across runs.  When omitted Math.random() is used.
   */
  bootstrapSeed?: number;
}

/**
 * Options that request no bootstrap, so a test returns its plain result. The
 * hypothesis tests below are overloaded on this: without `bootstrap` the result
 * type is exact, and with it the result stays a union (`bootstrap: 0` falls back
 * to the plain result at run time).
 */
export type NoBootstrap = BootstrapOptions & { bootstrap?: undefined };

/** Result of `kolmogorovSmirnovTest` when the `bootstrap` option is set. */
export interface KSBootstrapResult {
  /** D statistic from the original (un-permuted) samples. */
  statistic: f64;
  /** Fraction of permuted statistics ≥ original statistic (two-tailed). */
  pValueEmpirical: f64;
  /** Raw permuted D statistics. */
  bootstrapStatistics: Float64Array;
  bootstrapMean: f64;
  bootstrapStd: f64;
}

/** Result of `mannWhitneyTest` when the `bootstrap` option is set. */
export interface MWBootstrapResult {
  /** U statistic from the original (un-permuted) samples. */
  uStatistic: f64;
  /** Fraction of permuted U statistics ≥ original U statistic. */
  pValueEmpirical: f64;
  /** Raw permuted U statistics. */
  bootstrapStatistics: Float64Array;
  bootstrapMean: f64;
  bootstrapStd: f64;
}

/** Result of `shapiroWilkTest` when the `bootstrap` option is set. */
export interface SWBootstrapResult {
  /** W statistic from the original (un-permuted) samples. */
  statistic: f64;
  /**
   * Fraction of permuted W statistics ≤ original W statistic.
   * (Small W indicates non-normality, so we count ≤.)
   */
  pValueEmpirical: f64;
  /** Raw permuted W statistics. */
  bootstrapStatistics: Float64Array;
  bootstrapMean: f64;
  bootstrapStd: f64;
}

/** Result of `chiSquareTest` when the `bootstrap` option is set. */
export interface ChiSquareBootstrapResult {
  /** chi² statistic from the original (un-permuted) samples. */
  statistic: f64;
  /** Fraction of permuted statistics ≥ original statistic. */
  pValueEmpirical: f64;
  /** Raw permuted chi² statistics. */
  bootstrapStatistics: Float64Array;
  bootstrapMean: f64;
  bootstrapStd: f64;
}

// =============================================================================
// Worker-dispatch threshold (Slice 3.10)
// =============================================================================

/**
 * Minimum sample / category count before routing the statistical computation
 * (post-sort reductions for KS/MW/SW; element-wise reduction for chiSquare)
 * through the ComputePool worker pool.
 */
export const HYPOTHESIS_THRESHOLD = 4096;

/**
 * Maximum number of multinomial draws that the `chiSquareTest` bootstrap makes: the bootstrap
 * count times the total observed count. The loop makes about 1.1e7 draws per second
 * (3e8 draws took 27 s), so 2e8 draws take about 18 s: the limit of `shared/limits.ts` is the order
 * that returns in about 20 s.
 */
export const CHI_BOOTSTRAP_MAX_DRAWS = 20 * MAX_LOOP_ORDER;

/**
 * Maximum bootstrap count times sample size for the resampling tests (#1154), set near 20 s of
 * work as for `chiSquareTest`. Rates measured with bun on the build machine under load:
 * KS with a custom CDF keeps the former cap. With the built-in normal CDF, the ranks cache
 * their CDF values and each draw is scored with a linear count scan.
 * `shapiroWilkTest` 63-218 ns, so 1e8 takes 6-22 s; `mannWhitneyTest` 16-68 ns per
 * pooled value per permutation, so 3e8 takes 5-20 s. The range is the load of the machine.
 */
export const KS_BOOTSTRAP_MAX_WORK = 10 * MAX_LOOP_ORDER;
export const KS_CUSTOM_BOOTSTRAP_MAX_WORK = 2 * MAX_LOOP_ORDER;
export const SW_BOOTSTRAP_MAX_WORK = 10 * MAX_LOOP_ORDER;
export const MW_BOOTSTRAP_MAX_WORK = 30 * MAX_LOOP_ORDER;

/**
 * Draw `n` indices with replacement from an ascending `sorted` array and return
 * the resample in ascending order, without sorting: tally the draws in a counts
 * array (the same rng stream as drawing values directly), then emit each value
 * as many times as it was drawn. O(n) and identical to sort-after-draw.
 */
export function _sortedResample(
  sorted: ArrayLike<number>,
  n: number,
  rng: () => number
): Float64Array {
  const counts = new Int32Array(n);
  for (let i = 0; i < n; i++) counts[Math.floor(rng() * n)]++;
  const out = new Float64Array(n);
  let o = 0;
  for (let i = 0; i < n; i++) {
    const c = counts[i];
    const v = sorted[i];
    for (let k = 0; k < c; k++) out[o++] = v;
  }
  return out;
}

/**
 * Fisher-Yates in-place shuffle of a Float64Array using a provided PRNG.
 */
export function _shuffle(arr: Float64Array, rng: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

/**
 * Aggregate an array of bootstrap statistics into summary fields.
 */
export function _bootstrapSummary(stats: Float64Array): {
  bootstrapMean: f64;
  bootstrapStd: f64;
} {
  const n = stats.length;
  if (n === 0) return { bootstrapMean: NaN, bootstrapStd: NaN };
  let sum = 0;
  for (let i = 0; i < n; i++) sum += stats[i];
  const mean = sum / n;
  let sq = 0;
  for (let i = 0; i < n; i++) sq += (stats[i] - mean) ** 2;
  const std = n > 1 ? Math.sqrt(sq / (n - 1)) : 0;
  return { bootstrapMean: mean, bootstrapStd: std };
}

/**
 * Validate the `bootstrap` option and return the number of resamples (0 when absent).
 * A float, a negative number, NaN, an infinity or a string would each reach `new Float64Array(B)`
 * or a loop bound and give a silent wrong size (#1154). The maximum is `MAX_LOOP_ORDER`, so the
 * result array (at most 10^7 doubles) needs no separate allocation check.
 *
 * @throws TypeError when `bootstrap` is neither a number nor undefined or null
 * @throws RangeError when `bootstrap` is not a non-negative integer, or is above the maximum
 */
export function _bootstrapCount(fn: string, opts?: BootstrapOptions): number {
  const B: unknown = opts?.bootstrap;
  if (B === undefined || B === null) return 0;
  if (typeof B !== 'number') {
    throw new TypeError(`${fn}: bootstrap must be a non-negative integer (got ${typeof B})`);
  }
  if (!(Number.isInteger(B) && B >= 0)) {
    throw new RangeError(`${fn}: bootstrap must be a non-negative integer (got ${B})`);
  }
  assertLoopOrder(fn, 'bootstrap', B);
  return B;
}

// =============================================================================
// Internal Helpers
// =============================================================================

/** Return the arithmetic mean of the sample. */
export function _mean(arr: f64[]): f64 {
  let sum = 0;
  for (let i = 0; i < arr.length; i++) sum += arr[i];
  return sum / arr.length;
}

/** Return the sample variance with the specified degrees of freedom correction. */
export function _variance(arr: f64[], ddof: number = 1): f64 {
  const m = _mean(arr);
  let sum = 0;
  for (let i = 0; i < arr.length; i++) sum += (arr[i] - m) ** 2;
  return sum / (arr.length - ddof);
}

/**
 * Two-tailed p-value from t-distribution using incomplete beta.
 */
export function _tPValue(t: f64, df: f64): f64 {
  const x = df / (df + t * t);
  const ib = betaincClosedScalar(x, df / 2, 0.5, (t * t) / (df + t * t));
  return ib;
}

/**
 * Standard normal CDF.
 */
export function _normalCDF(x: f64): f64 {
  return 0.5 * erfcScalar(-x / Math.SQRT2);
}

/**
 * Upper-tail p-value from chi-squared distribution.
 */
export function _chiSquaredPValue(x: f64, df: f64): f64 {
  return gammaincpScalar(df / 2, x / 2);
}

/**
 * Upper-tail p-value from F-distribution.
 */
export function _fPValue(f: f64, d1: f64, d2: f64): f64 {
  return betaincClosedScalar(d2 / (d1 * f + d2), d2 / 2, d1 / 2, (d1 * f) / (d1 * f + d2));
}

/**
 * Alternative hypothesis direction shared across hypothesis tests:
 * `'two-sided'` (default), `'less'`, or `'greater'`.
 */
export type TestAlternative = 'two-sided' | 'less' | 'greater';

/**
 * Validate that `opts` is either `undefined` or a plain object whose own enumerable keys
 * are all contained in `allowed`. Rejects primitives, arrays, `null`, and unknown keys with
 * a `TypeError` so invalid or misspelled options are never silently ignored.
 */
export function _assertAllowedOptionKeys(
  fn: string,
  opts: unknown,
  allowed: ReadonlySet<string>
): void {
  if (opts === undefined) return;
  if (
    typeof opts !== 'object' ||
    opts === null ||
    Array.isArray(opts) ||
    ArrayBuffer.isView(opts)
  ) {
    throw new TypeError(`${fn}: options must be a plain object`);
  }
  for (const key of Object.keys(opts)) {
    if (!allowed.has(key)) {
      throw new TypeError(
        `${fn}: unknown option ${JSON.stringify(key)}; allowed options: ${[...allowed].join(', ')}`
      );
    }
  }
}

/**
 * Validate `alternative` option, defaulting to `'two-sided'` when `undefined`.
 * Throws `TypeError` for non-string or unrecognized values.
 */
export function _assertAlternative(fn: string, alternative: unknown): TestAlternative {
  if (alternative === undefined) return 'two-sided';
  if (alternative === 'two-sided' || alternative === 'less' || alternative === 'greater') {
    return alternative;
  }
  throw new TypeError(
    `${fn}: alternative must be 'two-sided', 'less', or 'greater' (got ${JSON.stringify(alternative)})`
  );
}

/**
 * Exact normal survival/CDF p-value for a z-statistic under the given alternative,
 * computed directly via `erfcScalar` to preserve precision in the far tails.
 */
export function _zPValue(z: f64, alternative: TestAlternative = 'two-sided'): f64 {
  if (Number.isNaN(z)) return NaN;
  if (alternative === 'less') return 0.5 * erfcScalar(-z / Math.SQRT2);
  if (alternative === 'greater') return 0.5 * erfcScalar(z / Math.SQRT2);
  return Math.min(1, erfcScalar(Math.abs(z) / Math.SQRT2));
}

/**
 * Exact Student-t p-value for statistic `t` and degrees of freedom `df` under the given
 * alternative, computed directly via the regularized incomplete beta tail.
 */
export function _tPValueAlt(t: f64, df: f64, alternative: TestAlternative = 'two-sided'): f64 {
  if (Number.isNaN(t) || Number.isNaN(df) || !(df > 0)) return NaN;
  if (!Number.isFinite(t)) {
    if (alternative === 'two-sided') return 0;
    if (alternative === 'greater') return t > 0 ? 0 : 1;
    return t < 0 ? 0 : 1;
  }
  const twoSided = _tPValue(t, df);
  if (alternative === 'two-sided') return twoSided;
  const half = 0.5 * twoSided;
  if (alternative === 'greater') return t >= 0 ? half : 1 - half;
  return t <= 0 ? half : 1 - half;
}
