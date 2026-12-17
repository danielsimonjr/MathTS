import {
  type f64,
  type i64,
  type ScalarOp,
  f64Binary,
  elementwiseNumber,
  denseBinaryArithmetic,
  elementwiseMatrixNumber,
  publicSparseOrDense,
  isFactoryCsc,
  cscStoresUnits,
  getFactoryCscMultiply,
  factoryCscHasUnitPair,
  matrixProduct,
  vectorProduct,
  matrixVectorProduct,
  denseVectorProduct,
  denseMatrixProduct,
  mixedSparseMatrixProduct,
  isNotTwoDimensional,
  addOp,
  mulOp,
  multiplyForNumberPath,
  divideForNumberPath,
  ALL_SCALAR_TYPES,
  scalarCollectionSignatures,
  multiplyKernels,
  divideKernels,
  scalarOverCollection,
  asUnit,
  unitMul,
  unitDiv,
} from './arithmetic-helpers.js';
import { bigintToNumber, arraySize } from '@danielsimonjr/mathts-core/internal';
import {
  collectionSize,
  f64Unary,
  f64UnaryDispatched,
  unaryCollection,
  BridgeDenseMatrix,
  BridgeSparseMatrix,
  denseOfSize,
  sparseOfSize,
  sparseProduct,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  mathTyped,
  Complex,
  Fraction,
  BigNumber,
  Dual,
  type UnitInstance as Unit,
} from '@danielsimonjr/mathts-core';
import { backendManager, isDenseMatrix, isSparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  numericOperand,
  withBinaryScalarGuards,
  divideInverse,
  factorySignatures,
} from './dependencies.js';
import { type PublicAbs } from '../overloads.generated.js';

// =============================================================================
// Multiplication
// =============================================================================

/** An Array as a dense matrix of its size (`collectionSize` reads every axis of the Array). */
function arrayAsDense(a: unknown[]): BridgeDenseMatrix {
  return denseOfSize(a, collectionSize(a));
}

/** A 2-D Array as a sparse matrix; any other Array (a vector, an N-D Array) as a dense matrix. */
function arrayAsSparseOrDense(a: unknown[]): BridgeDenseMatrix | BridgeSparseMatrix {
  const size = collectionSize(a);
  return size.length === 2 ? sparseOfSize(a as unknown[][], size) : denseOfSize(a, size);
}

/** Multiply native dense operands in their storage, or use the boxed matrix and vector paths. */
function denseProduct(a: unknown, b: unknown): unknown {
  if (isDenseMatrix(a) && isDenseMatrix(b)) return backendManager.multiply(a, b);
  if (isNotTwoDimensional(a) || isNotTwoDimensional(b)) return denseVectorProduct(a, b);
  return denseMatrixProduct(a, b);
}

/**
 * Polymorphic multiplication function. The Float64Array signature is synchronous.
 * Invalid operands throw `TypeError: multiply: unexpected type …` (same rules as `add`).
 * Booleans coerce to 0/1. `bigint` mixed with `number` returns a `number`.
 */
