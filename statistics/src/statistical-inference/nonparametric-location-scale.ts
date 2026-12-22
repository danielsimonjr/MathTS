/**
 * Nonparametric location, scale, k-sample, and ordered-trend tests (#1686 STAT-5):
 *
 * - {@link alexandergovern}: Alexander–Govern heteroscedastic k-sample test (`scipy.stats.alexandergovern`)
 * - {@link ansari}: Ansari–Bradley two-sample scale test (`scipy.stats.ansari`)
 * - {@link brunnermunzel}: Brunner–Munzel nonparametric stochastic-equality test (`scipy.stats.brunnermunzel`)
 * - {@link bwsTest}: Baumgartner–Weiss–Schindler two-sample test (`scipy.stats.bws_test`)
 * - {@link conoverTest}: Conover squared-ranks variance test (`Mathematica: ConoverTest`)
 * - {@link fligner}: Fligner–Killeen variance-homogeneity test (`scipy.stats.fligner`)
 * - {@link moodScaleTest}: Mood two-sample scale test (`scipy.stats.mood`)
 * - {@link pageTrendTest}: Page's L ordered-trend test (`scipy.stats.page_trend_test`)
 * - {@link ranksums}: Wilcoxon rank-sum normal-approximation test (`scipy.stats.ranksums`)
 * - {@link siegelTukeyTest}: Siegel–Tukey two-sample scale test (`Mathematica: SiegelTukeyTest`)
 */
import { mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { rankdata } from '@danielsimonjr/mathts-statistics/kernels';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { chiSquaredSF, normalQuantile } from '../distribution-functions/cdf-quantile.js';
import {
  _assertAllowedOptionKeys,
  _assertAlternative,
  _mean,
  _shuffle,
  _tPValueAlt,
  _variance,
  _zPValue,
  type TestAlternative,
} from '../tests-of-significance/shared.js';

type Vec = readonly number[] | Float64Array;

/** Basic statistic + p-value result shape. */
export interface StatPValueResult {
  statistic: number;
  pValue: number;
}

// =============================================================================
// 1. alexandergovern (scipy.stats.alexandergovern)
// =============================================================================

/**
 * Alexander–Govern test for equality of `k >= 2` group means under heterogeneity of
 * variance (`scipy.stats.alexandergovern`).
 *
 * Transforms each group's t-deviation from the inverse-variance-weighted grand mean into
 * a normal deviate via Hill's normalizing approximation; the sum of squares follows χ²(k-1).
 *
 * @param samples - At least 2 sample arrays (each with length >= 2)
 * @returns `{ statistic, pValue }`
 */
export function alexandergovern(...samples: (Vec | VectorMatrix)[]): StatPValueResult {
  if (samples.length < 2) {
    throw new RangeError('alexandergovern: need at least 2 samples');
  }
  const groups = samples.map((s) => numberVector('alexandergovern', s));
  for (const g of groups) {
    if (g.length < 2) {
      throw new RangeError('alexandergovern: each sample must have at least 2 observations');
    }
    if (hasNaN(g)) return { statistic: NaN, pValue: NaN };
  }

  const k = groups.length;
  const means = new Float64Array(k);
  const seSq = new Float64Array(k);
  const weights = new Float64Array(k);
  let weightSum = 0;

  for (let i = 0; i < k; i++) {
    const g = groups[i];
    const m = _mean(g);
    const v = _variance(g, 1);
    if (!(v > 0)) return { statistic: NaN, pValue: NaN };
    means[i] = m;
    seSq[i] = v / g.length;
    weights[i] = 1 / seSq[i];
    weightSum += weights[i];
  }

  let xPlus = 0;
  for (let i = 0; i < k; i++) xPlus += (weights[i] / weightSum) * means[i];

  let stat = 0;
  for (let i = 0; i < k; i++) {
    const v = groups[i].length - 1;
    const t = (means[i] - xPlus) / Math.sqrt(seSq[i]);
    const a = v - 0.5;
    const b = 48 * a * a;
    const c = Math.sqrt(a * Math.log1p((t * t) / v));
    const z =
      c +
      (c * c * c + 3 * c) / b -
      (4 * Math.pow(c, 7) + 33 * Math.pow(c, 5) + 240 * c * c * c + 855 * c) /
        (10 * b * b + 8 * b * Math.pow(c, 4) + 1000 * b);
    stat += z * z;
  }

  return { statistic: stat, pValue: chiSquaredSF(stat, k - 1) };
}

// =============================================================================
// 2. ansari (scipy.stats.ansari)
// =============================================================================

/** Options for {@link ansari}. */
export interface AnsariOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
  /** P-value method: `'auto'` (default), `'exact'`, or `'asymptotic'`. */
  method?: 'auto' | 'exact' | 'asymptotic';
}

const ANSARI_ALLOWED_KEYS = new Set(['alternative', 'method']);

/**
 * Exact Ansari–Bradley CDF `P(AB <= ab)` and SF `P(AB >= ab)` for sample sizes `n`, `m`
 * (no ties) via subset-sum DP over the folded rank multiset `1, 2, ..., floor((N+1)/2), ..., 1`.
 */
