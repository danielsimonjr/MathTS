import { readSkip } from '@danielsimonjr/mathts-matrix/internal';
import { minFrom, quickSelectInPlace } from '@danielsimonjr/mathts-core/factory-substrate';
import { betaincScalar } from '@danielsimonjr/mathts-core/special';

/**
 * NumPy 2.x + SciPy 1.18 `method=` quantile definitions (Hyndman–Fan, legacy, Harrell–Davis, and winsorizing round_*).
 * Virtual-index recipes match `numpy/lib/_function_base_impl.py` (`_QuantileMethods`) and `scipy/stats/_quantile.py`.
 *
 * One plan serves every value type. {@link quantilePlan} turns a method, a sample size and a
 * probability into two order-statistic indexes and a weight. It does the arithmetic through a
 * {@link QuantileArith}, so a `number` probability and a BigNumber probability follow the same
 * recipe. The evaluators (this file for numbers, `quantileSeq.ts` for the other types) pick the
 * values at those indexes and blend them.
 */
export type NumpyQuantileMethod =
  | 'linear'
  | 'lower'
  | 'higher'
  | 'nearest'
  | 'midpoint'
  | 'inverted_cdf'
  | 'averaged_inverted_cdf'
  | 'closest_observation'
  | 'interpolated_inverted_cdf'
  | 'hazen'
  | 'weibull'
  | 'median_unbiased'
  | 'normal_unbiased'
  | 'harrell-davis'
  | 'round_outward'
  | 'round_inward'
  | 'round_nearest';

const ALL_METHODS: readonly NumpyQuantileMethod[] = [
  'linear',
  'lower',
  'higher',
  'nearest',
  'midpoint',
  'inverted_cdf',
  'averaged_inverted_cdf',
  'closest_observation',
  'interpolated_inverted_cdf',
  'hazen',
  'weibull',
  'median_unbiased',
  'normal_unbiased',
  'harrell-davis',
  'round_outward',
  'round_inward',
  'round_nearest',
];

/** Legacy mathjs / R names mapped to NumPy/SciPy method names. */
const ALIASES: Record<string, NumpyQuantileMethod> = {
  interpolated_inverted_cdf: 'interpolated_inverted_cdf',
  // Excel PERCENTILE.INC / PERCENTILE.EXC (Hyndman–Fan types 7 and 6).
  inclusive: 'linear',
  exclusive: 'weibull',
};

/** Parse a quantile `method` string (NumPy/SciPy names and mathjs/R aliases) or throw. */
export function assertNumpyQuantileMethod(mode: string): NumpyQuantileMethod {
  const mapped = (ALIASES[mode] ?? mode) as NumpyQuantileMethod;
  if (!ALL_METHODS.includes(mapped)) {
    throw new Error(
      `Unknown quantile interpolation mode "${mode}". ` +
        `Expected one of: ${ALL_METHODS.join(', ')}`
    );
  }
  return mapped;
}

/**
 * The arithmetic that a plan needs, over the type `T` of the probability. Every value is exact
 * in its own type: a `number` probability gives the float indexes of NumPy, a BigNumber
 * probability gives the exact decimal indexes.
 */
export interface QuantileArith<T> {
  /** The ratio `num / den` (`den` defaults to 1) as a `T`. */
  ratio(num: number, den?: number): T;
  add(a: T, b: T): T;
  sub(a: T, b: T): T;
  mul(a: T, b: T): T;
  /** The largest integer that is not above `x`, as a JS number. */
  floor(x: T): number;
  /** The sign of `x - y`: -1, 0 or 1. */
  cmp(x: T, y: T): number;
}

/** The arithmetic of a JS `number` probability. */
export const NUMBER_ARITH: QuantileArith<number> = {
  ratio: (num, den = 1) => (den === 1 ? num : num / den),
  add: (a, b) => a + b,
  sub: (a, b) => a - b,
  mul: (a, b) => a * b,
  floor: Math.floor,
  cmp: (x, y) => (x < y ? -1 : x > y ? 1 : 0),
};

