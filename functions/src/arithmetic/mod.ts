import type { BigNumber } from '@danielsimonjr/mathts-core';
import { factory } from '../utils/factory.js';
import { isInteger } from '@danielsimonjr/mathts-core/internal';
import { createFloor } from './floor.js';
import { flooredModSnappedBigNumber } from '../utils/bignumber/floored-mod.js';
import { modWithFloor } from './mod-with-floor.js';
import { createMatAlgo02xDS0 } from '../type/matrix/utils/matAlgo02xDS0.js';
import { createMatAlgo03xDSf } from '../type/matrix/utils/matAlgo03xDSf.js';
import { createMatAlgo05xSfSf } from '../type/matrix/utils/matAlgo05xSfSf.js';
import { createMatAlgo11xS0s } from '../type/matrix/utils/matAlgo11xS0s.js';
import { createMatAlgo12xSfs } from '../type/matrix/utils/matAlgo12xSfs.js';
import { createMatrixAlgorithmSuite } from '../type/matrix/utils/matrixAlgorithmSuite.js';
import type { TypedFunction } from '../core/function/typed.js';
import type { AlgorithmFunction } from '../type/matrix/types.js';
import type { ConfigOptions } from '../shared/config.js';

// Type definitions for mod
interface FractionType {
  equals(value: number): boolean;
  sub(value: FractionType): FractionType;
  mul(value: FractionType): FractionType;
  div(value: FractionType): FractionType;
}

interface ModDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  round: TypedFunction;
  matrix: TypedFunction;

  zeros: TypedFunction;
  DenseMatrix: unknown;

  isZero: TypedFunction;
}

const name = 'mod';
const dependencies = ['typed', 'config', 'round', 'matrix', 'isZero', 'zeros', 'DenseMatrix'];

export const createMod = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, config, round, matrix, zeros, DenseMatrix, isZero }: ModDependencies) => {
    const floor = createFloor({
      typed,
      config,
      round,
      matrix,
      isZero,
      zeros,
      DenseMatrix,
    } as never) as TypedFunction;
    const matAlgo02xDS0 = createMatAlgo02xDS0({ typed });
    const matAlgo03xDSf = createMatAlgo03xDSf({ typed });
    const matAlgo05xSfSf = createMatAlgo05xSfSf({ typed });
    const matAlgo11xS0s = createMatAlgo11xS0s({ typed });
    const matAlgo12xSfs = createMatAlgo12xSfs({ typed, DenseMatrix });
    const matrixAlgorithmSuite = createMatrixAlgorithmSuite({
      typed,
      matrix,
    });

    /**
     * Calculates the modulus, the remainder of an integer division.
     *
     * For matrices, the function is evaluated element wise.
     *
     * The modulus is defined as:
     *
     *     x - y * floor(x / y)
     *
     * See https://en.wikipedia.org/wiki/Modulo_operation.
     *
     * Syntax:
     *
     *    math.mod(x, y)
     *
     * Examples:
     *
     *    math.mod(8, 3)                // returns 2
     *    math.mod(11, 2)               // returns 1
     *
     *    function isOdd(x) {
     *      return math.mod(x, 2) != 0
     *    }
     *
     *    isOdd(2)                      // returns false
     *    isOdd(3)                      // returns true
     *
     * See also:
     *
     *    divide
     *
     * @param  {number | BigNumber | bigint | Fraction | Array | Matrix} x Dividend
     * @param  {number | BigNumber | bigint | Fraction | Array | Matrix} y Divisor
     * @return {number | BigNumber | bigint | Fraction | Array | Matrix} Returns the remainder of `x` divided by `y`.
     */
    return typed(
      name,
      {
        'number, number': _modNumber,

        'BigNumber, BigNumber': (x: BigNumber, y: BigNumber): BigNumber =>
          flooredModSnappedBigNumber(x, y, (q) => floor(q) as BigNumber),

        'bigint, bigint': _modBigint,

        'number, bigint': function (n: number, b: bigint): bigint | number {
          // prefer bigint when number is an integer
          if (isInteger(n)) return _modBigint(BigInt(n), b);
          return _modNumber(n, Number(b));
        },

        'bigint, number': function (b: bigint, n: number): bigint | number {
          if (isInteger(n)) return _modBigint(b, BigInt(n));
          return _modNumber(Number(b), n);
        },

        'Fraction, Fraction': function (x: FractionType, y: FractionType): FractionType {
          return y.equals(0) ? x : x.sub(y.mul(floor(x.div(y)) as FractionType));
        },
      },
      matrixAlgorithmSuite({
        SS: matAlgo05xSfSf as unknown as AlgorithmFunction,
        DS: matAlgo03xDSf as unknown as AlgorithmFunction,
        SD: matAlgo02xDS0 as unknown as AlgorithmFunction,
        Ss: matAlgo11xS0s as unknown as AlgorithmFunction,
        sS: matAlgo12xSfs as unknown as AlgorithmFunction,
      })
    );

    /**
     * Calculate the modulus of two numbers. The kernel is the one of the typed `mod`
     * (`modWithFloor`): exact for two integers, else `x - y * floor(x / y)` with the floor of this
     * factory, which snaps to the nearest integer within the configured tolerance.
     * @param {number} x
     * @param {number} y
     * @returns {number} res
     * @private
     */
    function _modNumber(x: number, y: number): number {
      return modWithFloor(x, y, (v) => floor(v) as number);
    }

    function _modBigint(x: bigint, y: bigint): bigint {
      if (y === 0n) {
        return x;
      }
      const m = x % y;
      // Ensure result m is always in desired range: 0 <= m < y for y positive,
      // y < m <= 0 for y negative (#3710)
      return m !== 0n && m < 0n !== y < 0n ? m + y : m;
    }
  }
);