function _ansariExactCdfSf(ab: number, n: number, m: number): { cdf: number; sf: number } {
  const N = n + m;
  const ranks = new Int32Array(N);
  for (let i = 0; i < N; i++) {
    ranks[i] = Math.min(i + 1, N - i);
  }
  const sortedDesc = Array.from(ranks).sort((a, b) => b - a);
  let maxSum = 0;
  for (let i = 0; i < n; i++) maxSum += sortedDesc[i];

  // dp[k][s] = number of subsets of size k summing to s
  const stride = maxSum + 1;
  const dp = new Float64Array((n + 1) * stride);
  dp[0] = 1;
  let curMaxK = 0;
  let curMaxS = 0;

  for (let idx = 0; idx < N; idx++) {
    const r = ranks[idx];
    const nextK = Math.min(n, curMaxK + 1);
    const nextS = Math.min(maxSum, curMaxS + r);
    for (let k = nextK; k >= 1; k--) {
      const rowCur = k * stride;
      const rowPrev = (k - 1) * stride;
      for (let s = nextS; s >= r; s--) {
        dp[rowCur + s] += dp[rowPrev + (s - r)];
      }
    }
    curMaxK = nextK;
    curMaxS = nextS;
  }

  const base = n * stride;
  let total = 0;
  let le = 0;
  let ge = 0;
  const floorAb = Math.floor(ab + 1e-12);
  const ceilAb = Math.ceil(ab - 1e-12);
  for (let s = 0; s <= maxSum; s++) {
    const c = dp[base + s];
    if (c === 0) continue;
    total += c;
    if (s <= floorAb) le += c;
    if (s >= ceilAb) ge += c;
  }
  return { cdf: Math.min(1, le / total), sf: Math.min(1, ge / total) };
}

/**
 * Ansari–Bradley nonparametric test for equality of scale parameters of two independent
 * samples (`scipy.stats.ansari`).
 */
export function ansari(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: AnsariOptions
): StatPValueResult {
  _assertAllowedOptionKeys('ansari', opts, ANSARI_ALLOWED_KEYS);
  const alternative = _assertAlternative('ansari', opts?.alternative);
  const methodRaw: unknown = opts?.method;
  let method: 'auto' | 'exact' | 'asymptotic' = 'auto';
  if (methodRaw !== undefined) {
    if (methodRaw !== 'auto' && methodRaw !== 'exact' && methodRaw !== 'asymptotic') {
      throw new TypeError(
        `ansari: method must be 'auto', 'exact', or 'asymptotic' (got ${JSON.stringify(methodRaw)})`
      );
    }
    method = methodRaw;
  }

  const xa = numberVector('ansari', x);
  const ya = numberVector('ansari', y);
  const n = xa.length;
  const m = ya.length;
  if (n < 1 || m < 1) throw new RangeError('ansari: both samples must be non-empty');
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  const N = n + m;
  const combined = [...xa, ...ya];
  const rFwd = rankdata(combined);
  const rRev = rankdata(combined.map((v) => -v));
  const symrank = new Float64Array(N);
  let ab = 0;
  let sumSq = 0;
  for (let i = 0; i < N; i++) {
    const sr = Math.min(rFwd[i], rRev[i]);
    symrank[i] = sr;
    sumSq += sr * sr;
    if (i < n) ab += sr;
  }
  const hasTies = new Set(combined).size < N;

  const useExact = method === 'exact' || (method === 'auto' && N < 55 && !hasTies);
  if (useExact) {
    const { cdf, sf } = _ansariExactCdfSf(ab, n, m);
    let pValue: number;
    if (alternative === 'greater') pValue = cdf;
    else if (alternative === 'less') pValue = sf;
    else pValue = Math.min(1, 2 * Math.min(cdf, sf));
    return { statistic: ab, pValue };
  }

  const mnAB = N % 2 === 1 ? (n * (N + 1) * (N + 1)) / (4 * N) : (n * (N + 2)) / 4;
  let varAB: number;
  if (hasTies) {
    varAB =
      N % 2 === 1
        ? (m * n * (16 * N * sumSq - Math.pow(N + 1, 4))) / (16 * N * N * (N - 1))
        : (m * n * (16 * sumSq - N * (N + 2) * (N + 2))) / (16 * N * (N - 1));
  } else {
    varAB =
      N % 2 === 1
        ? (n * m * (N + 1) * (3 + N * N)) / (48 * N * N)
        : (m * n * (N + 2) * (N - 2)) / (48 * (N - 1));
  }
  if (!(varAB > 0)) return { statistic: ab, pValue: 1 };
  // Small AB indicates larger dispersion for x (opposite sign to scale ratio).
  const z = (mnAB - ab) / Math.sqrt(varAB);
  return { statistic: ab, pValue: _zPValue(z, alternative) };
}

// =============================================================================
// 3. brunnermunzel (scipy.stats.brunnermunzel)
// =============================================================================

/** Options for {@link brunnermunzel}. */
export interface BrunnerMunzelOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
  /** Reference distribution: `'t'` (default, Satterthwaite df) or `'normal'`. */
  distribution?: 't' | 'normal';
}

const BM_ALLOWED_KEYS = new Set(['alternative', 'distribution']);

