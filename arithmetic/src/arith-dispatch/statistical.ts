import { type f64, type i32, flatValues } from './arithmetic-helpers.js';
import { deepMap } from '@danielsimonjr/mathts-core/internal';
import { rootOfSquaresLostDigits, rescaled } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  numberVector,
  finiteNumbers,
  flattenNumeric,
  normalizationFromSecondArg,
  normalizationFromStringAndOptions,
  parseReductionFlag,
  reduceNumericMatrix,
  reduceVecdimNumeric,
  weightedMeanNumeric,
  weightedVarianceNumeric,
  type StatReduceOptions,
  type AxisReduceOptions,
  type NumericVectorInput,
  type VarianceRequest,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  mathTyped,
  Fraction,
  BigNumber,
  pairwiseSum,
  pairwiseSumChecked,
  neumaierSum,
  pairwiseDot,
  pairwiseDotChecked,
  sumSquaredDeviations,
  sumSquaredDeviationsChecked,
  ROOT_SAFE_MIN,
  type TypedFunction,
} from '@danielsimonjr/mathts-core';
import { exactReductions } from './dependencies.js';
import { type PublicMean, type PublicStd, type PublicVariance } from '../overloads.generated.js';
import { assertNonemptyMatrixReduction } from './comparison.js';
import {
  sumWithOptions,
  withAxisOptions,
  type AxisReductionCall,
  type AxisReductionInput,
} from './axis-options.js';

// =============================================================================
// Statistical Operations
// =============================================================================

/**
 * Sum. The Float64Array signature is synchronous.
 */
/**
 * Exactly-rounded sum — the equivalent of Python's `math.fsum` / NumPy's `math.fsum` idiom.
 *
 * `sum` uses pairwise summation, which is accurate to ~machine epsilon and free. But pairwise
 * cannot recover a value that has already been annihilated by catastrophic cancellation:
 *
 *     sum([1e16, 1, -1e16])   ->  0     (so does np.sum — the 1 is lost the moment it meets 1e16)
 *     fsum([1e16, 1, -1e16])  ->  1     (exact)
 *
 * Neumaier compensation tracks the low-order bits each addition discards and folds them back in.
 * ~2-4x slower than `sum`, so it is opt-in. Reach for it when the result is a small difference of
 * large terms: conservation checks, residuals, long-running accumulators.
 */
export const fsum = mathTyped('fsum', {
  Array: (arr: f64[]): f64 => neumaierSum(numberVector('fsum', arr)),
  Float64Array: (a: Float64Array): f64 => neumaierSum(a),
});

/**
 * The pairwise sum of an array whose leaves are all numbers, at any depth. A nested array gives
 * the same bits as its flat form. Returns `undefined` when any leaf is not a number, so the
 * caller can use the exact sum.
 */
function numberSum(arr: unknown[]): number | undefined {
  const flat = pairwiseSumChecked(arr);
  if (flat !== undefined) return flat;
  const leaves = numberLeaves(arr, false);
  return leaves === undefined ? undefined : pairwiseSum(leaves);
}

export const sum = mathTyped('sum', {
  // PAIRWISE summation, not `total += arr[i]`.
  //
  // Naive accumulation lets the running total grow large while the addends stay small, so each
  // addition rounds off a bit more of the total: error grows as O(n)*eps. Measured on 1e6 copies
  // of 0.1 (exact answer 100000):
  //
  //     naive (what shipped)  relative error 1.3e-11
  //     pairwise (this)       relative error 2.9e-16   <- identical to NumPy's np.sum
  //
  // We were ~46,000x less accurate than NumPy on a bog-standard `sum`, and `mean`/`std`/`variance`
  // all inherit it. Pairwise costs the same number of additions — the naive loop was simply worse.
  // For catastrophic cancellation (e.g. [1e16, 1, -1e16], which pairwise AND np.sum both
  // annihilate to 0) use `fsum`.
  Array: (arr: unknown[]): unknown => numberSum(arr) ?? exactReductions('sum').sum(arr),
  Matrix: (m: unknown): unknown => {
    const v = (m as { valueOf(): unknown }).valueOf();
    return (Array.isArray(v) ? numberSum(v) : undefined) ?? exactReductions('sum').sum(m);
  },
  'Array, number | BigNumber': (arr: unknown, dim: unknown): unknown =>
    exactReductions('sum').sum(arr, dim),
  'Matrix, number | BigNumber': (m: unknown, dim: unknown): unknown =>
    exactReductions('sum').sum(m, dim),
  // MATLAB flags ('omitnan', 'all', 'native', ...) and the NumPy axis options.
  'Array | Matrix | Float64Array | Float32Array | NumericTypedArray, string': (
    data: unknown,
    flag: string
  ): unknown => {
    // A numeric string is a dimension, as in mathjs.
    const dim = flag.trim() === '' ? NaN : Number(flag);
    return Number.isNaN(dim)
      ? sumWithOptions(sum, data, [flag])
      : exactReductions('sum').sum(data, dim);
  },
  'Array | Matrix | Float64Array | Float32Array | NumericTypedArray, string, string': (
    data: unknown,
    first: string,
    second: string
  ): unknown => sumWithOptions(sum, data, [first, second]),
  'Array | Matrix | Float64Array | Float32Array | NumericTypedArray, number | BigNumber, string': (
    data: unknown,
    dim: unknown,
    flag: string
  ): unknown => sumWithOptions(sum, data, [dim, flag]),
  'Array | Matrix | Float64Array | Float32Array | NumericTypedArray, Object': (
    data: unknown,
    opts: object
  ): unknown => sumWithOptions(sum, data, [opts]),
  'Array | Matrix | Float64Array | Float32Array | NumericTypedArray, number | BigNumber, Object': (
    data: unknown,
    dim: unknown,
    opts: object
  ): unknown => sumWithOptions(sum, data, [dim, opts]),

  // Synchronous pairwise sum on typed arrays (no worker pool).
  Float64Array: (a: Float64Array): f64 => pairwiseSum(a),
  Float32Array: (a: Float32Array): f64 => pairwiseSum(a),
  // sum(a, b, c, ...): the values as separate arguments, as in mathjs. The array form
  // computes the result, so an exact scalar type stays exact.
  '...number | bigint | Fraction | BigNumber | Complex | Unit': (values: unknown[]): unknown =>
    sum(values) as unknown,
}) as TypedFunction & AxisReductionCall;

/**
 * Synchronous pairwise mean. Returns a number for `number[]`, `Float32Array` and `Float64Array`.
 * The worker-pool mean is `parallelStatMean` and returns a Promise.
 */
