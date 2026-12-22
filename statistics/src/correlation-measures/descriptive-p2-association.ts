/**
 * Descriptive statistics completion part 2 — rank association, contingency tables,
 * multivariate dependence, Pareto/QQ plots, probability plots, and PPCC analysis.
 *
 * Covers #1684 (`STAT-4-p2`) rows:
 * 1 (`contingtbl`), 23 (`GoodmanKruskalGamma`), 26 (`HoeffdingD`),
 * 28 (`kendltau`), 29 (`kendltau2`), 30 (`kendtau`), 31 (`kendtau2`),
 * 54 (`pareto`), 56 (`PillaiTrace`), 58 (`ppcc_max`), 59 (`ppcc_plot`),
 * 61 (`probplot`), 63 (`qqplot`).
 *
 * @packageDocumentation
 */
import { erfcSelfContained } from '@danielsimonjr/mathts-core/special';
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { kendallPExact, kendallShouldUseExact } from '@danielsimonjr/mathts-statistics/kernels';
import type { Distribution } from '../families/types.js';
import { _normalQuantileStd } from '../families/scalars.js';
import {
  chiSquaredSF,
  gammaQuantile,
  betaQuantile,
  studentTQuantile,
  fSF,
} from '../distribution-functions/cdf-quantile.js';
import { weibullDist } from '../families/weibull.js';
import { logNormalDist } from '../families/log-normal.js';
import { exponentialDist } from '../families/exponential.js';
import { uniformDist } from '../families/uniform.js';

/** Accepted 1-D numeric sequence input. */
export type AssocNumericSeq = readonly number[] | Float64Array | VectorMatrix;

/** Accepted 2-D numeric matrix input (rows are observations, columns are variables). */
export type AssocNumericMatrix = readonly (readonly number[] | Float64Array)[];

function isPlainObject(v: unknown): v is object {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !ArrayBuffer.isView(v);
}

function assertAllowedKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

function isPillaiManovaInput(v: unknown): v is PillaiManovaInput {
  return isPlainObject(v) && 'H' in v && 'E' in v;
}

function isProbPlotDistSpec(v: unknown): v is ProbPlotDistSpec {
  return typeof v === 'string' || (isPlainObject(v) && ('quantile' in v || 'ppf' in v));
}

function isMatrixInput(v: unknown): v is AssocNumericMatrix {
  return Array.isArray(v) && v.length > 0 && (Array.isArray(v[0]) || ArrayBuffer.isView(v[0]));
}

function toColumns(fn: string, m: AssocNumericMatrix): number[][] {
  const rows = m.map((r, i) => numberVector(`${fn} row ${i}`, r));
  const nCols = rows[0].length;
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].length !== nCols) {
      throw new RangeError(`${fn}: matrix rows must have equal length`);
    }
  }
  return Array.from({ length: nCols }, (_, j) => rows.map((r) => r[j]));
}

function averageRanks(a: readonly number[]): number[] {
  const n = a.length;
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[i] - a[j]);
  const ranks = new Array<number>(n);
  for (let i = 0; i < n;) {
    let j = i + 1;
    while (j < n && a[order[j]] === a[order[i]]) j++;
    const avg = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) ranks[order[k]] = avg;
    i = j;
  }
  return ranks;
}

function pearsonR(x: readonly number[], y: readonly number[]): number {
  const n = x.length;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += x[i];
    my += y[i];
  }
  mx /= n;
  my /= n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx <= 0 || syy <= 0) return NaN;
  return Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
}

// ============================================================================
// Row 1: contingtbl (Mathcad contingency table builder & chi-square analysis)
// ============================================================================

/** Result of {@link contingtbl}. */
export interface ContingTblResult {
  table: number[][];
  rowLabels: (string | number)[];
  colLabels: (string | number)[];
  rowTotals: number[];
  colTotals: number[];
  total: number;
  expected: number[][];
  chi2: number;
  df: number;
  pValue: number;
  cramersV: number;
}

function sortLabels(labels: (string | number)[]): (string | number)[] {
  const allNumeric = labels.every((v) => typeof v === 'number');
  if (allNumeric) {
    return (labels as number[]).slice().sort((a, b) => a - b);
  }
  return labels.slice().sort((a, b) => String(a).localeCompare(String(b)));
}

/**
 * Build a contingency table from paired raw category vectors `(x, y)` or analyze an
 * existing 2-D count matrix `M` (Mathcad `contingtbl`).
 *
 * Returns the observed counts, sorted labels, row/column marginals, expected counts,
 * Pearson chi-square statistic, degrees of freedom, p-value, and Cramer's V.
 *
 * @param xOrMatrix - Row category vector (paired with `y`) or 2-D non-negative count matrix
 * @param y - Optional column category vector of the same length as `xOrMatrix`
 * @returns A {@link ContingTblResult}
 */
