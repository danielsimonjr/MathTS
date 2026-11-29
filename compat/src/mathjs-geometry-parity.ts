/**
 * mathjs 15.3.0 `distance` and `intersect` for the compat surface (#1792).
 *
 * The native functions are correct and stay as they are. They differ from mathjs
 * by design: native `distance` scales its sum of squares (no overflow near 1e154,
 * and the IEEE rule for an infinite coordinate), and native `intersect` returns
 * `null` for a line parallel to a plane. mathjs squares and sums in a plain loop
 * and divides by zero for the parallel plane. This module ports the mathjs
 * algorithms so that the compat instance gives the mathjs results and errors.
 *
 * @packageDocumentation
 */

import { isBigNumber } from '@danielsimonjr/mathts-core';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { defaultInstanceMember, moduleDefaults } from './named-instance-exports.js';

type Scalar = unknown;
type ScalarRecord = Record<string, Scalar>;
type CompatTyped = ReturnType<typeof mathFunctions.factory_compatBridge.createCompatTyped>;
/** The typed function that `CompatTyped` builds. */
export type GeometryTypedFunction = ReturnType<CompatTyped>;
type AnyFunction = (...args: unknown[]) => unknown;

/**
 * mathjs registers an `identifier` type whose test is the regular expression
 * below applied to the string form of ANY value (its `isString &&` guard is the
 * function, not a call). So mathjs reports `identifier | string` for `'abc'`,
 * `identifier | null` for `null` and `identifier | number` for `NaN`.
 */
const MATHJS_IDENTIFIER = /^\p{L}[\p{L}\d]*$/u;

/**
 * Whether mathjs 15.3.0 lists `identifier` among the types of `value`.
 *
 * @param value - Any value.
 * @returns True when the string form of `value` is a mathjs identifier.
 */
export function isMathjsIdentifierValue(value: unknown): boolean {
  if (typeof value === 'symbol' || typeof value === 'function') return false;
  try {
    return MATHJS_IDENTIFIER.test(String(value));
  } catch {
    return false;
  }
}

/** Type names of the native typed universe that mathjs 15.3.0 does not have. */
const NATIVE_ONLY_TYPE_NAMES = new Set(['BigInt', 'Function']);

/** The mathjs types that are registered before `identifier`; it follows them in a label. */
const TYPES_BEFORE_IDENTIFIER = new Set([
  'number',
  'Complex',
  'BigNumber',
  'bigint',
  'Fraction',
  'Unit',
]);

/**
 * The `actual:` label of mathjs 15.3.0 for a native label such as `bigint | BigInt`.
 * mathjs joins the names of every type that matches, in registration order.
 */
function mathjsActualLabel(actual: string, isIdentifier: boolean): string {
  const names = actual
    .split(' | ')
    .filter((part) => !NATIVE_ONLY_TYPE_NAMES.has(part) && part !== 'identifier');
  if (isIdentifier) {
    let at = 0;
    while (at < names.length && TYPES_BEFORE_IDENTIFIER.has(names[at])) at++;
    names.splice(at, 0, 'identifier');
  }
  return names.join(' | ');
}

function isChainValue(value: unknown): boolean {
  return typeof value === 'object' && value !== null && Reflect.get(value, 'isChain') === true;
}

/** mathjs 15.3.0 default `relTol`, for a config object that leaves it out. */
const DEFAULT_REL_TOL = 1e-12;

const WRONG_TYPE_MESSAGE =
  /^(Unexpected type of argument in function (\w+) \(expected: .*, actual: )([^,]+)(, index: (\d+)\))$/;

/**
 * Give a typed-function "wrong type" message the `actual:` label of mathjs 15.3.0.
 *
 * For an error of the function itself the argument at the reported index decides.
 * An error of a nested scalar function (`subtractScalar`, ...) carries no value, so
 * only `undefined` and `null` are relabelled: both are always identifiers.
 *
 * @param name - The public function whose call failed.
 * @param args - The arguments of that call.
 * @param err - The error that the call threw.
 * @returns `err`, or a `TypeError` with the mathjs message and the same `data`.
 */
