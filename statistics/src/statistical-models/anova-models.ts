/**
 * Linear-model ANOVA, dummy encoding, group/marginal means, coefficient hypothesis tests,
 * and variance components (#1686 STAT-5 — MATLAB parity):
 *
 * - {@link dummyvar}: indicator matrix encoding (`MATLAB: dummyvar`)
 * - {@link groupmeans}: per-group means, counts, stds, sems (`MATLAB: groupmeans`)
 * - {@link anovan}: N-way ANOVA with Type I, II, or III sums of squares (`MATLAB: anovan`)
 * - {@link coeftest}: linear hypothesis F-test Hβ = c (`MATLAB: coefTest`)
 * - {@link margmean}: estimated marginal (least-squares) means (`MATLAB: margmean`)
 * - {@link varianceComponent}: random-effects ANOVA / REML variance components (`MATLAB: varianceComponent`)
 */
import { pinv, svd } from '@danielsimonjr/mathts-matrix';
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { fSF, studentTQuantile } from '../distribution-functions/cdf-quantile.js';
import { _assertAllowedOptionKeys, _mean, _variance } from '../tests-of-significance/shared.js';

type Vec = readonly number[] | Float64Array;

/** Factor label value accepted by grouping / ANOVA functions. */
export type FactorLabel = string | number | boolean;

function isFactorMatrix(
  input: readonly FactorLabel[] | readonly (readonly FactorLabel[])[]
): input is readonly (readonly FactorLabel[])[] {
  return input.length > 0 && Array.isArray(input[0]);
}

function _compareFactorLabel(a: FactorLabel, b: FactorLabel): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

// =============================================================================
// 1. dummyvar (MATLAB: dummyvar)
// =============================================================================

/**
 * Create a 0/1 indicator (dummy variable) matrix from a grouping variable or multi-column
 * array of grouping variables (`MATLAB: dummyvar`).
 *
 * - For positive integer vectors `1..K`, creates `K` indicator columns (1-based MATLAB convention).
 * - For general string/number/boolean vectors (including 0-based or non-consecutive labels),
 *   sorts unique levels and emits one column per level.
 * - For a multi-column grouping input (`FactorLabel[][]`, rows = observations, cols = factors),
 *   horizontally concatenates the dummy blocks of each factor column.
 */
export function dummyvar(
  group: readonly FactorLabel[] | readonly (readonly FactorLabel[])[]
): number[][] {
  if (!Array.isArray(group) || group.length === 0) {
    throw new RangeError('dummyvar: group must be a non-empty array');
  }
  const is2D = Array.isArray(group[0]);
  const n = group.length;

  const encodeColumn = (col: readonly FactorLabel[]): number[][] => {
    const allPosInt = col.every((v) => typeof v === 'number' && Number.isInteger(v) && v >= 1);
    if (allPosInt) {
      const nums = col as readonly number[];
      let maxK = 0;
      for (const v of nums) if (v > maxK) maxK = v;
      return nums.map((v) => {
        const row = new Array<number>(maxK).fill(0);
        row[v - 1] = 1;
        return row;
      });
    }
    const levels = [...new Set(col)].sort(_compareFactorLabel);
    const map = new Map<FactorLabel, number>();
    levels.forEach((lv, idx) => map.set(lv, idx));
    const k = levels.length;
    return col.map((v) => {
      const row = new Array<number>(k).fill(0);
      const pos = map.get(v);
      if (pos !== undefined) row[pos] = 1;
      return row;
    });
  };

  if (!is2D) {
    return encodeColumn(group as readonly FactorLabel[]);
  }

  const mat = group as readonly (readonly FactorLabel[])[];
  const nCols = mat[0].length;
  if (nCols === 0 || mat.some((r) => !Array.isArray(r) || r.length !== nCols)) {
    throw new RangeError('dummyvar: 2D grouping matrix must be rectangular and non-empty');
  }

  const blocks: number[][][] = [];
  for (let c = 0; c < nCols; c++) {
    const col = mat.map((r) => r[c]);
    blocks.push(encodeColumn(col));
  }
  const out: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    for (const blk of blocks) {
      for (const v of blk[i]) out[i].push(v);
    }
  }
  return out;
}

// =============================================================================
// 2. groupmeans (MATLAB: groupmeans)
// =============================================================================

/** One group's summary entry returned by {@link groupmeans}. */
export interface GroupMeanEntry {
  /** Factor level(s) identifying this group. */
  group: FactorLabel[];
  /** Number of observations in the group. */
  count: number;
  /** Arithmetic mean of `y` in the group. */
  mean: number;
  /** Sample standard deviation (`ddof = 1`; `NaN` if `count < 2`). */
  std: number;
  /** Standard error of the mean (`std / sqrt(count)`). */
  sem: number;
}

/**
 * Compute per-group sample means, counts, standard deviations, and standard errors
 * grouped by one or more grouping factors (`MATLAB: groupmeans`).
 */
