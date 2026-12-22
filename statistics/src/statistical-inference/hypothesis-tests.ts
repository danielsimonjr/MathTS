import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
/**
 * Additional hypothesis tests (Wave B / bridge C9).
 *
 * Each reuses existing machinery — `variance` (typed), `skewness`/`kurtosis`
 * (Wave A descriptive stats), and the standalone distribution CDFs — rather than
 * re-deriving statistics or tail probabilities. Results follow the existing
 * `{ statistic, pValue, … }` shape used in `typed/hypothesis-tests/`.
 */
import { mathTyped, divideByScale, scaleForVariance } from '@danielsimonjr/mathts-core';
import {
  assertNumberScalar,
  hasNaN,
  numberVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { mean as _mean, variance as _variance } from '@danielsimonjr/mathts-arithmetic/internal';
import { skewness, kurtosis, rankdata } from '@danielsimonjr/mathts-statistics/kernels';
import { chiSquaredSF, fCDF, fSF } from '../distribution-functions/cdf-quantile.js';
import { normalCDF as _normalCDF, normalPDF as _normalPDF } from '../api-bindings/densities.js';
import { lgamma as _lgamma } from '../probability-laws/error-beta-gamma.js';
import { assertLoopOrder } from '@danielsimonjr/mathts-core/internal';

type Vec = readonly number[] | Float64Array;
const sampleVar = (x: number[]): number => _variance(x) as number; // default: unbiased (n−1)
const mean = (x: number[]): number => _mean(x) as number;
const normalCDF = (z: number): number => _normalCDF(z) as number;
const normalPDF = (z: number): number => _normalPDF(z) as number;
const lgamma = (n: number): number => _lgamma(n) as number;

/** Composite Simpson quadrature (synchronous) — the package `romberg`/`gaussQuad`
 *  are async parallel-first, unusable for the nested synchronous integration below. */
function simpson(f: (x: number) => number, a: number, b: number, n = 512): number {
  const m = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / m;
  let s = f(a) + f(b);
  for (let i = 1; i < m; i++) s += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
  return (s * h) / 3;
}
/** Σ(t³−t) over tie groups — the tie-correction term shared by rank tests. */
function tieTerm(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  let term = 0;
  for (let i = 0; i < sorted.length;) {
    let j = i + 1; // `NaN === NaN` is false: start past `i` so the scan always advances
    while (j < sorted.length && sorted[j] === sorted[i]) j++;
    const t = j - i;
    term += t * t * t - t;
    i = j;
  }
  return term;
}

/**
 * Result of `fTest`: the F statistic, the two-sided p-value, and the degrees of freedom
 * `df1 = n1 - 1` and `df2 = n2 - 1`.
 */
export interface FTestResult {
  statistic: number;
  pValue: number;
  df1: number;
  df2: number;
}

/**
 * Two-sample F-test for equality of variances. `F = s²₁ / s²₂` on sample
 * variances; two-sided p-value `2·min(F_cdf, 1−F_cdf)`.
 */
export function fTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix): FTestResult {
  const a = numberVector('fTest', x);
  const b = numberVector('fTest', y);
  if (a.length < 2 || b.length < 2)
    throw new Error('fTest: each sample needs at least 2 observations');
  const df1 = a.length - 1;
  const df2 = b.length - 1;
  let va = sampleVar(a);
  let vb = sampleVar(b);
  // Each variance has its own exact power of 2 as a scale: the smaller sample can underflow while
  // the larger one is of order 1, and a variance that underflowed to 0 gave a wrong error (#1280).
  // F = (va' / vb') * (sa / sb)^2, and the two multiplications keep the intermediate in range.
  const sa = scaleForVariance(va, a);
  const sb = scaleForVariance(vb, b);
  if (sa !== 1) va = sampleVar(divideByScale(a, sa));
  if (sb !== 1) vb = sampleVar(divideByScale(b, sb));
  if (vb === 0) throw new Error('fTest: denominator sample has zero variance');
  const ratio = sa / sb;
  const statistic = (va / vb) * ratio * ratio;
  const lower = fCDF(statistic, df1, df2);
  const upper = fSF(statistic, df1, df2);
  const pValue = Math.min(1, 2 * Math.min(lower, upper));
  return { statistic, pValue, df1, df2 };
}

/**
 * Result of `jarqueBera`: the JB statistic, its p-value, and the sample skewness and
 * excess kurtosis.
 */
export interface JarqueBeraResult {
  statistic: number;
  pValue: number;
  skewness: number;
  kurtosis: number;
}

/**
 * Jarque–Bera test of normality from sample skewness `S` and excess kurtosis `K`:
 * `JB = n/6·(S² + K²/4)`, asymptotically χ²(2). Bridges descriptive stats ↔ tests.
 */
export function jarqueBera(x: Vec | VectorMatrix): JarqueBeraResult {
  const a = numberVector('jarqueBera', x);
  const n = a.length;
  if (n < 2) throw new Error('jarqueBera: need at least 2 observations');
  const s = skewness(a); // population (SciPy bias=true); throws on constant input
  const k = kurtosis(a); // excess
  const statistic = (n / 6) * (s * s + (k * k) / 4);
  const pValue = chiSquaredSF(statistic, 2);
  return { statistic, pValue, skewness: s, kurtosis: k };
}