/**
 * Brunner–Munzel test on two independent samples (`scipy.stats.brunnermunzel`).
 * Nonparametric test of stochastic equality `P(X < Y) + 0.5 P(X = Y) = 0.5` that does
 * not assume equal shapes or variances.
 */
export function brunnermunzel(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: BrunnerMunzelOptions
): StatPValueResult {
  _assertAllowedOptionKeys('brunnermunzel', opts, BM_ALLOWED_KEYS);
  const alternative = _assertAlternative('brunnermunzel', opts?.alternative);
  const distRaw: unknown = opts?.distribution;
  let distribution: 't' | 'normal' = 't';
  if (distRaw !== undefined) {
    if (distRaw !== 't' && distRaw !== 'normal') {
      throw new TypeError(
        `brunnermunzel: distribution must be 't' or 'normal' (got ${JSON.stringify(distRaw)})`
      );
    }
    distribution = distRaw;
  }

  const xa = numberVector('brunnermunzel', x);
  const ya = numberVector('brunnermunzel', y);
  const nx = xa.length;
  const ny = ya.length;
  if (nx < 2 || ny < 2) {
    throw new RangeError('brunnermunzel: both samples must have at least 2 observations');
  }
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  const rankc = rankdata([...xa, ...ya]);
  const rankcx = rankc.slice(0, nx);
  const rankcy = rankc.slice(nx);
  const rankx = rankdata(xa);
  const ranky = rankdata(ya);

  const mcx = _mean(rankcx);
  const mcy = _mean(rankcy);
  const mx = _mean(rankx);
  const my = _mean(ranky);

  let sx = 0;
  for (let i = 0; i < nx; i++) {
    const d = rankcx[i] - rankx[i] - mcx + mx;
    sx += d * d;
  }
  sx /= nx - 1;

  let sy = 0;
  for (let i = 0; i < ny; i++) {
    const d = rankcy[i] - ranky[i] - mcy + my;
    sy += d * d;
  }
  sy /= ny - 1;

  const denom = (nx + ny) * Math.sqrt(nx * sx + ny * sy);
  const wbfn = (nx * ny * (mcy - mcx)) / denom;

  let pValue: number;
  if (distribution === 'normal') {
    // SciPy evaluates _get_pvalue(-wbfn, normal, alternative)
    pValue = _zPValue(-wbfn, alternative);
  } else {
    const num = (nx * sx + ny * sy) ** 2;
    const den = (nx * sx) ** 2 / (nx - 1) + (ny * sy) ** 2 / (ny - 1);
    const df = num / den;
    pValue = _tPValueAlt(-wbfn, df, alternative);
  }
  return { statistic: wbfn, pValue };
}

// =============================================================================
// 4. bwsTest (scipy.stats.bws_test)
// =============================================================================

/** Options for {@link bwsTest}. */
export interface BwsTestOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
  /** Number of Monte Carlo permutations (default `9999`). */
  resamples?: number;
  /** Deterministic PRNG seed. */
  seed?: number;
}

const BWS_ALLOWED_KEYS = new Set(['alternative', 'resamples', 'seed']);

function _bwsStatFromRanks(
  ranksX: Float64Array,
  ranksY: Float64Array,
  alternative: TestAlternative
): number {
  const n = ranksX.length;
  const m = ranksY.length;
  const N = n + m;
  ranksX.sort();
  ranksY.sort();

  let bx = 0;
  for (let idx = 0; idx < n; idx++) {
    const i = idx + 1;
    const num = ranksX[idx] - (N / n) * i;
    const numTerm = alternative === 'two-sided' ? num * num : num * Math.abs(num);
    const den = (i / (n + 1)) * (1 - i / (n + 1)) * ((m * N) / n);
    bx += numTerm / den;
  }
  bx /= n;

  let by = 0;
  for (let idx = 0; idx < m; idx++) {
    const j = idx + 1;
    const num = ranksY[idx] - (N / m) * j;
    const numTerm = alternative === 'two-sided' ? num * num : num * Math.abs(num);
    const den = (j / (m + 1)) * (1 - j / (m + 1)) * ((n * N) / m);
    by += numTerm / den;
  }
  by /= m;

  return alternative === 'two-sided' ? 0.5 * (bx + by) : 0.5 * (bx - by);
}

/**
 * Baumgartner–Weiss–Schindler (BWS) two-sample nonparametric test (`scipy.stats.bws_test`).
 *
 * Uses rank-weighted squared deviations between empirical CDFs and computes the exact
 * (when `C(n + m, n) <= resamples`) or Monte Carlo permutation p-value.
 */
