import { Fraction, isFraction } from '@danielsimonjr/mathts-core';
import { partitionSelectInPlace } from './partition-select.js';
import { flatten, factory, isNumber, isBigNumber } from '@danielsimonjr/mathts-core/internal';
import {
  quickSelectInPlace,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { exactOrder } from './numeric-data.js';
import { isFloatTyped, type FloatTyped } from '@danielsimonjr/mathts-matrix/internal';
import {
  NUMBER_ARITH,
  blendNumber,
  orderStatistics,
  parseQuantileThirdArg,
  quantileOfSorted,
  quantileOfUnsorted,
  quantilePlan,
  quantilePlanFromParams,
  type NumpyQuantileMethod,
  type ParsedQuantileOptions,
  type QuantileArith,
  type QuantileParams,
  type QuantilePlan,
  type QuantileSeqOptions,
} from './quantile-numpy-methods.js';

/** A BigNumber seen through the duck-typed guard, with the methods the order statistics call. */
interface BigNumberMethods {
  cmp(other: number | BigNumberMethods): number;
  eq(other: number | BigNumberMethods): boolean;
  mul(other: number): unknown;
  isNaN(): boolean;
}
function isBigNumberWithMethods(x: unknown): x is BigNumberMethods {
  return isBigNumber(x);
}

// Type definitions for quantileSeq
interface MatrixType {
  valueOf(): unknown[] | unknown[][];
}

interface BigNumberType {
  times(n: number): BigNumberType;
  floor(): BigNumberType;
  toNumber(): number;
  sub(n: number | BigNumberType): BigNumberType;
  /** Exact comparison: the sign of `this - n` (-1, 0 or 1). */
  cmp(n: BigNumberType): number;
  eq(n: number | BigNumberType): boolean;
  isNaN(): boolean;
  valueOf(): number;
}

interface QuantileSeqDependencies {
  typed: TypedFunction;
  bignumber?: (value: unknown) => BigNumberType;
  add: TypedFunction;
  subtract: TypedFunction;
  divide: (a: unknown, b: unknown) => number | BigNumberType;
  multiply: TypedFunction;
  partitionSelect: TypedFunction;
  compare: (a: unknown, b: unknown) => number;
  isInteger: TypedFunction;
  smaller: (a: unknown, b: unknown) => boolean;
  smallerEq: (a: unknown, b: unknown) => boolean;
  larger: (a: unknown, b: unknown) => boolean;
  mapSlices: TypedFunction;
}

/** A probability: a number or a BigNumber. */
type Prob = number | BigNumberType;

// Quantile locations for bigint observations are exact fractions, including i/(N+1).
const rationalArithmetic: QuantileArith<Fraction> = {
  ratio: (num, den = 1) => new Fraction(num, den),
  add: (a, b) => a.add(b),
  sub: (a, b) => a.sub(b),
  mul: (a, b) => a.mul(b),
  floor: (x) => Number(x.floor().numerator),
  cmp: (a, b) => a.compare(b),
};

/** The parsed options of one call, passed through `mapSlices` for the dimension forms. */
type Options = ParsedQuantileOptions;

/** True for a number NaN or a BigNumber NaN. Fraction and Unit values are never NaN here. */
function isNaNValue(v: unknown): boolean {
  return (isNumber(v) && v !== v) || (isBigNumberWithMethods(v) && v.isNaN());
}

/**
 * From this many probabilities on, an unsorted number sample is sorted once, with the native
 * typed-array sort, and every probability reads its values from the sorted copy. Below it, each
 * probability takes its two order statistics by selection (O(n) each, no sort). Measured with
 * the minimum of 7 to 15 runs on a loaded machine (Node 26): one sort costs about 0.22 ms for
 * 1e3 values, 3 ms for 1e4, 36 ms for 1e5 and 460 ms for 1e6, and one selection costs about
 * 0.014, 0.2, 1.4 and 18 ms. The break-even is near 15 probabilities for 1e3 and 1e4 values and
 * near 26 for 1e5 and 1e6 values; 24 is within a factor of about 1.5 of the best choice at each
 * of these sizes.
 */
const SORT_FROM_PROBS = 24;

/** The values of `values` as numbers: the buffer, the count that it holds and whether NaN was met. */
interface NumberScan {
  work: Float64Array;
  count: number;
  sawNaN: boolean;
}

/**
 * Read every value as a number, in one pass and into one `Float64Array` (the only copy of the
 * input). Returns `null` at the first value that is not a number. NaN is dropped when `skipNaN`
 * is set, and otherwise ends the scan with `sawNaN`.
 */
function readNumbers(values: ArrayLike<unknown>, skipNaN: boolean): NumberScan | null {
  const n = values.length;
  if (n > 0 && typeof values[0] !== 'number') return null;
  const work = new Float64Array(n);
  let count = 0;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    if (typeof v !== 'number') return null;
    if (v !== v) {
      if (!skipNaN) return { work, count, sawNaN: true };
      continue;
    }
    work[count++] = v;
  }
  return { work, count, sawNaN: false };
}