/**
 * Result of `kruskalWallis`: the tie-corrected H statistic, its p-value, and the degrees
 * of freedom.
 */
export interface KruskalResult {
  statistic: number;
  pValue: number;
  df: number;
}

/**
 * Kruskal–Wallis H-test (nonparametric one-way ANOVA on ranks). Pools all groups,
 * ranks via {@link rankdata}, and corrects for ties; H is asymptotically χ²(k−1).
 */
export function kruskalWallis(...groups: (Vec | VectorMatrix)[]): KruskalResult {
  const arrs = groups.map((g) => numberVector('kruskalWallis', g)).filter((g) => g.length > 0);
  if (arrs.length < 2) throw new Error('kruskalWallis: need at least 2 non-empty groups');
  const pooled = arrs.flat();
  const N = pooled.length;
  if (hasNaN(pooled)) return { statistic: NaN, pValue: NaN, df: arrs.length - 1 };
  const ranks = rankdata(pooled);
  let offset = 0;
  let sumRanksSq = 0;
  for (const g of arrs) {
    let rsum = 0;
    for (let i = 0; i < g.length; i++) rsum += ranks[offset + i];
    sumRanksSq += (rsum * rsum) / g.length;
    offset += g.length;
  }
  let H = (12 / (N * (N + 1))) * sumRanksSq - 3 * (N + 1);
  const correction = 1 - tieTerm(pooled) / (N * N * N - N);
  if (correction !== 0) H /= correction;
  const df = arrs.length - 1;
  return { statistic: H, pValue: chiSquaredSF(H, df), df };
}

/**
 * Result of `wilcoxon`: the statistic (`min(W+, W-)` for `'two-sided'`, `W+` for one-sided),
 * the p-value, and the normal-approximation z statistic.
 */
export interface WilcoxonResult {
  statistic: number;
  pValue: number;
  zStatistic: number;
}

/** Zero-difference handling strategy for {@link wilcoxon}. */
export type WilcoxonZeroMethod = 'wilcox' | 'pratt' | 'zsplit';

/** P-value computation method for {@link wilcoxon}. */
export type WilcoxonMethod = 'auto' | 'exact' | 'asymptotic' | 'approx';

/** Options for {@link wilcoxon} and {@link signedRankTest}. */
export interface WilcoxonOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: 'two-sided' | 'less' | 'greater';
  /** Zero-difference handling: `'wilcox'` (default), `'pratt'`, or `'zsplit'`. */
  zeroMethod?: WilcoxonZeroMethod;
  /** Apply 0.5 continuity correction in the normal approximation (default `false`). */
  correction?: boolean;
  /** P-value method: `'auto'` (default), `'exact'`, or `'asymptotic'` (`'approx'` alias). */
  method?: WilcoxonMethod;
}

const WILCOXON_ALLOWED_KEYS = new Set(['alternative', 'zeroMethod', 'correction', 'method']);

function _isPlainOptionsObj(v: unknown): boolean {
  return (
    typeof v === 'object' &&
    v !== null &&
    !Array.isArray(v) &&
    !ArrayBuffer.isView(v) &&
    typeof (v as { toArray?: unknown }).toArray !== 'function' &&
    typeof (v as { size?: unknown }).size !== 'function'
  );
}

function _validateWilcoxonOptions(
  fn: string,
  opts: unknown
): {
  alternative: 'two-sided' | 'less' | 'greater';
  zeroMethod: WilcoxonZeroMethod;
  correction: boolean;
  method: 'auto' | 'exact' | 'asymptotic';
} {
  if (opts === undefined) {
    return { alternative: 'two-sided', zeroMethod: 'wilcox', correction: false, method: 'auto' };
  }
  if (!_isPlainOptionsObj(opts)) {
    throw new TypeError(`${fn}: options must be a plain object`);
  }
  const obj = opts as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (!WILCOXON_ALLOWED_KEYS.has(key)) {
      throw new TypeError(
        `${fn}: unknown option ${JSON.stringify(key)}; allowed options: alternative, zeroMethod, correction, method`
      );
    }
  }
  const altRaw = obj.alternative;
  let alternative: 'two-sided' | 'less' | 'greater' = 'two-sided';
  if (altRaw !== undefined) {
    if (altRaw !== 'two-sided' && altRaw !== 'less' && altRaw !== 'greater') {
      throw new TypeError(
        `${fn}: alternative must be 'two-sided', 'less', or 'greater' (got ${JSON.stringify(altRaw)})`
      );
    }
    alternative = altRaw;
  }
  const zmRaw = obj.zeroMethod;
  let zeroMethod: WilcoxonZeroMethod = 'wilcox';
  if (zmRaw !== undefined) {
    if (zmRaw !== 'wilcox' && zmRaw !== 'pratt' && zmRaw !== 'zsplit') {
      throw new TypeError(
        `${fn}: zeroMethod must be 'wilcox', 'pratt', or 'zsplit' (got ${JSON.stringify(zmRaw)})`
      );
    }
    zeroMethod = zmRaw;
  }
  const corrRaw = obj.correction;
  let correction = false;
  if (corrRaw !== undefined) {
    if (typeof corrRaw !== 'boolean') {
      throw new TypeError(`${fn}: correction must be a boolean (got ${typeof corrRaw})`);
    }
    correction = corrRaw;
  }
  const mRaw = obj.method;
  let method: 'auto' | 'exact' | 'asymptotic' = 'auto';
  if (mRaw !== undefined) {
    if (mRaw === 'approx' || mRaw === 'asymptotic') {
      method = 'asymptotic';
    } else if (mRaw === 'auto' || mRaw === 'exact') {
      method = mRaw;
    } else {
      throw new TypeError(
        `${fn}: method must be 'auto', 'exact', or 'asymptotic' (got ${JSON.stringify(mRaw)})`
      );
    }
  }
  return { alternative, zeroMethod, correction, method };
}

