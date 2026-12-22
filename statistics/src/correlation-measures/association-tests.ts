/**
 * Parametric, nonparametric, rank, ordinal, and multiscale association tests (#1686 STAT-5):
 *
 * - {@link blomqvistBetaTest}: Blomqvist medial correlation test (`Mathematica: BlomqvistBetaTest`)
 * - {@link chatterjeexi}: Chatterjee ξ rank independence coefficient & test (`scipy.stats.chatterjeexi`)
 * - {@link goodmanKruskalGammaTest}: Goodman–Kruskal γ ordinal association test (`Mathematica: GoodmanKruskalGammaTest`)
 * - {@link hoeffdingDTest}: Hoeffding's D test of independence (`Mathematica: HoeffdingDTest`)
 * - {@link multiscaleGraphcorr}: Multiscale Graph Correlation independence test (`scipy.stats.multiscale_graphcorr`)
 * - {@link pearsonCorrelationTest}: Pearson correlation test with ρ₀ and Fisher-z CI (`Mathematica: PearsonCorrelationTest`)
 * - {@link pointbiserialr}: Point-biserial correlation coefficient & test (`scipy.stats.pointbiserialr`)
 * - {@link somersd}: Somers' D asymmetric ordinal association test (`scipy.stats.somersd`)
 * - {@link spearmanRankTest}: Spearman rank correlation test (`Mathematica: SpearmanRankTest`)
 * - {@link spearmanrho}: Spearman ρ test with asymptotic or permutation p-value (`scipy.stats.spearmanrho`)
 * - {@link weightedtau}: Weighted Kendall's τ rank correlation (`scipy.stats.weightedtau`)
 */
import { mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { betaincScalar } from '@danielsimonjr/mathts-core/special';
import { rankdata, spearman } from '@danielsimonjr/mathts-statistics/kernels';
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { betaQuantile, normalQuantile } from '../distribution-functions/cdf-quantile.js';
import { binomialTest } from '../tests-of-significance/paired-and-proportions.js';
import { permutationTest } from '../tests-of-significance/confidence-and-resampling.js';
import {
  _assertAllowedOptionKeys,
  _assertAlternative,
  _mean,
  _shuffle,
  _tPValueAlt,
  _zPValue,
  type TestAlternative,
} from '../tests-of-significance/shared.js';
import { pearsonr } from './correlation-tests.js';

type Vec = readonly number[] | Float64Array;

/** Basic correlation / association test result. */
export interface AssociationTestResult {
  statistic: number;
  pValue: number;
}

// =============================================================================
// 1. blomqvistBetaTest (Mathematica: BlomqvistBetaTest)
// =============================================================================

/** Options for {@link blomqvistBetaTest}. */
export interface BlomqvistBetaOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

const BLOMQVIST_ALLOWED_KEYS = new Set(['alternative']);

function _medianArr(arr: readonly number[]): number {
  const s = arr.slice().sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 === 1 ? s[m] : 0.5 * (s[m - 1] + s[m]);
}

/**
 * Blomqvist's medial (quadrant) correlation coefficient β and exact binomial test of
 * independence (Mathematica `BlomqvistBetaTest`).
 *
 * Points strictly in quadrants I & III relative to `(median(x), median(y))` count as
 * concordant (`n1`), and points in quadrants II & IV count as discordant (`n2`).
 * `beta = (n1 - n2) / (n1 + n2)`.
 */
export function blomqvistBetaTest(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: BlomqvistBetaOptions
): AssociationTestResult {
  _assertAllowedOptionKeys('blomqvistBetaTest', opts, BLOMQVIST_ALLOWED_KEYS);
  const alternative = _assertAlternative('blomqvistBetaTest', opts?.alternative);

  const xa = numberVector('blomqvistBetaTest', x);
  const ya = numberVector('blomqvistBetaTest', y);
  const n = xa.length;
  if (n !== ya.length) {
    throw new RangeError('blomqvistBetaTest: x and y must have equal length');
  }
  if (n < 2) throw new RangeError('blomqvistBetaTest: need at least 2 observations');
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  const mx = _medianArr(xa);
  const my = _medianArr(ya);
  let n1 = 0;
  let n2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xa[i] - mx;
    const dy = ya[i] - my;
    if (dx === 0 || dy === 0) continue;
    if (dx * dy > 0) n1++;
    else n2++;
  }
  const total = n1 + n2;
  if (total === 0) return { statistic: 0, pValue: 1 };
  const beta = (n1 - n2) / total;
  const pValue = binomialTest(n1, total, 0.5, { alternative }).pValue;
  return { statistic: beta, pValue };
}

// =============================================================================
// 2. chatterjeexi (scipy.stats.chatterjeexi)
// =============================================================================

/** Options for {@link chatterjeexi}. */
export interface ChatterjeeXiOptions {
  /** Assume `y` is drawn from a continuous distribution (no ties; default `false`). */
  yContinuous?: boolean;
  /** P-value method: `'asymptotic'` (default) or `'permutation'`. */
  method?: 'asymptotic' | 'permutation';
  /** Number of permutations when `method === 'permutation'` (default `9999`). */
  resamples?: number;
  /** Deterministic PRNG seed for permutation mode. */
  seed?: number;
}

const XI_ALLOWED_KEYS = new Set(['yContinuous', 'method', 'resamples', 'seed']);

/** Compute max-ranks (number of elements <= v) matching `scipy.stats.rankdata(v, method='max')`. */
function _rankdataMax(arr: readonly number[]): Float64Array {
  const n = arr.length;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => arr[a] - arr[b]);
  const ranks = new Float64Array(n);
  let i = 0;
  while (i < n) {
    let j = i + 1;
    while (j < n && arr[order[j]] === arr[order[i]]) j++;
    for (let k = i; k < j; k++) ranks[order[k]] = j;
    i = j;
  }
  return ranks;
}