export function bwsTest(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: BwsTestOptions
): StatPValueResult {
  _assertAllowedOptionKeys('bwsTest', opts, BWS_ALLOWED_KEYS);
  const alternative = _assertAlternative('bwsTest', opts?.alternative);
  const B = opts?.resamples ?? 9999;
  if (typeof B !== 'number' || !Number.isInteger(B) || B < 1) {
    throw new RangeError('bwsTest: resamples must be a positive integer');
  }
  const rng = opts?.seed !== undefined ? _makeMulberry32(opts.seed) : Math.random;

  const xa = numberVector('bwsTest', x);
  const ya = numberVector('bwsTest', y);
  const n = xa.length;
  const m = ya.length;
  if (n < 1 || m < 1) throw new RangeError('bwsTest: both samples must be non-empty');
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  const N = n + m;
  const ranksAll = Float64Array.from(rankdata([...xa, ...ya]));
  const obsRx = Float64Array.from(ranksAll.subarray(0, n));
  const obsRy = Float64Array.from(ranksAll.subarray(n));
  const obsStat = _bwsStatFromRanks(obsRx, obsRy, alternative);

  // Check if exact enumeration of C(N, n) combinations is small enough (<= B and <= 20000).
  let nCombs = 1;
  const kMin = Math.min(n, m);
  for (let i = 1; i <= kMin; i++) {
    nCombs = (nCombs * (N - kMin + i)) / i;
    if (nCombs > Math.min(B, 20000)) break;
  }

  const tol = 1e-12 * Math.max(1, Math.abs(obsStat));
  const isExtreme = (val: number): boolean =>
    alternative === 'less' ? val <= obsStat + tol : val >= obsStat - tol;

  if (nCombs <= Math.min(B, 20000)) {
    // Exact permutation over all C(N, n) subsets of ranksAll.
    const chosen = new Uint8Array(N);
    const rxBuf = new Float64Array(n);
    const ryBuf = new Float64Array(m);
    let total = 0;
    let extreme = 0;
    const comb = (start: number, picked: number): void => {
      if (picked === n) {
        let ix = 0;
        let iy = 0;
        for (let idx = 0; idx < N; idx++) {
          if (chosen[idx] === 1) rxBuf[ix++] = ranksAll[idx];
          else ryBuf[iy++] = ranksAll[idx];
        }
        const stat = _bwsStatFromRanks(rxBuf, ryBuf, alternative);
        total++;
        if (isExtreme(stat)) extreme++;
        return;
      }
      const limit = N - (n - picked);
      for (let i = start; i <= limit; i++) {
        chosen[i] = 1;
        comb(i + 1, picked + 1);
        chosen[i] = 0;
      }
    };
    comb(0, 0);
    return { statistic: obsStat, pValue: extreme / total };
  }

  // Monte Carlo permutation
  const perm = Float64Array.from(ranksAll);
  const rxBuf = new Float64Array(n);
  const ryBuf = new Float64Array(m);
  let extreme = 1;
  for (let b = 0; b < B; b++) {
    _shuffle(perm, rng);
    rxBuf.set(perm.subarray(0, n));
    ryBuf.set(perm.subarray(n));
    if (isExtreme(_bwsStatFromRanks(rxBuf, ryBuf, alternative))) extreme++;
  }
  return { statistic: obsStat, pValue: extreme / (B + 1) };
}

// =============================================================================
// 5. conoverTest (Mathematica: ConoverTest)
// =============================================================================

/** Result of {@link conoverTest}. */
export interface ConoverTestResult {
  statistic: number;
  pValue: number;
  degreesOfFreedom: number;
}

/**
 * Conover squared-ranks nonparametric test for equality of variances across `k >= 2` groups
 * (Mathematica `ConoverTest`; Conover 1999, Section 4.2).
 *
 * Centers each group by its sample mean, ranks the pooled absolute deviations `|x_ij - mean_i|`,
 * and forms the chi-square statistic on the group sums of squared ranks (`df = k - 1`).
 */
export function conoverTest(groupsInput: NativeMatrixInput<readonly Vec[]>): ConoverTestResult {
  const rawGroups = nativeMatrixRows(groupsInput);
  const groups = rawGroups.map((g) => numberVector('conoverTest', g));
  const k = groups.length;
  if (k < 2) throw new RangeError('conoverTest: need at least 2 groups');
  let N = 0;
  for (const g of groups) {
    if (g.length < 2) {
      throw new RangeError('conoverTest: each group must have at least 2 observations');
    }
    if (hasNaN(g)) return { statistic: NaN, pValue: NaN, degreesOfFreedom: k - 1 };
    N += g.length;
  }

  const devs: number[] = [];
  for (const g of groups) {
    const m = _mean(g);
    for (const v of g) devs.push(Math.abs(v - m));
  }
  const ranks = rankdata(devs);
  let sumR2 = 0;
  let sumR4 = 0;
  for (let i = 0; i < N; i++) {
    const r2 = ranks[i] * ranks[i];
    sumR2 += r2;
    sumR4 += r2 * r2;
  }
  const sBar = sumR2 / N;
  const d2 = (sumR4 - N * sBar * sBar) / (N - 1);
  if (!(d2 > 0)) return { statistic: 0, pValue: 1, degreesOfFreedom: k - 1 };

  let sumSiSqOverNi = 0;
  let off = 0;
  for (const g of groups) {
    let si = 0;
    for (let j = 0; j < g.length; j++) {
      const r = ranks[off + j];
      si += r * r;
    }
    sumSiSqOverNi += (si * si) / g.length;
    off += g.length;
  }

  const T = (sumSiSqOverNi - N * sBar * sBar) / d2;
  const df = k - 1;
  return { statistic: T, pValue: chiSquaredSF(T, df), degreesOfFreedom: df };
}

