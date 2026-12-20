import { createCompatFilledShape } from '../matrix/compat-filled-shape.js';
import type { CompatComplexValue } from '../complex/complex-class.js';
import { withNamedTypedErrors } from '../errors/error-mapping.js';
import { withCompatArity } from '../instance/constructors-without-new.js';
import {
  copyDispatchProperties,
  setFunctionMetadata,
  withTypedSurface,
} from '../function-metadata.js';
import { namedCompatSin as _sin, namedCompatCos as _cos } from '../complex/named-complex-trig.js';
import { compatDecimalResult, type CompatBigNumberInstance } from '../bignumber/bignumber.js';
import type {
  CollectionMatrix,
  CompatMatrixFactory,
  MathArray,
} from '../types/collection-types.js';
import {
  createCompatStd,
  createCompatVariance,
  type CompatStd,
  type CompatVariance,
} from '../types/compat-dispersion-types.js';
import {
  createCompatExtremum,
  createCompatSum,
  type CompatExtremum,
  type CompatSum,
} from '../types/compat-statistics-types.js';
import { keepSurface, tooFewArgumentsError, tooManyArgumentsError } from '../parity/parity-g02.js';
/**
 * mathjs Compatibility Shims
 *
 * Provides mathjs-compatible API wrappers around MathTS functions.
 * This allows gradual migration from mathjs to MathTS.
 *
 * @packageDocumentation
 */

import {
  Complex,
  Fraction,
  BigNumber,
  I,
  isComplex,
  isFraction,
  isBigNumber,
  isNumber,
  LN2 as CORE_LN2,
  LN10 as CORE_LN10,
  LOG2E as CORE_LOG2E,
  LOG10E as CORE_LOG10E,
  SQRT2 as CORE_SQRT2,
  SQRT1_2 as CORE_SQRT1_2,
} from '@danielsimonjr/mathts-core';
import type { Dual, TypedFunction, UnitInstance } from '@danielsimonjr/mathts-core';
import type {
  BridgeMatrix,
  ElementwiseLeaf,
  NumberTypedArray,
  PublicCos,
  PublicMean,
  PublicSin,
  PublicTan,
} from '@danielsimonjr/mathts-functions';

import { compatFractionFnExport, type CompatFractionFn } from '../fraction/compat-fraction.js';
import {
  isCompatFractionValue,
  compatFractionClass,
  type CompatFractionValue,
} from '../fraction/fraction-class.js';
import {
  add as _add,
  subtract as _subtract,
  multiply as _multiply,
  multiplyScalar as _multiplyScalar,
  dotMultiply as _dotMultiply,
  number as _number,
  divide as _divide,
  inv as _inv,
  abs as _abs,
  atan2 as _atan2,
  sum as _sum,
  mean as _mean,
  std as _std,
  variance as _variance,
  min as _min,
  max as _max,
  round as _round,
  floor as _floor,
  ceil as _ceil,
  identity as _identityFactory,
  matrix as _factoryMatrix,
  sparse as _factorySparse,
  det as _det,
  complex as _complex,
  isComplex as _isComplex,
  isPositive as _isPositive,
  isNegative as _isNegative,
  isInteger as _isInteger,
  isZero as _isZero,
} from '@danielsimonjr/mathts-functions';
import {
  factory_subtract as _factorySubtract,
  factory_divide as _factoryDivide,
  factory_pow as _factoryPow,
  factory_exp as _exp,
  factory_log as _log,
  factory_tan as _tan,
  factory_asin as _asin,
  factory_acos as _acos,
  factory_atan as _atan,
  factory_round as _factoryRound,
  factory_floor as _factoryFloor,
  factory_ceil as _factoryCeil,
  factory_transpose as _transpose,
  factory_compatBridge,
  factory_fix as _factoryFix,
} from '@danielsimonjr/mathts-functions/internal/factories';
import { inheritMatrixDatatype, promoteToCompatMatrix } from '../matrix/compat-matrix-promotion.js';
import {
  createCompatMatrixFactory,
  createCompatSparseFactory,
} from '../matrix/compat-matrix-factory.js';
import { compatMatrixConstructors, instanceSymbols } from '../instance/instance-symbols.js';
import {
  wrapUnaryForCompatFraction,
  compatFractionIsInteger,
  compatFractionIsNegative,
  compatFractionIsPositive,
  compatFractionIsPrime,
  compatFractionIsZero,
} from '../fraction/fraction-unary-predicates.js';
import { UNARY_NUMBER_FAST_PATH, type UnaryNumberFastPath } from '../dispatch/number-fast-path.js';
import { sanitizeSparseNestedInput } from '../matrix/compat-sparse-matrix.js';
import {
  DenseMatrix,
  SparseMatrix,
  isDenseMatrix,
  isSparseMatrix,
  add as _matAdd,
  subtract as _matSubtract,
  multiply as _matMultiply,
} from '@danielsimonjr/mathts-matrix';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { CompatComplexBase, toCompatComplex } from '../complex/complex-prototype.js';
import { createDefaultCompatRegistry } from '../dispatch/compat-dispatch-registry.js';