export function groupmeans(
  yInput: Vec | VectorMatrix,
  groupsInput: readonly FactorLabel[] | readonly (readonly FactorLabel[])[]
): GroupMeanEntry[] {
  const y = numberVector('groupmeans', yInput);
  const n = y.length;
  if (n === 0) throw new RangeError('groupmeans: y must be non-empty');
  if (!Array.isArray(groupsInput) || groupsInput.length === 0) {
    throw new RangeError('groupmeans: groups must be non-empty');
  }

  // Accept either a single factor vector of length n, or an array of factor vectors [f1, f2, ...].
  const factors: readonly (readonly FactorLabel[])[] = isFactorMatrix(groupsInput)
    ? groupsInput
    : [groupsInput];

  for (const f of factors) {
    if (f.length !== n) {
      throw new RangeError('groupmeans: each grouping vector must have the same length as y');
    }
  }

  const buckets = new Map<string, { labels: FactorLabel[]; values: number[] }>();
  for (let i = 0; i < n; i++) {
    const labels = factors.map((f) => f[i]);
    const key = JSON.stringify(labels);
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { labels, values: [] };
      buckets.set(key, bucket);
    }
    bucket.values.push(y[i]);
  }

  const entries: GroupMeanEntry[] = [];
  for (const { labels, values } of buckets.values()) {
    const count = values.length;
    const m = _mean(values);
    const sd = count >= 2 ? Math.sqrt(_variance(values, 1)) : NaN;
    entries.push({
      group: labels,
      count,
      mean: m,
      std: sd,
      sem: count >= 2 ? sd / Math.sqrt(count) : NaN,
    });
  }

  entries.sort((a, b) => {
    for (let i = 0; i < a.group.length; i++) {
      const cmp = _compareFactorLabel(a.group[i], b.group[i]);
      if (cmp !== 0) return cmp;
    }
    return 0;
  });
  return entries;
}

// =============================================================================
// Shared SVD-based least-squares projection for N-way ANOVA & linear models
// =============================================================================

/**
 * Compute residual sum of squares `||y - P_X y||^2` and numerical column rank of `X`
 * via thin SVD (numerically exact even for rank-deficient or unbalanced designs).
 */
function _projectRSSAndRank(
  X: readonly (readonly number[])[],
  y: readonly number[]
): {
  rss: number;
  rank: number;
} {
  const n = y.length;
  const p = X[0]?.length ?? 0;
  if (p === 0) {
    let rss = 0;
    for (let i = 0; i < n; i++) rss += y[i] * y[i];
    return { rss, rank: 0 };
  }
  const { U, S } = svd(X as number[][]);
  const maxS = S.length > 0 ? S[0] : 0;
  const tol = Math.max(n, p) * Number.EPSILON * 100 * maxS;
  let rank = 0;
  let projSq = 0;
  for (let k = 0; k < S.length; k++) {
    if (S[k] <= tol) continue;
    rank++;
    let dot = 0;
    for (let i = 0; i < n; i++) dot += U[i][k] * y[i];
    projSq += dot * dot;
  }
  let yNormSq = 0;
  for (let i = 0; i < n; i++) yNormSq += y[i] * y[i];
  return { rss: Math.max(0, yNormSq - projSq), rank };
}

/**
 * Build sum-to-zero (effects / deviation) coding columns for a single categorical factor
 * with sorted unique levels `levels[0..L-1]` (last level is `-1` across all `L - 1` columns).
 */
function _effectsColumns(factor: readonly FactorLabel[]): {
  levels: FactorLabel[];
  cols: number[][];
} {
  const levels = [...new Set(factor)].sort(_compareFactorLabel);
  const L = levels.length;
  const n = factor.length;
  const map = new Map<FactorLabel, number>();
  levels.forEach((lv, i) => map.set(lv, i));
  const cols: number[][] = Array.from({ length: Math.max(0, L - 1) }, () =>
    new Array<number>(n).fill(0)
  );
  for (let i = 0; i < n; i++) {
    const idx = map.get(factor[i]);
    if (idx === undefined) continue;
    if (idx < L - 1) {
      cols[idx][i] = 1;
    } else {
      for (let c = 0; c < L - 1; c++) cols[c][i] = -1;
    }
  }
  return { levels, cols };
}

/** Row-wise Kronecker product of column blocks for an interaction term. */
function _interactionColumns(blocks: readonly number[][][], n: number): number[][] {
  let acc: number[][] = [new Array<number>(n).fill(1)];
  for (const blk of blocks) {
    const next: number[][] = [];
    for (const colA of acc) {
      for (const colB of blk) {
        const prod = new Array<number>(n);
        for (let i = 0; i < n; i++) prod[i] = colA[i] * colB[i];
        next.push(prod);
      }
    }
    acc = next;
  }
  return acc;
}

/** Assemble row-major `n × p` matrix from a list of column vectors. */
function _colsToRows(cols: readonly (readonly number[])[], n: number): number[][] {
  const p = cols.length;
  const rows: number[][] = Array.from({ length: n }, () => new Array<number>(p));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) rows[i][j] = cols[j][i];
  }
  return rows;
}