function _xiCore(
  x: readonly number[],
  y: readonly number[],
  yContinuous: boolean
): { xi: number; r: Float64Array; l: Float64Array } {
  const n = x.length;
  // Rearrange y in order of ascending x.
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => x[a] - x[b]);
  const yOrd = order.map((idx) => y[idx]);
  const r = _rankdataMax(yOrd);
  const l = _rankdataMax(yOrd.map((v) => -v));

  let num = 0;
  for (let i = 0; i < n - 1; i++) num += Math.abs(r[i + 1] - r[i]);

  let xi: number;
  if (yContinuous) {
    xi = 1 - (3 * num) / (n * n - 1);
  } else {
    let den = 0;
    for (let i = 0; i < n; i++) den += l[i] * (n - l[i]);
    den *= 2;
    xi = den === 0 ? NaN : 1 - (n * num) / den;
  }
  return { xi, r, l };
}

/**
 * Chatterjee's ξ rank correlation coefficient and one-sided (`'greater'`) test of
 * independence (`scipy.stats.chatterjeexi`, Chatterjee 2021).
 */
export function chatterjeexi(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: ChatterjeeXiOptions
): AssociationTestResult {
  _assertAllowedOptionKeys('chatterjeexi', opts, XI_ALLOWED_KEYS);
  const yContRaw: unknown = opts?.yContinuous;
  let yContinuous = false;
  if (yContRaw !== undefined) {
    if (typeof yContRaw !== 'boolean') {
      throw new TypeError('chatterjeexi: yContinuous must be a boolean');
    }
    yContinuous = yContRaw;
  }
  const methodRaw: unknown = opts?.method;
  let method: 'asymptotic' | 'permutation' = 'asymptotic';
  if (methodRaw !== undefined) {
    if (methodRaw !== 'asymptotic' && methodRaw !== 'permutation') {
      throw new TypeError(
        `chatterjeexi: method must be 'asymptotic' or 'permutation' (got ${JSON.stringify(methodRaw)})`
      );
    }
    method = methodRaw;
  }

  const xa = numberVector('chatterjeexi', x);
  const ya = numberVector('chatterjeexi', y);
  const n = xa.length;
  if (n !== ya.length) throw new RangeError('chatterjeexi: x and y must have equal length');
  if (n < 2) return { statistic: NaN, pValue: NaN };
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  const { xi, r, l } = _xiCore(xa, ya, yContinuous);
  if (Number.isNaN(xi)) return { statistic: NaN, pValue: NaN };

  if (method === 'permutation') {
    const res = permutationTest([ya], (yPerm) => _xiCore(xa, yPerm, yContinuous).xi, {
      permutationType: 'pairings',
      alternative: 'greater',
      resamples: opts?.resamples ?? 9999,
      seed: opts?.seed,
    });
    return { statistic: xi, pValue: res.pValue };
  }

  let std: number;
  if (yContinuous) {
    std = Math.sqrt(0.4) / Math.sqrt(n);
  } else {
    const u = Float64Array.from(r).sort();
    let vCum = 0;
    let an = 0;
    let bn = 0;
    let cn = 0;
    let dn = 0;
    for (let idx = 0; idx < n; idx++) {
      const i = idx + 1;
      const ui = u[idx];
      vCum += ui;
      const w = 2 * n - 2 * i + 1;
      an += w * ui * ui;
      const termB = vCum + (n - i) * ui;
      bn += termB * termB;
      cn += w * ui;
      dn += l[idx] * (n - l[idx]);
    }
    const n3 = n * n * n;
    const n4 = n3 * n;
    const n5 = n4 * n;
    an /= n4;
    bn /= n5;
    cn /= n3;
    dn /= n3;
    const tau2 = (an - 2 * bn + cn * cn) / (dn * dn);
    std = Math.sqrt(tau2) / Math.sqrt(n);
  }

  const pValue = _zPValue(xi / std, 'greater');
  return { statistic: xi, pValue };
}

// =============================================================================
// 3. somersd (scipy.stats.somersd) & 4. goodmanKruskalGammaTest
// =============================================================================

/** Options for {@link somersd} and {@link goodmanKruskalGammaTest}. */
export interface OrdinalAssociationOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

/** Result of {@link somersd}. */
export interface SomersDResult {
  statistic: number;
  pValue: number;
  table: number[][];
}

const ORDINAL_ALLOWED_KEYS = new Set(['alternative']);

/** Build sorted-level 2D contingency table from two equal-length 1D numeric vectors. */
function _numericContingencyTable(x: readonly number[], y: readonly number[]): number[][] {
  const xLevels = [...new Set(x)].sort((a, b) => a - b);
  const yLevels = [...new Set(y)].sort((a, b) => a - b);
  const xMap = new Map<number, number>();
  const yMap = new Map<number, number>();
  xLevels.forEach((v, i) => xMap.set(v, i));
  yLevels.forEach((v, j) => yMap.set(v, j));
  const table: number[][] = Array.from({ length: xLevels.length }, () =>
    new Array<number>(yLevels.length).fill(0)
  );
  for (let k = 0; k < x.length; k++) {
    const i = xMap.get(x[k]);
    const j = yMap.get(y[k]);
    if (i !== undefined && j !== undefined) table[i][j]++;
  }
  return table;
}

/**
 * Compute concordant/discordant totals `P`, `Q`, and the exact variance sum
 * `sum_{i,j} A_ij * (A_ij^+ - D_ij^-)^2` on an `r × s` contingency table.
 */
