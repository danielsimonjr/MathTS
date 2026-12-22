/**
 * Repeated-measures linear models, sphericity testing, epsilon corrections, and
 * repeated-measures ANOVA (#1686 STAT-5 — MATLAB parity):
 *
 * - {@link RepeatedMeasuresModel}: fitted repeated-measures model (`MATLAB: RepeatedMeasuresModel`)
 * - {@link fitrm}: fit a repeated-measures model (`MATLAB: fitrm`)
 * - {@link mauchly}: Mauchly's test of sphericity (`MATLAB: mauchly`)
 * - {@link sphericityEpsilon}: Greenhouse–Geisser, Huynh–Feldt, Lower-Bound ε (`MATLAB: epsilon`)
 * - {@link ranova}: repeated-measures ANOVA table with GG/HF/LB adjusted p-values (`MATLAB: ranova`)
 */
import { eig, pinv, svd } from '@danielsimonjr/mathts-matrix';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { hasNaN } from '@danielsimonjr/mathts-matrix/internal';
import { chiSquaredSF, fSF } from '../distribution-functions/cdf-quantile.js';
import { _mean } from '../tests-of-significance/shared.js';
import { type FactorLabel } from './anova-models.js';

// =============================================================================
// Shared orthonormal Helmert contrast & matrix helpers
// =============================================================================

/** Build an `m × (m - 1)` orthonormal Helmert contrast matrix `C` satisfying `C^T 1 = 0` and `C^T C = I`. */
function _helmertContrast(m: number): number[][] {
  const d = m - 1;
  const C: number[][] = Array.from({ length: m }, () => new Array<number>(d).fill(0));
  for (let col = 0; col < d; col++) {
    const k = col + 1;
    const norm = Math.sqrt(k * (k + 1));
    for (let r = 0; r < k; r++) C[r][col] = 1 / norm;
    C[k][col] = -k / norm;
  }
  return C;
}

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

/** Determinant of a symmetric positive semi-definite matrix via real eigenvalues. */
function _symDetAndTrace(S: readonly (readonly number[])[]): {
  det: number;
  trace: number;
  traceSq: number;
} {
  const d = S.length;
  const { values } = eig(S as number[][]);
  let det = 1;
  let trace = 0;
  let traceSq = 0;
  for (let i = 0; i < d; i++) {
    const lam = Math.max(0, values[i].re);
    det *= lam;
    trace += lam;
    traceSq += lam * lam;
  }
  return { det, trace, traceSq };
}

// =============================================================================
// Result interfaces
// =============================================================================

/** Result of {@link mauchly}. */
export interface MauchlyResult {
  /** Mauchly's sphericity statistic `W` in `[0, 1]`. */
  W: number;
  /** Bartlett-corrected chi-square statistic. */
  chiStat: number;
  /** Chi-square degrees of freedom `d(d + 1)/2 - 1`. */
  df: number;
  /** P-value of the sphericity test (`1` when `m <= 2`, where sphericity holds trivially). */
  pValue: number;
}

/** Result of {@link sphericityEpsilon}. */
export interface SphericityEpsilonResult {
  /** Uncorrected epsilon (`1`). */
  uncorrected: number;
  /** Greenhouse–Geisser sphericity estimate `ε_GG` in `[1/d, 1]`. */
  greenhouseGeisser: number;
  /** Huynh–Feldt sphericity estimate `ε_HF` in `[1/d, 1]`. */
  huynhFeldt: number;
  /** Lower-bound sphericity correction `ε_LB = 1 / (m - 1)`. */
  lowerBound: number;
}

/** One row in a repeated-measures ANOVA table returned by {@link ranova}. */
export interface RanovaRow {
  source: string;
  sumSq: number;
  df: number;
  meanSq: number;
  fStatistic: number;
  pValue: number;
  pValueGG: number;
  pValueHF: number;
  pValueLB: number;
}

/** Result of {@link ranova}. */
export interface RanovaResult {
  table: RanovaRow[];
  epsilon: SphericityEpsilonResult;
  mauchly: MauchlyResult;
}