export function withMathjsActualLabel(
  name: string,
  args: readonly unknown[],
  err: unknown
): unknown {
  if (!(err instanceof TypeError)) return err;
  const match = WRONG_TYPE_MESSAGE.exec(err.message);
  if (!match) return err;
  const [, head, fnName, actual, tail, index] = match;
  let label: string;
  if (fnName === name) {
    const value = args[Number(index)];
    // The native typed universe has no `Chain` type and reports `any` for one.
    label = isChainValue(value)
      ? 'Chain'
      : mathjsActualLabel(actual, isMathjsIdentifierValue(value));
  } else {
    label = mathjsActualLabel(actual, actual === 'undefined' || actual === 'null');
  }
  if (label === actual) return err;
  const relabelled = new TypeError(`${head}${label}${tail}`);
  const data: unknown = Reflect.get(err, 'data');
  if (data !== undefined) Reflect.set(relabelled, 'data', data);
  return relabelled;
}

/**
 * Wrap a typed function so that its "wrong type" errors carry the mathjs label.
 * The wrapper keeps the typed surface (`name`, `signatures`, `toString`, ...).
 */
function withMathjsDispatchErrors(name: string, fn: GeometryTypedFunction): GeometryTypedFunction {
  const call: AnyFunction = fn;
  const wrapped = function (this: unknown, ...args: unknown[]): unknown {
    try {
      return call.apply(this, args);
    } catch (err) {
      throw withMathjsActualLabel(name, args, err);
    }
  };
  for (const key of Reflect.ownKeys(fn)) {
    if (key === 'prototype') continue;
    const desc = Object.getOwnPropertyDescriptor(fn, key);
    if (!desc) continue;
    try {
      Object.defineProperty(wrapped, key, desc);
    } catch {
      // non-configurable exotic keys (caller/arguments) stay as they are
    }
  }
  return Object.setPrototypeOf(wrapped, Object.getPrototypeOf(fn)) as GeometryTypedFunction;
}

type Binary = (a: unknown, b: unknown) => unknown;
type Unary = (x: unknown) => unknown;

/** Factory dependency bundle for {@link createCompatDistance}. */
export interface CompatDistanceDeps {
  typed: CompatTyped;
  addScalar: Binary;
  subtractScalar: Binary;
  multiplyScalar: Binary;
  divideScalar: Binary;
  deepEqual: Binary;
  sqrt: Unary;
  abs: Unary;
}

function distanceIsNumber(a: unknown): boolean {
  return typeof a === 'number' || isBigNumber(a);
}

function objectToArray(o: ScalarRecord): Scalar[] {
  const keys = Object.keys(o);
  const a: Scalar[] = [];
  for (let i = 0; i < keys.length; i++) {
    a.push(o[keys[i]]);
  }
  return a;
}

/** mathjs reads an Array as is and any other object through its own values. */
function coordinates(a: Scalar[] | ScalarRecord): Scalar[] {
  return Array.isArray(a) ? a : objectToArray(a);
}

function distanceIs2d(a: Scalar[] | ScalarRecord): boolean {
  const arr = coordinates(a);
  return distanceIsNumber(arr[0]) && distanceIsNumber(arr[1]);
}

function distanceIs3d(a: Scalar[] | ScalarRecord): boolean {
  const arr = coordinates(a);
  return distanceIsNumber(arr[0]) && distanceIsNumber(arr[1]) && distanceIsNumber(arr[2]);
}

function containsOnlyNumbers(a: Scalar[] | ScalarRecord): boolean {
  return coordinates(a).every(distanceIsNumber);
}

function parametricLine(a: Scalar[] | ScalarRecord): boolean {
  const arr = coordinates(a);
  return (
    distanceIsNumber(arr[0]) &&
    distanceIsNumber(arr[1]) &&
    distanceIsNumber(arr[2]) &&
    distanceIsNumber(arr[3]) &&
    distanceIsNumber(arr[4]) &&
    distanceIsNumber(arr[5])
  );
}

/** The parameter is named as in mathjs: JavaScriptCore quotes it in the TypeError for `[]`. */
function pairwise(a: Scalar[][]): boolean {
  if (a[0].length === 2 && distanceIsNumber(a[0][0]) && distanceIsNumber(a[0][1])) {
    if (a.some((aI) => aI.length !== 2 || !distanceIsNumber(aI[0]) || !distanceIsNumber(aI[1]))) {
      return false;
    }
  } else if (
    a[0].length === 3 &&
    distanceIsNumber(a[0][0]) &&
    distanceIsNumber(a[0][1]) &&
    distanceIsNumber(a[0][2])
  ) {
    if (
      a.some(
        (aI) =>
          aI.length !== 3 ||
          !distanceIsNumber(aI[0]) ||
          !distanceIsNumber(aI[1]) ||
          !distanceIsNumber(aI[2])
      )
    ) {
      return false;
    }
  } else {
    return false;
  }
  return true;
}

