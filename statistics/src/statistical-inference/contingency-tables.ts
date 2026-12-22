/**
 * Contingency table helpers and effect-size / risk estimators (#1686 STAT-5):
 *
 * - {@link expectedFreq}: expected frequencies under independence (`scipy.stats.contingency.expected_freq`)
 * - {@link contingencyMargins}: marginal sums along each axis (`scipy.stats.contingency.margins`)
 * - {@link crosstab}: multi-way frequency cross-tabulation (`scipy.stats.contingency.crosstab`)
 * - {@link contingencyAssociation}: Cramér's V, Tschuprow's T, Pearson's C (`scipy.stats.contingency.association`)
 * - {@link oddsRatio}: conditional MLE and sample odds ratio with exact/Woolf CI (`scipy.stats.contingency.odds_ratio`)
 * - {@link relativeRisk}: cohort relative risk with Katz CI (`scipy.stats.contingency.relative_risk`)
 */
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { assertNumberScalar } from '@danielsimonjr/mathts-matrix/internal';
import { normalQuantile } from '../distribution-functions/cdf-quantile.js';
import {
  _assertAllowedOptionKeys,
  _assertAlternative,
  type TestAlternative,
} from '../tests-of-significance/shared.js';
import {
  crosstabTwoWay,
  type TwoWayCrosstabResult,
} from '../descriptive-measures/descriptive-extra.js';
export type { TwoWayCrosstabResult };

// =============================================================================
// Shared table helpers
// =============================================================================

type NestedNumbers = number | readonly NestedNumbers[];