// =============================================================================
// Type Creation Shims (mathjs-style factory functions)
// =============================================================================

const compatComplex = /* #__PURE__ */ factory_compatBridge.compatFactoryExports().createComplex({
  typed: createDefaultCompatRegistry(instanceSymbols.BigNumber),
  Complex: CompatComplexBase,
});

/**
 * Create a complex number (mathjs-compatible)
 * @example
 * complex(3, 4)  // Complex(3, 4)
 * complex(5)     // Complex(5, 0)
 * complex('3+4i') // Complex(3, 4)
 *
 * No argument gives Complex.ZERO and a local Complex is cloned. The compatibility registry dispatches the other inputs: a BigNumber, Fraction, bigint, boolean, {re, im}, {r, phi}, Array or
 * Matrix converts, and an invalid part or a third argument throws a TypeError, as in mathjs.
 * The call shape `(value, index, collection)` converts the value, so `[1, 2].map(complex)` works.
 */
function compatComplexImpl(coordinates: CompatPolarCoordinates): CompatComplexValue;
function compatComplexImpl(values: readonly unknown[]): MathArray<CompatComplexValue>;
function compatComplexImpl(values: CompatMatrixValue): CollectionMatrix<CompatComplexValue>;
function compatComplexImpl(
  re?: number | string | Complex,
  im?: number,
  ...rest: unknown[]
): CompatComplexValue;
function compatComplexImpl(re?: unknown, im?: unknown, ...rest: unknown[]): unknown {
  // A Complex from a second copy of core keeps its original class (#1033).
  if (arguments.length === 1 && isComplex(re) && !(re instanceof Complex)) return re;
  if (rest.length === 1 && typeof im === 'number' && Array.isArray(rest[0])) {
    return toCompatComplex(Reflect.apply(_complex, undefined, [re, im, rest[0]]));
  }
  return Reflect.apply(compatComplex, undefined, arguments);
}

export const complex = withTypedSurface(compatComplexImpl, compatComplex);

/** Radius and angle in radians, as returned by a native complex value. */
type CompatPolarCoordinates = ReturnType<Complex['toPolar']>;
export type { CompatPolarCoordinates as PolarCoordinates };

/** The call forms of the compat {@link fraction}. */
type CompatFraction = CompatFractionFn;

/**
 * Create a fraction (mathjs-compatible)
 * @example
 * fraction(1, 2)   // Fraction(1, 2)
 * fraction('1/2')  // Fraction(1, 2)
 * fraction(0.5)    // Fraction(1, 2)
 * fraction(null) // Fraction(0, 1)
 *
 * The compatibility fraction factory uses typed dispatch, so `map(x, fraction)`, `matrix.map(fraction)` and `evaluate` pass the value
 * alone and not the index as the denominator (#1160). A Fraction of a second copy of core is
 * returned unchanged (#1033), and a BigNumber, a bigint, null, an object `{ n, d }`, a Unit, an
 * Array and a Matrix convert, as in mathjs.
 */
