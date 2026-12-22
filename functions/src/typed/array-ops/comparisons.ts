/**
 * Tolerance-based approximate equality, exact/broadcast array equality, n-ary ordered
 * comparisons, and MATLAB scalar short-circuit logical OR (`#1608`).
 *
 * Covers:
 * - `isclose`, `allclose` (NumPy `isclose` / `allclose`)
 * - `isapprox` (MATLAB R2024b–R2026b `isapprox`)
 * - `arrayEqual`, `arrayEquiv`, `isequaln` (NumPy `array_equal` / `array_equiv`, MATLAB `isequaln`)
 * - `greater`, `greaterEqual`, `less`, `lessEqual` (Mathematica n-ary chained inequalities)
 * - `shortCircuitOr` (MATLAB scalar-only short-circuit `||`)
 */
import {
  isBigNumber,
  isComplex,
  isFraction,
  type BigNumber,
  type Complex,
  type Fraction,
} from '@danielsimonjr/mathts-core';
import {
  assertFlatNumericOrComplex,
  assertOptionalBoolean,
  assertOptionalPlainOptions,
  broadcastMap,
  broadcastArrayOpsShapes,
  broadcastStrides,
  compareOrderedNumeric,
  describeValueType,
  exactElementEqual,
  isPlainOptionsRecord,
  isScalarNanValue,
  isTruthyElement,
  shapesEqual,
  arrayShapeSize,
  toFlatNd,
  type ArrayOpsInput,
  type NestedValues,
} from './helpers.js';

/** Options for {@link isclose} and {@link allclose} (NumPy conventions). */
export interface ArrayCloseOptions {
  /** Relative tolerance parameter (default `1e-5`). */
  readonly rtol?: number;
  /** Absolute tolerance parameter (default `1e-8`). */
  readonly atol?: number;
  /** Whether `NaN` values compare equal to `NaN` (default `false`). */
  readonly equalNan?: boolean;
}

/** Named tolerance levels for MATLAB-style {@link isapprox}. */
export type ArrayApproxLevel =
  'verytight' | 'very-tight' | 'tight' | 'loose' | 'veryloose' | 'very-loose';

/** Options for MATLAB-style {@link isapprox}. */
export interface ArrayApproxOptions {
  /** Relative tolerance (non-negative finite number). */
  readonly relativeTolerance?: number;
  /** Absolute tolerance (non-negative finite number). */
  readonly absoluteTolerance?: number;
  /** Whether `NaN` values compare equal (`false` by default, matching MATLAB). */
  readonly equalNan?: boolean;
}

/** Parse tolerance options for `isclose` and `allclose` (supports options object or positional args). */
function parseCloseArgs(
  fn: string,
  rtolOrOpts?: number | ArrayCloseOptions,
  atol?: number,
  equalNan?: boolean
): { rtol: number; atol: number; equalNan: boolean } {
  let r = 1e-5;
  let a = 1e-8;
  let eqNan = false;

  if (isPlainOptionsRecord(rtolOrOpts)) {
    if (atol !== undefined || equalNan !== undefined) {
      throw new TypeError(`${fn}: cannot mix options object with positional tolerance arguments`);
    }
    if (rtolOrOpts.rtol !== undefined) {
      if (typeof rtolOrOpts.rtol !== 'number') {
        throw new TypeError(`${fn}: option rtol must be a number`);
      }
      r = rtolOrOpts.rtol;
    }
    if (rtolOrOpts.atol !== undefined) {
      if (typeof rtolOrOpts.atol !== 'number') {
        throw new TypeError(`${fn}: option atol must be a number`);
      }
      a = rtolOrOpts.atol;
    }
    eqNan = assertOptionalBoolean(fn, 'equalNan', rtolOrOpts.equalNan, false);
  } else {
    if (rtolOrOpts !== undefined) {
      if (typeof rtolOrOpts !== 'number') {
        throw new TypeError(`${fn}: rtol must be a number`);
      }
      r = rtolOrOpts;
    }
    if (atol !== undefined) {
      if (typeof atol !== 'number') {
        throw new TypeError(`${fn}: atol must be a number`);
      }
      a = atol;
    }
    if (equalNan !== undefined) {
      if (typeof equalNan !== 'boolean') {
        throw new TypeError(`${fn}: equalNan must be a boolean`);
      }
      eqNan = equalNan;
    }
  }

  if (Number.isNaN(r) || r < 0) {
    throw new RangeError(`${fn}: rtol must be a non-negative number`);
  }
  if (Number.isNaN(a) || a < 0) {
    throw new RangeError(`${fn}: atol must be a non-negative number`);
  }
  return { rtol: r, atol: a, equalNan: eqNan };
}