/** Options for {@link fitrm}. */
export interface FitrmOptions {
  /** Optional between-subjects grouping factor(s) (one vector per factor, length `n`). */
  betweenFactors?: readonly FactorLabel[] | readonly (readonly FactorLabel[])[];
  /** Optional names for between-subjects factors (default `['Group1', ...]`). */
  betweenNames?: readonly string[];
  /** Optional name for the within-subjects factor (default `'Time'`). */
  withinName?: string;
}

// =============================================================================
// RepeatedMeasuresModel class & fitrm factory
// =============================================================================

/**
 * Fitted repeated-measures linear model `Y = X B + E` (`MATLAB: RepeatedMeasuresModel`),
 * where `Y` (`n × m`) holds `m >= 2` repeated measurements on `n` subjects and `X` is the
 * between-subjects design matrix.
 */
export class RepeatedMeasuresModel {
  /** Subject × time response matrix (`n × m`). */
  readonly responses: number[][];
  /** Between-subjects design matrix (`n × p`, intercept first). */
  readonly betweenDesign: number[][];
  /** Between-subjects factor names. */
  readonly betweenNames: string[];
  /** Column index slices `[start, end)` in `betweenDesign` for each between-subjects factor. */
  readonly betweenTermRanges: [number, number][];
  /** Within-subjects factor name. */
  readonly withinName: string;
  /** Fitted coefficient matrix `B = pinv(X) Y` (`p × m`). */
  readonly coefficients: number[][];
  /** Residual matrix `E = Y - X B` (`n × m`). */
  readonly residuals: number[][];
  /** Residual covariance matrix `S = E^T E / dfError` (`m × m`). */
  readonly covariance: number[][];
  /** Number of subjects `n`. */
  readonly numSubjects: number;
  /** Number of repeated measures `m`. */
  readonly numMeasures: number;
  /** Error degrees of freedom `n - rank(X)`. */
  readonly dfError: number;

  constructor(
    responses: number[][],
    betweenDesign: number[][],
    betweenNames: string[],
    betweenTermRanges: [number, number][],
    withinName: string
  ) {
    const n = responses.length;
    const m = responses[0].length;
    const p = betweenDesign[0].length;

    const xPinv = pinv(betweenDesign);
    const B = _matMul(xPinv, responses);
    const Yhat = _matMul(betweenDesign, B);
    const E = responses.map((row, i) => row.map((v, j) => v - Yhat[i][j]));

    const { S: sVals } = svd(betweenDesign);
    const tol = Math.max(n, p) * Number.EPSILON * 100 * (sVals[0] ?? 0);
    const rankX = sVals.filter((s) => s > tol).length;
    const dfError = n - rankX;
    if (dfError <= 0) {
      throw new RangeError(
        'RepeatedMeasuresModel: insufficient error degrees of freedom (n <= rank(X))'
      );
    }

    const EtE = _matMul(_transpose(E), E);
    const cov = EtE.map((row) => row.map((v) => v / dfError));

    this.responses = responses;
    this.betweenDesign = betweenDesign;
    this.betweenNames = betweenNames;
    this.betweenTermRanges = betweenTermRanges;
    this.withinName = withinName;
    this.coefficients = B;
    this.residuals = E;
    this.covariance = cov;
    this.numSubjects = n;
    this.numMeasures = m;
    this.dfError = dfError;
  }

  /** Run Mauchly's sphericity test on this fitted model (`MATLAB: mauchly(rm)`). */
  mauchly(contrast?: readonly (readonly number[])[]): MauchlyResult {
    return mauchly(this, contrast);
  }

  /** Compute Greenhouse–Geisser, Huynh–Feldt, and Lower-Bound ε (`MATLAB: epsilon(rm)`). */
  epsilon(contrast?: readonly (readonly number[])[]): SphericityEpsilonResult {
    return sphericityEpsilon(this, contrast);
  }

  /** Compute the repeated-measures ANOVA table (`MATLAB: ranova(rm)`). */
  ranova(contrast?: readonly (readonly number[])[]): RanovaResult {
    return ranova(this, contrast);
  }