export const fraction: CompatFraction = compatFractionFnExport;

const compatBignumber = /* #__PURE__ */ withNamedTypedErrors(
  /* #__PURE__ */ factory_compatBridge.compatFactoryExports().createBignumber({
    typed: /* #__PURE__ */ factory_compatBridge.createCompatTyped(),
    BigNumber: instanceSymbols.BigNumber,
  })
);

/**
 * Create a BigNumber (mathjs-compatible). An Array or a Matrix converts element by element,
 * a Unit converts its value, and no value gives 0.
 * @example
 * bignumber('123.456')
 * bignumber(123)
 * bignumber([1, 2]) // [BigNumber 1, BigNumber 2]
 */
export function bignumber(value: readonly unknown[]): MathArray<CompatBigNumberInstance>;
export function bignumber(value: CompatMatrixValue): CollectionMatrix<CompatBigNumberInstance>;
export function bignumber(value: { readonly isUnit: boolean }): unknown;
export function bignumber(
  value?: number | string | bigint | boolean | null | BigNumber | Fraction
): CompatBigNumberInstance;
export function bignumber(value?: unknown, _second?: unknown): unknown {
  if (arguments.length > 1) return compatBignumber(...arguments);
  if (arguments.length === 0) return new instanceSymbols.BigNumber(0);
  if (value instanceof instanceSymbols.BigNumber) {
    return value;
  }
  if (typeof value === 'bigint') {
    return new instanceSymbols.BigNumber(value.toString());
  }
  return compatDecimalResult(compatBignumber(value));
}

copyDispatchProperties(bignumber, compatBignumber);

/** Matrix values returned from the compat `matrix` shim (native, or the bridge matrix of `functions`). */
export type CompatMatrixValue = DenseMatrix | SparseMatrix | BridgeMatrix;

/** mathjs bridge matrix from `functions` factories (`prototype.isMatrix === true`). */
function isCompatBridgeMatrix(x: unknown): boolean {
  if (isDenseMatrix(x) || isSparseMatrix(x)) {
    return true;
  }
  if (typeof x === 'object' && x !== null) {
    const proto: unknown = Object.getPrototypeOf(x);
    return (
      typeof proto === 'object' && proto !== null && 'isMatrix' in proto && proto.isMatrix === true
    );
  }
  return false;
}

/**
 * Create a matrix (mathjs-compatible)
 * @example
 * matrix([[1,2],[3,4]])
 * matrix([1,2])            // a 1-D matrix of size [2]
 * matrix([[1,2],[3,4]], 'sparse')
 * matrix(sparseMatrix, 'dense')
 */
const _compatMatrixImpl = createCompatMatrixFactory((...args: unknown[]) => {
  if (args.length === 1 && Array.isArray(args[0])) {
    return _factoryMatrix(sanitizeSparseNestedInput(args[0]));
  }
  return Reflect.apply(_factoryMatrix, undefined, args);
}, compatMatrixConstructors);

const _compatSparseImpl = createCompatSparseFactory((...args: unknown[]) => {
  if (args.length >= 1 && Array.isArray(args[0])) {
    return _factorySparse(sanitizeSparseNestedInput(args[0]));
  }
  return Reflect.apply(_factorySparse, undefined, args);
}, compatMatrixConstructors);

export const matrix: CompatMatrixFactory = setFunctionMetadata(
  withTypedSurface(_compatMatrixImpl, _factoryMatrix),
  'length',
  2
);

/**
 * Create a sparse matrix (mathjs-compatible)
 */
export const sparse: typeof _factorySparse = setFunctionMetadata(_compatSparseImpl, 'length', 2);

type TypedSource = ((...args: never[]) => unknown) & {
  signatures: Record<string, (...args: never[]) => unknown>;
};