// =============================================================================
// 3. anovan (MATLAB: anovan — N-way ANOVA with Type I / II / III SS)
// =============================================================================

/** One row in an N-way ANOVA table. */
export interface AnovaTableRow {
  source: string;
  sumSq: number;
  df: number;
  meanSq: number;
  fStatistic: number;
  pValue: number;
}

/** Options for {@link anovan} and model-based {@link anova}. */
export interface AnovanOptions {
  /** Sum of squares type: `1` (sequential), `2` (hierarchical/marginal), or `3` (partial, default matching MATLAB). */
  ssType?: 1 | 2 | 3;
  /**
   * Model specification:
   * - `'linear'` (default): main effects only
   * - `'interaction'`: main effects plus all 2-way interactions
   * - `'full'`: all main effects and interactions up to order `k`
   * - `number[][]`: explicit term indicator matrix (rows = terms, cols = factors, 0/1)
   */
  model?: 'linear' | 'interaction' | 'full' | readonly (readonly number[])[];
  /** Custom factor names (default `['X1', 'X2', ...]`). */
  varnames?: readonly string[];
}

/** Result of {@link anovan}. */
export interface AnovanResult {
  /** P-values for each model term in table order. */
  pValues: number[];
  /** Full ANOVA table (term rows + `'Error'` + `'Total'`). */
  table: AnovaTableRow[];
  /** Sum of squares type used (`1`, `2`, or `3`). */
  ssType: 1 | 2 | 3;
  /** Residual sum of squares. */
  sse: number;
  /** Residual degrees of freedom. */
  dfError: number;
  /** Residual mean square error. */
  mse: number;
  /** Fitted design matrix (with intercept + sum-to-zero factor/interaction columns). */
  designMatrix: number[][];
  /** Minimum-norm least-squares coefficient vector β̂. */
  coefficients: number[];
  /** Model residuals `y - X β̂`. */
  residuals: number[];
  /** Sorted unique levels per factor. */
  factorLevels: FactorLabel[][];
  /** Factor names. */
  varnames: string[];
  /** Term subsets (arrays of 0-based factor indices). */
  terms: number[][];
}

const ANOVAN_ALLOWED_KEYS = new Set(['ssType', 'model', 'varnames']);

function _buildTermList(k: number, model: AnovanOptions['model']): number[][] {
  if (Array.isArray(model)) {
    const terms: number[][] = [];
    for (const row of model) {
      if (!Array.isArray(row) || row.length !== k) {
        throw new RangeError(`anovan: model term rows must have length ${k}`);
      }
      const subset: number[] = [];
      for (let j = 0; j < k; j++) if (row[j] !== 0) subset.push(j);
      if (subset.length > 0) terms.push(subset);
    }
    return terms;
  }
  const spec = model ?? 'linear';
  if (spec !== 'linear' && spec !== 'interaction' && spec !== 'full') {
    throw new TypeError(
      `anovan: model must be 'linear', 'interaction', 'full', or a term matrix (got ${JSON.stringify(spec)})`
    );
  }
  const maxOrder = spec === 'linear' ? 1 : spec === 'interaction' ? Math.min(2, k) : k;
  const terms: number[][] = [];
  const gen = (order: number, start: number, cur: number[]): void => {
    if (cur.length === order) {
      terms.push(cur.slice());
      return;
    }
    for (let i = start; i < k; i++) {
      cur.push(i);
      gen(order, i + 1, cur);
      cur.pop();
    }
  };
  for (let ord = 1; ord <= maxOrder; ord++) gen(ord, 0, []);
  return terms;
}

function _isSubsetOf(a: readonly number[], b: readonly number[]): boolean {
  if (a.length > b.length) return false;
  let j = 0;
  for (let i = 0; i < a.length; i++) {
    while (j < b.length && b[j] < a[i]) j++;
    if (j >= b.length || b[j] !== a[i]) return false;
  }
  return true;
}

/**
 * N-way Analysis of Variance for balanced or unbalanced designs (`MATLAB: anovan`).
 *
 * Computes exact Type I (sequential), Type II (hierarchical/marginal), or Type III
 * (partial, default) sums of squares using sum-to-zero effects coding and thin-SVD
 * orthogonal projections.
 */