// =============================================================================
// 6. fligner (scipy.stats.fligner)
// =============================================================================

/** Options for {@link fligner}. */
export interface FlignerOptions {
  /** Group centering measure: `'median'` (default), `'mean'`, or `'trimmed'`. */
  center?: 'median' | 'mean' | 'trimmed';
  /** Tail proportion cut when `center === 'trimmed'` (default `0.05`). */
  proportiontocut?: number;
}

const FLIGNER_ALLOWED_KEYS = new Set(['center', 'proportiontocut']);

function _medianOf(arr: readonly number[]): number {
  const s = arr.slice().sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 === 1 ? s[m] : 0.5 * (s[m - 1] + s[m]);
}

function _trimmedMeanOf(arr: readonly number[], prop: number): number {
  const s = arr.slice().sort((a, b) => a - b);
  const cut = Math.floor(s.length * prop);
  const slice = s.slice(cut, s.length - cut);
  return _mean(slice.length > 0 ? slice : s);
}

/**
 * Fligner–Killeen nonparametric test for homogeneity of variances across `k >= 2` groups
 * (`scipy.stats.fligner`).
 */
export function fligner(
  groupsInput: NativeMatrixInput<readonly Vec[]>,
  opts?: FlignerOptions
): StatPValueResult {
  _assertAllowedOptionKeys('fligner', opts, FLIGNER_ALLOWED_KEYS);
  const centerRaw: unknown = opts?.center;
  let center: 'median' | 'mean' | 'trimmed' = 'median';
  if (centerRaw !== undefined) {
    if (centerRaw !== 'median' && centerRaw !== 'mean' && centerRaw !== 'trimmed') {
      throw new TypeError(
        `fligner: center must be 'median', 'mean', or 'trimmed' (got ${JSON.stringify(centerRaw)})`
      );
    }
    center = centerRaw;
  }
  const propRaw: unknown = opts?.proportiontocut;
  let prop = 0.05;
  if (propRaw !== undefined) {
    if (typeof propRaw !== 'number' || !(propRaw >= 0 && propRaw < 0.5)) {
      throw new RangeError('fligner: proportiontocut must be in [0, 0.5)');
    }
    prop = propRaw;
  }

  const groups = nativeMatrixRows(groupsInput).map((g) => numberVector('fligner', g));
  const k = groups.length;
  if (k < 2) throw new RangeError('fligner: must provide at least two samples');
  let N = 0;
  for (const g of groups) {
    if (g.length < 1) return { statistic: NaN, pValue: NaN };
    if (hasNaN(g)) return { statistic: NaN, pValue: NaN };
    N += g.length;
  }

  const devs: number[] = [];
  for (const g of groups) {
    const c =
      center === 'median' ? _medianOf(g) : center === 'mean' ? _mean(g) : _trimmedMeanOf(g, prop);
    for (const v of g) devs.push(Math.abs(v - c));
  }
  const ranks = rankdata(devs);
  const aScores = new Array<number>(N);
  for (let i = 0; i < N; i++) {
    aScores[i] = normalQuantile(ranks[i] / (2 * (N + 1)) + 0.5);
  }
  const aBar = _mean(aScores);
  const v2 = _variance(aScores, 1);
  if (!(v2 > 0)) return { statistic: 0, pValue: 1 };

  let num = 0;
  let off = 0;
  for (const g of groups) {
    let s = 0;
    for (let i = 0; i < g.length; i++) s += aScores[off + i];
    const aiBar = s / g.length;
    num += g.length * (aiBar - aBar) * (aiBar - aBar);
    off += g.length;
  }
  const stat = num / v2;
  return { statistic: stat, pValue: chiSquaredSF(stat, k - 1) };
}

// =============================================================================
// 7. moodScaleTest (scipy.stats.mood)
// =============================================================================

/** Options for {@link moodScaleTest}. */
export interface MoodScaleTestOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

const MOOD_ALLOWED_KEYS = new Set(['alternative']);

/**
 * Mood's two-sample nonparametric test for equal scale parameters (`scipy.stats.mood`).
 *
 * Uses exact squared-rank normal standardization (with Mielke's exact tie-corrected
 * scores and variance when ties are present). Distinct from {@link moodMedianTest}.
 */