/**
 * Builds the mathjs 15.3.0 `distance` typed function from factory dependencies.
 *
 * @param deps - The scalar functions that mathjs' `createDistance` depends on.
 * @returns The typed `distance` function.
 */
export function createCompatDistance(deps: CompatDistanceDeps): GeometryTypedFunction {
  const { typed, addScalar, subtractScalar, multiplyScalar, divideScalar, deepEqual, sqrt, abs } =
    deps;

  const name = 'distance';

  function distancePointLine2D(x: Scalar, y: Scalar, a: Scalar, b: Scalar, c: Scalar): Scalar {
    const num = abs(addScalar(addScalar(multiplyScalar(a, x), multiplyScalar(b, y)), c));
    const den = sqrt(addScalar(multiplyScalar(a, a), multiplyScalar(b, b)));
    return divideScalar(num, den);
  }

  function distancePointLine3D(
    x: Scalar,
    y: Scalar,
    z: Scalar,
    x0: Scalar,
    y0: Scalar,
    z0: Scalar,
    a: Scalar,
    b: Scalar,
    c: Scalar
  ): Scalar {
    const numVec: Scalar[] = [
      subtractScalar(
        multiplyScalar(subtractScalar(y0, y), c),
        multiplyScalar(subtractScalar(z0, z), b)
      ),
      subtractScalar(
        multiplyScalar(subtractScalar(z0, z), a),
        multiplyScalar(subtractScalar(x0, x), c)
      ),
      subtractScalar(
        multiplyScalar(subtractScalar(x0, x), b),
        multiplyScalar(subtractScalar(y0, y), a)
      ),
    ];
    const num = sqrt(
      addScalar(
        addScalar(multiplyScalar(numVec[0], numVec[0]), multiplyScalar(numVec[1], numVec[1])),
        multiplyScalar(numVec[2], numVec[2])
      )
    );
    const den = sqrt(
      addScalar(addScalar(multiplyScalar(a, a), multiplyScalar(b, b)), multiplyScalar(c, c))
    );
    return divideScalar(num, den);
  }

  /** mathjs' plain square-and-sum loop; the summation order fixes the last bit. */
  function euclideanDistance(x: Scalar[], y: Scalar[]): Scalar {
    const vectorSize = x.length;
    let result: Scalar = 0;
    for (let i = 0; i < vectorSize; i++) {
      const diff = subtractScalar(x[i], y[i]);
      result = addScalar(multiplyScalar(diff, diff), result);
    }
    return sqrt(result);
  }

  function distancePairwise(points: Scalar[][]): Scalar[] {
    const result: Scalar[] = [];
    let pointA: Scalar[] = [];
    let pointB: Scalar[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      for (let j = i + 1; j < points.length; j++) {
        if (points[0].length === 2) {
          pointA = [points[i][0], points[i][1]];
          pointB = [points[j][0], points[j][1]];
        } else if (points[0].length === 3) {
          pointA = [points[i][0], points[i][1], points[i][2]];
          pointB = [points[j][0], points[j][1], points[j][2]];
        }
        result.push(euclideanDistance(pointA, pointB));
      }
    }
    return result;
  }

  return typed(name, {
    'Array, Array, Array': function (x: Scalar[], y: Scalar[], z: Scalar[]) {
      if (x.length === 2 && y.length === 2 && z.length === 2) {
        if (!distanceIs2d(x)) {
          throw new TypeError('Array with 2 numbers or BigNumbers expected for first argument');
        }
        if (!distanceIs2d(y)) {
          throw new TypeError('Array with 2 numbers or BigNumbers expected for second argument');
        }
        if (!distanceIs2d(z)) {
          throw new TypeError('Array with 2 numbers or BigNumbers expected for third argument');
        }
        if (deepEqual(y, z)) {
          throw new TypeError('LinePoint1 should not be same with LinePoint2');
        }
        const xCoeff = subtractScalar(z[1], y[1]);
        const yCoeff = subtractScalar(y[0], z[0]);
        const constant = subtractScalar(multiplyScalar(z[0], y[1]), multiplyScalar(y[0], z[1]));
        return distancePointLine2D(x[0], x[1], xCoeff, yCoeff, constant);
      }
      throw new TypeError('Invalid Arguments: Try again');
    },
    'Object, Object, Object': function (x: ScalarRecord, y: ScalarRecord, z: ScalarRecord) {
      if (
        Object.keys(x).length === 2 &&
        Object.keys(y).length === 2 &&
        Object.keys(z).length === 2
      ) {
        if (!distanceIs2d(x)) {
          throw new TypeError('Values of pointX and pointY should be numbers or BigNumbers');
        }
        if (!distanceIs2d(y)) {
          throw new TypeError(
            'Values of lineOnePtX and lineOnePtY should be numbers or BigNumbers'
          );
        }
        if (!distanceIs2d(z)) {
          throw new TypeError(
            'Values of lineTwoPtX and lineTwoPtY should be numbers or BigNumbers'
          );
        }
        if (deepEqual(objectToArray(y), objectToArray(z))) {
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
          return distancePointLine2D(x.pointX, x.pointY, xCoeff, yCoeff, constant);
        }
        throw new TypeError('Key names do not match');
      }
      throw new TypeError('Invalid Arguments: Try again');
    },
    'Array, Array': function (x: Scalar[], y: Scalar[]) {
      if (x.length === 2 && y.length === 3) {
        if (!distanceIs2d(x)) {
          throw new TypeError('Array with 2 numbers or BigNumbers expected for first argument');
        }
        if (!distanceIs3d(y)) {
          throw new TypeError('Array with 3 numbers or BigNumbers expected for second argument');
        }
        return distancePointLine2D(x[0], x[1], y[0], y[1], y[2]);
      }
      if (x.length === 3 && y.length === 6) {
        if (!distanceIs3d(x)) {
          throw new TypeError('Array with 3 numbers or BigNumbers expected for first argument');
        }
        if (!parametricLine(y)) {
          throw new TypeError('Array with 6 numbers or BigNumbers expected for second argument');
        }
        return distancePointLine3D(x[0], x[1], x[2], y[0], y[1], y[2], y[3], y[4], y[5]);
      }
      if (x.length === y.length && x.length > 0) {
        if (!containsOnlyNumbers(x)) {
          throw new TypeError('All values of an array should be numbers or BigNumbers');
        }
        if (!containsOnlyNumbers(y)) {
          throw new TypeError('All values of an array should be numbers or BigNumbers');
        }
        return euclideanDistance(x, y);
      }
      throw new TypeError('Invalid Arguments: Try again');
    },
    'Object, Object': function (x: ScalarRecord, y: ScalarRecord) {
      if (Object.keys(x).length === 2 && Object.keys(y).length === 3) {
        if (!distanceIs2d(x)) {
          throw new TypeError('Values of pointX and pointY should be numbers or BigNumbers');
        }
        if (!distanceIs3d(y)) {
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
          return distancePointLine2D(x.pointX, x.pointY, y.xCoeffLine, y.yCoeffLine, y.constant);
        }
        throw new TypeError('Key names do not match');
      }
      if (Object.keys(x).length === 3 && Object.keys(y).length === 6) {
        if (!distanceIs3d(x)) {
          throw new TypeError(
            'Values of pointX, pointY and pointZ should be numbers or BigNumbers'
          );
        }
        if (!parametricLine(y)) {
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
          return distancePointLine3D(x.pointX, x.pointY, x.pointZ, y.x0, y.y0, y.z0, y.a, y.b, y.c);
        }
        throw new TypeError('Key names do not match');
      }
      if (Object.keys(x).length === 2 && Object.keys(y).length === 2) {
        if (!distanceIs2d(x)) {
          throw new TypeError('Values of pointOneX and pointOneY should be numbers or BigNumbers');
        }
        if (!distanceIs2d(y)) {
          throw new TypeError('Values of pointTwoX and pointTwoY should be numbers or BigNumbers');
        }
        if ('pointOneX' in x && 'pointOneY' in x && 'pointTwoX' in y && 'pointTwoY' in y) {
          return euclideanDistance([x.pointOneX, x.pointOneY], [y.pointTwoX, y.pointTwoY]);
        }
        throw new TypeError('Key names do not match');
      }
      if (Object.keys(x).length === 3 && Object.keys(y).length === 3) {
        if (!distanceIs3d(x)) {
          throw new TypeError(
            'Values of pointOneX, pointOneY and pointOneZ should be numbers or BigNumbers'
          );
        }
        if (!distanceIs3d(y)) {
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
          return euclideanDistance(
            [x.pointOneX, x.pointOneY, x.pointOneZ],
            [y.pointTwoX, y.pointTwoY, y.pointTwoZ]
          );
        }
        throw new TypeError('Key names do not match');
      }
      throw new TypeError('Invalid Arguments: Try again');
    },
    Array: function (arr: Scalar[][]) {
      if (!pairwise(arr)) {
        throw new TypeError('Incorrect array format entered for pairwise distance calculation');
      }
      return distancePairwise(arr);
    },
  });
}

