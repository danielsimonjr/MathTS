import { deepForEach, factory } from '@danielsimonjr/mathts-core/internal';
import {
  factoryIsBigNumber as isBigNumber,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { factoryChecks } from '@danielsimonjr/mathts-core/factory-substrate';
const { isComplex } = factoryChecks;
import { improveErrorMessage } from './improveErrorMessage.js';
import { sumSquaredDeviations } from '@danielsimonjr/mathts-core';

/**
 * Check if an array is a flat array of plain numbers
 */
function isFlatNumberArray(arr: unknown[]): arr is number[] {
  for (let i = 0; i < arr.length; i++) {
    if (typeof arr[i] !== 'number') {
      return false;
    }
  }
  return true;
}

// Type definitions for variance
interface MatrixType {
  forEach(callback: (value: unknown) => void, skipZeros: boolean, recurse: boolean): void;
  map(callback: (value: unknown) => unknown, skipZeros: boolean, recurse: boolean): MatrixType;
  size(): number[];
  valueOf(): unknown[] | unknown[][];
  create(data: unknown[], datatype?: string): MatrixType;
  datatype(): string | undefined;
  length?: number;
}

interface VarianceDependencies {
  typed: TypedFunction;
  add: TypedFunction;
  subtract: TypedFunction;
  multiply: TypedFunction;
  divide: TypedFunction;
  mapSlices: TypedFunction;
  isNaN: TypedFunction;
  conj: TypedFunction;
  re: TypedFunction;
  parseNumberWithConfig: (value: string) => unknown;
}

type NormalizationType = 'unbiased' | 'uncorrected' | 'biased';

const DEFAULT_NORMALIZATION: NormalizationType = 'unbiased';

/** The operations that the exact sum of squared deviations needs. */
type DeviationOps = Pick<
  VarianceDependencies,
  'add' | 'subtract' | 'multiply' | 'divide' | 'conj' | 're' | 'parseNumberWithConfig'
>;

/**
 * The sum of squared deviations from the mean of every value of `array`, at any depth, and the
 * number of values. A string value becomes a number of the configured type, as in `sum`. A
 * Complex deviation contributes `diff * conj(diff)` (a real number).
 */
function sumOfSquaredDeviations(
  array: unknown[] | MatrixType,
  ops: DeviationOps
): { sum: unknown; num: number } {
  const { add, subtract, multiply, divide, conj, re, parseNumberWithConfig } = ops;
  const toValue = (v: unknown): unknown => (typeof v === 'string' ? parseNumberWithConfig(v) : v);
  let sum: unknown;
  let num = 0;
  deepForEach(array, function (value: unknown) {
    try {
      const x = toValue(value);
      sum = sum === undefined ? x : add(sum, x);
      num++;
    } catch (err) {
      throw improveErrorMessage(err, 'variance', value);
    }
  });
  if (num === 0) throw new Error('Cannot calculate variance of an empty array');
  const mean = divide(sum, num);
  sum = undefined;
  deepForEach(array, function (value: unknown) {
    const diff = subtract(toValue(value), mean);
    const sq = isComplex(diff) ? re(multiply(diff, conj(diff))) : multiply(diff, diff);
    sum = sum === undefined ? sq : add(sum, sq);
  });
  return { sum, num };
}

const name = 'variance';
const dependencies = [
  'typed',
  'add',
  'subtract',
  'multiply',
  'divide',
  'mapSlices',
  'isNaN',
  'conj',
  're',
  'parseNumberWithConfig',
];

export const createVariance = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    add,
    subtract,
    multiply,
    divide,
    mapSlices,
    isNaN: mathIsNaN,
    conj,
    re,
    parseNumberWithConfig,
  }: VarianceDependencies) => {
    const ops: DeviationOps = { add, subtract, multiply, divide, conj, re, parseNumberWithConfig };

    /**
     * Compute the variance of a matrix or a  list with values.
     * In case of a multidimensional array or matrix, the variance over all
     * elements will be calculated.
     *
     * Additionally, it is possible to compute the variance along the rows
     * or columns of a matrix by specifying the dimension as the second argument.
     *
     * Optionally, the type of normalization can be specified as the final
     * parameter. The parameter `normalization` can be one of the following values:
     *
     * - 'unbiased' (default) The sum of squared errors is divided by (n - 1)
     * - 'uncorrected'        The sum of squared errors is divided by n
     * - 'biased'             The sum of squared errors is divided by (n + 1)
     *
     *
     * Note that older browser may not like the variable name `var`. In that
     * case, the function can be called as `math['var'](...)` instead of
     * `math.var(...)`.
     *
     * Syntax:
     *
     *     math.variance(a, b, c, ...)
     *     math.variance(A)
     *     math.variance(A, normalization)
     *     math.variance(A, dimension)
     *     math.variance(A, dimension, normalization)
     *
     * Examples:
     *
     *     math.variance(2, 4, 6)                     // returns 4
     *     math.variance([2, 4, 6, 8])                // returns 6.666666666666667
     *     math.variance([2, 4, 6, 8], 'uncorrected') // returns 5
     *     math.variance([2, 4, 6, 8], 'biased')      // returns 4
     *
     *     math.variance([[1, 2, 3], [4, 5, 6]])      // returns 3.5
     *     math.variance([[1, 2, 3], [4, 6, 8]], 0)   // returns [4.5, 8, 12.5]
     *     math.variance([[1, 2, 3], [4, 6, 8]], 1)   // returns [1, 4]
     *     math.variance([[1, 2, 3], [4, 6, 8]], 1, 'biased') // returns [0.5, 2]
     *
     * See also:
     *
     *    mean, median, max, min, prod, std, sum
     *
     * @param {Array | Matrix} array
     *                        A single matrix or or multiple scalar values
     * @param {string} [normalization='unbiased']
     *                        Determines how to normalize the variance.
     *                        Choose 'unbiased' (default), 'uncorrected', or 'biased'.
     * @param dimension {number | BigNumber}
     *                        Determines the axis to compute the variance for a matrix
     * @return {*} The variance
     */
    return typed(name, {
      // variance([a, b, c, d, ...])
      'Array | Matrix': function (array: unknown[] | MatrixType): unknown {
        return _var(array, DEFAULT_NORMALIZATION);
      },

      // variance([a, b, c, d, ...], normalization)
      'Array | Matrix, string': _var,

      // variance([a, b, c, c, ...], dim)
      'Array | Matrix, number | BigNumber': function (
        array: unknown[] | MatrixType,
        dim: number | { valueOf(): number }
      ): unknown {
        return _varDim(array, dim, DEFAULT_NORMALIZATION);
      },

      // variance([a, b, c, c, ...], dim, normalization)
      'Array | Matrix, number | BigNumber, string': _varDim,

      // variance(a, b, c, d, ...)
      '...': function (args: unknown[]): unknown {
        return _var(args, DEFAULT_NORMALIZATION);
      },
    });

    /**
     * Recursively calculate the variance of an n-dimensional array
     * @param {Array | Matrix} array - Input array or matrix
     * @param {NormalizationType} normalization
     *                        Determines how to normalize the variance:
     *                        - 'unbiased'    The sum of squared errors is divided by (n - 1)
     *                        - 'uncorrected' The sum of squared errors is divided by n
     *                        - 'biased'      The sum of squared errors is divided by (n + 1)
     * @return {number | BigNumber} variance
     * @private
     */
    function _var(array: unknown[] | MatrixType, normalization: NormalizationType): unknown {
      if ((array as unknown[]).length === 0) {
        throw new SyntaxError('Function variance requires one or more parameters (0 provided)');
      }

      // Numerically stable fast path for a flat array of plain numbers: the corrected two-pass
      // (pairwise mean + the (Σd)²/n mean-bias correction) in core. The old naive two-pass — and
      // the retired WASM `statsVariance` kernel — lost ~7 digits on large-mean data: variance of
      // 1e9-pedestal samples came out ~1e-7 relative error where NumPy is ~1e-13 and this is ~1e-16.
      if (Array.isArray(array) && isFlatNumberArray(array)) {
        const nn = array.length;
        const ssd = sumSquaredDeviations(array);
        switch (normalization) {
          case 'uncorrected':
            return ssd / nn;
          case 'biased':
            return ssd / (nn + 1);
          case 'unbiased':
            return nn === 1 ? 0 : ssd / (nn - 1);
          default:
            throw new Error(
              'Unknown normalization "' +
                normalization +
                '". ' +
                'Choose "unbiased" (default), "uncorrected", or "biased".'
            );
        }
      }

      // JavaScript fallback for mixed types, BigNumber, Complex, and multi-dimensional input.
      const { sum, num } = sumOfSquaredDeviations(array, ops);

      if (mathIsNaN(sum)) {
        return sum;
      }

      switch (normalization) {
        case 'uncorrected':
          return divide(sum, num);

        case 'biased':
          return divide(sum, num + 1);

        case 'unbiased': {
          const zero = isBigNumber(sum)
            ? (sum as unknown as { mul(n: number): unknown }).mul(0)
            : 0;
          return num === 1 ? zero : divide(sum, num - 1);
        }

        default:
          throw new Error(
            'Unknown normalization "' +
              normalization +
              '". ' +
              'Choose "unbiased" (default), "uncorrected", or "biased".'
          );
      }
    }

    /**
     * Calculate variance along a specific dimension
     * @param {Array | Matrix} array - Input array or matrix
     * @param {number | BigNumber} dim - Dimension along which to compute variance
     * @param {NormalizationType} normalization - Type of normalization
     * @return {Array | Matrix} variance along the specified dimension
     * @private
     */
    function _varDim(
      array: unknown[] | MatrixType,
      dim: number | { valueOf(): number },
      normalization: NormalizationType
    ): unknown {
      try {
        if ((array as unknown[]).length === 0) {
          throw new SyntaxError('Function variance requires one or more parameters (0 provided)');
        }
        return mapSlices(array, dim, (x: unknown) =>
          _var(x as unknown[] | MatrixType, normalization)
        );
      } catch (err) {
        throw improveErrorMessage(err, 'variance', undefined);
      }
    }
  }
);

const ddofDependencies = [
  'add',
  'subtract',
  'multiply',
  'divide',
  'isNaN',
  'conj',
  're',
  'parseNumberWithConfig',
];

/**
 * The variance with a NumPy `ddof`: the sum of squared deviations divided by `n - ddof`, with one
 * division, so exact types stay exact. NaN when `n - ddof` is not positive. Internal: the typed
 * `variance` and `std` use it for exact data with an options object.
 */
export const createVarianceDdof = /* #__PURE__ */ factory(
  'varianceDdof',
  ddofDependencies,
  ({ isNaN: mathIsNaN, ...ops }: Omit<VarianceDependencies, 'typed' | 'mapSlices'>) =>
    (array: unknown, ddof: unknown): unknown => {
      const { sum, num } = sumOfSquaredDeviations(array as unknown[] | MatrixType, ops);
      if (mathIsNaN(sum)) return sum;
      const divisor = num - (ddof as number);
      return divisor > 0 ? ops.divide(sum, divisor) : NaN;
    }
);