export function moodScaleTest(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: MoodScaleTestOptions
): StatPValueResult {
  _assertAllowedOptionKeys('moodScaleTest', opts, MOOD_ALLOWED_KEYS);
  const alternative = _assertAlternative('moodScaleTest', opts?.alternative);

  const xa = numberVector('moodScaleTest', x);
  const ya = numberVector('moodScaleTest', y);
  const m = xa.length;
  const n = ya.length;
  const N = m + n;
  if (m === 0 || n === 0 || N < 3) return { statistic: NaN, pValue: NaN };
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  const combined = [...xa, ...ya];
  const hasTies = new Set(combined).size < N;
  const e0 = (m * (N * N - 1)) / 12;
  let z: number;

  if (!hasTies) {
    const r = rankdata(combined);
    const c = (N + 1) / 2;
    let M = 0;
    for (let i = 0; i < m; i++) {
      const d = r[i] - c;
      M += d * d;
    }
    const varM = (m * n * (N + 1) * (N + 2) * (N - 2)) / 180;
    z = (M - e0) / Math.sqrt(varM);
  } else {
    // Mielke (1967) tie-adjusted Mood squared-rank statistic matching SciPy `_mood_statistic_with_ties`.
    const tagged: { val: number; isX: boolean }[] = [];
    for (const v of xa) tagged.push({ val: v, isX: true });
    for (const v of ya) tagged.push({ val: v, isX: false });
    tagged.sort((a, b) => a.val - b.val);

    const sumI2 = (k: number): number => (k * (k + 1) * (2 * k + 1)) / 6;
    const sumI = (k: number): number => (k * (k + 1)) / 2;
    const c = (N + 1) / 2;

    let tieCorrSum = 0;
    let T = 0;
    let idx = 0;
    while (idx < N) {
      let end = idx + 1;
      while (end < N && tagged[end].val === tagged[idx].val) end++;
      const t = end - idx;
      const sPrev = idx;
      const sCur = end;
      let aCount = 0;
      for (let k = idx; k < end; k++) if (tagged[k].isX) aCount++;

      const sqSum = sumI2(sCur) - sumI2(sPrev);
      const linSum = sumI(sCur) - sumI(sPrev);
      const phi = (sqSum - 2 * c * linSum + t * c * c) / t;
      T += aCount * phi;

      const dS = N - sCur - sPrev;
      tieCorrSum += t * (t * t - 1) * (t * t - 4 + 15 * dS * dS);
      idx = end;
    }
    const varM =
      (m * n * (N + 1) * (N * N - 4)) / 180 - ((m * n) / (180 * N * (N - 1))) * tieCorrSum;
    z = varM > 0 ? (T - e0) / Math.sqrt(varM) : NaN;
  }

  return { statistic: z, pValue: _zPValue(z, alternative) };
}

// =============================================================================
// 8. pageTrendTest (scipy.stats.page_trend_test)
// =============================================================================

/** Options for {@link pageTrendTest}. */
export interface PageTrendTestOptions {
  /** Whether input rows are already ranked (default `false`). */
  ranked?: boolean;
  /** Predicted column rank order (permutation of `1..k`; default `[1, 2, ..., k]`). */
  predictedRanks?: readonly number[];
  /** P-value method: `'auto'` (default), `'exact'`, or `'asymptotic'`. */
  method?: 'auto' | 'exact' | 'asymptotic';
}

/** Result of {@link pageTrendTest}. */
export interface PageTrendTestResult {
  statistic: number;
  pValue: number;
  method: 'exact' | 'asymptotic';
}

const PAGE_ALLOWED_KEYS = new Set(['ranked', 'predictedRanks', 'method']);

/** Exact single-row distribution of `sum_{j=1..k} j * pi(j)` over all `k!` permutations. */
function _pageRowDist(k: number): { minL: number; probs: Float64Array } {
  const minL = (k * (k + 1) * (k + 2)) / 6;
  const maxL = (k * (k + 1) * (2 * k + 1)) / 6;
  const counts = new Float64Array(maxL - minL + 1);
  const perm = Array.from({ length: k }, (_, i) => i + 1);
  let total = 0;

  // Heap's algorithm for all k! permutations (k <= 8 => <= 40,320 permutations).
  const stack = new Int32Array(k);
  const record = (): void => {
    let s = 0;
    for (let j = 0; j < k; j++) s += (j + 1) * perm[j];
    counts[s - minL] += 1;
    total += 1;
  };
  record();
  let i = 0;
  while (i < k) {
    if (stack[i] < i) {
      const swapIdx = i % 2 === 0 ? 0 : stack[i];
      const tmp = perm[swapIdx];
      perm[swapIdx] = perm[i];
      perm[i] = tmp;
      record();
      stack[i]++;
      i = 0;
    } else {
      stack[i] = 0;
      i++;
    }
  }
  for (let idx = 0; idx < counts.length; idx++) counts[idx] /= total;
  return { minL, probs: counts };
}

/** Exact upper-tail p-value P(L >= L_obs) for `m` blocks and `k` treatments via convolution. */
function _pageExactP(L: number, m: number, k: number): number {
  const { minL, probs: base } = _pageRowDist(k);
  const width = base.length - 1;
  let dist = Float64Array.from(base);
  for (let r = 1; r < m; r++) {
    const next = new Float64Array(dist.length + width);
    for (let i = 0; i < dist.length; i++) {
      const di = dist[i];
      if (di === 0) continue;
      for (let j = 0; j <= width; j++) {
        next[i + j] += di * base[j];
      }
    }
    dist = next;
  }
  const minTotal = m * minL;
  const startIdx = Math.max(0, Math.ceil(L - 1e-12) - minTotal);
  let p = 0;
  for (let i = startIdx; i < dist.length; i++) p += dist[i];
  return Math.max(0, Math.min(1, p));
}

/**
 * Page's L test for ordered alternatives across `k >= 3` treatments in `m >= 2` blocks
 * (`scipy.stats.page_trend_test`).
 */
