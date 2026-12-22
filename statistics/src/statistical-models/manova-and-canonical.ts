/**
 * Multivariate ANOVA (MANOVA), canonical correlation analysis, and multivariate normality
 * tests (#1686 STAT-5 — MATLAB & Mathematica parity):
 *
 * - {@link manova1}: one-way MANOVA with dimension tests & canonical variates (`MATLAB: manova1`)
 * - {@link manova}: general one-way / multi-way MANOVA with Wilks/Pillai/Hotelling-Lawley/Roy (`MATLAB: manova`)
 * - {@link pillaiTraceTest}: Pillai's trace multivariate test (`Mathematica: PillaiTraceTest`)
 * - {@link wilksWTest}: Wilks' Lambda multivariate test (`Mathematica: WilksWTest`)
 * - {@link canoncorr}: canonical correlation analysis (`MATLAB: canoncorr`)
 * - {@link canonvars}: canonical variate scores and loadings (`MATLAB: canonvars`)
 * - {@link mardiaSkewnessTest}: Mardia multivariate skewness test (`Mathematica: MardiaSkewnessTest`)
 * - {@link mardiaKurtosisTest}: Mardia multivariate kurtosis test (`Mathematica: MardiaKurtosisTest`)
 * - {@link mardiaCombinedTest}: Mardia combined normality test (`Mathematica: MardiaCombinedTest`)
 * - {@link baringhausHenzeTest}: Baringhaus–Henze / Henze–Zirkler multivariate normality test (`Mathematica: BaringhausHenzeTest`)
 */
import { eig, pinv, svd } from '@danielsimonjr/mathts-matrix';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { hasNaN } from '@danielsimonjr/mathts-matrix/internal';
import { chiSquaredSF, fSF } from '../distribution-functions/cdf-quantile.js';
import { _assertAllowedOptionKeys, _mean, _zPValue } from '../tests-of-significance/shared.js';
import { type FactorLabel } from './anova-models.js';

// =============================================================================
// Shared matrix helpers
// =============================================================================

function _matMul(A: readonly (readonly number[])[], B: readonly (readonly number[])[]): number[][] {
  const m = A.length;
  const k = A[0].length;
  const n = B[0].length;
  const out: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (let t = 0; t < k; t++) {
      const ait = A[i][t];
      if (ait === 0) continue;
      for (let j = 0; j < n; j++) out[i][j] += ait * B[t][j];
    }
  }
  return out;
}

function _transpose(A: readonly (readonly number[])[]): number[][] {
  const m = A.length;
  const n = A[0].length;
  const out: number[][] = Array.from({ length: n }, () => new Array<number>(m));
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) out[j][i] = A[i][j];
  return out;
}

/**
 * Symmetric inverse square root `W^(-1/2)` and inverse `W^(-1)` of a symmetric positive
 * definite matrix `W` via eigendecomposition.
 */
function _symInvSqrt(W: readonly (readonly number[])[]): {
  invSqrt: number[][];
  inv: number[][];
} {
  const p = W.length;
  const { values, vectors } = eig(W as number[][]);
  const invSqrt: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const inv: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const maxLam = Math.max(...values.map((v) => v.re), 0);
  const tol = p * Number.EPSILON * 100 * maxLam;
  for (let k = 0; k < p; k++) {
    const lam = values[k].re;
    if (!(lam > tol)) {
      throw new RangeError('multivariate matrix is singular or not positive definite');
    }
    const sInv = 1 / Math.sqrt(lam);
    const lInv = 1 / lam;
    const vk = vectors[k];
    for (let i = 0; i < p; i++) {
      for (let j = 0; j < p; j++) {
        invSqrt[i][j] += sInv * vk[i] * vk[j];
        inv[i][j] += lInv * vk[i] * vk[j];
      }
    }
  }
  return { invSqrt, inv };
}

/**
 * Solve generalized symmetric eigenproblem `B v = lambda W v` with SPD `W` and symmetric
 * PSD `B`. Returns descending eigenvalues `>= 0` and eigenvectors as columns of `p × p` matrix
 * normalized such that `V^T (W / dfE) V = I` (MATLAB `manova1` scaling).
 */
function _generalizedEigBW(
  B: readonly (readonly number[])[],
  W: readonly (readonly number[])[],
  dfE: number
): { eigenvalues: number[]; eigenvectors: number[][] } {
  const p = W.length;
  const { invSqrt } = _symInvSqrt(W);
  const M = _matMul(_matMul(invSqrt, B), invSqrt);
  // Symmetrize M to kill numerical asymmetry
  for (let i = 0; i < p; i++) {
    for (let j = i + 1; j < p; j++) {
      const avg = 0.5 * (M[i][j] + M[j][i]);
      M[i][j] = avg;
      M[j][i] = avg;
    }
  }
  const { values, vectors } = eig(M);
  const pairs = values
    .map((v, idx) => ({ lam: Math.max(0, v.re), u: vectors[idx] }))
    .sort((a, b) => b.lam - a.lam);

  const eigenvalues = pairs.map((pr) => pr.lam);
  const scale = Math.sqrt(dfE);
  // v_k = sqrt(dfE) * W^(-1/2) * u_k => v_k^T (W / dfE) v_k = 1
  const eigenvectors: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let col = 0; col < p; col++) {
    const u = pairs[col].u;
    for (let i = 0; i < p; i++) {
      let s = 0;
      for (let j = 0; j < p; j++) s += invSqrt[i][j] * u[j];
      eigenvectors[i][col] = s * scale;
    }
  }
  return { eigenvalues, eigenvectors };
}

// =============================================================================
// Four standard MANOVA test statistics from eigenvalues of W^{-1} B
// =============================================================================