export function contingtbl(
  xOrMatrix: readonly (string | number)[] | readonly (readonly number[])[],
  y?: readonly (string | number)[]
): ContingTblResult {
  let table: number[][];
  let rowLabels: (string | number)[];
  let colLabels: (string | number)[];

  if (y !== undefined) {
    if (!Array.isArray(xOrMatrix) || !Array.isArray(y)) {
      throw new TypeError('contingtbl: x and y must be arrays');
    }
    const xArr = xOrMatrix as readonly (string | number)[];
    if (xArr.length !== y.length) {
      throw new RangeError(
        `contingtbl: x (${xArr.length}) and y (${y.length}) must have equal length`
      );
    }
    if (xArr.length === 0) {
      throw new RangeError('contingtbl: input vectors must be non-empty');
    }
    const rowSet = new Map<string, string | number>();
    const colSet = new Map<string, string | number>();
    for (let i = 0; i < xArr.length; i++) {
      const rv = xArr[i];
      const cv = y[i];
      rowSet.set(`${typeof rv}:${String(rv)}`, rv);
      colSet.set(`${typeof cv}:${String(cv)}`, cv);
    }
    rowLabels = sortLabels([...rowSet.values()]);
    colLabels = sortLabels([...colSet.values()]);
    const rIdx = new Map(rowLabels.map((v, i) => [`${typeof v}:${String(v)}`, i]));
    const cIdx = new Map(colLabels.map((v, i) => [`${typeof v}:${String(v)}`, i]));
    table = Array.from({ length: rowLabels.length }, () =>
      new Array<number>(colLabels.length).fill(0)
    );
    for (let i = 0; i < xArr.length; i++) {
      const ri = rIdx.get(`${typeof xArr[i]}:${String(xArr[i])}`)!;
      const ci = cIdx.get(`${typeof y[i]}:${String(y[i])}`)!;
      table[ri][ci] += 1;
    }
  } else {
    if (!isMatrixInput(xOrMatrix)) {
      throw new TypeError(
        'contingtbl: expected a 2-D count matrix or paired (x, y) category vectors'
      );
    }
    table = xOrMatrix.map((r, i) => {
      const row = numberVector(`contingtbl row ${i}`, r);
      for (const c of row) {
        if (!Number.isFinite(c) || c < 0) {
          throw new RangeError('contingtbl: table counts must be finite and non-negative');
        }
      }
      return row;
    });
    const nCols = table[0].length;
    for (let i = 1; i < table.length; i++) {
      if (table[i].length !== nCols) {
        throw new RangeError('contingtbl: table must be rectangular');
      }
    }
    rowLabels = table.map((_, i) => i);
    colLabels = Array.from({ length: nCols }, (_, j) => j);
  }

  const R = table.length;
  const C = table[0].length;
  const rowTotals = table.map((row) => row.reduce((a, b) => a + b, 0));
  const colTotals = Array.from({ length: C }, (_, j) =>
    table.reduce((acc, row) => acc + row[j], 0)
  );
  const total = rowTotals.reduce((a, b) => a + b, 0);
  if (total <= 0) throw new RangeError('contingtbl: table total count must be positive');

  const expected = Array.from({ length: R }, (_, i) =>
    Array.from({ length: C }, (_, j) => (rowTotals[i] * colTotals[j]) / total)
  );
  let chi2 = 0;
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < C; j++) {
      const exp = expected[i][j];
      if (exp > 0) {
        const diff = table[i][j] - exp;
        chi2 += (diff * diff) / exp;
      }
    }
  }
  const df = (R - 1) * (C - 1);
  const pValue = df > 0 ? chiSquaredSF(chi2, df) : NaN;
  const minDim = Math.min(R - 1, C - 1);
  const cramersV = minDim > 0 ? Math.sqrt(chi2 / (total * minDim)) : NaN;

  return {
    table,
    rowLabels,
    colLabels,
    rowTotals,
    colTotals,
    total,
    expected,
    chi2,
    df,
    pValue,
    cramersV,
  };
}

// ============================================================================
// Shared pairwise concordance helper for Rows 23, 28, 29, 30, 31
// ============================================================================

interface PairCounts {
  n: number;
  P: number;
  Q: number;
  tx: number;
  ty: number;
  txy: number;
  xTieGroups: number[];
  yTieGroups: number[];
}

function tieGroupSizes(a: readonly number[]): number[] {
  const s = a.slice().sort((u, v) => u - v);
  const groups: number[] = [];
  for (let i = 0; i < s.length;) {
    let j = i + 1;
    while (j < s.length && s[j] === s[i]) j++;
    const size = j - i;
    if (size > 1) groups.push(size);
    i = j;
  }
  return groups;
}

function countConcordantPairs(x: readonly number[], y: readonly number[]): PairCounts {
  const n = x.length;
  let P = 0;
  let Q = 0;
  let tx = 0;
  let ty = 0;
  let txy = 0;
  for (let i = 0; i < n; i++) {
    const xi = x[i];
    const yi = y[i];
    for (let j = i + 1; j < n; j++) {
      const dx = xi - x[j];
      const dy = yi - y[j];
      if (dx === 0 && dy === 0) {
        txy++;
      } else if (dx === 0) {
        tx++;
      } else if (dy === 0) {
        ty++;
      } else if ((dx > 0 && dy > 0) || (dx < 0 && dy < 0)) {
        P++;
      } else {
        Q++;
      }
    }
  }
  return { n, P, Q, tx, ty, txy, xTieGroups: tieGroupSizes(x), yTieGroups: tieGroupSizes(y) };
}

// ============================================================================
// Row 23: GoodmanKruskalGamma (Wolfram parity)
// ============================================================================

function gammaPair(x: readonly number[], y: readonly number[]): number {
  if (x.length !== y.length) {
    throw new RangeError(`GoodmanKruskalGamma: length mismatch (${x.length} vs ${y.length})`);
  }
  if (x.length < 2) return NaN;
  if (hasNaN(x) || hasNaN(y)) return NaN;
  const { P, Q } = countConcordantPairs(x, y);
  const denom = P + Q;
  return denom === 0 ? NaN : (P - Q) / denom;
}

/**
 * Goodman-Kruskal gamma rank association `(P - Q) / (P + Q)` (Wolfram `GoodmanKruskalGamma`).
 *
 * Supports two equal-length vectors `(x, y)` (returns scalar), a single matrix `M`
 * (returns column-pair gamma matrix), or two matrices `(M1, M2)` (returns cross-column matrix).
 *
 * @param a - Vector or observation matrix
 * @param b - Optional second vector or observation matrix
 * @returns Goodman-Kruskal gamma scalar or matrix
 */
export function GoodmanKruskalGamma(a: AssocNumericSeq, b: AssocNumericSeq): number;
export function GoodmanKruskalGamma(a: AssocNumericMatrix, b?: AssocNumericMatrix): number[][];
export function GoodmanKruskalGamma(
  a: AssocNumericSeq | AssocNumericMatrix,
  b?: AssocNumericSeq | AssocNumericMatrix
): number | number[][] {
  if (isMatrixInput(a)) {
    const colsA = toColumns('GoodmanKruskalGamma', a);
    if (b === undefined) {
      const p = colsA.length;
      const out = Array.from({ length: p }, () => new Array<number>(p).fill(1));
      for (let i = 0; i < p; i++) {
        for (let j = i + 1; j < p; j++) {
          const g = gammaPair(colsA[i], colsA[j]);
          out[i][j] = g;
          out[j][i] = g;
        }
      }
      return out;
    }
    const colsB = isMatrixInput(b)
      ? toColumns('GoodmanKruskalGamma', b)
      : [numberVector('GoodmanKruskalGamma', b)];
    return colsA.map((ca) => colsB.map((cb) => gammaPair(ca, cb)));
  }
  if (b === undefined) {
    throw new TypeError('GoodmanKruskalGamma: expected two vectors or a 2-D matrix');
  }
  if (isMatrixInput(b)) {
    const va = numberVector('GoodmanKruskalGamma', a);
    const colsB = toColumns('GoodmanKruskalGamma', b);
    return [colsB.map((cb) => gammaPair(va, cb))];
  }
  return gammaPair(numberVector('GoodmanKruskalGamma', a), numberVector('GoodmanKruskalGamma', b));
}