function meanOfNumeric(xs: ArrayLike<number>, total = pairwiseSum(xs)): f64 {
  const n = xs.length;
  if (n === 0) return NaN;
  if (Number.isFinite(total)) return total / n;

  // A sum can overflow even though the mean lies between the finite inputs.
  // Divide by the largest magnitude first, then rescale after dividing by n.
  let scale = 0;
  for (let i = 0; i < n; i++) {
    const magnitude = Math.abs(xs[i]);
    if (!Number.isFinite(magnitude)) return total / n;
    scale = Math.max(scale, magnitude);
  }
  const normalized = Float64Array.from(xs, (x) => x / scale);
  return (pairwiseSum(normalized) / n) * scale;
}

/**
 * The data of a mean, variance or std call: a typed array or an array is itself, and a Matrix
 * gives its `toArray()` (or `valueOf()`) when that is an array. Anything else (a Fraction, BigNumber, Complex,
 * string, ...) is not data, so the caller uses the exact factory.
 */
export function statData(input: unknown): ArrayLike<unknown> | undefined {
  if (input instanceof Float64Array || input instanceof Float32Array) return input;
  if (Array.isArray(input)) return input;
  if (input !== null && typeof input === 'object') {
    const o = input as { toArray?: () => unknown; valueOf(): unknown };
    const v = typeof o.toArray === 'function' ? o.toArray() : o.valueOf();
    if (Array.isArray(v)) return v;
  }
  return undefined;
}

/**
 * The number leaves of a nested array, in order, dropping NaN when `skipNaN`. `undefined` when a
 * leaf is not a number. Flat and nested input give the same leaves.
 */
function numberLeaves(xs: ArrayLike<unknown>, skipNaN: boolean): number[] | undefined {
  const out: number[] = [];
  const collect = (ys: ArrayLike<unknown>): boolean => {
    for (let i = 0; i < ys.length; i++) {
      const y = ys[i];
      if (typeof y === 'number') {
        if (!skipNaN || !Number.isNaN(y)) out.push(y);
      } else if (!Array.isArray(y) || !collect(y)) {
        return false;
      }
    }
    return true;
  };
  return collect(xs) ? out : undefined;
}

/** Mean of number data at any depth, or `undefined` for exact data. */
function meanOfData(xs: ArrayLike<unknown>): f64 | undefined {
  const flat = pairwiseSumChecked(xs);
  if (flat !== undefined) return meanOfNumeric(xs as ArrayLike<number>, flat);
  const leaves = numberLeaves(xs, false);
  return leaves === undefined ? undefined : meanOfNumeric(leaves);
}

/** The mean of number data, or `undefined` when the data is exact. */
function meanOfInput(input: unknown, skipNaN: boolean): f64 | undefined {
  const xs = statData(input);
  if (xs === undefined) return undefined;
  if (!skipNaN) return meanOfData(xs);
  const leaves = numberLeaves(xs, true);
  return leaves === undefined ? undefined : meanOfData(leaves);
}

/**
 * True when `xs` has the shape that the number kernel reduces along a dimension: a vector of
 * numbers, or a rectangular grid of number rows. Allocates nothing.
 */
function isNumberGrid(xs: ArrayLike<unknown>): boolean {
  if (xs.length === 0 || !Array.isArray(xs[0])) {
    for (let i = 0; i < xs.length; i++) if (typeof xs[i] !== 'number') return false;
    return true;
  }
  const cols = (xs[0] as unknown[]).length;
  for (let r = 0; r < xs.length; r++) {
    const row = xs[r];
    if (!Array.isArray(row) || row.length !== cols) return false;
    for (let c = 0; c < cols; c++) if (typeof row[c] !== 'number') return false;
  }
  return true;
}

/**
 * True when `input` is number data in the shape of the number kernel. The dimension path checks
 * `input` before the dimension path reduces. Other data (exact values, 3-D or ragged arrays) goes to the factory path,
 * which reduces any number of dimensions.
 */
function isNumberData(input: unknown): boolean {
  const xs = statData(input);
  return xs !== undefined && isNumberGrid(xs);
}

function meanAlongData(
  input: unknown,
  dim: number | { valueOf(): number },
  skipNaN: boolean
): number | number[] | undefined {
  return isNumberData(input) ? reduceNumericMatrix(input, dim, skipNaN, meanOfNumeric) : undefined;
}

/**
 * The leaves of exact data at any depth, in order. With `skipNaN`, the function drops the leaves that the
 * factory `isNaN` reports.
 */
export function exactLeaves(
  xs: ArrayLike<unknown>,
  skipNaN: boolean,
  isNaNOf: (x: unknown) => unknown
): unknown[] {
  const out: unknown[] = [];
  const collect = (ys: ArrayLike<unknown>): void => {
    for (let i = 0; i < ys.length; i++) {
      const y = ys[i];
      if (Array.isArray(y)) collect(y);
      else if (!skipNaN || isNaNOf(y) !== true) out.push(y);
    }
  };
  collect(xs);
  return out;
}

/** The number of array levels of `xs`, read along its first elements. */
function arrayDepth(xs: unknown): number {
  let depth = 0;
  for (let y = xs; Array.isArray(y); y = y[0]) depth++;
  return depth;
}

/** Apply `reduce` to each slice of `xs` along `dim`. The result has one level less than `xs`. */
function reduceSlices(xs: unknown[], dim: number, reduce: (slice: unknown[]) => unknown): unknown {
  if (dim > 0) return xs.map((row) => reduceSlices(row as unknown[], dim - 1, reduce));
  if (!Array.isArray(xs[0])) return reduce(xs);
  return (xs[0] as unknown[]).map((_, j) =>
    reduceSlices(
      xs.map((row) => (row as unknown[])[j]),
      0,
      reduce
    )
  );
}

/**
 * Reduce exact data for a call with an options object: the whole data, or each slice along `dim`.
 * `reduce` gets the leaves of the data or the slice, with NaN dropped when `skipNaN`.
 */
function exactWithOptions(
  name: string,
  input: unknown,
  dim: number | { valueOf(): number } | undefined,
  skipNaN: boolean,
  reduce: (leaves: unknown[]) => unknown
): unknown {
  const xs = statData(input);
  if (xs === undefined) throw new TypeError(`${name}: expected an array or a matrix`);
  const { isNaN: isNaNOf } = exactReductions(name);
  const ofLeaves = (ys: ArrayLike<unknown>): unknown => reduce(exactLeaves(ys, skipNaN, isNaNOf));
  if (dim === undefined) return ofLeaves(xs);
  const d = Number(dim.valueOf());
  const depth = arrayDepth(xs);
  if (!Number.isInteger(d) || d < 0 || d >= depth) {
    throw new RangeError(`${name}: dimension ${String(d)} is out of range for ${depth}-D data`);
  }
  return reduceSlices(Array.from(xs), d, ofLeaves);
}

/** The exact mean of `leaves`. No leaves give NaN, as on number data. */
function exactMeanOf(leaves: unknown[]): unknown {
  return leaves.length === 0
    ? NaN
    : exactReductions('mean').mean(bigintDataAsFractions(leaves) ?? leaves);
}