/** One multivariate test statistic with its F-approximation and p-value. */
export interface MultivariateStatDetail {
  statistic: number;
  fStatistic: number;
  df1: number;
  df2: number;
  pValue: number;
}

/** Bundle of all four standard MANOVA test statistics. */
export interface ManovaStatsBundle {
  wilks: MultivariateStatDetail;
  pillai: MultivariateStatDetail;
  hotellingLawley: MultivariateStatDetail;
  roy: MultivariateStatDetail;
  eigenvalues: number[];
  dfHypothesis: number;
  dfError: number;
}

function _computeFourManovaStats(
  eigenvalues: readonly number[],
  p: number,
  dfH: number,
  dfE: number
): ManovaStatsBundle {
  const s = Math.min(p, dfH);
  const lams = eigenvalues.slice(0, s);
  const m = (Math.abs(p - dfH) - 1) / 2;
  const N = (dfE - p - 1) / 2;

  // 1. Wilks' Lambda + Rao's F approximation (exact for s <= 2 or p <= 2)
  let wilksStat = 1;
  for (const lam of lams) wilksStat /= 1 + lam;
  const r = dfE - (p - dfH + 1) / 2;
  const u = (p * dfH - 2) / 4;
  const denomT = p * p + dfH * dfH - 5;
  const t = denomT > 0 ? Math.sqrt((p * p * dfH * dfH - 4) / denomT) : 1;
  const wDf1 = p * dfH;
  const wDf2 = r * t - 2 * u;
  const lamPow = Math.pow(Math.max(1e-300, wilksStat), 1 / t);
  const wF = wDf2 > 0 ? ((1 - lamPow) / lamPow) * (wDf2 / wDf1) : NaN;
  const wP = Number.isFinite(wF) && wDf2 > 0 ? fSF(wF, wDf1, wDf2) : NaN;

  // 2. Pillai's Trace
  let pillaiStat = 0;
  for (const lam of lams) pillaiStat += lam / (1 + lam);
  const pDf1 = s * (2 * m + s + 1);
  const pDf2 = s * (2 * N + s + 1);
  const pF =
    pDf2 > 0 && s - pillaiStat > 0
      ? ((2 * N + s + 1) / (2 * m + s + 1)) * (pillaiStat / (s - pillaiStat))
      : pillaiStat >= s
        ? Infinity
        : NaN;
  const pP = Number.isFinite(pF) && pDf2 > 0 ? fSF(pF, pDf1, pDf2) : pF === Infinity ? 0 : NaN;

  // 3. Hotelling-Lawley Trace
  let hlStat = 0;
  for (const lam of lams) hlStat += lam;
  const hlDf1 = s * (2 * m + s + 1);
  const hlDf2 = 2 * (s * N + 1);
  const hlF = hlDf2 > 0 ? (hlDf2 * hlStat) / (s * s * (2 * m + s + 1)) : NaN;
  const hlP = Number.isFinite(hlF) && hlDf2 > 0 ? fSF(hlF, hlDf1, hlDf2) : NaN;

  // 4. Roy's Largest Root
  const royStat = lams[0] ?? 0;
  const rMax = Math.max(p, dfH);
  const rDf1 = rMax;
  const rDf2 = dfE - rMax + dfH;
  const rF = rDf2 > 0 ? (royStat * rDf2) / rDf1 : NaN;
  const rP = Number.isFinite(rF) && rDf2 > 0 ? fSF(rF, rDf1, rDf2) : NaN;

  return {
    wilks: { statistic: wilksStat, fStatistic: wF, df1: wDf1, df2: wDf2, pValue: wP },
    pillai: { statistic: pillaiStat, fStatistic: pF, df1: pDf1, df2: pDf2, pValue: pP },
    hotellingLawley: { statistic: hlStat, fStatistic: hlF, df1: hlDf1, df2: hlDf2, pValue: hlP },
    roy: { statistic: royStat, fStatistic: rF, df1: rDf1, df2: rDf2, pValue: rP },
    eigenvalues: [...eigenvalues],
    dfHypothesis: dfH,
    dfError: dfE,
  };
}

/** Compute one-way between-groups SSCP `B` and within-groups SSCP `W` from grouped multivariate samples. */
function _oneWaySSCP(
  X: readonly (readonly number[])[],
  groups: readonly FactorLabel[]
): {
  B: number[][];
  W: number[][];
  dfB: number;
  dfW: number;
  p: number;
  n: number;
  groupLevels: FactorLabel[];
  groupMeans: number[][];
  grandMean: number[];
} {
  const n = X.length;
  const p = X[0].length;
  const buckets = new Map<FactorLabel, number[][]>();
  for (let i = 0; i < n; i++) {
    const g = groups[i];
    let arr = buckets.get(g);
    if (!arr) {
      arr = [];
      buckets.set(g, arr);
    }
    arr.push(X[i].slice());
  }
  const groupLevels = [...buckets.keys()];
  const k = groupLevels.length;
  if (k < 2) throw new RangeError('manova: need at least 2 distinct groups');
  const dfB = k - 1;
  const dfW = n - k;
  if (dfW <= p) {
    throw new RangeError(
      `manova: within-group degrees of freedom (${dfW}) must exceed number of variables (${p})`
    );
  }

  const grandMean = Array.from({ length: p }, (_, j) => _mean(X.map((r) => r[j])));
  const groupMeans: number[][] = [];
  const B: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const W: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));

  for (const lv of groupLevels) {
    const rows = buckets.get(lv) ?? [];
    const ni = rows.length;
    const gm = Array.from({ length: p }, (_, j) => _mean(rows.map((r) => r[j])));
    groupMeans.push(gm);
    for (let a = 0; a < p; a++) {
      for (let b = 0; b < p; b++) {
        B[a][b] += ni * (gm[a] - grandMean[a]) * (gm[b] - grandMean[b]);
      }
    }
    for (const row of rows) {
      for (let a = 0; a < p; a++) {
        for (let b = 0; b < p; b++) {
          W[a][b] += (row[a] - gm[a]) * (row[b] - gm[b]);
        }
      }
    }
  }

  return { B, W, dfB, dfW, p, n, groupLevels, groupMeans, grandMean };
}

