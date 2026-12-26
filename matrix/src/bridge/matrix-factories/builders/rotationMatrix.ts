import { type Unit, factory, type ConfigOptions } from '@danielsimonjr/mathts-core/internal';
import {
  type Decimal as BigNumber,
  factoryIsBigNumber as isBigNumber,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';

import type { Complex } from '@danielsimonjr/mathts-core';

interface Matrix {
  get(index: number[]): number;
  size(): number[];
  storage(): string;
}

/** Rotation angle scalar */
type Scalar = number | BigNumber | Complex | Unit;
/** A scalar operation resolved from a typed-function */
type ScalarFn = (...args: unknown[]) => unknown;
/** Callable matrix factory dependency */
type MatrixFn = (data?: unknown, format?: string) => Matrix;
/** Constructor for a BigNumber-like value */
type BigNumberCtor = new (value: number | string) => BigNumber;
/** Constructor for a matrix storage class */
type MatrixCtor = new (data: unknown) => Matrix;

const name = 'rotationMatrix';
const dependencies = [
  'typed',
  'config',
  'multiplyScalar',
  'addScalar',
  'unaryMinus',
  'norm',
  'matrix',
  'BigNumber',
  'DenseMatrix',
  'SparseMatrix',
  'cos',
  'sin',
];

export const createRotationMatrix = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    config,
    multiplyScalar,
    addScalar,
    unaryMinus,
    norm,
    BigNumber,
    matrix,
    DenseMatrix,
    SparseMatrix,
    cos,
    sin,
  }: {
    typed: TypedFunction;
    config: ConfigOptions;
    multiplyScalar: ScalarFn;
    addScalar: ScalarFn;
    unaryMinus: ScalarFn;
    norm: (v: unknown) => number;
    BigNumber: BigNumberCtor;
    matrix: MatrixFn;
    DenseMatrix: MatrixCtor;
    SparseMatrix: MatrixCtor;
    cos: ScalarFn;
    sin: ScalarFn;
  }): TypedFunction => {
    /**
     * Create a 2-dimensional counter-clockwise rotation matrix (2x2) for a given angle (expressed in radians).
     * Create a 2-dimensional counter-clockwise rotation matrix (3x3) by a given angle (expressed in radians) around a given axis (1x3).
     *
     * Syntax:
     *
     *    math.rotationMatrix(theta)
     *    math.rotationMatrix(theta, format)
     *    math.rotationMatrix(theta, [v])
     *    math.rotationMatrix(theta, [v], format)
     *
     * Examples:
     *
     *    math.rotationMatrix(math.pi / 2)                      // returns [[0, -1], [1, 0]]
     *    math.rotationMatrix(math.bignumber(1))                // returns [[bignumber(cos(1)), bignumber(-sin(1))], [bignumber(sin(1)), bignumber(cos(1))]]
     *    math.rotationMatrix(math.complex(1 + i))              // returns [[cos(1 + i), -sin(1 + i)], [sin(1 + i), cos(1 + i)]]
     *    math.rotationMatrix(math.unit('1rad'))                // returns [[cos(1), -sin(1)], [sin(1), cos(1)]]
     *
     *    math.rotationMatrix(math.pi / 2, [0, 1, 0])           // returns [[0, 0, 1], [0, 1, 0], [-1, 0, 0]]
     *    math.rotationMatrix(math.pi / 2, matrix([0, 1, 0]))   // returns matrix([[0, 0, 1], [0, 1, 0], [-1, 0, 0]])
     *
     *
     * See also:
     *
     *    matrix, cos, sin
     *
     *
     * @param {number | BigNumber | Complex | Unit} theta    Rotation angle
     * @param {Array | Matrix} [v]                           Rotation axis
     * @param {string} [format]                              Result Matrix storage format
     * @return {Array | Matrix}                              Rotation matrix
     */

    return typed(name, {
      '': function () {
        return config.matrix === 'Matrix' ? matrix([]) : [];
      },

      string: function (format: string) {
        return matrix(format);
      },

      'number | BigNumber | Complex | Unit': function (theta: number | BigNumber | Complex | Unit) {
        return _rotationMatrix2x2(theta, config.matrix === 'Matrix' ? 'dense' : undefined);
      },

      'number | BigNumber | Complex | Unit, string': function (
        theta: number | BigNumber | Complex | Unit,
        format: string
      ) {
        return _rotationMatrix2x2(theta, format);
      },

      'number | BigNumber | Complex | Unit, Array': function (
        theta: number | BigNumber | Complex | Unit,
        v: unknown[]
      ): unknown[] {
        const matrixV = matrix(v);
        _validateVector(matrixV);
        return _rotationMatrix3x3(theta, matrixV, undefined) as unknown[];
      },

      'number | BigNumber | Complex | Unit, Matrix': function (
        theta: number | BigNumber | Complex | Unit,
        v: Matrix
      ): Matrix {
        _validateVector(v);
        const storageType = v.storage() || (config.matrix === 'Matrix' ? 'dense' : undefined);
        return _rotationMatrix3x3(theta, v, storageType) as Matrix;
      },

      'number | BigNumber | Complex | Unit, Array, string': function (
        theta: number | BigNumber | Complex | Unit,
        v: unknown[],
        format: string
      ): unknown[] {
        const matrixV = matrix(v);
        _validateVector(matrixV);
        return _rotationMatrix3x3(theta, matrixV, format) as unknown[];
      },

      'number | BigNumber | Complex | Unit, Matrix, string': function (
        theta: number | BigNumber | Complex | Unit,
        v: Matrix,
        format: string
      ): Matrix {
        _validateVector(v);
        return _rotationMatrix3x3(theta, v, format) as Matrix;
      },
    });

    /**
     * Returns 2x2 matrix of 2D rotation of angle theta
     *
     * @param {number | BigNumber | Complex | Unit} theta  The rotation angle
     * @param {string} format                              The result Matrix storage format
     * @returns {Matrix}
     * @private
     */
    function _rotationMatrix2x2(theta: Scalar, format?: string): unknown {
      const Big = isBigNumber(theta);

      const minusOne = Big ? new BigNumber(-1) : -1;
      const cosTheta = cos(theta);
      const sinTheta = sin(theta);
      const data = [
        [cosTheta, multiplyScalar(minusOne, sinTheta)],
        [sinTheta, cosTheta],
      ];

      return _convertToFormat(data, format);
    }

    function _validateVector(v: Matrix): void {
      const size = v.size();
      if (size.length < 1 || size[0] !== 3) {
        throw new RangeError('Vector must be of dimensions 1x3');
      }
    }

    function _mul(array: unknown[]): unknown {
      return array.reduce((p: unknown, curr: unknown) => multiplyScalar(p, curr));
    }

    function _convertToFormat(data: unknown, format?: string): unknown {
      if (format) {
        if (format === 'sparse') {
          return new SparseMatrix(data);
        }
        if (format === 'dense') {
          return new DenseMatrix(data);
        }
        throw new TypeError(`Unknown matrix type "${format}"`);
      }
      return data;
    }

    /**
     * Returns a 3x3 matrix of rotation of angle theta around vector v
     *
     * @param {number | BigNumber | Complex | Unit} theta The rotation angle
     * @param {Matrix} v                                  The rotation axis vector
     * @param {string} format                             The storage format of the resulting matrix
     * @returns {Matrix}
     * @private
     */
    function _rotationMatrix3x3(theta: Scalar, v: Matrix, format?: string): unknown {
      const normV = norm(v);
      if (normV === 0) {
        throw new RangeError('Rotation around zero vector');
      }

      const Big = isBigNumber(theta) ? BigNumber : null;

      const one = Big ? new Big(1) : 1;
      const minusOne = Big ? new Big(-1) : -1;
      const vx = Big ? new Big(v.get([0]) / normV) : v.get([0]) / normV;
      const vy = Big ? new Big(v.get([1]) / normV) : v.get([1]) / normV;
      const vz = Big ? new Big(v.get([2]) / normV) : v.get([2]) / normV;
      const c = cos(theta);
      const oneMinusC = addScalar(one, unaryMinus(c));
      const s = sin(theta);

      const r11 = addScalar(c, _mul([vx, vx, oneMinusC]));
      const r12 = addScalar(_mul([vx, vy, oneMinusC]), _mul([minusOne, vz, s]));
      const r13 = addScalar(_mul([vx, vz, oneMinusC]), _mul([vy, s]));

      const r21 = addScalar(_mul([vx, vy, oneMinusC]), _mul([vz, s]));
      const r22 = addScalar(c, _mul([vy, vy, oneMinusC]));
      const r23 = addScalar(_mul([vy, vz, oneMinusC]), _mul([minusOne, vx, s]));

      const r31 = addScalar(_mul([vx, vz, oneMinusC]), _mul([minusOne, vy, s]));
      const r32 = addScalar(_mul([vy, vz, oneMinusC]), _mul([vx, s]));
      const r33 = addScalar(c, _mul([vz, vz, oneMinusC]));

      const data = [
        [r11, r12, r13],
        [r21, r22, r23],
        [r31, r32, r33],
      ];

      return _convertToFormat(data, format);
    }
  }
);