function _concordanceStats(table: readonly (readonly number[])[]): {
  P: number;
  Q: number;
  N: number;
  sumRowSq: number;
  sumAD2: number;
} {
  const r = table.length;
  const s = table[0].length;
  // 2D prefix sums for O(1) sub-rectangle queries.
  const pref: number[][] = Array.from({ length: r + 1 }, () => new Array<number>(s + 1).fill(0));
  let N = 0;
  let sumRowSq = 0;
  for (let i = 0; i < r; i++) {
    let rowSum = 0;
    for (let j = 0; j < s; j++) {
      const v = table[i][j];
      rowSum += v;
      pref[i + 1][j + 1] = v + pref[i][j + 1] + pref[i + 1][j] - pref[i][j];
    }
    N += rowSum;
    sumRowSq += rowSum * rowSum;
  }
  const rect = (r1: number, c1: number, r2: number, c2: number): number => {
    if (r1 >= r2 || c1 >= c2) return 0;
    return pref[r2][c2] - pref[r1][c2] - pref[r2][c1] + pref[r1][c1];
  };

  let P = 0;
  let Q = 0;
  let sumAD2 = 0;
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < s; j++) {
      const a = table[i][j];
      if (a === 0) continue;
      // Concordant with (i, j): strictly upper-left + strictly lower-right
      const conc = rect(0, 0, i, j) + rect(i + 1, j + 1, r, s);
      // Discordant with (i, j): strictly upper-right + strictly lower-left
      const disc = rect(0, j + 1, i, s) + rect(i + 1, 0, r, j);
      P += a * conc;
      Q += a * disc;
      const diff = conc - disc;
      sumAD2 += a * diff * diff;
    }
  }
  return { P, Q, N, sumRowSq, sumAD2 };
}

/**
 * Somers' D asymmetric measure of ordinal association `D(Y | X)` and asymptotic
 * significance test (`scipy.stats.somersd`).
 *
 * Accepts either two equal-length 1D vectors `(x, y, opts?)` or a single 2D contingency
 * table `(table, opts?)`.
 */
export function somersd(
  xOrTable: Vec | VectorMatrix | NativeMatrixInput<readonly (readonly number[])[]>,
  yOrOpts?: Vec | VectorMatrix | OrdinalAssociationOptions,
  optsArg?: OrdinalAssociationOptions
): SomersDResult {
  const is2DTable =
    Array.isArray(xOrTable) &&
    xOrTable.length > 0 &&
    (Array.isArray(xOrTable[0]) || ArrayBuffer.isView(xOrTable[0]));

  let table: number[][];
  let opts: OrdinalAssociationOptions | undefined;

  if (is2DTable) {
    if (optsArg !== undefined) {
      throw new TypeError('somersd: unexpected third argument when first argument is a 2D table');
    }
    opts = yOrOpts as OrdinalAssociationOptions | undefined;
    _assertAllowedOptionKeys('somersd', opts, ORDINAL_ALLOWED_KEYS);
    const raw = nativeMatrixRows(xOrTable as NativeMatrixInput<readonly (readonly number[])[]>);
    if (raw.length === 0 || raw.some((row) => row.length !== raw[0].length)) {
      throw new RangeError('somersd: contingency table must be rectangular and non-empty');
    }
    let nonZero = 0;
    for (const row of raw) {
      for (const v of row) {
        if (!Number.isInteger(v) || v < 0) {
          throw new RangeError('somersd: contingency table entries must be non-negative integers');
        }
        if (v > 0) nonZero++;
      }
    }
    if (nonZero < 2) {
      throw new RangeError('somersd: at least two table entries must be nonzero');
    }
    table = raw.map((row) => row.slice());
  } else {
    opts = optsArg;
    _assertAllowedOptionKeys('somersd', opts, ORDINAL_ALLOWED_KEYS);
    const xa = numberVector('somersd', xOrTable as Vec | VectorMatrix);
    const ya = numberVector('somersd', yOrOpts as Vec | VectorMatrix);
    if (xa.length !== ya.length) {
      throw new RangeError('somersd: rankings must be of equal length');
    }
    if (xa.length < 2 || hasNaN(xa) || hasNaN(ya)) {
      return { statistic: NaN, pValue: NaN, table: [] };
    }
    table = _numericContingencyTable(xa, ya);
  }

  const alternative = _assertAlternative('somersd', opts?.alternative);
  if (table.length <= 1 || table[0].length <= 1) {
    return { statistic: NaN, pValue: NaN, table };
  }

  const { P, Q, N, sumRowSq, sumAD2 } = _concordanceStats(table);
  const denom = N * N - sumRowSq;
  const d = denom === 0 ? NaN : (P - Q) / denom;
  const S = sumAD2 - ((P - Q) * (P - Q)) / N;
  const z = S > 0 ? (P - Q) / Math.sqrt(4 * S) : P - Q === 0 ? NaN : Math.sign(P - Q) * Infinity;
  const pValue = _zPValue(z, alternative);
  return { statistic: d, pValue, table };
}

/** Result of {@link goodmanKruskalGammaTest}. */
export interface GoodmanKruskalGammaResult {
  statistic: number;
  pValue: number;
  zStatistic: number;
}

/**
 * Goodman and Kruskal's γ rank correlation statistic `(C - D) / (C + D)` and asymptotic
 * significance test (Mathematica `GoodmanKruskalGammaTest`).
 */
export function goodmanKruskalGammaTest(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: OrdinalAssociationOptions
): GoodmanKruskalGammaResult {
  _assertAllowedOptionKeys('goodmanKruskalGammaTest', opts, ORDINAL_ALLOWED_KEYS);
  const alternative = _assertAlternative('goodmanKruskalGammaTest', opts?.alternative);

  const xa = numberVector('goodmanKruskalGammaTest', x);
  const ya = numberVector('goodmanKruskalGammaTest', y);
  if (xa.length !== ya.length) {
    throw new RangeError('goodmanKruskalGammaTest: x and y must have equal length');
  }
  if (xa.length < 2) {
    throw new RangeError('goodmanKruskalGammaTest: need at least 2 observations');
  }
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN, zStatistic: NaN };

  const table = _numericContingencyTable(xa, ya);
  const { P, Q, N, sumAD2 } = _concordanceStats(table);
  const totalCD = P + Q;
  if (totalCD === 0) return { statistic: NaN, pValue: NaN, zStatistic: NaN };
  const gamma = (P - Q) / totalCD;
  // Exact null variance of (P - Q) matches Agresti / SAS / Wolfram ASE0 = 2*sqrt(S) / (P + Q).
  const S = sumAD2 - ((P - Q) * (P - Q)) / N;
  const z = S > 0 ? (P - Q) / Math.sqrt(4 * S) : gamma === 0 ? 0 : Math.sign(gamma) * Infinity;
  return { statistic: gamma, pValue: _zPValue(z, alternative), zStatistic: z };
}

// =============================================================================
// 5. hoeffdingDTest (Mathematica: HoeffdingDTest)
// =============================================================================