/** Core scalar NumPy `isclose` comparison supporting real numbers and `Complex`. */
function scalarIsClose(
  a: number | Complex,
  b: number | Complex,
  rtol: number,
  atol: number,
  equalNan: boolean
): boolean {
  if (isComplex(a) || isComplex(b)) {
    const aRe = isComplex(a) ? a.re : a;
    const aIm = isComplex(a) ? a.im : 0;
    const bRe = isComplex(b) ? b.re : b;
    const bIm = isComplex(b) ? b.im : 0;
    const aNaN = Number.isNaN(aRe) || Number.isNaN(aIm);
    const bNaN = Number.isNaN(bRe) || Number.isNaN(bIm);
    if (aNaN || bNaN) {
      return equalNan && aNaN && bNaN;
    }
    const aFin = Number.isFinite(aRe) && Number.isFinite(aIm);
    const bFin = Number.isFinite(bRe) && Number.isFinite(bIm);
    if (!aFin || !bFin) {
      return aRe === bRe && aIm === bIm;
    }
    return Math.hypot(aRe - bRe, aIm - bIm) <= atol + rtol * Math.hypot(bRe, bIm);
  }
  if (Number.isNaN(a) || Number.isNaN(b)) {
    return equalNan && Number.isNaN(a) && Number.isNaN(b);
  }
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return a === b;
  }
  return Math.abs(a - b) <= atol + rtol * Math.abs(b);
}

/**
 * Return a boolean scalar or array where two arrays are element-wise equal within a tolerance,
 * matching `numpy.isclose`.
 *
 * Uses the exact NumPy formula `|a - b| <= atol + rtol * |b|` for finite values
 * (defaults `rtol = 1e-5`, `atol = 1e-8`, `equalNan = false`). Matching signed infinities
 * compare `true`, opposite infinities `false`, and `NaN` values compare `true` only when
 * `equalNan` is `true`. Supports full N-D NumPy broadcasting and `Complex` values.
 *
 * @param a - First numeric or `Complex` scalar or array-like input.
 * @param b - Second numeric or `Complex` scalar or array-like input.
 * @param rtolOrOptions - Relative tolerance number or `{ rtol, atol, equalNan }` options object.
 * @param atol - Optional positional absolute tolerance (when 3rd arg is numeric).
 * @param equalNan - Optional positional `equalNan` flag (when 3rd arg is numeric).
 * @returns Boolean scalar or nested boolean array of broadcasted shape.
 * @throws TypeError if inputs contain non-numeric elements or options have invalid types.
 * @throws RangeError if tolerances are negative/`NaN`, arrays are ragged, or shapes cannot broadcast.
 */
export function isclose(
  a: ArrayOpsInput,
  b: ArrayOpsInput,
  rtolOrOptions?: number | ArrayCloseOptions,
  atol?: number,
  equalNan?: boolean
): NestedValues<boolean> {
  const opts = parseCloseArgs('isclose', rtolOrOptions, atol, equalNan);
  const fA = toFlatNd('isclose', a);
  const fB = toFlatNd('isclose', b);
  const valsA = assertFlatNumericOrComplex('isclose', fA.data);
  const valsB = assertFlatNumericOrComplex('isclose', fB.data);
  return broadcastMap('isclose', [fA, fB], ([ia, ib]) =>
    scalarIsClose(valsA[ia], valsB[ib], opts.rtol, opts.atol, opts.equalNan)
  );
}