export function anovan(
  yInput: Vec | VectorMatrix,
  factorsInput: readonly (readonly FactorLabel[])[],
  opts?: AnovanOptions
): AnovanResult {
  _assertAllowedOptionKeys('anovan', opts, ANOVAN_ALLOWED_KEYS);
  const ssRaw: unknown = opts?.ssType;
  let ssType: 1 | 2 | 3 = 3;
  if (ssRaw !== undefined) {
    if (ssRaw !== 1 && ssRaw !== 2 && ssRaw !== 3) {
      throw new TypeError(`anovan: ssType must be 1, 2, or 3 (got ${JSON.stringify(ssRaw)})`);
    }
    ssType = ssRaw;
  }

  const y = numberVector('anovan', yInput);
  const n = y.length;
  if (n < 2) throw new RangeError('anovan: y must have at least 2 observations');
  if (!Array.isArray(factorsInput) || factorsInput.length === 0) {
    throw new RangeError('anovan: must provide at least one factor vector');
  }
  const k = factorsInput.length;
  for (let j = 0; j < k; j++) {
    if (!Array.isArray(factorsInput[j]) || factorsInput[j].length !== n) {
      throw new RangeError('anovan: every factor vector must have the same length as y');
    }
  }
  const varnames =
    opts?.varnames !== undefined
      ? [...opts.varnames]
      : Array.from({ length: k }, (_, i) => `X${i + 1}`);
  if (varnames.length !== k) {
    throw new RangeError(`anovan: varnames must have length ${k}`);
  }

  if (hasNaN(y)) {
    return {
      pValues: [],
      table: [],
      ssType,
      sse: NaN,
      dfError: 0,
      mse: NaN,
      designMatrix: [],
      coefficients: [],
      residuals: new Array<number>(n).fill(NaN),
      factorLevels: [],
      varnames,
      terms: [],
    };
  }

  const terms = _buildTermList(k, opts?.model);
  const encoded = factorsInput.map((f) => _effectsColumns(f));
  const factorLevels = encoded.map((e) => e.levels);
  const interceptCol = new Array<number>(n).fill(1);

  // Build column block for each term
  const termBlocks: number[][][] = terms.map((subset) =>
    _interactionColumns(
      subset.map((idx) => encoded[idx].cols),
      n
    )
  );
  const termNames = terms.map((subset) => subset.map((idx) => varnames[idx]).join('*'));

  // Assemble full design matrix X = [1, term_0, term_1, ...]
  const fullCols: number[][] = [interceptCol];
  for (const blk of termBlocks) {
    for (const col of blk) fullCols.push(col);
  }
  const designMatrix = _colsToRows(fullCols, n);
  const { rss: sse, rank: fullRank } = _projectRSSAndRank(designMatrix, y);
  const dfError = n - fullRank;
  const mse = dfError > 0 ? sse / dfError : NaN;

  // Compute least-squares coefficients beta = pinv(X) * y and residuals
  const xPinv = pinv(designMatrix);
  const pTotal = fullCols.length;
  const coefficients = new Array<number>(pTotal).fill(0);
  for (let j = 0; j < pTotal; j++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += xPinv[j][i] * y[i];
    coefficients[j] = s;
  }
  const residuals = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let yhat = 0;
    for (let j = 0; j < pTotal; j++) yhat += designMatrix[i][j] * coefficients[j];
    residuals[i] = y[i] - yhat;
  }

  const yMean = _mean(y);
  let ssTotal = 0;
  for (let i = 0; i < n; i++) ssTotal += (y[i] - yMean) ** 2;

  const rssForTermIndices = (indices: readonly number[]): { rss: number; rank: number } => {
    const cols: number[][] = [interceptCol];
    for (const tIdx of indices) {
      for (const col of termBlocks[tIdx]) cols.push(col);
    }
    return _projectRSSAndRank(_colsToRows(cols, n), y);
  };

  const table: AnovaTableRow[] = [];
  const pValues: number[] = [];

  for (let t = 0; t < terms.length; t++) {
    let ss: number;
    let df: number;
    if (ssType === 1) {
      const prev = rssForTermIndices(Array.from({ length: t }, (_, i) => i));
      const curr = rssForTermIndices(Array.from({ length: t + 1 }, (_, i) => i));
      ss = Math.max(0, prev.rss - curr.rss);
      df = Math.max(0, curr.rank - prev.rank);
    } else if (ssType === 2) {
      // Hierarchical: exclude term t and any higher-order term containing term t as a subset.
      const baseIdx: number[] = [];
      for (let u = 0; u < terms.length; u++) {
        if (u === t) continue;
        if (_isSubsetOf(terms[t], terms[u])) continue;
        baseIdx.push(u);
      }
      const withoutT = rssForTermIndices(baseIdx);
      const withT = rssForTermIndices([...baseIdx, t]);
      ss = Math.max(0, withoutT.rss - withT.rss);
      df = Math.max(0, withT.rank - withoutT.rank);
    } else {
      // Type III: partial SS removing term t from full model (effects coding).
      const withoutIdx: number[] = [];
      for (let u = 0; u < terms.length; u++) if (u !== t) withoutIdx.push(u);
      const withoutT = rssForTermIndices(withoutIdx);
      ss = Math.max(0, withoutT.rss - sse);
      df = Math.max(0, fullRank - withoutT.rank);
    }

    const ms = df > 0 ? ss / df : NaN;
    const fStat = df > 0 && dfError > 0 ? (mse === 0 ? (ss === 0 ? 0 : Infinity) : ms / mse) : NaN;
    const pVal =
      df > 0 && dfError > 0 && Number.isFinite(fStat)
        ? fSF(fStat, df, dfError)
        : fStat === Infinity
          ? 0
          : NaN;

    table.push({
      source: termNames[t],
      sumSq: ss,
      df,
      meanSq: ms,
      fStatistic: fStat,
      pValue: pVal,
    });
    pValues.push(pVal);
  }

  table.push({
    source: 'Error',
    sumSq: sse,
    df: dfError,
    meanSq: mse,
    fStatistic: NaN,
    pValue: NaN,
  });
  table.push({
    source: 'Total',
    sumSq: ssTotal,
    df: n - 1,
    meanSq: NaN,
    fStatistic: NaN,
    pValue: NaN,
  });

  return {
    pValues,
    table,
    ssType,
    sse,
    dfError,
    mse,
    designMatrix,
    coefficients,
    residuals,
    factorLevels,
    varnames,
    terms,
  };
}