/** Callable compatibility shim carrying the source function's `signatures` map. */
type CompatTypedFunction = ((...args: unknown[]) => unknown) & Pick<TypedFunction, 'signatures'>;

/**
 * One-argument shim with the same number fast path as `add` (#735, #889). A number
 * argument inside `inReal` takes `fastNumber` directly. Every other input (Complex,
 * BigNumber, matrices, out-of-domain reals that return Complex) goes to the typed function.
 */
const makeUnaryFastPath = (scalarFn: TypedSource, fp: UnaryNumberFastPath): CompatTypedFunction => {
  const fast = function (x?: unknown): unknown {
    if (arguments.length === 1 && typeof x === 'number' && fp.inReal(x)) {
      return fp.fastNumber(x);
    }
    return toCompatComplex(Reflect.apply(scalarFn, undefined, arguments));
  };
  return withTypedSurface(fast, scalarFn);
};

const makeUnaryTrigFastPath = (scalarFn: TypedSource, fp: UnaryNumberFastPath): PublicSin => {
  function fast(a: number): number;
  function fast(a: Complex): Complex;
  function fast(a: BigNumber): BigNumber;
  function fast(a: Dual): Dual;
  function fast(a: UnitInstance): number | Complex | BigNumber;
  function fast(a: NumberTypedArray): Float64Array;
  function fast(a: number[]): number[];
  function fast(a: number[][]): number[][];
  function fast(a: readonly ElementwiseLeaf[]): unknown[];
  function fast(a: DenseMatrix): DenseMatrix;
  function fast(a: SparseMatrix): SparseMatrix;
  function fast(a: Fraction): number;
  function fast(x?: unknown): unknown {
    if (arguments.length === 1 && typeof x === 'number' && fp.inReal(x)) {
      return fp.fastNumber(x);
    }
    return toCompatComplex(Reflect.apply(scalarFn, undefined, arguments));
  }
  return withTypedSurface(fast, scalarFn);
};

/** Bridges a mathjs fraction.js value into a MathTS core `Fraction` for matrix internals. */
export function compatFractionToCoreFraction(v: CompatFractionValue): Fraction {
  const s = typeof v.s === 'bigint' ? v.s : BigInt(v.s);
  const n = typeof v.n === 'bigint' ? v.n : BigInt(v.n);
  const d = typeof v.d === 'bigint' ? v.d : BigInt(v.d);
  return new Fraction(s < 0n ? -n : n, d);
}

/** Bridges a MathTS core `Fraction` into the bundled mathjs fraction.js class. */
export function coreFractionToCompatFraction(v: Fraction): CompatFractionValue {
  return new compatFractionClass(v.numerator, v.denominator);
}

/**
 * Old name of {@link compatFractionToCoreFraction}.
 *
 * @deprecated Use {@link compatFractionToCoreFraction}.
 */
export const mathjsToCoreFraction = compatFractionToCoreFraction;

/**
 * Old name of {@link coreFractionToCompatFraction}.
 *
 * @deprecated Use {@link coreFractionToCompatFraction}.
 */
export const coreFractionToMathjs = coreFractionToCompatFraction;

function namedFractionPredicate(
  fn: TypedSource,
  predicate: Parameters<typeof wrapUnaryForCompatFraction>[1]
): CompatTypedFunction {
  return withNamedTypedErrors(wrapUnaryForCompatFraction(fn, predicate));
}

/** MathJS fraction.js predicate parity (#1779). */
export const isPositive = /* #__PURE__ */ namedFractionPredicate(
  _isPositive,
  compatFractionIsPositive
);
export const isNegative = /* #__PURE__ */ namedFractionPredicate(
  _isNegative,
  compatFractionIsNegative
);
export const isInteger = /* #__PURE__ */ namedFractionPredicate(
  _isInteger,
  compatFractionIsInteger
);
export const isPrime = /* #__PURE__ */ namedFractionPredicate(
  factory_compatBridge.isPrime,
  compatFractionIsPrime
);
export const isZero = /* #__PURE__ */ namedFractionPredicate(_isZero, compatFractionIsZero);
// =============================================================================
// Trigonometric Function Shims
// =============================================================================