/**
 * The order statistics that a quantile reads (0-based, ascending order) and the weight of the
 * right one. `leftIdx === rightIdx` means that the quantile is one observation, and `gamma` is
 * then 0.
 */
export interface QuantilePlan<T> {
  leftIdx: number;
  rightIdx: number;
  gamma: T;
}

/**
 * Plan the quantile of `n` sorted observations at probability `p` (NumPy `_get_indexes` and
 * `_get_gamma`). A weight of 0 gives the left observation and a weight of 1 the right one, so the
 * plan then names that one index twice.
 *
 * @throws if `n` is 0, or `p` is outside [0, 1]. A NaN `p` is the caller's to handle.
 */
export function quantilePlan<T>(
  method: NumpyQuantileMethod,
  n: number,
  p: T,
  ar: QuantileArith<T>
): QuantilePlan<T> {
  if (n === 0) throw new Error('Cannot calculate quantile of an empty sequence');
  const zero = ar.ratio(0);
  const one = ar.ratio(1);
  if (ar.cmp(p, zero) < 0 || ar.cmp(p, one) > 0) throw new Error('N/prob must be non-negative');
  const half = ar.ratio(1, 2);
  const last = n - 1;
  const nP = (): T => ar.mul(ar.ratio(n), p);
  const lastP = (): T => ar.mul(ar.ratio(last), p);
  const whole = (v: T, floor: number): boolean => ar.cmp(v, ar.ratio(floor)) === 0;

  // One observation, clipped to the sample (NumPy `_discret_interpolation_to_boundaries`).
  const select = (idx: number): QuantilePlan<T> => {
    const i = idx < 0 ? 0 : idx > last ? last : idx;
    return { leftIdx: i, rightIdx: i, gamma: zero };
  };

  // Blend two neighbours at a virtual index (NumPy `_get_indexes`): an index at or above n - 1,
  // or below 0, clips both ends to the boundary observation.
  const interpolate = (vi: T, averaged: boolean): QuantilePlan<T> => {
    let leftIdx = ar.floor(vi);
    let rightIdx = leftIdx + 1;
    if (ar.cmp(vi, ar.ratio(last)) >= 0) leftIdx = rightIdx = last;
    else if (ar.cmp(vi, zero) < 0) leftIdx = rightIdx = 0;
    let gamma = ar.sub(vi, ar.ratio(leftIdx));
    if (averaged) gamma = ar.cmp(gamma, zero) === 0 ? half : one;
    // Weight 0 gives the left observation, weight 1 the right one: no second index is needed.
    if (ar.cmp(gamma, zero) === 0) rightIdx = leftIdx;
    else if (ar.cmp(gamma, one) === 0) leftIdx = rightIdx;
    if (leftIdx === rightIdx) gamma = zero;
    return { leftIdx, rightIdx, gamma };
  };

  // NumPy `_compute_virtual_index`: n * p + (alpha + p * (1 - alpha - beta)) - 1.
  const continuous = (alpha: T, beta: T): QuantilePlan<T> =>
    interpolate(
      ar.sub(ar.add(nP(), ar.add(alpha, ar.mul(p, ar.sub(ar.sub(one, alpha), beta)))), one),
      false
    );

  switch (method) {
    case 'lower': {
      return select(ar.floor(lastP()));
    }
    case 'higher': {
      const v = lastP();
      const f = ar.floor(v);
      return select(whole(v, f) ? f : f + 1);
    }
    case 'nearest': {
      // Round half to even, as NumPy `np.around`.
      const v = lastP();
      const f = ar.floor(v);
      const c = ar.cmp(ar.sub(v, ar.ratio(f)), half);
      return select(c < 0 ? f : c > 0 ? f + 1 : f % 2 === 0 ? f : f + 1);
    }
    case 'midpoint': {
      const v = lastP();
      const f = ar.floor(v);
      if (whole(v, f)) return select(f);
      return { leftIdx: f, rightIdx: f + 1, gamma: half };
    }
    case 'inverted_cdf': {
      const v = ar.sub(nP(), one);
      const f = ar.floor(v);
      return select(whole(v, f) ? f : f + 1);
    }
    case 'closest_observation': {
      // NumPy `_closest_observation` (Hyndman-Fan type 3): index = n*p - 1.5. Take
      // floor(index) only when the fractional part is 0 and floor(index) is odd, which
      // is the even 1-based order statistic. Otherwise take the ceiling. A negative
      // index clips to 0, so the sign of `f % 2` does not change the result.
      const v = ar.sub(ar.sub(nP(), one), half);
      const f = ar.floor(v);
      return select(whole(v, f) && f % 2 !== 0 ? f : f + 1);
    }
    case 'averaged_inverted_cdf':
      return interpolate(ar.sub(nP(), one), true);
    case 'interpolated_inverted_cdf':
      return continuous(zero, one);
    case 'hazen':
      return continuous(half, half);
    case 'weibull':
      return continuous(zero, zero);
    case 'median_unbiased':
      return continuous(ar.ratio(1, 3), ar.ratio(1, 3));
    case 'normal_unbiased':
      return continuous(ar.ratio(3, 8), ar.ratio(3, 8));
    case 'round_outward': {
      if (ar.cmp(p, half) < 0) return select(ar.floor(nP()));
      const v = ar.sub(nP(), one);
      const f = ar.floor(v);
      return select(whole(v, f) ? f : f + 1);
    }
    case 'round_inward': {
      if (ar.cmp(p, half) < 0) {
        const v = nP();
        const f = ar.floor(v);
        return select(whole(v, f) ? f : f + 1);
      }
      return select(ar.floor(ar.sub(nP(), one)));
    }
    case 'round_nearest': {
      const v = ar.cmp(p, half) < 0 ? nP() : ar.sub(nP(), one);
      const f = ar.floor(v);
      const c = ar.cmp(ar.sub(v, ar.ratio(f)), half);
      return select(c < 0 ? f : c > 0 ? f + 1 : f % 2 === 0 ? f : f + 1);
    }
    case 'linear':
    default:
      return interpolate(lastP(), false);
  }
}