// ============================================================================
// Row 26: HoeffdingD (Wolfram / Hoeffding 1948 parity)
// ============================================================================

function hoeffdingDPair(x: readonly number[], y: readonly number[]): number {
  const n = x.length;
  if (n !== y.length) {
    throw new RangeError(`HoeffdingD: length mismatch (${n} vs ${y.length})`);
  }
  if (n < 5) {
    throw new RangeError(`HoeffdingD: requires at least 5 observations (got ${n})`);
  }
  if (hasNaN(x) || hasNaN(y)) return NaN;

  const R = averageRanks(x);
  const S = averageRanks(y);
  const Q = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const xi = x[i];
    const yi = y[i];
    let bothLess = 0;
    let xEqYLess = 0;
    let xLessYEq = 0;
    let bothEq = 0;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const xj = x[j];
      const yj = y[j];
      if (xj < xi && yj < yi) bothLess++;
      else if (xj === xi && yj < yi) xEqYLess++;
      else if (xj < xi && yj === yi) xLessYEq++;
      else if (xj === xi && yj === yi) bothEq++;
    }
    Q[i] = 1 + bothLess + 0.5 * (xEqYLess + xLessYEq) + 0.25 * bothEq;
  }

  let D1 = 0;
  let D2 = 0;
  let D3 = 0;
  for (let i = 0; i < n; i++) {
    const q = Q[i] - 1;
    const r = R[i] - 1;
    const s = S[i] - 1;
    D1 += q * (q - 1);
    D2 += r * (r - 1) * s * (s - 1);
    D3 += (r - 1) * (s - 1) * q;
  }
  const denom = n * (n - 1) * (n - 2) * (n - 3) * (n - 4);
  return (30 * ((n - 2) * (n - 3) * D1 + D2 - 2 * (n - 2) * D3)) / denom;
}

/**
 * Hoeffding's `D` nonparametric dependence statistic (Wolfram `HoeffdingD`).
 *
 * Detects linear, monotonic, and non-monotonic dependence. Requires `n >= 5` observations.
 *
 * @param a - Vector or observation matrix
 * @param b - Optional second vector or observation matrix
 * @returns Hoeffding's `D` scalar or column-pair matrix
 */
export function HoeffdingD(a: AssocNumericSeq, b: AssocNumericSeq): number;
export function HoeffdingD(a: AssocNumericMatrix, b?: AssocNumericMatrix): number[][];
export function HoeffdingD(
  a: AssocNumericSeq | AssocNumericMatrix,
  b?: AssocNumericSeq | AssocNumericMatrix
): number | number[][] {
  if (isMatrixInput(a)) {
    const colsA = toColumns('HoeffdingD', a);
    if (b === undefined) {
      const p = colsA.length;
      const out = Array.from({ length: p }, () => new Array<number>(p).fill(0));
      for (let i = 0; i < p; i++) {
        out[i][i] = hoeffdingDPair(colsA[i], colsA[i]);
        for (let j = i + 1; j < p; j++) {
          const d = hoeffdingDPair(colsA[i], colsA[j]);
          out[i][j] = d;
          out[j][i] = d;
        }
      }
      return out;
    }
    const colsB = isMatrixInput(b) ? toColumns('HoeffdingD', b) : [numberVector('HoeffdingD', b)];
    return colsA.map((ca) => colsB.map((cb) => hoeffdingDPair(ca, cb)));
  }
  if (b === undefined) {
    throw new TypeError('HoeffdingD: expected two vectors or a 2-D matrix');
  }
  if (isMatrixInput(b)) {
    const va = numberVector('HoeffdingD', a);
    const colsB = toColumns('HoeffdingD', b);
    return [colsB.map((cb) => hoeffdingDPair(va, cb))];
  }
  return hoeffdingDPair(numberVector('HoeffdingD', a), numberVector('HoeffdingD', b));
}

// ============================================================================
// Rows 28, 29, 30, 31: kendltau, kendltau2, kendtau, kendtau2 (Mathcad parity)
// ============================================================================

/** Kendall rank correlation variant selector (`'b'` default, `'a'`, or `'c'`). */
export type KendallVariant = 'a' | 'b' | 'c';

/** Options for {@link kendltau}, {@link kendltau2}, {@link kendtau}, and {@link kendtau2}. */
export interface KendallVariantOptions {
  /** Kendall variant: `'b'` (default, tie-adjusted), `'a'` (no tie adjustment), or `'c'` (Stuart's tau-c). */
  variant?: KendallVariant;
  /** P-value method for `kendltau2`/`kendtau2`: `'auto'` (default), `'exact'`, or `'asymptotic'`. */
  method?: 'auto' | 'exact' | 'asymptotic';
}

/** Result of {@link kendltau2} and {@link kendtau2} (Mathcad tau + significance test). */
export interface KendallTau2Result {
  tau: number;
  z: number;
  pValue: number;
  concordant: number;
  discordant: number;
  variant: KendallVariant;
}

const KENDALL_OPTS_KEYS: ReadonlySet<string> = new Set(['variant', 'method']);