/**
 * The exact variance of `leaves`. A `ddof` request divides the sum of squared deviations by
 * `n - ddof` and gives NaN when the divisor is not positive, as on number data.
 */
function exactVarianceOf(leaves: unknown[], request: VarianceRequest): unknown {
  const n = leaves.length;
  const ex = exactReductions('variance');
  if (request.kind === 'norm') return n === 0 ? NaN : ex.variance(leaves, request.norm);
  const divisor = n - request.ddof;
  if (divisor <= 0) return NaN;
  return ex.varianceDdof(leaves, request.ddof);
}

/** The exact variance, or with `sqrt` the standard deviation, for a call with options. */
function exactVarianceWith(
  name: 'variance' | 'std',
  input: unknown,
  dim: number | { valueOf(): number } | undefined,
  request: VarianceRequest,
  skipNaN: boolean
): unknown {
  const of =
    name === 'std'
      ? (leaves: unknown[]): unknown => exactReductions(name).sqrt(exactVarianceOf(leaves, request))
      : (leaves: unknown[]): unknown => exactVarianceOf(leaves, request);
  return exactWithOptions(name, input, dim, skipNaN, of);
}

/** The mean for a call with an options object: the number path, else the exact path. */
function meanWithOptions(
  input: unknown,
  dim: number | { valueOf(): number } | undefined,
  opts: StatReduceOptions
): number | number[] {
  const { skipNaN, weights, all, vecdim } = normalizationFromSecondArg(opts);
  if (weights !== undefined) {
    return weightedMeanNumeric(flattenNumeric(input, false), weights, skipNaN);
  }
  if (vecdim !== undefined) {
    return reduceVecdimNumeric(input, vecdim, skipNaN, meanOfNumeric);
  }
  const effectiveDim = all ? undefined : dim;
  const r =
    effectiveDim === undefined
      ? meanOfInput(input, skipNaN)
      : meanAlongData(input, effectiveDim, skipNaN);
  return (r ?? exactWithOptions('mean', input, effectiveDim, skipNaN, exactMeanOf)) as
    number | number[];
}

function meanWithFlag(
  input: unknown,
  dim: number | { valueOf(): number } | undefined,
  flag: string
): number | number[] {
  const { skipNaN, all } = parseReductionFlag(flag);
  const effectiveDim = all ? undefined : dim;
  const r =
    effectiveDim === undefined
      ? meanOfInput(input, skipNaN)
      : meanAlongData(input, effectiveDim, skipNaN);
  return (r ?? exactWithOptions('mean', input, effectiveDim, skipNaN, exactMeanOf)) as
    number | number[];
}

/**
 * The result of an exact reduction along a dimension, in the container of the number path: a
 * plain array. A matrix result becomes its array. A sparse input gives a column matrix of size
 * [n, 1]. A sparse matrix has no 1-D form, so that result becomes a 1-D array.
 */
function asAlongResult(input: unknown, result: unknown): unknown {
  const r = result as { toArray?: () => unknown[] } | null;
  if (!r || typeof r.toArray !== 'function') return result;
  const data = r.toArray();
  const sparseInput = (input as { storage?: () => string } | null)?.storage?.() === 'sparse';
  return sparseInput && data.every((row) => Array.isArray(row) && row.length === 1)
    ? data.map((row) => (row as unknown[])[0])
    : data;
}

/**
 * The data of a mean whose values are all bigints, as Fractions; `undefined` for any other data.
 * The mean of integers is a rational number, so bigint data gives an exact Fraction, as `median`
 * does, instead of a rounded number (#1860).
 */
function bigintDataAsFractions(input: unknown): unknown[] | undefined {
  const data = (
    input !== null && typeof input === 'object' && 'toArray' in input
      ? (input as { toArray(): unknown }).toArray()
      : input
  ) as unknown[];
  let all = true;
  let any = false;
  const converted = deepMap(data, (value: unknown) => {
    if (typeof value !== 'bigint') {
      all = false;
      return value;
    }
    any = true;
    return new Fraction(value, 1n);
  }) as unknown[];
  return all && any ? converted : undefined;
}

const exactMean = (...args: unknown[]): unknown => {
  const fractions = bigintDataAsFractions(args[0]);
  return fractions === undefined
    ? asAlongResult(args[0], exactReductions('mean').mean(...args))
    : asAlongResult(fractions, exactReductions('mean').mean(fractions, ...args.slice(1)));
};

// The generated overloads distinguish bigint variadics from number variadics.
// Both use the same runtime signature, so dispatch cannot infer that split.
type ReductionRows = Record<string, (...args: never[]) => unknown>;
const meanSignatures: ReductionRows = {
  // The number keys keep `number` as their public type. Exact data is not a number, so the
  // `unknown` fallback overloads in the manifest type it; the cast marks that split.
  Array: (arr: f64[]): f64 => (meanOfInput(arr, false) ?? exactMean(arr)) as f64,
  'Array, string': (arr: f64[], flag: string): f64 => meanWithFlag(arr, undefined, flag) as f64,
  'Array, string, string': (arr: f64[], first: string, second: string): f64 => {
    const f1 = parseReductionFlag(first);
    const f2 = parseReductionFlag(second);
    return (meanOfInput(arr, f1.skipNaN || f2.skipNaN) ??
      exactWithOptions('mean', arr, undefined, f1.skipNaN || f2.skipNaN, exactMeanOf)) as f64;
  },
  'Array, Object': (arr: f64[], opts: StatReduceOptions): number | number[] =>
    meanWithOptions(arr, undefined, opts),
  'Array, number | BigNumber': (
    arr: f64[],
    dim: number | { valueOf(): number }
  ): number | number[] =>
    (meanAlongData(arr, dim, false) ?? exactMean(arr, dim)) as number | number[],
  'Array, number | BigNumber, string': (
    arr: f64[],
    dim: number | { valueOf(): number },
    flag: string
  ): number | number[] => meanWithFlag(arr, dim, flag),
  'Array, number | BigNumber, Object': (
    arr: f64[],
    dim: number | { valueOf(): number },
    opts: StatReduceOptions
  ): number | number[] => meanWithOptions(arr, dim, opts),

  Float64Array: (a: Float64Array): f64 => meanOfNumeric(a),
  'Float64Array, string': (a: Float64Array, flag: string): f64 =>
    meanWithFlag(a, undefined, flag) as f64,
  'Float64Array, Object': (a: Float64Array, opts: StatReduceOptions): f64 =>
    meanWithOptions(a, undefined, opts) as f64,
  Float32Array: (a: Float32Array): f64 => meanOfNumeric(a),
  'Float32Array, string': (a: Float32Array, flag: string): f64 =>
    meanWithFlag(a, undefined, flag) as f64,
  'Float32Array, Object': (a: Float32Array, opts: StatReduceOptions): f64 =>
    meanWithOptions(a, undefined, opts) as f64,

  Matrix: (m: unknown): f64 => {
    assertNonemptyMatrixReduction(m, 'the mean');
    return (meanOfInput(m, false) ?? exactMean(m)) as f64;
  },
  'Matrix, string': (m: unknown, flag: string): f64 => {
    assertNonemptyMatrixReduction(m, 'the mean');
    return meanWithFlag(m, undefined, flag) as f64;
  },
  'Matrix, Object': (m: unknown, opts: StatReduceOptions): number | number[] => {
    assertNonemptyMatrixReduction(m, 'the mean');
    return meanWithOptions(m, undefined, opts);
  },
  'Matrix, number | BigNumber': (
    m: unknown,
    dim: number | { valueOf(): number }
  ): number | number[] => (meanAlongData(m, dim, false) ?? exactMean(m, dim)) as number | number[],
  'Matrix, number | BigNumber, string': (
    m: unknown,
    dim: number | { valueOf(): number },
    flag: string
  ): number | number[] => meanWithFlag(m, dim, flag),
  'Matrix, number | BigNumber, Object': (
    m: unknown,
    dim: number | { valueOf(): number },
    opts: StatReduceOptions
  ): number | number[] => meanWithOptions(m, dim, opts),
  // mean(a, b, c, ...): the values as separate arguments, as in mathjs. The array form
  // computes the result, so an exact scalar type stays exact.
  '...number | bigint | Fraction | BigNumber | Complex | Unit': (values: unknown[]): f64 =>
    mean(values) as f64,
};