function _inferShape(arr: unknown, fn: string): number[] {
  if (!Array.isArray(arr)) {
    throw new TypeError(`${fn}: observed must be a nested array of numbers`);
  }
  if (arr.length === 0) {
    throw new RangeError(`${fn}: observed table must be non-empty`);
  }
  const first = arr[0];
  if (typeof first === 'number') {
    for (const v of arr) {
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: observed table entries must be numbers`);
      }
    }
    return [arr.length];
  }
  const subShape = _inferShape(first, fn);
  for (let i = 1; i < arr.length; i++) {
    const si = _inferShape(arr[i], fn);
    if (si.length !== subShape.length || si.some((d, k) => d !== subShape[k])) {
      throw new RangeError(`${fn}: observed table must be rectangular`);
    }
  }
  return [arr.length, ...subShape];
}

function _flattenTable(arr: NestedNumbers, out: number[]): void {
  if (typeof arr === 'number') {
    out.push(arr);
    return;
  }
  for (const child of arr) _flattenTable(child, out);
}

function _unflattenTable(
  flat: readonly number[],
  shape: readonly number[],
  offset = 0
): NestedNumbers {
  if (shape.length === 1) {
    return flat.slice(offset, offset + shape[0]);
  }
  const stride = shape.slice(1).reduce((a, b) => a * b, 1);
  const out: NestedNumbers[] = [];
  for (let i = 0; i < shape[0]; i++) {
    out.push(_unflattenTable(flat, shape.slice(1), offset + i * stride));
  }
  return out;
}

/**
 * Compute marginal sums of a 2D or N-D contingency table along every axis
 * (`scipy.stats.contingency.margins`).
 *
 * For an R × C 2D table, returns `[rowSums, colSums]` where `rowSums` has shape
 * `[R, 1]` and `colSums` has shape `[1, C]`, matching SciPy's broadcasting-ready
 * marginal shapes.
 *
 * @param observed - 2D or N-D rectangular array of numbers
 * @returns Array of `ndim` marginal sum arrays, one per axis
 */
export function contingencyMargins(observed: readonly NestedNumbers[]): NestedNumbers[] {
  const shape = _inferShape(observed, 'contingencyMargins');
  const ndim = shape.length;
  const flat: number[] = [];
  _flattenTable(observed, flat);
  const totalElems = flat.length;
  const strides = new Array<number>(ndim).fill(1);
  for (let d = ndim - 2; d >= 0; d--) strides[d] = strides[d + 1] * shape[d + 1];

  const result: NestedNumbers[] = [];
  for (let axis = 0; axis < ndim; axis++) {
    const axisLen = shape[axis];
    const sums = new Array<number>(axisLen).fill(0);
    const stride = strides[axis];
    for (let idx = 0; idx < totalElems; idx++) {
      const coord = Math.floor(idx / stride) % axisLen;
      sums[coord] += flat[idx];
    }
    const targetShape = shape.map((_, d) => (d === axis ? axisLen : 1));
    result.push(_unflattenTable(sums, targetShape));
  }
  return result;
}

/**
 * Compute expected frequencies under independence for a 2D or N-D contingency table
 * (`scipy.stats.contingency.expected_freq`).
 *
 * Each cell equals the product of its axis marginals divided by `total^(ndim - 1)`.
 *
 * @param observed - 2D (or N-D) contingency table of observed frequencies
 * @returns Expected frequency table of the same shape
 */
export function expectedFreq(
  observed: NativeMatrixInput<readonly (readonly number[])[]>
): number[][];
export function expectedFreq(observed: readonly NestedNumbers[]): NestedNumbers;
export function expectedFreq(
  observed: NativeMatrixInput<readonly (readonly number[])[]> | readonly NestedNumbers[]
): NestedNumbers {
  const raw: unknown = Array.isArray(observed) ? observed : nativeMatrixRows(observed);
  const shape = _inferShape(raw, 'expectedFreq');
  const ndim = shape.length;
  const flat: number[] = [];
  _flattenTable(raw as NestedNumbers, flat);
  const totalElems = flat.length;
  let total = 0;
  for (let i = 0; i < totalElems; i++) {
    const v = flat[i];
    if (v < 0) throw new RangeError('expectedFreq: observed frequencies must be non-negative');
    total += v;
  }
  const strides = new Array<number>(ndim).fill(1);
  for (let d = ndim - 2; d >= 0; d--) strides[d] = strides[d + 1] * shape[d + 1];

  const marginals: number[][] = shape.map((len) => new Array<number>(len).fill(0));
  for (let idx = 0; idx < totalElems; idx++) {
    const v = flat[idx];
    for (let axis = 0; axis < ndim; axis++) {
      const coord = Math.floor(idx / strides[axis]) % shape[axis];
      marginals[axis][coord] += v;
    }
  }

  const denom = Math.pow(total, ndim - 1);
  const expected = new Array<number>(totalElems);
  for (let idx = 0; idx < totalElems; idx++) {
    if (total === 0) {
      expected[idx] = 0;
      continue;
    }
    let prod = 1;
    for (let axis = 0; axis < ndim; axis++) {
      const coord = Math.floor(idx / strides[axis]) % shape[axis];
      prod *= marginals[axis][coord];
    }
    expected[idx] = prod / denom;
  }
  return _unflattenTable(expected, shape);
}

// =============================================================================
// crosstab
// =============================================================================

/** Primitive label value accepted by {@link crosstab}. */
export type CrosstabValue = string | number | boolean;

/** Options for {@link crosstab}. */
export interface CrosstabOptions {
  /** Optional per-variable explicit ordered levels (or `null` for automatic sorted unique levels). */
  levels?: readonly (readonly CrosstabValue[] | null)[];
}

/** Result of {@link crosstab}. */
export interface CrosstabResult {
  /** Distinct ordered levels for each input sequence. */
  elements: CrosstabValue[][];
  /** Multi-dimensional frequency table of counts matching the dimensions of `elements`. */
  count: NestedNumbers;
}

const CROSSTAB_ALLOWED_KEYS = new Set(['levels']);

function _compareLabels(a: CrosstabValue, b: CrosstabValue): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

/**
 * Return table of counts for each unique combination of elements across input sequences
 * (`scipy.stats.contingency.crosstab`).
 *
 * @param sequencesOrX - Array of 1D equal-length sequences (N-way) or row labels `x` (2-way)
 * @param optsOrY      - Optional `{ levels }` (N-way) or column labels `y` (2-way)
 * @returns `{ elements, count }` (N-way) or {@link TwoWayCrosstabResult} (2-way)
 */
export function crosstab<TR extends number | string, TC extends number | string>(
  x: readonly TR[] | Float64Array,
  y: readonly TC[] | Float64Array
): TwoWayCrosstabResult<TR, TC>;
export function crosstab(
  sequences: readonly (readonly CrosstabValue[])[],
  opts?: CrosstabOptions
): CrosstabResult;
export function crosstab(
  sequencesOrX: readonly (readonly CrosstabValue[])[] | readonly (number | string)[] | Float64Array,
  optsOrY?: CrosstabOptions | readonly (number | string)[] | Float64Array
): CrosstabResult | TwoWayCrosstabResult {
  if (Array.isArray(optsOrY) || ArrayBuffer.isView(optsOrY)) {
    return crosstabTwoWay(
      sequencesOrX as readonly (number | string)[] | Float64Array,
      optsOrY as readonly (number | string)[] | Float64Array
    );
  }
  const sequences = sequencesOrX as readonly (readonly CrosstabValue[])[];
  const opts = optsOrY as CrosstabOptions | undefined;
  _assertAllowedOptionKeys('crosstab', opts, CROSSTAB_ALLOWED_KEYS);
  if (!Array.isArray(sequences) || sequences.length === 0) {
    throw new RangeError('crosstab: must provide at least one sequence');
  }
  const nDims = sequences.length;
  const nObs = sequences[0].length;
  for (let d = 0; d < nDims; d++) {
    if (!Array.isArray(sequences[d]) || sequences[d].length !== nObs) {
      throw new RangeError('crosstab: all input sequences must be arrays of equal length');
    }
  }
  const levelsOpt = opts?.levels;
  if (levelsOpt !== undefined) {
    if (!Array.isArray(levelsOpt) || levelsOpt.length !== nDims) {
      throw new RangeError('crosstab: levels must have the same length as sequences');
    }
  }

  const elements: CrosstabValue[][] = [];
  const indexMaps: Map<CrosstabValue, number>[] = [];

  for (let d = 0; d < nDims; d++) {
    const lvl = levelsOpt?.[d];
    let uniq: CrosstabValue[];
    if (lvl !== undefined && lvl !== null) {
      uniq = [...lvl];
    } else {
      const seen = new Set<CrosstabValue>(sequences[d]);
      uniq = [...seen].sort(_compareLabels);
    }
    elements.push(uniq);
    const map = new Map<CrosstabValue, number>();
    uniq.forEach((v, i) => map.set(v, i));
    indexMaps.push(map);
  }

  const shape = elements.map((e) => e.length);
  const totalCells = shape.reduce((a, b) => a * b, 1);
  const strides = new Array<number>(nDims).fill(1);
  for (let d = nDims - 2; d >= 0; d--) strides[d] = strides[d + 1] * shape[d + 1];

  const counts = new Array<number>(totalCells).fill(0);
  for (let i = 0; i < nObs; i++) {
    let flatIdx = 0;
    let inLevels = true;
    for (let d = 0; d < nDims; d++) {
      const pos = indexMaps[d].get(sequences[d][i]);
      if (pos === undefined) {
        inLevels = false;
        break;
      }
      flatIdx += pos * strides[d];
    }
    if (inLevels) counts[flatIdx]++;
  }

  return { elements, count: _unflattenTable(counts, shape) };
}

// =============================================================================
// contingencyAssociation (scipy.stats.contingency.association)
// =============================================================================

/** Nominal association measure for {@link contingencyAssociation}. */
export type ContingencyAssociationMethod = 'cramer' | 'tschuprow' | 'pearson';

/** Options for {@link contingencyAssociation}. */
export interface ContingencyAssociationOptions {
  /** Association measure: `'cramer'` (default), `'tschuprow'`, or `'pearson'`. */
  method?: ContingencyAssociationMethod;
  /** Apply Yates' continuity correction on 2×2 tables (default `false`, matching SciPy). */
  correction?: boolean;
  /** Cressie–Read power divergence λ parameter (default `1` for Pearson χ²). */
  lambda?: number;
}

const ASSOCIATION_ALLOWED_KEYS = new Set(['method', 'correction', 'lambda']);

/**
 * Compute degree of association between two nominal variables from a 2D contingency table
 * (`scipy.stats.contingency.association`).
 *
 * - `'cramer'` (default): Cramér's V = `sqrt(phi^2 / min(r - 1, c - 1))`
 * - `'tschuprow'`: Tschuprow's T = `sqrt(phi^2 / sqrt((r - 1)(c - 1)))`
 * - `'pearson'`: Pearson's contingency coefficient C = `sqrt(phi^2 / (1 + phi^2))`
 */
export function contingencyAssociation(
  observedInput: NativeMatrixInput<readonly (readonly number[])[]>,
  opts?: ContingencyAssociationOptions
): number {
  _assertAllowedOptionKeys('contingencyAssociation', opts, ASSOCIATION_ALLOWED_KEYS);
  const methodRaw: unknown = opts?.method;
  let method: ContingencyAssociationMethod = 'cramer';
  if (methodRaw !== undefined) {
    if (methodRaw !== 'cramer' && methodRaw !== 'tschuprow' && methodRaw !== 'pearson') {
      throw new TypeError(
        `contingencyAssociation: method must be 'cramer', 'tschuprow', or 'pearson' (got ${JSON.stringify(methodRaw)})`
      );
    }
    method = methodRaw;
  }
  const correctionRaw: unknown = opts?.correction;
  let correction = false;
  if (correctionRaw !== undefined) {
    if (typeof correctionRaw !== 'boolean') {
      throw new TypeError('contingencyAssociation: correction must be a boolean');
    }
    correction = correctionRaw;
  }
  const lambdaRaw: unknown = opts?.lambda;
  let lambda = 1;
  if (lambdaRaw !== undefined) {
    if (typeof lambdaRaw !== 'number' || !Number.isFinite(lambdaRaw)) {
      throw new TypeError('contingencyAssociation: lambda must be a finite number');
    }
    lambda = lambdaRaw;
  }

  const table = nativeMatrixRows(observedInput);
  const rows = table.length;
  if (rows < 2 || table[0].length < 2 || table.some((r) => r.length !== table[0].length)) {
    throw new RangeError(
      'contingencyAssociation: observed must be a rectangular 2D table (>= 2x2)'
    );
  }
  const cols = table[0].length;
  const rowTotals = new Array<number>(rows).fill(0);
  const colTotals = new Array<number>(cols).fill(0);
  let total = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const v = table[i][j];
      assertNumberScalar('contingencyAssociation', v);
      if (!Number.isInteger(v) || v < 0) {
        throw new RangeError(
          'contingencyAssociation: observed entries must be non-negative integers'
        );
      }
      rowTotals[i] += v;
      colTotals[j] += v;
      total += v;
    }
  }
  if (total <= 0) throw new RangeError('contingencyAssociation: observed total must be positive');

  const applyYates = correction && rows === 2 && cols === 2;
  let stat = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const e = (rowTotals[i] * colTotals[j]) / total;
      if (!(e > 0)) {
        throw new RangeError(
          'contingencyAssociation: zero marginal total yields zero expected count'
        );
      }
      let o = table[i][j];
      if (applyYates) {
        const diff = o - e;
        const adj = Math.min(0.5, Math.abs(diff));
        o = o - Math.sign(diff) * adj;
      }
      if (lambda === 1) {
        stat += ((o - e) * (o - e)) / e;
      } else if (lambda === 0) {
        if (o > 0) stat += 2 * o * Math.log(o / e);
      } else if (lambda === -1) {
        stat += 2 * e * Math.log(e / o);
      } else {
        stat += (2 / (lambda * (lambda + 1))) * o * (Math.pow(o / e, lambda) - 1);
      }
    }
  }

  const phi2 = stat / total;
  if (method === 'cramer') return Math.sqrt(phi2 / Math.min(rows - 1, cols - 1));
  if (method === 'tschuprow') return Math.sqrt(phi2 / Math.sqrt((rows - 1) * (cols - 1)));
  return Math.sqrt(phi2 / (1 + phi2));
}

// =============================================================================
// oddsRatio (scipy.stats.contingency.odds_ratio — conditional MLE & sample + CI)
// =============================================================================

/** Options for {@link oddsRatio}. */
export interface OddsRatioOptions {
  /** Estimator kind: `'conditional'` (Fisher noncentral hypergeometric MLE, default) or `'sample'`. */
  kind?: 'conditional' | 'sample';
}

/** Bounds returned by `.confidenceInterval()` on {@link OddsRatioResult} and {@link RelativeRiskResult}. */
export interface RatioConfidenceInterval {
  low: number;
  high: number;
}

/** Result of {@link oddsRatio}. */
export interface OddsRatioResult {
  /** Estimated odds ratio (conditional MLE or sample odds ratio `ad / bc`). */
  statistic: number;
  /** Compute a confidence interval for the odds ratio. */
  confidenceInterval: (
    confidenceLevel?: number,
    alternative?: TestAlternative
  ) => RatioConfidenceInterval;
}

const ODDS_RATIO_ALLOWED_KEYS = new Set(['kind']);

/**
 * Evaluate mean, lower tail P(X <= a), and upper tail P(X >= a) of Fisher's noncentral
 * hypergeometric distribution with support [lo, hi], row1=r1, col1=c1, N=total, and odds=omega.
 * Uses log-sum-exp stabilization for overflow-free precision across arbitrary omega > 0.
 */
function _nchypergeomStats(
  a: number,
  r1: number,
  r2: number,
  c1: number,
  omega: number
): { mean: number; cdf: number; sf: number } {
  const lo = Math.max(0, c1 - r2);
  const hi = Math.min(r1, c1);
  const len = hi - lo + 1;
  const logOmega = Math.log(omega);
  const logW = new Float64Array(len);
  let maxLog = -Infinity;
  for (let idx = 0; idx < len; idx++) {
    const k = lo + idx;
    const lw =
      k * logOmega -
      (_lgamma(k + 1) + _lgamma(r1 - k + 1) + _lgamma(c1 - k + 1) + _lgamma(r2 - c1 + k + 1));
    logW[idx] = lw;
    if (lw > maxLog) maxLog = lw;
  }
  let sumW = 0;
  let sumKW = 0;
  let sumLe = 0;
  let sumGe = 0;
  for (let idx = 0; idx < len; idx++) {
    const k = lo + idx;
    const w = Math.exp(logW[idx] - maxLog);
    sumW += w;
    sumKW += k * w;
    if (k <= a) sumLe += w;
    if (k >= a) sumGe += w;
  }
  return { mean: sumKW / sumW, cdf: sumLe / sumW, sf: sumGe / sumW };
}

/** Solve strictly increasing `f(nc) = 0` on `(0, +inf)` via multiplicative bracketing + Brent/bisection. */
function _solvePositiveMonotone(fn: (nc: number) => number): number {
  let nc = 1.0;
  const v0 = fn(nc);
  if (v0 === 0) return nc;
  let lo: number;
  let hi: number;
  if (v0 > 0) {
    let cur = nc;
    while (fn(cur) > 0 && cur > 1e-300) cur *= 0.5;
    lo = cur;
    hi = cur * 2;
  } else {
    let cur = nc;
    while (fn(cur) < 0 && cur < 1e300) cur *= 2;
    lo = cur * 0.5;
    hi = cur;
  }
  // Illinois / safeguarded secant + bisection on log(nc) for fast convergence across wide scales.
  let logLo = Math.log(lo);
  let logHi = Math.log(hi);
  for (let it = 0; it < 120; it++) {
    const mid = 0.5 * (logLo + logHi);
    if (logHi - logLo <= 1e-14 * (1 + Math.abs(mid))) return Math.exp(mid);
    const val = fn(Math.exp(mid));
    if (val === 0) return Math.exp(mid);
    if (val < 0) logLo = mid;
    else logHi = mid;
  }
  return Math.exp(0.5 * (logLo + logHi));
}

/**
 * Compute the odds ratio (conditional MLE or sample) and confidence interval for a 2×2
 * contingency table (`scipy.stats.contingency.odds_ratio`).
 *
 * - `kind: 'conditional'` (default): exact conditional MLE solving `E[X | omega] = a` under
 *   Fisher's noncentral hypergeometric distribution, with exact conditional confidence intervals.
 * - `kind: 'sample'`: sample odds ratio `ad / bc` with Woolf asymptotic log-normal CI.
 */
export function oddsRatio(
  tableInput: NativeMatrixInput<readonly (readonly number[])[]>,
  opts?: OddsRatioOptions
): OddsRatioResult {
  _assertAllowedOptionKeys('oddsRatio', opts, ODDS_RATIO_ALLOWED_KEYS);
  const kindRaw: unknown = opts?.kind;
  let kind: 'conditional' | 'sample' = 'conditional';
  if (kindRaw !== undefined) {
    if (kindRaw !== 'conditional' && kindRaw !== 'sample') {
      throw new TypeError(
        `oddsRatio: kind must be 'conditional' or 'sample' (got ${JSON.stringify(kindRaw)})`
      );
    }
    kind = kindRaw;
  }

  const table = nativeMatrixRows(tableInput);
  if (table.length !== 2 || table[0].length !== 2 || table[1].length !== 2) {
    throw new RangeError('oddsRatio: table must be a 2x2 matrix');
  }
  const [[a, b], [c, d]] = table;
  for (const v of [a, b, c, d]) {
    assertNumberScalar('oddsRatio', v);
    if (!Number.isInteger(v) || v < 0) {
      throw new RangeError('oddsRatio: every entry must be a non-negative integer');
    }
  }
  const r1 = a + b;
  const r2 = c + d;
  const c1 = a + c;
  const c2 = b + d;
  const lo = Math.max(0, c1 - r2);
  const hi = Math.min(r1, c1);

  let statistic: number;
  if (r1 === 0 || r2 === 0 || c1 === 0 || c2 === 0) {
    statistic = NaN;
  } else if (kind === 'sample') {
    statistic = b === 0 || c === 0 ? Infinity : a === 0 || d === 0 ? 0 : (a * d) / (b * c);
  } else {
    // Conditional MLE: unique omega solving E[X | omega] = a.
    if (a === lo) statistic = 0;
    else if (a === hi) statistic = Infinity;
    else {
      statistic = _solvePositiveMonotone((w) => _nchypergeomStats(a, r1, r2, c1, w).mean - a);
    }
  }

  const confidenceInterval = (
    confidenceLevel = 0.95,
    alternative: TestAlternative = 'two-sided'
  ): RatioConfidenceInterval => {
    _assertAlternative('oddsRatio.confidenceInterval', alternative);
    if (typeof confidenceLevel !== 'number' || !(confidenceLevel > 0 && confidenceLevel < 1)) {
      throw new RangeError('oddsRatio.confidenceInterval: confidenceLevel must be in (0, 1)');
    }
    if (Number.isNaN(statistic)) return { low: NaN, high: NaN };

    if (kind === 'sample') {
      if (a === 0 || b === 0 || c === 0 || d === 0) {
        if ((a === 0 && d === 0) || (b === 0 && c === 0)) return { low: 0, high: Infinity };
        return { low: 0, high: Infinity };
      }
      const logOr = Math.log((a * d) / (b * c));
      const se = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d);
      if (alternative === 'two-sided') {
        const z = normalQuantile(1 - (1 - confidenceLevel) / 2);
        return { low: Math.exp(logOr - z * se), high: Math.exp(logOr + z * se) };
      }
      const z = normalQuantile(confidenceLevel);
      if (alternative === 'less') {
        return { low: 0, high: Math.exp(logOr + z * se) };
      }
      return { low: Math.exp(logOr - z * se), high: Infinity };
    }

    // Exact conditional CI:
    // lower: solve P(X >= a | omega) = alpha  (increasing in omega)
    // upper: solve P(X <= a | omega) = alpha  (decreasing in omega => alpha - cdf is increasing)
    const lowerBound = (alpha: number): number => {
      if (a === lo) return 0;
      return _solvePositiveMonotone((w) => _nchypergeomStats(a, r1, r2, c1, w).sf - alpha);
    };
    const upperBound = (alpha: number): number => {
      if (a === hi) return Infinity;
      return _solvePositiveMonotone((w) => alpha - _nchypergeomStats(a, r1, r2, c1, w).cdf);
    };
    if (alternative === 'two-sided') {
      const alpha = 0.5 * (1 - confidenceLevel);
      return { low: lowerBound(alpha), high: upperBound(alpha) };
    }
    if (alternative === 'less') {
      return { low: 0, high: upperBound(1 - confidenceLevel) };
    }
    return { low: lowerBound(1 - confidenceLevel), high: Infinity };
  };

  return { statistic, confidenceInterval };
}

// =============================================================================
// relativeRisk (scipy.stats.contingency.relative_risk)
// =============================================================================

/** Result of {@link relativeRisk}. */
export interface RelativeRiskResult {
  relativeRisk: number;
  exposedCases: number;
  exposedTotal: number;
  controlCases: number;
  controlTotal: number;
  /** Katz log-normal confidence interval for the relative risk. */
  confidenceInterval: (confidenceLevel?: number) => RatioConfidenceInterval;
}

/**
 * Compute the relative risk (risk ratio) `(exposedCases / exposedTotal) / (controlCases / controlTotal)`
 * and Katz confidence interval (`scipy.stats.contingency.relative_risk`).
 */
export function relativeRisk(
  exposedCases: number,
  exposedTotal: number,
  controlCases: number,
  controlTotal: number
): RelativeRiskResult {
  for (const [name, v] of [
    ['exposedCases', exposedCases],
    ['exposedTotal', exposedTotal],
    ['controlCases', controlCases],
    ['controlTotal', controlTotal],
  ] as const) {
    assertNumberScalar('relativeRisk', v);
    if (!Number.isInteger(v) || v < 0) {
      throw new RangeError(`relativeRisk: ${name} must be a non-negative integer`);
    }
  }
  if (exposedTotal <= 0 || controlTotal <= 0) {
    throw new RangeError('relativeRisk: exposedTotal and controlTotal must be positive');
  }
  if (exposedCases > exposedTotal || controlCases > controlTotal) {
    throw new RangeError('relativeRisk: cases must not exceed total');
  }

  let rr: number;
  if (exposedCases === 0 && controlCases === 0) rr = NaN;
  else if (exposedCases === 0) rr = 0;
  else if (controlCases === 0) rr = Infinity;
  else rr = exposedCases / exposedTotal / (controlCases / controlTotal);

  const confidenceInterval = (confidenceLevel = 0.95): RatioConfidenceInterval => {
    if (typeof confidenceLevel !== 'number' || !(confidenceLevel > 0 && confidenceLevel < 1)) {
      throw new RangeError('relativeRisk.confidenceInterval: confidenceLevel must be in (0, 1)');
    }
    if (exposedCases === 0 && controlCases === 0) return { low: NaN, high: NaN };
    if (exposedCases === 0) return { low: 0, high: NaN };
    if (controlCases === 0) return { low: NaN, high: Infinity };
    const z = normalQuantile(1 - (1 - confidenceLevel) / 2);
    const se = Math.sqrt(1 / exposedCases - 1 / exposedTotal + 1 / controlCases - 1 / controlTotal);
    const logRr = Math.log(rr);
    return { low: Math.exp(logRr - z * se), high: Math.exp(logRr + z * se) };
  };

  return {
    relativeRisk: rr,
    exposedCases,
    exposedTotal,
    controlCases,
    controlTotal,
    confidenceInterval,
  };
}
