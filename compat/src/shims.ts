import { createCompatFilledShape } from './compat-filled-shape.js';
import type { MathjsComplexValue } from './mathjs-complex-class.js';
import { withNamedTypedErrors } from './error-mapping.js';
import { withMathjsArity } from './constructors-without-new.js';
import {
  copyDispatchProperties,
  setFunctionMetadata,
  withTypedSurface,
} from './function-metadata.js';
import { namedCompatSin as _sin, namedCompatCos as _cos } from './named-complex-trig.js';
import { compatDecimalResult, type CompatBigNumberInstance } from './bignumber.js';
import type { CompatMatrixFactory, MathArray, MathScalarType } from './collection-types.js';
import type { CompatSum } from './compat-statistics-types.js';
import { keepSurface, tooFewArgumentsError, tooManyArgumentsError } from './mathjs-parity-g02.js';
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
import type { TypedFunction } from '@danielsimonjr/mathts-core';
import type {
  BridgeMatrix,
  PublicCos,
  PublicMean,
  PublicSin,
  PublicTan,
} from '@danielsimonjr/mathts-functions';

import { compatFractionFnExport, type CompatFractionFn } from './mathjs-compat-fraction.js';
import {
  isMathjsFraction,
  mathjsFractionClass,
  type MathjsFraction,
} from './mathjs-fraction-class.js';
import {
  add as _add,
  subtract as _subtract,
  factory_subtract as _factorySubtract,
  multiply as _multiply,
  multiplyScalar as _multiplyScalar,
  dotMultiply as _dotMultiply,
  number as _number,
  divide as _divide,
  factory_divide as _factoryDivide,
  inv as _inv,
  factory_pow as _factoryPow,
  abs as _abs,
  factory_exp as _exp,
  factory_log as _log,
  factory_tan as _tan,
  factory_asin as _asin,
  factory_acos as _acos,
  factory_atan as _atan,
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
  factory_round as _factoryRound,
  factory_floor as _factoryFloor,
  factory_ceil as _factoryCeil,
  identity as _identityFactory,
  matrix as _factoryMatrix,
  sparse as _factorySparse,
  factory_transpose as _transpose,
  det as _det,
  factory_compatBridge,
  complex as _complex,
  isComplex as _isComplex,
  isPositive as _isPositive,
  isNegative as _isNegative,
  isInteger as _isInteger,
  isZero as _isZero,
  factory_fix as _factoryFix,
} from '@danielsimonjr/mathts-functions';
import { inheritMatrixDatatype, promoteToCompatMatrix } from './compat-matrix-model.js';
import { createCompatMatrixFactory, createCompatSparseFactory } from './compat-matrix-factory.js';
import { compatMatrixConstructors, instanceSymbols } from './instance-symbols.js';
import {
  wrapUnaryForMathjsFraction,
  compatFractionIsInteger,
  compatFractionIsNegative,
  compatFractionIsPositive,
  compatFractionIsPrime,
  compatFractionIsZero,
} from './mathjs-fraction-unary-predicates.js';
import { UNARY_NUMBER_FAST_PATH, type UnaryNumberFastPath } from './unary-fast-path.js';
import { sanitizeSparseNestedInput } from './compat-sparse-matrix.js';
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
import { CompatComplexBase, toCompatComplex } from './mathjs-complex-prototype.js';
import { createDefaultCompatRegistry } from './compat-dispatch-registry.js';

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
export const complex = withTypedSurface(function complex(
  re?: number | string | Complex,
  im?: number,
  ...rest: unknown[]
): Complex {
  // A Complex from a second copy of core keeps its original class (#1033).
  if (arguments.length === 1 && isComplex(re) && !(re instanceof Complex)) return re as Complex;
  if (rest.length === 1 && typeof im === 'number' && Array.isArray(rest[0])) {
    return toCompatComplex((_complex as (...a: unknown[]) => Complex)(re, im, rest[0]));
  }
  return Reflect.apply(compatComplex, undefined, arguments) as Complex;
}, compatComplex) as ((coordinates: CompatPolarCoordinates) => MathjsComplexValue) &
  ((re?: number | string | Complex, im?: number, ...rest: unknown[]) => MathjsComplexValue) &
  Pick<TypedFunction, 'signatures'>;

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
export const fraction = compatFractionFnExport as CompatFraction;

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
export function bignumber(
  value: readonly unknown[] | CompatMatrixValue | { readonly isUnit: boolean }
): unknown;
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

function promoteIfMatrix<T>(value: T): T {
  return promoteToCompatMatrix(value) as T;
}

/** mathjs bridge matrix from `functions` factories (`prototype.isMatrix === true`). */
function isCompatBridgeMatrix(x: unknown): boolean {
  if (isDenseMatrix(x) || isSparseMatrix(x)) {
    return true;
  }
  if (typeof x === 'object' && x !== null) {
    const proto = Object.getPrototypeOf(x) as { isMatrix?: boolean } | null;
    return proto?.isMatrix === true;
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
    return _factoryMatrix(sanitizeSparseNestedInput(args[0] as unknown[][]));
  }
  return (_factoryMatrix as (...a: unknown[]) => unknown)(...args);
}, compatMatrixConstructors);