/** Factory dependency bundle for {@link createCompatIntersect}. */
export interface CompatIntersectDeps {
  typed: CompatTyped;
  /** Read at call time, so `math.config({ relTol })` takes effect. */
  config: { relTol?: number };
  abs: Unary;
  addScalar: Binary;
  matrix: Unary;
  multiplyScalar: Binary;
  divideScalar: Binary;
  subtract: Binary;
  /** Must honour the configured `relTol` / `absTol`, as mathjs' `smaller` does. */
  smaller: Binary;
  /** Must honour the configured `relTol` / `absTol`, as mathjs' `equalScalar` does. */
  equalScalar: Binary;
  flatten: Unary;
  isZero: Unary;
  isNumeric: Unary;
}

/**
 * Builds the mathjs 15.3.0 `intersect` typed function from factory dependencies.
 *
 * mathjs' `add` and `multiply` appear here as `addScalar` and `multiplyScalar` per
 * coordinate: at their one call site the operands are a validated 2-vector and a
 * scalar, where the mathjs matrix functions do exactly that.
 *
 * @param deps - The functions that mathjs' `createIntersect` depends on.
 * @returns The typed `intersect` function.
 */
export function createCompatIntersect(deps: CompatIntersectDeps): GeometryTypedFunction {
  const {
    typed,
    config,
    abs,
    addScalar,
    matrix,
    multiplyScalar,
    divideScalar,
    subtract,
    smaller,
    equalScalar,
    flatten,
    isZero,
    isNumeric,
  } = deps;

  /** Coerce row and column 2-dim arrays to a 1-dim array (mathjs `_coerceArr`). */
  function coerceArr(value: unknown): Scalar[] {
    const arr = value as Scalar[];
    // row matrix
    if (arr.length === 1) return arr[0] as Scalar[];
    // column matrix
    if (arr.length > 1 && Array.isArray(arr[0])) {
      if (arr.every((el) => Array.isArray(el) && el.length === 1)) {
        return flatten(arr) as Scalar[];
      }
    }
    return arr;
  }

  function is2d(x: Scalar[]): boolean {
    return x.length === 2 && Boolean(isNumeric(x[0])) && Boolean(isNumeric(x[1]));
  }

  function is3d(x: Scalar[]): boolean {
    return (
      x.length === 3 &&
      Boolean(isNumeric(x[0])) &&
      Boolean(isNumeric(x[1])) &&
      Boolean(isNumeric(x[2]))
    );
  }

  function is4d(x: Scalar[]): boolean {
    return (
      x.length === 4 &&
      Boolean(isNumeric(x[0])) &&
      Boolean(isNumeric(x[1])) &&
      Boolean(isNumeric(x[2])) &&
      Boolean(isNumeric(x[3]))
    );
  }

  function intersect2d(
    p1a: Scalar[],
    p1b: Scalar[],
    p2a: Scalar[],
    p2b: Scalar[]
  ): Scalar[] | null {
    const o1 = p1a;
    const o2 = p2a;
    const d1 = subtract(o1, p1b) as Scalar[];
    const d2 = subtract(o2, p2b) as Scalar[];
    const det = subtract(multiplyScalar(d1[0], d2[1]), multiplyScalar(d2[0], d1[1]));
    if (isZero(det)) return null;
    if (smaller(abs(det), config.relTol ?? DEFAULT_REL_TOL)) {
      return null;
    }
    const d20o11 = multiplyScalar(d2[0], o1[1]);
    const d21o10 = multiplyScalar(d2[1], o1[0]);
    const d20o21 = multiplyScalar(d2[0], o2[1]);
    const d21o20 = multiplyScalar(d2[1], o2[0]);
    const t = divideScalar(addScalar(subtract(subtract(d20o11, d21o10), d20o21), d21o20), det);
    return [addScalar(multiplyScalar(d1[0], t), o1[0]), addScalar(multiplyScalar(d1[1], t), o1[1])];
  }

  /** `(a - b)*(c - d) + (e - f)*(g - h) + (i - j)*(k - l)` */
  function intersect3dHelper(
    a: Scalar,
    b: Scalar,
    c: Scalar,
    d: Scalar,
    e: Scalar,
    f: Scalar,
    g: Scalar,
    h: Scalar,
    i: Scalar,
    j: Scalar,
    k: Scalar,
    l: Scalar
  ): Scalar {
    const add1 = multiplyScalar(subtract(a, b), subtract(c, d));
    const add2 = multiplyScalar(subtract(e, f), subtract(g, h));
    const add3 = multiplyScalar(subtract(i, j), subtract(k, l));
    return addScalar(addScalar(add1, add2), add3);
  }

  function intersect3d(
    x1: Scalar,
    y1: Scalar,
    z1: Scalar,
    x2: Scalar,
    y2: Scalar,
    z2: Scalar,
    x3: Scalar,
    y3: Scalar,
    z3: Scalar,
    x4: Scalar,
    y4: Scalar,
    z4: Scalar
  ): Scalar[] | null {
    const d1343 = intersect3dHelper(x1, x3, x4, x3, y1, y3, y4, y3, z1, z3, z4, z3);
    const d4321 = intersect3dHelper(x4, x3, x2, x1, y4, y3, y2, y1, z4, z3, z2, z1);
    const d1321 = intersect3dHelper(x1, x3, x2, x1, y1, y3, y2, y1, z1, z3, z2, z1);
    const d4343 = intersect3dHelper(x4, x3, x4, x3, y4, y3, y4, y3, z4, z3, z4, z3);
    const d2121 = intersect3dHelper(x2, x1, x2, x1, y2, y1, y2, y1, z2, z1, z2, z1);
    const numerator = subtract(multiplyScalar(d1343, d4321), multiplyScalar(d1321, d4343));
    const denominator = subtract(multiplyScalar(d2121, d4343), multiplyScalar(d4321, d4321));
    if (isZero(denominator)) return null;
    const ta = divideScalar(numerator, denominator);
    const tb = divideScalar(addScalar(d1343, multiplyScalar(ta, d4321)), d4343);

    const pax = addScalar(x1, multiplyScalar(ta, subtract(x2, x1)));
    const pay = addScalar(y1, multiplyScalar(ta, subtract(y2, y1)));
    const paz = addScalar(z1, multiplyScalar(ta, subtract(z2, z1)));
    const pbx = addScalar(x3, multiplyScalar(tb, subtract(x4, x3)));
    const pby = addScalar(y3, multiplyScalar(tb, subtract(y4, y3)));
    const pbz = addScalar(z3, multiplyScalar(tb, subtract(z4, z3)));
    if (equalScalar(pax, pbx) && equalScalar(pay, pby) && equalScalar(paz, pbz)) {
      return [pax, pay, paz];
    }
    return null;
  }

  /** mathjs has no parallel-plane case: a zero denominator gives Infinity / NaN. */
  function intersectLinePlane(
    x1: Scalar,
    y1: Scalar,
    z1: Scalar,
    x2: Scalar,
    y2: Scalar,
    z2: Scalar,
    x: Scalar,
    y: Scalar,
    z: Scalar,
    c: Scalar
  ): Scalar[] {
    const x1x = multiplyScalar(x1, x);
    const x2x = multiplyScalar(x2, x);
    const y1y = multiplyScalar(y1, y);
    const y2y = multiplyScalar(y2, y);
    const z1z = multiplyScalar(z1, z);
    const z2z = multiplyScalar(z2, z);

    const numerator = subtract(subtract(subtract(c, x1x), y1y), z1z);
    const denominator = subtract(
      subtract(subtract(addScalar(addScalar(x2x, y2y), z2z), x1x), y1y),
      z1z
    );

    const t = divideScalar(numerator, denominator);

    const px = addScalar(x1, multiplyScalar(t, subtract(x2, x1)));
    const py = addScalar(y1, multiplyScalar(t, subtract(y2, y1)));
    const pz = addScalar(z1, multiplyScalar(t, subtract(z2, z1)));
    return [px, py, pz];
  }

  function linePlane(x: unknown, y: unknown, plane: unknown): Scalar[] {
    const xArr = coerceArr(x);
    const yArr = coerceArr(y);
    const planeArr = coerceArr(plane);
    if (!is3d(xArr)) {
      throw new TypeError('Array with 3 numbers or BigNumbers expected for first argument');
    }
    if (!is3d(yArr)) {
      throw new TypeError('Array with 3 numbers or BigNumbers expected for second argument');
    }
    if (!is4d(planeArr)) {
      throw new TypeError('Array with 4 numbers expected as third argument');
    }
    return intersectLinePlane(
      xArr[0],
      xArr[1],
      xArr[2],
      yArr[0],
      yArr[1],
      yArr[2],
      planeArr[0],
      planeArr[1],
      planeArr[2],
      planeArr[3]
    );
  }

  function lineLine(w: unknown, x: unknown, y: unknown, z: unknown): Scalar[] | null {
    const wArr = coerceArr(w);
    const xArr = coerceArr(x);
    const yArr = coerceArr(y);
    const zArr = coerceArr(z);

    if (wArr.length === 2) {
      if (!is2d(wArr)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for first argument');
      }
      if (!is2d(xArr)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for second argument');
      }
      if (!is2d(yArr)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for third argument');
      }
      if (!is2d(zArr)) {
        throw new TypeError('Array with 2 numbers or BigNumbers expected for fourth argument');
      }
      return intersect2d(wArr, xArr, yArr, zArr);
    }
    if (wArr.length === 3) {
      if (!is3d(wArr)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for first argument');
      }
      if (!is3d(xArr)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for second argument');
      }
      if (!is3d(yArr)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for third argument');
      }
      if (!is3d(zArr)) {
        throw new TypeError('Array with 3 numbers or BigNumbers expected for fourth argument');
      }
      return intersect3d(
        wArr[0],
        wArr[1],
        wArr[2],
        xArr[0],
        xArr[1],
        xArr[2],
        yArr[0],
        yArr[1],
        yArr[2],
        zArr[0],
        zArr[1],
        zArr[2]
      );
    }
    throw new TypeError('Arrays with two or three dimensional points expected');
  }

  return typed('intersect', {
    'Array, Array, Array': linePlane,
    'Array, Array, Array, Array': lineLine,
    'Matrix, Matrix, Matrix': function (x: unknown, y: unknown, plane: unknown) {
      return matrix(linePlane(matrixData(x), matrixData(y), matrixData(plane)));
    },
    'Matrix, Matrix, Matrix, Matrix': function (w: unknown, x: unknown, y: unknown, z: unknown) {
      const arr = lineLine(matrixData(w), matrixData(x), matrixData(y), matrixData(z));
      return arr === null ? null : matrix(arr);
    },
  });
}

