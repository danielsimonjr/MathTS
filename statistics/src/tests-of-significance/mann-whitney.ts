import { mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { WASM_SORT_THRESHOLD, acceleration } from '../api-bindings/acceleration.js';
import { assertAllocSize, hasNaN, numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertLoopOrder } from '@danielsimonjr/mathts-core/internal';
import {
  type f64,
  type NoBootstrap,
  type TestAlternative,
  HYPOTHESIS_THRESHOLD,
  MW_BOOTSTRAP_MAX_WORK,
  _shuffle,
  _bootstrapSummary,
  _bootstrapCount,
  _normalCDF,
  _assertAllowedOptionKeys,
  _assertAlternative,
  _zPValue,
  type MannWhitneyResult,
  type BootstrapOptions,
  type MWBootstrapResult,
} from './shared.js';

/** Method for computing the Mann-Whitney U p-value. */
export type MannWhitneyMethod = 'auto' | 'exact' | 'asymptotic';

/**
 * Options for `mannWhitneyTest`, extending bootstrap resampling options with
 * SciPy `mannwhitneyu` controls (`alternative`, `method`, `useContinuity`).
 */
export interface MannWhitneyOptions extends BootstrapOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
  /** P-value method: `'auto'` (default), `'exact'`, or `'asymptotic'`. */
  method?: MannWhitneyMethod;
  /** Apply 0.5 continuity correction in the asymptotic approximation (default `true`). */
  useContinuity?: boolean;
}

const MW_ALLOWED_KEYS = new Set([
  'bootstrap',
  'bootstrapSeed',
  'alternative',
  'method',
  'useContinuity',
]);

// =============================================================================
// Mann-Whitney exact null distribution (Phase 4, Task 2b)
// =============================================================================

/**
 * Exact lower-tail CDF `P(U1 <= k)` of the Mann-Whitney U null distribution for group sizes
 * `n1`, `n2` (no ties). Uses the Gaussian binomial series `[n1+n2 choose n1]_q` truncated at
 * `min(k, n1*n2 - k - 1)` by symmetry so it allocates at most `floor(n1*n2/2) + 1` entries.
 */
function _mwExactCdf(n1: number, n2: number, kRaw: number): f64 {
  const maxU = n1 * n2;
  const k = Math.floor(kRaw);
  if (k < 0) return 0;
  if (k >= maxU) return 1;
  // Use symmetry P(U1 <= k) = 1 - P(U1 <= maxU - k - 1) when k > maxU / 2.
  if (k > maxU / 2) {
    return Math.max(0, Math.min(1, 1 - _mwExactCdf(n1, n2, maxU - k - 1)));
  }
  const m = Math.min(n1, n2);
  const n = Math.max(n1, n2);
  assertAllocSize('mannWhitneyTest', [k + 1]);
  const c = new Float64Array(k + 1);
  c[0] = 1;
  let total = 1;
  for (let i = 1; i <= m; i++) {
    const L = n + i;
    for (let j = k; j >= L; j--) c[j] -= c[j - L];
    for (let j = i; j <= k; j++) c[j] += c[j - i];
    total = (total * L) / i;
  }
  let cumLe = 0;
  for (let j = 0; j <= k; j++) cumLe += c[j];
  return Math.max(0, Math.min(1, cumLe / total));
}

/**
 * Exact Mann-Whitney p-value matching `scipy.stats.mannwhitneyu(..., method='exact')`
 * for all three alternatives (`'two-sided'`, `'less'`, `'greater'`).
 */
function _mwExactPValue(
  n1: number,
  n2: number,
  u1: number,
  u2: number,
  alternative: TestAlternative
): f64 {
  // SciPy uses sf(U) where U = U1 ('greater'), U2 ('less'), max(U1, U2) ('two-sided'),
  // and by symmetry sf(u) = P(U1 >= u) = P(U1 <= n1*n2 - u) = cdf(n1*n2 - u).
  if (alternative === 'greater') {
    return _mwExactCdf(n1, n2, Math.floor(u2));
  }
  if (alternative === 'less') {
    return _mwExactCdf(n1, n2, Math.floor(u1));
  }
  return Math.min(1, 2 * _mwExactCdf(n1, n2, Math.floor(Math.min(u1, u2))));
}

// =============================================================================
// mannWhitneyTest
// =============================================================================

