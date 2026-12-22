/**
 * Exact 2×2 nuisance-parameter tests, Poisson E-test, and nonparametric quantile test
 * (#1686 STAT-5):
 *
 * - {@link barnardExact}: Barnard's exact test (`scipy.stats.barnard_exact`)
 * - {@link boschlooExact}: Boschloo's exact test (`scipy.stats.boschloo_exact`)
 * - {@link poissonMeansTest}: E-test for two Poisson means (`scipy.stats.poisson_means_test`)
 * - {@link quantileTest}: exact binomial quantile test + order-statistic CI (`scipy.stats.quantile_test`)
 */
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import {
  assertNumberScalar,
  hasNaN,
  numberVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  _assertAllowedOptionKeys,
  _assertAlternative,
  type TestAlternative,
} from '../tests-of-significance/shared.js';

type Vec = readonly number[] | Float64Array;

// =============================================================================
// Shared nuisance-parameter maximization for Barnard & Boschloo exact tests
// =============================================================================

/** Precompute log(C(n, k)) for k = 0..n. */
function _logCombs(n: number): Float64Array {
  const out = new Float64Array(n + 1);
  const lfN = _lgamma(n + 1);
  for (let k = 0; k <= n; k++) {
    out[k] = lfN - _lgamma(k + 1) - _lgamma(n - k + 1);
  }
  return out;
}

/**
 * Compute log of `sum_{(x1,x2) in R} C(n1,x1) C(n2,x2) p^(x1+x2) (1-p)^(N - x1 - x2)`
 * collapsed by `s = x1 + x2` for O(N) evaluation per nuisance parameter `p`.
 */
function _evalNuisanceProb(
  p: number,
  N: number,
  weightBySum: Float64Array,
  activeSums: readonly number[]
): number {
  if (p <= 0) return activeSums.includes(0) ? Math.exp(weightBySum[0]) : 0;
  if (p >= 1) return activeSums.includes(N) ? Math.exp(weightBySum[N]) : 0;
  const logP = Math.log(p);
  const log1mP = Math.log1p(-p);
  let maxLog = -Infinity;
  const len = activeSums.length;
  const terms = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const s = activeSums[i];
    const lt = weightBySum[s] + s * logP + (N - s) * log1mP;
    terms[i] = lt;
    if (lt > maxLog) maxLog = lt;
  }
  if (!Number.isFinite(maxLog)) return 0;
  let acc = 0;
  for (let i = 0; i < len; i++) acc += Math.exp(terms[i] - maxLog);
  return Math.min(1, Math.exp(maxLog) * acc);
}

/**
 * Maximize nuisance-parameter rejection probability over `p in [0, 1]` using a dense
 * stratified grid (at least `max(n * 4, 128)` points) followed by golden-section
 * refinement around every local maximum (matches SciPy `shgo` precision to ~1e-11).
 */
function _maximizeNuisanceProb(
  n1: number,
  n2: number,
  rejectionMask: Uint8Array,
  gridHint: number
): number {
  const N = n1 + n2;
  const lc1 = _logCombs(n1);
  const lc2 = _logCombs(n2);

  // Aggregate log(sum_{x1+x2=s, (x1,x2) in R} C(n1,x1)*C(n2,x2)) per total sum s = 0..N.
  const maxPerSum = new Float64Array(N + 1).fill(-Infinity);
  const stride = n2 + 1;
  for (let x1 = 0; x1 <= n1; x1++) {
    for (let x2 = 0; x2 <= n2; x2++) {
      if (rejectionMask[x1 * stride + x2] === 0) continue;
      const s = x1 + x2;
      const lw = lc1[x1] + lc2[x2];
      if (lw > maxPerSum[s]) maxPerSum[s] = lw;
    }
  }
  const sumExp = new Float64Array(N + 1);
  for (let x1 = 0; x1 <= n1; x1++) {
    for (let x2 = 0; x2 <= n2; x2++) {
      if (rejectionMask[x1 * stride + x2] === 0) continue;
      const s = x1 + x2;
      sumExp[s] += Math.exp(lc1[x1] + lc2[x2] - maxPerSum[s]);
    }
  }
  const weightBySum = new Float64Array(N + 1).fill(-Infinity);
  const activeSums: number[] = [];
  for (let s = 0; s <= N; s++) {
    if (sumExp[s] > 0) {
      weightBySum[s] = maxPerSum[s] + Math.log(sumExp[s]);
      activeSums.push(s);
    }
  }
  if (activeSums.length === 0) return 0;

  const evalP = (p: number): number => _evalNuisanceProb(p, N, weightBySum, activeSums);
  const G = Math.max(128, gridHint * 4);
  const vals = new Float64Array(G + 1);
  let best = 0;
  for (let i = 0; i <= G; i++) {
    const v = evalP(i / G);
    vals[i] = v;
    if (v > best) best = v;
  }

  // Refine every interior local maximum via golden-section search.
  const phi = (Math.sqrt(5) - 1) / 2;
  for (let i = 1; i < G; i++) {
    if (vals[i] >= vals[i - 1] && vals[i] >= vals[i + 1]) {
      let a = (i - 1) / G;
      let b = (i + 1) / G;
      let c = b - phi * (b - a);
      let d = a + phi * (b - a);
      let fc = evalP(c);
      let fd = evalP(d);
      for (let it = 0; it < 60; it++) {
        if (b - a <= 1e-13) break;
        if (fc < fd) {
          a = c;
          c = d;
          fc = fd;
          d = a + phi * (b - a);
          fd = evalP(d);
        } else {
          b = d;
          d = c;
          fd = fc;
          c = b - phi * (b - a);
          fc = evalP(c);
        }
      }
      const peak = evalP(0.5 * (a + b));
      if (peak > best) best = peak;
    }
  }
  return Math.max(0, Math.min(1, best));
}