/** The record that the native typed `Array -> Matrix` conversion makes of an array. */
interface ConvertedArray {
  rows: number;
  cols: number;
  data: Scalar[];
}

function isConvertedArray(value: unknown): value is ConvertedArray {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Partial<ConvertedArray>;
  return (
    typeof record.rows === 'number' && typeof record.cols === 'number' && Array.isArray(record.data)
  );
}

/**
 * The array data of a `Matrix` argument (mathjs `x.valueOf()`).
 *
 * When Matrix and Array arguments are mixed, mathjs converts each Array with its
 * `matrix` function. The native typed universe converts it to a plain
 * `{ rows, cols, data }` record instead: `cols` is 0 for a 1-dim array, and `data`
 * is the array flattened by one level.
 */
function matrixData(value: unknown): unknown {
  if (isConvertedArray(value)) {
    const { rows, cols, data } = value;
    if (cols === 0) return data;
    const nested: Scalar[][] = [];
    for (let r = 0; r < rows; r++) nested.push(data.slice(r * cols, (r + 1) * cols));
    return nested;
  }
  return (value as { valueOf(): unknown }).valueOf();
}

/** What a compat instance supplies to its geometry functions. */
export interface CompatGeometryOptions {
  /** The live instance config: `relTol` is read on every `intersect` call. */
  config: { relTol?: number };
  /**
   * Reads a function of the instance by name, at call time. mathjs builds
   * `distance` and `intersect` from the functions of its own instance, so the
   * compat ones use the compat instance functions (`subtract`, `multiplyScalar`,
   * `matrix`, ...), which already follow mathjs for mixed scalar types.
   */
  scope: (name: string) => unknown;
}

