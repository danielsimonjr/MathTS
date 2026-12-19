import { mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { WASM_SORT_THRESHOLD } from '../../wasm/sort/wasm-bridge.js';
import { assertAllocSize, assertLoopOrder } from '../../shared/limits.js';
import { hasNaN, numberVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  type f64,
  type NoBootstrap,
  HYPOTHESIS_THRESHOLD,
  MW_BOOTSTRAP_MAX_WORK,
  _shuffle,
  _bootstrapSummary,
  _bootstrapCount,
  _normalCDF,
  type MannWhitneyResult,
  type BootstrapOptions,
  type MWBootstrapResult,
} from './shared.js';

// =============================================================================
// Mann-Whitney exact null distribution (Phase 4, Task 2b)
// =============================================================================

/**
 * Exact two-sided Mann-Whitney p-value for group sizes `n1`, `n2` and observed
 * `U = min(U1, U2)` (no ties). Matches `scipy.stats.mannwhitneyu(..., method='exact')`.
 *
 * The null distribution of U for sizes `m <= n` is the Gaussian binomial coefficient
 * `[m+n choose m]_q = prod_{i=1..m} (1 - q^(n+i)) / (1 - q^i)`, and the coefficient of `q^u`
 * counts the arrangements that give `U = u`. Only the coefficients `0..U` are needed, and each
 * step reads lower indices only, so the series is cut at `U` without error. Each step is a
 * multiplication by `1 - q^(n+i)` and a division by `1 - q^i`, in place. The cost is
 * `min(n1, n2) * (U + 1)`, so a sample of 5 against one of 100 needs about 1,250 steps.
 *
 * `U` is <= n1*n2/2 by construction (it is the min of the two complementary U statistics), so
 * `P(U1 <= U) <= 0.5 <= P(U1 >= U)` by the symmetry of the null distribution about n1*n2/2.
 * The two-sided p is therefore `2 * P(U1 <= U)`, capped at 1.
 */
function _mwExactPValue(n1: number, n2: number, U: number): f64 {
  const m = Math.min(n1, n2);
  const n = Math.max(n1, n2);
  const K = Math.floor(U);
  assertAllocSize('mannWhitneyTest', [K + 1]);
  const c = new Float64Array(K + 1);
  c[0] = 1;
  let total = 1; // C(n + m, m): the number of arrangements, built with the same loop
  for (let i = 1; i <= m; i++) {
    const L = n + i;
    for (let k = K; k >= L; k--) c[k] -= c[k - L];
    for (let k = i; k <= K; k++) c[k] += c[k - i];
    total = (total * L) / i;
  }
  let cumLe = 0;
  for (let k = 0; k <= K; k++) cumLe += c[k];
  return Math.min(1, (2 * cumLe) / total);
}

// =============================================================================
// mannWhitneyTest
// =============================================================================

/**
 * Mann-Whitney U test (Wilcoxon rank-sum test).
 *
 * Non-parametric test for whether two independent samples are drawn
 * from the same distribution. The two-sided p-value matches
 * `scipy.stats.mannwhitneyu(x, y)` with its defaults (`method='auto'`,
 * `use_continuity=True`): the exact null distribution when there are no ties and a
 * sample has at most 8 values, otherwise the normal approximation with the tie correction
 * of the standard deviation and the continuity correction. `uStatistic` is `min(U1, U2)`.
 *
 * Worker dispatch (Slice 3.10): When the combined sample has ≥ 4096 elements,
 * the sort stays on the main thread but the rank-sum for group 1 is computed
 * via a parallel dot-product `dot(ranks, groupIndicator)` on the pool.
 *
 * @param sample1 - First sample
 * @param sample2 - Second sample
 * @param opts    - Optional bootstrap settings
 * @returns Mann-Whitney test result
 *
 * @example
 * mannWhitneyTest([1, 2, 3], [4, 5, 6])
 * mannWhitneyTest(s1, s2, { bootstrap: 200, bootstrapSeed: 7 })
 */
export async function mannWhitneyTest(
  sample1: f64[],
  sample2: f64[],
  opts?: NoBootstrap
): Promise<MannWhitneyResult>;
export async function mannWhitneyTest(
  sample1: f64[],
  sample2: f64[],
  opts?: BootstrapOptions
): Promise<MannWhitneyResult | MWBootstrapResult>;
/** Implementation signature of the overloads above; the documented contract is on the first overload. */
export async function mannWhitneyTest(
  sample1: f64[],
  sample2: f64[],
  opts?: BootstrapOptions
): Promise<MannWhitneyResult | MWBootstrapResult> {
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
    // Use WASM argsort on the value vector, then reorder.
    const vals = new Float64Array(nTotal);
    for (let k = 0; k < nTotal; k++) vals[k] = combined[k].value;
    const { argsortF64Dispatch } = await import('../../wasm/sort/wasm-bridge.js');
    const idx = argsortF64Dispatch(vals);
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
    // --- Sequential fallback -------------------------------------------------
    R1 = 0;
    for (let k = 0; k < nTotal; k++) {
      if (combined[k].group === 1) R1 += ranksArr[k];
    }
  }

  const U1 = R1 - (n1 * (n1 + 1)) / 2;
  const U2 = n1 * n2 - U1;
  const U = Math.min(U1, U2);

  // p-value, with the method choice of `scipy.stats.mannwhitneyu(method='auto')`: the exact
  // null distribution when there are no ties and a sample has at most 8 values, otherwise the
  // normal approximation with the tie correction of sigma and the continuity correction.
  let pValue: f64;
  if (!hasTies && Math.min(n1, n2) <= 8) {
    pValue = _mwExactPValue(n1, n2, U);
  } else {
    const sigma = Math.sqrt(((n1 * n2) / 12) * (nTotal + 1 - tieSum / (nTotal * (nTotal - 1))));
    // Every value tied gives sigma = 0 and no evidence against the null.
    if (!(sigma > 0)) {
      pValue = 1;
    } else {
      const z = ((n1 * n2) / 2 - U - 0.5) / sigma;
      pValue = Math.min(1, 2 * _normalCDF(-z)); // two-tailed
    }
  }

  const baseResult: MannWhitneyResult = { uStatistic: U, pValue };

  // --- Bootstrap path (Slice 5.11) ------------------------------------------
  if (B === 0) return baseResult;

  // Each permutation shuffles the pooled ranks, so the work is B * (n1 + n2) (#1154).
  assertLoopOrder('mannWhitneyTest', 'bootstrap * pooled size', B * nTotal, MW_BOOTSTRAP_MAX_WORK);

  const rng = opts?.bootstrapSeed !== undefined ? _makeMulberry32(opts.bootstrapSeed) : Math.random;

  /**
   * Mann-Whitney U for one permutation. the pooled values are already sorted and
   * `ranksArr` holds the tie-averaged rank of each pooled position, so shuffling
   * a copy of the ranks (same rng draws as shuffling the values) and summing the
   * first `n1` gives group 1's rank sum in O(n) with no re-sort.
   */
  const rankPerm = new Float64Array(nTotal);
  function _mwUFromPermutation(): f64 {
    rankPerm.set(ranksArr);
    _shuffle(rankPerm, rng);
    let r1 = 0;
    for (let k = 0; k < n1; k++) r1 += rankPerm[k];
    const u1 = r1 - (n1 * (n1 + 1)) / 2;
    const u2 = n1 * n2 - u1;
    return Math.min(u1, u2);
  }

  const bootstrapStats = new Float64Array(B);
  for (let idx = 0; idx < B; idx++) {
    bootstrapStats[idx] = _mwUFromPermutation();
  }

  let countGe = 0;
  for (let i2 = 0; i2 < B; i2++) {
    if (bootstrapStats[i2] >= U) countGe++;
  }
  const pValueEmpirical = countGe / B;
  const { bootstrapMean, bootstrapStd } = _bootstrapSummary(bootstrapStats);

  return {
    uStatistic: U,
    pValueEmpirical,
    bootstrapStatistics: bootstrapStats,
    bootstrapMean,
    bootstrapStd,
  } satisfies MWBootstrapResult;
}
