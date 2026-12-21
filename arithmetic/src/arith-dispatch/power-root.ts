import { type f64, type i64, matrixProduct } from './arithmetic-helpers.js';
import { bigintToNumber, notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  collectionSize,
  isNumberMatrix,
  sparseToArray,
  squareOrder,
  type SparseLike,
  f64Unary,
  mapEachLeaf,
  unaryCollection,
  BridgeDenseMatrix,
  denseOfSize,
  sparseOfSize,
  fractionAsNumberRow,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  factoryScope,
  divideInverse,
  factorySignatures,
  isPredictableMode,
  sqrtBigNumberWith,
  powBigNumberWith,
  sqrtReal,
  staysRealSqrt,
  powReal,
  nthRootReal,
} from './dependencies.js';
import {
  mathTyped,
  Complex,
  Fraction,
  BigNumber,
  Dual,
  isBigNumber,
  isFraction,
  pow as corePow,
  type UnitInstance as Unit,
} from '@danielsimonjr/mathts-core';
import {
  DenseMatrix,
  SparseMatrix,
  backendManager,
  isDenseMatrix,
  isSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import { type PublicSqrt } from '../overloads.generated.js';

// =============================================================================
// Power and Root Operations
// =============================================================================

/** The message of the TypeError for a matrix power of a 1-D array or matrix. */
const POW_NOT_2D =
  'pow(Array, number): expected a square 2-D matrix; use dotPow for element-wise power';

/**
 * Checks the exponent of a matrix power. Every matrix path calls this before it returns a
 * result, an empty result included, so the exponent rule does not depend on the size.
 *
 * @param b - The exponent.
 * @throws An `Error` when `b` is not an integer.
 */
function assertMatrixExponent(b: f64): void {
  if (!Number.isInteger(b)) {
    throw new Error(
      'pow: only integer exponents are supported for matrices here; ' +
        'use matrixPower(A, p) for fractional powers'
    );
  }
}

/**
 * The power of a square matrix of numbers by binary exponentiation on the native `DenseMatrix`
 * backend. A negative exponent raises the inverse, as NumPy `matrix_power` does: `A^-n` is
 * `(A^-1)^n`, and a singular matrix has no negative power (the inverse throws). The 0 x 0 matrix
 * `[]` gives `[]` for every integer exponent.
 *
 * @param m - The square matrix as a nested array.
 * @param b - The exponent, an integer.
 * @returns The power as a nested array.
 * @throws A `RangeError` when `m` is not square, an `Error` when `b` is not an integer, and the
 *   error of `inv` when `b` is negative and `m` is singular.
 */
function matrixPowNumber(m: number[][], b: f64): number[][] {
  const n = m.length;
  if (m.some((row) => row.length !== n)) {
    throw notSquareError(`pow: matrix must be square (got ${n}×${m[0]?.length ?? 0})`);
  }
  assertMatrixExponent(b);
  if (n === 0) return [];
  const base = DenseMatrix.fromArray(b < 0 ? (divideInverse()(m) as number[][]) : m);
  return integerPower(base, Math.abs(b), DenseMatrix.identity(n), (x, y) =>
    backendManager.multiply(x, y)
  ).toArray();
}

function integerPower<T>(base: T, exponent: number, identity: T, product: (a: T, b: T) => T): T {
  let result = identity;
  while (exponent > 0) {
    if (exponent % 2 === 1) result = product(result, base);
    exponent = Math.floor(exponent / 2);
    if (exponent > 0) base = product(base, base);
  }
  return result;
}

/** Keep exact scalar entries out of the binary64 matrix backend. */
function matrixPowRows(rows: unknown[][], exponent: number): unknown[][] {
  if (isNumberMatrix(rows)) return matrixPowNumber(rows, exponent);
  const n = rows.length;
  if (!rows.every((row) => Array.isArray(row) && row.length === n)) {
    throw notSquareError('pow: matrix must be square');
  }
  assertMatrixExponent(exponent);
  const isExact = (x: unknown) => typeof x === 'bigint' || isBigNumber(x) || isFraction(x);
  if (!rows.every((row) => row.every((x) => typeof x === 'number' || isExact(x)))) {
    return matrixPowNumber(rows as number[][], exponent);
  }
  const decimal = rows.some((row) => row.some(isBigNumber));
  const rational = !decimal && (exponent < 0 || rows.some((row) => row.some(isFraction)));
  const scalar = decimal
    ? (v: number) => BigNumber.fromNumber(v)
    : rational
      ? (v: number) => new Fraction(v)
      : BigInt;
  const identity = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => scalar(Number(i === j)))
  );
  // Lift integer entries before inversion, where exact quotients can be fractional.
  const promoted =
    decimal || rational
      ? rows.map((row) =>
          row.map((value) => {
            if (typeof value !== 'bigint') return value;
            return decimal ? BigNumber.fromBigInt(value) : new Fraction(value);
          })
        )
      : rows;
  const base = exponent < 0 ? (divideInverse()(promoted) as unknown[][]) : promoted;
  return integerPower(base, Math.abs(exponent), identity, matrixProduct);
}