/** Exact signed-rank CDF P(W <= k) for `n` ranks `1..n`. */
function signedRankExactCdf(n: number, k: number): number {
  const max = (n * (n + 1)) / 2;
  if (k < 0) return 0;
  if (k >= max) return 1;
  const counts = new Float64Array(max + 1);
  counts[0] = 1;
  for (let r = 1; r <= n; r++) {
    for (let s = max; s >= r; s--) counts[s] += counts[s - r];
  }
  let cumulative = 0;
  for (let s = 0; s <= k; s++) cumulative += counts[s];
  return Math.min(1, cumulative / 2 ** n);
}

/** Exact signed-rank p-value matching SciPy `WilcoxonDistribution` for all alternatives. */
function signedRankExactP(
  n: number,
  wPlus: number,
  alternative: 'two-sided' | 'less' | 'greater'
): number {
  const max = (n * (n + 1)) / 2;
  const cdfVal = signedRankExactCdf(n, Math.ceil(wPlus));
  const sfVal = signedRankExactCdf(n, max - Math.floor(wPlus));
  if (alternative === 'less') return cdfVal;
  if (alternative === 'greater') return sfVal;
  return Math.min(1, 2 * Math.min(cdfVal, sfVal));
}

/**
 * Exact permutation p-value of `W+` over all `2^m` sign assignments of the nonzero ranks
 * (with optional fixed zero offset `zeroOffset`, matching `scipy.stats.wilcoxon`).
 */
function signedRankPermutationP(
  nonzeroRanks: readonly number[],
  zeroOffset: number,
  observedWPlus: number,
  alternative: 'two-sided' | 'less' | 'greater'
): number {
  const n = nonzeroRanks.length;
  const sums = new Float64Array(2 ** n);
  sums[0] = zeroOffset;
  let size = 1;
  for (const r of nonzeroRanks) {
    for (let i = 0; i < size; i++) sums[size + i] = sums[i] + r;
    size *= 2;
  }
  const gamma = 1e-14 * Math.abs(observedWPlus);
  let less = 0;
  let greater = 0;
  for (let i = 0; i < size; i++) {
    if (sums[i] <= observedWPlus + gamma) less++;
    if (sums[i] >= observedWPlus - gamma) greater++;
  }
  if (alternative === 'less') return less / size;
  if (alternative === 'greater') return greater / size;
  return Math.min(1, (2 * Math.min(less, greater)) / size);
}

/**
 * Wilcoxon signed-rank test (paired, or one-sample vs 0). Matches `scipy.stats.wilcoxon`
 * with full support for `alternative` (`'two-sided'`, `'less'`, `'greater'`),
 * `zeroMethod` (`'wilcox'`, `'pratt'`, `'zsplit'`), `correction` (continuity correction),
 * and `method` (`'auto'`, `'exact'`, `'asymptotic'`).
 */