/**
 * Return `true` if two arrays are element-wise equal within a tolerance across all elements,
 * matching `numpy.allclose`.
 *
 * Equivalent to checking that every element of `isclose(a, b, ...)` is `true`
 * (returns `true` for empty broadcast-compatible arrays).
 *
 * @param a - First numeric or `Complex` scalar or array-like input.
 * @param b - Second numeric or `Complex` scalar or array-like input.
 * @param rtolOrOptions - Relative tolerance number or `{ rtol, atol, equalNan }` options object.
 * @param atol - Optional positional absolute tolerance.
 * @param equalNan - Optional positional `equalNan` flag.
 * @returns `true` if all broadcasted element pairs are close, else `false`.
 * @throws TypeError if inputs contain non-numeric elements or options have invalid types.
 * @throws RangeError if tolerances are negative/`NaN`, arrays are ragged, or shapes cannot broadcast.
 */
export function allclose(
  a: ArrayOpsInput,
  b: ArrayOpsInput,
  rtolOrOptions?: number | ArrayCloseOptions,
  atol?: number,
  equalNan?: boolean
): boolean {
  const opts = parseCloseArgs('allclose', rtolOrOptions, atol, equalNan);
  const fA = toFlatNd('allclose', a);
  const fB = toFlatNd('allclose', b);
  const valsA = assertFlatNumericOrComplex('allclose', fA.data);
  const valsB = assertFlatNumericOrComplex('allclose', fB.data);
  const targetShape = broadcastArrayOpsShapes('allclose', [fA.shape, fB.shape]);
  const total = arrayShapeSize(targetShape);
  if (total === 0) return true;
  if (targetShape.length === 0) {
    return scalarIsClose(valsA[0], valsB[0], opts.rtol, opts.atol, opts.equalNan);
  }
  const sA = broadcastStrides(fA.shape, targetShape);
  const sB = broadcastStrides(fB.shape, targetShape);
  const rank = targetShape.length;
  const coords = new Array<number>(rank).fill(0);
  for (let flatIdx = 0; flatIdx < total; flatIdx++) {
    let ia = 0;
    let ib = 0;
    for (let d = 0; d < rank; d++) {
      ia += coords[d] * sA[d];
      ib += coords[d] * sB[d];
    }
    if (!scalarIsClose(valsA[ia], valsB[ib], opts.rtol, opts.atol, opts.equalNan)) {
      return false;
    }
    for (let d = rank - 1; d >= 0; d--) {
      coords[d]++;
      if (coords[d] < targetShape[d]) break;
      coords[d] = 0;
    }
  }
  return true;
}

// =============================================================================
// MATLAB isapprox (row 35)
// =============================================================================

const DOUBLE_APPROX_PRESETS: Readonly<Record<ArrayApproxLevel, number>> = {
  verytight: 1e-15,
  'very-tight': 1e-15,
  tight: 1e-12,
  loose: 1e-8,
  veryloose: 1e-3,
  'very-loose': 1e-3,
};

const SINGLE_APPROX_PRESETS: Readonly<Record<ArrayApproxLevel, number>> = {
  verytight: 5e-7,
  'very-tight': 5e-7,
  tight: 1e-6,
  loose: 1e-4,
  veryloose: 1e-2,
  'very-loose': 1e-2,
};

/** Core symmetric MATLAB `isapprox` scalar comparison: `|a - b| <= max(absTol, relTol * max(|a|, |b|))`. */
function scalarIsApprox(
  a: number | Complex,
  b: number | Complex,
  relTol: number,
  absTol: number,
  equalNan: boolean
): boolean {
  if (isComplex(a) || isComplex(b)) {
    const aRe = isComplex(a) ? a.re : a;
    const aIm = isComplex(a) ? a.im : 0;
    const bRe = isComplex(b) ? b.re : b;
    const bIm = isComplex(b) ? b.im : 0;
    const aNaN = Number.isNaN(aRe) || Number.isNaN(aIm);
    const bNaN = Number.isNaN(bRe) || Number.isNaN(bIm);
    if (aNaN || bNaN) {
      return equalNan && aNaN && bNaN;
    }
    const aFin = Number.isFinite(aRe) && Number.isFinite(aIm);
    const bFin = Number.isFinite(bRe) && Number.isFinite(bIm);
    if (!aFin || !bFin) {
      return aRe === bRe && aIm === bIm;
    }
    const diff = Math.hypot(aRe - bRe, aIm - bIm);
    const scale = Math.max(Math.hypot(aRe, aIm), Math.hypot(bRe, bIm));
    return diff <= Math.max(absTol, relTol * scale);
  }
  if (Number.isNaN(a) || Number.isNaN(b)) {
    return equalNan && Number.isNaN(a) && Number.isNaN(b);
  }
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return a === b;
  }
  const diff = Math.abs(a - b);
  const scale = Math.max(Math.abs(a), Math.abs(b));
  return diff <= Math.max(absTol, relTol * scale);
}