/**
 * The power of a boxed dense matrix (from `matrix()`), in the boxed class. The shape comes from
 * `collectionSize`, because a 0 x n matrix converts to `[]` and loses its shape.
 *
 * @param a - The boxed matrix.
 * @param b - The exponent, an integer.
 * @returns A boxed `n` x `n` matrix.
 * @throws A `TypeError` for a 1-D matrix, a `RangeError` for a matrix that is not square, and an `Error` for a bad exponent.
 */
function powBoxedDense(a: { toArray(): unknown }, b: f64): BridgeDenseMatrix {
  const size = collectionSize(a);
  if (size.length === 1 && size[0] > 0) throw new TypeError(POW_NOT_2D);
  const n = squareOrder('pow', size);
  const data = matrixPowRows(n === 0 ? [] : (a.toArray() as unknown[][]), b);
  return denseOfSize(data, [n, n]);
}

/**
 * Power function
 */
export const pow = mathTyped('pow', {
  // Hot cases stay inline.
  'number, number': (a: f64, b: f64): f64 | Complex => powReal(a, b),
  // An integer power of an integer is an integer: two bigints give a bigint, and the type does not
  // depend on the value of the exponent (#1872). A negative exponent leaves the integers, so it is
  // a RangeError that names the exact rational form, pow(fraction(a), b) (before #1872 it returned
  // that Fraction, a result type that depended on the sign of b). JavaScript's own `2n ** -1n`
  // is a RangeError as well.
  'bigint, bigint': (a: i64, b: i64): i64 => {
    if (b < 0n) {
      throw new RangeError(
        `pow: the negative exponent ${b} of a bigint leaves the integers; use pow(fraction(${a}), ${b}) for the exact rational`
      );
    }
    return a ** b;
  },
  // A bigint with a number gives a number, as `add` and `multiply` do (#1872; before,
  // `pow(5n, 2)` was the Fraction 25).
  'bigint, number': (a: i64, b: f64): f64 | Complex => powReal(bigintToNumber(a), b),
  'number, bigint': (a: f64, b: i64): f64 | Complex => powReal(a, bigintToNumber(b)),

  // Rich-type policy cases DELEGATE to core's scalar `pow`, which correctly guards
  // non-integer exponents of exact types (falling back to double-precision Math.pow,
  // returning a plain number). The old inline copies were buggy:
  //   pow(BigNumber(2), 0.5)  -> 1     (unguarded a.pow(0.5); core -> 1.4142…)
  //   pow(Fraction(3), 2.9)   -> 27    (silently floored via a.pow(Math.floor(b)); core -> 24.19…)
  'Complex, number': (a: Complex, b: f64): Complex => corePow(a, b) as Complex,
  'Complex, Complex': (a: Complex, b: Complex): Complex => corePow(a, b) as Complex,
  'Fraction, number': (a: Fraction, b: f64): Fraction | f64 => corePow(a, b) as Fraction | f64,
  'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction | f64 =>
    corePow(a, b) as Fraction | f64,
  // A BigNumber base takes the BigNumber kernel shared with the factory `pow` (mathjs rules).
  'BigNumber, number': (a: BigNumber, b: f64): BigNumber | Complex =>
    powBigNumberWith(a, mathTyped.convert(b, 'BigNumber') as BigNumber, isPredictableMode()),
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber | Complex =>
    powBigNumberWith(a, b, isPredictableMode()),
  // Dual numbers (forward-mode AD): constant or variable exponent.
  'Dual, number': (a: Dual, b: f64): Dual => a.powConst(b),
  'Dual, Dual': (a: Dual, b: Dual): Dual => a.pow(b),
  // Dimensional power, including physics-mode `e^2` (elementary charge squared).
  'Unit, number': (a: Unit, b: f64): Unit | f64 => a.pow(b) as Unit | f64,
  // A BigNumber exponent keeps a BigNumber value (plan G06, #1860).
  ...factorySignatures('pow', ['Unit,BigNumber']),

  // Matrix power A^n for a square 2-D array and an integer n, via binary exponentiation on the
  // native DenseMatrix backend (accelerated matmul, B2); a negative n raises the inverse (#1860).
  // Element-wise power is `dotPow`; fractional matrix powers need an eigendecomposition: use
  // the async `matrixPower(A, p)`.
  // A matrix argument gives a matrix of a class that the argument decides (#1264, #1278). The shape
  // is read here, before the Matrix to Array conversion, because a 0 x n matrix converts to [].
  'DenseMatrix, number': (a: DenseMatrix, b: f64) => {
    if (!isDenseMatrix(a)) return powBoxedDense(a as never, b);
    const n = squareOrder('pow', collectionSize(a));
    if (n === 0) {
      assertMatrixExponent(b);
      return DenseMatrix.zeros(0, 0);
    }
    return DenseMatrix.fromArray(matrixPowNumber(a.toArray(), b));
  },
  // A non-empty sparse matrix gives a dense matrix, as mathjs does. The 0 x 0 matrix keeps its kind.
  'SparseMatrix, number': (a: SparseLike, b: f64) => {
    const n = squareOrder('pow', collectionSize(a));
    if (n === 0) {
      assertMatrixExponent(b);
      return isSparseMatrix(a)
        ? SparseMatrix.fromDense(DenseMatrix.zeros(0, 0))
        : sparseOfSize([], [0, 0]);
    }
    if (isSparseMatrix(a)) return DenseMatrix.fromArray(matrixPowNumber(a.toArray(), b));
    return denseOfSize(matrixPowRows(sparseToArray(a), b), [n, n]);
  },
  'Array, number': (a: unknown[], b: f64): unknown[][] => {
    // [] is the 0 x 0 matrix, the only Array form of an empty matrix
    if (a.length > 0 && !Array.isArray(a[0])) throw new TypeError(POW_NOT_2D);
    return matrixPowRows(a as unknown[][], b);
  },
});