// =============================================================================
// 1. manova1 (MATLAB: manova1)
// =============================================================================

/** Options for {@link manova1}. */
export interface Manova1Options {
  /** Significance level α for estimating dimension `d` (default `0.05`). */
  alpha?: number;
}

/** Result of {@link manova1}. */
export interface Manova1Result {
  /** Estimated dimension of the group means (`0..min(p, k - 1)`). */
  d: number;
  /** Sequential Bartlett χ² p-values testing dimension `<= 0, <= 1, ..., <= s - 1`. */
  p: number[];
  /** Between-groups SSCP matrix `B`. */
  B: number[][];
  /** Within-groups SSCP matrix `W`. */
  W: number[][];
  /** Total SSCP matrix `T = B + W`. */
  T: number[][];
  /** Eigenvalues of `W^{-1} B` in descending order. */
  eigenval: number[];
  /** Canonical eigenvectors (columns) scaled so within-group covariance is identity. */
  eigenvec: number[][];
  /** Canonical variate scores for each observation (`n × p`). */
  canon: number[][];
  /** Sequential Wilks' Lambda statistics for each dimension. */
  lambda: number[];
  /** Sequential Bartlett χ² statistics. */
  chisq: number[];
  /** Sequential Bartlett χ² degrees of freedom. */
  chisqdf: number[];
  /** Full Wilks / Pillai / Hotelling-Lawley / Roy statistics bundle. */
  stats: ManovaStatsBundle;
  /** Group levels and group mean vectors. */
  groupLevels: FactorLabel[];
  groupMeans: number[][];
}

const MANOVA1_ALLOWED_KEYS = new Set(['alpha']);

/**
 * One-way Multivariate Analysis of Variance (`MATLAB: manova1`).
 *
 * Tests equality of multivariate mean vectors across `k >= 2` groups, estimates the
 * dimension `d` of the space spanned by group means via Bartlett's sequential χ² tests,
 * and computes canonical variables and all four standard MANOVA statistics.
 */
export function manova1(
  XInput: NativeMatrixInput<readonly (readonly number[])[]>,
  group: readonly FactorLabel[],
  opts?: Manova1Options
): Manova1Result {
  _assertAllowedOptionKeys('manova1', opts, MANOVA1_ALLOWED_KEYS);
  const alpha = opts?.alpha ?? 0.05;
  if (typeof alpha !== 'number' || !(alpha > 0 && alpha < 1)) {
    throw new RangeError('manova1: alpha must be in (0, 1)');
  }
  const X = nativeMatrixRows(XInput);
  const n = X.length;
  if (n < 3 || X[0].length < 1 || X.some((r) => r.length !== X[0].length)) {
    throw new RangeError('manova1: X must be a rectangular matrix with >= 3 rows');
  }
  if (!Array.isArray(group) || group.length !== n) {
    throw new RangeError('manova1: group must have the same length as rows of X');
  }
  if (X.some((r) => hasNaN(r))) {
    throw new RangeError('manova1: X must not contain NaN');
  }

  const { B, W, dfB, dfW, p, groupLevels, groupMeans, grandMean } = _oneWaySSCP(X, group);
  const T = B.map((row, i) => row.map((v, j) => v + W[i][j]));
  const { eigenvalues, eigenvectors } = _generalizedEigBW(B, W, dfW);
  const stats = _computeFourManovaStats(eigenvalues, p, dfB, dfW);

  const s = Math.min(p, dfB);
  const lambda: number[] = [];
  const chisq: number[] = [];
  const chisqdf: number[] = [];
  const pVals: number[] = [];

  // Bartlett's sequential chi-square tests for dimension <= j (j = 0..s-1), matching MATLAB manova1.
  const kGroups = dfB + 1;
  for (let j = 0; j < s; j++) {
    let lamJ = 1;
    for (let idx = j; idx < s; idx++) lamJ /= 1 + eigenvalues[idx];
    const dfJ = (p - j) * (kGroups - 1 - j);
    const mult = n - 1 - 0.5 * (p + kGroups);
    const chiJ = Math.max(0, -mult * Math.log(Math.max(1e-300, lamJ)));
    const pJ = chiSquaredSF(chiJ, dfJ);
    lambda.push(lamJ);
    chisq.push(chiJ);
    chisqdf.push(dfJ);
    pVals.push(pJ);
  }

  let d = 0;
  while (d < s && pVals[d] <= alpha) d++;

  // Canonical variate scores: (X - grandMean) * eigenvec
  const Xc = X.map((row) => row.map((v, j) => v - grandMean[j]));
  const canon = _matMul(Xc, eigenvectors);

  return {
    d,
    p: pVals,
    B,
    W,
    T,
    eigenval: eigenvalues,
    eigenvec: eigenvectors,
    canon,
    lambda,
    chisq,
    chisqdf,
    stats,
    groupLevels,
    groupMeans,
  };
}

// =============================================================================
// 2. manova (MATLAB: manova — general multi-factor MANOVA)
// =============================================================================