// Tabulated Blum–Kiefer–Rosenblatt (1961) asymptotic survival probabilities for B = n*D/2 + 1/36
// (also used in R Hmisc::hoeffd & Wolfram Language HoeffdingDTest).
const BKR_TABLE: readonly [number, number][] = [
  [-0.02778, 1.0],
  [0.005, 0.9999],
  [0.01, 0.995],
  [0.015, 0.96],
  [0.02, 0.87],
  [0.025, 0.735],
  [0.03, 0.596],
  [0.035, 0.47],
  [0.04, 0.365],
  [0.045, 0.281],
  [0.05, 0.215],
  [0.058, 0.14],
  [0.064, 0.1],
  [0.075, 0.058],
  [0.079, 0.05],
  [0.09, 0.03],
  [0.105, 0.016],
  [0.119, 0.01],
  [0.14, 0.005],
  [0.17, 0.002],
  [0.2, 0.001],
  [0.25, 0.0003],
  [0.32, 0.00005],
];

function _hoeffdingAsymptoticP(dStat: number, n: number): number {
  const b = (n * dStat) / 2 + 1 / 36;
  if (b <= BKR_TABLE[0][0]) return 1;
  const last = BKR_TABLE.length - 1;
  if (b >= BKR_TABLE[last][0]) {
    // Exponential tail extrapolation matching BKR leading eigenvalue pi^4 / 2
    const [b0, p0] = BKR_TABLE[last];
    return Math.max(0, p0 * Math.exp(-24.67 * (b - b0)));
  }
  for (let i = 0; i < last; i++) {
    const [x0, y0] = BKR_TABLE[i];
    const [x1, y1] = BKR_TABLE[i + 1];
    if (b >= x0 && b <= x1) {
      const t = (b - x0) / (x1 - x0);
      return Math.exp(Math.log(y0) + t * (Math.log(y1) - Math.log(y0)));
    }
  }
  return 0;
}

/**
 * Hoeffding's D nonparametric test of statistical independence (Hoeffding 1948;
 * Mathematica `HoeffdingDTest`). Detects arbitrary non-monotonic dependence.
 *
 * Requires at least 5 observations. Returns `{ statistic: D, pValue }` with `D` in `[-0.5, 1]`.
 */
export function hoeffdingDTest(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix
): AssociationTestResult {
  const xa = numberVector('hoeffdingDTest', x);
  const ya = numberVector('hoeffdingDTest', y);
  const n = xa.length;
  if (n !== ya.length) throw new RangeError('hoeffdingDTest: x and y must have equal length');
  if (n < 5) throw new RangeError('hoeffdingDTest: need at least 5 observations');
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  const R = rankdata(xa);
  const S = rankdata(ya);
  const Q = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    let q = 1;
    const xi = xa[i];
    const yi = ya[i];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      if (xa[j] < xi && ya[j] < yi) q += 1;
      else if (xa[j] === xi && ya[j] < yi) q += 0.5;
      else if (xa[j] < xi && ya[j] === yi) q += 0.5;
      else if (xa[j] === xi && ya[j] === yi) q += 0.25;
    }
    Q[i] = q;
  }

  let d1 = 0;
  let d2 = 0;
  let d3 = 0;
  for (let i = 0; i < n; i++) {
    const q1 = Q[i] - 1;
    const q2 = Q[i] - 2;
    const r1 = R[i] - 1;
    const r2 = R[i] - 2;
    const s1 = S[i] - 1;
    const s2 = S[i] - 2;
    d1 += q1 * q2;
    d2 += r1 * r2 * s1 * s2;
    d3 += r2 * s2 * q1;
  }

  const D =
    (30 * ((n - 2) * (n - 3) * d1 + d2 - 2 * (n - 2) * d3)) /
    (n * (n - 1) * (n - 2) * (n - 3) * (n - 4));
  return { statistic: D, pValue: _hoeffdingAsymptoticP(D, n) };
}

// =============================================================================
// 6. multiscaleGraphcorr (scipy.stats.multiscale_graphcorr)
// =============================================================================

/** Options for {@link multiscaleGraphcorr}. */
export interface MultiscaleGraphcorrOptions {
  /** Number of permutation replicates (default `1000`, matching SciPy). */
  reps?: number;
  /** Deterministic PRNG seed. */
  seed?: number;
}

/** Result of {@link multiscaleGraphcorr}. */
export interface MultiscaleGraphcorrResult {
  statistic: number;
  pValue: number;
  optimalScale: [number, number];
  localCorrelations: number[][];
}

const MGC_ALLOWED_KEYS = new Set(['reps', 'seed']);

function _to2DPoints(
  fn: string,
  input: Vec | NativeMatrixInput<readonly (readonly number[])[]>
): number[][] {
  if (
    Array.isArray(input) &&
    input.length > 0 &&
    (Array.isArray(input[0]) || ArrayBuffer.isView(input[0]))
  ) {
    return nativeMatrixRows(input as NativeMatrixInput<readonly (readonly number[])[]>).map((r) =>
      r.slice()
    );
  }
  const vec = numberVector(fn, input as Vec | VectorMatrix);
  return vec.map((v) => [v]);
}

/** Compute Euclidean pairwise distance matrix for `n` points. */
function _pairwiseDist(pts: readonly (readonly number[])[]): Float64Array {
  const n = pts.length;
  const d = pts[0].length;
  const dist = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let sq = 0;
      for (let c = 0; c < d; c++) {
        const diff = pts[i][c] - pts[j][c];
        sq += diff * diff;
      }
      const val = Math.sqrt(sq);
      dist[i * n + j] = val;
      dist[j * n + i] = val;
    }
  }
  return dist;
}