/**
 * Divide-and-conquer multi-selection on `work` for a sorted list of distinct target indices.
 * Each `quickSelectInPlace` call splits the active range `[lo, hi]` so left/right sub-targets
 * only partition their disjoint sub-ranges instead of rescanning the full buffer.
 */
function multiSelectInPlace(
  work: Float64Array,
  lo: number,
  hi: number,
  targets: number[],
  tLo: number,
  tHi: number
): void {
  if (tLo > tHi || lo >= hi) return;
  const mid = (tLo + tHi) >>> 1;
  const k = targets[mid];
  quickSelectInPlace(work, lo, hi, k);
  multiSelectInPlace(work, lo, k - 1, targets, tLo, mid - 1);
  multiSelectInPlace(work, k + 1, hi, targets, mid + 1, tHi);
}

/** Minimum element of `work[from .. to]` (inclusive). */
function minInRange(work: Float64Array, from: number, to: number): number {
  let m = work[from];
  for (let i = from + 1; i <= to; i++) {
    if (work[i] < m) m = work[i];
  }
  return m;
}

/**
 * Evaluate multiple numeric quantiles on an unsorted `Float64Array` in a single divide-and-conquer
 * pass: partitions only shrinking sub-ranges for all unique `leftIdx` values, and scans each
 * needed `rightIdx = leftIdx + 1` only up to the next placed partition boundary.
 */
function multiQuantileNumbersUnsorted(
  work: Float64Array,
  probs: Prob[],
  mode: NumpyQuantileMethod,
  params?: QuantileParams
): number[] {
  const n = work.length;
  const m = probs.length;
  const plans = new Array<QuantilePlan<number> | null>(m);
  const lefts: number[] = [];
  for (let i = 0; i < m; i++) {
    const p = probs[i] as number;
    if (p !== p) {
      plans[i] = null;
      continue;
    }
    const plan = params
      ? quantilePlanFromParams(params, n, p, NUMBER_ARITH)
      : quantilePlan(mode, n, p, NUMBER_ARITH);
    plans[i] = plan;
    lefts.push(plan.leftIdx);
  }
  if (lefts.length === 0) return new Array<number>(m).fill(NaN);

  lefts.sort((a, b) => a - b);
  const uniqueLefts: number[] = [lefts[0]];
  for (let i = 1; i < lefts.length; i++) {
    if (lefts[i] !== lefts[i - 1]) uniqueLefts.push(lefts[i]);
  }

  multiSelectInPlace(work, 0, n - 1, uniqueLefts, 0, uniqueLefts.length - 1);

  // Map each unique leftIdx -> next placed boundary (or n - 1) so rightIdx = leftIdx + 1
  // only scans [leftIdx + 1 .. nextBound].
  const rightMinCache = new Map<number, number>();
  const lastIdx = n - 1;
  const out = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    const plan = plans[i];
    if (plan === null) {
      out[i] = NaN;
      continue;
    }
    const left = work[plan.leftIdx];
    if (plan.leftIdx === plan.rightIdx) {
      out[i] = left;
      continue;
    }
    let right = rightMinCache.get(plan.leftIdx);
    if (right === undefined) {
      // Binary-search `plan.leftIdx` in `uniqueLefts` to find the next partition bound.
      let lo = 0;
      let hi = uniqueLefts.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (uniqueLefts[mid] < plan.leftIdx) lo = mid + 1;
        else hi = mid;
      }
      const nextBound = lo + 1 < uniqueLefts.length ? uniqueLefts[lo + 1] : lastIdx;
      right = minInRange(work, plan.leftIdx + 1, nextBound);
      rightMinCache.set(plan.leftIdx, right);
    }
    out[i] = blendNumber(left, right, plan.gamma);
  }
  return out;
}