/**
 * Determine element-wise approximate equality using MATLAB R2024b+ symmetric tolerance rules
 * (`|A - B| <= max(absTol, relTol * max(|A|, |B|))`).
 *
 * Accepts either a named tolerance level (`'verytight'` default `1e-15`, `'tight'` `1e-12`,
 * `'loose'` `1e-8`, `'veryloose'` `1e-3`; automatically uses single-precision thresholds when
 * either input is a `Float32Array`) OR an options object `{ relativeTolerance, absoluteTolerance, equalNan }`.
 * Matching MATLAB, specifying only `relativeTolerance` sets `absoluteTolerance = 0`, and
 * specifying only `absoluteTolerance` sets `relativeTolerance = 0`.
 *
 * @param a - First numeric or `Complex` scalar or array-like input.
 * @param b - Second numeric or `Complex` scalar or array-like input.
 * @param tolOrOptions - Tolerance preset name or `{ relativeTolerance, absoluteTolerance, equalNan }`.
 * @returns Boolean scalar or nested boolean array of broadcasted shape.
 * @throws TypeError if inputs contain non-numeric elements or tolerance arguments have invalid types.
 * @throws RangeError if preset name is unknown, tolerances are negative/`NaN`, or shapes cannot broadcast.
 */
export function isapprox(
  a: ArrayOpsInput,
  b: ArrayOpsInput,
  tolOrOptions?: ArrayApproxLevel | ArrayApproxOptions
): NestedValues<boolean> {
  const isSingle = a instanceof Float32Array || b instanceof Float32Array;
  const presets = isSingle ? SINGLE_APPROX_PRESETS : DOUBLE_APPROX_PRESETS;
  let relTol = presets.verytight;
  let absTol = presets.verytight;
  let equalNan = false;

  if (typeof tolOrOptions === 'string') {
    if (!Object.hasOwn(presets, tolOrOptions)) {
      throw new RangeError(
        `isapprox: unknown tolerance level '${tolOrOptions}' (expected 'verytight', 'tight', 'loose', or 'veryloose')`
      );
    }
    const tol = presets[tolOrOptions as ArrayApproxLevel];
    relTol = tol;
    absTol = tol;
  } else if (tolOrOptions !== undefined) {
    const opts = assertOptionalPlainOptions('isapprox', tolOrOptions);
    const hasRel = opts?.relativeTolerance !== undefined;
    const hasAbs = opts?.absoluteTolerance !== undefined;
    if (hasRel) {
      if (typeof opts.relativeTolerance !== 'number') {
        throw new TypeError('isapprox: option relativeTolerance must be a number');
      }
      if (Number.isNaN(opts.relativeTolerance) || opts.relativeTolerance < 0) {
        throw new RangeError('isapprox: option relativeTolerance must be a non-negative number');
      }
      relTol = opts.relativeTolerance;
    }
    if (hasAbs) {
      if (typeof opts.absoluteTolerance !== 'number') {
        throw new TypeError('isapprox: option absoluteTolerance must be a number');
      }
      if (Number.isNaN(opts.absoluteTolerance) || opts.absoluteTolerance < 0) {
        throw new RangeError('isapprox: option absoluteTolerance must be a non-negative number');
      }
      absTol = opts.absoluteTolerance;
    }
    // MATLAB rule: setting only one tolerance zeroes the other.
    if (hasRel && !hasAbs) absTol = 0;
    if (hasAbs && !hasRel) relTol = 0;
    equalNan = assertOptionalBoolean('isapprox', 'equalNan', opts?.equalNan, false);
  }

  const fA = toFlatNd('isapprox', a);
  const fB = toFlatNd('isapprox', b);
  const valsA = assertFlatNumericOrComplex('isapprox', fA.data);
  const valsB = assertFlatNumericOrComplex('isapprox', fB.data);
  return broadcastMap('isapprox', [fA, fB], ([ia, ib]) =>
    scalarIsApprox(valsA[ia], valsB[ib], relTol, absTol, equalNan)
  );
}