/** MGC column-centering and column-wise ranking of a distance matrix. */
function _mgcCenterAndRank(
  dist: Float64Array,
  n: number
): {
  centered: Float64Array;
  ranks: Int32Array;
  maxRank: number;
} {
  // MGC centers each column excluding diagonal (mean of non-diagonal entries = sum / (n - 1)),
  // with diagonal set to 0, matching SciPy `_local_correlations`.
  const centered = new Float64Array(n * n);
  const ranks = new Int32Array(n * n);
  let maxRank = 1;
  const col = new Array<number>(n);

  for (let j = 0; j < n; j++) {
    let colSum = 0;
    for (let i = 0; i < n; i++) {
      const v = dist[i * n + j];
      col[i] = v;
      colSum += v;
    }
    const meanCol = colSum / (n - 1);
    for (let i = 0; i < n; i++) {
      centered[i * n + j] = i === j ? 0 : dist[i * n + j] - meanCol;
    }
    // 1-based ordinal rank per column with ties getting min rank (matching SciPy `rankdata(..., 'max')` / unique)
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => col[a] - col[b]);
    let rank = 1;
    let i = 0;
    while (i < n) {
      let end = i + 1;
      while (end < n && col[order[end]] === col[order[i]]) end++;
      for (let t = i; t < end; t++) ranks[order[t] * n + j] = rank;
      if (rank > maxRank) maxRank = rank;
      rank++;
      i = end;
    }
  }
  // Subtract row means of A0 (keeping diagonal = -rowMean), matching SciPy MGC centering.
  for (let i = 0; i < n; i++) {
    let rowSum = 0;
    for (let j = 0; j < n; j++) rowSum += centered[i * n + j];
    const rowMean = rowSum / n;
    for (let j = 0; j < n; j++) centered[i * n + j] -= rowMean;
  }
  return { centered, ranks, maxRank };
}

/** Compute the local correlation map `C[k][l]` (k = 0..maxRx-1, l = 0..maxRy-1) for MGC. */
function _mgcLocalCorrMap(
  ax: Float64Array,
  rx: Int32Array,
  maxRx: number,
  ay: Float64Array,
  ry: Int32Array,
  maxRy: number,
  n: number
): number[][] {
  // Accumulate cov(k, l), varX(k), varY(l) via 2D prefix sums in O(n^2 + maxRx*maxRy).
  const cov = new Float64Array(maxRx * maxRy);
  const varX = new Float64Array(maxRx);
  const varY = new Float64Array(maxRy);

  for (let idx = 0; idx < n * n; idx++) {
    const kx = rx[idx] - 1;
    const ly = ry[idx] - 1;
    const a = ax[idx];
    const b = ay[idx];
    cov[kx * maxRy + ly] += a * b;
    varX[kx] += a * a;
    varY[ly] += b * b;
  }

  // Prefix sums along k and l
  for (let k = 1; k < maxRx; k++) varX[k] += varX[k - 1];
  for (let l = 1; l < maxRy; l++) varY[l] += varY[l - 1];
  for (let k = 0; k < maxRx; k++) {
    for (let l = 1; l < maxRy; l++) {
      cov[k * maxRy + l] += cov[k * maxRy + (l - 1)];
    }
  }
  for (let k = 1; k < maxRx; k++) {
    for (let l = 0; l < maxRy; l++) {
      cov[k * maxRy + l] += cov[(k - 1) * maxRy + l];
    }
  }

  // Row 0 / col 0 (scale k=1 or l=1) stay 0 matching SciPy `_local_correlations` shape (maxRx, maxRy).
  const map: number[][] = Array.from({ length: maxRx }, () => new Array<number>(maxRy).fill(0));
  const startK = maxRx > 1 ? 1 : 0;
  const startL = maxRy > 1 ? 1 : 0;
  for (let k = startK; k < maxRx; k++) {
    const vx = varX[k];
    for (let l = startL; l < maxRy; l++) {
      const denom = Math.sqrt(vx * varY[l]);
      map[k][l] = denom > 0 ? cov[k * maxRy + l] / denom : 0;
    }
  }
  return map;
}

/** Smooth MGC map by thresholding & largest 4-connected component (matching SciPy `_threshold_mgc_map` + `_smooth_mgc_map`). */
function _mgcSmoothStat(
  map: readonly (readonly number[])[],
  sampSize: number
): {
  stat: number;
  optScale: [number, number];
} {
  const m = map.length;
  const n = map[0].length;
  const globalStat = map[m - 1][n - 1];
  if (m === 1 || n === 1) return { stat: globalStat, optScale: [m, n] };

  const perSig = 1 - 0.02 / sampSize;
  const ab = (sampSize * (sampSize - 3)) / 4 - 0.5;
  const betaThresh = ab > 0 ? betaQuantile(perSig, ab, ab) * 2 - 1 : globalStat;
  const threshold = Math.max(betaThresh, globalStat);

  // Label 4-connected components where map[r][c] > threshold
  const labels = new Int32Array(m * n);
  let curLabel = 0;
  let bestLabel = 0;
  let bestSize = 0;
  const queueR = new Int32Array(m * n);
  const queueC = new Int32Array(m * n);

  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (labels[r * n + c] !== 0 || !(map[r][c] > threshold)) continue;
      curLabel++;
      let head = 0;
      let tail = 0;
      queueR[tail] = r;
      queueC[tail] = c;
      tail++;
      labels[r * n + c] = curLabel;
      while (head < tail) {
        const cr = queueR[head];
        const cc = queueC[head];
        head++;
        const nbrs = [
          [cr - 1, cc],
          [cr + 1, cc],
          [cr, cc - 1],
          [cr, cc + 1],
        ];
        for (const [nr, nc] of nbrs) {
          if (
            nr >= 0 &&
            nr < m &&
            nc >= 0 &&
            nc < n &&
            labels[nr * n + nc] === 0 &&
            map[nr][nc] > threshold
          ) {
            labels[nr * n + nc] = curLabel;
            queueR[tail] = nr;
            queueC[tail] = nc;
            tail++;
          }
        }
      }
      if (tail > bestSize) {
        bestSize = tail;
        bestLabel = curLabel;
      }
    }
  }

  let stat = globalStat;
  let optScale: [number, number] = [m, n];
  const minArea = Math.ceil(0.02 * Math.max(m, n)) * Math.min(m, n);
  if (bestSize >= minArea && bestLabel > 0) {
    let maxCorr = -Infinity;
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < n; c++) {
        if (labels[r * n + c] === bestLabel && map[r][c] > maxCorr) {
          maxCorr = map[r][c];
        }
      }
    }
    if (maxCorr >= stat) {
      stat = maxCorr;
      let bestFlat = -1;
      for (let r = 0; r < m; r++) {
        for (let c = 0; c < n; c++) {
          if (labels[r * n + c] === bestLabel && map[r][c] >= maxCorr) {
            const flat = r * n + c;
            if (flat > bestFlat) bestFlat = flat;
          }
        }
      }
      optScale = [Math.floor(bestFlat / n) + 1, (bestFlat % n) + 1];
    }
  }
  return { stat, optScale };
}