export const sin: PublicSin = makeUnaryTrigFastPath(_sin, UNARY_NUMBER_FAST_PATH.sin);
export const cos: PublicCos = makeUnaryTrigFastPath(_cos, UNARY_NUMBER_FAST_PATH.cos);
export const tan: PublicTan = makeUnaryTrigFastPath(_tan, UNARY_NUMBER_FAST_PATH.tan);

// Inverse trig — delegate to functions typed implementations (complex promotion).
// asin and acos leave the real domain [-1, 1] to the typed function (it returns Complex there).
export const asin = makeUnaryFastPath(_asin, UNARY_NUMBER_FAST_PATH.asin);
export const acos = makeUnaryFastPath(_acos, UNARY_NUMBER_FAST_PATH.acos);
export const atan = makeUnaryFastPath(_atan, UNARY_NUMBER_FAST_PATH.atan);
export const atan2: TypedFunction = _atan2;

// =============================================================================
// Statistical Function Shims
// =============================================================================

export const sum: CompatSum = createCompatSum(_sum);
export const mean: PublicMean = _mean;

/**
 * The variance of the values in the data. This is the functions implementation: it defaults to
 * the unbiased divisor (N - 1), as mathjs does, and it takes the dimension, the variadic form
 * and BigNumber data. Subnormal squares and squares that overflow keep every digit (#1280).
 */
export const variance: CompatVariance = createCompatVariance(_variance);

/**
 * The standard deviation of the values in the data. This is the functions implementation, with
 * the same arguments as {@link variance}.
 */
export const std: CompatStd = createCompatStd(function (...args: unknown[]): unknown {
  const result: unknown = Reflect.apply(_std, undefined, args);
  // A matrix operand makes the result a collection; re-box it with the storage
  // of the operand. The varargs dispatch (#1550) may nest the argument list one
  // level, so look through one level of arrays for the operand.
  const source = args
    .flat()
    .find((a) => typeof a === 'object' && a !== null && isCompatBridgeMatrix(a));
  if (!Array.isArray(result) || source === undefined) return result;
  const sparse =
    isSparseMatrix(source) ||
    (typeof source === 'object' &&
      source !== null &&
      'storage' in source &&
      typeof source.storage === 'function' &&
      source.storage() === 'sparse');
  return _factoryMatrix(result, sparse ? 'sparse' : 'dense');
}, _std);
export const min: CompatExtremum = createCompatExtremum(_min);
export const max: CompatExtremum = createCompatExtremum(_max);

// =============================================================================
// Complex-specific Shims
// =============================================================================

type ComplexProjection = {
  (value: Complex | number): number;
  (value: readonly unknown[]): unknown[];
  (value: unknown): unknown;
};

type ComplexConjugate = {
  (value: Complex): Complex;
  (value: number): number;
  (value: readonly unknown[]): unknown[];
  (value: unknown): unknown;
};

function createComplexConjugate(source: (...args: never[]) => unknown): ComplexConjugate {
  function fn(value: Complex): Complex;
  function fn(value: number): number;
  function fn(value: readonly unknown[]): unknown[];
  function fn(value: unknown): unknown;
  function fn(...args: unknown[]): unknown {
    return Reflect.apply(source, undefined, args);
  }
  return withTypedSurface(fn, source);
}

function createComplexProjection(source: (...args: never[]) => unknown): ComplexProjection {
  function fn(value: Complex | number): number;
  function fn(value: readonly unknown[]): unknown[];
  function fn(value: unknown): unknown;
  function fn(...args: unknown[]): unknown {
    return Reflect.apply(source, undefined, args);
  }
  return withTypedSurface(fn, source);
}