function computeKendallStats(
  fn: string,
  xIn: AssocNumericSeq,
  yIn: AssocNumericSeq,
  opts?: KendallVariantOptions
): KendallTau2Result {
  let variant: KendallVariant = 'b';
  let method: 'auto' | 'exact' | 'asymptotic' = 'auto';
  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError(`${fn}: options must be a plain object`);
    assertAllowedKeys(fn, opts, KENDALL_OPTS_KEYS);
    if (opts.variant !== undefined) {
      if (opts.variant !== 'a' && opts.variant !== 'b' && opts.variant !== 'c') {
        throw new TypeError(`${fn}: variant must be 'a', 'b', or 'c'`);
      }
      variant = opts.variant;
    }
    if (opts.method !== undefined) {
      if (opts.method !== 'auto' && opts.method !== 'exact' && opts.method !== 'asymptotic') {
        throw new TypeError(`${fn}: method must be 'auto', 'exact', or 'asymptotic'`);
      }
      method = opts.method;
    }
  }
  const x = numberVector(fn, xIn);
  const y = numberVector(fn, yIn);
  if (x.length !== y.length) {
    throw new RangeError(`${fn}: x (${x.length}) and y (${y.length}) must have equal length`);
  }
  const n = x.length;
  if (n < 2 || hasNaN(x) || hasNaN(y)) {
    return { tau: NaN, z: NaN, pValue: NaN, concordant: 0, discordant: 0, variant };
  }

  const counts = countConcordantPairs(x, y);
  const { P, Q, tx, ty, txy, xTieGroups, yTieGroups } = counts;
  const n0 = (n * (n - 1)) / 2;
  const n1 = tx + txy;
  const n2 = ty + txy;

  let tau: number;
  if (variant === 'a') {
    tau = (P - Q) / n0;
  } else if (variant === 'b') {
    const denom = Math.sqrt((n0 - n1) * (n0 - n2));
    tau = denom === 0 ? NaN : (P - Q) / denom;
  } else {
    const uniqX = new Set(x).size;
    const uniqY = new Set(y).size;
    const m = Math.min(uniqX, uniqY);
    tau = m <= 1 ? NaN : (2 * (P - Q)) / (n * n * ((m - 1) / m));
  }

  // Exact variance of S = P - Q under H0 (Kendall 1970 / SciPy):
  const v0 = n * (n - 1) * (2 * n + 5);
  let vt = 0;
  let t1 = 0;
  let t2 = 0;
  for (const t of xTieGroups) {
    vt += t * (t - 1) * (2 * t + 5);
    t1 += t * (t - 1);
    t2 += t * (t - 1) * (t - 2);
  }
  let vu = 0;
  let u1 = 0;
  let u2 = 0;
  for (const u of yTieGroups) {
    vu += u * (u - 1) * (2 * u + 5);
    u1 += u * (u - 1);
    u2 += u * (u - 1) * (u - 2);
  }
  const v1 = (t1 * u1) / (2 * n * (n - 1));
  const v2 = n > 2 ? (t2 * u2) / (9 * n * (n - 1) * (n - 2)) : 0;
  const varS = (v0 - vt - vu) / 18 + v1 + v2;
  const S = P - Q;
  const z = varS > 0 ? S / Math.sqrt(varS) : NaN;

  const hasTies = n1 > 0 || n2 > 0;
  let pValue: number;
  if (Number.isNaN(tau)) {
    pValue = NaN;
  } else if (
    !hasTies &&
    (method === 'exact' || (method === 'auto' && kendallShouldUseExact(n, Q)))
  ) {
    pValue = kendallPExact(n, n0 - Q);
  } else {
    pValue = Number.isFinite(z) ? erfcSelfContained(Math.abs(z) / Math.SQRT2) : NaN;
  }

  return { tau, z, pValue, concordant: P, discordant: Q, variant };
}

/**
 * Mathcad `kendltau`: Kendall rank correlation coefficient with variant selector (`'b'` default, `'a'`, `'c'`).
 *
 * @param x - First numeric vector
 * @param y - Second numeric vector
 * @param opts - Optional `{ variant }`
 * @returns Kendall's tau coefficient
 */
export function kendltau(
  x: AssocNumericSeq,
  y: AssocNumericSeq,
  opts?: KendallVariantOptions
): number {
  return computeKendallStats('kendltau', x, y, opts).tau;
}

/**
 * Mathcad `kendltau2`: Kendall rank correlation with z-statistic and two-sided p-value.
 *
 * @param x - First numeric vector
 * @param y - Second numeric vector
 * @param opts - Optional `{ variant, method }`
 * @returns A {@link KendallTau2Result} with `{ tau, z, pValue, concordant, discordant, variant }`
 */
export function kendltau2(
  x: AssocNumericSeq,
  y: AssocNumericSeq,
  opts?: KendallVariantOptions
): KendallTau2Result {
  return computeKendallStats('kendltau2', x, y, opts);
}

/**
 * Mathcad `kendtau` alias for {@link kendltau}.
 *
 * @param x - First numeric vector
 * @param y - Second numeric vector
 * @param opts - Optional `{ variant }`
 * @returns Kendall's tau coefficient
 */
export function kendtau(
  x: AssocNumericSeq,
  y: AssocNumericSeq,
  opts?: KendallVariantOptions
): number {
  return computeKendallStats('kendtau', x, y, opts).tau;
}

/**
 * Mathcad `kendtau2` alias for {@link kendltau2}.
 *
 * @param x - First numeric vector
 * @param y - Second numeric vector
 * @param opts - Optional `{ variant, method }`
 * @returns A {@link KendallTau2Result} with `{ tau, z, pValue, concordant, discordant, variant }`
 */
export function kendtau2(
  x: AssocNumericSeq,
  y: AssocNumericSeq,
  opts?: KendallVariantOptions
): KendallTau2Result {
  return computeKendallStats('kendtau2', x, y, opts);
}

// ============================================================================
// Row 54: pareto (Mathcad Pareto frequency/value summary)
// ============================================================================

/** Result of {@link pareto}. */
export interface ParetoResult {
  labels: (string | number)[];
  counts: number[];
  proportions: number[];
  cumulativeCounts: number[];
  cumulativeProportions: number[];
  order: number[];
}

/**
 * Pareto analysis summary sorted in descending order (Mathcad `pareto`).
 *
 * Accepts either:
 * - `(counts, labels?)` with non-negative numeric values/frequencies, OR
 * - `(categories)` raw categorical vector (tallies frequencies automatically).
 *
 * @param data - Numeric counts/values or raw categorical observations
 * @param labels - Optional category labels matching numeric `data`
 * @returns A {@link ParetoResult} with descending `labels`, `counts`, `proportions`, and cumulatives
 */