export function wilcoxon(
  x: Vec | VectorMatrix,
  yOrOpts?: Vec | VectorMatrix | WilcoxonOptions,
  optsArg?: WilcoxonOptions
): WilcoxonResult {
  let yy: number[] | undefined;
  let optsInput: unknown;
  if (yOrOpts !== undefined && _isPlainOptionsObj(yOrOpts)) {
    if (optsArg !== undefined) {
      throw new TypeError('wilcoxon: unexpected third argument when second argument is options');
    }
    optsInput = yOrOpts;
  } else {
    yy =
      yOrOpts !== undefined ? numberVector('wilcoxon', yOrOpts as Vec | VectorMatrix) : undefined;
    optsInput = optsArg;
  }

  const {
    alternative,
    zeroMethod,
    correction,
    method: reqMethod,
  } = _validateWilcoxonOptions('wilcoxon', optsInput);

  const a = numberVector('wilcoxon', x);
  if (yy !== undefined && yy.length !== a.length)
    throw new Error(
      `wilcoxon: paired samples must have equal length (${a.length} vs ${yy.length})`
    );
  const diffs = yy !== undefined ? a.map((v, i) => v - yy[i]) : a;
  if (hasNaN(diffs)) return { statistic: NaN, pValue: NaN, zStatistic: NaN };
  const nAll = diffs.length;
  const nZero = diffs.filter((v) => v === 0).length;
  const nonzeroDiffs = diffs.filter((v) => v !== 0);
  const nNonzero = nonzeroDiffs.length;

  if (nNonzero === 0) {
    if (nAll < 2) throw new Error('wilcoxon: all differences are zero (test undefined)');
    const statZero = zeroMethod === 'zsplit' ? (nAll * (nAll + 1)) / 4 : 0;
    const pZero = reqMethod === 'asymptotic' || (reqMethod === 'auto' && nAll > 13) ? NaN : 1;
    return { statistic: statZero, pValue: pZero, zStatistic: NaN };
  }

  let count: number;
  let wPlus = 0;
  let wMinus = 0;
  let nonzeroRanks: number[];
  let zeroOffset = 0;
  let tie = 0;
  let hasTies = false;

  if (zeroMethod === 'wilcox') {
    count = nNonzero;
    const absD = nonzeroDiffs.map(Math.abs);
    nonzeroRanks = rankdata(absD);
    for (let i = 0; i < nNonzero; i++) {
      if (nonzeroDiffs[i] > 0) wPlus += nonzeroRanks[i];
      else wMinus += nonzeroRanks[i];
    }
    tie = tieTerm(absD);
    hasTies = tie > 0;
  } else {
    count = nAll;
    const absAll = diffs.map(Math.abs);
    const allRanks = rankdata(absAll);
    nonzeroRanks = [];
    let zeroRankSum = 0;
    for (let i = 0; i < nAll; i++) {
      if (diffs[i] > 0) {
        wPlus += allRanks[i];
        nonzeroRanks.push(allRanks[i]);
      } else if (diffs[i] < 0) {
        wMinus += allRanks[i];
        nonzeroRanks.push(allRanks[i]);
      } else {
        zeroRankSum += allRanks[i];
      }
    }
    if (zeroMethod === 'zsplit') {
      zeroOffset = zeroRankSum / 2;
      wPlus += zeroOffset;
      wMinus += zeroOffset;
      tie = tieTerm(absAll);
    } else {
      // 'pratt': exclude zeros from tie-correction term (Cureton 1967 / SciPy)
      tie = tieTerm(nonzeroDiffs.map(Math.abs));
    }
    hasTies = tieTerm(absAll) > 0;
  }

  let mn = (count * (count + 1)) / 4;
  let seSq24 = count * (count + 1) * (2 * count + 1);
  if (zeroMethod === 'pratt' && nZero > 0) {
    mn -= (nZero * (nZero + 1)) / 4;
    seSq24 -= nZero * (nZero + 1) * (2 * nZero + 1);
  }
  const se = Math.sqrt((seSq24 - tie / 2) / 24);
  const statistic = alternative === 'two-sided' ? Math.min(wPlus, wMinus) : wPlus;

  let zRaw = (wPlus - mn) / se;
  let zForP = zRaw;
  if (correction && se > 0) {
    const corrSign = alternative === 'greater' ? 1 : alternative === 'less' ? -1 : Math.sign(zRaw);
    zForP = (wPlus - mn - corrSign * 0.5) / se;
  }

  let resolvedMethod: 'exact' | 'permutation' | 'asymptotic';
  if (reqMethod === 'exact') {
    resolvedMethod = 'exact';
  } else if (reqMethod === 'asymptotic') {
    resolvedMethod = 'asymptotic';
  } else {
    // 'auto' matching SciPy 1.18.1
    const hasZerosOrTies = nZero > 0 || hasTies;
    if (nAll > 50) resolvedMethod = 'asymptotic';
    else if (!hasZerosOrTies) resolvedMethod = 'exact';
    else if (nAll <= 13) resolvedMethod = 'permutation';
    else resolvedMethod = 'asymptotic';
  }

  let pValue: number;
  if (resolvedMethod === 'exact') {
    pValue = signedRankExactP(count, wPlus, alternative);
  } else if (resolvedMethod === 'permutation') {
    pValue = signedRankPermutationP(nonzeroRanks, zeroOffset, wPlus, alternative);
  } else {
    if (alternative === 'less') pValue = normalCDF(zForP);
    else if (alternative === 'greater') pValue = normalCDF(-zForP);
    else pValue = Math.min(1, 2 * normalCDF(-Math.abs(zForP)));
  }

  const zStatistic =
    alternative === 'two-sided' ? -Math.abs(correction ? zForP : zRaw) : correction ? zForP : zRaw;

  return { statistic, pValue, zStatistic };
}

/**
 * Wilcoxon signed-rank test in the Mathematica `SignedRankTest` calling convention:
 * - One-sample vs hypothesized median `mu0`: `signedRankTest(x, mu0?, opts?)`
 * - Paired two-sample: `signedRankTest(x, y, opts?)`
 */
export function signedRankTest(
  x: Vec | VectorMatrix,
  yOrMuOrOpts?: Vec | VectorMatrix | number | WilcoxonOptions,
  opts?: WilcoxonOptions
): WilcoxonResult {
  if (typeof yOrMuOrOpts === 'number') {
    if (!Number.isFinite(yOrMuOrOpts)) {
      throw new TypeError('signedRankTest: hypothesized median mu0 must be a finite number');
    }
    const a = numberVector('signedRankTest', x);
    const shifted = a.map((v) => v - yOrMuOrOpts);
    return wilcoxon(shifted, opts);
  }
  return wilcoxon(x, yOrMuOrOpts, opts);
}

