import { factory, type ConfigOptions } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import type { NumericScalar as MathNumericType } from '@danielsimonjr/mathts-core';

// Type definitions for intersect
interface Matrix {
  valueOf(): MathNumericType[] | MathNumericType[][];
  create(data: unknown, datatype?: string): Matrix;
  datatype(): string;
}

interface IntersectDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  matrix?: (data: MathNumericType[] | MathNumericType[][]) => Matrix;
  abs: (x: MathNumericType) => MathNumericType;
  add: (
    a: MathNumericType | MathNumericType[],
    b: MathNumericType | MathNumericType[]
  ) => MathNumericType | MathNumericType[];
  addScalar: (a: MathNumericType, b: MathNumericType) => MathNumericType;
  multiply: (
    a: MathNumericType | MathNumericType[],
    b: MathNumericType | MathNumericType[]
  ) => MathNumericType | MathNumericType[];
  multiplyScalar: (a: MathNumericType, b: MathNumericType) => MathNumericType;
  divideScalar: (a: MathNumericType, b: MathNumericType) => MathNumericType;
  subtract: (
    a: MathNumericType | MathNumericType[],
    b: MathNumericType | MathNumericType[]
  ) => MathNumericType | MathNumericType[];
  smaller: (a: MathNumericType, b: number) => boolean;
  equalScalar: (a: MathNumericType, b: MathNumericType) => boolean;
  flatten: (arr: MathNumericType[][]) => MathNumericType[];
  isZero: (x: MathNumericType) => boolean;
  isNumeric: (x: unknown) => boolean;
}

/** An operation of the calling instance, typed by that instance's own scalar types. */
type InstanceOperation = (...args: never[]) => unknown;

/**
 * Create the mathjs 15.3.0 intersection kernel of two 2D lines (#2844).
 *
 * The lines are `p1a`-`p1b` and `p2a`-`p2b`. The kernel returns the crossing point, or `null`
 * when the lines are parallel: the determinant is zero, or its absolute value is below the
 * `relTol` passed at the call. The crossing point is computed one coordinate at a time with the
 * scalar operations, as mathjs does for every scalar type, including Fraction and bigint.
 * `@danielsimonjr/mathts-compat` builds its mathjs `intersect` on this kernel.
 *
 * The native `intersect` keeps its own `_intersect2d`, which ends with the vector
 * `add(multiply(d1, t), o1)`. That form throws for Fraction and bigint operands, where mathjs
 * returns the point, so the two kernels stay separate.
 *
 * @typeParam Scalar - The scalar type of the points of the calling instance.
 * @param subtract - Subtracts two points, giving their direction, or two scalars.
 * @param multiplyScalar - Multiplies two scalars.
 * @param divideScalar - Divides two scalars.
 * @param addScalar - Adds two scalars.
 * @param abs - The absolute value of a scalar.
 * @param smaller - Whether a scalar is smaller than a limit, with the instance tolerances.
 * @param isZero - Whether a scalar is zero.
 * @returns The kernel `(p1a, p1b, p2a, p2b, relTol)`.
 */
export function createIntersection2d<Scalar>(
  subtract: InstanceOperation,
  multiplyScalar: InstanceOperation,
  divideScalar: InstanceOperation,
  addScalar: InstanceOperation,
  abs: InstanceOperation,
  smaller: InstanceOperation,
  isZero: InstanceOperation
) {
  const subtractPoints = subtract as (
    left: readonly Scalar[],
    right: readonly Scalar[]
  ) => readonly Scalar[];
  const subtractScalars = subtract as ScalarOperation<Scalar>;
  const multiply = multiplyScalar as ScalarOperation<Scalar>;
  const divide = divideScalar as ScalarOperation<Scalar>;
  const add = addScalar as ScalarOperation<Scalar>;
  const absolute = abs as (value: Scalar) => Scalar;
  const isSmaller = smaller as (value: Scalar, limit: number) => boolean;
  const zero = isZero as (value: Scalar) => boolean;
  return function intersect2d(
    p1a: readonly Scalar[],
    p1b: readonly Scalar[],
    p2a: readonly Scalar[],
    p2b: readonly Scalar[],
    relTol: number
  ): Scalar[] | null {
    const o1 = p1a;
    const o2 = p2a;
    const d1 = subtractPoints(o1, p1b);
    const d2 = subtractPoints(o2, p2b);
    const det = subtractScalars(multiply(d1[0], d2[1]), multiply(d2[0], d1[1]));
    if (zero(det)) return null;
    if (isSmaller(absolute(det), relTol)) {
      return null;
    }
    const d20o11 = multiply(d2[0], o1[1]);
    const d21o10 = multiply(d2[1], o1[0]);
    const d20o21 = multiply(d2[0], o2[1]);
    const d21o20 = multiply(d2[1], o2[0]);
    const t = divide(add(subtractScalars(subtractScalars(d20o11, d21o10), d20o21), d21o20), det);
    return [add(multiply(d1[0], t), o1[0]), add(multiply(d1[1], t), o1[1])];
  };
}