/**
 * Multiscale Graph Correlation (MGC) nonparametric independence test
 * (`scipy.stats.multiscale_graphcorr`). Detects linear, nonlinear, and high-dimensional
 * relationships across local and global neighborhood scales.
 */
export function multiscaleGraphcorr(
  xInput: Vec | NativeMatrixInput<readonly (readonly number[])[]>,
  yInput: Vec | NativeMatrixInput<readonly (readonly number[])[]>,
  opts?: MultiscaleGraphcorrOptions
): MultiscaleGraphcorrResult {
  _assertAllowedOptionKeys('multiscaleGraphcorr', opts, MGC_ALLOWED_KEYS);
  const reps = opts?.reps ?? 1000;
  if (typeof reps !== 'number' || !Number.isInteger(reps) || reps < 0) {
    throw new RangeError('multiscaleGraphcorr: reps must be a non-negative integer');
  }
  const rng = opts?.seed !== undefined ? _makeMulberry32(opts.seed) : Math.random;

  const xPts = _to2DPoints('multiscaleGraphcorr', xInput);
  const yPts = _to2DPoints('multiscaleGraphcorr', yInput);
  const n = xPts.length;
  if (n !== yPts.length) {
    throw new RangeError('multiscaleGraphcorr: x and y must have the same number of observations');
  }
  if (n < 5) {
    throw new RangeError('multiscaleGraphcorr: need at least 5 observations');
  }
  if (xPts.some((r) => hasNaN(r)) || yPts.some((r) => hasNaN(r))) {
    return { statistic: NaN, pValue: NaN, optimalScale: [NaN, NaN], localCorrelations: [] };
  }

  const distX = _pairwiseDist(xPts);
  const distY = _pairwiseDist(yPts);
  const cx = _mgcCenterAndRank(distX, n);
  const cy = _mgcCenterAndRank(distY, n);
  const obsMap = _mgcLocalCorrMap(
    cx.centered,
    cx.ranks,
    cx.maxRank,
    cy.centered,
    cy.ranks,
    cy.maxRank,
    n
  );
  const { stat: obsStat, optScale } = _mgcSmoothStat(obsMap, n - 1);

  if (reps === 0) {
    return {
      statistic: obsStat,
      pValue: NaN,
      optimalScale: optScale,
      localCorrelations: obsMap,
    };
  }

  const permIdx = new Float64Array(n);
  for (let i = 0; i < n; i++) permIdx[i] = i;
  const permAy = new Float64Array(n * n);
  const permRy = new Int32Array(n * n);
  let countGe = 1;

  for (let rep = 0; rep < reps; rep++) {
    _shuffle(permIdx, rng);
    for (let i = 0; i < n; i++) {
      const pi = permIdx[i];
      for (let j = 0; j < n; j++) {
        const pj = permIdx[j];
        permAy[i * n + j] = cy.centered[pi * n + pj];
        permRy[i * n + j] = cy.ranks[pi * n + pj];
      }
    }
    const pMap = _mgcLocalCorrMap(cx.centered, cx.ranks, cx.maxRank, permAy, permRy, cy.maxRank, n);
    const { stat: pStat } = _mgcSmoothStat(pMap, n - 1);
    if (pStat >= obsStat - 1e-12) countGe++;
  }

  return {
    statistic: obsStat,
    pValue: countGe / (reps + 1),
    optimalScale: optScale,
    localCorrelations: obsMap,
  };
}

// =============================================================================
// 7. pearsonCorrelationTest (Mathematica: PearsonCorrelationTest)
// =============================================================================

/** Options for {@link pearsonCorrelationTest}. */
export interface PearsonCorrelationTestOptions {
  /** Hypothesized population correlation ρ₀ in `(-1, 1)` (default `0`). */
  rho0?: number;
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
  /** Confidence level for Fisher-z confidence interval (default `0.95`). */
  confidence?: number;
}

/** Result of {@link pearsonCorrelationTest}. */
export interface PearsonCorrelationTestResult {
  statistic: number;
  tStatistic: number;
  pValue: number;
  degreesOfFreedom: number;
  confidenceInterval: [number, number];
}

const PEARSON_TEST_ALLOWED_KEYS = new Set(['rho0', 'alternative', 'confidence']);

/**
 * Pearson product-moment correlation hypothesis test (Mathematica `PearsonCorrelationTest`).
 *
 * When `rho0 === 0` (default), uses the exact Beta/Student-t distribution (`df = n - 2`);
 * when `rho0 !== 0`, uses Fisher's z-transformation. Also returns the Fisher-z confidence interval.
 */