export const mean = mathTyped(
  'mean',
  withAxisOptions('mean', meanSignatures, {
    reduce: (leaves) => mean(leaves),
    empty: NaN,
    dtype: 'float',
    weighted: (leaves, weights) => weightedMeanNumeric(leaves, weights, false),
  })
) as PublicMean & AxisReductionCall;

/**
 * Variance normalization, matching mathjs's `variance(array, normalization)`:
 *   - 'unbiased'    → sum2 / (n - 1)   (sample variance; mathjs DEFAULT)
 *   - 'uncorrected' → sum2 / n         (population variance)
 *   - 'biased'      → sum2 / (n + 1)
 */
export type VarNormalization = 'unbiased' | 'uncorrected' | 'biased';

/** Normalize a precomputed sum of squared deviations (`m2`) by the chosen convention. */
function varianceFromM2(m2: f64, n: i32, norm: VarNormalization): f64 {
  if (n === 0) return NaN;
  switch (norm) {
    case 'biased':
      return m2 / (n + 1);
    case 'uncorrected':
      return m2 / n;
    case 'unbiased':
      // mathjs returns 0 (not NaN) for a single value under the unbiased string.
      return n > 1 ? m2 / (n - 1) : 0;
    default:
      throw new TypeError(
        `Unknown normalization "${String(norm)}". Choose "unbiased" (default), "uncorrected", or "biased".`
      );
  }
}

/** NumPy divisor `n - ddof`. `NaN` when `ddof >= n` (degrees of freedom exhausted). */
function varianceFromDdof(m2: f64, n: i32, ddof: number): f64 {
  if (n === 0 || n <= ddof) return NaN;
  return m2 / (n - ddof);
}

function varianceFromSum(m2: f64, n: i32, request: VarianceRequest): f64 {
  return request.kind === 'ddof'
    ? varianceFromDdof(m2, n, request.ddof)
    : varianceFromM2(m2, n, request.norm);
}

/** Variance of a number vector (no NaN handling; the caller filters). */
function varianceOf(xs: ArrayLike<number>, request: VarianceRequest): f64 {
  const n = xs.length;
  return varianceFromSum(n < 2 ? 0 : sumSquaredDeviations(xs), n, request);
}

/** Variance of number data at any depth, or `undefined` for exact data. */
function varianceOfData(xs: ArrayLike<unknown>, request: VarianceRequest): f64 | undefined {
  const m2 = sumSquaredDeviationsChecked(xs);
  if (m2 !== undefined) return varianceFromSum(m2, xs.length, request);
  const leaves = numberLeaves(xs, false);
  return leaves === undefined ? undefined : varianceOf(leaves, request);
}

/** The variance of number data, or `undefined` when the data is exact. */
function varianceWith(input: unknown, request: VarianceRequest, skipNaN: boolean): f64 | undefined {
  const xs = statData(input);
  if (xs === undefined) return undefined;
  if (!skipNaN) return varianceOfData(xs, request);
  const leaves = numberLeaves(xs, true);
  return leaves === undefined ? undefined : varianceOfData(leaves, request);
}

function varianceAlong(
  input: unknown,
  dim: number | { valueOf(): number },
  request: VarianceRequest,
  skipNaN: boolean
): number | number[] {
  return reduceNumericMatrix(input, dim, skipNaN, (xs) => varianceOf(xs, request));
}

function varianceAlongData(
  input: unknown,
  dim: number | { valueOf(): number },
  request: VarianceRequest,
  skipNaN: boolean
): number | number[] | undefined {
  return isNumberData(input) ? varianceAlong(input, dim, request, skipNaN) : undefined;
}

const UNBIASED: VarianceRequest = { kind: 'norm', norm: 'unbiased' };

const exactVariance = (...args: unknown[]): unknown =>
  asAlongResult(args[0], exactReductions('variance').variance(...args));

function varianceWithParsed(
  name: 'variance' | 'std',
  input: unknown,
  dim: number | { valueOf(): number } | undefined,
  parsed: ReturnType<typeof normalizationFromSecondArg>
): number | number[] | undefined {
  const { request, skipNaN, weights, all, vecdim } = parsed;
  if (weights !== undefined) {
    const v = weightedVarianceNumeric(flattenNumeric(input, false), weights, request, skipNaN);
    return name === 'std' ? Math.sqrt(v) : v;
  }
  if (vecdim !== undefined) {
    return reduceVecdimNumeric(input, vecdim, skipNaN, (xs) => {
      const v = varianceOf(xs, request);
      return name === 'std' ? Math.sqrt(v) : v;
    });
  }
  const effectiveDim = all ? undefined : dim;
  if (effectiveDim === undefined) {
    const v = varianceWith(input, request, skipNaN);
    return v === undefined ? undefined : name === 'std' ? Math.sqrt(v) : v;
  }
  const r = varianceAlongData(input, effectiveDim, request, skipNaN);
  if (r === undefined) return undefined;
  if (name === 'std') {
    return Array.isArray(r) ? r.map((v) => Math.sqrt(v)) : Math.sqrt(r);
  }
  return r;
}