/** Result of `fisherExact`: the sample odds ratio (for 2×2, `NaN` for R×C) and p-value. */
export interface FisherExactResult {
  oddsRatio: number;
  pValue: number;
}

/** Options for {@link fisherExact}. */
export interface FisherExactOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'` (2×2 only). */
  alternative?: 'two-sided' | 'less' | 'greater';
}

const FISHER_ALLOWED_KEYS = new Set(['alternative']);
const FISHER_RC_MAX_TABLES = 2_000_000;

/**
 * Rescale factor of the `fisherExact` walk and its reciprocal. They are powers of two, so a
 * rescale is exact.
 */
const FISHER_SHIFT = 2 ** 400;
const FISHER_TINY = 2 ** -400;

/**
 * Maximum number of steps of the `fisherExact` walk (measured: about 50 ns for each step at
 * full machine load, so the maximum takes about 20 s).
 */
const FISHER_MAX_STEPS = 400_000_000;

/** A table counts when its probability is at most the observed one times this (SciPy: 1e-14). */
const FISHER_TOLERANCE = 1 + 1e-14;

/**
 * P(k + step) / P(k) for the 2×2 table with `k` in the first cell, row total `r1`, column
 * total `c1` and `e = r2 - c1` (the last cell is `e + k`). `step` is 1 or -1. The ratio is a
 * quotient of integers, so it needs no log-gamma.
 */
function fisherRatio(r1: number, c1: number, e: number, k: number, step: number): number {
  return step === 1
    ? ((r1 - k) * (c1 - k)) / ((k + 1) * (e + k + 1))
    : (k * (e + k)) / ((r1 - k + 1) * (c1 - k + 1));
}

/**
 * Walk from the mode table to `end` in the direction `step` and add to `sums`: `sums[0]` is the
 * sum of all tables in units of the mode table, and `sums[1]` is the sum of the tables that
 * count, in units of the observed table.
 */
function fisherWalk(
  r1: number,
  c1: number,
  e: number,
  mode: number,
  end: number,
  step: number,
  observed: number,
  observedScale: number,
  sums: Float64Array
): void {
  const perObserved = 1 / observed;
  let total = 0;
  let counted = sums[1];
  let term = 1;
  let scale = 0;
  for (let k = mode; k !== end; k += step) {
    term *= fisherRatio(r1, c1, e, k, step);
    if (term < FISHER_TINY) {
      term *= FISHER_SHIFT;
      if (++scale > observedScale + 1) break;
    }
    if (scale === 0) total += term;
    if (scale < observedScale - 1) continue;
    const units =
      scale === observedScale
        ? term * perObserved
        : scale > observedScale
          ? term * FISHER_TINY * perObserved
          : term * FISHER_SHIFT * perObserved;
    if (units <= FISHER_TOLERANCE) {
      counted += units;
      if (units <= 1e-17 * counted) break;
    }
  }
  sums[0] += total;
  sums[1] = counted;
}

/** Exact one-sided hypergeometric tail P(X <= a) or P(X >= a) via mode-relative ratio walk. */
function fisherOneSidedWalk(
  r1: number,
  c1: number,
  e: number,
  lo: number,
  hi: number,
  mode: number,
  a: number,
  alternative: 'less' | 'greater'
): number {
  const include = (k: number): boolean => (alternative === 'less' ? k <= a : k >= a);
  let total = 1;
  let included = include(mode) ? 1 : 0;
  let term = 1;
  let scale = 0;
  for (let k = mode; k < hi; k++) {
    term *= fisherRatio(r1, c1, e, k, 1);
    if (term < FISHER_TINY) {
      term *= FISHER_SHIFT;
      scale++;
      if (scale > 3) break;
    }
    const w = term * 2 ** (-400 * scale);
    if (scale === 0) total += term;
    if (include(k + 1)) included += w;
    if (scale > 0 && w <= 1e-17 * included && !include(k + 1)) break;
  }
  term = 1;
  scale = 0;
  for (let k = mode; k > lo; k--) {
    term *= fisherRatio(r1, c1, e, k, -1);
    if (term < FISHER_TINY) {
      term *= FISHER_SHIFT;
      scale++;
      if (scale > 3) break;
    }
    const w = term * 2 ** (-400 * scale);
    if (scale === 0) total += term;
    if (include(k - 1)) included += w;
    if (scale > 0 && w <= 1e-17 * included && !include(k - 1)) break;
  }
  return Math.max(0, Math.min(1, included / total));
}

/**
 * Exact Freeman–Halton Fisher test for an R × C contingency table with fixed row and column
 * margins. Enumerates all non-negative integer tables matching the margins using tight
 * per-cell bounds and sums the probabilities no greater than the observed table's.
 */