/**
 * Harrell–Davis quantile estimator (`scipy.stats.quantile(..., method='harrell-davis')`):
 * `sum_{i=1}^n (I_{i/n}(a, b) - I_{(i-1)/n}(a, b)) * x_(i)` with `a = (n+1)p`, `b = (n+1)(1-p)`.
 */
export function harrellDavisQuantile(sorted: ArrayLike<number>, p: number): number {
  const n = sorted.length;
  if (n === 0) throw new Error('Cannot calculate quantile of an empty sequence');
  if (p !== p) return NaN;
  if (p < 0 || p > 1) throw new Error('N/prob must be non-negative');
  if (p === 0 || n === 1) return sorted[0];
  if (p === 1) return sorted[n - 1];
  const a = (n + 1) * p;
  const b = (n + 1) * (1 - p);
  let prev = 0;
  let total = 0;
  for (let i = 1; i <= n; i++) {
    const curr = i === n ? 1 : betaincScalar(a, b, i / n);
    total += (curr - prev) * sorted[i - 1];
    prev = curr;
  }
  return total;
}

/**
 * Blend two neighbouring observations at weight `gamma` (0 < gamma < 1 for a real blend).
 *
 * One rule for every input (#1131). It keeps NumPy `_lerp` while `right - left` is finite. For an
 * infinite or an overflowing difference it returns `left` at weight 0 (or when both ends are
 * equal), `right` at weight 1, and `left * (1 - gamma) + right * gamma` between, so the quantile
 * at 0 is the minimum, the quantile at 1 is the maximum, and the result never goes down as the
 * probability goes up.
 */