/**
 * Square root. The Float64Array signature is synchronous.
 */
export const sqrt = mathTyped('sqrt', {
  Unit: (a: Unit): Unit => (factoryScope.sqrt as (value: Unit) => Unit)(a),
  bigint: (a: i64): f64 | Complex => sqrtReal(bigintToNumber(a)),
  number: (a: f64): f64 | Complex => sqrtReal(a),
  Complex: (a: Complex): Complex => a.sqrt(),
  BigNumber: (a: BigNumber): BigNumber | Complex => sqrtBigNumberWith(a, isPredictableMode()),
  // A Fraction has no exact square root in general. Use the number path. The result is a
  // number for x >= 0 and a Complex for x < 0 (#1044).
  Fraction: (a: Fraction): f64 | Complex => sqrtReal(a.valueOf()),
  Dual: (a: Dual): Dual => a.sqrt(),

  // Float64Array sqrt (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => Math.sqrt(x)),
  'Array | Matrix': unaryCollection({ real: Math.sqrt, inRealDomain: staysRealSqrt }),
}) as PublicSqrt;

/**
 * Square. The Float64Array signature is synchronous.
 */
export const square = mathTyped('square', {
  Unit: (a: Unit): Unit => (factoryScope.square as (value: Unit) => Unit)(a),
  number: (a: f64): f64 => a * a,
  bigint: (a: i64): i64 => a * a,
  Complex: (a: Complex): Complex => a.multiply(a),
  Fraction: (a: Fraction): Fraction => a.multiply(a),
  BigNumber: (a: BigNumber): BigNumber => a.multiply(a),
  Dual: (a: Dual): Dual => a.square(),

  // Float64Array square (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => x * x),
  'Array | Matrix': unaryCollection({ real: (x) => x * x }),
});

/**
 * Cube
 */
export const cube = mathTyped('cube', {
  Unit: (a: Unit): Unit => (factoryScope.cube as (value: Unit) => Unit)(a),
  number: (a: f64): f64 => a * a * a,
  bigint: (a: i64): i64 => a * a * a,
  Complex: (a: Complex): Complex => a.multiply(a).multiply(a),
  Fraction: (a: Fraction): Fraction => a.multiply(a).multiply(a),
  BigNumber: (a: BigNumber): BigNumber => a.multiply(a).multiply(a),
  Dual: (a: Dual): Dual => a.powConst(3),

  // Float64Array cube (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => x * x * x),
  'Array | Matrix': unaryCollection({ real: (x) => x * x * x }),
});

/**
 * Cube root
 */