function fisherExactRxC(table: readonly (readonly number[])[]): FisherExactResult {
  const R = table.length;
  const C = table[0].length;
  const rowSums = new Array<number>(R).fill(0);
  const colSums = new Array<number>(C).fill(0);
  let N = 0;
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < C; j++) {
      const v = table[i][j];
      rowSums[i] += v;
      colSums[j] += v;
      N += v;
    }
  }
  if (N === 0) return { oddsRatio: NaN, pValue: 1 };

  // Precompute log-factorials 0..N.
  const logFact = new Float64Array(N + 1);
  for (let k = 2; k <= N; k++) logFact[k] = logFact[k - 1] + Math.log(k);

  let logConst = -logFact[N];
  for (let i = 0; i < R; i++) logConst += logFact[rowSums[i]];
  for (let j = 0; j < C; j++) logConst += logFact[colSums[j]];

  let obsDenom = 0;
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < C; j++) obsDenom += logFact[table[i][j]];
  }
  const logPObs = logConst - obsDenom;
  const logThreshold = logPObs + Math.log(FISHER_TOLERANCE);

  // Suffix sums of rowSums and remaining colSums for tight feasibility bounds.
  const remRowSuffix = new Int32Array(R + 1);
  for (let i = R - 1; i >= 0; i--) remRowSuffix[i] = remRowSuffix[i + 1] + rowSums[i];

  const remCol = colSums.slice();
  let visited = 0;
  let pSum = 0;

  function enumerate(i: number, j: number, rowRem: number, accLogFact: number): void {
    if (i === R - 1) {
      // Last row is forced to equal remaining column totals.
      let lastDenom = accLogFact;
      for (let col = 0; col < C; col++) {
        if (remCol[col] < 0) return;
        lastDenom += logFact[remCol[col]];
      }
      visited++;
      if (visited > FISHER_RC_MAX_TABLES) {
        throw new RangeError(
          `fisherExact: R×C enumeration exceeded ${FISHER_RC_MAX_TABLES} tables; consider chi2Contingency or Monte Carlo permutation`
        );
      }
      const logP = logConst - lastDenom;
      if (logP <= logThreshold) {
        pSum += Math.exp(logP);
      }
      return;
    }

    if (j === C - 1) {
      const val = rowRem;
      if (val < 0 || val > remCol[j]) return;
      remCol[j] -= val;
      enumerate(i + 1, 0, rowSums[i + 1], accLogFact + logFact[val]);
      remCol[j] += val;
      return;
    }

    // Remaining column capacity in columns j+1 .. C-1
    let otherColsCap = 0;
    for (let col = j + 1; col < C; col++) otherColsCap += remCol[col];
    // Remaining row capacity in rows i+1 .. R-1
    const lowerRowsCap = remRowSuffix[i + 1];

    const loVal = Math.max(0, rowRem - otherColsCap, remCol[j] - lowerRowsCap);
    const hiVal = Math.min(rowRem, remCol[j]);

    for (let val = loVal; val <= hiVal; val++) {
      remCol[j] -= val;
      enumerate(i, j + 1, rowRem - val, accLogFact + logFact[val]);
      remCol[j] += val;
    }
  }

  enumerate(0, 0, rowSums[0], 0);
  return { oddsRatio: NaN, pValue: Math.min(1, pSum) };
}

/**
 * Fisher's exact test on a 2×2 or R×C contingency table (`scipy.stats.fisher_exact`).
 *
 * For 2×2 tables, supports `'two-sided'` (default), `'less'`, and `'greater'` alternatives
 * and returns the sample `oddsRatio = ad / bc` alongside the exact hypergeometric `pValue`.
 * For R×C tables (R >= 2, C >= 2), performs exact Freeman–Halton enumeration (two-sided only).
 */