export function blendNumber(left: number, right: number, gamma: number): number {
  if (gamma === 0 || left === right) return left;
  if (gamma === 1) return right;
  const diff = right - left;
  // NumPy `_lerp`: blend from the nearer end.
  if (Number.isFinite(diff)) return gamma >= 0.5 ? right - diff * (1 - gamma) : left + diff * gamma;
  return left * (1 - gamma) + right * gamma;
}

/**
 * The two order statistics that `plan` names, read from `work`. When `ordered` is false `work`
 * is reordered by selection (O(n), no sort) and must hold no NaN; the right end is then the
 * smallest value right of the left end.
 */
export function orderStatistics(
  work: Float64Array,
  plan: { leftIdx: number; rightIdx: number },
  ordered: boolean
): [number, number] {
  const { leftIdx, rightIdx } = plan;
  if (ordered) return [work[leftIdx], work[rightIdx]];
  const left = quickSelectInPlace(work, 0, work.length - 1, leftIdx);
  return [left, rightIdx === leftIdx ? left : minFrom(work, leftIdx + 1)];
}

/**
 * Wolfram 4-parameter quantile interpolation specification `[[a, b], [c, d]]`.
 *
 * For sample size `n` and probability `p`, the 1-based position is `r = a + (n + b) * p`,
 * blending `x[clamp(floor(r), 1, n)]` and `x[clamp(ceil(r), 1, n)]` with weight
 * `c + d * (r - floor(r))`.
 */
export type QuantileParams = readonly [readonly [number, number], readonly [number, number]];

/** Validate a Wolfram 4-parameter quantile specification `[[a, b], [c, d]]`. */
export function assertQuantileParams(raw: unknown): QuantileParams {
  if (
    !Array.isArray(raw) ||
    raw.length !== 2 ||
    !Array.isArray(raw[0]) ||
    !Array.isArray(raw[1]) ||
    raw[0].length !== 2 ||
    raw[1].length !== 2
  ) {
    throw new TypeError('Quantile parameters must be a 2x2 numeric array [[a, b], [c, d]]');
  }
  const a: unknown = raw[0][0];
  const b: unknown = raw[0][1];
  const c: unknown = raw[1][0];
  const d: unknown = raw[1][1];
  if (
    typeof a !== 'number' ||
    typeof b !== 'number' ||
    typeof c !== 'number' ||
    typeof d !== 'number' ||
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    !Number.isFinite(c) ||
    !Number.isFinite(d)
  ) {
    throw new RangeError('Quantile parameters [[a, b], [c, d]] must be finite numbers');
  }
  return [
    [a, b],
    [c, d],
  ];
}

/**
 * Plan the quantile of `n` sorted observations at probability `p` under Wolfram's 4-parameter
 * rule `[[a, b], [c, d]]`.
 */
export function quantilePlanFromParams<T>(
  params: QuantileParams,
  n: number,
  p: T,
  ar: QuantileArith<T>
): QuantilePlan<T> {
  if (n === 0) throw new Error('Cannot calculate quantile of an empty sequence');
  const zero = ar.ratio(0);
  const one = ar.ratio(1);
  if (ar.cmp(p, zero) < 0 || ar.cmp(p, one) > 0) throw new Error('N/prob must be non-negative');
  const [[a, b], [c, d]] = params;
  const r = ar.add(ar.ratio(a), ar.mul(ar.ratio(n + b), p));
  const f = ar.floor(r);
  const whole = ar.cmp(r, ar.ratio(f)) === 0;
  const last = n - 1;
  const clamp = (idx: number): number => (idx < 0 ? 0 : idx > last ? last : idx);
  const leftIdx = clamp(f - 1);
  const rightIdx = clamp((whole ? f : f + 1) - 1);
  if (leftIdx === rightIdx) return { leftIdx, rightIdx, gamma: zero };
  const gamma = ar.add(ar.ratio(c), ar.mul(ar.ratio(d), ar.sub(r, ar.ratio(f))));
  if (ar.cmp(gamma, zero) === 0) return { leftIdx, rightIdx: leftIdx, gamma: zero };
  if (ar.cmp(gamma, one) === 0) return { leftIdx: rightIdx, rightIdx, gamma: zero };
  return { leftIdx, rightIdx, gamma };
}