export function pageTrendTest(
  dataInput: NativeMatrixInput<readonly (readonly number[])[]>,
  opts?: PageTrendTestOptions
): PageTrendTestResult {
  _assertAllowedOptionKeys('pageTrendTest', opts, PAGE_ALLOWED_KEYS);
  const rankedRaw: unknown = opts?.ranked;
  let ranked = false;
  if (rankedRaw !== undefined) {
    if (typeof rankedRaw !== 'boolean') {
      throw new TypeError('pageTrendTest: ranked must be a boolean');
    }
    ranked = rankedRaw;
  }
  const methodRaw: unknown = opts?.method;
  let reqMethod: 'auto' | 'exact' | 'asymptotic' = 'auto';
  if (methodRaw !== undefined) {
    if (methodRaw !== 'auto' && methodRaw !== 'exact' && methodRaw !== 'asymptotic') {
      throw new TypeError(
        `pageTrendTest: method must be 'auto', 'exact', or 'asymptotic' (got ${JSON.stringify(methodRaw)})`
      );
    }
    reqMethod = methodRaw;
  }

  const data = nativeMatrixRows(dataInput);
  const m = data.length;
  if (m < 2 || data[0].length < 3 || data.some((r) => r.length !== data[0].length)) {
    throw new RangeError(
      'pageTrendTest: data must be a rectangular matrix with >= 2 rows and >= 3 columns'
    );
  }
  const k = data[0].length;
  for (const row of data) {
    if (hasNaN(row)) {
      throw new RangeError('pageTrendTest: data contains NaNs, which cannot be ranked');
    }
  }

  let predictedRanks: number[];
  if (opts?.predictedRanks !== undefined) {
    predictedRanks = [...opts.predictedRanks];
    const seen = new Set(predictedRanks);
    if (
      predictedRanks.length !== k ||
      seen.size !== k ||
      predictedRanks.some((v) => !Number.isInteger(v) || v < 1 || v > k)
    ) {
      throw new RangeError(
        `pageTrendTest: predictedRanks must be a permutation of integers 1..${k}`
      );
    }
  } else {
    predictedRanks = Array.from({ length: k }, (_, i) => i + 1);
  }

  const ranks: number[][] = ranked
    ? data.map((row) => {
        for (const v of row) {
          if (v < 1 || v > k) {
            throw new RangeError('pageTrendTest: ranked data must contain ranks in [1, k]');
          }
        }
        return row.slice();
      })
    : data.map((row) => rankdata(row));

  let L = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < k; j++) {
      L += predictedRanks[j] * ranks[i][j];
    }
  }

  let method: 'exact' | 'asymptotic';
  if (reqMethod === 'auto') {
    method = k > 8 || (m > 12 && k > 3) || m > 20 ? 'asymptotic' : 'exact';
  } else {
    if (reqMethod === 'exact' && k > 8) {
      throw new RangeError('pageTrendTest: exact method supports at most 8 treatments (columns)');
    }
    method = reqMethod;
  }

  let pValue: number;
  if (method === 'exact') {
    pValue = _pageExactP(L, m, k);
  } else {
    const e0 = (m * k * (k + 1) * (k + 1)) / 4;
    const v0 = (m * k * k * (k + 1) * (k * k - 1)) / 144;
    const z = (L - e0) / Math.sqrt(v0);
    pValue = _zPValue(z, 'greater');
  }

  return { statistic: L, pValue, method };
}

// =============================================================================
// 9. ranksums (scipy.stats.ranksums)
// =============================================================================

/** Options for {@link ranksums}. */
export interface RanksumsOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

const RANKSUMS_ALLOWED_KEYS = new Set(['alternative']);

/**
 * Wilcoxon rank-sum test for two independent samples (`scipy.stats.ranksums`).
 *
 * Computes the plain normal-approximation z-statistic without tie or continuity
 * corrections: `z = (R1 - n1*(n1 + n2 + 1)/2) / sqrt(n1*n2*(n1 + n2 + 1)/12)`.
 */
export function ranksums(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: RanksumsOptions
): StatPValueResult {
  _assertAllowedOptionKeys('ranksums', opts, RANKSUMS_ALLOWED_KEYS);
  const alternative = _assertAlternative('ranksums', opts?.alternative);

  const xa = numberVector('ranksums', x);
  const ya = numberVector('ranksums', y);
  const n1 = xa.length;
  const n2 = ya.length;
  if (n1 < 1 || n2 < 1) throw new RangeError('ranksums: both samples must be non-empty');
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  const ranks = rankdata([...xa, ...ya]);
  let s = 0;
  for (let i = 0; i < n1; i++) s += ranks[i];
  const expected = (n1 * (n1 + n2 + 1)) / 2;
  const z = (s - expected) / Math.sqrt((n1 * n2 * (n1 + n2 + 1)) / 12);
  return { statistic: z, pValue: _zPValue(z, alternative) };
}

// =============================================================================
// 10. siegelTukeyTest (Mathematica: SiegelTukeyTest)
// =============================================================================

/** Options for {@link siegelTukeyTest}. */
export interface SiegelTukeyOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
  /** Shift each sample by its median before ranking so location differences do not confound scale (default `false`). */
  adjustMedian?: boolean;
  /** Apply 0.5 continuity correction in the normal approximation (default `true`). */
  useContinuity?: boolean;
}