export function fisherExact(
  tableInput: NativeMatrixInput<readonly (readonly number[])[]>,
  optsOrAlt?: FisherExactOptions | 'two-sided' | 'less' | 'greater'
): FisherExactResult {
  let alternative: 'two-sided' | 'less' | 'greater' = 'two-sided';
  if (optsOrAlt !== undefined) {
    if (typeof optsOrAlt === 'string') {
      if (optsOrAlt !== 'two-sided' && optsOrAlt !== 'less' && optsOrAlt !== 'greater') {
        throw new TypeError(
          `fisherExact: alternative must be 'two-sided', 'less', or 'greater' (got ${JSON.stringify(optsOrAlt)})`
        );
      }
      alternative = optsOrAlt;
    } else if (_isPlainOptionsObj(optsOrAlt)) {
      const obj = optsOrAlt as Record<string, unknown>;
      for (const key of Object.keys(obj)) {
        if (!FISHER_ALLOWED_KEYS.has(key)) {
          throw new TypeError(
            `fisherExact: unknown option ${JSON.stringify(key)}; allowed options: alternative`
          );
        }
      }
      if (obj.alternative !== undefined) {
        if (
          obj.alternative !== 'two-sided' &&
          obj.alternative !== 'less' &&
          obj.alternative !== 'greater'
        ) {
          throw new TypeError(
            `fisherExact: alternative must be 'two-sided', 'less', or 'greater' (got ${JSON.stringify(obj.alternative)})`
          );
        }
        alternative = obj.alternative;
      }
    } else {
      throw new TypeError(
        'fisherExact: second argument must be an alternative string or options object'
      );
    }
  }

  const table = nativeMatrixRows(tableInput);
  if (
    table.length < 2 ||
    table[0].length < 2 ||
    table.some((row) => row.length !== table[0].length)
  ) {
    throw new RangeError(
      'fisherExact: table must be rectangular with at least 2 rows and 2 columns'
    );
  }
  for (const row of table) {
    for (const v of row) {
      assertNumberScalar('fisherExact', v);
      if (!(Number.isInteger(v) && v >= 0)) {
        throw new RangeError('fisherExact: every table entry must be a non-negative integer');
      }
    }
  }

  if (table.length !== 2 || table[0].length !== 2) {
    if (alternative !== 'two-sided') {
      throw new RangeError('fisherExact: one-sided alternatives are only supported for 2x2 tables');
    }
    return fisherExactRxC(table);
  }

  const [[a, b], [c, d]] = table;
  const r1 = a + b;
  const r2 = c + d;
  const c1 = a + c;
  const c2 = b + d;
  const N = r1 + r2;
  const lo = Math.max(0, c1 - r2);
  const hi = Math.min(r1, c1);
  if (hi > Number.MAX_SAFE_INTEGER) {
    throw new RangeError(
      `fisherExact: a marginal total of ${hi} exceeds the supported maximum of 2^53 - 1`
    );
  }
  if (!Number.isFinite(N)) {
    throw new RangeError('fisherExact: the sum of the table entries must be finite');
  }
  const oddsRatio = b * c === 0 ? Infinity : (a * d) / (b * c);
  if (N === 0) return { oddsRatio, pValue: 1 };

  if (alternative === 'two-sided') {
    const spread = Math.min(...[r1, r2, c1, c2].map((n) => n * (1 - (n - 1) / N)));
    const distance = Math.abs(a - r1 * (c1 / N));
    if (spread > 0 && 2 * distance * distance > 800 * spread) return { oddsRatio, pValue: 0 };
  }

  const e = r2 - c1;
  let mode = Math.min(hi, Math.max(lo, Math.floor((c1 + 1) * ((r1 + 1) / (N + 2)))));
  while (mode < hi && fisherRatio(r1, c1, e, mode, 1) > 1) mode++;
  while (mode > lo && fisherRatio(r1, c1, e, mode, -1) > 1) mode--;

  const deviation = Math.sqrt((r1 / N) * (r2 / N) * c1 * (c2 / Math.max(N - 1, 1)));
  assertLoopOrder(
    'fisherExact',
    'the number of steps for this table (3 * distance from the mode + 17 * standard deviation)',
    Math.round(3 * Math.abs(a - mode) + 17 * deviation),
    FISHER_MAX_STEPS
  );

  if (alternative === 'less' || alternative === 'greater') {
    const pValue = fisherOneSidedWalk(r1, c1, e, lo, hi, mode, a, alternative);
    return { oddsRatio, pValue };
  }

  let observed = 1;
  let observedScale = 0;
  const toObserved = a > mode ? 1 : -1;
  for (let k = mode; k !== a; k += toObserved) {
    observed *= fisherRatio(r1, c1, e, k, toObserved);
    if (observed < FISHER_TINY) {
      observed *= FISHER_SHIFT;
      if (++observedScale > 2) return { oddsRatio, pValue: 0 };
    }
  }
  if (observedScale === 0 && observed * FISHER_TOLERANCE >= 1) return { oddsRatio, pValue: 1 };

  const sums = new Float64Array([1, 0]);
  fisherWalk(r1, c1, e, mode, hi, 1, observed, observedScale, sums);
  fisherWalk(r1, c1, e, mode, lo, -1, observed, observedScale, sums);
  const pValue = observed * (sums[1] / sums[0]) * 2 ** (-400 * observedScale);
  return { oddsRatio, pValue: Math.min(1, pValue) };
}

// --- Studentized range distribution + Tukey's HSD (Wave D / remaining) ----------

/** Probability that the range of `k` standard normals is ≤ `w` (the inner integral). */
function rangeProb(w: number, k: number): number {
  if (w <= 0) return 0;
  const integrand = (z: number): number =>
    k * normalPDF(z) * Math.pow(normalCDF(z) - normalCDF(z - w), k - 1);
  return Math.min(1, Math.max(0, simpson(integrand, -8.5, 8.5, 240)));
}

/**
 * CDF of the studentized range distribution with `k` groups and `df` degrees of
 * freedom — `scipy.stats.studentized_range.cdf`. Integrates the range probability
 * against the χ-scaled denominator density (synchronous Simpson + normalCDF/normalPDF).
 */