const _compatSparseImpl = createCompatSparseFactory((...args: unknown[]) => {
  if (args.length >= 1 && Array.isArray(args[0])) {
    return _factorySparse(sanitizeSparseNestedInput(args[0] as unknown[][]));
  }
  return (_factorySparse as (...a: unknown[]) => unknown)(...args);
}, compatMatrixConstructors);

export const matrix = setFunctionMetadata(
  withTypedSurface(_compatMatrixImpl as unknown as CompatMatrixFactory, _factoryMatrix),
  'length',
  2
);

/**
 * Create a sparse matrix (mathjs-compatible)
 */
function sparseImpl(...args: unknown[]): BridgeMatrix {
  return _compatSparseImpl(...args) as BridgeMatrix;
}
export const sparse: typeof _factorySparse = setFunctionMetadata(
  withTypedSurface(sparseImpl as unknown as typeof _factorySparse, _compatSparseImpl),
  'length',
  2
);

/**
 * One-argument shim with the same number fast path as `add` (#735, #889). A number
 * argument inside `inReal` takes `fastNumber` directly. Every other input (Complex,
 * BigNumber, matrices, out-of-domain reals that return Complex) goes to the typed function.
 */
const makeUnaryFastPath = (scalarFn: (...args: unknown[]) => unknown, fp: UnaryNumberFastPath) => {
  const fast = function (x?: unknown): unknown {
    if (arguments.length === 1 && typeof x === 'number' && fp.inReal(x)) {
      return fp.fastNumber(x);
    }
    return toCompatComplex(scalarFn.apply(undefined, arguments as unknown as unknown[]));
  };
  return withTypedSurface(fast, scalarFn);
};

/** Bridges a mathjs fraction.js value into a MathTS core `Fraction` for matrix internals. */
export function mathjsToCoreFraction(v: MathjsFraction): Fraction {
  const s = typeof v.s === 'bigint' ? v.s : BigInt(v.s);
  const n = typeof v.n === 'bigint' ? v.n : BigInt(v.n);
  const d = typeof v.d === 'bigint' ? v.d : BigInt(v.d);
  return new Fraction(s < 0n ? -n : n, d);
}

/** Bridges a MathTS core `Fraction` into the bundled mathjs fraction.js class. */
export function coreFractionToMathjs(v: Fraction): MathjsFraction {
  return new mathjsFractionClass(v.numerator, v.denominator) as MathjsFraction;
}

function namedFractionPredicate(
  fn: TypedFunction,
  predicate: Parameters<typeof wrapUnaryForMathjsFraction>[1]
): TypedFunction {
  return withNamedTypedErrors(wrapUnaryForMathjsFraction(fn, predicate));
}

/** MathJS fraction.js predicate parity (#1779). */
export const isPositive = /* #__PURE__ */ namedFractionPredicate(
  _isPositive as unknown as TypedFunction,
  compatFractionIsPositive
);
export const isNegative = /* #__PURE__ */ namedFractionPredicate(
  _isNegative as unknown as TypedFunction,
  compatFractionIsNegative
);
export const isInteger = /* #__PURE__ */ namedFractionPredicate(
  _isInteger as unknown as TypedFunction,
  compatFractionIsInteger
);
export const isPrime = /* #__PURE__ */ namedFractionPredicate(
  factory_compatBridge.isPrime as unknown as TypedFunction,
  compatFractionIsPrime
);
export const isZero = /* #__PURE__ */ namedFractionPredicate(
  _isZero as unknown as TypedFunction,
  compatFractionIsZero
);
// =============================================================================
// Trigonometric Function Shims
// =============================================================================

export const sin = makeUnaryFastPath(
  _sin as (...args: unknown[]) => unknown,
  UNARY_NUMBER_FAST_PATH.sin
) as PublicSin;
export const cos = makeUnaryFastPath(
  _cos as (...args: unknown[]) => unknown,
  UNARY_NUMBER_FAST_PATH.cos
) as PublicCos;
export const tan = makeUnaryFastPath(
  _tan as (...args: unknown[]) => unknown,
  UNARY_NUMBER_FAST_PATH.tan
) as PublicTan;

// Inverse trig — delegate to functions typed implementations (complex promotion).
// asin and acos leave the real domain [-1, 1] to the typed function (it returns Complex there).
export const asin: TypedFunction = makeUnaryFastPath(
  _asin as (...args: unknown[]) => unknown,
  UNARY_NUMBER_FAST_PATH.asin
) as unknown as TypedFunction;
export const acos: TypedFunction = makeUnaryFastPath(
  _acos as (...args: unknown[]) => unknown,
  UNARY_NUMBER_FAST_PATH.acos
) as unknown as TypedFunction;
export const atan: TypedFunction = makeUnaryFastPath(
  _atan as (...args: unknown[]) => unknown,
  UNARY_NUMBER_FAST_PATH.atan
) as unknown as TypedFunction;
export const atan2: TypedFunction = _atan2;

// =============================================================================
// Statistical Function Shims
// =============================================================================