export function pareto(
  data: readonly (string | number)[] | Float64Array,
  labels?: readonly (string | number)[]
): ParetoResult {
  const arr: (string | number)[] =
    data instanceof Float64Array ? Array.from(data) : Array.isArray(data) ? Array.from(data) : [];
  if (!Array.isArray(data) && !(data instanceof Float64Array)) {
    throw new TypeError('pareto: data must be an array or Float64Array');
  }
  if (arr.length === 0) throw new RangeError('pareto: data must be non-empty');

  let rawLabels: (string | number)[];
  let rawCounts: number[];

  if (labels !== undefined) {
    if (!Array.isArray(labels) || labels.length !== arr.length) {
      throw new RangeError('pareto: labels length must match data length');
    }
    rawCounts = arr.map((v, i) => {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
        throw new RangeError(`pareto: count at index ${i} must be finite and non-negative`);
      }
      return v;
    });
    rawLabels = Array.from(labels);
  } else if (arr.every((v) => typeof v === 'number')) {
    rawCounts = (arr as number[]).map((v, i) => {
      if (!Number.isFinite(v) || v < 0) {
        throw new RangeError(`pareto: value at index ${i} must be finite and non-negative`);
      }
      return v;
    });
    rawLabels = rawCounts.map((_, i) => i);
  } else {
    const tally = new Map<string, { label: string | number; count: number }>();
    for (const item of arr) {
      const k = `${typeof item}:${String(item)}`;
      const cur = tally.get(k);
      if (cur) cur.count += 1;
      else tally.set(k, { label: item, count: 1 });
    }
    rawLabels = [];
    rawCounts = [];
    for (const entry of tally.values()) {
      rawLabels.push(entry.label);
      rawCounts.push(entry.count);
    }
  }

  const order = Array.from({ length: rawCounts.length }, (_, i) => i).sort(
    (i, j) => rawCounts[j] - rawCounts[i] || i - j
  );
  const sortedLabels = order.map((i) => rawLabels[i]);
  const sortedCounts = order.map((i) => rawCounts[i]);
  const total = sortedCounts.reduce((a, b) => a + b, 0);
  const proportions = sortedCounts.map((c) => (total === 0 ? 0 : c / total));
  const cumulativeCounts: number[] = [];
  const cumulativeProportions: number[] = [];
  let runC = 0;
  for (let i = 0; i < sortedCounts.length; i++) {
    runC += sortedCounts[i];
    cumulativeCounts.push(runC);
    cumulativeProportions.push(total === 0 ? 0 : runC / total);
  }
  return {
    labels: sortedLabels,
    counts: sortedCounts,
    proportions,
    cumulativeCounts,
    cumulativeProportions,
    order,
  };
}

// ============================================================================
// Row 56: PillaiTrace (Wolfram & MANOVA parity)
// ============================================================================

/** MANOVA SSCP input for {@link PillaiTrace}. */
export interface PillaiManovaInput {
  /** Hypothesis sum-of-squares and cross-products matrix `H`. */
  H: AssocNumericMatrix;
  /** Error sum-of-squares and cross-products matrix `E`. */
  E: AssocNumericMatrix;
  /** Optional hypothesis degrees of freedom for approximate F-test. */
  dfH?: number;
  /** Optional error degrees of freedom for approximate F-test. */
  dfE?: number;
}

/** Detailed MANOVA Pillai's trace result. */
export interface PillaiManovaResult {
  trace: number;
  fStat: number;
  df1: number;
  df2: number;
  pValue: number;
}

function invertSquare(M: number[][]): number[][] {
  const n = M.length;
  const aug = M.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    let best = Math.abs(aug[col][col]);
    for (let r = col + 1; r < n; r++) {
      const a = Math.abs(aug[r][col]);
      if (a > best) {
        best = a;
        pivot = r;
      }
    }
    if (best < 1e-15) throw new RangeError('PillaiTrace: singular covariance or SSCP matrix');
    if (pivot !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivot];
      aug[pivot] = tmp;
    }
    const diag = aug[col][col];
    for (let j = 0; j < 2 * n; j++) aug[col][j] /= diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      if (factor !== 0) {
        for (let j = 0; j < 2 * n; j++) aug[r][j] -= factor * aug[col][j];
      }
    }
  }
  return aug.map((row) => row.slice(n));
}

function matMul(A: number[][], B: number[][]): number[][] {
  const m = A.length;
  const k = A[0].length;
  const n = B[0].length;
  const C = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (let p = 0; p < k; p++) {
      const aip = A[i][p];
      for (let j = 0; j < n; j++) C[i][j] += aip * B[p][j];
    }
  }
  return C;
}

function matTrace(A: number[][]): number {
  let tr = 0;
  for (let i = 0; i < A.length; i++) tr += A[i][i];
  return tr;
}

function covBlock(colsA: number[][], colsB: number[][]): number[][] {
  const n = colsA[0].length;
  const ma = colsA.map((c) => c.reduce((s, v) => s + v, 0) / n);
  const mb = colsB.map((c) => c.reduce((s, v) => s + v, 0) / n);
  const denom = Math.max(1, n - 1);
  return colsA.map((ca, i) =>
    colsB.map((cb, j) => {
      let acc = 0;
      for (let k = 0; k < n; k++) acc += (ca[k] - ma[i]) * (cb[k] - mb[j]);
      return acc / denom;
    })
  );
}

/**
 * Pillai's trace measure of linear dependence (Wolfram `PillaiTrace` and MANOVA `tr(H (H + E)^-1)`).
 *
 * - `PillaiTrace(m1, m2)`: for two vectors or equal-row matrices, computes `tr(S11^-1 S12 S22^-1 S21)`
 *   (sum of squared canonical correlations; equals `r^2` for two vectors).
 * - `PillaiTrace({ H, E, dfH?, dfE? })`: computes MANOVA Pillai's trace `tr(H (H + E)^-1)`
 *   plus Pillai's approximate F-statistic and p-value when `dfH` and `dfE` are provided.
 *
 * @param a - First matrix/vector, or `{ H, E }` MANOVA specification
 * @param b - Second matrix/vector (when using Wolfram two-dataset form)
 * @returns Pillai's trace scalar (two-dataset form) or {@link PillaiManovaResult} (`{ H, E }` form)
 */