/** Options for {@link manova}. */
export interface ManovaOptions {
  /** Factor names (default `['X1', 'X2', ...]`). */
  varnames?: readonly string[];
}

/** Per-factor multivariate hypothesis table entry in {@link ManovaResult}. */
export interface ManovaEffectResult extends ManovaStatsBundle {
  source: string;
}

/** Result of {@link manova}. */
export interface ManovaResult {
  effects: ManovaEffectResult[];
  errorSSCP: number[][];
  dfError: number;
}

const MANOVA_ALLOWED_KEYS = new Set(['varnames']);

/** Compute residual SSCP matrix `Y^T (I - P_X) Y` and design rank via thin SVD. */
function _multivariateRSSCP(
  X: readonly (readonly number[])[],
  Y: readonly (readonly number[])[]
): { E: number[][]; rank: number } {
  const n = Y.length;
  const p = Y[0].length;
  const m = X[0].length;
  const { U, S } = svd(X as number[][]);
  const maxS = S[0] ?? 0;
  const tol = Math.max(n, m) * Number.EPSILON * 100 * maxS;
  const activeCols: number[] = [];
  for (let k = 0; k < S.length; k++) if (S[k] > tol) activeCols.push(k);
  const rank = activeCols.length;

  // Project each response column onto active left singular vectors U[:, activeCols]
  const resid: number[][] = Array.from({ length: n }, (_, i) => Y[i].slice());
  for (const k of activeCols) {
    for (let c = 0; c < p; c++) {
      let dot = 0;
      for (let i = 0; i < n; i++) dot += U[i][k] * Y[i][c];
      for (let i = 0; i < n; i++) resid[i][c] -= dot * U[i][k];
    }
  }
  const E: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) {
      for (let b = a; b < p; b++) E[a][b] += resid[i][a] * resid[i][b];
    }
  }
  for (let a = 0; a < p; a++) for (let b = 0; b < a; b++) E[a][b] = E[b][a];
  return { E, rank };
}

/**
 * General one-way or multi-way Multivariate Analysis of Variance (`MATLAB: manova`).
 *
 * Computes Type III hypothesis SSCP matrix `H_t` and error SSCP matrix `E` for each factor
 * and reports Wilks' Lambda, Pillai's trace, Hotelling–Lawley trace, and Roy's largest root.
 */
export function manova(
  YInput: NativeMatrixInput<readonly (readonly number[])[]>,
  factorsInput: readonly FactorLabel[] | readonly (readonly FactorLabel[])[],
  opts?: ManovaOptions
): ManovaResult {
  _assertAllowedOptionKeys('manova', opts, MANOVA_ALLOWED_KEYS);
  const Y = nativeMatrixRows(YInput);
  const n = Y.length;
  if (n < 3 || Y[0].length < 1 || Y.some((r) => r.length !== Y[0].length)) {
    throw new RangeError('manova: Y must be a rectangular matrix with >= 3 rows');
  }
  const p = Y[0].length;
  const factors: readonly (readonly FactorLabel[])[] =
    Array.isArray(factorsInput) && factorsInput.length > 0 && Array.isArray(factorsInput[0])
      ? (factorsInput as readonly (readonly FactorLabel[])[])
      : [factorsInput as readonly FactorLabel[]];
  const k = factors.length;
  for (const f of factors) {
    if (!Array.isArray(f) || f.length !== n) {
      throw new RangeError('manova: every factor vector must have the same length as rows of Y');
    }
  }
  const varnames =
    opts?.varnames !== undefined
      ? [...opts.varnames]
      : Array.from({ length: k }, (_, i) => `X${i + 1}`);

  // Build effects-coded columns for each factor
  const blocks: number[][][] = factors.map((f) => {
    const levels = [...new Set(f)].sort((a, b) =>
      String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0
    );
    const L = levels.length;
    if (L < 2) throw new RangeError('manova: every factor must have at least 2 distinct levels');
    const map = new Map<FactorLabel, number>();
    levels.forEach((lv, idx) => map.set(lv, idx));
    const cols: number[][] = Array.from({ length: L - 1 }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      const idx = map.get(f[i]) ?? 0;
      if (idx < L - 1) cols[idx][i] = 1;
      else for (let c = 0; c < L - 1; c++) cols[c][i] = -1;
    }
    return cols;
  });

  const buildX = (excludeIdx?: number): number[][] => {
    const cols: number[][] = [new Array<number>(n).fill(1)];
    for (let f = 0; f < k; f++) {
      if (f === excludeIdx) continue;
      for (const col of blocks[f]) cols.push(col);
    }
    return Array.from({ length: n }, (_, i) => cols.map((c) => c[i]));
  };

  const fullX = buildX();
  const { E: errorSSCP, rank: fullRank } = _multivariateRSSCP(fullX, Y);
  const dfError = n - fullRank;
  if (dfError <= p) {
    throw new RangeError(`manova: dfError (${dfError}) must exceed response dimension (${p})`);
  }

  const effects: ManovaEffectResult[] = [];
  for (let f = 0; f < k; f++) {
    const redX = buildX(f);
    const { E: redE, rank: redRank } = _multivariateRSSCP(redX, Y);
    const dfH = fullRank - redRank;
    const H = redE.map((row, i) => row.map((v, j) => v - errorSSCP[i][j]));
    const { eigenvalues } = _generalizedEigBW(H, errorSSCP, dfError);
    const bundle = _computeFourManovaStats(eigenvalues, p, dfH, dfError);
    effects.push({ source: varnames[f], ...bundle });
  }

  return { effects, errorSSCP, dfError };
}

// =============================================================================
// 3. pillaiTraceTest & 4. wilksWTest (Mathematica: PillaiTraceTest, WilksWTest)
// =============================================================================