// =============================================================================
// 4. coeftest (MATLAB: coefTest — linear hypothesis F-test Hβ = c)
// =============================================================================

/** Linear model input accepted by {@link coeftest}. */
export interface AnovaCoefTestModelInput {
  /** Fitted coefficient vector β̂ (length `p`). */
  coefficients: readonly number[];
  /** Residual vector `y - Xβ̂` (length `n`). */
  residuals: readonly number[];
  /** Design matrix `X` (`n × p`; must match `coefficients` column ordering). */
  designMatrix: readonly (readonly number[])[];
}

/** Result of {@link coeftest}. */
export interface AnovaCoefTestResult {
  fStatistic: number;
  pValue: number;
  df1: number;
  df2: number;
}

/**
 * Perform an F-test of the general linear hypothesis `H * beta = c` on fitted linear
 * model coefficients (`MATLAB: coefTest`).
 *
 * When `H` is omitted, tests all non-intercept coefficients jointly equal to zero
 * (overall model F-test). When `c` is omitted, defaults to the zero vector.
 */
export function coeftest(
  model: AnovaCoefTestModelInput,
  H?: readonly (readonly number[])[],
  c?: readonly number[]
): AnovaCoefTestResult {
  const beta = model.coefficients;
  const resid = model.residuals;
  const X = model.designMatrix;
  const n = resid.length;
  const p = beta.length;
  if (n === 0 || p === 0 || X.length !== n || X.some((r) => r.length !== p)) {
    throw new RangeError(
      'coeftest: model designMatrix (n x p), residuals (n), and coefficients (p) must match'
    );
  }
  const { rank: rankX } = _projectRSSAndRank(X, resid);
  const df2 = n - rankX;
  if (df2 <= 0) {
    throw new RangeError('coeftest: insufficient residual degrees of freedom (n <= rank(X))');
  }

  let Hmat: number[][];
  if (H === undefined) {
    // Default: test all slope coefficients (indices 1..p-1) = 0, or all p if p === 1
    if (p === 1) {
      Hmat = [[1]];
    } else {
      Hmat = Array.from({ length: p - 1 }, (_, i) => {
        const row = new Array<number>(p).fill(0);
        row[i + 1] = 1;
        return row;
      });
    }
  } else {
    if (!Array.isArray(H) || H.length === 0 || H.some((r) => r.length !== p)) {
      throw new RangeError(`coeftest: hypothesis matrix H must be non-empty with ${p} columns`);
    }
    Hmat = H.map((r) => r.slice());
  }

  const qRows = Hmat.length;
  const cVec = c !== undefined ? [...c] : new Array<number>(qRows).fill(0);
  if (cVec.length !== qRows) {
    throw new RangeError(`coeftest: vector c must have length ${qRows}`);
  }

  // Residual variance s^2 = sum(e^2) / df2
  let sse = 0;
  for (let i = 0; i < n; i++) sse += resid[i] * resid[i];
  const s2 = sse / df2;

  // XtX = X^T X, covFactor = pinv(XtX)
  const XtX: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let i = 0; i < n; i++) {
    const row = X[i];
    for (let a = 0; a < p; a++) {
      for (let b = a; b < p; b++) {
        XtX[a][b] += row[a] * row[b];
      }
    }
  }
  for (let a = 0; a < p; a++) for (let b = 0; b < a; b++) XtX[a][b] = XtX[b][a];
  const XtXInv = pinv(XtX);

  // M = H * (X^T X)^+ * H^T (qRows x qRows)
  const HXtXInv: number[][] = Array.from({ length: qRows }, (_, i) =>
    Array.from({ length: p }, (_, j) => {
      let s = 0;
      for (let k = 0; k < p; k++) s += Hmat[i][k] * XtXInv[k][j];
      return s;
    })
  );
  const M: number[][] = Array.from({ length: qRows }, (_, i) =>
    Array.from({ length: qRows }, (_, j) => {
      let s = 0;
      for (let k = 0; k < p; k++) s += HXtXInv[i][k] * Hmat[j][k];
      return s;
    })
  );

  // Numerical rank of H (df1)
  const { S: sH } = svd(Hmat);
  const tolH = Math.max(qRows, p) * Number.EPSILON * 100 * (sH[0] ?? 0);
  let df1 = 0;
  for (const sv of sH) if (sv > tolH) df1++;
  if (df1 === 0) throw new RangeError('coeftest: hypothesis matrix H has rank 0');

  const diff = Hmat.map((row, i) => {
    let hb = 0;
    for (let j = 0; j < p; j++) hb += row[j] * beta[j];
    return hb - cVec[i];
  });

  const mInv = pinv(M);
  let quad = 0;
  for (let i = 0; i < qRows; i++) {
    let s = 0;
    for (let j = 0; j < qRows; j++) s += mInv[i][j] * diff[j];
    quad += diff[i] * s;
  }

  const fStatistic = s2 === 0 ? (quad === 0 ? 0 : Infinity) : quad / (df1 * s2);
  const pValue = Number.isFinite(fStatistic) ? fSF(fStatistic, df1, df2) : 0;
  return { fStatistic, pValue, df1, df2 };
}