export function pearsonCorrelationTest(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: PearsonCorrelationTestOptions
): PearsonCorrelationTestResult {
  _assertAllowedOptionKeys('pearsonCorrelationTest', opts, PEARSON_TEST_ALLOWED_KEYS);
  const alternative = _assertAlternative('pearsonCorrelationTest', opts?.alternative);
  const rho0Raw: unknown = opts?.rho0;
  let rho0 = 0;
  if (rho0Raw !== undefined) {
    if (typeof rho0Raw !== 'number' || !(rho0Raw > -1 && rho0Raw < 1)) {
      throw new RangeError('pearsonCorrelationTest: rho0 must be in (-1, 1)');
    }
    rho0 = rho0Raw;
  }
  const confRaw: unknown = opts?.confidence;
  let confidence = 0.95;
  if (confRaw !== undefined) {
    if (typeof confRaw !== 'number' || !(confRaw > 0 && confRaw < 1)) {
      throw new RangeError('pearsonCorrelationTest: confidence must be in (0, 1)');
    }
    confidence = confRaw;
  }

  const xa = numberVector('pearsonCorrelationTest', x);
  const ya = numberVector('pearsonCorrelationTest', y);
  const n = xa.length;
  if (n !== ya.length) {
    throw new RangeError('pearsonCorrelationTest: x and y must have equal length');
  }
  if (n < 3) {
    throw new RangeError('pearsonCorrelationTest: need at least 3 observations');
  }
  if (hasNaN(xa) || hasNaN(ya)) {
    return {
      statistic: NaN,
      tStatistic: NaN,
      pValue: NaN,
      degreesOfFreedom: n - 2,
      confidenceInterval: [NaN, NaN],
    };
  }

  const base = pearsonr(xa, ya);
  const r = base.coefficient;
  const df = n - 2;
  const tStatistic = Math.abs(r) >= 1 ? Math.sign(r) * Infinity : r * Math.sqrt(df / (1 - r * r));

  let pValue: number;
  if (rho0 === 0) {
    const ab = n / 2 - 1;
    const u = (r + 1) / 2;
    if (alternative === 'two-sided') {
      pValue = base.pValue;
    } else if (alternative === 'less') {
      pValue = u <= 0 ? 0 : u >= 1 ? 1 : betaincScalar(ab, ab, u);
    } else {
      pValue = u >= 1 ? 0 : u <= 0 ? 1 : betaincScalar(ab, ab, 1 - u);
    }
  } else {
    if (n < 4) {
      throw new RangeError('pearsonCorrelationTest: Fisher z-test for rho0 != 0 requires n >= 4');
    }
    const zR = Math.atanh(Math.max(-1 + 1e-15, Math.min(1 - 1e-15, r)));
    const z0 = Math.atanh(rho0);
    const z = (zR - z0) * Math.sqrt(n - 3);
    pValue = _zPValue(z, alternative);
  }

  let ci: [number, number];
  if (n >= 4 && Number.isFinite(r) && Math.abs(r) < 1) {
    const zCrit = normalQuantile(1 - (1 - confidence) / 2);
    const zR = Math.atanh(r);
    const se = 1 / Math.sqrt(n - 3);
    ci = [Math.tanh(zR - zCrit * se), Math.tanh(zR + zCrit * se)];
  } else if (Math.abs(r) === 1) {
    ci = [r, r];
  } else {
    ci = [NaN, NaN];
  }

  return { statistic: r, tStatistic, pValue, degreesOfFreedom: df, confidenceInterval: ci };
}

// =============================================================================
// 8. pointbiserialr (scipy.stats.pointbiserialr)
// =============================================================================

/**
 * Point-biserial correlation coefficient and two-tailed p-value between a binary
 * variable `x` (boolean or two-valued numeric) and continuous variable `y`
 * (`scipy.stats.pointbiserialr`).
 */
export function pointbiserialr(
  x: Vec | readonly boolean[] | VectorMatrix,
  y: Vec | VectorMatrix
): AssociationTestResult {
  const xa: number[] =
    Array.isArray(x) && x.length > 0 && typeof x[0] === 'boolean'
      ? (x as readonly boolean[]).map((b) => (b ? 1 : 0))
      : numberVector('pointbiserialr', x as Vec | VectorMatrix);
  const ya = numberVector('pointbiserialr', y);
  if (xa.length !== ya.length) {
    throw new RangeError('pointbiserialr: x and y must have equal length');
  }
  if (xa.length < 2) {
    throw new RangeError('pointbiserialr: need at least 2 observations');
  }
  const res = pearsonr(xa, ya);
  return { statistic: res.coefficient, pValue: res.pValue };
}

// =============================================================================
// 9. spearmanrho (scipy.stats.spearmanrho) & 10. spearmanRankTest
// =============================================================================

/** Options for {@link spearmanrho} and {@link spearmanRankTest}. */
export interface SpearmanRhoOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
  /** P-value method: `'asymptotic'` (default, exact Beta/t on ranks) or `'permutation'`. */
  method?: 'asymptotic' | 'permutation';
  /** Number of permutations when `method === 'permutation'` (default `9999`). */
  resamples?: number;
  /** Deterministic PRNG seed for permutation mode. */
  seed?: number;
}

const SPEARMAN_RHO_ALLOWED_KEYS = new Set(['alternative', 'method', 'resamples', 'seed']);

/**
 * Spearman rank correlation coefficient ρ with one- or two-sided asymptotic or
 * permutation p-value (`scipy.stats.spearmanrho`).
 */
export function spearmanrho(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: SpearmanRhoOptions
): AssociationTestResult {
  _assertAllowedOptionKeys('spearmanrho', opts, SPEARMAN_RHO_ALLOWED_KEYS);
  const alternative = _assertAlternative('spearmanrho', opts?.alternative);
  const methodRaw: unknown = opts?.method;
  let method: 'asymptotic' | 'permutation' = 'asymptotic';
  if (methodRaw !== undefined) {
    if (methodRaw !== 'asymptotic' && methodRaw !== 'permutation') {
      throw new TypeError(
        `spearmanrho: method must be 'asymptotic' or 'permutation' (got ${JSON.stringify(methodRaw)})`
      );
    }
    method = methodRaw;
  }

  const xa = numberVector('spearmanrho', x);
  const ya = numberVector('spearmanrho', y);
  const n = xa.length;
  if (n !== ya.length) throw new RangeError('spearmanrho: x and y must have equal length');
  if (n < 2) return { statistic: NaN, pValue: NaN };
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  const rx = rankdata(xa);
  const ry = rankdata(ya);
  const r = spearman(xa, ya);
  if (Number.isNaN(r)) return { statistic: NaN, pValue: NaN };

  if (method === 'permutation') {
    const res = permutationTest([rx, ry], (a, b) => pearsonr(a, b).coefficient, {
      permutationType: 'pairings',
      alternative,
      resamples: opts?.resamples ?? 9999,
      seed: opts?.seed,
    });
    return { statistic: r, pValue: res.pValue };
  }

  if (n < 3) return { statistic: r, pValue: NaN };
  // SciPy spearmanrho calls pearsonr(rankdata(x), rankdata(y), alternative=alternative)
  const pValue = pearsonCorrelationTest(rx, ry, { alternative }).pValue;
  return { statistic: r, pValue };
}