// =============================================================================
// barnardExact (scipy.stats.barnard_exact)
// =============================================================================

/** Options for {@link barnardExact}. */
export interface BarnardExactOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
  /** Use pooled variance in the Wald statistic (default `true`, matching SciPy). */
  pooled?: boolean;
  /** Number of nuisance-parameter sampling points (default `32`, matching SciPy). */
  n?: number;
}

/** Result of {@link barnardExact} and {@link boschlooExact}. */
export interface Exact2x2Result {
  statistic: number;
  pValue: number;
}

const BARNARD_ALLOWED_KEYS = new Set(['alternative', 'pooled', 'n']);

/**
 * Barnard's exact test on a 2×2 contingency table (`scipy.stats.barnard_exact`).
 *
 * Uses the Wald statistic (pooled or unpooled) over fixed column totals and maximizes
 * the binomial rejection-region probability over the nuisance parameter in `[0, 1]`.
 */
export function barnardExact(
  tableInput: NativeMatrixInput<readonly (readonly number[])[]>,
  opts?: BarnardExactOptions
): Exact2x2Result {
  _assertAllowedOptionKeys('barnardExact', opts, BARNARD_ALLOWED_KEYS);
  const alternative = _assertAlternative('barnardExact', opts?.alternative);
  const pooledRaw: unknown = opts?.pooled;
  let pooled = true;
  if (pooledRaw !== undefined) {
    if (typeof pooledRaw !== 'boolean') {
      throw new TypeError('barnardExact: pooled must be a boolean');
    }
    pooled = pooledRaw;
  }
  const nRaw: unknown = opts?.n;
  let nGrid = 32;
  if (nRaw !== undefined) {
    if (typeof nRaw !== 'number' || !Number.isInteger(nRaw) || nRaw < 1) {
      throw new RangeError('barnardExact: n must be a positive integer');
    }
    nGrid = nRaw;
  }

  const table = nativeMatrixRows(tableInput);
  if (table.length !== 2 || table[0].length !== 2 || table[1].length !== 2) {
    throw new RangeError('barnardExact: table must have shape (2, 2)');
  }
  const [[a, b], [c, d]] = table;
  for (const v of [a, b, c, d]) {
    assertNumberScalar('barnardExact', v);
    if (!Number.isInteger(v) || v < 0) {
      throw new RangeError('barnardExact: all table values must be non-negative integers');
    }
  }
  const n1 = a + c;
  const n2 = b + d;
  if (n1 === 0 || n2 === 0) return { statistic: NaN, pValue: 1 };

  const wald = (x1: number, x2: number): number => {
    const p1 = x1 / n1;
    const p2 = x2 / n2;
    if (p1 === p2) return 0;
    const variance = pooled
      ? ((x1 + x2) / (n1 + n2)) * (1 - (x1 + x2) / (n1 + n2)) * (1 / n1 + 1 / n2)
      : (p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2;
    return (p1 - p2) / Math.sqrt(variance);
  };

  const obsStat = wald(a, b);
  const tol = 1e-13 * Math.max(1, Math.abs(obsStat));
  const mask = new Uint8Array((n1 + 1) * (n2 + 1));
  const stride = n2 + 1;

  for (let x1 = 0; x1 <= n1; x1++) {
    for (let x2 = 0; x2 <= n2; x2++) {
      const w = wald(x1, x2);
      const inRegion =
        alternative === 'two-sided'
          ? Math.abs(w) >= Math.abs(obsStat) - tol
          : alternative === 'less'
            ? w <= obsStat + tol
            : w >= obsStat - tol;
      if (inRegion) mask[x1 * stride + x2] = 1;
    }
  }

  const pValue = _maximizeNuisanceProb(n1, n2, mask, nGrid);
  return { statistic: obsStat, pValue };
}

// =============================================================================
// boschlooExact (scipy.stats.boschloo_exact)
// =============================================================================

/** Options for {@link boschlooExact}. */
export interface BoschlooExactOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
  /** Number of nuisance-parameter sampling points (default `32`, matching SciPy). */
  n?: number;
}