export function PillaiTrace(
  a: AssocNumericSeq | AssocNumericMatrix,
  b: AssocNumericSeq | AssocNumericMatrix
): number;
export function PillaiTrace(manova: PillaiManovaInput): PillaiManovaResult;
export function PillaiTrace(
  a: AssocNumericSeq | AssocNumericMatrix | PillaiManovaInput,
  b?: AssocNumericSeq | AssocNumericMatrix
): number | PillaiManovaResult {
  if (isPillaiManovaInput(a)) {
    const H = a.H.map((r, i) => numberVector(`PillaiTrace H row ${i}`, r));
    const E = a.E.map((r, i) => numberVector(`PillaiTrace E row ${i}`, r));
    const p = H.length;
    if (
      p === 0 ||
      E.length !== p ||
      H.some((r) => r.length !== p) ||
      E.some((r) => r.length !== p)
    ) {
      throw new RangeError(
        'PillaiTrace: H and E must be non-empty square matrices of the same dimension'
      );
    }
    const T = H.map((row, i) => row.map((v, j) => v + E[i][j]));
    const Tinv = invertSquare(T);
    const trace = matTrace(matMul(H, Tinv));
    if (typeof a.dfH === 'number' && typeof a.dfE === 'number' && a.dfH > 0 && a.dfE > 0) {
      const s = Math.min(p, a.dfH);
      const m = (Math.abs(p - a.dfH) - 1) / 2;
      const nn = (a.dfE - p - 1) / 2;
      const df1 = s * (2 * m + s + 1);
      const df2 = s * (2 * nn + s + 1);
      const fStat = ((2 * nn + s + 1) / (2 * m + s + 1)) * (trace / (s - trace));
      const pValue = Number.isFinite(fStat) && df1 > 0 && df2 > 0 ? fSF(fStat, df1, df2) : NaN;
      return { trace, fStat, df1, df2, pValue };
    }
    return { trace, fStat: NaN, df1: NaN, df2: NaN, pValue: NaN };
  }

  if (b === undefined) {
    throw new TypeError('PillaiTrace: expected two datasets (m1, m2) or { H, E }');
  }
  const cols1 = isMatrixInput(a)
    ? toColumns('PillaiTrace', a)
    : [numberVector('PillaiTrace', a as AssocNumericSeq)];
  const cols2 = isMatrixInput(b) ? toColumns('PillaiTrace', b) : [numberVector('PillaiTrace', b)];
  const n1 = cols1[0].length;
  const n2 = cols2[0].length;
  if (n1 !== n2) throw new RangeError(`PillaiTrace: row count mismatch (${n1} vs ${n2})`);
  if (n1 < 2) throw new RangeError('PillaiTrace: requires at least 2 observations');

  const S11 = covBlock(cols1, cols1);
  const S12 = covBlock(cols1, cols2);
  const S22 = covBlock(cols2, cols2);
  const S21 = covBlock(cols2, cols1);
  const prod = matMul(matMul(invertSquare(S11), S12), matMul(invertSquare(S22), S21));
  return matTrace(prod);
}

// ============================================================================
// Rows 58, 59, 61, 63: ppcc_plot, ppcc_max, probplot, qqplot (SciPy & Mathcad)
// ============================================================================

/** Supported distribution names or custom PPF provider for {@link probplot}, {@link ppcc_plot}, {@link ppcc_max}. */
export type ProbPlotDistSpec =
  | 'norm'
  | 'normal'
  | 'expon'
  | 'exponential'
  | 'uniform'
  | 't'
  | 'gamma'
  | 'beta'
  | 'weibull_min'
  | 'weibull'
  | 'lognorm'
  | 'tukeylambda'
  | Distribution
  | {
      quantile?: (p: number, ...params: number[]) => number;
      ppf?: (p: number, ...params: number[]) => number;
    };

/** Filliben (1975) uniform order-statistic medians (`scipy.stats._morestats._calc_uniform_order_statistic_medians`). */
function uniformOrderStatMedians(n: number): number[] {
  const m = new Array<number>(n);
  if (n === 1) {
    m[0] = 0.5;
    return m;
  }
  const uLast = Math.pow(0.5, 1 / n);
  m[0] = 1 - uLast;
  m[n - 1] = uLast;
  for (let i = 2; i <= n - 1; i++) {
    m[i - 1] = (i - 0.3175) / (n + 0.365);
  }
  return m;
}

function tukeyLambdaPPF(p: number, lam: number): number {
  if (Math.abs(lam) < 1e-12) return Math.log(p / (1 - p));
  return (Math.pow(p, lam) - Math.pow(1 - p, lam)) / lam;
}

function resolvePpf(
  fn: string,
  dist: ProbPlotDistSpec,
  sparams: readonly number[]
): (p: number) => number {
  if (typeof dist === 'string') {
    const key = dist.toLowerCase();
    switch (key) {
      case 'norm':
      case 'normal':
        return (p) => _normalQuantileStd(p);
      case 'expon':
      case 'exponential':
        return (p) => exponentialDist(1).quantile(p);
      case 'uniform':
        return (p) => uniformDist(0, 1).quantile(p);
      case 't': {
        const df = sparams[0];
        if (df === undefined || df <= 0)
          throw new RangeError(`${fn}: t distribution requires positive df`);
        return (p) => studentTQuantile(p, df);
      }
      case 'gamma': {
        const a = sparams[0];
        if (a === undefined || a <= 0) throw new RangeError(`${fn}: gamma requires positive shape`);
        return (p) => gammaQuantile(p, a, 1);
      }
      case 'beta': {
        const a = sparams[0];
        const b = sparams[1];
        if (a === undefined || b === undefined || a <= 0 || b <= 0) {
          throw new RangeError(`${fn}: beta requires two positive shape parameters`);
        }
        return (p) => betaQuantile(p, a, b);
      }
      case 'weibull_min':
      case 'weibull': {
        const k = sparams[0];
        if (k === undefined || k <= 0)
          throw new RangeError(`${fn}: weibull_min requires positive shape`);
        return (p) => weibullDist(k, 1).quantile(p);
      }
      case 'lognorm': {
        const s = sparams[0];
        if (s === undefined || s <= 0)
          throw new RangeError(`${fn}: lognorm requires positive shape s`);
        return (p) => logNormalDist(0, s).quantile(p);
      }
      case 'tukeylambda': {
        const lam = sparams[0] ?? 0;
        return (p) => tukeyLambdaPPF(p, lam);
      }
      default:
        throw new TypeError(`${fn}: unknown distribution "${dist}"`);
    }
  }
  if (isPlainObject(dist)) {
    if ('ppf' in dist && typeof dist.ppf === 'function') {
      const ppf = dist.ppf;
      return (p) => ppf(p, ...sparams);
    }
    if ('quantile' in dist && typeof dist.quantile === 'function') {
      const qfn = dist.quantile;
      return (p) => qfn(p, ...sparams);
    }
  }
  throw new TypeError(`${fn}: invalid distribution specification`);
}