export const sum: CompatSum = _sum as CompatSum;
export const mean = _mean as PublicMean;

/**
 * The variance of the values in the data. This is the functions implementation: it defaults to
 * the unbiased divisor (N - 1), as mathjs does, and it takes the dimension, the variadic form
 * and BigNumber data. Subnormal squares and squares that overflow keep every digit (#1280).
 */
export const variance = _variance as import('./compat-dispersion-types.js').CompatVariance;

/**
 * The standard deviation of the values in the data. This is the functions implementation, with
 * the same arguments as {@link variance}.
 */
export const std = withTypedSurface(function (...args: unknown[]): unknown {
  const result = (_std as (...values: unknown[]) => unknown)(...args);
  // A matrix operand makes the result a collection; re-box it with the storage
  // of the operand. The varargs dispatch (#1550) may nest the argument list one
  // level, so look through one level of arrays for the operand.
  const source = args
    .flat()
    .find((a) => typeof a === 'object' && a !== null && isCompatBridgeMatrix(a));
  if (!Array.isArray(result) || source === undefined) return result;
  const boxed = source as { storage?: () => string };
  const sparse = isSparseMatrix(source) || boxed.storage?.() === 'sparse';
  return _factoryMatrix(result, sparse ? 'sparse' : 'dense');
}, _std) as import('./compat-dispersion-types.js').CompatStd;
/** Min and max select an existing scalar; reducing a two-dimensional array removes one dimension. */
type Extremum = {
  <T extends MathScalarType>(first: T, ...rest: T[]): T;
  (first: MathScalarType, ...rest: MathScalarType[]): MathScalarType;
  <T extends MathScalarType>(values: MathArray<T>): T;
  <T extends MathScalarType>(values: T[], dimension: number | BigNumber): T;
  <T extends MathScalarType>(values: T[][], dimension: number | BigNumber): T[];
} & TypedFunction;

export const min: Extremum = _min as Extremum;
export const max: Extremum = _max as Extremum;

// =============================================================================
// Complex-specific Shims
// =============================================================================

type ComplexProjection = {
  (value: Complex | number): number;
  (value: readonly unknown[]): unknown[];
  (value: unknown): unknown;
};

/** Complex conjugate applied elementwise to collections. */
export const conj = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(factory_compatBridge.conj)
) as {
  (value: Complex): Complex;
  (value: number): number;
  (value: readonly unknown[]): unknown[];
  (value: unknown): unknown;
};

/** Real part applied elementwise to collections. */
export const re = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(factory_compatBridge.re)
) as ComplexProjection;

/** Imaginary part applied elementwise to collections. */
export const im = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(factory_compatBridge.im)
) as ComplexProjection;

/** Complex phase applied elementwise to collections. */
export const arg = factory_compatBridge.arg as ComplexProjection;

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
    return promoteIfMatrix(inheritMatrixDatatype(m.transpose(), [m]));
  }
  const t = _transpose(m);
  return promoteIfMatrix(inheritMatrixDatatype(t, [m]));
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
export const identity: TypedFunction = _identityFactory as unknown as TypedFunction;

/**
 * Zeros (mathjs-compatible).
 *
 * #1550: the mathjs-shaped factory. `zeros(n)` is a DenseMatrix of size `[n]`
 * (mathjs returns a Matrix under the default `matrix: 'Matrix'` config), and
 * every other form — an Array size, three or more sizes, a trailing format —
 * goes to the same factory, which returns the mathjs shape.
 */
export const zeros: TypedFunction = /* #__PURE__ */ createCompatFilledShape(
  'zeros',
  0
) as unknown as TypedFunction;

/**
 * Ones (mathjs-compatible).
 *
 * #1550: the mathjs-shaped factory, with the same forms as {@link zeros}.
 */
export const ones: TypedFunction = /* #__PURE__ */ createCompatFilledShape(
  'ones',
  1
) as unknown as TypedFunction;

function createCompatSize(): (value: unknown) => number[] {
  const typed = createDefaultCompatRegistry(instanceSymbols.BigNumber) as ReturnType<
    typeof factory_compatBridge.createCompatTyped
  >;
  const sizeOf = factory_compatBridge.compatFactoryExports().createSize({ typed });
  const dispatch = typed('size', sizeOf.signatures);
  return keepSurface(dispatch, (...args: unknown[]): number[] =>
    args.length === 1 ? sizeOf(args[0]) : (dispatch(...args) as number[])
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
export function isFraction_(x: unknown): x is Fraction | MathjsFraction {
  return isFraction(x) || isMathjsFraction(x);
}

function isDecimalJsInstance(x: unknown): boolean {
  if (typeof x !== 'object' || x === null) return false;
  const ctor = (x as { constructor?: { isDecimal?: (v: unknown) => boolean } }).constructor;
  return typeof ctor?.isDecimal === 'function' && ctor.isDecimal(x) === true;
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

/**
 * Return `true` if `x` is a number. This shim calls the core `isNumber` check.
 *
 * @param x - The value to check.
 * @returns `true` if `x` is a number.
 */
export function isNumber_(x: unknown): x is number {
  return isNumber(x);
}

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
