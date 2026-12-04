import { hypotList } from '../utils/hypot-list.js';
import { bigHypot, pNormSumInRange } from '../utils/bignumber-hypot.js';
import { BigNumber as CoreBigNumber } from '@danielsimonjr/mathts-core';
import { isBigNumber } from '../utils/is.js';
import { factory } from '../utils/factory.js';
import { scaledDistance } from '@danielsimonjr/mathts-core';
import type { MathNumericType } from '../types.js';
import type { TypedFunction } from '../core/function/typed.js';

// Type definitions for distance
interface DistanceDependencies {
  typed: TypedFunction;
  addScalar: (a: MathNumericType, b: MathNumericType) => MathNumericType;
  subtractScalar: (a: MathNumericType, b: MathNumericType) => MathNumericType;
  multiplyScalar: (a: MathNumericType, b: MathNumericType) => MathNumericType;
  divideScalar: (a: MathNumericType, b: MathNumericType) => MathNumericType;
  deepEqual: (a: unknown, b: unknown) => boolean;
  sqrt: (x: MathNumericType) => MathNumericType;
  abs: (x: MathNumericType) => MathNumericType;
}

const name = 'distance';
const dependencies = [
  'typed',
  'addScalar',
  'subtractScalar',
  'divideScalar',
  'multiplyScalar',
  'deepEqual',
  'sqrt',
  'abs',
];

type ScalarOperation<T> = (left: T, right: T) => T;

/** Use the same ordered arithmetic for distance from a point to a 2D line. */
export function pointLineDistance2d<T>(
  x: T,
  y: T,
  a: T,
  b: T,
  c: T,
  add: ScalarOperation<T>,
  multiply: ScalarOperation<T>,
  divide: ScalarOperation<T>,
  sqrt: (value: T) => T,
  abs: (value: T) => T
): [distance: T, coefficientSquares: T] {
  const numerator = abs(add(add(multiply(a, x), multiply(b, y)), c));
  const squares = add(multiply(a, a), multiply(b, b));
  return [divide(numerator, sqrt(squares)), squares];
}

/** Squared norm of the cross product between a line direction and point displacement. */
export function pointLineCrossNormSquared<T>(
  x: T,
  y: T,
  z: T,
  x0: T,
  y0: T,
  z0: T,
  a: T,
  b: T,
  c: T,
  add: ScalarOperation<T>,
  subtract: ScalarOperation<T>,
  multiply: ScalarOperation<T>
): T {
  const crossX = subtract(multiply(subtract(y0, y), c), multiply(subtract(z0, z), b));
  const crossY = subtract(multiply(subtract(z0, z), a), multiply(subtract(x0, x), c));
  const crossZ = subtract(multiply(subtract(x0, x), b), multiply(subtract(y0, y), a));
  return add(add(multiply(crossX, crossX), multiply(crossY, crossY)), multiply(crossZ, crossZ));
}

/** Evaluate the ordered square-and-sum distance for scalar types. */
export function orderedEuclideanDistance<T>(
  x: readonly T[],
  y: readonly T[],
  add: ScalarOperation<T | number>,
  subtract: ScalarOperation<T>,
  multiply: ScalarOperation<T>,
  sqrt: (value: T | number) => T | number,
  size = x.length
): T | number {
  let result: T | number = 0;
  for (let i = 0; i < size; i++) {
    const diff = subtract(x[i], y[i]);
    result = add(multiply(diff, diff), result);
  }
  return sqrt(result);
}