/** Options for {@link probplot}. */
export interface ProbPlotOptions {
  /** Shape parameters for the reference distribution. */
  sparams?: number | readonly number[];
  /** Reference distribution name or quantile provider (default `'norm'`). */
  dist?: ProbPlotDistSpec;
  /** Whether to compute OLS linear fit `{ slope, intercept, r }` (default `true`). */
  fit?: boolean;
}

/** Result of {@link probplot} (`scipy.stats.probplot`). */
export interface ProbPlotResult {
  osm: number[];
  osr: number[];
  slope?: number;
  intercept?: number;
  r?: number;
}

const PROBPLOT_KEYS: ReadonlySet<string> = new Set(['sparams', 'dist', 'fit']);

/**
 * Probability plot quantiles and optional OLS fit (`scipy.stats.probplot`).
 *
 * Uses Filliben's uniform order-statistic medians mapped through the target distribution's
 * inverse CDF (`osm`) paired with the sorted observations (`osr`).
 *
 * @param x - Non-empty numeric sample
 * @param opts - Optional `{ sparams, dist, fit }`
 * @returns A {@link ProbPlotResult} with `{ osm, osr, slope?, intercept?, r? }`
 */
export function probplot(x: AssocNumericSeq, opts?: ProbPlotOptions): ProbPlotResult {
  let sparams: number[] = [];
  let dist: ProbPlotDistSpec = 'norm';
  let doFit = true;

  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError('probplot: options must be a plain object');
    assertAllowedKeys('probplot', opts, PROBPLOT_KEYS);
    if (opts.sparams !== undefined) {
      sparams = typeof opts.sparams === 'number' ? [opts.sparams] : Array.from(opts.sparams);
    }
    if (opts.dist !== undefined) dist = opts.dist;
    if (opts.fit !== undefined) doFit = opts.fit;
  }

  const vals = numberVector('probplot', x);
  if (vals.length === 0) throw new RangeError('probplot: input must be non-empty');
  const osr = vals.slice().sort((a, b) => a - b);
  const ppf = resolvePpf('probplot', dist, sparams);
  const u = uniformOrderStatMedians(osr.length);
  const osm = u.map((p) => ppf(p));

  if (!doFit) return { osm, osr };

  const n = osr.length;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += osm[i];
    my += osr[i];
  }
  mx /= n;
  my /= n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = osm[i] - mx;
    const dy = osr[i] - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  const slope = sxx === 0 ? NaN : sxy / sxx;
  const intercept = my - slope * mx;
  const r = sxx > 0 && syy > 0 ? Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy))) : NaN;
  return { osm, osr, slope, intercept, r };
}

/** Options for {@link ppcc_plot}. */
export interface PpccPlotOptions {
  /** One-parameter family name or custom PPF provider (default `'tukeylambda'`). */
  dist?: ProbPlotDistSpec;
  /** Number of shape grid points (default `80`). */
  N?: number;
}

/** Result of {@link ppcc_plot} (`scipy.stats.ppcc_plot`). */
export interface PpccPlotResult {
  shapes: number[];
  ppcc: number[];
}

const PPCC_PLOT_KEYS: ReadonlySet<string> = new Set(['dist', 'N']);

function evalPpccAt(
  osr: readonly number[],
  u: readonly number[],
  dist: ProbPlotDistSpec,
  shape: number
): number {
  const ppf = resolvePpf('ppcc', dist, [shape]);
  const osm = u.map((p) => ppf(p));
  return pearsonR(osm, osr);
}

/**
 * Probability plot correlation coefficient (PPCC) curve over a shape range (`scipy.stats.ppcc_plot`).
 *
 * @param x - Numeric sample of length at least 2
 * @param a - Lower shape bound
 * @param b - Upper shape bound (`a < b`)
 * @param opts - Optional `{ dist, N }`
 * @returns A {@link PpccPlotResult} with `{ shapes, ppcc }`
 */
export function ppcc_plot(
  x: AssocNumericSeq,
  a: number,
  b: number,
  opts?: PpccPlotOptions
): PpccPlotResult {
  if (
    typeof a !== 'number' ||
    typeof b !== 'number' ||
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    a >= b
  ) {
    throw new RangeError('ppcc_plot: bounds must satisfy -Inf < a < b < Inf');
  }
  let dist: ProbPlotDistSpec = 'tukeylambda';
  let N = 80;
  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError('ppcc_plot: options must be a plain object');
    assertAllowedKeys('ppcc_plot', opts, PPCC_PLOT_KEYS);
    if (opts.dist !== undefined) dist = opts.dist;
    if (opts.N !== undefined) {
      if (!Number.isInteger(opts.N) || opts.N < 2) {
        throw new RangeError('ppcc_plot: N must be an integer >= 2');
      }
      N = opts.N;
    }
  }
  const vals = numberVector('ppcc_plot', x);
  if (vals.length < 2) throw new RangeError('ppcc_plot: need at least 2 observations');
  const osr = vals.slice().sort((p, q) => p - q);
  const u = uniformOrderStatMedians(osr.length);
  const shapes = Array.from({ length: N }, (_, i) => a + ((b - a) * i) / (N - 1));
  const ppcc = shapes.map((s) => evalPpccAt(osr, u, dist, s));
  return { shapes, ppcc };
}

/** Options for {@link ppcc_max}. */
export interface PpccMaxOptions {
  /** Initial bracket `[a, b]` (default `[0.0, 1.0]`). */
  brack?: readonly [number, number];
  /** One-parameter family name or custom PPF provider (default `'tukeylambda'`). */
  dist?: ProbPlotDistSpec;
}

const PPCC_MAX_KEYS: ReadonlySet<string> = new Set(['brack', 'dist']);

/**
 * Shape parameter maximizing the probability plot correlation coefficient (`scipy.stats.ppcc_max`).
 *
 * Uses Brent's / golden-section search starting from `brack` (default `[0.0, 1.0]`).
 *
 * @param x - Numeric sample of length at least 2
 * @param opts - Optional `{ brack, dist }`
 * @returns Optimal shape parameter maximizing PPCC
 */