// =============================================================================
// Exact & broadcast array equality: arrayEqual, arrayEquiv, isequaln (rows 13, 16, 27)
// =============================================================================

/**
 * Return `true` if two arrays have the same shape and exact same elements,
 * matching `numpy.array_equal(a1, a2, equal_nan=...)`.
 *
 * Unlike mathjs `deepEqual`, no numerical tolerance is applied, and `equalNan` controls
 * whether `NaN` values at matching positions compare equal.
 *
 * @param a1 - First scalar, nested array, TypedArray, Matrix, or Tensor.
 * @param a2 - Second scalar, nested array, TypedArray, Matrix, or Tensor.
 * @param equalNanOrOptions - Optional boolean `equalNan` or `{ equalNan?: boolean }` (default `false`).
 * @returns `true` if `a1` and `a2` have identical shape and elements.
 * @throws TypeError if `a1`/`a2` is `null`/`undefined` or option type is invalid.
 * @throws RangeError if either array is ragged.
 */
export function arrayEqual(
  a1: ArrayOpsInput,
  a2: ArrayOpsInput,
  equalNanOrOptions?: boolean | { readonly equalNan?: boolean }
): boolean {
  let equalNan = false;
  if (typeof equalNanOrOptions === 'boolean') {
    equalNan = equalNanOrOptions;
  } else if (equalNanOrOptions !== undefined) {
    const opts = assertOptionalPlainOptions('arrayEqual', equalNanOrOptions);
    equalNan = assertOptionalBoolean('arrayEqual', 'equalNan', opts?.equalNan, false);
  }

  const f1 = toFlatNd('arrayEqual', a1);
  const f2 = toFlatNd('arrayEqual', a2);
  if (!shapesEqual(f1.shape, f2.shape)) return false;
  for (let i = 0; i < f1.data.length; i++) {
    if (!exactElementEqual(f1.data[i], f2.data[i], equalNan)) {
      return false;
    }
  }
  return true;
}

/**
 * Return `true` if input arrays are shape-consistent (broadcast-compatible) and all
 * corresponding broadcasted elements are equal, matching `numpy.array_equiv`.
 *
 * Unlike `arrayEqual`, broadcast-compatible shapes (e.g., `[1, 2]` and `[[1, 2], [1, 2]]`)
 * compare `true`. Incompatible shapes return `false` without throwing. `NaN` never equals `NaN`.
 *
 * @param a1 - First scalar, nested array, TypedArray, Matrix, or Tensor.
 * @param a2 - Second scalar, nested array, TypedArray, Matrix, or Tensor.
 * @returns `true` if broadcast-compatible and element-wise equal, else `false`.
 * @throws TypeError if `a1` or `a2` is `null` or `undefined`.
 * @throws RangeError if either array is ragged.
 */
export function arrayEquiv(a1: ArrayOpsInput, a2: ArrayOpsInput): boolean {
  const f1 = toFlatNd('arrayEquiv', a1);
  const f2 = toFlatNd('arrayEquiv', a2);
  let targetShape: number[];
  try {
    targetShape = broadcastArrayOpsShapes('arrayEquiv', [f1.shape, f2.shape]);
  } catch {
    return false;
  }
  const total = arrayShapeSize(targetShape);
  if (total === 0) return true;
  if (targetShape.length === 0) {
    return exactElementEqual(f1.data[0], f2.data[0], false);
  }
  const s1 = broadcastStrides(f1.shape, targetShape);
  const s2 = broadcastStrides(f2.shape, targetShape);
  const rank = targetShape.length;
  const coords = new Array<number>(rank).fill(0);
  for (let flatIdx = 0; flatIdx < total; flatIdx++) {
    let i1 = 0;
    let i2 = 0;
    for (let d = 0; d < rank; d++) {
      i1 += coords[d] * s1[d];
      i2 += coords[d] * s2[d];
    }
    if (!exactElementEqual(f1.data[i1], f2.data[i2], false)) {
      return false;
    }
    for (let d = rank - 1; d >= 0; d--) {
      coords[d]++;
      if (coords[d] < targetShape[d]) break;
      coords[d] = 0;
    }
  }
  return true;
}