const name = 'intersect';
const dependencies = [
  'typed',
  'config',
  'abs',
  'add',
  'addScalar',
  'multiply',
  'multiplyScalar',
  'divideScalar',
  'subtract',
  'smaller',
  'equalScalar',
  'flatten',
  'isZero',
  'isNumeric',
];

type ScalarOperation<Scalar> = (left: Scalar, right: Scalar) => Scalar;

/** Create the native scalar kernels for intersection of 3D lines and planes. */
export function createIntersection3d<Scalar>(
  addScalar: ScalarOperation<Scalar>,
  subtract: ScalarOperation<Scalar>,
  multiplyScalar: ScalarOperation<Scalar>,
  divideScalar: ScalarOperation<Scalar>,
  equalScalar: (left: Scalar, right: Scalar) => boolean,
  isZero: (value: Scalar) => boolean,
  isParallelPlane?: (value: Scalar) => boolean
) {
  function coordinateProduct(
    a: readonly Scalar[],
    b: readonly Scalar[],
    c: readonly Scalar[],
    d: readonly Scalar[],
    axis: number
  ): Scalar {
    return multiplyScalar(subtract(a[axis], b[axis]), subtract(c[axis], d[axis]));
  }

  function dotDifferences(
    a: readonly Scalar[],
    b: readonly Scalar[],
    c: readonly Scalar[],
    d: readonly Scalar[]
  ): Scalar {
    const x = coordinateProduct(a, b, c, d, 0);
    const y = coordinateProduct(a, b, c, d, 1);
    const z = coordinateProduct(a, b, c, d, 2);
    return addScalar(addScalar(x, y), z);
  }

  function pointAt(start: readonly Scalar[], end: readonly Scalar[], t: Scalar): Scalar[] {
    const point: Scalar[] = [];
    for (let axis = 0; axis < 3; axis++) {
      point[axis] = addScalar(start[axis], multiplyScalar(t, subtract(end[axis], start[axis])));
    }
    return point;
  }

  function readPoint(point: readonly Scalar[]): Scalar[] {
    return [point[0], point[1], point[2]];
  }

  function intersectLines(
    firstStart: readonly Scalar[],
    firstEnd: readonly Scalar[],
    secondStart: readonly Scalar[],
    secondEnd: readonly Scalar[]
  ): Scalar[] | null {
    // Capture coordinates before arithmetic, preserving reads of caller-owned arrays.
    const a = readPoint(firstStart);
    const b = readPoint(firstEnd);
    const c = readPoint(secondStart);
    const d = readPoint(secondEnd);
    const d1343 = dotDifferences(a, c, d, c);
    const d4321 = dotDifferences(d, c, b, a);
    const d1321 = dotDifferences(a, c, b, a);
    const d4343 = dotDifferences(d, c, d, c);
    const d2121 = dotDifferences(b, a, b, a);
    const numerator = subtract(multiplyScalar(d1343, d4321), multiplyScalar(d1321, d4343));
    const denominator = subtract(multiplyScalar(d2121, d4343), multiplyScalar(d4321, d4321));
    if (isZero(denominator)) return null;
    const ta = divideScalar(numerator, denominator);
    const tb = divideScalar(addScalar(d1343, multiplyScalar(ta, d4321)), d4343);

    const pa = pointAt(a, b, ta);
    const pb = pointAt(c, d, tb);
    return equalScalar(pa[0], pb[0]) && equalScalar(pa[1], pb[1]) && equalScalar(pa[2], pb[2])
      ? pa
      : null;
  }

  function intersectLinePlane(
    start: readonly Scalar[],
    end: readonly Scalar[],
    plane: readonly Scalar[]
  ): Scalar[] | Scalar[][] | null {
    const a = readPoint(start);
    const b = readPoint(end);
    const x = plane[0];
    const y = plane[1];
    const z = plane[2];
    const c = plane[3];
    const x1x = multiplyScalar(a[0], x);
    const x2x = multiplyScalar(b[0], x);
    const y1y = multiplyScalar(a[1], y);
    const y2y = multiplyScalar(b[1], y);
    const z1z = multiplyScalar(a[2], z);
    const z2z = multiplyScalar(b[2], z);
    const numerator = subtract(subtract(subtract(c, x1x), y1y), z1z);
    const denominator = subtract(
      subtract(subtract(addScalar(addScalar(x2x, y2y), z2z), x1x), y1y),
      z1z
    );

    if (isParallelPlane?.(denominator)) return isParallelPlane(numerator) ? [a, b] : null;
    return pointAt(a, b, divideScalar(numerator, denominator));
  }

  return { intersectLines, intersectLinePlane };
}