export function ppcc_max(x: AssocNumericSeq, opts?: PpccMaxOptions): number {
  let brack: readonly [number, number] = [0.0, 1.0];
  let dist: ProbPlotDistSpec = 'tukeylambda';
  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError('ppcc_max: options must be a plain object');
    assertAllowedKeys('ppcc_max', opts, PPCC_MAX_KEYS);
    if (opts.brack !== undefined) {
      if (!Array.isArray(opts.brack) || opts.brack.length !== 2 || opts.brack[0] >= opts.brack[1]) {
        throw new RangeError('ppcc_max: brack must be a [lo, hi] pair with lo < hi');
      }
      brack = [opts.brack[0], opts.brack[1]];
    }
    if (opts.dist !== undefined) dist = opts.dist;
  }
  const vals = numberVector('ppcc_max', x);
  if (vals.length < 2) throw new RangeError('ppcc_max: need at least 2 observations');
  const osr = vals.slice().sort((p, q) => p - q);
  const u = uniformOrderStatMedians(osr.length);
  const f = (s: number): number => {
    const r = evalPpccAt(osr, u, dist, s);
    return Number.isFinite(r) ? -r : 1e10;
  };

  // Expand bracket if minimum lies outside initial [a, b], respecting positive-only shapes
  const positiveOnly =
    typeof dist === 'string' &&
    ['gamma', 'weibull', 'weibull_min', 'lognorm', 't'].includes(dist.toLowerCase());
  let ax = brack[0];
  let bx = brack[1];
  let fa = f(ax);
  let fb = f(bx);
  let cx: number;
  if (fb > fa) {
    const t = ax;
    ax = bx;
    bx = t;
    const ft = fa;
    fa = fb;
    fb = ft;
  }
  const PHI = 1.618033988749895;
  cx = bx + PHI * (bx - ax);
  if (positiveOnly && cx <= 0) cx = Math.max(1e-6, 0.5 * bx);
  let fc = f(cx);
  let expandSteps = 0;
  while (fb > fc && expandSteps < 40) {
    const next = cx + PHI * (cx - bx);
    if (positiveOnly && next <= 0) break;
    ax = bx;
    bx = cx;
    cx = next;
    fa = fb;
    fb = fc;
    fc = f(cx);
    expandSteps++;
  }

  let lo = Math.min(ax, cx);
  let hi = Math.max(ax, cx);
  if (positiveOnly && lo <= 0) lo = 1e-8;

  // Golden-section search to 1e-11 precision
  const invPhi = 0.6180339887498949;
  let c = hi - invPhi * (hi - lo);
  let d = lo + invPhi * (hi - lo);
  let f1 = f(c);
  let f2 = f(d);
  for (let iter = 0; iter < 100 && hi - lo > 1e-11 * (1 + Math.abs(lo) + Math.abs(hi)); iter++) {
    if (f1 < f2) {
      hi = d;
      d = c;
      f2 = f1;
      c = hi - invPhi * (hi - lo);
      f1 = f(c);
    } else {
      lo = c;
      c = d;
      f1 = f2;
      d = lo + invPhi * (hi - lo);
      f2 = f(d);
    }
  }
  return 0.5 * (lo + hi);
}

/** Result of {@link qqplot} (Mathcad / MATLAB QQ plot data). */
export interface QqPlotResult {
  x: number[];
  y: number[];
  slope: number;
  intercept: number;
  line: [number, number][];
}

function linearQuantileOfSorted(sorted: readonly number[], p: number): number {
  const n = sorted.length;
  if (n === 1) return sorted[0];
  const idx = p * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (idx - lo) * (sorted[hi] - sorted[lo]);
}

/**
 * Quantile-quantile plot coordinates and reference quartile line (Mathcad `qqplot`).
 *
 * - `qqplot(x)` or `qqplot(x, dist)`: theoretical distribution quantiles vs sorted sample `x`.
 * - `qqplot(x, y)`: two-sample empirical QQ coordinates (interpolating the longer sample at the
 *   shorter sample's plotting positions).
 *
 * @param x - First numeric sample
 * @param yOrDist - Optional second sample or reference distribution (default `'norm'`)
 * @returns A {@link QqPlotResult} with `{ x, y, slope, intercept, line }`
 */
export function qqplot(
  x: AssocNumericSeq,
  yOrDist?: AssocNumericSeq | ProbPlotDistSpec
): QqPlotResult {
  const xs = numberVector('qqplot x', x);
  if (xs.length < 2) throw new RangeError('qqplot: x needs at least 2 observations');
  const sx = xs.slice().sort((a, b) => a - b);

  let qx: number[];
  let qy: number[];
  if (yOrDist === undefined || isProbPlotDistSpec(yOrDist)) {
    const pp = probplot(sx, { dist: yOrDist ?? 'norm', fit: true });
    qx = pp.osm;
    qy = pp.osr;
  } else {
    const ys = numberVector('qqplot y', yOrDist);
    if (ys.length < 2) throw new RangeError('qqplot: y needs at least 2 observations');
    const sy = ys.slice().sort((a, b) => a - b);
    const m = Math.min(sx.length, sy.length);
    const probs = Array.from({ length: m }, (_, i) => (i + 0.5) / m);
    qx = sx.length === m ? sx : probs.map((p) => linearQuantileOfSorted(sx, p));
    qy = sy.length === m ? sy : probs.map((p) => linearQuantileOfSorted(sy, p));
  }

  // Reference line through the 25th and 75th percentiles (standard QQ line)
  const qx25 = linearQuantileOfSorted(qx, 0.25);
  const qx75 = linearQuantileOfSorted(qx, 0.75);
  const qy25 = linearQuantileOfSorted(qy, 0.25);
  const qy75 = linearQuantileOfSorted(qy, 0.75);
  const slope = qx75 === qx25 ? NaN : (qy75 - qy25) / (qx75 - qx25);
  const intercept = qy25 - slope * qx25;
  const xMin = qx[0];
  const xMax = qx[qx.length - 1];
  const line: [number, number][] = [
    [xMin, intercept + slope * xMin],
    [xMax, intercept + slope * xMax],
  ];
  return { x: qx, y: qy, slope, intercept, line };
}
