import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { type f64, _mean, _fPValue, type AnovaResult } from './shared.js';
import {
  anovan,
  type AnovanOptions,
  type AnovaTableRow,
  type FactorLabel,
} from '../statistical-models/anova-models.js';

/** Extended model-based ANOVA result (includes Type I/II/III table alongside summary F/p/df). */
export interface ModelAnovaResult extends AnovaResult {
  ssType: 1 | 2 | 3;
  table: AnovaTableRow[];
}

// =============================================================================
// anova
// =============================================================================

/**
 * Analysis of Variance (ANOVA).
 *
 * - **One-way groups form** (classic): `anova(groups)` tests whether the means of `>= 2`
 *   groups are equal and returns `{ fStatistic, pValue, dfBetween, dfWithin }`.
 * - **Model-based form** (`MATLAB: anova`): `anova(y, factors, opts?)` fits a multi-factor
 *   linear model with Type I, II, or III sums of squares (`opts.ssType`, default `3`) and
 *   returns `{ fStatistic, pValue, dfBetween, dfWithin, ssType, table }`.
 *
 * @example
 * anova([[1, 2, 3], [4, 5, 6], [7, 8, 9]])
 * anova(y, [factorA, factorB], { ssType: 3, model: 'interaction' })
 */
export function anova(groupsInput: NativeMatrixInput<f64[][]>): AnovaResult;
export function anova(
  y: readonly number[] | Float64Array,
  factors: readonly FactorLabel[] | readonly (readonly FactorLabel[])[],
  opts?: AnovanOptions
): ModelAnovaResult;
export function anova(
  groupsOrY: NativeMatrixInput<f64[][]> | readonly number[] | Float64Array,
  factors?: readonly FactorLabel[] | readonly (readonly FactorLabel[])[],
  opts?: AnovanOptions
): AnovaResult | ModelAnovaResult {
  if (factors !== undefined) {
    const factorList: readonly (readonly FactorLabel[])[] =
      Array.isArray(factors) && factors.length > 0 && Array.isArray(factors[0])
        ? (factors as readonly (readonly FactorLabel[])[])
        : [factors as readonly FactorLabel[]];
    const res = anovan(groupsOrY as readonly number[] | Float64Array, factorList, opts);
    // Overall model F-test: (SST - SSE) / dfModel vs MSE
    const totalRow = res.table[res.table.length - 1];
    const dfBetween = totalRow.df - res.dfError;
    const ssModel = Math.max(0, totalRow.sumSq - res.sse);
    const msModel = dfBetween > 0 ? ssModel / dfBetween : NaN;
    const fStatistic =
      dfBetween > 0 && res.dfError > 0
        ? res.mse === 0
          ? ssModel === 0
            ? 0
            : Infinity
          : msModel / res.mse
        : NaN;
    const pValue =
      dfBetween > 0 && res.dfError > 0
        ? Number.isFinite(fStatistic)
          ? _fPValue(fStatistic, dfBetween, res.dfError)
          : 0
        : NaN;
    return {
      fStatistic,
      pValue,
      dfBetween,
      dfWithin: res.dfError,
      ssType: res.ssType,
      table: res.table,
    };
  }

  const groups: f64[][] = nativeMatrixRows(groupsOrY as NativeMatrixInput<f64[][]>);
  if (groups.length < 2) throw new Error('anova: need at least 2 groups');

  const k = groups.length;
  let N = 0;
  let grandSum = 0;

  const groupMeans: f64[] = [];
  const groupSizes: number[] = [];

  for (const group of groups) {
    if (group.length < 1) throw new Error('anova: each group must have at least 1 element');
    groupSizes.push(group.length);
    N += group.length;
    const m = _mean(group);
    groupMeans.push(m);
    for (const x of group) grandSum += x;
  }

  const grandMean = grandSum / N;

  // Sum of squares between groups
  let ssBetween = 0;
  for (let i = 0; i < k; i++) {
    ssBetween += groupSizes[i] * (groupMeans[i] - grandMean) ** 2;
  }

  // Sum of squares within groups
  let ssWithin = 0;
  for (let i = 0; i < k; i++) {
    for (const x of groups[i]) {
      ssWithin += (x - groupMeans[i]) ** 2;
    }
  }

  const dfBetween = k - 1;
  const dfWithin = N - k;

  if (dfWithin <= 0) throw new Error('anova: insufficient degrees of freedom');

  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;

  const fStatistic = msWithin === 0 ? (ssBetween === 0 ? 0 : Infinity) : msBetween / msWithin;
  const pValue = _fPValue(fStatistic, dfBetween, dfWithin);

  return { fStatistic, pValue, dfBetween, dfWithin };
}
