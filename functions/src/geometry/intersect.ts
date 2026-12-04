import { factory } from '../utils/factory.js';
import type { MathNumericType } from '../types.js';
import type { TypedFunction } from '../core/function/typed.js';
import type { ConfigOptions } from '../core/config.js';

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

type LineIntersectionOperations<Scalar> = {
  addScalar: (left: Scalar, right: Scalar) => Scalar;
  subtract: (left: Scalar, right: Scalar) => Scalar;
  multiplyScalar: (left: Scalar, right: Scalar) => Scalar;
  divideScalar: (left: Scalar, right: Scalar) => Scalar;
  equalScalar: (left: Scalar, right: Scalar) => boolean;
  isZero: (value: Scalar) => boolean;
};

/** Create the native scalar kernel for the intersection of two infinite lines in 3D. */
export function createLineIntersection3d<Scalar>({
  addScalar,
  subtract,
  multiplyScalar,
  divideScalar,
  equalScalar,
  isZero,
}: LineIntersectionOperations<Scalar>) {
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
    return [0, 1, 2].map((axis) =>
      addScalar(start[axis], multiplyScalar(t, subtract(end[axis], start[axis])))
    );
  }

  return function intersect3d(
    firstStart: readonly Scalar[],
    firstEnd: readonly Scalar[],
    secondStart: readonly Scalar[],
    secondEnd: readonly Scalar[]
  ): Scalar[] | null {
    // Capture coordinates before arithmetic, preserving reads of caller-owned arrays.
    const a = [firstStart[0], firstStart[1], firstStart[2]];
    const b = [firstEnd[0], firstEnd[1], firstEnd[2]];
    const c = [secondStart[0], secondStart[1], secondStart[2]];
    const d = [secondEnd[0], secondEnd[1], secondEnd[2]];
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
  };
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
  const _intersect3d = createLineIntersection3d<MathNumericType>({
    addScalar,
    subtract: subtract as (left: MathNumericType, right: MathNumericType) => MathNumericType,
    multiplyScalar,
    divideScalar,
    equalScalar,
    isZero,
  });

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

    if (!_3d(x)) {
      throw new TypeError('Array with 3 numbers or BigNumbers expected for first argument');
    }
    if (!_3d(y)) {
      throw new TypeError('Array with 3 numbers or BigNumbers expected for second argument');
    }
    if (!_4d(plane)) {
      throw new TypeError('Array with 4 numbers expected as third argument');
    }

    return _intersectLinePlane(
      x[0],
      x[1],
      x[2],
      y[0],
      y[1],
      y[2],
      plane[0],
      plane[1],
      plane[2],
      plane[3]
    );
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
      if (!_2d(w)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for first argument');
      }
      if (!_2d(x)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for second argument');
      }
      if (!_2d(y)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for third argument');
      }
      if (!_2d(z)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for fourth argument');
      }

      return _intersect2d(w, x, y, z);
    } else if (w.length === 3) {
      if (!_3d(w)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for first argument');
      }
      if (!_3d(x)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for second argument');
      }
      if (!_3d(y)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for third argument');
      }
      if (!_3d(z)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for fourth argument');
      }

      return _intersect3d(w, x, y, z);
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

  function _2d(x: MathNumericType[]): boolean {
    return x.length === 2 && isNumeric(x[0]) && isNumeric(x[1]);
  }

  function _3d(x: MathNumericType[]): boolean {
    return x.length === 3 && isNumeric(x[0]) && isNumeric(x[1]) && isNumeric(x[2]);
  }

  function _4d(x: MathNumericType[]): boolean {
    return (
      x.length === 4 && isNumeric(x[0]) && isNumeric(x[1]) && isNumeric(x[2]) && isNumeric(x[3])
    );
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

  function _intersectLinePlane(
    x1: MathNumericType,
    y1: MathNumericType,
    z1: MathNumericType,
    x2: MathNumericType,
    y2: MathNumericType,
    z2: MathNumericType,
    x: MathNumericType,
    y: MathNumericType,
    z: MathNumericType,
    c: MathNumericType
  ): MathNumericType[] | MathNumericType[][] | null {
    const x1x = multiplyScalar(x1, x);
    const x2x = multiplyScalar(x2, x);
    const y1y = multiplyScalar(y1, y);
    const y2y = multiplyScalar(y2, y);
    const z1z = multiplyScalar(z1, z);
    const z2z = multiplyScalar(z2, z);

    const numerator = subtract(
      subtract(subtract(c, x1x) as MathNumericType, y1y) as MathNumericType,
      z1z
    ) as MathNumericType;
    const denominator = subtract(
      subtract(
        subtract(addScalar(addScalar(x2x, y2y), z2z), x1x) as MathNumericType,
        y1y
      ) as MathNumericType,
      z1z
    ) as MathNumericType;

    if (isZero(denominator) || smaller(abs(denominator), config.relTol)) {
      if (isZero(numerator) || smaller(abs(numerator), config.relTol)) {
        return [
          [x1, y1, z1],
          [x2, y2, z2],
        ];
      }
      return null;
    }

    const t = divideScalar(numerator, denominator);

    const px = addScalar(x1, multiplyScalar(t, subtract(x2, x1) as MathNumericType));
    const py = addScalar(y1, multiplyScalar(t, subtract(y2, y1) as MathNumericType));
    const pz = addScalar(z1, multiplyScalar(t, subtract(z2, z1) as MathNumericType));
    return [px, py, pz];
  }
}

export const createIntersect = /* #__PURE__ */ factory(name, dependencies, createIntersectFunction);
export const createSelectedIntersect = /* #__PURE__ */ factory(
  name,
  [...dependencies, 'matrix'],
  createIntersectFunction
);