  /** Return per-measure overall marginal means across subjects. */
  measureMeans(): number[] {
    return Array.from({ length: this.numMeasures }, (_, j) =>
      _mean(this.responses.map((row) => row[j]))
    );
  }
}

/**
 * Fit a repeated-measures linear model (`MATLAB: fitrm`).
 *
 * @param responsesInput - `n × m` matrix of `m >= 2` repeated measurements on `n` subjects
 * @param opts           - Optional between-subjects grouping factor(s) and factor names
 * @returns Fitted {@link RepeatedMeasuresModel}
 */
export function fitrm(
  responsesInput: NativeMatrixInput<readonly (readonly number[])[]>,
  opts?: FitrmOptions
): RepeatedMeasuresModel {
  const Y = nativeMatrixRows(responsesInput).map((r) => r.slice());
  const n = Y.length;
  if (n < 2 || Y[0].length < 2 || Y.some((r) => r.length !== Y[0].length)) {
    throw new RangeError(
      'fitrm: responses must be a rectangular matrix with >= 2 subjects and >= 2 measures'
    );
  }
  if (Y.some((r) => hasNaN(r))) {
    throw new RangeError('fitrm: responses must not contain NaN');
  }

  const withinName = opts?.withinName ?? 'Time';
  const betweenCols: number[][] = [new Array<number>(n).fill(1)];
  const betweenNames: string[] = [];
  const betweenTermRanges: [number, number][] = [];

  if (opts?.betweenFactors !== undefined) {
    const factors: readonly (readonly FactorLabel[])[] =
      Array.isArray(opts.betweenFactors) &&
      opts.betweenFactors.length > 0 &&
      Array.isArray(opts.betweenFactors[0])
        ? (opts.betweenFactors as readonly (readonly FactorLabel[])[])
        : [opts.betweenFactors as readonly FactorLabel[]];

    for (let f = 0; f < factors.length; f++) {
      const fac = factors[f];
      if (fac.length !== n) {
        throw new RangeError(
          'fitrm: every between-subjects factor must have length equal to number of subjects'
        );
      }
      const levels = [...new Set(fac)].sort((a, b) =>
        String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0
      );
      const L = levels.length;
      if (L < 2) continue;
      const map = new Map<FactorLabel, number>();
      levels.forEach((lv, idx) => map.set(lv, idx));
      const startCol = betweenCols.length;
      for (let c = 0; c < L - 1; c++) {
        const col = new Array<number>(n).fill(0);
        for (let i = 0; i < n; i++) {
          const lvIdx = map.get(fac[i]) ?? 0;
          if (lvIdx === c) col[i] = 1;
          else if (lvIdx === L - 1) col[i] = -1;
        }
        betweenCols.push(col);
      }
      betweenTermRanges.push([startCol, betweenCols.length]);
      betweenNames.push(opts.betweenNames?.[f] ?? `Group${f + 1}`);
    }
  }

  const X: number[][] = Array.from({ length: n }, (_, i) => betweenCols.map((c) => c[i]));
  return new RepeatedMeasuresModel(Y, X, betweenNames, betweenTermRanges, withinName);
}

function _asRmModel(
  rmOrData: RepeatedMeasuresModel | NativeMatrixInput<readonly (readonly number[])[]>
): RepeatedMeasuresModel {
  if (rmOrData instanceof RepeatedMeasuresModel) return rmOrData;
  return fitrm(rmOrData);
}

// =============================================================================
// mauchly (MATLAB: mauchly)
// =============================================================================

/**
 * Mauchly's test of sphericity (`MATLAB: mauchly`).
 *
 * Tests whether the transformed error covariance `S_C = C^T S C` is proportional to the
 * identity matrix (`W = det(S_C) / (trace(S_C) / d)^d`), using Bartlett's chi-square
 * approximation. Accepts either a fitted {@link RepeatedMeasuresModel} or raw `n × m` data.
 */