export const multiply = withBinaryScalarGuards(
  'multiply',
  mathTyped('multiply', {
    'number, number': (a: f64, b: f64): f64 => a * b,

    'bigint, bigint': (a: i64, b: i64): i64 => a * b,

    'bigint, number': (a: i64, b: f64): f64 => bigintToNumber(a) * b,

    'number, bigint': (a: f64, b: i64): f64 => a * bigintToNumber(b),

    'Complex, Complex': (a: Complex, b: Complex): Complex => a.multiply(b),

    'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => a.multiply(b),

    'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => a.multiply(b),

    // Unit multiplication / scaling (mathjs parity).
    'Unit, Unit': (a: Unit, b: Unit): Unit => unitMul(a, b) as Unit,
    'Unit, number': (a: Unit, b: f64): Unit => unitMul(a, b) as Unit,
    'number, Unit': (a: f64, b: Unit): Unit => unitMul(b, a) as Unit,
    // Real scalars must be explicit. A missing signature lets Fraction/BigNumber
    // convert to Complex and hit `Complex, Unit`, which stores a zero-imaginary Complex
    // and formats as `(2) m` instead of `2 m`.
    'Fraction, Unit': (a: Fraction, b: Unit): Unit => unitMul(b, a) as Unit,
    'Unit, Fraction': (a: Unit, b: Fraction): Unit => unitMul(a, b) as Unit,
    'BigNumber, Unit': (a: BigNumber, b: Unit): Unit => unitMul(b, a) as Unit,
    'Unit, BigNumber': (a: Unit, b: BigNumber): Unit => unitMul(a, b) as Unit,
    'Complex, Unit': (a: Complex, b: Unit): Unit => unitMul(b, a) as Unit,
    'Unit, Complex': (a: Unit, b: Complex): Unit => unitMul(a, b) as Unit,

    // Dual numbers (forward-mode AD).
    'Dual, Dual': (a: Dual, b: Dual): Dual => a.mul(b),
    'Dual, number': (a: Dual, b: f64): Dual => a.mul(Dual.constant(b)),
    'number, Dual': (a: f64, b: Dual): Dual => Dual.constant(a).mul(b),

    // Matrix × matrix (2-D arrays) routed through the native DenseMatrix +
    // BackendManager — i.e. WASM/GPU acceleration for large matrices (GC7).
    // A 1-D operand takes the vector product of mathjs (#1007): vector x vector is the scalar
    // product, matrix x vector and vector x matrix are vectors.
    'Array, Array': (a: unknown[], b: unknown[]): unknown => {
      const sizeA = arraySize(a);
      const sizeB = arraySize(b);
      if (sizeA.length !== 2 || sizeB.length !== 2) return vectorProduct(a, b, sizeA, sizeB);
      return matrixProduct(a, b);
    },

    // Matrix × matrix on boxed matrices returns a boxed matrix (mathjs parity) —
    // NOT a bare array. The `Array, Array` path above returns an array, and
    // reaching it via the Matrix~>Array conversion would strip the matrix type
    // (breaking callers like `sylvester` that call `.toArray()` on the product).
    'DenseMatrix, DenseMatrix': denseProduct,

    // An Array with a matrix gives a matrix (mathjs parity). The Array takes the storage of its
    // partner and the matrix rows decide the product, so the result is the one of two matrices.
    // Without these rows typed-function converts the matrix to an Array, and the product loses
    // its matrix type. A sparse partner takes a sparse 2-D Array and a dense 1-D Array: the
    // result of a sparse matrix times a 1-D vector is then a sparse column (mathjs), and of a
    // 1-D vector times a sparse matrix the dense vector that the row below defines.
    'DenseMatrix, Array': (a: unknown, b: unknown[]): unknown => mulOp(a, arrayAsDense(b)),
    'Array, DenseMatrix': (a: unknown[], b: unknown): unknown => mulOp(arrayAsDense(a), b),
    'SparseMatrix, Array': (a: unknown, b: unknown[]): unknown => mulOp(a, arrayAsSparseOrDense(b)),
    'Array, SparseMatrix': (a: unknown[], b: unknown): unknown => mulOp(arrayAsSparseOrDense(a), b),

    // A 2-D matrix product with a sparse operand returns sparse storage in either order.
    // For two sparse operands, read only stored entries (#1271). A sparse matrix has two axes,
    // so a vector case comes from the dense operand only.
    'SparseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown => {
      if (factoryCscHasUnitPair(a, b)) return getFactoryCscMultiply()(a, b);
      return sparseProduct(a, b, addOp, mulOp);
    },
    // A sparse matrix times a 1-D dense matrix is a sparse column of size [r, 1] (mathjs).
    'SparseMatrix, DenseMatrix': (a: unknown, b: unknown): unknown => {
      if (isFactoryCsc(a) && cscStoresUnits(a)) return getFactoryCscMultiply()(a, b);
      if (!isNotTwoDimensional(b)) return mixedSparseMatrixProduct(a, b);
      const column = (matrixVectorProduct(a, b) as unknown[]).map((x) => [x]);
      const size = [column.length, 1];
      return isSparseMatrix(a) ? publicSparseOrDense(column, size) : sparseOfSize(column, size);
    },
    // A 1-D dense matrix times a sparse matrix is a dense vector of size [c]. mathjs throws
    // here; the product is defined, so MathTS returns it.
    'DenseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown => {
      if (isFactoryCsc(b) && cscStoresUnits(b)) return getFactoryCscMultiply()(a, b);
      return isNotTwoDimensional(a) ? denseVectorProduct(a, b) : mixedSparseMatrixProduct(a, b);
    },

    'number, Complex': (a: f64, b: Complex): Complex => b.multiply(Complex.fromNumber(a)),
    'Complex, number': (a: Complex, b: f64): Complex => a.multiply(Complex.fromNumber(b)),

    'number, Fraction': (a: f64, b: Fraction): Fraction =>
      b.multiply(mathTyped.convert(a, 'Fraction') as Fraction),
    'Fraction, number': (a: Fraction, b: f64): Fraction =>
      a.multiply(mathTyped.convert(b, 'Fraction') as Fraction),

    'number, BigNumber': (a: f64, b: BigNumber): BigNumber =>
      b.multiply(mathTyped.convert(a, 'BigNumber') as BigNumber),
    'BigNumber, number': (a: BigNumber, b: f64): BigNumber =>
      a.multiply(mathTyped.convert(b, 'BigNumber') as BigNumber),

    // Float64Array element-wise multiplication (synchronous)
    'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): Float64Array =>
      f64Binary(a, b, (x, y) => x * y),

    // Float64Array scaled by a number (synchronous)
    'Float64Array, number': (a: Float64Array, scalar: f64): Float64Array =>
      f64Unary(a, (x) => x * scalar),

    'number, Float64Array': (scalar: f64, a: Float64Array): Float64Array =>
      f64Unary(a, (x) => scalar * x),

    // Scalar × collection = element-wise scaling (mathjs parity). Matrix × matrix
    // stays matrix multiplication — the `Array, Array` matmul above (reached for
    // Matrix operands via the Matrix~>Array conversion); element-wise product of
    // two collections is `dotMultiply`.
    'Array, number': (a: unknown[], b: f64): unknown =>
      elementwiseNumber(multiplyForNumberPath.fn!, mulOp, a, b),
    'number, Array': (a: f64, b: unknown[]): unknown =>
      elementwiseNumber(multiplyForNumberPath.fn!, mulOp, a, b),
    'DenseMatrix, number': (a: unknown, b: f64): unknown =>
      elementwiseMatrixNumber(multiplyForNumberPath.fn!, mulOp, a, b, true),
    'number, DenseMatrix': (a: f64, b: unknown): unknown =>
      elementwiseMatrixNumber(multiplyForNumberPath.fn!, mulOp, a, b, true),
    'SparseMatrix, number': (a: unknown, b: f64): unknown =>
      elementwiseMatrixNumber(multiplyForNumberPath.fn!, mulOp, a, b, true),
    'number, SparseMatrix': (a: f64, b: unknown): unknown =>
      elementwiseMatrixNumber(multiplyForNumberPath.fn!, mulOp, a, b, true),

    // The same scaling for a Unit, Complex, Fraction or BigNumber scalar, in either order
    // (#911). Before, `number` was the only scalar with a collection signature.
    ...scalarCollectionSignatures({
      scalarFirst: multiplyKernels,
      collectionFirst: multiplyKernels,
    }),

    // Variadic multiplication over ANY types (mathjs parity); folds pairwise
    // through the binary `multiply`. See the variadic-add note above re: types and
    // the packed-array rest shape.
    'any, any, ...any': (a: unknown, b: unknown, rest: unknown[]): unknown => {
      const op = multiply as unknown as (x: unknown, y: unknown) => unknown;
      let result = op(a, b);
      for (let i = 0; i < rest.length; i++) {
        result = op(result, rest[i]);
      }
      return result;
    },
  }),
  (a, b) => denseBinaryArithmetic(multiplyForNumberPath.fn!, mulOp, a, b, false)
);
multiplyForNumberPath.fn = multiply;