/** Complex conjugate applied elementwise to collections. */
export const conj: ComplexConjugate = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ createComplexConjugate(
    /* #__PURE__ */ withNamedTypedErrors(factory_compatBridge.conj)
  )
);

/** Real part applied elementwise to collections. */
export const re: ComplexProjection = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ createComplexProjection(
    /* #__PURE__ */ withNamedTypedErrors(factory_compatBridge.re)
  )
);

/** Imaginary part applied elementwise to collections. */
export const im: ComplexProjection = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ createComplexProjection(
    /* #__PURE__ */ withNamedTypedErrors(factory_compatBridge.im)
  )
);

/** Complex phase applied elementwise to collections. */
export const arg: ComplexProjection = /* #__PURE__ */ createComplexProjection(
  factory_compatBridge.arg
);

// =============================================================================
// Matrix-specific Shims
// =============================================================================

type MatrixScalar = number | bigint | boolean | string | null | BigNumber | Complex | Fraction;

/** Transpose native matrices with their own backend and other values with the mathjs factory. */
export function transpose<T extends MatrixScalar>(m: T): T;
export function transpose<T>(m: T[]): T[];
export function transpose(m: CompatMatrixValue): CompatMatrixValue;
export function transpose(m: unknown): unknown {
  // #1587: mathjs transpose takes exactly one argument.
  if (arguments.length < 1) throw tooFewArgumentsError('transpose', arguments.length);
  if (arguments.length > 1) {
    throw tooManyArgumentsError('transpose', 1, arguments.length);
  }
  if (isDenseMatrix(m) || isSparseMatrix(m)) {
    return promoteToCompatMatrix(inheritMatrixDatatype(m.transpose(), [m]));
  }
  const t = _transpose(m);
  return promoteToCompatMatrix(inheritMatrixDatatype(t, [m]));
}

/** Compute the determinant with typed scalar arithmetic, preserving fractional and complex values. */
export function det(m: DenseMatrix | number[][]): number;
export function det<T extends MatrixScalar>(m: T): T;
export function det(m: unknown): ReturnType<typeof _det>;
export function det(m: unknown): unknown {
  // #1587: mathjs det takes exactly one argument.
  if (arguments.length < 1) throw tooFewArgumentsError('det', arguments.length);
  if (arguments.length > 1) {
    throw tooManyArgumentsError('det', 1, arguments.length);
  }
  if (isSparseMatrix(m)) throw new TypeError('Expected DenseMatrix or 2D array');
  if (isDenseMatrix(m)) {
    if (m.rows !== m.cols) throw notSquareError('Determinant requires a square matrix');
    return _det(m.toArray());
  }
  return _det(m);
}

/**
 * Identity matrix (mathjs-compatible).
 *
 * #1550: the mathjs-shaped factory — `identity(m, n)` is m×n, `identity()` is an
 * empty DenseMatrix and `identity([m, n])` an Array, as in mathjs.
 */
export const identity: CompatTypedFunction = _identityFactory;

/**
 * Zeros (mathjs-compatible).
 *
 * #1550: the mathjs-shaped factory. `zeros(n)` is a DenseMatrix of size `[n]`
 * (mathjs returns a Matrix under the default `matrix: 'Matrix'` config), and
 * every other form — an Array size, three or more sizes, a trailing format —
 * goes to the same factory, which returns the mathjs shape.
 */
export const zeros: CompatTypedFunction = /* #__PURE__ */ createCompatFilledShape('zeros', 0);

/**
 * Ones (mathjs-compatible).
 *
 * #1550: the mathjs-shaped factory, with the same forms as {@link zeros}.
 */
export const ones: CompatTypedFunction = /* #__PURE__ */ createCompatFilledShape('ones', 1);

function isCallable(value: unknown): value is (...args: never[]) => unknown {
  return typeof value === 'function';
}