function createIntersectFunction({
  typed,
  config,
  abs,
  add,
  addScalar,
  multiply,
  multiplyScalar,
  divideScalar,
  subtract,
  smaller,
  equalScalar,
  flatten,
  isZero,
  isNumeric,
  matrix,
}: IntersectDependencies) {
  const { intersectLines, intersectLinePlane } = createIntersection3d<MathNumericType>(
    addScalar,
    subtract as ScalarOperation<MathNumericType>,
    multiplyScalar,
    divideScalar,
    equalScalar,
    isZero,
    (value) => isZero(value) || smaller(abs(value), config.relTol)
  );

  /**
   * Calculates the point of intersection of two lines in two or three dimensions
   * and of a line and a plane in three dimensions. The inputs are in the form of
   * arrays or 1 dimensional matrices. The line intersection functions return null
   * if the lines do not meet.
   *
   * Note: Fill the plane coefficients as `x + y + z = c` and not as `x + y + z + c = 0`.
   *
   * Syntax:
   *
   *    math.intersect(endPoint1Line1, endPoint2Line1, endPoint1Line2, endPoint2Line2)
   *    math.intersect(endPoint1, endPoint2, planeCoefficients)
   *
   * Examples:
   *
   *    math.intersect([0, 0], [10, 10], [10, 0], [0, 10])              // Returns [5, 5]
   *    math.intersect([0, 0, 0], [10, 10, 0], [10, 0, 0], [0, 10, 0])  // Returns [5, 5, 0]
   *    math.intersect([1, 0, 1],  [4, -2, 2], [1, 1, 1, 6])            // Returns [7, -4, 3]
   *
   * @param  {Array | Matrix} w   Co-ordinates of first end-point of first line
   * @param  {Array | Matrix} x   Co-ordinates of second end-point of first line
   * @param  {Array | Matrix} y   Co-ordinates of first end-point of second line
   *                              OR Co-efficients of the plane's equation
   * @param  {Array | Matrix} z   Co-ordinates of second end-point of second line
   *                              OR undefined if the calculation is for line and plane
   * @return {Array}              Returns the point of intersection of lines/lines-planes
   */
  return typed('intersect', {
    'Array, Array, Array': _AAA,

    'Array, Array, Array, Array': _AAAA,

    'Matrix, Matrix, Matrix': function (x: Matrix, y: Matrix, plane: Matrix): Matrix | null {
      const arr = _AAA(
        x.valueOf() as MathNumericType[],
        y.valueOf() as MathNumericType[],
        plane.valueOf() as MathNumericType[]
      );
      return arr === null ? null : matrix ? matrix(arr) : x.create(arr, x.datatype());
    },

    'Matrix, Matrix, Matrix, Matrix': function (
      w: Matrix,
      x: Matrix,
      y: Matrix,
      z: Matrix
    ): Matrix | null {
      const arr = _AAAA(
        w.valueOf() as MathNumericType[],
        x.valueOf() as MathNumericType[],
        y.valueOf() as MathNumericType[],
        z.valueOf() as MathNumericType[]
      );
      return arr === null ? null : matrix ? matrix(arr) : w.create(arr, w.datatype());
    },
  });

  function _AAA(
    x: MathNumericType[],
    y: MathNumericType[],
    plane: MathNumericType[]
  ): MathNumericType[] | MathNumericType[][] | null {
    x = _coerceArr(x);
    y = _coerceArr(y);
    plane = _coerceArr(plane);

    if (!isPoint(x, 3)) {
      throw new TypeError('Array with 3 numbers or BigNumbers expected for first argument');
    }
    if (!isPoint(y, 3)) {
      throw new TypeError('Array with 3 numbers or BigNumbers expected for second argument');
    }
    if (!isPoint(plane, 4)) {
      throw new TypeError('Array with 4 numbers expected as third argument');
    }

    return intersectLinePlane(x, y, plane);
  }

  function _AAAA(
    w: MathNumericType[],
    x: MathNumericType[],
    y: MathNumericType[],
    z: MathNumericType[]
  ): MathNumericType[] | null {
    w = _coerceArr(w);
    x = _coerceArr(x);
    y = _coerceArr(y);
    z = _coerceArr(z);

    if (w.length === 2) {
      if (!isPoint(w, 2)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for first argument');
      }
      if (!isPoint(x, 2)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for second argument');
      }
      if (!isPoint(y, 2)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for third argument');
      }
      if (!isPoint(z, 2)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for fourth argument');
      }

      return _intersect2d(w, x, y, z);
    } else if (w.length === 3) {
      if (!isPoint(w, 3)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for first argument');
      }
      if (!isPoint(x, 3)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for second argument');
      }
      if (!isPoint(y, 3)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for third argument');
      }
      if (!isPoint(z, 3)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for fourth argument');
      }

      return intersectLines(w, x, y, z);
    } else {
      throw new TypeError('Arrays with two or thee dimensional points expected');
    }
  }

  /** Coerce row and column 2-dim arrays to 1-dim array */
  function _coerceArr(arr: MathNumericType[] | MathNumericType[][]): MathNumericType[] {
    // row matrix
    if (arr.length === 1 && Array.isArray(arr[0])) return arr[0] as MathNumericType[];

    // column matrix
    if (arr.length > 1 && Array.isArray(arr[0])) {
      if ((arr as MathNumericType[][]).every((el) => Array.isArray(el) && el.length === 1))
        return flatten(arr as MathNumericType[][]);
    }

    return arr as MathNumericType[];
  }

  function isPoint(coords: MathNumericType[], dimension: number): boolean {
    if (coords.length !== dimension) return false;
    for (let axis = 0; axis < dimension; axis++) {
      if (!isNumeric(coords[axis])) return false;
    }
    return true;
  }

  function _intersect2d(
    p1a: MathNumericType[],
    p1b: MathNumericType[],
    p2a: MathNumericType[],
    p2b: MathNumericType[]
  ): MathNumericType[] | null {
    const o1 = p1a;
    const o2 = p2a;
    const d1 = subtract(o1, p1b) as MathNumericType[];
    const d2 = subtract(o2, p2b) as MathNumericType[];
    const det = subtract(
      multiplyScalar(d1[0], d2[1]),
      multiplyScalar(d2[0], d1[1])
    ) as MathNumericType;
    if (isZero(det)) return null;
    if (smaller(abs(det), config.relTol)) {
      return null;
    }
    const d20o11 = multiplyScalar(d2[0], o1[1]);
    const d21o10 = multiplyScalar(d2[1], o1[0]);
    const d20o21 = multiplyScalar(d2[0], o2[1]);
    const d21o20 = multiplyScalar(d2[1], o2[0]);
    const t = divideScalar(
      addScalar(
        subtract(subtract(d20o11, d21o10) as MathNumericType, d20o21) as MathNumericType,
        d21o20
      ),
      det
    );
    return add(multiply(d1, t), o1) as MathNumericType[];
  }
}

export const createIntersect = /* #__PURE__ */ factory(name, dependencies, createIntersectFunction);
export const createSelectedIntersect = /* #__PURE__ */ factory(
  name,
  [...dependencies, 'matrix'],
  createIntersectFunction
);