// =============================================================================
// 5. margmean (MATLAB: margmean — estimated marginal / least-squares means)
// =============================================================================

/** One estimated marginal mean entry returned by {@link margmean}. */
export interface MarginalMeanEntry {
  /** Factor level(s) for this marginal mean. */
  levels: FactorLabel[];
  /** Estimated marginal (least-squares) mean. */
  mean: number;
  /** Standard error of the estimated marginal mean. */
  stdErr: number;
  /** Lower bound of confidence interval. */
  lower: number;
  /** Upper bound of confidence interval. */
  upper: number;
}

/** Options for {@link margmean}. */
export interface MargmeanOptions {
  /** Confidence level for marginal mean intervals (default `0.95`). */
  confidence?: number;
}

const MARGMEAN_ALLOWED_KEYS = new Set(['confidence']);

/**
 * Compute estimated marginal means (least-squares means / EMMs) for one or more factors
 * of a fitted {@link AnovanResult} model (`MATLAB: margmean`).
 *
 * Evaluates the fitted linear model averaged with equal weights over all levels of the
 * non-focal factors, returning marginal means, standard errors, and t-confidence intervals.
 */
export function margmean(
  model: AnovanResult,
  factorIndices: number | readonly number[],
  opts?: MargmeanOptions
): MarginalMeanEntry[] {
  _assertAllowedOptionKeys('margmean', opts, MARGMEAN_ALLOWED_KEYS);
  const confidence = opts?.confidence ?? 0.95;
  if (typeof confidence !== 'number' || !(confidence > 0 && confidence < 1)) {
    throw new RangeError('margmean: confidence must be in (0, 1)');
  }
  const focal = Array.isArray(factorIndices) ? [...factorIndices] : [factorIndices];
  const k = model.factorLevels.length;
  if (focal.length === 0 || focal.some((idx) => !Number.isInteger(idx) || idx < 0 || idx >= k)) {
    throw new RangeError(`margmean: factorIndices must contain valid indices in 0..${k - 1}`);
  }

  const X = model.designMatrix;
  const n = X.length;
  const p = model.coefficients.length;
  const XtX: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) {
      for (let b = a; b < p; b++) XtX[a][b] += X[i][a] * X[i][b];
    }
  }
  for (let a = 0; a < p; a++) for (let b = 0; b < a; b++) XtX[a][b] = XtX[b][a];
  const covBeta = pinv(XtX).map((row) => row.map((v) => v * model.mse));

  // Build effects row vector for a single factor level index
  const effectVecForFactor = (fIdx: number, lvIdx: number): number[] => {
    const L = model.factorLevels[fIdx].length;
    const v = new Array<number>(L - 1).fill(0);
    if (lvIdx < L - 1) v[lvIdx] = 1;
    else v.fill(-1);
    return v;
  };

  // Equal-weight average over non-focal factors: in sum-to-zero effects coding, the average
  // of effect vectors over all levels of a factor is the zero vector!
  const focalSet = new Set(focal);
  const designRowForFocalLevels = (focalLvMap: Map<number, number>): number[] => {
    const row: number[] = [1];
    for (const subset of model.terms) {
      // If any factor in `subset` is non-focal, its equal-weighted average is 0 => whole interaction averages to 0!
      if (subset.some((fIdx) => !focalSet.has(fIdx))) {
        const blockLen = subset.reduce(
          (acc, fIdx) => acc * (model.factorLevels[fIdx].length - 1),
          1
        );
        for (let c = 0; c < blockLen; c++) row.push(0);
      } else {
        let acc = [1];
        for (const fIdx of subset) {
          const ev = effectVecForFactor(fIdx, focalLvMap.get(fIdx) ?? 0);
          const next: number[] = [];
          for (const a of acc) for (const b of ev) next.push(a * b);
          acc = next;
        }
        for (const v of acc) row.push(v);
      }
    }
    return row;
  };

  // Cartesian product of focal factor level indices
  const combos: number[][] = [[]];
  for (const fIdx of focal) {
    const L = model.factorLevels[fIdx].length;
    const next: number[][] = [];
    for (const prefix of combos) {
      for (let lv = 0; lv < L; lv++) next.push([...prefix, lv]);
    }
    combos.length = 0;
    for (const item of next) combos.push(item);
  }

  const tCrit = model.dfError > 0 ? studentTQuantile(1 - (1 - confidence) / 2, model.dfError) : NaN;

  return combos.map((lvIndices) => {
    const map = new Map<number, number>();
    const levels: FactorLabel[] = [];
    focal.forEach((fIdx, pos) => {
      map.set(fIdx, lvIndices[pos]);
      levels.push(model.factorLevels[fIdx][lvIndices[pos]]);
    });
    const Lvec = designRowForFocalLevels(map);
    let est = 0;
    for (let j = 0; j < p; j++) est += Lvec[j] * model.coefficients[j];
    let varEst = 0;
    for (let i = 0; i < p; i++) {
      let s = 0;
      for (let j = 0; j < p; j++) s += covBeta[i][j] * Lvec[j];
      varEst += Lvec[i] * s;
    }
    const stdErr = Math.sqrt(Math.max(0, varEst));
    return {
      levels,
      mean: est,
      stdErr,
      lower: est - tCrit * stdErr,
      upper: est + tCrit * stdErr,
    };
  });
}