function _groupsToXY(
  fn: string,
  groups: readonly NativeMatrixInput<readonly (readonly number[])[]>[]
): { X: number[][]; labels: number[] } {
  if (!Array.isArray(groups) || groups.length < 2) {
    throw new RangeError(`${fn}: need at least 2 multivariate sample groups`);
  }
  const X: number[][] = [];
  const labels: number[] = [];
  let p = -1;
  for (let g = 0; g < groups.length; g++) {
    const mat = nativeMatrixRows(groups[g]);
    if (mat.length < 2) throw new RangeError(`${fn}: each group needs at least 2 observations`);
    if (p < 0) p = mat[0].length;
    for (const row of mat) {
      if (row.length !== p)
        throw new RangeError(`${fn}: all observations must have the same dimension`);
      X.push(row.slice());
      labels.push(g);
    }
  }
  return { X, labels };
}

/**
 * Pillai's trace multivariate test for equality of group mean vectors across `k >= 2`
 * multivariate samples (Mathematica `PillaiTraceTest`).
 */
export function pillaiTraceTest(
  groups: readonly NativeMatrixInput<readonly (readonly number[])[]>[]
): MultivariateStatDetail {
  const { X, labels } = _groupsToXY('pillaiTraceTest', groups);
  const { B, W, dfB, dfW, p } = _oneWaySSCP(X, labels);
  const { eigenvalues } = _generalizedEigBW(B, W, dfW);
  return _computeFourManovaStats(eigenvalues, p, dfB, dfW).pillai;
}

/**
 * Wilks' Lambda (W) multivariate test for equality of group mean vectors across `k >= 2`
 * multivariate samples (Mathematica `WilksWTest`).
 */
export function wilksWTest(
  groups: readonly NativeMatrixInput<readonly (readonly number[])[]>[]
): MultivariateStatDetail {
  const { X, labels } = _groupsToXY('wilksWTest', groups);
  const { B, W, dfB, dfW, p } = _oneWaySSCP(X, labels);
  const { eigenvalues } = _generalizedEigBW(B, W, dfW);
  return _computeFourManovaStats(eigenvalues, p, dfB, dfW).wilks;
}

// =============================================================================
// 5. canoncorr & 6. canonvars (MATLAB: canoncorr, canonvars)
// =============================================================================

/** Statistical inference summary returned by {@link canoncorr}. */
export interface CanonCorrStats {
  wilks: number[];
  fStatistic: number[];
  df1: number[];
  df2: number[];
  pValue: number[];
  chisq: number[];
  dfChisq: number[];
  pChisq: number[];
}

/** Result of {@link canoncorr}. */
export interface CanonCorrResult {
  /** Sample canonical coefficients for `X` (`p1 × d`). */
  A: number[][];
  /** Sample canonical coefficients for `Y` (`p2 × d`). */
  B: number[][];
  /** Canonical correlations in descending order (length `d = min(rank(X), rank(Y))`). */
  r: number[];
  /** Canonical variates (scores) for `X`: `(X - mean(X)) * A` (`n × d`). */
  U: number[][];
  /** Canonical variates (scores) for `Y`: `(Y - mean(Y)) * B` (`n × d`). */
  V: number[][];
  /** Sequential Wilks / Rao-F / Bartlett-χ² significance tests. */
  stats: CanonCorrStats;
}

/**
 * Canonical Correlation Analysis (`MATLAB: canoncorr`).
 *
 * Uses column-centered thin SVD orthonormal bases `Qx`, `Qy` and SVD of `Qx^T Qy` for
 * rank-safe canonical correlations, unit-variance canonical variates `U`, `V` (`ddof = 1`),
 * and sequential Rao F / Bartlett χ² tests.
 */