export function mauchly(
  rmOrData: RepeatedMeasuresModel | NativeMatrixInput<readonly (readonly number[])[]>,
  contrast?: readonly (readonly number[])[]
): MauchlyResult {
  const rm = _asRmModel(rmOrData);
  const C =
    contrast !== undefined ? contrast.map((r) => r.slice()) : _helmertContrast(rm.numMeasures);
  const d = C[0].length;
  if (d <= 1) {
    return { W: 1, chiStat: 0, df: 0, pValue: 1 };
  }
  const Sc = _matMul(_matMul(_transpose(C), rm.covariance), C);
  const { det, trace } = _symDetAndTrace(Sc);
  const denom = Math.pow(trace / d, d);
  const W = denom > 0 ? Math.max(0, Math.min(1, det / denom)) : 0;
  const df = (d * (d + 1)) / 2 - 1;
  const f = (2 * d * d + d + 2) / (6 * d * rm.dfError);
  const chiStat = W > 0 ? Math.max(0, -(1 - f) * rm.dfError * Math.log(W)) : Infinity;
  const pValue = Number.isFinite(chiStat) ? chiSquaredSF(chiStat, df) : 0;
  return { W, chiStat, df, pValue };
}

// =============================================================================
// sphericityEpsilon (MATLAB: epsilon)
// =============================================================================

/**
 * Compute Greenhouse–Geisser, Huynh–Feldt, and Lower-Bound sphericity correction factors
 * (`MATLAB: epsilon`).
 *
 * Accepts either a fitted {@link RepeatedMeasuresModel} or a raw `n × m` repeated-measures matrix.
 */
export function sphericityEpsilon(
  rmOrData: RepeatedMeasuresModel | NativeMatrixInput<readonly (readonly number[])[]>,
  contrast?: readonly (readonly number[])[]
): SphericityEpsilonResult {
  const rm = _asRmModel(rmOrData);
  const C =
    contrast !== undefined ? contrast.map((r) => r.slice()) : _helmertContrast(rm.numMeasures);
  const d = C[0].length;
  const lowerBound = 1 / d;
  if (d <= 1) {
    return { uncorrected: 1, greenhouseGeisser: 1, huynhFeldt: 1, lowerBound: 1 };
  }
  const Sc = _matMul(_matMul(_transpose(C), rm.covariance), C);
  const { trace, traceSq } = _symDetAndTrace(Sc);
  const ggRaw = traceSq > 0 ? (trace * trace) / (d * traceSq) : lowerBound;
  const greenhouseGeisser = Math.max(lowerBound, Math.min(1, ggRaw));
  // Huynh–Feldt (1976) unbiased epsilon correction matching MATLAB `epsilon(rm)`:
  const numHF = rm.numSubjects * d * greenhouseGeisser - 2;
  const denHF = d * (rm.dfError - d * greenhouseGeisser);
  const hfRaw = denHF > 0 ? numHF / denHF : 1;
  const huynhFeldt = Math.max(lowerBound, Math.min(1, hfRaw));
  return {
    uncorrected: 1,
    greenhouseGeisser,
    huynhFeldt,
    lowerBound,
  };
}

// =============================================================================
// ranova (MATLAB: ranova)
// =============================================================================

/**
 * Repeated-measures Analysis of Variance (`MATLAB: ranova`).
 *
 * Computes within-subject main-effect and between×within interaction sums of squares,
 * F-statistics, and uncorrected, Greenhouse–Geisser, Huynh–Feldt, and Lower-Bound
 * sphericity-adjusted p-values.
 */