const name = 'quantileSeq';
const dependencies = [
  'typed',
  '?bignumber',
  'add',
  'subtract',
  'divide',
  'multiply',
  'partitionSelect',
  'compare',
  'isInteger',
  'smaller',
  'smallerEq',
  'larger',
  'mapSlices',
];

export const createQuantileSeq = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    bignumber,
    add,
    subtract,
    divide,
    multiply,
    partitionSelect,
    compare,
    isInteger,
    smaller,
    smallerEq,
    larger,
    mapSlices,
  }: QuantileSeqDependencies) => {
    // The selection reorders `flat`, a copy this function owns, and the two-sided case reads it.
    const selectInPlace = partitionSelectInPlace(partitionSelect);
    // Built on first use. Declared before the `return` below: a `let` after it never runs.
    let bigArith: QuantileArith<BigNumberType> | undefined;

    /**
     * Compute the prob order quantile of a matrix or a list with values.
     * The sequence is sorted and the middle value is returned.
     * Supported types of sequence values are: Number, BigNumber, Fraction, Unit
     * Supported types of probability are: Number, BigNumber
     *
     * In case of a multidimensional array or matrix, the prob order quantile
     * of all elements will be calculated.
     *
     * The interpolation `method` is one of the NumPy names (`linear` by default). Every
     * method applies to every value type and to a BigNumber probability.
     *
     * Syntax:
     *
     *     math.quantileSeq(A, prob[, sorted])
     *     math.quantileSeq(A, [prob1, prob2, ...][, sorted])
     *     math.quantileSeq(A, N[, sorted])
     *     math.quantileSeq(A, prob, method)
     *     math.quantileSeq(A, prob, { method, sorted, skipNaN })
     *     math.quantileSeq(A, prob, dim)
     *     math.quantileSeq(A, prob, method, dim)
     *
     * Examples:
     *
     *     math.quantileSeq([3, -1, 5, 7], 0.5)         // returns 4
     *     math.quantileSeq([3, -1, 5, 7], [1/3, 2/3])  // returns [3, 5]
     *     math.quantileSeq([3, -1, 5, 7], 2)           // returns [3, 5]
     *     math.quantileSeq([-1, 3, 5, 7], 0.5, true)   // returns 4
     *     math.quantileSeq([1, 2, 3, 4], 0.1, 'inverted_cdf')  // returns 1
     *
     * See also:
     *
     *     median, mean, min, max, sum, prod, std, variance
     *
     * @param {Array, Matrix} data                A single matrix or Array
     * @param {Number, BigNumber, Array} probOrN  prob is the order of the quantile, while N is
     *                                            the amount of evenly distributed steps of
     *                                            probabilities; only one of these options can
     *                                            be provided
     * @param {Boolean} sorted=false              is data sorted in ascending order
     * @return {Number, BigNumber, Unit, Array}   Quantile(s)
     */
    return typed(name, {
      'Array | Matrix, number | BigNumber | bigint': (
        data: unknown[] | MatrixType,
        p: Prob | bigint
      ): unknown => _quantileSeqProbNumber(data, p, parseQuantileThirdArg()),
      'Float64Array | Float32Array, number | BigNumber | bigint': (
        data: FloatTyped,
        p: Prob | bigint
      ): unknown => _quantileSeqProbNumber(data, p, parseQuantileThirdArg()),
      'Array | Matrix, number | BigNumber | bigint, number': (
        data: unknown[] | MatrixType,
        prob: Prob | bigint,
        dim: number
      ): unknown =>
        _quantileSeqDim(data, prob, parseQuantileThirdArg(), dim, _quantileSeqProbNumber),
      // Third arg as a string selects the interpolation mode (linear default).
      'Array | Matrix, number | BigNumber | bigint, string': (
        data: unknown[] | MatrixType,
        prob: Prob | bigint,
        mode: string
      ): unknown => _quantileSeqProbNumber(data, prob, parseQuantileThirdArg(mode)),
      'Array | Matrix, number | BigNumber | bigint, Object': (
        data: unknown[] | MatrixType,
        prob: Prob | bigint,
        options: QuantileSeqOptions
      ): unknown => _quantileSeqProbNumber(data, prob, parseQuantileThirdArg(options)),
      'Array | Matrix, number | BigNumber | bigint, Array': (
        data: unknown[] | MatrixType,
        prob: Prob | bigint,
        params: QuantileParams
      ): unknown => _quantileSeqProbNumber(data, prob, parseQuantileThirdArg(params)),
      'Array | Matrix, number | BigNumber | bigint, boolean': (
        data: unknown[] | MatrixType,
        prob: Prob | bigint,
        sorted: boolean
      ): unknown => _quantileSeqProbNumber(data, prob, parseQuantileThirdArg(sorted)),
      'Array | Matrix, number | BigNumber | bigint, string, number': (
        data: unknown[] | MatrixType,
        prob: Prob | bigint,
        mode: string,
        dim: number
      ): unknown =>
        _quantileSeqDim(data, prob, parseQuantileThirdArg(mode), dim, _quantileSeqProbNumber),
      'Array | Matrix, number | BigNumber | bigint, Object, number': (
        data: unknown[] | MatrixType,
        prob: Prob | bigint,
        options: QuantileSeqOptions,
        dim: number
      ): unknown =>
        _quantileSeqDim(data, prob, parseQuantileThirdArg(options), dim, _quantileSeqProbNumber),
      'Array | Matrix, number | BigNumber | bigint, Array, number': (
        data: unknown[] | MatrixType,
        prob: Prob | bigint,
        params: QuantileParams,
        dim: number
      ): unknown =>
        _quantileSeqDim(data, prob, parseQuantileThirdArg(params), dim, _quantileSeqProbNumber),
      'Array | Matrix, number | BigNumber | bigint, boolean, number': (
        data: unknown[] | MatrixType,
        prob: Prob | bigint,
        sorted: boolean,
        dim: number
      ): unknown =>
        _quantileSeqDim(data, prob, parseQuantileThirdArg(sorted), dim, _quantileSeqProbNumber),
      'Array | Matrix, number | BigNumber | bigint, boolean, string': (
        data: unknown[] | MatrixType,
        prob: Prob | bigint,
        sorted: boolean,
        mode: string
      ): unknown => _quantileSeqProbNumber(data, prob, parseQuantileThirdArg(sorted, mode)),
      'Array | Matrix, number | BigNumber | bigint, boolean, string, number': (
        data: unknown[] | MatrixType,
        prob: Prob | bigint,
        sorted: boolean,
        mode: string,
        dim: number
      ): unknown =>
        _quantileSeqDim(
          data,
          prob,
          parseQuantileThirdArg(sorted, mode),
          dim,
          _quantileSeqProbNumber
        ),
      'Array | Matrix, Array | Matrix': (
        data: unknown[] | MatrixType,
        p: unknown[] | MatrixType
      ): unknown => _quantileSeqProbCollection(data, p, parseQuantileThirdArg()),
      'Array | Matrix, Array | Matrix, number': (
        data: unknown[] | MatrixType,
        prob: unknown[] | MatrixType,
        dim: number
      ): unknown =>
        _quantileSeqDim(data, prob, parseQuantileThirdArg(), dim, _quantileSeqProbCollection),
      'Array | Matrix, Array | Matrix, string': (
        data: unknown[] | MatrixType,
        p: unknown[] | MatrixType,
        mode: string
      ): unknown => _quantileSeqProbCollection(data, p, parseQuantileThirdArg(mode)),
      'Array | Matrix, Array | Matrix, Object': (
        data: unknown[] | MatrixType,
        p: unknown[] | MatrixType,
        options: QuantileSeqOptions
      ): unknown => _quantileSeqProbCollection(data, p, parseQuantileThirdArg(options)),
      'Array | Matrix, Array | Matrix, Array': (
        data: unknown[] | MatrixType,
        p: unknown[] | MatrixType,
        params: QuantileParams
      ): unknown => _quantileSeqProbCollection(data, p, parseQuantileThirdArg(params)),
      'Array | Matrix, Array | Matrix, boolean': (
        data: unknown[] | MatrixType,
        p: unknown[] | MatrixType,
        sorted: boolean
      ): unknown => _quantileSeqProbCollection(data, p, parseQuantileThirdArg(sorted)),
      'Array | Matrix, Array | Matrix, string, number': (
        data: unknown[] | MatrixType,
        prob: unknown[] | MatrixType,
        mode: string,
        dim: number
      ): unknown =>
        _quantileSeqDim(data, prob, parseQuantileThirdArg(mode), dim, _quantileSeqProbCollection),
      'Array | Matrix, Array | Matrix, Object, number': (
        data: unknown[] | MatrixType,
        prob: unknown[] | MatrixType,
        options: QuantileSeqOptions,
        dim: number
      ): unknown =>
        _quantileSeqDim(
          data,
          prob,
          parseQuantileThirdArg(options),
          dim,
          _quantileSeqProbCollection
        ),
      'Array | Matrix, Array | Matrix, Array, number': (
        data: unknown[] | MatrixType,
        prob: unknown[] | MatrixType,
        params: QuantileParams,
        dim: number
      ): unknown =>
        _quantileSeqDim(data, prob, parseQuantileThirdArg(params), dim, _quantileSeqProbCollection),
      'Array | Matrix, Array | Matrix, boolean, number': (
        data: unknown[] | MatrixType,
        prob: unknown[] | MatrixType,
        sorted: boolean,
        dim: number
      ): unknown =>
        _quantileSeqDim(data, prob, parseQuantileThirdArg(sorted), dim, _quantileSeqProbCollection),
      'Array | Matrix, Array | Matrix, boolean, string': (
        data: unknown[] | MatrixType,
        p: unknown[] | MatrixType,
        sorted: boolean,
        mode: string
      ): unknown => _quantileSeqProbCollection(data, p, parseQuantileThirdArg(sorted, mode)),
      'Array | Matrix, Array | Matrix, boolean, string, number': (
        data: unknown[] | MatrixType,
        prob: unknown[] | MatrixType,
        sorted: boolean,
        mode: string,
        dim: number
      ): unknown =>
        _quantileSeqDim(
          data,
          prob,
          parseQuantileThirdArg(sorted, mode),
          dim,
          _quantileSeqProbCollection
        ),
    });

    /** The quantile of every slice along `dim`; each slice takes the options as parsed. */
    function _quantileSeqDim<T>(
      data: unknown[] | MatrixType,
      prob: T,
      options: Options,
      dim: number,
      fn: (data: unknown[] | MatrixType, prob: T, options: Options) => unknown
    ): unknown {
      return mapSlices(data, dim, (x: unknown) => fn(x as unknown[] | MatrixType, prob, options));
    }

    function _quantileSeqProbNumber(
      data: unknown[] | MatrixType | FloatTyped,
      input: Prob | bigint,
      options: Options
    ): unknown {
      // The supported count fits exactly in a number. Keep an explicitly decimal
      // count or probability as a BigNumber so it can request a decimal result.
      if (typeof input === 'bigint' && input > 4294967295n)
        throw new RangeError(
          'N must be less than or equal to 2^32-1, as that is the maximum length of an Array'
        );
      const probOrN = typeof input === 'bigint' ? Number(input) : input;
      const source = isFloatTyped(data) ? data : ((data as MatrixType).valueOf() as unknown[]);
      if (smaller(probOrN, 0)) {
        throw new Error('N/prob must be non-negative');
      }
      // A NaN probability gives NaN (a number NaN, or a BigNumber NaN for a BigNumber).
      if (isNaNProb(probOrN) || smallerEq(probOrN, 1)) {
        // quantileSeq([a, b, c, d, ...], prob[,sorted])
        const result = _quantileSeq(source, [probOrN], options)[0];
        return isNumber(probOrN) ? result : bignumber!(result);
      }
      // larger(probOrN, 1)
      // quantileSeq([a, b, c, d, ...], N[,sorted])
      if (!isInteger(probOrN)) {
        throw new Error('N must be a positive integer');
      }

      // largest possible Array length is 2^32-1
      // 2^32 < 10^15, thus safe conversion guaranteed
      if (larger(probOrN, 4294967295)) {
        throw new Error(
          'N must be less than or equal to 2^32-1, as that is the maximum length of an Array'
        );
      }

      if (Number(probOrN) > 10_000_000)
        throw new RangeError(
          `quantileSeq: N = ${Number(probOrN)} exceeds the supported maximum of 10000000`
        );
      const nPlusOne = add(probOrN, 1);
      const probs: Prob[] = [];
      for (let i = 0; smaller(i, probOrN); i++) {
        probs.push(divide(i + 1, nPlusOne));
      }
      const result = _quantileSeq(source, probs, options, true);
      return isNumber(probOrN) ? result : bignumber!(result);
    }

    /**
     * Calculate the prob order quantile of an n-dimensional array.
     *
     * @param {Array | Matrix} data - Input data
     * @param {Array | Matrix} probOrN - Probabilities
     * @param {Object} options - Parsed options (sorted, method, skipNaN)
     * @return {Array} prob order quantiles
     * @private
     */
    function _quantileSeqProbCollection(
      data: unknown[] | MatrixType,
      probOrN: unknown[] | MatrixType,
      options: Options
    ): unknown {
      const dataArr = (data as MatrixType).valueOf() as unknown[];
      // quantileSeq([a, b, c, d, ...], [prob1, prob2, ...][,sorted])
      const probs = (probOrN as MatrixType).valueOf() as Prob[];
      return probs.length === 0 ? [] : _quantileSeq(dataArr, probs, options);
    }

    function isNaNProb(p: Prob): boolean {
      return isBigNumberWithMethods(p) ? (p as BigNumberType).isNaN() : Number.isNaN(p);
    }

    /**
     * The arithmetic of a BigNumber probability: exact decimal indexes. `cmp` is the exact
     * BigNumber comparison, not `compare`: `compare` treats values within `relTol` as equal, so
     * an index of 6.000000000001 would read as the whole number 6.
     */
    function bigNumberArith(): QuantileArith<BigNumberType> {
      return (bigArith ??= {
        ratio: (num, den = 1) =>
          den === 1 ? bignumber!(num) : (divide(bignumber!(num), bignumber!(den)) as BigNumberType),
        add: (a, b) => add(a, b) as BigNumberType,
        sub: (a, b) => subtract(a, b) as BigNumberType,
        mul: (a, b) => multiply(a, b) as BigNumberType,
        floor: (x) => x.floor().toNumber(),
        cmp: (x, y) => x.cmp(y),
      });
    }

    /** The plan for one probability, in the arithmetic of its own type. */
    function planFor(
      method: NumpyQuantileMethod,
      n: number,
      p: Prob,
      params?: QuantileParams
    ): QuantilePlan<number | BigNumberType> {
      const compute = <T>(val: T, ar: QuantileArith<T>): QuantilePlan<T> =>
        params ? quantilePlanFromParams(params, n, val, ar) : quantilePlan(method, n, val, ar);
      return isBigNumberWithMethods(p)
        ? compute(p as BigNumberType, bigNumberArith())
        : compute(p as number, NUMBER_ARITH);
    }

    /**
     * True when the two ends are the same value. Numbers and BigNumbers compare exactly:
     * `compare` treats values within the config `relTol` as equal, and the blend would then
     * drop the digits after the 12th. Every other type (Fraction, Unit) uses `compare`.
     */
    function sameEnds(left: unknown, right: unknown): boolean {
      if (isNumber(left) && isNumber(right)) return left === right;
      if (isBigNumberWithMethods(left) && (isBigNumberWithMethods(right) || isNumber(right))) {
        return left.eq(right);
      }
      if (isNumber(left) && isBigNumberWithMethods(right)) {
        return right.eq(left);
      }
      return sign(left, right) === 0;
    }

    /** The sign of `a - b`. `compare` returns a BigNumber for BigNumber input, so convert it. */
    function sign(a: unknown, b: unknown): number {
      return Number(compare(a, b));
    }

    /**
     * Blend two observations of any type at weight `gamma`: `left * (1 - gamma) + right * gamma`.
     * Equal ends give `left` without arithmetic. A BigNumber `left` with a number weight
     * converts the weight, to avoid floating-point error.
     */
    function blend(left: unknown, right: unknown, gamma: Prob): unknown {
      if (isNumber(left) && isNumber(right) && isNumber(gamma)) {
        return blendNumber(left, right, gamma);
      }
      if (sameEnds(left, right)) return left;
      const g = isBigNumberWithMethods(left) && isNumber(gamma) ? bignumber!(gamma) : gamma;
      return add(multiply(left, subtract(1, g)), multiply(right, g));
    }

    /**
     * Calculate the quantiles of an n-dimensional array for a list of probabilities.
     * The array is flattened and scanned for NaN once, whatever the number of probabilities.
     *
     * @param {Array | Float32Array | Float64Array} source - Input values
     * @param {Array} probs - Probabilities, each a number or a BigNumber
     * @param {Object} options - Parsed options (sorted, method, skipNaN, params)
     * @return {Array} one quantile (number, BigNumber, Unit, ...) per probability
     * @private
     */
    function _quantileSeq(
      source: unknown[] | FloatTyped,
      probs: Prob[],
      options: Options,
      evenlySpaced = false
    ): unknown[] {
      const { sorted, mode, skipNaN, params } = options;
      // A flat array of numbers (the common case) is read as it is, with no flatten. A nested
      // array, or values that are not numbers, are flattened into a new array, and read again.
      let values: ArrayLike<unknown> = source;
      let scan = source.length === 0 ? null : readNumbers(source, skipNaN);
      if (scan === null && !isFloatTyped(source)) {
        values = flatten(source) as unknown[];
        scan = values.length === 0 ? null : readNumbers(values, skipNaN);
      }
      if (values.length === 0) {
        throw new Error('Cannot calculate quantile of an empty sequence');
      }

      // Numbers only: one Float64Array, then select (or sort once for many probabilities).
      if (scan !== null) {
        // NaN policy of mean and median: propagate, or omit with skipNaN / skipna.
        if (scan.sawNaN || scan.count === 0) return probs.map(() => NaN);
        const work = scan.count === values.length ? scan.work : scan.work.subarray(0, scan.count);
        let ordered = sorted;
        if (!ordered && (probs.length >= SORT_FROM_PROBS || mode === 'harrell-davis')) {
          work.sort();
          ordered = true;
        }
        if (!ordered && probs.length > 1 && probs.every((p) => isNumber(p))) {
          return multiQuantileNumbersUnsorted(work, probs, mode, params);
        }
        return probs.map((p) => {
          if (isNaNProb(p)) return p;
          if (isNumber(p)) {
            return ordered
              ? quantileOfSorted(work, p, mode, params)
              : quantileOfUnsorted(work, p, mode, params);
          }
          // A BigNumber probability: exact BigNumber indexes, and numbers to blend.
          const plan = planFor(mode, work.length, p, params);
          const [left, right] = orderStatistics(work, plan, ordered);
          return plan.leftIdx === plan.rightIdx ? left : blend(left, right, plan.gamma);
        });
      }

      // Any other type (BigNumber, Fraction, Unit, bigint, mixed): compare, then add and multiply.
      // `values` is the flattened copy here, so the selection below may reorder it.
      let flat = values as unknown[];
      // A number or BigNumber NaN is returned as is, so the result keeps its type.
      const firstNaN = flat.find(isNaNValue);
      if (firstNaN !== undefined) {
        if (!skipNaN) return probs.map(() => firstNaN);
        flat = flat.filter((v) => !isNaNValue(v));
        if (flat.length === 0) return probs.map(() => firstNaN);
      }
      // An exact order, so the result does not depend on the input order (#1292).
      const order = exactOrder(compare);
      const bigintData = typeof flat[0] === 'bigint' && flat.every((x) => typeof x === 'bigint');
      return probs.map((p, i) => {
        if (isNaNProb(p)) return p;
        const fracProb = evenlySpaced
          ? new Fraction(i + 1, probs.length + 1)
          : new Fraction(String(p));
        const plan = bigintData
          ? params
            ? quantilePlanFromParams(params, flat.length, fracProb, rationalArithmetic)
            : quantilePlan(mode, flat.length, fracProb, rationalArithmetic)
          : planFor(mode, flat.length, p, params);
        const { leftIdx, rightIdx } = plan;
        let left: unknown;
        let right: unknown;
        if (sorted) {
          left = flat[leftIdx];
          right = flat[rightIdx];
        } else if (leftIdx === rightIdx) {
          left = right = selectInPlace(flat, leftIdx, order);
        } else {
          right = selectInPlace(flat, rightIdx, order);

          // max of partition is kth largest
          left = flat[leftIdx];
          for (let i = 0; i < leftIdx; ++i) {
            if (order(flat[i], left) > 0) {
              left = flat[i];
            }
          }
        }
        if (leftIdx === rightIdx) return left;
        if (isFraction(plan.gamma) && typeof left === 'bigint' && typeof right === 'bigint') {
          const { numerator, denominator } = plan.gamma;
          const result = new Fraction(left * denominator + (right - left) * numerator, denominator);
          return result.denominator === 1n ? result.numerator : result;
        }
        return blend(left, right, plan.gamma as Prob);
      });
    }
  }
);