/** The mathjs 15.3.0 `distance` and `intersect` of one compat instance. */
export interface CompatGeometry {
  distance: GeometryTypedFunction;
  intersect: GeometryTypedFunction;
}

function isNumberOrBigNumber(x: unknown): boolean {
  return typeof x === 'number' || isBigNumber(x);
}

/**
 * Build `distance` and `intersect` for a compat instance.
 *
 * Every dependency is the instance function of that name, read when it is called.
 * Two exceptions: for number and BigNumber operands `smaller` and `equalScalar`
 * are the factory relationals, which apply the ambient `relTol` / `absTol` (the
 * instance wrapper sets it with `runWithConfig`) as mathjs does. The compat
 * `smaller` and `equalScalar` use the default tolerances whatever the config.
 *
 * @param options - The instance config and the lookup of its functions.
 * @returns The two typed functions.
 */
export function createCompatGeometry(options: CompatGeometryOptions): CompatGeometry {
  const { config, scope } = options;
  const unary =
    (name: string): Unary =>
    (x) =>
      (scope(name) as Unary)(x);
  const binary =
    (name: string): Binary =>
    (a, b) =>
      (scope(name) as Binary)(a, b);
  const tolerant = (name: string, withTolerance: Binary): Binary => {
    const fallback = binary(name);
    return (a, b) =>
      isNumberOrBigNumber(a) && isNumberOrBigNumber(b) ? withTolerance(a, b) : fallback(a, b);
  };

  const typed = mathFunctions.factory_compatBridge.createCompatTyped();
  const scalarSubtract = binary('subtract');
  /**
   * mathjs `subtract` on two arrays of one length is `subtract` per element. The compat
   * `subtract` gives a Fraction for a bigint minus a number inside an array and rejects
   * an array of mathjs Fractions, while its scalar form follows mathjs for both.
   */
  const subtract: Binary = (a, b) =>
    Array.isArray(a) && Array.isArray(b) && a.length === b.length
      ? a.map((entry: unknown, i) => subtract(entry, b[i]))
      : scalarSubtract(a, b);

  const distance = createCompatDistance({
    typed,
    addScalar: binary('addScalar'),
    subtractScalar: binary('subtractScalar'),
    multiplyScalar: binary('multiplyScalar'),
    divideScalar: binary('divideScalar'),
    deepEqual: binary('deepEqual'),
    sqrt: unary('sqrt'),
    abs: unary('abs'),
  });
  const intersect = createCompatIntersect({
    typed,
    config,
    abs: unary('abs'),
    addScalar: binary('addScalar'),
    matrix: unary('matrix'),
    multiplyScalar: binary('multiplyScalar'),
    divideScalar: binary('divideScalar'),
    subtract,
    smaller: tolerant('smaller', mathFunctions.factory_smaller),
    equalScalar: tolerant('equalScalar', mathFunctions.factory_equal),
    flatten: unary('flatten'),
    isZero: unary('isZero'),
    isNumeric: unary('isNumeric'),
  });
  return {
    distance: withMathjsDispatchErrors('distance', distance),
    intersect: withMathjsDispatchErrors('intersect', intersect),
  };
}

/** The functions behind the named `distance` / `intersect` exports (default config). */
const namedGeometry = /* #__PURE__ */ createCompatGeometry({
  config: moduleDefaults,
  scope: defaultInstanceMember,
});

/**
 * Distance between two points, between a point and a line, or pairwise over a
 * list of points, as mathjs 15.3.0 computes it.
 */
export const namedDistance: GeometryTypedFunction = namedGeometry.distance;

/**
 * Intersection of two lines (2D or 3D) or of a line and a plane, as mathjs
 * 15.3.0 computes it. `null` when two lines do not meet.
 */
export const namedIntersect: GeometryTypedFunction = namedGeometry.intersect;