export function canoncorr(
  XInput: NativeMatrixInput<readonly (readonly number[])[]>,
  YInput: NativeMatrixInput<readonly (readonly number[])[]>
): CanonCorrResult {
  const X = nativeMatrixRows(XInput);
  const Y = nativeMatrixRows(YInput);
  const n = X.length;
  if (n < 3 || Y.length !== n) {
    throw new RangeError('canoncorr: X and Y must have the same number of rows (>= 3)');
  }
  const p1 = X[0].length;
  const p2 = Y[0].length;
  if (p1 < 1 || p2 < 1 || X.some((r) => r.length !== p1) || Y.some((r) => r.length !== p2)) {
    throw new RangeError('canoncorr: X and Y must be non-empty rectangular matrices');
  }
  if (X.some((r) => hasNaN(r)) || Y.some((r) => hasNaN(r))) {
    throw new RangeError('canoncorr: X and Y must not contain NaN');
  }

  const mx = Array.from({ length: p1 }, (_, j) => _mean(X.map((r) => r[j])));
  const my = Array.from({ length: p2 }, (_, j) => _mean(Y.map((r) => r[j])));
  const Xc = X.map((row) => row.map((v, j) => v - mx[j]));
  const Yc = Y.map((row) => row.map((v, j) => v - my[j]));

  const svdX = svd(Xc);
  const svdY = svd(Yc);
  const tolX = Math.max(n, p1) * Number.EPSILON * 100 * (svdX.S[0] ?? 0);
  const tolY = Math.max(n, p2) * Number.EPSILON * 100 * (svdY.S[0] ?? 0);
  const r1 = svdX.S.filter((s) => s > tolX).length;
  const r2 = svdY.S.filter((s) => s > tolY).length;
  const d = Math.min(r1, r2);
  if (d === 0) throw new RangeError('canoncorr: X or Y has zero variance (rank 0)');

  // Orthonormal bases Qx (n x r1), Qy (n x r2)
  const Qx = svdX.U.map((row) => row.slice(0, r1));
  const Qy = svdY.U.map((row) => row.slice(0, r2));

  // Cross-product C = Qx^T * Qy (r1 x r2)
  const C = _matMul(_transpose(Qx), Qy);
  const svdC = svd(C);

  const r = svdC.S.slice(0, d).map((v) => Math.max(0, Math.min(1, v)));
  const scale = Math.sqrt(n - 1);

  // Back-transform to original coordinates:
  // Xc = Qx * Sx * Vx^T => A = Vx[:, :r1] * Sx^(-1) * Uc[:, :d] * sqrt(n - 1)
  const Uc = svdC.U.map((row) => row.slice(0, d));
  const Vc = svdC.V.map((row) => row.slice(0, d));

  const A: number[][] = Array.from({ length: p1 }, () => new Array<number>(d).fill(0));
  for (let i = 0; i < p1; i++) {
    for (let c = 0; c < d; c++) {
      let s = 0;
      for (let k = 0; k < r1; k++) s += (svdX.V[i][k] / svdX.S[k]) * Uc[k][c];
      A[i][c] = s * scale;
    }
  }
  const B: number[][] = Array.from({ length: p2 }, () => new Array<number>(d).fill(0));
  for (let i = 0; i < p2; i++) {
    for (let c = 0; c < d; c++) {
      let s = 0;
      for (let k = 0; k < r2; k++) s += (svdY.V[i][k] / svdY.S[k]) * Vc[k][c];
      B[i][c] = s * scale;
    }
  }

  const U = _matMul(Xc, A);
  const V = _matMul(Yc, B);

  // Sequential Wilks Lambda, Rao's F, and Bartlett's chi-square tests (MATLAB canoncorr stats)
  const wilks: number[] = [];
  const fStatistic: number[] = [];
  const df1: number[] = [];
  const df2: number[] = [];
  const pValue: number[] = [];
  const chisq: number[] = [];
  const dfChisq: number[] = [];
  const pChisq: number[] = [];

  for (let k = 0; k < d; k++) {
    let w = 1;
    for (let j = k; j < d; j++) w *= Math.max(0, 1 - r[j] * r[j]);
    const pk = r1 - k;
    const qk = r2 - k;
    const dfC = pk * qk;
    const bartlettMult = n - 1 - k - 0.5 * (pk + qk + 1);
    const chi = Math.max(0, -bartlettMult * Math.log(Math.max(1e-300, w)));
    const pC = chiSquaredSF(chi, dfC);

    // Rao's F approximation
    const sVal =
      pk * pk + qk * qk - 5 > 0 ? Math.sqrt((pk * pk * qk * qk - 4) / (pk * pk + qk * qk - 5)) : 1;
    const d1 = pk * qk;
    const d2 = (n - 1 - k - 0.5 * (pk + qk + 1)) * sVal - 0.5 * pk * qk + 1;
    const wPow = Math.pow(Math.max(1e-300, w), 1 / sVal);
    const fVal = d2 > 0 ? ((1 - wPow) / wPow) * (d2 / d1) : NaN;
    const pF = Number.isFinite(fVal) && d2 > 0 ? fSF(fVal, d1, d2) : NaN;

    wilks.push(w);
    fStatistic.push(fVal);
    df1.push(d1);
    df2.push(d2);
    pValue.push(pF);
    chisq.push(chi);
    dfChisq.push(dfC);
    pChisq.push(pC);
  }

  return {
    A,
    B,
    r,
    U,
    V,
    stats: { wilks, fStatistic, df1, df2, pValue, chisq, dfChisq, pChisq },
  };
}

/** Result of {@link canonvars}. */
export interface CanonVarsResult {
  /** Canonical variate scores (`n × d`). */
  scores: number[][];
  /** Canonical coefficients (weights, `p × d`). */
  coefficients: number[][];
  /** Group mean vectors in canonical space (present for MANOVA inputs). */
  groupMeans?: number[][];
  /** Canonical eigenvalues (present for MANOVA inputs) or canonical correlations (for paired X, Y). */
  values: number[];
}

/**
 * Compute canonical variables (scores, coefficients, and group means) from either a
 * {@link Manova1Result}, a `(X, group)` one-way MANOVA dataset, or paired `(X, Y)`
 * canonical correlation matrices (`MATLAB: canonvars`).
 */
export function canonvars(
  inputOrX: Manova1Result | NativeMatrixInput<readonly (readonly number[])[]>,
  groupOrY?: readonly FactorLabel[] | NativeMatrixInput<readonly (readonly number[])[]>
): CanonVarsResult {
  if (
    typeof inputOrX === 'object' &&
    inputOrX !== null &&
    'canon' in inputOrX &&
    'eigenvec' in inputOrX
  ) {
    const m = inputOrX;
    const grandMean = Array.from({ length: m.groupMeans[0].length }, (_, j) =>
      _mean(m.groupMeans.map((gm) => gm[j]))
    );
    const groupMeans = _matMul(
      m.groupMeans.map((gm) => gm.map((v, j) => v - grandMean[j])),
      m.eigenvec
    );
    return {
      scores: m.canon,
      coefficients: m.eigenvec,
      groupMeans,
      values: m.eigenval,
    };
  }
  if (groupOrY === undefined) {
    throw new TypeError('canonvars: provide a Manova1Result, (X, group), or (X, Y)');
  }
  const is2DY =
    Array.isArray(groupOrY) &&
    groupOrY.length > 0 &&
    (Array.isArray(groupOrY[0]) || ArrayBuffer.isView(groupOrY[0]));
  if (is2DY) {
    const cc = canoncorr(
      inputOrX as NativeMatrixInput<readonly (readonly number[])[]>,
      groupOrY as NativeMatrixInput<readonly (readonly number[])[]>
    );
    return {
      scores: cc.U,
      coefficients: cc.A,
      values: cc.r,
    };
  }
  const m = manova1(
    inputOrX as NativeMatrixInput<readonly (readonly number[])[]>,
    groupOrY as readonly FactorLabel[]
  );
  return canonvars(m);
}