// =============================================================================
// 6. varianceComponent (MATLAB: varianceComponent — random-effects variance components)
// =============================================================================

/** Options for {@link varianceComponent}. */
export interface VarianceComponentOptions {
  /** Estimation method: `'anova'` (default, Henderson Method I / ANOVA MoM) or `'reml'` (restricted MLE). */
  method?: 'anova' | 'reml';
}

/** Result of {@link varianceComponent}. */
export interface VarianceComponentResult {
  /** Estimated between-group variance component σ²_b (clamped >= 0). */
  between: number;
  /** Estimated within-group (residual) variance component σ²_e. */
  within: number;
  /** Total variance σ²_b + σ²_e. */
  total: number;
  /** Intraclass correlation coefficient ICC = σ²_b / (σ²_b + σ²_e). */
  icc: number;
  /** Effective group size `n0` in the ANOVA EMS formula. */
  effectiveGroupSize: number;
  /** Estimation method used. */
  method: 'anova' | 'reml';
}

const VARCOMP_ALLOWED_KEYS = new Set(['method']);

/**
 * Estimate variance components (`between` σ²_b, `within` σ²_e, and intraclass correlation
 * ICC) for a one-way random-effects model (`MATLAB: varianceComponent`).
 *
 * Accepts either grouped observations `groups: number[][]` or `(y, groupLabels)` pairs,
 * supporting both `'anova'` (exact unbalanced Henderson Method-of-Moments) and `'reml'`
 * (restricted maximum likelihood via exact profile log-likelihood optimization).
 */
