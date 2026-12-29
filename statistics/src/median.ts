import { Fraction } from '@danielsimonjr/mathts-core';
import { partitionSelectInPlace } from './partition-select.js';
import { containsCollections, factory } from '@danielsimonjr/mathts-core/internal';
import {
  type TypedFunction,
  findTypedImpl,
  medianInPlace,
  medianNumbers,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { exactOrder, flattenForStatistics } from './numeric-data.js';
import {
  finiteNumbers,
  hasAxisOptions,
  hasNaN,
  isFloatTyped,
  numberGrid,
  parseReductionFlag,
  parseStatOptions,
  reduceNumericMatrix,
  reduceWithAxisOptions,
  reduceVecdimNumeric,
  type FloatTyped,
  type AxisReduceOptions,
  reductionError as improveErrorMessage,
} from '@danielsimonjr/mathts-matrix/internal';

// Type definitions for median
interface MatrixType {
  valueOf(): unknown[] | unknown[][];
}

interface MedianDependencies {
  typed: TypedFunction;
  add: TypedFunction;
  divide: TypedFunction;
  compare: TypedFunction;
  partitionSelect: TypedFunction;

  // MathTS addition: median(A, dim) support (mathjs 15.3.0 throws for a dim argument).
  mapSlices: TypedFunction;
}

const name = 'median';
// mapSlices is a MathTS addition: median(A, dim) is supported here, while mathjs 15.3.0
// throws 'median(A, dim) is not yet supported' (#3809 kept our dimension support).
const dependencies = [
  'typed',
  'add',
  'unaryPlus',
  'divide',
  'compare',
  'partitionSelect',
  'mapSlices',
];

type NumberCompare = (a: number, b: number) => number;

// Only this factory's median uses the overflow-safe midpoint in medianInPlace.
const nativeMedians = new WeakSet<object>();

/** Whether a reduction can use the native in-place kernel for this median. */
export function hasNativeMedianKernel(median: TypedFunction): boolean {
  return nativeMedians.has(median);
}

export const createMedian = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, add, divide, compare, partitionSelect, mapSlices }: MedianDependencies) => {
    // The selection reorders `flat`, a copy this function owns, and the even case reads it.
    const selectInPlace = partitionSelectInPlace(partitionSelect);
    let cachedNumberCompare: NumberCompare | null | undefined;

    function getNumberCompare(): NumberCompare | null {
      if (cachedNumberCompare === undefined) {
        cachedNumberCompare = findTypedImpl<[number, number], number>(typed, compare, [
          'number',
          'number',
        ]);
      }
      return cachedNumberCompare;
    }

    function flatAllNumbers(flat: unknown[]): boolean {
      for (let i = 0; i < flat.length; i++) {
        if (typeof flat[i] !== 'number') return false;
      }
      return true;
    }
    function medianOfNumbers(xs: ArrayLike<number>, skipNaN: boolean): unknown {
      const data = skipNaN ? finiteNumbers(xs, true) : xs;
      if (data.length === 0) return NaN;
      return _median(Array.isArray(data) ? data : (copyNumbers(data) as number[]));
    }

    function copyNumbers(xs: ArrayLike<number>): number[] {
      const out = new Array<number>(xs.length);
      for (let i = 0; i < xs.length; i++) out[i] = xs[i];
      return out;
    }

    /** Numeric matrices (nested arrays and DenseMatrix) reduce here; BigNumber falls through to mapSlices. */
    function medianAlong(
      array: unknown[] | MatrixType,
      dim: number | { valueOf(): number },
      skipNaN: boolean
    ): unknown {
      if (numberGrid(array)) {
        return reduceNumericMatrix(
          array,
          dim,
          false,
          (xs) => medianOfNumbers(xs, skipNaN) as number
        );
      }
      try {
        return mapSlices(array, dim, (x: unknown) => {
          if (!skipNaN) return _median(x as unknown[] | MatrixType);
          const flat = flattenForStatistics(x as unknown[] | MatrixType | FloatTyped);
          const kept: number[] = [];
          for (let i = 0; i < flat.length; i++) {
            const v = flat[i];
            if (typeof v !== 'number') return _median(x as unknown[] | MatrixType);
            if (!Number.isNaN(v)) kept.push(v);
          }
          if (kept.length === 0) return NaN;
          return _median(kept);
        });
      } catch (err) {
        throw improveErrorMessage(err, 'median', undefined);
      }
    }

    /**
     * Recursively calculate the median of an n-dimensional array
     * @param {Array | Matrix} array - Input array or matrix
     * @return {number | BigNumber | Complex | Unit} median
     * @private
     */
    /**
     * Median of a flat vector of finite numbers (a plain `number[]` or a `Float32Array` /
     * `Float64Array`) with one pass and one copy: the values go into a `Float64Array` while
     * the pass checks the type and NaN, then quickselect runs on that buffer.
     * Returns `undefined` for every other input (nested arrays, matrices, other element
     * types, NaN), which take the general path below.
     */
    function medianOfFlatNumbers(array: unknown[] | MatrixType | FloatTyped): number | undefined {
      if (isFloatTyped(array)) {
        const n = array.length;
        if (n === 0) return undefined;
        if (!getNumberCompare()) return undefined;
        const work = new Float64Array(n);
        for (let i = 0; i < n; i++) {
          const v = array[i];
          if (v !== v) return undefined;
          work[i] = v;
        }
        return medianInPlace(work);
      }
      if (!Array.isArray(array)) return undefined;
      const n = array.length;
      if (n === 0 || !getNumberCompare()) return undefined;
      const work = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const v = array[i];
        if (typeof v !== 'number' || v !== v) return undefined;
        work[i] = v;
      }
      return medianInPlace(work);
    }

    function _median(array: unknown[] | MatrixType | FloatTyped): unknown {
      try {
        const fast = medianOfFlatNumbers(array);
        if (fast !== undefined) return fast;

        const flat = flattenForStatistics(array);

        const num = flat.length;
        if (num === 0) {
          return NaN;
        }

        const cmpNum = flatAllNumbers(flat) ? getNumberCompare() : null;
        if (cmpNum && !hasNaN(flat as number[])) {
          return medianNumbers(flat as number[]);
        }

        // An exact order, so the result does not depend on the input order (#1292).
        const order = exactOrder(compare as (a: unknown, b: unknown) => unknown);
        if (num % 2 === 0) {
          // even: return the average of the two middle values
          const mid = num / 2 - 1;
          const right = selectInPlace(flat, mid + 1, order);

          // array now partitioned at mid + 1, take max of left part
          let left = flat[mid];
          for (let i = 0; i < mid; ++i) {
            if (order(flat[i], left) > 0) {
              left = flat[i];
            }
          }

          return middle2(left, right);
        } else {
          // odd: return the middle value
          const m = selectInPlace(flat, (num - 1) / 2, order);

          return middle(m);
        }
      } catch (err) {
        throw improveErrorMessage(err, 'median', undefined);
      }
    }

    // helper function to type check the middle value of the array
    const middle = typed({
      bigint: (value: bigint) => value,
      'number | BigNumber | Fraction | Complex | Unit': function (value: unknown): unknown {
        return value;
      },
    }) as (value: unknown) => unknown;

    // helper function to type check the two middle value of the array
    const middle2 = typed({
      'bigint, bigint': (left: bigint, right: bigint) => {
        const sum = left + right;
        return sum % 2n === 0n ? sum / 2n : new Fraction(sum, 2n);
      },
      'number | BigNumber | Fraction | Complex | Unit, number | BigNumber | Fraction | Complex | Unit':
        function (left: unknown, right: unknown): unknown {
          return divide(add(left, right), 2);
        },
    }) as (left: unknown, right: unknown) => unknown;

    function medianWithOpts(
      array: unknown[] | MatrixType | FloatTyped,
      dim: number | { valueOf(): number } | undefined,
      opts: AxisReduceOptions
    ): number | number[] {
      if (hasAxisOptions(opts)) {
        return reduceWithAxisOptions('median', array, dim, opts, {
          reduce: (leaves) => _median(leaves),
          empty: NaN,
          dtype: 'float',
        }) as number | number[];
      }
      const parsed = Object.keys(opts).length === 0 ? {} : parseStatOptions(opts);
      const skip = parsed.skipNaN === true;
      if (parsed.vecdim !== undefined) {
        return reduceVecdimNumeric(
          array,
          parsed.vecdim,
          skip,
          (xs) => medianOfNumbers(xs, skip) as number
        );
      }
      if (dim !== undefined && !parsed.all) {
        return medianAlong(array as unknown[] | MatrixType, dim, skip) as number | number[];
      }
      if (skip) {
        const finite = finiteNumbers(
          isFloatTyped(array) ? array : (flattenForStatistics(array) as number[]),
          true
        );
        return finite.length === 0 ? NaN : (_median(finite) as number);
      }
      return _median(array) as number;
    }

    function medianWithFlag(
      array: unknown[] | MatrixType | FloatTyped,
      dim: number | { valueOf(): number } | undefined,
      flag: string
    ): number | number[] {
      const { skipNaN, all } = parseReductionFlag(flag);
      if (dim !== undefined && !all) {
        return medianAlong(array as unknown[] | MatrixType, dim, skipNaN) as number | number[];
      }
      if (skipNaN) {
        const finite = finiteNumbers(
          isFloatTyped(array) ? array : (flattenForStatistics(array) as number[]),
          true
        );
        return finite.length === 0 ? NaN : (_median(finite) as number);
      }
      return _median(array) as number;
    }

    /** Build the typed median with the dependencies of this factory instance. */
    function buildMedian() {
      /**
       * Compute the median of a matrix or a list with values. The values are
       * sorted and the middle value is returned. In case of an even number of
       * values, the average of the two middle values is returned.
       * Supported types of values are: Number, BigNumber, Unit
       *
       * In case of a (multi dimensional) array or matrix, the median of all
       * elements will be calculated.
       *
       * Syntax:
       *
       *     math.median(a, b, c, ...)
       *     math.median(A)
       *
       * Examples:
       *
       *     math.median(5, 2, 7)        // returns 5
       *     math.median([3, -1, 5, 7])  // returns 4
       *
       * See also:
       *
       *     mean, min, max, sum, prod, std, variance, quantileSeq
       *
       * @param {... *} args  A single matrix or multiple scalar values
       * @return {*} The median
       */
      return typed(name, {
        'Array | Matrix': (array: unknown[] | MatrixType): number => _median(array) as number,
        'Float64Array | Float32Array': (array: FloatTyped): number => _median(array) as number,
        'Array | Matrix, string': (array: unknown[] | MatrixType, flag: string): number =>
          medianWithFlag(array, undefined, flag) as number,
        'Array | Matrix, string, string': (
          array: unknown[] | MatrixType,
          first: string,
          second: string
        ): number => {
          const f1 = parseReductionFlag(first);
          const f2 = parseReductionFlag(second);
          return medianWithFlag(
            array,
            undefined,
            f1.skipNaN || f2.skipNaN ? 'omitnan' : 'all'
          ) as number;
        },
        'Float64Array | Float32Array, string': (array: FloatTyped, flag: string): number =>
          medianWithFlag(array, undefined, flag) as number,
        'Array | Matrix, Object': (
          array: unknown[] | MatrixType,
          opts: AxisReduceOptions
        ): number => medianWithOpts(array, undefined, opts) as number,
        'Float64Array | Float32Array, Object': (
          array: FloatTyped,
          opts: AxisReduceOptions
        ): number => medianWithOpts(array, undefined, opts) as number,

        // median([a, b, c, d, ...], dim)
        'Array | Matrix, number | BigNumber': (
          _array: unknown[] | MatrixType,
          _dim: number | { valueOf(): number }
        ): number | number[] => medianAlong(_array, _dim, false) as number | number[],

        'Array | Matrix, number | BigNumber, string': (
          _array: unknown[] | MatrixType,
          _dim: number | { valueOf(): number },
          flag: string
        ): number | number[] => medianWithFlag(_array, _dim, flag),

        // median(A, dim, { skipNaN }) — NaNs omitted per slice (NumPy nanmedian axis)
        'Array | Matrix, number | BigNumber, Object': (
          _array: unknown[] | MatrixType,
          _dim: number | { valueOf(): number },
          opts: AxisReduceOptions
        ): number | number[] => medianWithOpts(_array, _dim, opts),

        // median(a, b, c, d, ...)
        '...': function (args: unknown[]): unknown {
          if (containsCollections(args)) {
            throw new TypeError('Scalar values expected in function median');
          }

          return _median(args);
        },
      });
    }
    const median = buildMedian();
    nativeMedians.add(median);
    return median;
  }
);