// =============================================================================
// Division
// =============================================================================

/**
 * Polymorphic division function. The Float64Array signature is synchronous.
 */
export const divide = mathTyped('divide', {
  'number, number': (a: f64, b: f64): f64 => a / b,

  // The quotient of two integers is the exact rational, a Fraction for every pair (#1872): the type
  // does not depend on the values (as `mean` of bigints). Before, `divide(3n, 2n)` truncated to 1n,
  // as mathjs does; integer division is `floorDivide`. Division by 0n throws as Fraction division.
  'bigint, bigint': (a: i64, b: i64): Fraction => new Fraction(a, 1n).divide(new Fraction(b, 1n)),
  // A bigint with a number gives a number, as `add` and `multiply` do (#1872; before, a Fraction).
  'bigint, number': (a: i64, b: f64): f64 => bigintToNumber(a) / b,
  'number, bigint': (a: f64, b: i64): f64 => a / bigintToNumber(b),

  'Complex, Complex': (a: Complex, b: Complex): Complex => a.divide(b),

  'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => a.divide(b),

  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => a.divide(b),

  // Unit division / scaling (mathjs parity). Unit ÷ Unit may be dimensionless.
  'Unit, Unit': (a: Unit, b: Unit): Unit => unitDiv(a, b) as Unit,
  'Unit, number': (a: Unit, b: f64): Unit => unitDiv(a, b) as Unit,
  // Same conversion trap as multiply: without these, `1 / (2 ohm)` becomes Complex.
  'number, Unit': (a: f64, b: Unit): Unit => asUnit(b).divideInto(a) as Unit,
  'Fraction, Unit': (a: Fraction, b: Unit): Unit => asUnit(b).divideInto(a) as Unit,
  'Unit, Fraction': (a: Unit, b: Fraction): Unit => unitDiv(a, b) as Unit,
  'BigNumber, Unit': (a: BigNumber, b: Unit): Unit => asUnit(b).divideInto(a) as Unit,
  'Unit, BigNumber': (a: Unit, b: BigNumber): Unit => unitDiv(a, b) as Unit,
  'Complex, Unit': (a: Complex, b: Unit): Unit => asUnit(b).divideInto(a) as Unit,
  'Unit, Complex': (a: Unit, b: Complex): Unit => unitDiv(a, b) as Unit,

  // Dual numbers (forward-mode AD).
  'Dual, Dual': (a: Dual, b: Dual): Dual => a.div(b),
  'Dual, number': (a: Dual, b: f64): Dual => a.div(Dual.constant(b)),
  'number, Dual': (a: f64, b: Dual): Dual => Dual.constant(a).div(b),

  'number, Complex': (a: f64, b: Complex): Complex => Complex.fromNumber(a).divide(b),
  'Complex, number': (a: Complex, b: f64): Complex => a.divide(Complex.fromNumber(b)),

  'number, Fraction': (a: f64, b: Fraction): Fraction =>
    (mathTyped.convert(a, 'Fraction') as Fraction).divide(b),
  'Fraction, number': (a: Fraction, b: f64): Fraction =>
    a.divide(mathTyped.convert(b, 'Fraction') as Fraction),

  'number, BigNumber': (a: f64, b: BigNumber): BigNumber =>
    (mathTyped.convert(a, 'BigNumber') as BigNumber).divide(b),
  'BigNumber, number': (a: BigNumber, b: f64): BigNumber =>
    a.divide(mathTyped.convert(b, 'BigNumber') as BigNumber),

  // Float64Array element-wise division (synchronous)
  'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): Float64Array =>
    f64Binary(a, b, (x, y) => x / y),

  // A collection divided by a scalar divides each element (mathjs parity, #911). A scalar
  // divided by a collection is a matrix division and throws a clear error.
  ...scalarCollectionSignatures(
    { collectionFirst: divideKernels, scalarFirst: scalarOverCollection },
    ALL_SCALAR_TYPES
  ),

  // A collection divided by a collection is `a * inv(b)` (mathjs `divide`, #975). The errors
  // of `inv` pass unchanged: a non-square `b` throws RangeError "Matrix must be square", a
  // singular `b` throws Error "Cannot calculate inverse, determinant is zero". The result type
  // follows `multiply`.
  'Array | DenseMatrix | SparseMatrix, Array | DenseMatrix | SparseMatrix': (
    a: unknown,
    b: unknown
  ): unknown => (multiply as unknown as ScalarOp)(a, divideInverse()(b)),
});
divideForNumberPath.fn = divide;