export function ranova(
  rmOrData: RepeatedMeasuresModel | NativeMatrixInput<readonly (readonly number[])[]>,
  contrast?: readonly (readonly number[])[]
): RanovaResult {
  const rm = _asRmModel(rmOrData);
  const C =
    contrast !== undefined ? contrast.map((r) => r.slice()) : _helmertContrast(rm.numMeasures);
  const d = C[0].length;
  const eps = sphericityEpsilon(rm, C);
  const mauch = mauchly(rm, C);

  // Transform responses into orthonormal within-subject contrast space: Z = Y * C (n x d)
  const Z = _matMul(rm.responses, C);
  const X = rm.betweenDesign;
  const n = rm.numSubjects;

  // Residual SS in contrast space: sum of squared entries of (E * C) = trace(C^T E^T E C)
  const Ec = _matMul(rm.residuals, C);
  let sseWithin = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) sseWithin += Ec[i][j] * Ec[i][j];
  }
  const dfErrorWithin = rm.dfError * d;
  const mseWithin = sseWithin / dfErrorWithin;

  // Helper: compute Type III contrast-space SS for dropping column indices [start, end) from X
  const ssDropCols = (dropStart: number, dropEnd: number): { ss: number; dfBetween: number } => {
    const p = X[0].length;
    const keepCols: number[] = [];
    for (let c = 0; c < p; c++) if (c < dropStart || c >= dropEnd) keepCols.push(c);

    let rssReduced = 0;
    if (keepCols.length === 0) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < d; j++) rssReduced += Z[i][j] * Z[i][j];
      }
      return { ss: Math.max(0, rssReduced - sseWithin), dfBetween: 1 };
    }
    const Xred = X.map((row) => keepCols.map((c) => row[c]));
    const { U, S } = svd(Xred);
    const tol = Math.max(n, keepCols.length) * Number.EPSILON * 100 * (S[0] ?? 0);
    const active: number[] = [];
    for (let k = 0; k < S.length; k++) if (S[k] > tol) active.push(k);
    const fullRank = n - rm.dfError;
    const dfBetween = Math.max(0, fullRank - active.length);

    for (let j = 0; j < d; j++) {
      let ySq = 0;
      for (let i = 0; i < n; i++) ySq += Z[i][j] * Z[i][j];
      let projSq = 0;
      for (const k of active) {
        let dot = 0;
        for (let i = 0; i < n; i++) dot += U[i][k] * Z[i][j];
        projSq += dot * dot;
      }
      rssReduced += Math.max(0, ySq - projSq);
    }
    return { ss: Math.max(0, rssReduced - sseWithin), dfBetween };
  };

  const makeRow = (source: string, ss: number, dfB: number): RanovaRow => {
    const df = dfB * d;
    const ms = df > 0 ? ss / df : NaN;
    const fStat =
      df > 0 && dfErrorWithin > 0
        ? mseWithin === 0
          ? ss === 0
            ? 0
            : Infinity
          : ms / mseWithin
        : NaN;
    const pAt = (eFactor: number): number => {
      if (!Number.isFinite(fStat)) return fStat === Infinity ? 0 : NaN;
      return fSF(fStat, df * eFactor, dfErrorWithin * eFactor);
    };
    return {
      source,
      sumSq: ss,
      df,
      meanSq: ms,
      fStatistic: fStat,
      pValue: pAt(1),
      pValueGG: pAt(eps.greenhouseGeisser),
      pValueHF: pAt(eps.huynhFeldt),
      pValueLB: pAt(eps.lowerBound),
    };
  };

  const table: RanovaRow[] = [];
  // Main within-subject effect: (Intercept):Within
  const mainWithin = ssDropCols(0, 1);
  table.push(makeRow(`(Intercept):${rm.withinName}`, mainWithin.ss, mainWithin.dfBetween));

  // Between x Within interaction effects for each between-subjects factor
  for (let f = 0; f < rm.betweenTermRanges.length; f++) {
    const [sCol, eCol] = rm.betweenTermRanges[f];
    const inter = ssDropCols(sCol, eCol);
    table.push(makeRow(`${rm.betweenNames[f]}:${rm.withinName}`, inter.ss, inter.dfBetween));
  }

  table.push({
    source: `Error(${rm.withinName})`,
    sumSq: sseWithin,
    df: dfErrorWithin,
    meanSq: mseWithin,
    fStatistic: NaN,
    pValue: NaN,
    pValueGG: NaN,
    pValueHF: NaN,
    pValueLB: NaN,
  });

  return { table, epsilon: eps, mauchly: mauch };
}