/**
 * Variance. The Float64Array signature is synchronous.
 *
 * Defaults to **unbiased** (sample, ÷(n-1)) to match mathjs and the
 * `parallelStatVariance` variant. An optional normalization argument selects
 * 'unbiased' | 'uncorrected' (population) | 'biased'. See VarNormalization.
 */
const varianceSignatures = {
  Array: (arr: f64[]): f64 => (varianceWith(arr, UNBIASED, false) ?? exactVariance(arr)) as f64,
  'Array, string': (arr: f64[], norm: string): f64 => {
    const parsed = normalizationFromSecondArg(norm);
    return (varianceWithParsed('variance', arr, undefined, parsed) ??
      exactVarianceWith('variance', arr, undefined, parsed.request, parsed.skipNaN)) as f64;
  },
  'Array, Object': (arr: f64[], arg: StatReduceOptions): number | number[] => {
    const parsed = normalizationFromSecondArg(arg);
    return (varianceWithParsed('variance', arr, undefined, parsed) ??
      exactVarianceWith('variance', arr, undefined, parsed.request, parsed.skipNaN)) as
      number | number[];
  },
  'Array, string, Object': (
    arr: f64[],
    norm: string,
    arg: StatReduceOptions
  ): number | number[] => {
    const parsed = normalizationFromStringAndOptions(norm, arg);
    return (varianceWithParsed('variance', arr, undefined, parsed) ??
      exactVarianceWith('variance', arr, undefined, parsed.request, parsed.skipNaN)) as
      number | number[];
  },
  'Array, number | BigNumber': (
    arr: f64[],
    dim: number | { valueOf(): number }
  ): number | number[] =>
    (varianceAlongData(arr, dim, UNBIASED, false) ?? exactVariance(arr, dim)) as number | number[],
  'Array, number | BigNumber, string': (
    arr: f64[],
    dim: number | { valueOf(): number },
    norm: string
  ): number | number[] => {
    const parsed = normalizationFromSecondArg(norm);
    return (varianceWithParsed('variance', arr, dim, parsed) ??
      exactVarianceWith('variance', arr, dim, parsed.request, parsed.skipNaN)) as number | number[];
  },
  'Array, number | BigNumber, Object': (
    arr: f64[],
    dim: number | { valueOf(): number },
    arg: StatReduceOptions
  ): number | number[] => {
    const parsed = normalizationFromSecondArg(arg);
    return (varianceWithParsed('variance', arr, dim, parsed) ??
      exactVarianceWith('variance', arr, dim, parsed.request, parsed.skipNaN)) as number | number[];
  },

  Float64Array: (a: Float64Array): f64 => varianceOf(a, UNBIASED),
  Float32Array: (a: Float32Array): f64 => varianceOf(a, UNBIASED),
  'Float64Array, string': (a: Float64Array, norm: string): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(norm);
    return varianceOf(skipNaN ? finiteNumbers(a, true) : a, request);
  },
  'Float32Array, string': (a: Float32Array, norm: string): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(norm);
    return varianceOf(skipNaN ? finiteNumbers(a, true) : a, request);
  },
  'Float64Array, Object': (a: Float64Array, arg: StatReduceOptions): f64 =>
    varianceWithParsed('variance', a, undefined, normalizationFromSecondArg(arg)) as f64,
  'Float32Array, Object': (a: Float32Array, arg: StatReduceOptions): f64 =>
    varianceWithParsed('variance', a, undefined, normalizationFromSecondArg(arg)) as f64,
  'Float64Array, string, Object': (a: Float64Array, norm: string, arg: StatReduceOptions): f64 =>
    varianceWithParsed(
      'variance',
      a,
      undefined,
      normalizationFromStringAndOptions(norm, arg)
    ) as f64,
  'Float32Array, string, Object': (a: Float32Array, norm: string, arg: StatReduceOptions): f64 =>
    varianceWithParsed(
      'variance',
      a,
      undefined,
      normalizationFromStringAndOptions(norm, arg)
    ) as f64,

  Matrix: (m: unknown): f64 => (varianceWith(m, UNBIASED, false) ?? exactVariance(m)) as f64,
  'Matrix, string': (m: unknown, norm: string): f64 => {
    const parsed = normalizationFromSecondArg(norm);
    return (varianceWithParsed('variance', m, undefined, parsed) ??
      exactVarianceWith('variance', m, undefined, parsed.request, parsed.skipNaN)) as f64;
  },
  'Matrix, Object': (m: unknown, arg: StatReduceOptions): number | number[] => {
    const parsed = normalizationFromSecondArg(arg);
    return (varianceWithParsed('variance', m, undefined, parsed) ??
      exactVarianceWith('variance', m, undefined, parsed.request, parsed.skipNaN)) as
      number | number[];
  },
  'Matrix, string, Object': (
    m: unknown,
    norm: string,
    arg: StatReduceOptions
  ): number | number[] => {
    const parsed = normalizationFromStringAndOptions(norm, arg);
    return (varianceWithParsed('variance', m, undefined, parsed) ??
      exactVarianceWith('variance', m, undefined, parsed.request, parsed.skipNaN)) as
      number | number[];
  },
  'Matrix, number | BigNumber': (
    m: unknown,
    dim: number | { valueOf(): number }
  ): number | number[] =>
    (varianceAlongData(m, dim, UNBIASED, false) ?? exactVariance(m, dim)) as number | number[],
  'Matrix, number | BigNumber, string': (
    m: unknown,
    dim: number | { valueOf(): number },
    norm: string
  ): number | number[] => {
    const parsed = normalizationFromSecondArg(norm);
    return (varianceWithParsed('variance', m, dim, parsed) ??
      exactVarianceWith('variance', m, dim, parsed.request, parsed.skipNaN)) as number | number[];
  },
  'Matrix, number | BigNumber, Object': (
    m: unknown,
    dim: number | { valueOf(): number },
    arg: StatReduceOptions
  ): number | number[] => {
    const parsed = normalizationFromSecondArg(arg);
    return (varianceWithParsed('variance', m, dim, parsed) ??
      exactVarianceWith('variance', m, dim, parsed.request, parsed.skipNaN)) as number | number[];
  },
  // variance(a, b, c, ...): the values as separate arguments, as in mathjs. The array form
  // computes the result, so an exact scalar type stays exact.
  '...number | bigint | Fraction | BigNumber | Complex | Unit': (values: unknown[]): f64 =>
    variance(values) as f64,
  // Separate values that include an Array or a Matrix (mathjs `...`): the collections are
  // flattened into the values (#1860). A rest of collections would conflict with the one-argument
  // collection rows; an `any` rest ranks below every typed row, so it takes only the calls that
  // no other row takes.
  '...': (values: unknown[]): unknown => variance(flatValues(values)),
};

/** A missing request is the unbiased default. */
const requestOf = (stat: StatReduceOptions | undefined): VarianceRequest =>
  normalizationFromSecondArg(stat).request;