/**
 * Test exact array/scalar equality across two or more inputs while treating `NaN` as equal to `NaN`,
 * matching MATLAB `isequaln(A, B, ...)`.
 *
 * @param a - First value or array.
 * @param b - Second value or array.
 * @param rest - Additional optional values/arrays that must all equal `a`.
 * @returns `true` if all inputs have identical shape and exact elements (with `NaN === NaN`).
 * @throws TypeError if fewer than 2 arguments are provided or any input is `null`/`undefined`.
 * @throws RangeError if any input is a ragged nested array.
 */
export function arrayIsequaln(a: unknown, b: unknown, ...rest: unknown[]): boolean {
  if (a === undefined || b === undefined) {
    throw new TypeError('isequaln: requires at least 2 arguments');
  }
  const first = toFlatNd('isequaln', a);
  const others = [b, ...rest];
  for (let k = 0; k < others.length; k++) {
    const cur = toFlatNd('isequaln', others[k]);
    if (!shapesEqual(first.shape, cur.shape)) return false;
    for (let i = 0; i < first.data.length; i++) {
      if (!exactElementEqual(first.data[i], cur.data[i], true)) {
        return false;
      }
    }
  }
  return true;
}

// =============================================================================
// Mathematica n-ary chained inequalities: greater, greaterEqual, less, lessEqual (rows 32, 33, 42, 43)
// =============================================================================

/** Real ordered numeric scalar accepted by Mathematica-style chained inequalities. */
export type OrderedNumericScalar = number | bigint | BigNumber | Fraction;

/** Evaluate an n-ary chained ordering relation `op(cmp)` across `args`. */
function chainedOrder(
  fn: string,
  args: readonly unknown[],
  acceptsCmp: (cmp: number) => boolean
): boolean {
  if (args.length === 0) return true;
  if (args.length === 1) {
    const v = args[0];
    if (typeof v !== 'number' && typeof v !== 'bigint' && !isBigNumber(v) && !isFraction(v)) {
      throw new TypeError(
        `${fn}: expected real numeric values (number, bigint, BigNumber, or Fraction), got ${describeValueType(v)}`
      );
    }
    return !isScalarNanValue(v);
  }
  // Validate every argument so invalid trailing types always raise TypeError (never silent false).
  for (let i = 0; i < args.length; i++) {
    const v = args[i];
    if (typeof v !== 'number' && typeof v !== 'bigint' && !isBigNumber(v) && !isFraction(v)) {
      throw new TypeError(
        `${fn}: expected real numeric values (number, bigint, BigNumber, or Fraction), got ${describeValueType(v)}`
      );
    }
  }
  for (let i = 0; i < args.length - 1; i++) {
    const cmp = compareOrderedNumeric(fn, args[i], args[i + 1]);
    if (Number.isNaN(cmp) || !acceptsCmp(cmp)) {
      return false;
    }
  }
  return true;
}

/**
 * N-ary chained strict greater-than comparison (`args[0] > args[1] > ... > args[n-1]`),
 * matching Wolfram Language `Greater[x1, x2, ...]`.
 *
 * Returns `true` for 0 arguments or a single non-`NaN` numeric argument; `false` if any
 * argument is `NaN` or any adjacent pair fails `a > b`.
 *
 * @param args - Real numeric scalars (`number`, `bigint`, `BigNumber`, or `Fraction`).
 * @returns `true` if strictly decreasing across all arguments.
 * @throws TypeError if any argument is not a real ordered numeric scalar.
 */
export function greater(...args: OrderedNumericScalar[]): boolean {
  return chainedOrder('greater', args, (cmp) => cmp > 0);
}

/**
 * N-ary chained greater-than-or-equal comparison (`args[0] >= args[1] >= ... >= args[n-1]`),
 * matching Wolfram Language `GreaterEqual[x1, x2, ...]`.
 *
 * @param args - Real numeric scalars (`number`, `bigint`, `BigNumber`, or `Fraction`).
 * @returns `true` if monotonically non-increasing across all arguments.
 * @throws TypeError if any argument is not a real ordered numeric scalar.
 */
export function greaterEqual(...args: OrderedNumericScalar[]): boolean {
  return chainedOrder('greaterEqual', args, (cmp) => cmp >= 0);
}

