/**
 * Wolfram Language range and coordinate-array builders: `Range` (`wolframRange`),
 * `Subdivide` (`subdivide`), `PowerRange` (`powerRange`), `CoordinateBoundsArray`
 * (`coordinateBoundsArray`), and `CoordinateBoundingBoxArray` (`coordinateBoundingBoxArray`)
 * (`#1613`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import { assertFiniteNumber, type NestedValues } from '../array-creation/helpers.js';
import { assertArrayInput, assertPositiveInt } from './helpers.js';

/** Subdivision count wrapper representing Wolfram `Into[n]` inside coordinate array builders. */
export interface WolframIntoSpec {
  /** Number of equal subintervals (produces `into + 1` grid points along that axis). */
  readonly into: number;
}

/** Per-axis step specification for {@link coordinateBoundsArray} and {@link coordinateBoundingBoxArray}. */
export type WolframAxisStep = number | WolframIntoSpec;

/** Step argument for {@link coordinateBoundsArray} and {@link coordinateBoundingBoxArray}. */
export type WolframCoordinateStep = WolframAxisStep | readonly WolframAxisStep[];

/** Compute an inclusive arithmetic progression with floating-point endpoint stabilization. */
function buildArithmeticRange(fn: string, imin: number, imax: number, di: number): number[] {
  if (di === 0) {
    throw new RangeError(`${fn}: step must not be zero`);
  }
  if ((di > 0 && imin > imax) || (di < 0 && imin < imax)) {
    return [];
  }

  const allIntegers = Number.isInteger(imin) && Number.isInteger(imax) && Number.isInteger(di);
  let count: number;
  if (allIntegers) {
    count = Math.floor((imax - imin) / di) + 1;
  } else {
    const rawSteps = (imax - imin) / di;
    if (!Number.isFinite(rawSteps)) {
      throw new RangeError(`${fn}: range span overflows finite arithmetic`);
    }
    const tol = 1e-12 * Math.max(1, Math.abs(rawSteps));
    let kMax = Math.floor(rawSteps + tol);
    // Avoid falsely including an element clearly past imax when rawSteps was close to an integer.
    while (kMax >= 0) {
      const val = imin + kMax * di;
      const overshoot = di > 0 ? val - imax : imax - val;
      if (overshoot <= 1e-12 * Math.max(1, Math.abs(imax), Math.abs(imin))) {
        break;
      }
      kMax--;
    }
    count = kMax + 1;
  }

  if (count <= 0) {
    return [];
  }
  assertAllocSize(fn, [count]);

  const out = new Array<number>(count);
  for (let k = 0; k < count; k++) {
    out[k] = imin + k * di;
  }
  // Snap tiny floating-point overshoot on the final sample back to imax when it equals imax within tolerance.
  if (!allIntegers && count > 1) {
    const lastVal = out[count - 1];
    if (
      (di > 0 && lastVal > imax) ||
      (di < 0 && lastVal < imax) ||
      Math.abs(lastVal - imax) <= 1e-14 * Math.max(1, Math.abs(imax))
    ) {
      out[count - 1] = imax;
    }
  }
  return out;
}

/**
 * Generate an inclusive numeric range matching Wolfram `Range`:
 *
 * - `wolframRange(imax)` -> `[1, 2, ..., floor(imax)]`
 * - `wolframRange(imin, imax)` -> `[imin, imin + 1, ..., <= imax]`
 * - `wolframRange(imin, imax, di)` -> `[imin, imin + di, ...]` (inclusive of `imax` when reached)
 *
 * Named `wolframRange` so mathjs-compatible `range` (end-exclusive) and core `Range`
 * remain unchanged.
 *
 * @param a - Upper bound `imax` (1-arg form) or lower bound `imin` (2/3-arg form).
 * @param b - Optional upper bound `imax` (2/3-arg form).
 * @param step - Optional non-zero step `di` (defaults to `1`).
 * @returns Inclusive numeric array.
 * @throws TypeError if any provided argument is not a number.
 * @throws RangeError if any bound/step is non-finite, `step === 0`, or the result exceeds allocation limits.
 */