export const variance = mathTyped(
  'variance',
  withAxisOptions('variance', varianceSignatures, {
    reduce: (leaves, stat) => (stat ? variance(leaves, stat) : variance(leaves)),
    empty: NaN,
    dtype: 'float',
    normalization: true,
    weighted: (leaves, weights, stat) =>
      weightedVarianceNumeric(leaves, weights, requestOf(stat), false),
  })
) as PublicVariance & AxisReductionCall;

/**
 * Standard deviation. The Float64Array signature is synchronous — sqrt of {@link variance};
 * defaults to **unbiased** and accepts the same normalization argument.
 */
function stdOf(value: number | number[]): number | number[] {
  return Array.isArray(value) ? value.map((v) => Math.sqrt(v)) : Math.sqrt(value);
}

function sqrtNumber(v: f64 | undefined): f64 | undefined {
  return v === undefined ? undefined : Math.sqrt(v);
}

function stdAlongData(
  input: unknown,
  dim: number | { valueOf(): number },
  request: VarianceRequest,
  skipNaN: boolean
): number | number[] | undefined {
  const v = varianceAlongData(input, dim, request, skipNaN);
  return v === undefined ? undefined : stdOf(v);
}

/**
 * The square root of an exact variance. A Fraction gives a number. An array or Matrix maps the
 * same rule over its elements. Anything else (number, BigNumber, Complex) uses the exact sqrt.
 */
function exactSqrt(v: unknown): unknown {
  if (Array.isArray(v)) return v.map((x: unknown) => exactSqrt(x));
  if (v instanceof Fraction) return Math.sqrt(v.valueOf());
  const shaped = v as { map?: unknown; size?: unknown } | null;
  if (shaped && typeof shaped.map === 'function' && typeof shaped.size === 'function') {
    return (v as { map(fn: (x: unknown) => unknown): unknown }).map((x) => exactSqrt(x));
  }
  return exactReductions('std').sqrt(v);
}

const exactStd = (...args: unknown[]): unknown => exactSqrt(exactVariance(...args));

/**
 * A std result that is NaN, infinite or 0 can come from a variance whose sum of squares left the
 * range of the type while the std is in range (#1257). Then std is computed again for the values
 * divided by an exact scale, and multiplied back (see `rescaled`). The second computation is
 * `std` itself, so an exact 0 of equal values stays 0 at every scale. A result that is in range
 * is returned as it is.
 */
function scaledStdResult(result: unknown, args: unknown[]): unknown {
  const isBad = (x: unknown): boolean =>
    Array.isArray(x) ? x.some(isBad) : rootOfSquaresLostDigits(x);
  if (!isBad(result)) return result;
  const xs = statData(args[0]);
  if (xs === undefined) return result;
  let normStr: string | undefined;
  let opts: StatReduceOptions | undefined;
  let dim: number | undefined;
  for (const a of args.slice(1)) {
    if (typeof a === 'string') normStr = a;
    else if (typeof a === 'number' || a instanceof BigNumber) dim = Number(a.valueOf());
    else if (a !== null && typeof a === 'object') opts = a as StatReduceOptions;
  }
  const { skipNaN } =
    normStr !== undefined && opts !== undefined
      ? normalizationFromStringAndOptions(normStr, opts)
      : normalizationFromSecondArg(opts ?? normStr);
  // The arguments of std for one list of values: the normalization and the options, no dimension.
  const rest = [normStr, opts].filter((a) => a !== undefined);
  const leavesOf = (ys: ArrayLike<unknown>): unknown[] => {
    const out: unknown[] = [];
    const collect = (zs: ArrayLike<unknown>): void => {
      for (let i = 0; i < zs.length; i++) {
        const z = zs[i];
        if (Array.isArray(z)) collect(z);
        else if (!(skipNaN && typeof z === 'number' && Number.isNaN(z))) out.push(z);
      }
    };
    collect(ys);
    return out;
  };
  // The largest scaled value is in [1, 2), so the scale of the inner call is 1 and that call
  // does not come back here.
  const one = (ys: ArrayLike<unknown>): unknown =>
    rescaled(leavesOf(ys), (scaled) => (std as (...a: unknown[]) => unknown)(scaled, ...rest));
  if (dim === undefined) return one(xs) ?? result;
  if (!Array.isArray(result) || !Number.isInteger(dim) || dim < 0 || dim >= arrayDepth(xs)) {
    return result;
  }
  const scaled = reduceSlices(Array.from(xs), dim, one);
  const merge = (plain: unknown, fixed: unknown): unknown =>
    Array.isArray(plain) && Array.isArray(fixed) && plain.length === fixed.length
      ? plain.map((p, i) => merge(p, fixed[i]))
      : isBad(plain)
        ? (fixed ?? plain)
        : plain;
  return merge(result, scaled);
}

/** The implementations of `std`, each with the scaled recomputation of a degenerate result. */
function withScaledStd<T extends object>(signatures: T): T {
  type Impl = (...a: unknown[]) => unknown;
  // A result that is a finite nonzero number needs no recomputation: the check is one comparison,
  // so a fixed arity keeps the call free of an argument array.
  const plain = (r: unknown): boolean =>
    typeof r === 'number' && r >= ROOT_SAFE_MIN && r < Infinity;
  const wrapped: Record<string, unknown> = {};
  for (const [key, impl] of Object.entries(signatures)) {
    const f = impl as Impl;
    wrapped[key] =
      f.length === 1
        ? (a: unknown): unknown => {
            const r = f(a);
            return plain(r) ? r : scaledStdResult(r, [a]);
          }
        : f.length === 2
          ? (a: unknown, b: unknown): unknown => {
              const r = f(a, b);
              return plain(r) ? r : scaledStdResult(r, [a, b]);
            }
          : (a: unknown, b: unknown, c: unknown): unknown => {
              const r = f(a, b, c);
              return plain(r) ? r : scaledStdResult(r, [a, b, c]);
            };
  }
  return wrapped as T;
}

/**
 * The standard deviation: the square root of `variance`, with the same arguments. Number data
 * gives a number. BigNumber and Complex data give their own type. Fraction data gives a number,
 * because the square root of a fraction is not a fraction in general.
 */