export const cbrt = mathTyped('cbrt', {
  // A Fraction takes the number row, as `sqrt` does (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.cbrt(a),
  // The principal cube root of core `Complex.cbrt`, the mathjs formula (`pow(1 / 3)` rounds
  // differently).
  Complex: (a: Complex): Complex => a.cbrt(),
  BigNumber: (a: BigNumber): BigNumber => a.cbrt(),
  Unit: (a: Unit): Unit => (factoryScope.cbrt as (value: Unit) => Unit)(a),
  Dual: (a: Dual): Dual => a.powConst(1 / 3),

  // Two-argument allRoots forms (mathjs parity). When `allRoots` is true, all
  // three complex cube roots are returned (principal first); otherwise the
  // principal complex root. The real `number` case routes through the complex
  // path exactly like mathjs `cbrt(8, true)` → [2, -1±i√3].
  'number, boolean': (a: f64, allRoots: boolean): Complex | Complex[] => {
    const z = new Complex(a, 0);
    return allRoots ? z.cbrtRoots() : z.cbrt();
  },
  'Complex, boolean': (a: Complex, allRoots: boolean): Complex | Complex[] =>
    allRoots ? a.cbrtRoots() : a.cbrt(),

  // Float64Array cbrt (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => Math.cbrt(x)),
  'Array | Matrix': unaryCollection({ real: Math.cbrt }),
});

/**
 * N-th root
 */
export const nthRoot = mathTyped('nthRoot', {
  'number, number': (a: f64, n: f64): f64 => nthRootReal(a, n),
  number: (a: f64): f64 => nthRootReal(a, 2),
  BigNumber: (a: BigNumber): BigNumber => bigNthRoot(a, 2),
  'Complex, number': (a: Complex, n: f64): Complex => a.pow(1 / n),
  'BigNumber, number': (a: BigNumber, n: f64): BigNumber => bigNthRoot(a, n),
  'BigNumber, BigNumber': (a: BigNumber, n: BigNumber): BigNumber => bigNthRoot(a, n.toNumber()),
  'Array | Matrix': mapEachLeaf((self, x) => self(x)),
  'Array | Matrix, number': mapEachLeaf((self, x, n) => self(x, n)),
  // A BigNumber root gives BigNumber elements, as the scalar row does (#1860). Without this row
  // the root converted to a number.
  'Array | Matrix, BigNumber': mapEachLeaf((self, x, n) => self(x, n)),
  // A collection of roots: the element-wise matrix algorithms of the factory, with each pair of
  // elements served by the rows above (#1860).
  ...factorySignatures('nthRoot', [
    'SparseMatrix,SparseMatrix',
    'DenseMatrix,SparseMatrix',
    'Array,SparseMatrix',
    'number,SparseMatrix',
    'BigNumber,SparseMatrix',
    'DenseMatrix,DenseMatrix',
    'Array,Array',
    'Array,DenseMatrix',
    'DenseMatrix,Array',
    'SparseMatrix,DenseMatrix',
    'SparseMatrix,Array',
    'number,DenseMatrix',
    'BigNumber,DenseMatrix',
    'number,Array',
    'BigNumber,Array',
  ]),
});

/**
 * Real n-th root of a BigNumber. The function computes the exponent 1/n in BigNumber
 * precision, not as a double. A negative base with an odd integer root gives
 * a negative real root.
 */
function bigNthRoot(a: BigNumber, n: f64): BigNumber {
  if (n === 0) {
    throw new Error('Root must be non-zero');
  }
  if (a.isNegative() && Number.isInteger(n) && Math.abs(n) % 2 === 1) {
    return bigNthRoot(a.neg(), n).neg();
  }
  // A negative base has no real root for an even or a fractional root, as in the number path.
  if (a.isNegative()) {
    throw new Error('Root must be odd when a is negative.');
  }
  // The error of 1/n is multiplied by ln(a), so the exponent gets extra digits for its order.
  const precision = BigNumber.precision;
  const lnOrder =
    a.isZero() || !a.isFinite() ? 0 : Math.ceil(Math.log10(Math.abs(a.abs().ln().toNumber()) + 1));
  BigNumber.config({ precision: precision + NTH_ROOT_GUARD_DIGITS + lnOrder });
  try {
    return a.pow(new BigNumber(1).div(new BigNumber(n))).toSignificantDigits(precision);
  } finally {
    BigNumber.config({ precision });
  }
}

/** Extra digits for the exponent 1/n in `bigNthRoot`. */
const NTH_ROOT_GUARD_DIGITS = 10;