export function wolframRange(imax: number): number[];
export function wolframRange(imin: number, imax: number, step?: number): number[];
export function wolframRange(a: number, b?: number, step?: number): number[] {
  if (b === undefined && step === undefined) {
    const imax = assertFiniteNumber('wolframRange', 'imax', a);
    return buildArithmeticRange('wolframRange', 1, imax, 1);
  }
  const imin = assertFiniteNumber('wolframRange', 'imin', a);
  const imax = assertFiniteNumber('wolframRange', 'imax', b);
  const di = step === undefined ? 1 : assertFiniteNumber('wolframRange', 'step', step);
  return buildArithmeticRange('wolframRange', imin, imax, di);
}

/**
 * Divide an interval into `n` equal subintervals and return the `n + 1` endpoints,
 * matching Wolfram `Subdivide`:
 *
 * - `subdivide(n)` -> `n + 1` points from `0` to `1`
 * - `subdivide(xmax, n)` -> `n + 1` points from `0` to `xmax`
 * - `subdivide(xmin, xmax, n)` -> `n + 1` points from `xmin` to `xmax`
 *
 * @param a - Subinterval count `n` (1-arg), `xmax` (2-arg), or `xmin` (3-arg).
 * @param b - Subinterval count `n` (2-arg) or `xmax` (3-arg).
 * @param c - Subinterval count `n` (3-arg).
 * @returns Array of `n + 1` evenly spaced numbers with exact endpoints.
 * @throws TypeError if arguments are not numbers.
 * @throws RangeError if endpoints are non-finite, `n` is not a positive integer, or `n + 1` exceeds allocation limits.
 */
export function subdivide(n: number): number[];
export function subdivide(xmax: number, n: number): number[];
export function subdivide(xmin: number, xmax: number, n: number): number[];
export function subdivide(a: number, b?: number, c?: number): number[] {
  let xmin: number;
  let xmax: number;
  let n: number;

  if (b === undefined && c === undefined) {
    xmin = 0;
    xmax = 1;
    n = assertPositiveInt('subdivide', 'n', a);
  } else if (c === undefined) {
    xmin = 0;
    xmax = assertFiniteNumber('subdivide', 'xmax', a);
    n = assertPositiveInt('subdivide', 'n', b);
  } else {
    xmin = assertFiniteNumber('subdivide', 'xmin', a);
    xmax = assertFiniteNumber('subdivide', 'xmax', b);
    n = assertPositiveInt('subdivide', 'n', c);
  }

  assertAllocSize('subdivide', [n + 1]);

  const out = new Array<number>(n + 1);
  const delta = xmax - xmin;
  const step = Number.isFinite(delta) ? delta / n : xmax / n - xmin / n;
  for (let k = 0; k <= n; k++) {
    out[k] = xmin + k * step;
  }
  out[0] = xmin;
  out[n] = xmax;
  return out;
}

/**
 * Generate a geometric progression `[a, a*r, a*r^2, ...]` from `a` up to `b`,
 * matching Wolfram `PowerRange[a, b, r]` (default ratio `r = 10`).
 *
 * Supports increasing (`r > 1`) and decreasing (`0 < r < 1`) positive or negative
 * ranges. Returns `[]` when `b` lies on the opposite side of `a` from the progression
 * direction or has opposite sign.
 *
 * @param a - Starting non-zero finite value.
 * @param b - Stopping finite bound (inclusive when reached).
 * @param r - Positive finite ratio not equal to `1` (defaults to `10`).
 * @returns Geometric progression array.
 * @throws TypeError if arguments are not numbers.
 * @throws RangeError if any argument is non-finite, `a === 0`, `r <= 0`, `r === 1`, or size exceeds allocation limits.
 */