const stdSignatures = {
  Array: (arr: f64[]): f64 =>
    (sqrtNumber(varianceWith(arr, UNBIASED, false)) ?? exactStd(arr)) as f64,
  'Array, string': (arr: f64[], norm: string): f64 => {
    const parsed = normalizationFromSecondArg(norm);
    return (varianceWithParsed('std', arr, undefined, parsed) ??
      exactVarianceWith('std', arr, undefined, parsed.request, parsed.skipNaN)) as f64;
  },
  'Array, Object': (arr: f64[], arg: StatReduceOptions): number | number[] => {
    const parsed = normalizationFromSecondArg(arg);
    return (varianceWithParsed('std', arr, undefined, parsed) ??
      exactVarianceWith('std', arr, undefined, parsed.request, parsed.skipNaN)) as
      number | number[];
  },
  'Array, string, Object': (
    arr: f64[],
    norm: string,
    arg: StatReduceOptions
  ): number | number[] => {
    const parsed = normalizationFromStringAndOptions(norm, arg);
    return (varianceWithParsed('std', arr, undefined, parsed) ??
      exactVarianceWith('std', arr, undefined, parsed.request, parsed.skipNaN)) as
      number | number[];
  },
  'Array, number | BigNumber': (
    arr: f64[],
    dim: number | { valueOf(): number }
  ): number | number[] =>
    (stdAlongData(arr, dim, UNBIASED, false) ?? exactStd(arr, dim)) as number | number[],
  'Array, number | BigNumber, string': (
    arr: f64[],
    dim: number | { valueOf(): number },
    norm: string
  ): number | number[] => {
    const parsed = normalizationFromSecondArg(norm);
    return (varianceWithParsed('std', arr, dim, parsed) ??
      exactVarianceWith('std', arr, dim, parsed.request, parsed.skipNaN)) as number | number[];
  },
  'Array, number | BigNumber, Object': (
    arr: f64[],
    dim: number | { valueOf(): number },
    arg: StatReduceOptions
  ): number | number[] => {
    const parsed = normalizationFromSecondArg(arg);
    return (varianceWithParsed('std', arr, dim, parsed) ??
      exactVarianceWith('std', arr, dim, parsed.request, parsed.skipNaN)) as number | number[];
  },

  Float64Array: (a: Float64Array): f64 => Math.sqrt(varianceOf(a, UNBIASED)),
  Float32Array: (a: Float32Array): f64 => Math.sqrt(varianceOf(a, UNBIASED)),
  'Float64Array, string': (a: Float64Array, norm: string): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(norm);
    return Math.sqrt(varianceOf(skipNaN ? finiteNumbers(a, true) : a, request));
  },
  'Float32Array, string': (a: Float32Array, norm: string): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(norm);
    return Math.sqrt(varianceOf(skipNaN ? finiteNumbers(a, true) : a, request));
  },
  'Float64Array, Object': (a: Float64Array, arg: StatReduceOptions): f64 =>
    varianceWithParsed('std', a, undefined, normalizationFromSecondArg(arg)) as f64,
  'Float32Array, Object': (a: Float32Array, arg: StatReduceOptions): f64 =>
    varianceWithParsed('std', a, undefined, normalizationFromSecondArg(arg)) as f64,
  'Float64Array, string, Object': (a: Float64Array, norm: string, arg: StatReduceOptions): f64 =>
    varianceWithParsed('std', a, undefined, normalizationFromStringAndOptions(norm, arg)) as f64,
  'Float32Array, string, Object': (a: Float32Array, norm: string, arg: StatReduceOptions): f64 =>
    varianceWithParsed('std', a, undefined, normalizationFromStringAndOptions(norm, arg)) as f64,

  Matrix: (m: unknown): f64 => {
    assertNonemptyMatrixReduction(m, 'variance');
    return (sqrtNumber(varianceWith(m, UNBIASED, false)) ?? exactStd(m)) as f64;
  },
  'Matrix, string': (m: unknown, norm: string): f64 => {
    assertNonemptyMatrixReduction(m, 'variance');
    const parsed = normalizationFromSecondArg(norm);
    return (varianceWithParsed('std', m, undefined, parsed) ??
      exactVarianceWith('std', m, undefined, parsed.request, parsed.skipNaN)) as f64;
  },
  'Matrix, Object': (m: unknown, arg: StatReduceOptions): number | number[] => {
    assertNonemptyMatrixReduction(m, 'variance');
    const parsed = normalizationFromSecondArg(arg);
    return (varianceWithParsed('std', m, undefined, parsed) ??
      exactVarianceWith('std', m, undefined, parsed.request, parsed.skipNaN)) as number | number[];
  },
  'Matrix, string, Object': (
    m: unknown,
    norm: string,
    arg: StatReduceOptions
  ): number | number[] => {
    assertNonemptyMatrixReduction(m, 'variance');
    const parsed = normalizationFromStringAndOptions(norm, arg);
    return (varianceWithParsed('std', m, undefined, parsed) ??
      exactVarianceWith('std', m, undefined, parsed.request, parsed.skipNaN)) as number | number[];
  },
  'Matrix, number | BigNumber': (
    m: unknown,
    dim: number | { valueOf(): number }
  ): number | number[] =>
    (stdAlongData(m, dim, UNBIASED, false) ?? exactStd(m, dim)) as number | number[],
  'Matrix, number | BigNumber, string': (
    m: unknown,
    dim: number | { valueOf(): number },
    norm: string
  ): number | number[] => {
    const parsed = normalizationFromSecondArg(norm);
    return (varianceWithParsed('std', m, dim, parsed) ??
      exactVarianceWith('std', m, dim, parsed.request, parsed.skipNaN)) as number | number[];
  },
  'Matrix, number | BigNumber, Object': (
    m: unknown,
    dim: number | { valueOf(): number },
    arg: StatReduceOptions
  ): number | number[] => {
    const parsed = normalizationFromSecondArg(arg);
    return (varianceWithParsed('std', m, dim, parsed) ??
      exactVarianceWith('std', m, dim, parsed.request, parsed.skipNaN)) as number | number[];
  },
  // std(a, b, c, ...): the values as separate arguments, as in mathjs. The array form
  // computes the result, so an exact scalar type stays exact.
  '...number | bigint | Fraction | BigNumber | Complex | Unit': (values: unknown[]): f64 =>
    std(values) as f64,
  // Separate values that include an Array or a Matrix (mathjs `...`): the collections are
  // flattened into the values (#1860). A rest of collections would conflict with the one-argument
  // collection rows; an `any` rest ranks below every typed row, so it takes only the calls that
  // no other row takes.
  '...': (values: unknown[]): unknown => std(flatValues(values)),
};

export const std = mathTyped(
  'std',
  withAxisOptions('std', withScaledStd(stdSignatures), {
    reduce: (leaves, stat) => (stat ? std(leaves, stat) : std(leaves)),
    empty: NaN,
    dtype: 'float',
    normalization: true,
    weighted: (leaves, weights, stat) =>
      Math.sqrt(weightedVarianceNumeric(leaves, weights, requestOf(stat), false)),
  })
) as PublicStd & AxisReductionCall;

/** Options of the `nan*` reductions. NaN is always left out, so the NaN flags are not options. */
export type NanReduceOptions = Omit<AxisReduceOptions, 'skipNaN' | 'skipna' | 'nanFlag'>;