/**
 * N-ary chained strict less-than comparison (`args[0] < args[1] < ... < args[n-1]`),
 * matching Wolfram Language `Less[x1, x2, ...]`.
 *
 * @param args - Real numeric scalars (`number`, `bigint`, `BigNumber`, or `Fraction`).
 * @returns `true` if strictly increasing across all arguments.
 * @throws TypeError if any argument is not a real ordered numeric scalar.
 */
export function less(...args: OrderedNumericScalar[]): boolean {
  return chainedOrder('less', args, (cmp) => cmp < 0);
}

/**
 * N-ary chained less-than-or-equal comparison (`args[0] <= args[1] <= ... <= args[n-1]`),
 * matching Wolfram Language `LessEqual[x1, x2, ...]`.
 *
 * @param args - Real numeric scalars (`number`, `bigint`, `BigNumber`, or `Fraction`).
 * @returns `true` if monotonically non-decreasing across all arguments.
 * @throws TypeError if any argument is not a real ordered numeric scalar.
 */
export function lessEqual(...args: OrderedNumericScalar[]): boolean {
  return chainedOrder('lessEqual', args, (cmp) => cmp <= 0);
}

// =============================================================================
// MATLAB Short-Circuit || (row 24)
// =============================================================================

/** Scalar or lazy thunk operand accepted by {@link shortCircuitOr}. */
export type ShortCircuitOperand = ArrayOpsInput | (() => ArrayOpsInput);

/** Convert a single evaluated operand to a MATLAB logical scalar, rejecting non-scalars and NaN. */
function toMatlabLogicalScalar(fn: string, raw: unknown): boolean {
  const val = typeof raw === 'function' ? (raw as () => unknown)() : raw;
  if (val === null || val === undefined) {
    throw new TypeError(`${fn}: operands must be convertible to logical scalar values`);
  }
  const flat = toFlatNd(fn, val);
  if (flat.data.length !== 1) {
    throw new TypeError(
      `${fn}: operands to the short-circuit || operator must be convertible to logical scalar values`
    );
  }
  const leaf = flat.data[0];
  if (typeof leaf === 'string') {
    throw new TypeError(
      `${fn}: operands to the short-circuit || operator must be convertible to logical scalar values`
    );
  }
  if (isScalarNanValue(leaf)) {
    throw new RangeError(`${fn}: NaN values cannot be converted to logical scalars`);
  }
  if (
    typeof leaf !== 'boolean' &&
    typeof leaf !== 'number' &&
    typeof leaf !== 'bigint' &&
    !isComplex(leaf) &&
    !isBigNumber(leaf) &&
    !isFraction(leaf)
  ) {
    throw new TypeError(
      `${fn}: operands to the short-circuit || operator must be convertible to logical scalar values`
    );
  }
  return isTruthyElement(leaf);
}

/**
 * MATLAB scalar-only short-circuit logical OR (`a || b || ...`).
 *
 * Evaluates operands left-to-right (invoking lazy `() => value` thunks on demand) and
 * immediately returns `true` as soon as a truthy scalar operand is encountered without
 * evaluating subsequent thunks. Unlike element-wise `or`, any evaluated non-scalar array/matrix
 * throws a `TypeError`, and any evaluated `NaN` throws a `RangeError` (matching MATLAB).
 *
 * @param a - First scalar value or lazy thunk.
 * @param b - Second scalar value or lazy thunk.
 * @param rest - Optional additional scalar values or lazy thunks.
 * @returns `true` if any evaluated operand is truthy, else `false`.
 * @throws TypeError if fewer than 2 arguments are provided or an evaluated operand is non-scalar.
 * @throws RangeError if an evaluated operand is `NaN` or a ragged array.
 */
export function shortCircuitOr(
  a: ShortCircuitOperand,
  b: ShortCircuitOperand,
  ...rest: ShortCircuitOperand[]
): boolean {
  if (arguments.length < 2) {
    throw new TypeError('shortCircuitOr: requires at least 2 operands');
  }
  if (toMatlabLogicalScalar('shortCircuitOr', a)) return true;
  if (toMatlabLogicalScalar('shortCircuitOr', b)) return true;
  for (let i = 0; i < rest.length; i++) {
    if (toMatlabLogicalScalar('shortCircuitOr', rest[i])) return true;
  }
  return false;
}