const BOSCHLOO_ALLOWED_KEYS = new Set(['alternative', 'n']);

/** Exact hypergeometric CDF P(X <= k) for parameters (N, K, n) via log-gamma sum. */
function _hypergeomCdf(k: number, N: number, K: number, n: number): number {
  const lo = Math.max(0, n + K - N);
  const hi = Math.min(n, K);
  if (k < lo) return 0;
  if (k >= hi) return 1;
  const denom = _lgamma(N + 1) - _lgamma(n + 1) - _lgamma(N - n + 1);
  const lfK = _lgamma(K + 1);
  const lfNK = _lgamma(N - K + 1);
  let sum = 0;
  for (let j = lo; j <= k; j++) {
    const logP =
      lfK -
      _lgamma(j + 1) -
      _lgamma(K - j + 1) +
      lfNK -
      _lgamma(n - j + 1) -
      _lgamma(N - K - (n - j) + 1) -
      denom;
    sum += Math.exp(logP);
  }
  return Math.min(1, sum);
}

/**
 * Boschloo's exact test on a 2×2 contingency table (`scipy.stats.boschloo_exact`).
 *
 * Uses Fisher's exact one-sided p-value as the test statistic and maximizes the
 * rejection-region probability over the nuisance parameter in `[0, 1]`. For `'two-sided'`,
 * returns `min(1, 2 * min(p_less, p_greater))` and the corresponding one-sided Fisher statistic.
 */
export function boschlooExact(
  tableInput: NativeMatrixInput<readonly (readonly number[])[]>,
  opts?: BoschlooExactOptions
): Exact2x2Result {
  _assertAllowedOptionKeys('boschlooExact', opts, BOSCHLOO_ALLOWED_KEYS);
  const alternative = _assertAlternative('boschlooExact', opts?.alternative);
  const nRaw: unknown = opts?.n;
  let nGrid = 32;
  if (nRaw !== undefined) {
    if (typeof nRaw !== 'number' || !Number.isInteger(nRaw) || nRaw < 1) {
      throw new RangeError('boschlooExact: n must be a positive integer');
    }
    nGrid = nRaw;
  }

  const table = nativeMatrixRows(tableInput);
  if (table.length !== 2 || table[0].length !== 2 || table[1].length !== 2) {
    throw new RangeError('boschlooExact: table must have shape (2, 2)');
  }
  const [[a, b], [c, d]] = table;
  for (const v of [a, b, c, d]) {
    assertNumberScalar('boschlooExact', v);
    if (!Number.isInteger(v) || v < 0) {
      throw new RangeError('boschlooExact: all table values must be non-negative integers');
    }
  }
  const n1 = a + c;
  const n2 = b + d;
  if (n1 === 0 || n2 === 0) return { statistic: NaN, pValue: NaN };

  if (alternative === 'two-sided') {
    const rLess = boschlooExact(table, { alternative: 'less', n: nGrid });
    const rGreater = boschlooExact(table, { alternative: 'greater', n: nGrid });
    const chosen = rLess.pValue < rGreater.pValue ? rLess : rGreater;
    return { statistic: chosen.statistic, pValue: Math.min(1, 2 * chosen.pValue) };
  }

  const N = n1 + n2;
  const fisherP = (x1: number, x2: number): number =>
    alternative === 'less' ? _hypergeomCdf(x1, N, x1 + x2, n1) : _hypergeomCdf(x2, N, x1 + x2, n2);

  const fisherObs = fisherP(a, b);
  const threshold = fisherObs * (1 + 1e-13);
  const mask = new Uint8Array((n1 + 1) * (n2 + 1));
  const stride = n2 + 1;

  for (let x1 = 0; x1 <= n1; x1++) {
    for (let x2 = 0; x2 <= n2; x2++) {
      if (fisherP(x1, x2) <= threshold) mask[x1 * stride + x2] = 1;
    }
  }

  const pValue = _maximizeNuisanceProb(n1, n2, mask, nGrid);
  return { statistic: fisherObs, pValue };
}