export function studentizedRangeCDF(q: number, k: number, df: number): number {
  if (Number.isNaN(q) || Number.isNaN(k) || Number.isNaN(df)) return NaN;
  if (!(k >= 2)) throw new Error('studentizedRangeCDF: k (number of groups) must be >= 2');
  if (q <= 0) return 0;
  // The range of infinitely many standard normals is infinite. No finite q bounds the range.
  if (k === Infinity) return q === Infinity ? 1 : 0;
  if (!Number.isFinite(df)) return rangeProb(q, k);
  if (!(df > 0)) throw new Error('studentizedRangeCDF: df must be > 0');
  // For two groups the standardized difference is sqrt(2) times |Student-t|,
  // so its squared value divided by two has the F distribution with (1, df).
  if (k === 2) {
    const f = (q / 2) * q;
    return f <= df ? fCDF(f, 1, df) : 1 - fSF(f, 1, df);
  }
  const nu = df;
  const logc = (nu / 2) * Math.log(nu) - (nu / 2 - 1) * Math.log(2) - lgamma(nu / 2);
  const fU = (u: number): number => Math.exp(logc + (nu - 1) * Math.log(u) - (nu * u * u) / 2);
  // Upper integration bound for the χ-scaled denominator density fU. The heuristic
  // `1 + 12/√nu` under-covers the tail for small nu, which would silently bias the CDF
  // low; extend umax until [1e-5, umax] captures ~all of fU's unit mass. This probe uses
  // fU alone (cheap) — no nested rangeProb — so it does not blow up the hot path.
  let umax = 1 + 12 / Math.sqrt(nu);
  for (let iter = 0; iter < 20 && simpson(fU, 1e-5, umax, 120) < 1 - 1e-6; iter++) umax *= 1.5;
  return Math.min(
    1,
    Math.max(
      0,
      simpson((u) => fU(u) * rangeProb(q * u, k), 1e-5, umax, 120)
    )
  );
}

/** Quantile (inverse CDF) of the studentized range distribution, via bisection. */
export function studentizedRangeQuantile(p: number, k: number, df: number): number {
  if (Number.isNaN(p) || Number.isNaN(k) || Number.isNaN(df)) return NaN;
  if (!(p > 0 && p < 1)) throw new Error('studentizedRangeQuantile: p must be in (0, 1)');
  if (!(k >= 2)) throw new Error('studentizedRangeQuantile: k (number of groups) must be >= 2');
  // The CDF is 0 at every finite q when k is infinite, so every quantile is Infinity.
  if (k === Infinity) return Infinity;
  let lo = 0;
  // Bracket p by expanding hi geometrically until CDF(hi) >= p, rather than assuming a
  // fixed [0, 100] that silently clamps large quantiles to ~100 (unconverged).
  let hi = 1;
  // A NaN CDF value fails every `< p` test, so the bisection would collapse to 0 silently.
  const cdf = (q: number): number => {
    const value = studentizedRangeCDF(q, k, df);
    if (Number.isNaN(value)) throw new Error(`studentizedRangeQuantile: CDF is NaN at q=${q}`);
    return value;
  };
  for (let iter = 0; cdf(hi) < p; iter++) {
    if (iter >= 60)
      throw new Error(`studentizedRangeQuantile: failed to bracket p=${p} (CDF plateaued below p)`);
    hi *= 2;
  }
  // 45 bisections give ~hi/2^45 ≈ 1e-13 resolution — far tighter than any practical
  // tolerance, and each iteration is an expensive nested Simpson integral, so keep the
  // count modest.
  for (let i = 0; i < 45; i++) {
    const mid = (lo + hi) / 2;
    if (cdf(mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * One pairwise comparison from `tukeyHSD`.
 *
 * `groups` holds the two group indices. `reject` is true if the q statistic is above the
 * critical value for `alpha`.
 */
export interface TukeyComparison {
  groups: [number, number];
  meanDifference: number;
  qStatistic: number;
  pValue: number;
  reject: boolean;
}

/**
 * Tukey's HSD (honestly significant difference) post-hoc test across `groups`.
 * Pooled within-group variance, Tukey–Kramer standard errors for unbalanced groups;
 * p-values from the studentized range distribution. Mirrors `scipy.stats.tukey_hsd`.
 */
export const tukeyHSD = /* @__PURE__ */ mathTyped('tukeyHSD', {
  any: tukeyHSDValue,
  'any, number | undefined': tukeyHSDValue,
}) as typeof tukeyHSDValue;

function tukeyHSDValue(input: NativeMatrixInput<Vec[]>, alpha = 0.05): TukeyComparison[] {
  const groups = nativeMatrixRows(input);

  const gs = groups.map((g) => numberVector('tukeyHSD', g));
  const k = gs.length;
  if (k < 2) throw new Error('tukeyHSD: need at least 2 groups');
  const means = gs.map(mean);
  const N = gs.reduce((s, g) => s + g.length, 0);
  const dfErr = N - k;
  if (dfErr <= 0)
    throw new Error(
      'tukeyHSD: residual df must be > 0 (groups must hold more observations than groups)'
    );
  // pooled mean square error
  const sse = gs.reduce((s, g) => s + sampleVar(g) * (g.length - 1), 0);
  const mse = sse / dfErr;
  const qCrit = studentizedRangeQuantile(1 - alpha, k, dfErr);
  const out: TukeyComparison[] = [];
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const diff = means[i] - means[j];
      const se = Math.sqrt((mse / 2) * (1 / gs[i].length + 1 / gs[j].length)); // Tukey–Kramer
      const q = Math.abs(diff) / se;
      out.push({
        groups: [i, j],
        meanDifference: diff,
        qStatistic: q,
        pValue: 1 - studentizedRangeCDF(q, k, dfErr),
        reject: q > qCrit,
      });
    }
  }
  return out;
}