// =============================================================================
// Unary Operations
// =============================================================================

/**
 * Unary negation. The Float64Array signature is synchronous.
 */
export const unaryMinus = mathTyped('unaryMinus', {
  number: (a: f64): f64 => -a,
  bigint: (a: i64): i64 => -a,
  Complex: (a: Complex): Complex => a.negate(),
  Fraction: (a: Fraction): Fraction => a.negate(),
  BigNumber: (a: BigNumber): BigNumber => a.negate(),

  // Float64Array negation (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => -x),
  'Array | Matrix': unaryCollection({ real: (x) => -x }),
  // A unit: a copy with the value negated by this function (#1860).
  ...factorySignatures('unaryMinus', ['Unit']),
});

/**
 * Unary plus (identity)
 */
export const unaryPlus = mathTyped('unaryPlus', {
  number: (a: f64): f64 => +a,
  bigint: (a: i64): i64 => a,
  Complex: (a: Complex): Complex => a,
  Fraction: (a: Fraction): Fraction => a,
  BigNumber: (a: BigNumber): BigNumber => a,
  Float64Array: (a: Float64Array): Float64Array => a, // Identity, no copy needed
  'Array | Matrix': unaryCollection({ real: (x) => +x }),
  // A unit: a copy of the unit (#1860).
  ...factorySignatures('unaryPlus', ['Unit', 'boolean']),
  string: (text: string): unknown => numericOperand(text),
});

