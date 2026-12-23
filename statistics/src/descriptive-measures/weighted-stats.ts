/**
 * Weighted descriptive statistics (gap-analysis 2026-11-04, Batch A).
 *
 * Weights are non-negative frequency-style weights. Zero-weight points never
 * contribute to a quantile.
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  axisData,
  nestAxisData,
  numberVector,
  reduceWithAxisOptions,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
type Vec = readonly number[] | Float64Array | VectorMatrix;

/** Validates matching lengths and weights; returns true when some weight is NaN. */
function checkWeights(x: number[], w: number[]): boolean {
  if (x.length !== w.length) throw new RangeError('weights must have the same length as x');
  let hasNaN = false;
  let total = 0;
  for (const wi of w) {
    if (Number.isNaN(wi)) {
      hasNaN = true;
      continue;
    }
    if (wi < 0) throw new RangeError('weights must be non-negative');
    total += wi;
  }
  if (!hasNaN && total === 0) throw new RangeError('weights must not sum to zero');
  return hasNaN;
}

/** Options of {@link weightedMean} for an average over some axes. */
export interface WeightedMeanOptions {
  /** Axis, or axes, to average over. Negative values count from the last axis. Default: all. */
  axis?: number | readonly number[] | null;
  /** Keep each averaged axis with length 1. */
  keepdims?: boolean;
  /** Return `[average, sumOfWeights]`, both with the shape of the result. */
  returned?: boolean;
}

/** Call signatures of {@link weightedMean}. */
interface WeightedMeanCall {
  (
    x: object,
    w: object | null | undefined,
    options: WeightedMeanOptions & { returned: true }
  ): [average: unknown, sumOfWeights: unknown];
  (x: object, w: object | null | undefined, options: WeightedMeanOptions): unknown;
  (x: Vec, w: Vec): number;
}

/**
 * Weighted arithmetic mean: Σwᵢxᵢ / Σwᵢ.
 *
 * With an options object this is `numpy.average`: `axis` selects the axes, `keepdims` keeps them
 * and `returned` adds the sum of the weights. The weights have the shape of the data, or the
 * shape of the averaged axes. `null` weights give every element the weight 1.
 *
 * @example weightedMean([1, 2, 3], [3, 2, 1]) // 1.6666666666666667
 * @example weightedMean([[0, 1], [2, 3], [4, 5]], [0.25, 0.75], { axis: 1 }) // [0.75, 2.75, 4.75]
 * @throws RangeError when the weights sum to zero, are negative, or have another shape.
 */
export const weightedMean = /* @__PURE__ */ mathTyped('weightedMean', {
  'any, any': weightedMeanValue,
  'any, any, Object': weightedMeanAlong,
}) as WeightedMeanCall;

const WEIGHTED_MEAN_KEYS: ReadonlySet<string> = new Set(['axis', 'keepdims', 'returned']);

/** Any container of weights as nested arrays, the form that the axis engine takes. */
function plainWeights(w: unknown): number[] {
  const { shape, data } = axisData('weightedMean: weights', w);
  return nestAxisData(shape, data) as number[];
}

function weightedMeanAlong(x: unknown, w: unknown, options: WeightedMeanOptions): unknown {
  for (const key of Object.keys(options)) {
    if (!WEIGHTED_MEAN_KEYS.has(key)) throw new TypeError(`weightedMean: unknown option "${key}"`);
  }
  const { returned = false, axis = null, keepdims } = options;
  if (typeof returned !== 'boolean') {
    throw new TypeError('weightedMean: returned must be a boolean');
  }
  // One pass collects the sum of the weights of each slice next to its average.
  const totals: number[] = [];
  const average = (xs: number[], ws: number[]): number => {
    totals.push(ws.reduce((total, wi) => total + wi, 0));
    return weightedMeanValue(xs, ws);
  };
  const request = keepdims === undefined ? { axis } : { axis, keepdims };
  const result = reduceWithAxisOptions(
    'weightedMean',
    x,
    undefined,
    w === null || w === undefined ? request : { ...request, weights: plainWeights(w) },
    {
      reduce: (leaves) => {
        const xs = numberVector('weightedMean', leaves as number[]);
        return average(xs, new Array<number>(xs.length).fill(1));
      },
      weighted: average,
    }
  );
  if (!returned) return result;
  return [result, nestAxisData(axisData('weightedMean', result).shape, totals)];
}

function weightedMeanValue(x: Vec, w: Vec): number {
  const xs = numberVector('weightedMean', x);
  const ws = numberVector('weightedMean', w);
  if (checkWeights(xs, ws)) return NaN;
  let sw = 0;
  let swx = 0;
  for (let i = 0; i < xs.length; i++) {
    sw += ws[i];
    swx += ws[i] * xs[i];
  }
  return swx / sw;
}

/**
 * Weighted variance. `ddof: 0` (default) gives Σw(x−m)²/Σw; `ddof: 1` divides
 * by (Σw − Σw²/Σw), the reliability-weights unbiased form (equal weights give
 * n/(n−1) scaling, and it stays finite for normalised weights).
 */
export const weightedVariance = /* @__PURE__ */ mathTyped('weightedVariance', {
  'any, any': weightedVarianceValue,
  'any, any, Object | undefined': weightedVarianceValue,
}) as typeof weightedVarianceValue;

function weightedVarianceValue(x: Vec, w: Vec, opts?: { ddof?: 0 | 1 }): number {
  const xs = numberVector('weightedVariance', x);
  const ws = numberVector('weightedVariance', w);
  if (checkWeights(xs, ws)) return NaN;
  const ddof = opts?.ddof ?? 0;
  const m = weightedMean(xs, ws);
  let sw = 0;
  let sw2 = 0;
  let ss = 0;
  for (let i = 0; i < xs.length; i++) {
    sw += ws[i];
    sw2 += ws[i] * ws[i];
    ss += ws[i] * (xs[i] - m) ** 2;
  }
  const denom = ddof === 1 ? sw - sw2 / sw : sw;
  return denom <= 0 ? NaN : ss / denom;
}

/**
 * Weighted quantile, lower rule: sort by x and return the first value whose
 * cumulative weight reaches p·Σw. Points with zero weight are never returned
 * unless every weight is zero (which is rejected).
 */
export const weightedQuantile = /* @__PURE__ */ mathTyped('weightedQuantile', {
  'any, any, number': weightedQuantileValue,
}) as typeof weightedQuantileValue;

function weightedQuantileValue(x: Vec, w: Vec, p: number): number {
  const xs = numberVector('weightedQuantile', x);
  const ws = numberVector('weightedQuantile', w);
  if (!(p >= 0 && p <= 1)) throw new RangeError('p must be in [0, 1]');
  if (checkWeights(xs, ws)) return NaN;
  if (xs.length === 1) return xs[0];
  const order = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]);
  const total = ws.reduce((s, v) => s + v, 0);
  const target = p * total;
  let cum = 0;
  for (const i of order) {
    if (ws[i] === 0) continue;
    cum += ws[i];
    if (cum >= target) return xs[i];
  }
  return xs[order[order.length - 1]];
}

/** Weighted median (lower rule): `weightedQuantile(x, w, 0.5)`. */
export const weightedMedian = /* @__PURE__ */ mathTyped('weightedMedian', {
  'any, any': weightedMedianValue,
}) as typeof weightedMedianValue;

function weightedMedianValue(x: Vec, w: Vec): number {
  return weightedQuantile(x, w, 0.5);
}