const ST_ALLOWED_KEYS = new Set(['alternative', 'adjustMedian', 'useContinuity']);

/**
 * Assign Siegel–Tukey alternating extreme weights `1, 4, 5, 8, 9, ...` from the bottom
 * and `2, 3, 6, 7, ...` from the top (dropping the middle element when `N` is odd).
 */
function _siegelTukeyWeights(N: number): Float64Array {
  const weights = new Float64Array(N);
  const m = N % 2 === 1 ? N - 1 : N;
  let lo = 0;
  let hi = N - 1;
  let rank = 1;
  let fromLow = true;
  while (rank <= m) {
    if (fromLow) {
      weights[lo++] = rank++;
      if (rank <= m && hi >= lo) weights[hi--] = rank++;
    } else {
      weights[hi--] = rank++;
      if (rank <= m && lo <= hi) weights[lo++] = rank++;
    }
    fromLow = !fromLow;
  }
  return weights;
}

/**
 * Siegel–Tukey nonparametric test for differences in scale between two independent samples
 * (Mathematica `SiegelTukeyTest`).
 *
 * Assigns alternating extreme ranks (tie-averaged) and computes the rank-sum / Mann–Whitney
 * normal approximation with tie correction (small `R1` corresponds to larger dispersion in `x`).
 */
export function siegelTukeyTest(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: SiegelTukeyOptions
): StatPValueResult {
  _assertAllowedOptionKeys('siegelTukeyTest', opts, ST_ALLOWED_KEYS);
  const alternative = _assertAlternative('siegelTukeyTest', opts?.alternative);
  const adjustRaw: unknown = opts?.adjustMedian;
  let adjustMedian = false;
  if (adjustRaw !== undefined) {
    if (typeof adjustRaw !== 'boolean') {
      throw new TypeError('siegelTukeyTest: adjustMedian must be a boolean');
    }
    adjustMedian = adjustRaw;
  }
  const contRaw: unknown = opts?.useContinuity;
  let useContinuity = true;
  if (contRaw !== undefined) {
    if (typeof contRaw !== 'boolean') {
      throw new TypeError('siegelTukeyTest: useContinuity must be a boolean');
    }
    useContinuity = contRaw;
  }

  let xa = numberVector('siegelTukeyTest', x);
  let ya = numberVector('siegelTukeyTest', y);
  const n1 = xa.length;
  const n2 = ya.length;
  if (n1 < 2 || n2 < 2) {
    throw new RangeError('siegelTukeyTest: both samples must have at least 2 observations');
  }
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  if (adjustMedian) {
    const mx = _medianOf(xa);
    const my = _medianOf(ya);
    xa = xa.map((v) => v - mx);
    ya = ya.map((v) => v - my);
  }

  const N = n1 + n2;
  const combined: { val: number; group: 1 | 2 }[] = [];
  for (const v of xa) combined.push({ val: v, group: 1 });
  for (const v of ya) combined.push({ val: v, group: 2 });
  combined.sort((a, b) => a.val - b.val);

  const rawWeights = _siegelTukeyWeights(N);
  // If N is odd, drop the middle element (weight 0) from both counts and ranking.
  const effRanks = new Float64Array(N);
  let i = 0;
  let effN = 0;
  let effN1 = 0;
  let effN2 = 0;
  let tieSum = 0;
  while (i < N) {
    let j = i + 1;
    while (j < N && combined[j].val === combined[i].val) j++;
    let wSum = 0;
    let wCount = 0;
    for (let k = i; k < j; k++) {
      if (rawWeights[k] > 0) {
        wSum += rawWeights[k];
        wCount++;
      }
    }
    const avgW = wCount > 0 ? wSum / wCount : 0;
    if (wCount > 1) tieSum += wCount * wCount * wCount - wCount;
    for (let k = i; k < j; k++) {
      if (rawWeights[k] > 0) {
        effRanks[k] = avgW;
        effN++;
        if (combined[k].group === 1) effN1++;
        else effN2++;
      }
    }
    i = j;
  }

  let R1 = 0;
  for (let k = 0; k < N; k++) {
    if (combined[k].group === 1 && rawWeights[k] > 0) R1 += effRanks[k];
  }

  const U1 = R1 - (effN1 * (effN1 + 1)) / 2;
  const mu = (effN1 * effN2) / 2;
  const sigma = Math.sqrt(
    ((effN1 * effN2) / 12) * (effN + 1 - tieSum / (effN * Math.max(1, effN - 1)))
  );
  if (!(sigma > 0)) return { statistic: R1, pValue: 1 };

  const c = useContinuity ? 0.5 : 0;
  // Small R1 (small U1) means x is more dispersed than y (scale_x > scale_y).
  let pValue: number;
  if (alternative === 'two-sided') {
    const z = (Math.abs(U1 - mu) - c) / sigma;
    pValue = _zPValue(Math.max(0, z), 'two-sided');
  } else if (alternative === 'greater') {
    const z = (mu - U1 - c) / sigma;
    pValue = _zPValue(z, 'greater');
  } else {
    const z = (U1 - mu - c) / sigma;
    pValue = _zPValue(z, 'greater');
  }

  return { statistic: R1, pValue };
}