/**
 * Mann-Whitney U test (Wilcoxon rank-sum test).
 *
 * Non-parametric test for whether two independent samples are drawn
 * from the same distribution. Matches `scipy.stats.mannwhitneyu(x, y)` with
 * support for `alternative` (`'two-sided'`, `'less'`, `'greater'`), `method`
 * (`'auto'`, `'exact'`, `'asymptotic'`), and `useContinuity` (default `true`).
 * For the default `'two-sided'` alternative, `uStatistic` is `min(U1, U2)`
 * (preserving backwards compatibility); for one-sided alternatives, `uStatistic` is `U1`.
 *
 * Worker dispatch (Slice 3.10): When the combined sample has ≥ 4096 elements,
 * the sort stays on the main thread but the rank-sum for group 1 is computed
 * via a parallel dot-product `dot(ranks, groupIndicator)` on the pool.
 *
 * @param sample1 - First sample
 * @param sample2 - Second sample
 * @param opts    - Optional test and bootstrap settings
 * @returns Mann-Whitney test result
 *
 * @example
 * mannWhitneyTest([1, 2, 3], [4, 5, 6])
 * mannWhitneyTest([1, 2, 3], [4, 5, 6], { alternative: 'less', method: 'exact' })
 * mannWhitneyTest(s1, s2, { bootstrap: 200, bootstrapSeed: 7 })
 */