/**
 * Spearman rank-order correlation hypothesis test (Mathematica `SpearmanRankTest`).
 * Computes Spearman's ρ with exact t-approximation / Beta p-value and optional alternative.
 */
export function spearmanRankTest(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: SpearmanRhoOptions
): AssociationTestResult {
  const xa = numberVector('spearmanRankTest', x);
  const ya = numberVector('spearmanRankTest', y);
  const base = spearmanrho(xa, ya, opts);
  if (opts?.method === 'permutation' || Number.isNaN(base.statistic)) return base;
  const n = xa.length;
  if (n < 3) return { statistic: base.statistic, pValue: NaN };
  const r = base.statistic;
  const df = n - 2;
  const t = Math.abs(r) >= 1 ? Math.sign(r) * Infinity : r * Math.sqrt(df / (1 - r * r));
  const alternative = _assertAlternative('spearmanRankTest', opts?.alternative);
  return { statistic: r, pValue: _tPValueAlt(t, df, alternative) };
}

// =============================================================================
// 11. weightedtau (scipy.stats.weightedtau — Vigna 2015)
// =============================================================================

/** Options for {@link weightedtau}. */
export interface WeightedTauOptions {
  /**
   * Ranking specification matching `scipy.stats.weightedtau`:
   * - `true` (default): average weighted tau over decreasing ranks of `x` and `y`
   * - `false`: use input indices `0..n-1` directly as ranks
   * - `number[]`: explicit non-negative rank vector
   */
  rank?: boolean | readonly number[];
  /** Weight function mapping 0-based rank `r` to positive weight (default hyperbolic `r => 1 / (r + 1)`). */
  weigher?: (rank: number) => number;
  /** Combine pair weights additively (`w(i) + w(j)`, default `true`) or multiplicatively (`w(i) * w(j)`). */
  additive?: boolean;
}

const WTAU_ALLOWED_KEYS = new Set(['rank', 'weigher', 'additive']);

/**
 * Compute directed weighted tau for `(x, y)` using rank weights `rankArr` (or decreasing-x
 * ranks when `rankArr` is `null`), matching `scipy.stats._stats_py._weightedrankedtau` (Vigna 2015).
 */
function _weightedRankedTauSingle(
  x: readonly number[],
  y: readonly number[],
  rankArr: readonly number[] | null,
  weigher: (r: number) => number,
  additive: boolean
): number {
  const n = x.length;
  if (n < 2) return NaN;

  // Compute rank vector when rankArr === null: lexicographical descending sort by (x, y).
  let rVec: number[];
  if (rankArr !== null) {
    rVec = [...rankArr];
  } else {
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) =>
      x[b] !== x[a] ? x[b] - x[a] : y[b] - y[a]
    );
    rVec = new Array<number>(n);
    for (let pos = 0; pos < n; pos++) rVec[order[pos]] = pos;
  }

  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = weigher(rVec[i]);

  let conc = 0;
  let disc = 0;
  let tieX = 0;
  let tieY = 0;

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dx = x[i] - x[j];
      const dy = y[i] - y[j];
      if (dx === 0 && dy === 0) continue;
      const wij = additive ? w[i] + w[j] : w[i] * w[j];
      if (dx === 0) {
        tieX += wij;
      } else if (dy === 0) {
        tieY += wij;
      } else if (dx * dy > 0) {
        conc += wij;
      } else {
        disc += wij;
      }
    }
  }

  const denom = Math.sqrt((conc + disc + tieX) * (conc + disc + tieY));
  return denom === 0 ? NaN : (conc - disc) / denom;
}

/**
 * Weighted version of Kendall's τ rank correlation (Vigna 2015; `scipy.stats.weightedtau`).
 *
 * By default uses hyperbolic rank weighting `1 / (r + 1)` combined additively (`w(i) + w(j)`)
 * and averages the two symmetric rank orderings (`rank: true`). Returns `{ statistic, pValue: NaN }`
 * matching SciPy (no closed-form null p-value is defined).
 */
export function weightedtau(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: WeightedTauOptions
): AssociationTestResult {
  _assertAllowedOptionKeys('weightedtau', opts, WTAU_ALLOWED_KEYS);
  const weigher = opts?.weigher ?? ((r: number): number => 1 / (r + 1));
  if (typeof weigher !== 'function') {
    throw new TypeError('weightedtau: weigher must be a function');
  }
  const additiveRaw: unknown = opts?.additive;
  let additive = true;
  if (additiveRaw !== undefined) {
    if (typeof additiveRaw !== 'boolean') {
      throw new TypeError('weightedtau: additive must be a boolean');
    }
    additive = additiveRaw;
  }

  const xa = numberVector('weightedtau', x);
  const ya = numberVector('weightedtau', y);
  const n = xa.length;
  if (n !== ya.length) throw new RangeError('weightedtau: x and y must have equal length');
  if (n === 0 || hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  const rankOpt = opts?.rank ?? true;
  if (rankOpt === true) {
    const t1 = _weightedRankedTauSingle(xa, ya, null, weigher, additive);
    const t2 = _weightedRankedTauSingle(ya, xa, null, weigher, additive);
    return { statistic: 0.5 * (t1 + t2), pValue: NaN };
  }
  if (rankOpt === false) {
    const idx = Array.from({ length: n }, (_, i) => i);
    return { statistic: _weightedRankedTauSingle(xa, ya, idx, weigher, additive), pValue: NaN };
  }
  if (Array.isArray(rankOpt)) {
    if (rankOpt.length !== n) {
      throw new RangeError('weightedtau: rank array must have the same length as x and y');
    }
    return { statistic: _weightedRankedTauSingle(xa, ya, rankOpt, weigher, additive), pValue: NaN };
  }
  throw new TypeError('weightedtau: rank must be boolean or a numeric array');
}