export const createDistance = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    addScalar,
    subtractScalar,
    multiplyScalar,
    divideScalar,
    deepEqual,
    sqrt,
    abs,
  }: DistanceDependencies) => {
    /**
     * Calculates:
     *    The eucledian distance between two points in N-dimensional spaces.
     *    Distance between point and a line in 2 and 3 dimensional spaces.
     *    Pairwise distance between a set of 2D or 3D points
     * NOTE:
     *    When substituting coefficients of a line(a, b and c), use ax + by + c = 0 instead of ax + by = c
     *    For parametric equation of a 3D line, x0, y0, z0, a, b, c are from: (x−x0, y−y0, z−z0) = t(a, b, c)
     *
     * Syntax:
     *
     *    math.distance([x1,y1], [x2,y2])
     *    math.distance({pointOneX, pointOneY}, {pointTwoX, pointTwoY})
     *    math.distance([x1,y1,z1], [x2,y2,z2])
     *    math.distance({pointOneX, pointOneY, pointOneZ}, {pointTwoX, pointTwoY, pointTwoZ})
     *    math.distance([x1,y1,z1,a1], [x2,y2,z2,a2])
     *    math.distance([[x1,y1], [x2,y2], [x3,y3]])
     *    math.distance([[x1,y1,z1], [x2,y2,z2], [x3,y3,z3]])
     *    math.distance([pointX,pointY], [a,b,c])
     *    math.distance([pointX,pointY], [lineOnePtX,lineOnePtY], [lineTwoPtX,lineTwoPtY])
     *    math.distance({pointX, pointY}, {lineOnePtX, lineOnePtY}, {lineTwoPtX, lineTwoPtY})
     *    math.distance([pointX,pointY,pointZ], [x0, y0, z0, a, b, c])
     *    math.distance({pointX, pointY, pointZ}, {x0, y0, z0, a, b, c})
     *
     * Examples:
     *    math.distance([0,0], [4,4])                     // Returns 5.656854249492381
     *    math.distance(
     *     {pointOneX: 0, pointOneY: 0},
     *     {pointTwoX: 10, pointTwoY: 10})                // Returns 14.142135623730951
     *    math.distance([1, 0, 1], [4, -2, 2])            // Returns 3.7416573867739413
     *    math.distance(
     *     {pointOneX: 4, pointOneY: 5, pointOneZ: 8},
     *     {pointTwoX: 2, pointTwoY: 7, pointTwoZ: 9})    // Returns 3
     *    math.distance([1, 0, 1, 0], [0, -1, 0, -1])     // Returns 2
     *    math.distance([[1, 2], [1, 2], [1, 3]])         // Returns [0, 1, 1]
     *    math.distance([[1,2,4], [1,2,6], [8,1,3]])      // Returns [2, 7.14142842854285, 7.681145747868608]
     *    math.distance([10, 10], [8, 1, 3])              // Returns 11.535230316796387
     *    math.distance([0, 0], [3, 0], [0, 4])        // Returns 2.4
     *    math.distance(
     *     {pointX: 0, pointY: 0},
     *     {lineOnePtX: 3, lineOnePtY: 0},
     *     {lineTwoPtX: 0, lineTwoPtY: 4})                // Returns 2.4
     *    math.distance([2, 3, 1], [1, 1, 2, 5, 0, 1])    // Returns 2.3204774044612857
     *    math.distance(
     *     {pointX: 2, pointY: 3, pointZ: 1},
     *     {x0: 1, y0: 1, z0: 2, a: 5, b: 0, c: 1})       // Returns 2.3204774044612857
     *
     * @param {Array | Matrix | Object} x    Co-ordinates of first point
     * @param {Array | Matrix | Object} y    Co-ordinates of second point
     * @return {Number | BigNumber} Returns the distance from two/three points
     */
    return typed(name, {
      'Array, Array, Array': function (
        x: MathNumericType[],
        y: MathNumericType[],
        z: MathNumericType[]
      ): MathNumericType {
        // Point to Line 2D (x=Point, y=LinePoint1, z=LinePoint2)
        if (x.length === 2 && y.length === 2 && z.length === 2) {
          if (!hasNumericCoordinates(x, 2)) {
            throw new TypeError('Array with 2 numbers or BigNumbers expected for first argument');
          }
          if (!hasNumericCoordinates(y, 2)) {
            throw new TypeError('Array with 2 numbers or BigNumbers expected for second argument');
          }
          if (!hasNumericCoordinates(z, 2)) {
            throw new TypeError('Array with 2 numbers or BigNumbers expected for third argument');
          }
          if (deepEqual(y, z)) {
            throw new TypeError('LinePoint1 should not be same with LinePoint2');
          }
          const xCoeff = subtractScalar(z[1], y[1]);
          const yCoeff = subtractScalar(y[0], z[0]);
          const constant = subtractScalar(multiplyScalar(z[0], y[1]), multiplyScalar(y[0], z[1]));

          return _distancePointLine2D(x[0], x[1], xCoeff, yCoeff, constant);
        } else {
          throw new TypeError('Invalid Arguments: Try again');
        }
      },
      'Object, Object, Object': function (
        x: Record<string, MathNumericType>,
        y: Record<string, MathNumericType>,
        z: Record<string, MathNumericType>
      ): MathNumericType {
        if (
          Object.keys(x).length === 2 &&
          Object.keys(y).length === 2 &&
          Object.keys(z).length === 2
        ) {
          if (!hasNumericCoordinates(x, 2)) {
            throw new TypeError('Values of pointX and pointY should be numbers or BigNumbers');
          }
          if (!hasNumericCoordinates(y, 2)) {
            throw new TypeError(
              'Values of lineOnePtX and lineOnePtY should be numbers or BigNumbers'
            );
          }
          if (!hasNumericCoordinates(z, 2)) {
            throw new TypeError(
              'Values of lineTwoPtX and lineTwoPtY should be numbers or BigNumbers'
            );
          }
          if (deepEqual(_objectToArray(y), _objectToArray(z))) {
            throw new TypeError('LinePoint1 should not be same with LinePoint2');
          }
          if (
            'pointX' in x &&
            'pointY' in x &&
            'lineOnePtX' in y &&
            'lineOnePtY' in y &&
            'lineTwoPtX' in z &&
            'lineTwoPtY' in z
          ) {
            const xCoeff = subtractScalar(z.lineTwoPtY, y.lineOnePtY);
            const yCoeff = subtractScalar(y.lineOnePtX, z.lineTwoPtX);
            const constant = subtractScalar(
              multiplyScalar(z.lineTwoPtX, y.lineOnePtY),
              multiplyScalar(y.lineOnePtX, z.lineTwoPtY)
            );
            return _distancePointLine2D(x.pointX, x.pointY, xCoeff, yCoeff, constant);
          } else {
            throw new TypeError('Key names do not match');
          }
        } else {
          throw new TypeError('Invalid Arguments: Try again');
        }
      },
      'Array, Array': function (x: MathNumericType[], y: MathNumericType[]): MathNumericType {
        // Point to Line 2D (x=[pointX, pointY], y=[x-coeff, y-coeff, const])
        if (x.length === 2 && y.length === 3) {
          if (!hasNumericCoordinates(x, 2)) {
            throw new TypeError('Array with 2 numbers or BigNumbers expected for first argument');
          }
          if (!hasNumericCoordinates(y, 3)) {
            throw new TypeError('Array with 3 numbers or BigNumbers expected for second argument');
          }

          return _distancePointLine2D(x[0], x[1], y[0], y[1], y[2]);
        } else if (x.length === 3 && y.length === 6) {
          // Point to Line 3D
          if (!hasNumericCoordinates(x, 3)) {
            throw new TypeError('Array with 3 numbers or BigNumbers expected for first argument');
          }
          if (!hasNumericCoordinates(y, 6)) {
            throw new TypeError('Array with 6 numbers or BigNumbers expected for second argument');
          }

          return _distancePointLine3D(x[0], x[1], x[2], y[0], y[1], y[2], y[3], y[4], y[5]);
        } else if (x.length === y.length && x.length > 0) {
          // Point to Point N-dimensions
          if (!_containsOnlyNumbers(x)) {
            throw new TypeError('All values of an array should be numbers or BigNumbers');
          }
          if (!_containsOnlyNumbers(y)) {
            throw new TypeError('All values of an array should be numbers or BigNumbers');
          }

          return _euclideanDistance(x, y);
        } else {
          throw new TypeError('Invalid Arguments: Try again');
        }
      },
      'Object, Object': function (
        x: Record<string, MathNumericType>,
        y: Record<string, MathNumericType>
      ): MathNumericType {
        if (Object.keys(x).length === 2 && Object.keys(y).length === 3) {
          if (!hasNumericCoordinates(x, 2)) {
            throw new TypeError('Values of pointX and pointY should be numbers or BigNumbers');
          }
          if (!hasNumericCoordinates(y, 3)) {
            throw new TypeError(
              'Values of xCoeffLine, yCoeffLine and constant should be numbers or BigNumbers'
            );
          }
          if (
            'pointX' in x &&
            'pointY' in x &&
            'xCoeffLine' in y &&
            'yCoeffLine' in y &&
            'constant' in y
          ) {
            return _distancePointLine2D(x.pointX, x.pointY, y.xCoeffLine, y.yCoeffLine, y.constant);
          } else {
            throw new TypeError('Key names do not match');
          }
        } else if (Object.keys(x).length === 3 && Object.keys(y).length === 6) {
          // Point to Line 3D
          if (!hasNumericCoordinates(x, 3)) {
            throw new TypeError(
              'Values of pointX, pointY and pointZ should be numbers or BigNumbers'
            );
          }
          if (!hasNumericCoordinates(y, 6)) {
            throw new TypeError('Values of x0, y0, z0, a, b and c should be numbers or BigNumbers');
          }
          if (
            'pointX' in x &&
            'pointY' in x &&
            'x0' in y &&
            'y0' in y &&
            'z0' in y &&
            'a' in y &&
            'b' in y &&
            'c' in y
          ) {
            return _distancePointLine3D(
              x.pointX,
              x.pointY,
              x.pointZ,
              y.x0,
              y.y0,
              y.z0,
              y.a,
              y.b,
              y.c
            );
          } else {
            throw new TypeError('Key names do not match');
          }
        } else if (Object.keys(x).length === 2 && Object.keys(y).length === 2) {
          // Point to Point 2D
          if (!hasNumericCoordinates(x, 2)) {
            throw new TypeError(
              'Values of pointOneX and pointOneY should be numbers or BigNumbers'
            );
          }
          if (!hasNumericCoordinates(y, 2)) {
            throw new TypeError(
              'Values of pointTwoX and pointTwoY should be numbers or BigNumbers'
            );
          }
          if ('pointOneX' in x && 'pointOneY' in x && 'pointTwoX' in y && 'pointTwoY' in y) {
            return _euclideanDistance([x.pointOneX, x.pointOneY], [y.pointTwoX, y.pointTwoY]);
          } else {
            throw new TypeError('Key names do not match');
          }
        } else if (Object.keys(x).length === 3 && Object.keys(y).length === 3) {
          // Point to Point 3D
          if (!hasNumericCoordinates(x, 3)) {
            throw new TypeError(
              'Values of pointOneX, pointOneY and pointOneZ should be numbers or BigNumbers'
            );
          }
          if (!hasNumericCoordinates(y, 3)) {
            throw new TypeError(
              'Values of pointTwoX, pointTwoY and pointTwoZ should be numbers or BigNumbers'
            );
          }
          if (
            'pointOneX' in x &&
            'pointOneY' in x &&
            'pointOneZ' in x &&
            'pointTwoX' in y &&
            'pointTwoY' in y &&
            'pointTwoZ' in y
          ) {
            return _euclideanDistance(
              [x.pointOneX, x.pointOneY, x.pointOneZ],
              [y.pointTwoX, y.pointTwoY, y.pointTwoZ]
            );
          } else {
            throw new TypeError('Key names do not match');
          }
        } else {
          throw new TypeError('Invalid Arguments: Try again');
        }
      },
      Array: function (arr: MathNumericType[][]): MathNumericType[] {
        if (!_pairwise(arr)) {
          throw new TypeError('Incorrect array format entered for pairwise distance calculation');
        }

        return mapPairwiseDistances(arr, _euclideanDistance);
      },
    });

    function _isNumber(a: unknown): boolean {
      // distance supports numbers and bignumbers
      return typeof a === 'number' || isBigNumber(a);
    }

    function hasNumericCoordinates(
      value: MathNumericType[] | Record<string, MathNumericType>,
      dimension: number
    ): boolean {
      const coordinates = Array.isArray(value) ? value : _objectToArray(value);
      for (let axis = 0; axis < dimension; axis++) {
        if (!_isNumber(coordinates[axis])) return false;
      }
      return true;
    }

    function _containsOnlyNumbers(a: MathNumericType[] | Record<string, MathNumericType>): boolean {
      // checks if the number of arguments are correct in count and are valid (should be numbers)
      if (!Array.isArray(a)) {
        a = _objectToArray(a as Record<string, MathNumericType>);
      }
      return a.every(_isNumber);
    }

    function _objectToArray(o: Record<string, MathNumericType>): MathNumericType[] {
      const keys = Object.keys(o);
      const a: MathNumericType[] = [];
      for (let i = 0; i < keys.length; i++) {
        a.push(o[keys[i]]);
      }
      return a;
    }

    function _pairwise(points: MathNumericType[][]): boolean {
      const dimension = points[0].length;
      return (
        (dimension === 2 || dimension === 3) &&
        hasNumericCoordinates(points[0], dimension) &&
        !points.some(
          (point) => point.length !== dimension || !hasNumericCoordinates(point, dimension)
        )
      );
    }

    function _distancePointLine2D(
      x: MathNumericType,
      y: MathNumericType,
      a: MathNumericType,
      b: MathNumericType,
      c: MathNumericType
    ): MathNumericType {
      const [plain, squares] = pointLineDistance2d(
        x,
        y,
        a,
        b,
        c,
        addScalar,
        multiplyScalar,
        divideScalar,
        sqrt,
        abs
      );
      if (!_overflowed(plain, [x, y, a, b, c]) && !_lostDigits(squares)) return plain;
      // Scale coefficients first when a product or a square overflows or becomes subnormal.
      const scale = _hypot([a, b]);
      if (_isZero(scale)) return plain;
      return abs(
        addScalar(
          addScalar(
            multiplyScalar(divideScalar(a, scale), x),
            multiplyScalar(divideScalar(b, scale), y)
          ),
          divideScalar(c, scale)
        )
      );
    }

    /** True when `r` is NaN or infinite and every input is finite. */
    function _overflowed(r: MathNumericType, inputs: MathNumericType[]): boolean {
      const finite = (v: MathNumericType): boolean | undefined =>
        typeof v === 'number'
          ? Number.isFinite(v)
          : v instanceof CoreBigNumber
            ? v.isFinite()
            : undefined;
      return finite(r) === false && inputs.every((v) => finite(v) === true);
    }

    /** True when a sum of squares of numbers is above 0 and too small to keep its digits. */
    function _lostDigits(sumOfSquares: MathNumericType): boolean {
      return typeof sumOfSquares === 'number' && sumOfSquares > 0 && !pNormSumInRange(sumOfSquares);
    }

    function _isZero(v: MathNumericType): boolean {
      return v instanceof CoreBigNumber ? v.isZero() : v === 0;
    }

    /** sqrt(sum(v^2)) of finite numbers and BigNumbers, scaled so a square cannot overflow. */
    function _hypot(vals: MathNumericType[]): MathNumericType {
      if (vals.some((v) => v instanceof CoreBigNumber)) {
        return bigHypot(vals as (number | CoreBigNumber)[]) as unknown as MathNumericType;
      }
      return hypotList(vals as number[]);
    }

    function _distancePointLine3D(
      x: MathNumericType,
      y: MathNumericType,
      z: MathNumericType,
      x0: MathNumericType,
      y0: MathNumericType,
      z0: MathNumericType,
      a: MathNumericType,
      b: MathNumericType,
      c: MathNumericType
    ): MathNumericType {
      const num2 = pointLineCrossNormSquared(
        x,
        y,
        z,
        x0,
        y0,
        z0,
        a,
        b,
        c,
        addScalar,
        subtractScalar,
        multiplyScalar
      );
      const den2 = addScalar(
        addScalar(multiplyScalar(a, a), multiplyScalar(b, b)),
        multiplyScalar(c, c)
      );
      const plain = divideScalar(sqrt(num2), sqrt(den2));
      const inRange =
        !_overflowed(plain, [x, y, z, x0, y0, z0, a, b, c]) &&
        !_lostDigits(num2) &&
        !_lostDigits(den2);
      if (inRange) return plain;
      // A product or a square overflowed, or the squares are subnormal (#1255): use the unit
      // direction (a, b, c) / |(a, b, c)|.
      const k = _hypot([a, b, c]);
      // A zero direction is not a line. The plain quotient (0 / 0) is kept.
      if (_isZero(k)) return plain;
      const [ua, ub, uc] = [divideScalar(a, k), divideScalar(b, k), divideScalar(c, k)];
      const [dx, dy, dz] = [subtractScalar(x0, x), subtractScalar(y0, y), subtractScalar(z0, z)];
      return _hypot([
        subtractScalar(multiplyScalar(dy, uc), multiplyScalar(dz, ub)),
        subtractScalar(multiplyScalar(dz, ua), multiplyScalar(dx, uc)),
        subtractScalar(multiplyScalar(dx, ub), multiplyScalar(dy, ua)),
      ]);
    }

    function _euclideanDistance(x: MathNumericType[], y: MathNumericType[]): MathNumericType {
      const vectorSize = x.length;

      // Plain-number fast path: BLAS dnrm2 scaling — pairwise-accurate and, unlike the
      // square-then-sum loop below (and the retired naive WASM kernel, which had the same bug),
      // does not overflow to Infinity near 1e154 or silently underflow to 0. This is the same
      // stable primitive the typed `distance` uses; the two now agree bit-for-bit on numbers.
      let allNumbers = true;
      for (let i = 0; i < vectorSize; i++) {
        if (typeof x[i] !== 'number' || typeof y[i] !== 'number') {
          allNumbers = false;
          break;
        }
      }
      if (allNumbers) return scaledDistance(x as number[], y as number[]);

      const diffs: MathNumericType[] = [];
      for (let i = 0; i < vectorSize; i++) diffs.push(subtractScalar(x[i], y[i]));
      // A BigNumber difference is scaled by a power of ten, so a square cannot overflow (#1255).
      if (
        diffs.some((d) => d instanceof CoreBigNumber) &&
        diffs.every((d) => typeof d === 'number' || d instanceof CoreBigNumber)
      ) {
        return bigHypot(diffs as (number | CoreBigNumber)[]) as unknown as MathNumericType;
      }
      return orderedEuclideanDistance(
        x,
        y,
        addScalar,
        subtractScalar,
        multiplyScalar,
        sqrt,
        vectorSize
      );
    }
  }
);

/**
 * Visits the upper triangle in condensed distance-matrix order.
 * The distance callback receives snapshots of the coordinates for that pair.
 */
export function mapPairwiseDistances<T, R>(points: T[][], distance: (a: T[], b: T[]) => R): R[] {
  const result: R[] = [];
  let pointA: T[] = [];
  let pointB: T[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (points[0].length === 2) {
        pointA = [points[i][0], points[i][1]];
        pointB = [points[j][0], points[j][1]];
      } else if (points[0].length === 3) {
        pointA = [points[i][0], points[i][1], points[i][2]];
        pointB = [points[j][0], points[j][1], points[j][2]];
      }
      result.push(distance(pointA, pointB));
    }
  }
  return result;
}