export async function mannWhitneyTest(
  sample1: f64[],
  sample2: f64[],
  opts?: MannWhitneyOptions & NoBootstrap
): Promise<MannWhitneyResult>;
export async function mannWhitneyTest(
  sample1: f64[],
  sample2: f64[],
  opts?: MannWhitneyOptions
): Promise<MannWhitneyResult | MWBootstrapResult>;
/** Implementation signature of the overloads above; the documented contract is on the first overload. */
export async function mannWhitneyTest(
  sample1: f64[],
  sample2: f64[],
  opts?: MannWhitneyOptions
): Promise<MannWhitneyResult | MWBootstrapResult> {
  _assertAllowedOptionKeys('mannWhitneyTest', opts, MW_ALLOWED_KEYS);
  const alternative = _assertAlternative('mannWhitneyTest', opts?.alternative);
  const methodRaw: unknown = opts?.method;
  let method: MannWhitneyMethod = 'auto';
  if (methodRaw !== undefined) {
    if (methodRaw !== 'auto' && methodRaw !== 'exact' && methodRaw !== 'asymptotic') {
      throw new TypeError(
        `mannWhitneyTest: method must be 'auto', 'exact', or 'asymptotic' (got ${JSON.stringify(methodRaw)})`
      );
    }
    method = methodRaw;
  }
  const useContinuityRaw: unknown = opts?.useContinuity;
  let useContinuity = true;
  if (useContinuityRaw !== undefined) {
    if (typeof useContinuityRaw !== 'boolean') {
      throw new TypeError(
        `mannWhitneyTest: useContinuity must be a boolean (got ${typeof useContinuityRaw})`
      );
    }
    useContinuity = useContinuityRaw;
  }

  const B = _bootstrapCount('mannWhitneyTest', opts);
  sample1 = numberVector('mannWhitneyTest', sample1);
  sample2 = numberVector('mannWhitneyTest', sample2);
  if (sample1.length < 1 || sample2.length < 1) {
    throw new Error('mannWhitneyTest: both samples must be non-empty');
  }

  const n1 = sample1.length;
  const n2 = sample2.length;
  const nTotal = n1 + n2;

  // SciPy `nan_policy='propagate'`: NaN has no rank, and the tie scan below cannot pass it.
  if (hasNaN(sample1) || hasNaN(sample2)) {
    if (B === 0) return { uStatistic: NaN, pValue: NaN };
    return {
      uStatistic: NaN,
      pValueEmpirical: NaN,
      bootstrapStatistics: new Float64Array(B).fill(NaN),
      bootstrapMean: NaN,
      bootstrapStd: NaN,
    } satisfies MWBootstrapResult;
  }

  // Combine and rank via argsortF64Dispatch above WASM_SORT_THRESHOLD; argsort
  // has no wasmPolicyAllows band (`functions/src/wasm/policy.ts`) so JS runs.
  const combined: { value: f64; group: number }[] = [];
  for (const v of sample1) combined.push({ value: v, group: 1 });
  for (const v of sample2) combined.push({ value: v, group: 2 });

  if (nTotal >= WASM_SORT_THRESHOLD) {
    const vals = new Float64Array(nTotal);
    for (let k = 0; k < nTotal; k++) vals[k] = combined[k].value;
    const idx = acceleration.argsort(vals);
    const sortedCombined: { value: f64; group: number }[] = new Array(nTotal);
    for (let k = 0; k < nTotal; k++) sortedCombined[k] = combined[idx[k]];
    combined.length = 0;
    for (let k = 0; k < nTotal; k++) combined.push(sortedCombined[k]);
  } else {
    combined.sort((a, b) => a.value - b.value);
  }

  // Assign ranks with tie handling
  const ranksArr = new Float64Array(nTotal);
  let hasTies = false;
  let tieSum = 0; // sum over tie groups of (t^3 - t), the tie term of the normal approximation
  let i = 0;
  while (i < nTotal) {
    let j = i + 1;
    while (j < nTotal && combined[j].value === combined[i].value) j++;
    const t = j - i;
    if (t > 1) {
      hasTies = true;
      tieSum += t * t * t - t;
    }
    const avgRank = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) ranksArr[k] = avgRank;
    i = j;
  }

  let R1: f64;

  // --- Worker-dispatch path: parallel dot of ranks × group-1 indicator ------
  if (nTotal >= HYPOTHESIS_THRESHOLD && computePool.shouldParallelize(nTotal, 'mannWhitneyTest')) {
    const indicator = new Float64Array(nTotal);
    for (let k = 0; k < nTotal; k++) indicator[k] = combined[k].group === 1 ? 1 : 0;
    const dotResult = await computePool.dot(ranksArr, indicator);
    R1 = dotResult.result;
  } else {
    R1 = 0;
    for (let k = 0; k < nTotal; k++) {
      if (combined[k].group === 1) R1 += ranksArr[k];
    }
  }

  const U1 = R1 - (n1 * (n1 + 1)) / 2;
  const U2 = n1 * n2 - U1;
  const U = alternative === 'two-sided' ? Math.min(U1, U2) : U1;

  const useExact = method === 'exact' || (method === 'auto' && !hasTies && Math.min(n1, n2) <= 8);

  let pValue: f64;
  if (useExact) {
    pValue = _mwExactPValue(n1, n2, U1, U2, alternative);
  } else {
    const sigma = Math.sqrt(((n1 * n2) / 12) * (nTotal + 1 - tieSum / (nTotal * (nTotal - 1))));
    // Every value tied gives sigma = 0 and no evidence against the null.
    if (!(sigma > 0)) {
      pValue = 1;
    } else {
      const mu = (n1 * n2) / 2;
      const c = useContinuity ? 0.5 : 0;
      if (alternative === 'two-sided') {
        const z = (mu - Math.min(U1, U2) - c) / sigma;
        pValue = Math.min(1, 2 * _normalCDF(-z));
      } else if (alternative === 'greater') {
        const z = (U1 - mu - c) / sigma;
        pValue = _zPValue(z, 'greater');
      } else {
        const z = (U1 - mu + c) / sigma;
        pValue = _zPValue(z, 'less');
      }
    }
  }

  const baseResult: MannWhitneyResult = { uStatistic: U, pValue };

  // --- Bootstrap path (Slice 5.11) ------------------------------------------
  if (B === 0) return baseResult;

  // Each permutation shuffles the pooled ranks, so the work is B * (n1 + n2) (#1154).
  assertLoopOrder('mannWhitneyTest', 'bootstrap * pooled size', B * nTotal, MW_BOOTSTRAP_MAX_WORK);

  const rng = opts?.bootstrapSeed !== undefined ? _makeMulberry32(opts.bootstrapSeed) : Math.random;

  const rankPerm = new Float64Array(nTotal);
  function _mwUFromPermutation(): f64 {
    rankPerm.set(ranksArr);
    _shuffle(rankPerm, rng);
    let r1 = 0;
    for (let k = 0; k < n1; k++) r1 += rankPerm[k];
    const u1 = r1 - (n1 * (n1 + 1)) / 2;
    const u2 = n1 * n2 - u1;
    return alternative === 'two-sided' ? Math.min(u1, u2) : u1;
  }

  const bootstrapStats = new Float64Array(B);
  for (let idx = 0; idx < B; idx++) {
    bootstrapStats[idx] = _mwUFromPermutation();
  }

  let countExtreme = 0;
  for (let i2 = 0; i2 < B; i2++) {
    if (alternative === 'less') {
      if (bootstrapStats[i2] <= U) countExtreme++;
    } else {
      if (bootstrapStats[i2] >= U) countExtreme++;
    }
  }
  const pValueEmpirical = countExtreme / B;
  const { bootstrapMean, bootstrapStd } = _bootstrapSummary(bootstrapStats);

  return {
    uStatistic: U,
    pValueEmpirical,
    bootstrapStatistics: bootstrapStats,
    bootstrapMean,
    bootstrapStd,
  } satisfies MWBootstrapResult;
}
