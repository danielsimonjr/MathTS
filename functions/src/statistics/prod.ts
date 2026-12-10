import { deepForEach, reduce } from '../utils/collection.js';
import { factory } from '../utils/factory.js';
import { selectedReductionNumberParser } from '../utils/parseNumber.js';
import { findTypedImpl } from '../utils/typed-impl.js';
import { improveErrorMessage } from './utils/improveErrorMessage.js';
import type { TypedFunction } from '../core/function/typed.js';
import type { ConfigOptions } from '../shared/config.js';

// Type definitions for prod
interface MatrixType {
  forEach(callback: (value: unknown) => void, skipZeros: boolean, recurse: boolean): void;
  map(callback: (value: unknown) => unknown, skipZeros: boolean, recurse: boolean): MatrixType;
  size(): number[];
  valueOf(): unknown[] | unknown[][];
  create(data: unknown[], datatype?: string): MatrixType;
  datatype(): string | undefined;
}

interface ProdDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  multiplyScalar: TypedFunction;
  numeric: TypedFunction;
  parseNumberWithConfig: (value: string) => unknown;
}

const name = 'prod';
const dependencies = ['typed', 'config', 'multiplyScalar', 'numeric', 'parseNumberWithConfig'];

export const createProd = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    config: _config,
    multiplyScalar,
    numeric: _numeric,
    parseNumberWithConfig,
  }: ProdDependencies) => {
    type NumberMul = (a: number, b: number) => number;
    let cachedProdMul: NumberMul | null | undefined;

    function getProdMul(): NumberMul | null {
      if (cachedProdMul === undefined) {
        cachedProdMul = findTypedImpl<[number, number], number>(typed, multiplyScalar, [
          'number',
          'number',
        ]);
      }
      return cachedProdMul;
    }

    /**
     * Compute the product of a matrix or a list with values.
     * In case of a multidimensional array or matrix, the sum of all
     * elements will be calculated.
     *
     * Syntax:
     *
     *     math.prod(a, b, c, ...)
     *     math.prod(A)
     *
     * Examples:
     *
     *     math.multiply(2, 3)           // returns 6
     *     math.prod(2, 3)               // returns 6
     *     math.prod(2, 3, 4)            // returns 24
     *     math.prod([2, 3, 4])          // returns 24
     *     math.prod([[2, 5], [4, 3]])   // returns 120
     *
     * See also:
     *
     *    mean, median, min, max, sum, std, variance
     *
     * @param {... *} args  A single matrix or or multiple scalar values
     * @return {*} The product of all values
     */
    return typed(name, {
      // prod(string) - single string input
      string: function (x: string): unknown {
        return parseNumberWithConfig(x);
      },

      // prod([a, b, c, d, ...])
      'Array | Matrix': _prod,

      // prod([a, b, c, d, ...], dim)
      'Array | Matrix, number | BigNumber': _nprodDim,

      // prod(a, b, c, d, ...)
      '...': function (args: unknown[]): unknown {
        return _prod(args);
      },
    });

    /**
     * Recursively calculate the product of an n-dimensional array
     * @param {Array | Matrix} array - Input array or matrix
     * @return {number | BigNumber | Complex | Unit} prod
     * @private
     */
    function _prod(array: unknown[] | MatrixType): unknown {
      if (Array.isArray(array) && array.constructor === Array && array.length > 0) {
        const mul = getProdMul();
        if (mul !== null && typeof array[0] === 'number') {
          // Fold plain numbers with the cached implementation. The first other element hands
          // the partial product to the generic fold, so no multiplication is done twice.
          let p = array[0] as number;
          let i = 1;
          for (; i < array.length; i++) {
            const value = array[i];
            if (typeof value !== 'number') break;
            p = mul(p, value);
          }
          return i === array.length ? p : _prodGeneric(array.slice(i), p);
        }
      }

      return _prodGeneric(array, undefined);
    }

    function _prodGeneric(array: unknown[] | MatrixType, start: unknown): unknown {
      let prod: unknown = start;

      deepForEach(array, function (value: unknown) {
        try {
          // Pre-convert string inputs BEFORE multiplication
          const converted = typeof value === 'string' ? parseNumberWithConfig(value) : value;

          prod = prod === undefined ? converted : multiplyScalar(prod, converted);
        } catch (err) {
          throw improveErrorMessage(err, 'prod', value);
        }
      });

      if (prod === undefined) {
        throw new Error('Cannot calculate prod of an empty array');
      }

      return prod;
    }

    /**
     * Calculate product along a specified dimension
     * @param {Array | Matrix} array - Input array or matrix
     * @param {number | BigNumber} dim - Dimension to product along
     * @return {number | BigNumber | Complex | Unit | Array | Matrix} product
     * @private
     */
    function _nprodDim(
      array: unknown[] | MatrixType,
      dim: number | { valueOf(): number }
    ): unknown {
      try {
        const dimValue = typeof dim === 'number' ? dim : dim.valueOf();
        const prod = reduce(array, dimValue, multiplyScalar);
        return prod;
      } catch (err) {
        throw improveErrorMessage(err, 'prod', undefined);
      }
    }
  }
);

export const createCompatProd = /* #__PURE__ */ factory(
  name,
  ['typed', 'config', 'multiplyScalar', 'numeric'],
  (deps: Omit<ProdDependencies, 'parseNumberWithConfig'>) =>
    createProd({
      ...deps,
      parseNumberWithConfig: selectedReductionNumberParser(deps.config, deps.numeric),
    })
);