export function powerRange(a: number, b: number, r = 10): number[] {
  const start = assertFiniteNumber('powerRange', 'a', a);
  const stop = assertFiniteNumber('powerRange', 'b', b);
  const ratio = assertFiniteNumber('powerRange', 'r', r);

  if (start === 0) {
    throw new RangeError('powerRange: start value a must be non-zero');
  }
  if (ratio <= 0 || ratio === 1) {
    throw new RangeError('powerRange: ratio r must be positive and not equal to 1');
  }
  if (stop === 0 || Math.sign(start) !== Math.sign(stop)) {
    return [];
  }

  const absA = Math.abs(start);
  const absB = Math.abs(stop);
  if ((ratio > 1 && absA > absB) || (ratio < 1 && absA < absB)) {
    return [];
  }

  const rawK = Math.log(absB / absA) / Math.log(ratio);
  if (!Number.isFinite(rawK) || rawK < 0) {
    return [];
  }

  const allIntegers = Number.isInteger(start) && Number.isInteger(stop) && Number.isInteger(ratio);
  const tol = 1e-12 * Math.max(1, Math.abs(rawK));
  let kMax = Math.floor(rawK + tol);
  assertAllocSize('powerRange', [kMax + 1]);

  while (kMax >= 0) {
    const candidate = absA * Math.pow(ratio, kMax);
    if (allIntegers && Number.isSafeInteger(candidate)) {
      if (ratio > 1 ? candidate <= absB : candidate >= absB) {
        break;
      }
    } else {
      const within = ratio > 1 ? candidate <= absB * (1 + 1e-12) : candidate >= absB * (1 - 1e-12);
      if (within) {
        break;
      }
    }
    kMax--;
  }

  if (kMax < 0) {
    return [];
  }
  const len = kMax + 1;
  assertAllocSize('powerRange', [len]);

  const out = new Array<number>(len);
  for (let k = 0; k < len; k++) {
    out[k] = start * Math.pow(ratio, k);
  }
  out[0] = start;
  return out;
}

/** Type guard for `{ into: number }` subdivision specifications. */
function isIntoSpec(value: unknown): value is WolframIntoSpec {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    'into' in value &&
    typeof value.into === 'number'
  );
}

/** Build the 1-D sample coordinate vector along one axis of `coordinateBoundsArray`. */
function buildAxisPoints(fn: string, min: number, max: number, spec: WolframAxisStep): number[] {
  if (isIntoSpec(spec)) {
    const n = assertPositiveInt(fn, 'step.into', spec.into);
    return subdivide(min, max, n);
  }
  const d = assertFiniteNumber(fn, 'step', spec);
  return buildArithmeticRange(fn, min, max, d);
}

/**
 * Generate an N-dimensional array of coordinate tuples over axis bounds
 * `[[x1min, x1max], [x2min, x2max], ...]`, matching Wolfram `CoordinateBoundsArray`.
 *
 * Each element of the returned N-D array is an N-tuple `[x1, x2, ..., xN]`.
 * `step` may be omitted (unit step `1`), a uniform numeric step, `{ into: n }`
 * (matching Wolfram `Into[n]`, yielding `n + 1` points per axis), or a per-axis
 * array of numbers / `{ into: n }` specs.
 *
 * @param bounds - Non-empty array of `[min, max]` finite coordinate intervals.
 * @param step - Optional uniform or per-axis step / `{ into: n }` specification.
 * @returns Nested N-dimensional array whose leaves are coordinate tuples `number[]`.
 * @throws TypeError if `bounds` or `step` has an invalid structure or non-numeric elements.
 * @throws RangeError if bounds are non-finite, step counts are invalid, or total size exceeds allocation limits.
 */