// =============================================================================
// 7, 8, 9. Mardia's Multivariate Normality Tests (Mathematica)
// =============================================================================

/** Options for {@link mardiaSkewnessTest} and {@link mardiaCombinedTest}. */
export interface MardiaTestOptions {
  /** Apply Mardia's small-sample correction factor for `n < 20` (default `false`). */
  smallSampleCorrection?: boolean;
}

/** Result of {@link mardiaSkewnessTest}. */
export interface MardiaSkewnessResult {
  /** Mardia multivariate skewness `b_{1,p}`. */
  skewness: number;
  /** Chi-square test statistic `n * b_{1,p} / 6` (or small-sample corrected). */
  statistic: number;
  /** Degrees of freedom `p(p + 1)(p + 2) / 6`. */
  degreesOfFreedom: number;
  pValue: number;
}

/** Result of {@link mardiaKurtosisTest}. */
export interface MardiaKurtosisResult {
  /** Mardia multivariate kurtosis `b_{2,p}`. */
  kurtosis: number;
  /** Standardized normal z-statistic. */
  statistic: number;
  pValue: number;
}

/** Result of {@link mardiaCombinedTest}. */
export interface MardiaCombinedResult {
  statistic: number;
  degreesOfFreedom: number;
  pValue: number;
  skewness: MardiaSkewnessResult;
  kurtosis: MardiaKurtosisResult;
}

const MARDIA_ALLOWED_KEYS = new Set(['smallSampleCorrection']);

/** Compute centered data, MLE covariance S = (1/n) Xc^T Xc, and S^{-1}. */
function _mardiaPrep(
  fn: string,
  dataInput: NativeMatrixInput<readonly (readonly number[])[]>
): { n: number; p: number; Xc: number[][]; SInv: number[][] } {
  const X = nativeMatrixRows(dataInput);
  const n = X.length;
  if (n < 3 || X[0].length < 1 || X.some((r) => r.length !== X[0].length)) {
    throw new RangeError(`${fn}: data must be a rectangular matrix with >= 3 rows`);
  }
  const p = X[0].length;
  if (n <= p) {
    throw new RangeError(`${fn}: number of observations (${n}) must exceed dimension (${p})`);
  }
  if (X.some((r) => hasNaN(r))) {
    throw new RangeError(`${fn}: data must not contain NaN`);
  }
  const means = Array.from({ length: p }, (_, j) => _mean(X.map((r) => r[j])));
  const Xc = X.map((row) => row.map((v, j) => v - means[j]));
  const S: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) {
      for (let b = a; b < p; b++) S[a][b] += Xc[i][a] * Xc[i][b];
    }
  }
  for (let a = 0; a < p; a++) {
    for (let b = a; b < p; b++) {
      S[a][b] /= n;
      S[b][a] = S[a][b];
    }
  }
  const SInv = pinv(S);
  return { n, p, Xc, SInv };
}

/**
 * Mardia's multivariate skewness test for multivariate normality
 * (Mardia 1970; Mathematica `MardiaSkewnessTest`).
 */
export function mardiaSkewnessTest(
  dataInput: NativeMatrixInput<readonly (readonly number[])[]>,
  opts?: MardiaTestOptions
): MardiaSkewnessResult {
  _assertAllowedOptionKeys('mardiaSkewnessTest', opts, MARDIA_ALLOWED_KEYS);
  const smallCorrRaw: unknown = opts?.smallSampleCorrection;
  let smallCorr = false;
  if (smallCorrRaw !== undefined) {
    if (typeof smallCorrRaw !== 'boolean') {
      throw new TypeError('mardiaSkewnessTest: smallSampleCorrection must be a boolean');
    }
    smallCorr = smallCorrRaw;
  }

  const { n, p, Xc, SInv } = _mardiaPrep('mardiaSkewnessTest', dataInput);
  // Precompute Y = Xc * SInv so g_ij = dot(Xc[i], Y[j])
  const Y = _matMul(Xc, SInv);
  let sumG3 = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let g = 0;
      for (let k = 0; k < p; k++) g += Xc[i][k] * Y[j][k];
      sumG3 += g * g * g;
    }
  }
  const b1p = sumG3 / (n * n);
  const df = (p * (p + 1) * (p + 2)) / 6;
  const cFactor = smallCorr ? ((p + 1) * (n + 1) * (n + 3)) / (n * ((n + 1) * (p + 1) - 6)) : 1;
  const statistic = (n * cFactor * b1p) / 6;
  return { skewness: b1p, statistic, degreesOfFreedom: df, pValue: chiSquaredSF(statistic, df) };
}

/**
 * Mardia's multivariate kurtosis test for multivariate normality
 * (Mardia 1970; Mathematica `MardiaKurtosisTest`).
 */
export function mardiaKurtosisTest(
  dataInput: NativeMatrixInput<readonly (readonly number[])[]>
): MardiaKurtosisResult {
  const { n, p, Xc, SInv } = _mardiaPrep('mardiaKurtosisTest', dataInput);
  const Y = _matMul(Xc, SInv);
  let sumG2 = 0;
  for (let i = 0; i < n; i++) {
    let g = 0;
    for (let k = 0; k < p; k++) g += Xc[i][k] * Y[i][k];
    sumG2 += g * g;
  }
  const b2p = sumG2 / n;
  const expected = p * (p + 2);
  const z = (b2p - expected) / Math.sqrt((8 * expected) / n);
  return { kurtosis: b2p, statistic: z, pValue: _zPValue(z, 'two-sided') };
}

