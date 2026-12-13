import { isBigInt, resize } from '@danielsimonjr/mathts-core/internal';
import {
  factoryIsBigNumber as isBigNumber,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';
import { dimensionNumber } from '../dimension-number.js';

// Type definitions
export type { TypedFunction };

/** Structural type of the BigNumber constructor that `createZerosAndOnes` needs. */
export interface BigNumberConstructor {
  new (value: number | string): BigNumber;
  (value: number | string): BigNumber;
}

/** Structural type of a BigNumber value, as `createZerosAndOnes` uses it. */
export interface BigNumber {
  isBigNumber: boolean;
  toNumber(): number;
}

/** Structural type of the `matrix` function that `createZerosAndOnes` needs. */
export interface MatrixConstructor {
  (data?: unknown, storage?: string): Matrix;
}

/** Structural type of a Matrix value, as `createZerosAndOnes` uses it. */
export interface Matrix {
  _size: number[];
  storage(): 'dense' | 'sparse';
  valueOf(): unknown[] | unknown[][];
  resize(size: number[], defaultValue: unknown): Matrix;
}

/** The part of the configuration that `createZerosAndOnes` reads. */
export interface Config {
  matrix: 'Array' | 'Matrix';
}

/** Dependencies of `createZerosAndOnes`. */
export interface Dependencies {
  typed: TypedFunction;
  config: Config;
  matrix: MatrixConstructor;
  BigNumber: BigNumberConstructor;
}

/**
 * Create the typed function `name` that returns an array or matrix filled with
 * `defaultValue`.
 *
 * The `zeros` and `ones` functions use this factory. With no arguments, the result is an
 * empty Array or Matrix, as the `matrix` configuration option sets.
 */
export function createZerosAndOnes(
  name: string,
  defaultValue: 0 | 1,
  { typed, config, matrix, BigNumber }: Dependencies,
  normalizeDimensions?: (size: unknown[]) => boolean
) {
  const defaultFormat = () => (config.matrix === 'Array' ? undefined : 'default');
  return typed(name, {
    '': function (): unknown[] | Matrix {
      return _zerosAndOnes([], defaultFormat());
    },

    // math.zeros/ones(m, n, p, ..., format)
    // TODO: more accurate signature '...number | bigint | BigNumber, string' as soon as typed-function supports this
    '...number | bigint | BigNumber | string': function (
      size: (number | bigint | BigNumber | string)[]
    ): unknown[] | Matrix {
      const format =
        typeof size[size.length - 1] === 'string' ? (size.pop() as string) : defaultFormat();
      return _zerosAndOnes(size, format);
    },

    Array: _zerosAndOnes,

    Matrix: function (size: Matrix): Matrix {
      const format = size.storage();
      return _zerosAndOnes(size.valueOf() as number[], format) as Matrix;
    },

    'Array | Matrix, string': function (size: unknown[] | Matrix, format: string): Matrix {
      const sizeArray = !normalizeDimensions && Array.isArray(size) ? size : size.valueOf();
      return _zerosAndOnes(sizeArray as number[], format) as Matrix;
    },
  });

  /**
   * Create an Array or Matrix with zeros or ones
   * @param {Array} size
   * @param {string} [format='default']
   * @return {Array | Matrix}
   * @private
   */
  function _zerosAndOnes(size: unknown[], format?: string): unknown[] | Matrix {
    let dims = size as number[];
    let hasBigNumbers: boolean;
    let usesBigint = false;
    if (normalizeDimensions) {
      hasBigNumbers = normalizeDimensions(size);
    } else {
      hasBigNumbers = size.some(isBigNumber);
      usesBigint = !hasBigNumbers && size.some(isBigInt);
      dims = size.map((value) =>
        typeof value === 'bigint'
          ? dimensionNumber(value)
          : isBigNumber(value)
            ? (value as BigNumber).toNumber()
            : (value as number)
      );
    }
    const dflt = usesBigint
      ? BigInt(defaultValue)
      : hasBigNumbers
        ? new BigNumber(defaultValue)
        : defaultValue;
    dims.forEach(function (value) {
      if (!Number.isInteger(value) || value < 0) {
        throw new Error(`Parameters in function ${name} must be positive integers`);
      }
    });
    if (format !== 'sparse') assertAllocSize(name, dims);

    if (format) {
      // return a matrix
      const m = usesBigint && format === 'sparse' ? matrix(format, 'bigint') : matrix(format);
      return dims.length > 0 ? m.resize(dims, dflt) : m;
    }
    return dims.length > 0 ? (resize([], dims, dflt) as unknown[]) : [];
  }
}