/**
 * Quantile of a sorted sample with a NumPy/SciPy `method=` or Wolfram `[[a, b], [c, d]]` params
 * (values already sorted ascending).
 */
export function quantileOfSorted(
  sorted: ArrayLike<number>,
  p: number,
  method: NumpyQuantileMethod,
  params?: QuantileParams
): number {
  if (p !== p) return NaN;
  if (!params && method === 'harrell-davis') return harrellDavisQuantile(sorted, p);
  const plan = params
    ? quantilePlanFromParams(params, sorted.length, p, NUMBER_ARITH)
    : quantilePlan(method, sorted.length, p, NUMBER_ARITH);
  const left = sorted[plan.leftIdx];
  return plan.leftIdx === plan.rightIdx
    ? left
    : blendNumber(left, sorted[plan.rightIdx], plan.gamma);
}

/**
 * Quantile of `work` by selection, not by a full sort. `work` holds no NaN and is reordered.
 * Cost is O(n), as `median` (except `'harrell-davis'`, which sorts `work` to weight all order statistics).
 */
export function quantileOfUnsorted(
  work: Float64Array,
  p: number,
  method: NumpyQuantileMethod,
  params?: QuantileParams
): number {
  if (p !== p) return NaN;
  if (!params && method === 'harrell-davis') {
    work.sort();
    return harrellDavisQuantile(work, p);
  }
  const plan = params
    ? quantilePlanFromParams(params, work.length, p, NUMBER_ARITH)
    : quantilePlan(method, work.length, p, NUMBER_ARITH);
  const [left, right] = orderStatistics(work, plan, false);
  return plan.leftIdx === plan.rightIdx ? left : blendNumber(left, right, plan.gamma);
}

/** Third argument to `quantileSeq`: NumPy-style `{ method, sorted }`, Wolfram `params`, or legacy forms. */
export interface QuantileSeqOptions {
  method?: string;
  /** Wolfram 4-parameter quantile rule `[[a, b], [c, d]]` (overrides `method` when set). */
  params?: QuantileParams;
  sorted?: boolean;
  /** Omit NaN values, as `numpy.nanquantile`. `±Infinity` is kept. */
  skipNaN?: boolean;
  /** Pandas spelling of {@link skipNaN}. */
  skipna?: boolean;
}

/** The options of one `quantileSeq` call, after parsing. */
export interface ParsedQuantileOptions {
  sorted: boolean;
  mode: NumpyQuantileMethod;
  skipNaN: boolean;
  params?: QuantileParams;
}

/**
 * Normalize the optional arguments after the probability to `{ sorted, mode, skipNaN, params }`.
 * Accepted forms: nothing, `sorted`, `method`, `[[a, b], [c, d]]`, `{ method, params, sorted, skipNaN }`,
 * and `sorted, method`.
 */
export function parseQuantileThirdArg(third?: unknown, fourth?: string): ParsedQuantileOptions {
  if (typeof third === 'boolean') {
    return {
      sorted: third,
      mode: fourth === undefined ? 'linear' : assertNumpyQuantileMethod(fourth),
      skipNaN: false,
    };
  }
  if (typeof third === 'string') {
    return { sorted: false, mode: assertNumpyQuantileMethod(third), skipNaN: false };
  }
  if (Array.isArray(third)) {
    return { sorted: false, mode: 'linear', skipNaN: false, params: assertQuantileParams(third) };
  }
  if (third !== null && typeof third === 'object') {
    const o = third as QuantileSeqOptions;
    return {
      sorted: o.sorted ?? false,
      mode: assertNumpyQuantileMethod(o.method ?? 'linear'),
      skipNaN: readSkip(o) ?? false,
      params: o.params === undefined ? undefined : assertQuantileParams(o.params),
    };
  }
  return { sorted: false, mode: 'linear', skipNaN: false };
}