/** Data of a `nan*` reduction: numbers or exact scalars at any depth, or a matrix. */
type NanData = NumericVectorInput | number[][];

type NanReduce = (x: AxisReductionInput, opts: AxisReduceOptions) => unknown;

/** Call `reduce` with NaN left out, on the plain path when the call has no axis option. */
function nanReduce(
  fn: string,
  reduce: unknown,
  x: AxisReductionInput,
  dim: number | undefined,
  opts: NanReduceOptions | undefined
): unknown {
  if (opts !== undefined && (opts === null || typeof opts !== 'object')) {
    throw new TypeError(`${fn}: options must be a plain object`);
  }
  for (const key of ['skipNaN', 'skipna', 'nanFlag']) {
    if (opts && Object.hasOwn(opts, key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
  const merged: AxisReduceOptions = { ...opts, skipNaN: true };
  const call = reduce as NanReduce & ((x: unknown, dim: number, o: AxisReduceOptions) => unknown);
  return dim === undefined ? call(x, merged) : call(x, dim, merged);
}

/**
 * `mean` with NaN omitted (`numpy.nanmean`). A `dim` reduces along that axis; the options
 * `axis`, `keepdims`, `where`, `dtype` and `out` work as in `mean`. An all-NaN slice gives NaN.
 *
 * @example nanmean([[1, NaN], [3, 4]], { axis: 0, keepdims: true }) // [[2, 4]]
 */
export function nanmean(x: AxisReductionInput, options: NanReduceOptions): unknown;
export function nanmean(x: AxisReductionInput, dim: number, options: NanReduceOptions): unknown;
export function nanmean(x: NanData, dim?: number): number | number[];
export function nanmean(
  x: AxisReductionInput,
  dimOrOptions?: number | NanReduceOptions,
  options?: NanReduceOptions
): unknown {
  return typeof dimOrOptions === 'object'
    ? nanReduce('nanmean', mean, x, undefined, dimOrOptions)
    : nanReduce('nanmean', mean, x, dimOrOptions, options);
}

/**
 * `variance` with NaN omitted (`numpy.nanvar`, default sample `ddof=1`). The options object takes
 * `ddof` and the axis options of `variance`.
 *
 * @example nanvariance([[1, NaN], [3, 4]], { ddof: 0, axis: 0 }) // [1, 0]
 */
export function nanvariance(x: AxisReductionInput, options: NanReduceOptions): unknown;
export function nanvariance(x: NanData, ddof?: number, dim?: number): number | number[];
export function nanvariance(
  x: AxisReductionInput,
  ddofOrOptions: number | NanReduceOptions = 1,
  dim?: number
): unknown {
  return typeof ddofOrOptions === 'object'
    ? nanReduce('nanvariance', variance, x, dim, withDefaultDdof(ddofOrOptions))
    : nanReduce('nanvariance', variance, x, dim, { ddof: ddofOrOptions });
}

/**
 * `std` with NaN omitted (`numpy.nanstd`, default sample `ddof=1`). The options object takes
 * `ddof` and the axis options of `std`.
 *
 * @example nanstd([[1, NaN], [3, 4]], { ddof: 0, axis: 0 }) // [1, 0]
 */
export function nanstd(x: AxisReductionInput, options: NanReduceOptions): unknown;
export function nanstd(x: NanData, ddof?: number, dim?: number): number | number[];
export function nanstd(
  x: AxisReductionInput,
  ddofOrOptions: number | NanReduceOptions = 1,
  dim?: number
): unknown {
  return typeof ddofOrOptions === 'object'
    ? nanReduce('nanstd', std, x, dim, withDefaultDdof(ddofOrOptions))
    : nanReduce('nanstd', std, x, dim, { ddof: ddofOrOptions });
}

/** `ddof: 1` unless the options name a divisor. */
function withDefaultDdof(opts: NanReduceOptions | null): NanReduceOptions {
  return opts !== null && opts.ddof === undefined && opts.normalization === undefined
    ? { ...opts, ddof: 1 }
    : (opts as NanReduceOptions);
}

/**
 * The pairwise dot product of two arrays whose elements are all numbers, or `undefined` when an
 * element of either is not a number (an exact value, a bigint, a string, a nested array). The
 * caller then uses the exact dot.
 */
function numberDot(a: unknown[], b: unknown[]): f64 | undefined {
  checkDotLengths(a.length, b.length);
  const r = pairwiseDotChecked(a, b);
  return r === 0 ? signedZeroDot(a as number[], b as number[]) : r;
}

/** Throw the mathjs `RangeError` for vectors of different length or empty vectors. */
function checkDotLengths(na: number, nb: number): void {
  if (na !== nb) throw new RangeError(`Vectors must have equal length (${na} != ${nb})`);
  if (na === 0) throw new RangeError('Cannot calculate the dot product of empty vectors');
}

/**
 * The sign of a zero dot product. A sum is -0 only when every term is -0, as in the naive loop of
 * mathjs; the pairwise kernel starts its accumulators at +0. This check runs only for a zero result.
 */
function signedZeroDot(a: ArrayLike<number>, b: ArrayLike<number>): f64 {
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i] * b[i], -0)) return 0;
  return -0;
}

/**
 * Dot product. The Float64Array signature is synchronous. Number vectors take the pairwise kernel;
 * exact data, bigints and nested arrays take the factory dot, which follows mathjs.
 */
export const dot = mathTyped('dot', {
  'Array, Array': (a: unknown[], b: unknown[]): unknown =>
    numberDot(a, b) ?? exactReductions('dot').dot(a, b),

  // A Matrix gives its data when that is a flat array of numbers, else the factory dot.
  'Matrix, Matrix': (a: unknown, b: unknown): unknown => {
    const va = (a as { valueOf(): unknown }).valueOf();
    const vb = (b as { valueOf(): unknown }).valueOf();
    return (
      (Array.isArray(va) && Array.isArray(vb) ? numberDot(va, vb) : undefined) ??
      exactReductions('dot').dot(a, b)
    );
  },
  'Matrix, Array': (a: unknown, b: unknown[]): unknown => {
    const va = (a as { valueOf(): unknown }).valueOf();
    return (Array.isArray(va) ? numberDot(va, b) : undefined) ?? exactReductions('dot').dot(a, b);
  },
  'Array, Matrix': (a: unknown[], b: unknown): unknown => {
    const vb = (b as { valueOf(): unknown }).valueOf();
    return (Array.isArray(vb) ? numberDot(a, vb) : undefined) ?? exactReductions('dot').dot(a, b);
  },

  // Float64Array dot product (synchronous, pairwise summation)
  'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): f64 => {
    checkDotLengths(a.length, b.length);
    const r = pairwiseDot(a, b);
    return r === 0 ? signedZeroDot(a, b) : r;
  },
});