export function varianceComponent(
  groupsOrY: readonly Vec[] | Vec | VectorMatrix,
  groupLabelsOrOpts?: readonly FactorLabel[] | VarianceComponentOptions,
  optsArg?: VarianceComponentOptions
): VarianceComponentResult {
  const isGrouped =
    Array.isArray(groupsOrY) &&
    groupsOrY.length > 0 &&
    (Array.isArray(groupsOrY[0]) || ArrayBuffer.isView(groupsOrY[0]));

  let groups: number[][];
  let opts: VarianceComponentOptions | undefined;

  if (isGrouped) {
    if (optsArg !== undefined) {
      throw new TypeError('varianceComponent: unexpected third argument for grouped input');
    }
    opts = groupLabelsOrOpts as VarianceComponentOptions | undefined;
    groups = (groupsOrY as readonly Vec[]).map((g) => numberVector('varianceComponent', g));
  } else {
    const y = numberVector('varianceComponent', groupsOrY as Vec | VectorMatrix);
    if (!Array.isArray(groupLabelsOrOpts)) {
      throw new TypeError(
        'varianceComponent: second argument must be a group labels array when first argument is a 1D response'
      );
    }
    const labels = groupLabelsOrOpts as readonly FactorLabel[];
    if (labels.length !== y.length) {
      throw new RangeError('varianceComponent: y and groupLabels must have equal length');
    }
    const map = new Map<string, number[]>();
    for (let i = 0; i < y.length; i++) {
      const key = String(labels[i]);
      let bucket = map.get(key);
      if (!bucket) {
        bucket = [];
        map.set(key, bucket);
      }
      bucket.push(y[i]);
    }
    groups = [...map.values()];
    opts = optsArg;
  }

  _assertAllowedOptionKeys('varianceComponent', opts, VARCOMP_ALLOWED_KEYS);
  const mRaw: unknown = opts?.method;
  let method: 'anova' | 'reml' = 'anova';
  if (mRaw !== undefined) {
    if (mRaw !== 'anova' && mRaw !== 'reml') {
      throw new TypeError(
        `varianceComponent: method must be 'anova' or 'reml' (got ${JSON.stringify(mRaw)})`
      );
    }
    method = mRaw;
  }

  const k = groups.length;
  if (k < 2) throw new RangeError('varianceComponent: need at least 2 groups');
  let N = 0;
  let sumNiSq = 0;
  let grandSum = 0;
  for (const g of groups) {
    if (g.length < 1) throw new RangeError('varianceComponent: each group must be non-empty');
    if (hasNaN(g)) {
      return {
        between: NaN,
        within: NaN,
        total: NaN,
        icc: NaN,
        effectiveGroupSize: NaN,
        method,
      };
    }
    N += g.length;
    sumNiSq += g.length * g.length;
    for (const v of g) grandSum += v;
  }
  const dfWithin = N - k;
  if (dfWithin <= 0) {
    throw new RangeError('varianceComponent: need more total observations than groups');
  }

  const grandMean = grandSum / N;
  const gMeans = groups.map((g) => _mean(g));
  const gSizes = groups.map((g) => g.length);

  let ssb = 0;
  let ssw = 0;
  for (let i = 0; i < k; i++) {
    ssb += gSizes[i] * (gMeans[i] - grandMean) ** 2;
    for (const v of groups[i]) ssw += (v - gMeans[i]) ** 2;
  }
  const msb = ssb / (k - 1);
  const msw = ssw / dfWithin;
  const n0 = (N - sumNiSq / N) / (k - 1);

  if (method === 'anova') {
    const within = msw;
    const between = Math.max(0, (msb - msw) / n0);
    const total = between + within;
    const icc = total > 0 ? between / total : 0;
    return { between, within, total, icc, effectiveGroupSize: n0, method };
  }

  // Exact 1-way unbalanced REML via profile restricted log-likelihood over ratio rho = sigma_b^2 / sigma_e^2 >= 0.
  const negProfileReml = (rho: number): { nll: number; sigmaE2: number } => {
    let sumW = 0;
    let sumWY = 0;
    let logDetV = 0;
    for (let i = 0; i < k; i++) {
      const ni = gSizes[i];
      const denom = 1 + ni * rho;
      const wi = ni / denom;
      sumW += wi;
      sumWY += wi * gMeans[i];
      logDetV += Math.log(denom);
    }
    const muHat = sumWY / sumW;
    let quad = ssw;
    for (let i = 0; i < k; i++) {
      const ni = gSizes[i];
      const wi = ni / (1 + ni * rho);
      const d = gMeans[i] - muHat;
      quad += wi * d * d;
    }
    const sigmaE2 = quad / (N - 1);
    const nll = 0.5 * (logDetV + Math.log(sumW) + (N - 1) * Math.log(Math.max(1e-300, sigmaE2)));
    return { nll, sigmaE2 };
  };

  // Coarse log-grid search + golden-section refinement on rho >= 0
  let bestRho = 0;
  let bestObj = negProfileReml(0);
  const grid: number[] = [0];
  for (let exp = -8; exp <= 6; exp += 0.25) grid.push(Math.pow(10, exp));
  let bestIdx = 0;
  for (let i = 1; i < grid.length; i++) {
    const cur = negProfileReml(grid[i]);
    if (cur.nll < bestObj.nll) {
      bestObj = cur;
      bestRho = grid[i];
      bestIdx = i;
    }
  }
  let lo = bestIdx === 0 ? 0 : grid[bestIdx - 1];
  let hi = bestIdx === grid.length - 1 ? grid[bestIdx] * 10 : grid[bestIdx + 1];
  const phi = (Math.sqrt(5) - 1) / 2;
  let c = hi - phi * (hi - lo);
  let d = lo + phi * (hi - lo);
  let fc = negProfileReml(c).nll;
  let fd = negProfileReml(d).nll;
  for (let it = 0; it < 70; it++) {
    if (hi - lo <= 1e-12 * (1 + bestRho)) break;
    if (fc < fd) {
      hi = d;
      d = c;
      fd = fc;
      c = hi - phi * (hi - lo);
      fc = negProfileReml(c).nll;
    } else {
      lo = c;
      c = d;
      fc = fd;
      d = lo + phi * (hi - lo);
      fd = negProfileReml(d).nll;
    }
  }
  const optRho = 0.5 * (lo + hi);
  const opt = negProfileReml(optRho);
  const finalRho = opt.nll <= bestObj.nll ? optRho : bestRho;
  const finalWithin = opt.nll <= bestObj.nll ? opt.sigmaE2 : bestObj.sigmaE2;
  const between = finalRho * finalWithin;
  const total = between + finalWithin;
  const icc = total > 0 ? between / total : 0;
  return {
    between,
    within: finalWithin,
    total,
    icc,
    effectiveGroupSize: n0,
    method: 'reml',
  };
}