/**
 * Absolute value. The Float64Array signature is synchronous.
 */
export const abs = mathTyped('abs', {
  number: (a: f64): f64 => Math.abs(a),
  bigint: (a: i64): i64 => (a < 0n ? -a : a),
  Complex: (a: Complex): f64 => a.abs(),
  Fraction: (a: Fraction): Fraction => a.abs(),
  BigNumber: (a: BigNumber): BigNumber => a.abs(),
  Dual: (a: Dual): Dual => a.abs(),
  Unit: (a: Unit): Unit => asUnit(a).abs() as unknown as Unit,

  // Float64Array abs (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64UnaryDispatched(a, 'abs', (x) => Math.abs(x)),
  'Array | Matrix': unaryCollection({ real: Math.abs, wasmKernel: 'abs' }),
}) as PublicAbs;

/**
 * Sign function
 */
export const sign = mathTyped('sign', {
  number: (a: f64): f64 => Math.sign(a),
  bigint: (a: i64): i64 => (a > 0n ? 1n : a < 0n ? -1n : 0n),
  Fraction: (a: Fraction): Fraction => new Fraction(BigInt(a.sign()), 1n),
  BigNumber: (a: BigNumber): BigNumber => BigNumber.fromNumber(a.sign()),
  // sign(z) = z/|z| (unit-modulus complex); sign(0) = 0 (mathjs parity).
  Complex: (a: Complex): Complex => {
    const m = Math.hypot(a.re, a.im);
    return m === 0 ? new Complex(0, 0) : new Complex(a.re / m, a.im / m);
  },

  // Float64Array sign (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => Math.sign(x)),
  'Array | Matrix': unaryCollection({ real: Math.sign }),
  // A unit: the sign of its value, a plain number or a BigNumber (#1860).
  ...factorySignatures('sign', ['Unit']),
});