// =============================================================================
// poissonMeansTest (scipy.stats.poisson_means_test — Krishnamoorthy-Thomson E-test)
// =============================================================================

/** Options for {@link poissonMeansTest}. */
export interface PoissonMeansTestOptions {
  /** Hypothesized difference `lambda1 - lambda2` under H0 (must be >= 0; default `0`). */
  diff?: number;
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

const POISSON_MEANS_ALLOWED_KEYS = new Set(['diff', 'alternative']);

/** Compute tight `[lb, ub]` summation bounds capturing `1 - 1e-15` mass of Poisson(mu). */
function _poissonSupportBounds(mu: number): [number, number] {
  if (mu <= 0) return [0, 0];
  const sd = Math.sqrt(mu);
  // 10 standard deviations + generous upper slack covers pmf < 1e-18.
  let lb = Math.max(0, Math.floor(mu - 9 * sd - 20));
  let ub = Math.ceil(mu + 10 * sd + 30);
  const pmf = (k: number): number => Math.exp(-mu + k * Math.log(mu) - _lgamma(k + 1));
  while (lb > 0 && pmf(lb) > 1e-15) lb = Math.max(0, lb - Math.max(5, Math.ceil(sd)));
  while (pmf(ub) > 1e-17) ub += Math.max(10, Math.ceil(sd));
  return [lb, ub];
}

/**
 * Krishnamoorthy–Thomson E-test for comparing two Poisson means
 * (`scipy.stats.poisson_means_test`).
 *
 * Tests `H0: lambda1 - lambda2 = diff` given observed counts `k1`, `k2` over exposures
 * `n1`, `n2`.
 */
export function poissonMeansTest(
  k1: number,
  n1: number,
  k2: number,
  n2: number,
  opts?: PoissonMeansTestOptions
): { statistic: number; pValue: number } {
  _assertAllowedOptionKeys('poissonMeansTest', opts, POISSON_MEANS_ALLOWED_KEYS);
  const alternative = _assertAlternative('poissonMeansTest', opts?.alternative);
  const diffRaw: unknown = opts?.diff;
  let diff = 0;
  if (diffRaw !== undefined) {
    if (typeof diffRaw !== 'number' || !Number.isFinite(diffRaw)) {
      throw new TypeError('poissonMeansTest: diff must be a finite number');
    }
    if (diffRaw < 0) {
      throw new RangeError('poissonMeansTest: diff must be non-negative');
    }
    diff = diffRaw;
  }

  for (const [name, v] of [
    ['k1', k1],
    ['k2', k2],
  ] as const) {
    assertNumberScalar('poissonMeansTest', v);
    if (!Number.isInteger(v) || v < 0) {
      throw new RangeError(`poissonMeansTest: ${name} must be a non-negative integer`);
    }
  }
  for (const [name, v] of [
    ['n1', n1],
    ['n2', n2],
  ] as const) {
    assertNumberScalar('poissonMeansTest', v);
    if (!(v > 0 && Number.isFinite(v))) {
      throw new RangeError(`poissonMeansTest: ${name} must be a positive finite number`);
    }
  }

  const lambdaHat2 = (k1 + k2) / (n1 + n2) - (diff * n1) / (n1 + n2);
  if (lambdaHat2 <= 0) return { statistic: 0, pValue: 1 };

  const obsVar = k1 / (n1 * n1) + k2 / (n2 * n2);
  const tObs = (k1 / n1 - k2 / n2 - diff) / Math.sqrt(obsVar);

  const mu1 = n1 * (lambdaHat2 + diff);
  const mu2 = n2 * lambdaHat2;
  const [lb1, ub1] = _poissonSupportBounds(mu1);
  const [lb2, ub2] = _poissonSupportBounds(mu2);

  const len1 = ub1 - lb1 + 1;
  const len2 = ub2 - lb2 + 1;
  const p1 = new Float64Array(len1);
  const p2 = new Float64Array(len2);
  const logMu1 = mu1 > 0 ? Math.log(mu1) : 0;
  const logMu2 = mu2 > 0 ? Math.log(mu2) : 0;
  for (let i = 0; i < len1; i++) {
    const x1 = lb1 + i;
    p1[i] = mu1 === 0 ? (x1 === 0 ? 1 : 0) : Math.exp(-mu1 + x1 * logMu1 - _lgamma(x1 + 1));
  }
  for (let j = 0; j < len2; j++) {
    const x2 = lb2 + j;
    p2[j] = mu2 === 0 ? (x2 === 0 ? 1 : 0) : Math.exp(-mu2 + x2 * logMu2 - _lgamma(x2 + 1));
  }

  const absTObs = Math.abs(tObs);
  const eps = 1e-13 * (1 + absTObs);
  let pValue = 0;

  for (let i = 0; i < len1; i++) {
    const x1 = lb1 + i;
    const prob1 = p1[i];
    if (prob1 === 0) continue;
    const l1 = x1 / n1;
    const v1 = x1 / (n1 * n1);
    for (let j = 0; j < len2; j++) {
      const prob2 = p2[j];
      if (prob2 === 0) continue;
      const x2 = lb2 + j;
      const v = v1 + x2 / (n2 * n2);
      const num = l1 - x2 / n2 - diff;
      if (v === 0 && num === 0) continue; // 0/0 -> NaN -> indicator is false (matches SciPy)
      const t = v === 0 ? (num < 0 ? -Infinity : Infinity) : num / Math.sqrt(v);
      const hit =
        alternative === 'two-sided'
          ? Math.abs(t) >= absTObs - eps
          : alternative === 'less'
            ? t <= tObs + eps
            : t >= tObs - eps;
      if (hit) pValue += prob1 * prob2;
    }
  }

  return { statistic: tObs, pValue: Math.min(1, pValue) };
}

// =============================================================================
// quantileTest (scipy.stats.quantile_test)
// =============================================================================

/** Options for {@link quantileTest}. */
export interface QuantileTestOptions {
  /** Hypothesized quantile value (default `0`). */
  q?: number;
  /** Quantile probability in `(0, 1)` (default `0.5` for median). */
  p?: number;
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

/** Result of {@link quantileTest}. */
export interface QuantileTestResult {
  /** Count statistic `T1` (number <= q) or `T2` (number < q). */
  statistic: number;
  /** `1` when `statistic` is `T1`, `2` when `statistic` is `T2` (matches SciPy). */
  statisticType: 1 | 2;
  /** Exact binomial p-value. */
  pValue: number;
  /** Order-statistic confidence interval for the population `p`-quantile. */
  confidenceInterval: (
    confidenceLevel?: number,
    alternative?: TestAlternative
  ) => { low: number; high: number };
}

const QUANTILE_TEST_ALLOWED_KEYS = new Set(['q', 'p', 'alternative']);

/** Exact Binomial(n, p) CDF P(Y <= k) and SF P(Y >= k). */
function _binomCdfSf(k: number, n: number, p: number): { cdf: number; sf: number } {
  const pmf = (j: number): number =>
    Math.exp(
      _lgamma(n + 1) -
        _lgamma(j + 1) -
        _lgamma(n - j + 1) +
        j * Math.log(p) +
        (n - j) * Math.log1p(-p)
    );
  let cdf = 0;
  let sf = 0;
  const hiCdf = Math.min(n, Math.floor(k));
  for (let j = 0; j <= hiCdf; j++) cdf += pmf(j);
  const loSf = Math.max(0, Math.ceil(k));
  for (let j = loSf; j <= n; j++) sf += pmf(j);
  return { cdf: Math.min(1, cdf), sf: Math.min(1, sf) };
}

/** Smallest integer `k` in `[0, n]` with Binomial(n, p).cdf(k) >= target. */
function _binomPpf(target: number, n: number, p: number): number {
  if (target <= 0) return 0;
  if (target >= 1) return n;
  const logP = Math.log(p);
  const log1mP = Math.log1p(-p);
  const lfN = _lgamma(n + 1);
  let cum = 0;
  for (let j = 0; j <= n; j++) {
    cum += Math.exp(lfN - _lgamma(j + 1) - _lgamma(n - j + 1) + j * logP + (n - j) * log1mP);
    if (cum >= target) return j;
  }
  return n;
}

/**
 * Nonparametric exact test for whether the population `p`-quantile equals `q`
 * (`scipy.stats.quantile_test`), with order-statistic confidence intervals.
 */
export function quantileTest(
  x: Vec | VectorMatrix,
  opts?: QuantileTestOptions
): QuantileTestResult {
  _assertAllowedOptionKeys('quantileTest', opts, QUANTILE_TEST_ALLOWED_KEYS);
  const alternative = _assertAlternative('quantileTest', opts?.alternative);
  const qRaw: unknown = opts?.q;
  let q = 0;
  if (qRaw !== undefined) {
    if (typeof qRaw !== 'number' || !Number.isFinite(qRaw)) {
      throw new TypeError('quantileTest: q must be a finite number');
    }
    q = qRaw;
  }
  const pRaw: unknown = opts?.p;
  let pStar = 0.5;
  if (pRaw !== undefined) {
    if (typeof pRaw !== 'number' || !(pRaw > 0 && pRaw < 1)) {
      throw new RangeError('quantileTest: p must be a number in (0, 1)');
    }
    pStar = pRaw;
  }

  const data = numberVector('quantileTest', x);
  const n = data.length;
  if (n < 1) throw new RangeError('quantileTest: sample must be non-empty');
  if (hasNaN(data)) {
    return {
      statistic: NaN,
      statisticType: 1,
      pValue: NaN,
      confidenceInterval: () => ({ low: NaN, high: NaN }),
    };
  }

  // Conover (1999) / SciPy convention:
  // T1 = #{x_i <= q}, T2 = #{x_i < q}
  // H1: 'greater' (quantile > q) => small T1 => P(Y <= T1)
  // H1: 'less'    (quantile < q) => large T2 => P(Y >= T2)
  let t1 = 0;
  let t2 = 0;
  for (let i = 0; i < n; i++) {
    if (data[i] <= q) t1++;
    if (data[i] < q) t2++;
  }

  const pGreater = _binomCdfSf(t1, n, pStar).cdf;
  const pLess = _binomCdfSf(t2, n, pStar).sf;

  let statistic: number;
  let statisticType: 1 | 2;
  let pValue: number;

  if (alternative === 'greater') {
    statistic = t1;
    statisticType = 1;
    pValue = pGreater;
  } else if (alternative === 'less') {
    statistic = t2;
    statisticType = 2;
    pValue = pLess;
  } else {
    if (pGreater > pLess) {
      statistic = t2;
      statisticType = 2;
      pValue = Math.min(1, 2 * pLess);
    } else {
      statistic = t1;
      statisticType = 1;
      pValue = Math.min(1, 2 * pGreater);
    }
  }

  const sorted = data.slice().sort((a, b) => a - b);

  const confidenceInterval = (
    confidenceLevel = 0.95,
    ciAlternative: TestAlternative = alternative
  ): { low: number; high: number } => {
    _assertAlternative('quantileTest.confidenceInterval', ciAlternative);
    if (typeof confidenceLevel !== 'number' || !(confidenceLevel > 0 && confidenceLevel < 1)) {
      throw new RangeError('quantileTest.confidenceInterval: confidenceLevel must be in (0, 1)');
    }
    const alpha = ciAlternative === 'two-sided' ? (1 - confidenceLevel) / 2 : 1 - confidenceLevel;
    // Lower order-statistic index r (1-based) such that P(Y <= r - 1) <= alpha
    // Upper order-statistic index s (1-based) such that P(Y >= s) <= alpha (i.e. P(Y <= s - 1) >= 1 - alpha)
    let low = -Infinity;
    let high = Infinity;
    if (ciAlternative === 'two-sided' || ciAlternative === 'greater') {
      const kLow = _binomPpf(alpha, n, pStar);
      // Verify strict boundary matching SciPy _quantile_test_ci
      const rIdx = _binomCdfSf(kLow, n, pStar).cdf > alpha ? kLow - 1 : kLow;
      if (rIdx >= 0 && rIdx < n) low = sorted[rIdx];
    }
    if (ciAlternative === 'two-sided' || ciAlternative === 'less') {
      const kHigh = _binomPpf(1 - alpha, n, pStar);
      if (kHigh >= 0 && kHigh < n) high = sorted[kHigh];
    }
    return { low, high };
  };

  return { statistic, statisticType, pValue, confidenceInterval };
}