function createCompatSize(): (value: unknown) => unknown {
  const typed = createDefaultCompatRegistry(instanceSymbols.BigNumber);
  if (!isCallable(typed)) {
    throw new TypeError('typed is not a function');
  }
  const sizeOf = factory_compatBridge.compatFactoryExports().createSize({ typed });
  const dispatch: unknown = Reflect.apply(typed, undefined, ['size', sizeOf.signatures]);
  if (!isCallable(dispatch)) {
    throw new TypeError('dispatch is not a function');
  }
  const dispatchFn = dispatch;
  return keepSurface(dispatchFn, (...args: unknown[]): unknown =>
    args.length === 1 ? sizeOf(args[0]) : Reflect.apply(dispatchFn, undefined, args)
  );
}

/** Return the dimensions of a scalar, string, array, or matrix. */
export const size = /* #__PURE__ */ createCompatSize();

// =============================================================================
// Type Checking Shims
// =============================================================================

/**
 * Return `true` when the value’s prototype carries the Complex marker.
 *
 * @param x - The value to check.
 * @returns `true` if `x` is a Complex.
 */
export const isComplex_ = /* #__PURE__ */ Object.defineProperty(
  function isComplex_(x: unknown): x is Complex {
    return x !== CompatComplexBase.prototype && _isComplex(x);
  },
  'name',
  { value: 'isComplex' }
);

/**
 * Return `true` if `x` is a Fraction. This shim calls the core `isFraction` check.
 *
 * @param x - The value to check.
 * @returns `true` if `x` is a Fraction.
 */
export function isFraction_(x: unknown): x is Fraction | CompatFractionValue {
  return isFraction(x) || isCompatFractionValue(x);
}
setFunctionMetadata(isFraction_, 'name', 'isFraction');

function isDecimalJsInstance(x: unknown): boolean {
  if (typeof x !== 'object' || x === null || !('constructor' in x)) return false;
  const ctor: unknown = x.constructor;
  return (
    (typeof ctor === 'function' || (typeof ctor === 'object' && ctor !== null)) &&
    'isDecimal' in ctor &&
    typeof ctor.isDecimal === 'function' &&
    ctor.isDecimal(x) === true
  );
}

/**
 * Return `true` if `x` is a BigNumber. This shim calls the core `isBigNumber` check.
 *
 * @param x - The value to check.
 * @returns `true` if `x` is a BigNumber.
 */
export function isBigNumber_(x: unknown): x is BigNumber {
  return isBigNumber(x) || isDecimalJsInstance(x);
}
setFunctionMetadata(isBigNumber_, 'name', 'isBigNumber');

/**
 * Return `true` if `x` is a number. This shim calls the core `isNumber` check.
 *
 * @param x - The value to check.
 * @returns `true` if `x` is a number.
 */
export function isNumber_(x: unknown): x is number {
  return isNumber(x);
}
setFunctionMetadata(isNumber_, 'name', 'isNumber');

/**
 * Return `true` if `x` is a DenseMatrix or a SparseMatrix instance.
 *
 * A nested array gives `false`.
 *
 * @param x - The value to check.
 * @returns `true` if `x` is a DenseMatrix or a SparseMatrix.
 */
export function isMatrix(x: unknown): x is DenseMatrix | SparseMatrix {
  return isCompatBridgeMatrix(x);
}

// =============================================================================
// Constants (mathjs-compatible)
// =============================================================================

// The compat Complex class: its arithmetic is the complex.js arithmetic of mathjs (#1787).
export const i = toCompatComplex(I);
export const pi = Math.PI;
export const e = Math.E;
export const phi = (1 + Math.sqrt(5)) / 2; // Golden ratio
export const tau = 2 * Math.PI;
export const LN2 = CORE_LN2;
export const LN10 = CORE_LN10;
export const LOG2E = CORE_LOG2E;
export const LOG10E = CORE_LOG10E;
export const SQRT2 = CORE_SQRT2;
export const SQRT1_2 = CORE_SQRT1_2;
export const Infinity_ = Infinity;
export const NaN_ = NaN;

// =============================================================================
// Export all shims
// =============================================================================