export function coordinateBoundsArray(
  bounds: readonly (readonly [number, number])[],
  step?: WolframCoordinateStep
): NestedValues<number[]> {
  const bArr = assertArrayInput<unknown>('coordinateBoundsArray', 'bounds', bounds);
  if (bArr.length === 0) {
    throw new RangeError(
      'coordinateBoundsArray: bounds must be a non-empty array of [min, max] pairs'
    );
  }

  const dim = bArr.length;
  const parsedBounds: Array<[number, number]> = new Array(dim);
  for (let i = 0; i < dim; i++) {
    const pair = assertArrayInput<unknown>('coordinateBoundsArray', `bounds[${i}]`, bArr[i]);
    if (pair.length !== 2) {
      throw new RangeError(`coordinateBoundsArray: bounds[${i}] must have exactly 2 elements`);
    }
    const lo = assertFiniteNumber('coordinateBoundsArray', `bounds[${i}][0]`, pair[0]);
    const hi = assertFiniteNumber('coordinateBoundsArray', `bounds[${i}][1]`, pair[1]);
    parsedBounds[i] = [lo, hi];
  }

  let axisSpecs: WolframAxisStep[];
  if (step === undefined) {
    axisSpecs = new Array<WolframAxisStep>(dim).fill(1);
  } else if (Array.isArray(step)) {
    if (step.length !== dim) {
      throw new RangeError(
        `coordinateBoundsArray: step array length (${step.length}) must match bounds dimension (${dim})`
      );
    }
    axisSpecs = step as WolframAxisStep[];
  } else if (typeof step === 'number' || isIntoSpec(step)) {
    axisSpecs = new Array<WolframAxisStep>(dim).fill(step);
  } else {
    throw new TypeError(
      'coordinateBoundsArray: step must be a number, { into: n }, or an array of per-axis specs'
    );
  }

  const axes: number[][] = new Array(dim);
  const shape: number[] = new Array(dim);
  for (let i = 0; i < dim; i++) {
    const pts = buildAxisPoints(
      'coordinateBoundsArray',
      parsedBounds[i][0],
      parsedBounds[i][1],
      axisSpecs[i]
    );
    axes[i] = pts;
    shape[i] = pts.length;
  }

  assertAllocSize('coordinateBoundsArray', [...shape, dim]);

  const coord = new Array<number>(dim);
  const build = (depth: number): NestedValues<number[]> => {
    const axis = axes[depth];
    const out = new Array<NestedValues<number[]>>(axis.length);
    if (depth === dim - 1) {
      for (let i = 0; i < axis.length; i++) {
        coord[depth] = axis[i];
        out[i] = coord.slice();
      }
      return out;
    }
    for (let i = 0; i < axis.length; i++) {
      coord[depth] = axis[i];
      out[i] = build(depth + 1);
    }
    return out;
  };

  return build(0);
}

/**
 * Generate an N-dimensional array of coordinate tuples from a bounding box
 * `[minCorner, maxCorner] = [[x1min, ..., xNmin], [x1max, ..., xNmax]]`,
 * matching Wolfram `CoordinateBoundingBoxArray`.
 *
 * Equivalent to `coordinateBoundsArray` applied to the transposed bounds
 * `[[x1min, x1max], ..., [xNmin, xNmax]]`.
 *
 * @param box - Two-element tuple `[minCorner, maxCorner]` of equal-length coordinate vectors.
 * @param step - Optional uniform or per-axis step / `{ into: n }` specification.
 * @returns Nested N-dimensional array whose leaves are coordinate tuples `number[]`.
 * @throws TypeError if `box` or `step` has an invalid type.
 * @throws RangeError if corners do not have matching non-zero dimensions or allocation limits are exceeded.
 */
export function coordinateBoundingBoxArray(
  box: readonly [readonly number[], readonly number[]],
  step?: WolframCoordinateStep
): NestedValues<number[]> {
  const boxArr = assertArrayInput<unknown>('coordinateBoundingBoxArray', 'box', box);
  if (boxArr.length !== 2) {
    throw new RangeError(
      'coordinateBoundingBoxArray: box must be a 2-element array [minCorner, maxCorner]'
    );
  }
  const minCorner = assertArrayInput<unknown>('coordinateBoundingBoxArray', 'box[0]', boxArr[0]);
  const maxCorner = assertArrayInput<unknown>('coordinateBoundingBoxArray', 'box[1]', boxArr[1]);
  if (minCorner.length === 0 || minCorner.length !== maxCorner.length) {
    throw new RangeError(
      'coordinateBoundingBoxArray: minCorner and maxCorner must be non-empty arrays of equal length'
    );
  }
  const bounds: Array<[number, number]> = new Array(minCorner.length);
  for (let i = 0; i < minCorner.length; i++) {
    const lo = assertFiniteNumber('coordinateBoundingBoxArray', `box[0][${i}]`, minCorner[i]);
    const hi = assertFiniteNumber('coordinateBoundingBoxArray', `box[1][${i}]`, maxCorner[i]);
    bounds[i] = [lo, hi];
  }
  return coordinateBoundsArray(bounds, step);
}