/**
 * Mardia's combined multivariate skewness and kurtosis omnibus normality test
 * (Mathematica `MardiaCombinedTest`).
 */
export function mardiaCombinedTest(
  dataInput: NativeMatrixInput<readonly (readonly number[])[]>,
  opts?: MardiaTestOptions
): MardiaCombinedResult {
  const skew = mardiaSkewnessTest(dataInput, opts);
  const kurt = mardiaKurtosisTest(dataInput);
  const statistic = skew.statistic + kurt.statistic * kurt.statistic;
  const df = skew.degreesOfFreedom + 1;
  return {
    statistic,
    degreesOfFreedom: df,
    pValue: chiSquaredSF(statistic, df),
    skewness: skew,
    kurtosis: kurt,
  };
}

// =============================================================================
// 10. baringhausHenzeTest (Mathematica: BaringhausHenzeTest)
// =============================================================================

/** Options for {@link baringhausHenzeTest}. */
export interface BaringhausHenzeOptions {
  /**
   * Smoothing parameter β > 0. Defaults to the Henze–Zirkler optimal value
   * `((2p + 1) * n / 4)^(1 / (p + 4)) / sqrt(2)`. Pass `beta: 1` for the
   * original Baringhaus–Henze (1988) test statistic.
   */
  beta?: number;
}

const BH_ALLOWED_KEYS = new Set(['beta']);

/**
 * Baringhaus–Henze / Henze–Zirkler empirical characteristic function test for
 * multivariate normality (Baringhaus & Henze 1988, Henze & Zirkler 1990;
 * Mathematica `BaringhausHenzeTest`).
 *
 * Returns the invariant test statistic `T_n` and its log-normal asymptotic p-value.
 */
export function baringhausHenzeTest(
  dataInput: NativeMatrixInput<readonly (readonly number[])[]>,
  opts?: BaringhausHenzeOptions
): { statistic: number; pValue: number; beta: number } {
  _assertAllowedOptionKeys('baringhausHenzeTest', opts, BH_ALLOWED_KEYS);
  const { n, p, Xc, SInv } = _mardiaPrep('baringhausHenzeTest', dataInput);

  const betaRaw: unknown = opts?.beta;
  let beta: number;
  if (betaRaw !== undefined) {
    if (typeof betaRaw !== 'number' || !(betaRaw > 0 && Number.isFinite(betaRaw))) {
      throw new RangeError('baringhausHenzeTest: beta must be a positive finite number');
    }
    beta = betaRaw;
  } else {
    beta = Math.pow(((2 * p + 1) * n) / 4, 1 / (p + 4)) / Math.SQRT2;
  }

  const b2 = beta * beta;
  const Y = _matMul(Xc, SInv);

  // Pairwise squared Mahalanobis distances D_jk = (X_j - X_k)^T S^{-1} (X_j - X_k)
  // and diagonal D_jj = (X_j - xbar)^T S^{-1} (X_j - xbar).
  const dDiag = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = 0; k < p; k++) s += Xc[i][k] * Y[i][k];
    dDiag[i] = Math.max(0, s);
  }

  let doubleSum = n; // diagonal j === k gives exp(0) = 1
  for (let j = 0; j < n; j++) {
    for (let k = j + 1; k < n; k++) {
      let cross = 0;
      for (let c = 0; c < p; c++) cross += Xc[j][c] * Y[k][c];
      const djk = Math.max(0, dDiag[j] + dDiag[k] - 2 * cross);
      doubleSum += 2 * Math.exp(-0.5 * b2 * djk);
    }
  }

  let singleSum = 0;
  const singleScale = -b2 / (2 * (1 + b2));
  for (let j = 0; j < n; j++) singleSum += Math.exp(singleScale * dDiag[j]);

  const T =
    doubleSum / n - 2 * Math.pow(1 + b2, -p / 2) * singleSum + n * Math.pow(1 + 2 * b2, -p / 2);

  // Exact Henze–Zirkler (1990) asymptotic mean and variance for log-normal approximation
  const a = 1 + 2 * b2;
  const wb = (1 + b2) * (1 + 3 * b2);
  const mu = 1 - Math.pow(a, -p / 2) * (1 + (p * b2) / a + (p * (p + 2) * b2 * b2) / (2 * a * a));
  const b4 = b2 * b2;
  const b8 = b4 * b4;
  const sigma2 =
    2 * Math.pow(1 + 4 * b2, -p / 2) +
    2 *
      Math.pow(a, -p) *
      (1 + (2 * p * b4) / (a * a) + (3 * p * (p + 2) * b8) / (4 * Math.pow(a, 4))) -
    4 * Math.pow(wb, -p / 2) * (1 + (3 * p * b4) / (2 * wb) + (p * (p + 2) * b8) / (2 * wb * wb));

  if (!(T > 0) || !(mu > 0) || !(sigma2 > 0)) {
    return { statistic: Math.max(0, T), pValue: T <= 0 ? 1 : 0, beta };
  }
  const pMu = Math.log(Math.sqrt(Math.pow(mu, 4) / (sigma2 + mu * mu)));
  const pSigma = Math.sqrt(Math.log((sigma2 + mu * mu) / (mu * mu)));
  const z = (Math.log(T) - pMu) / pSigma;
  return { statistic: T, pValue: _zPValue(z, 'greater'), beta };
}
