import {
  type f64,
  type i64,
  f64Binary,
  elementwiseNumber,
  denseBinaryArithmetic,
  elementwiseMatrixNumber,
  addOp,
  subOp,
  addForNumberPath,
  subtractForNumberPath,
  scalarCollectionSignatures,
  addKernels,
  subtractKernels,
  unitAdd,
  unitSub,
} from './arithmetic-helpers.js';
import { bigintToNumber } from '@danielsimonjr/mathts-core/internal';
import {
  mathTyped,
  Complex,
  Fraction,
  BigNumber,
  Dual,
  type UnitInstance as Unit,
} from '@danielsimonjr/mathts-core';
import { withBinaryScalarGuards } from './dependencies.js';
import { type PublicAdd } from '../overloads.generated.js';

// =============================================================================
// Addition
// =============================================================================

/**
 * Polymorphic addition function. The Float64Array signature is synchronous.
 *
 * Float64Array inputs give a new Float64Array in the same thread (no worker pool).
 *
 * @example
 * ```typescript
 * add(1, 2);                                    // 3
 * add(new Complex(1, 2), new Complex(3, 4));   // Complex(4, 6)
 * add(new Fraction(1, 2), new Fraction(1, 3)); // Fraction(5, 6)
 * add(float64A, float64B);                     // Float64Array, synchronous
 * add(true, 1);                                // 2 (boolean coerces to 0/1)
 * ```
 *
 * `null`, `undefined`, nonnumeric strings, symbols, functions, and objects that are not a
 * numeric type, Unit, matrix, array, or typed array throw
 * `TypeError: add: unexpected type …` when passed as scalar arguments.
 * Numeric text uses the active number configuration. An explicit BigNumber or Fraction operand selects its own conversion.
 * `bigint` mixed with `number` returns a `number`, not a Fraction.
 */
export const add = withBinaryScalarGuards(
  'add',
  mathTyped('add', {
    'number, number': (a: f64, b: f64): f64 => a + b,

    'bigint, bigint': (a: i64, b: i64): i64 => a + b,

    'bigint, number': (a: i64, b: f64): f64 => bigintToNumber(a) + b,

    'number, bigint': (a: f64, b: i64): f64 => a + bigintToNumber(b),

    'Complex, Complex': (a: Complex, b: Complex): Complex => a.add(b),

    'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => a.add(b),

    'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => a.add(b),

    // Unit arithmetic (mathjs parity): same-dimension units add (e.g. 5 cm + 3 mm).
    'Unit, Unit': (a: Unit, b: Unit): Unit => unitAdd(a, b) as Unit,

    // Dual numbers (forward-mode AD).
    'Dual, Dual': (a: Dual, b: Dual): Dual => a.add(b),
    'Dual, number': (a: Dual, b: f64): Dual => a.add(Dual.constant(b)),
    'number, Dual': (a: f64, b: Dual): Dual => Dual.constant(a).add(b),

    // Mixed type operations (auto-coercion via conversions)
    'number, Complex': (a: f64, b: Complex): Complex => Complex.fromNumber(a).add(b),
    'Complex, number': (a: Complex, b: f64): Complex => a.add(Complex.fromNumber(b)),

    'number, Fraction': (a: f64, b: Fraction): Fraction =>
      (mathTyped.convert(a, 'Fraction') as Fraction).add(b),
    'Fraction, number': (a: Fraction, b: f64): Fraction =>
      a.add(mathTyped.convert(b, 'Fraction') as Fraction),

    'number, BigNumber': (a: f64, b: BigNumber): BigNumber =>
      (mathTyped.convert(a, 'BigNumber') as BigNumber).add(b),
    'BigNumber, number': (a: BigNumber, b: f64): BigNumber =>
      a.add(mathTyped.convert(b, 'BigNumber') as BigNumber),

    // Float64Array addition (synchronous)
    'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): Float64Array =>
      f64Binary(a, b, (x, y) => x + y),

    // Element-wise addition over plain (possibly nested / N-D) arrays, with scalar
    // broadcast. Leaves fold through the binary `add`, so number / Complex /
    // Fraction / BigNumber elements all work.
    'Array, Array': (a: unknown[], b: unknown[]): unknown =>
      elementwiseNumber(addForNumberPath.fn!, addOp, a, b),
    'Array, number': (a: unknown[], b: f64): unknown =>
      elementwiseNumber(addForNumberPath.fn!, addOp, a, b),
    'number, Array': (a: f64, b: unknown[]): unknown =>
      elementwiseNumber(addForNumberPath.fn!, addOp, a, b),

    // Element-wise matrix addition (mathjs parity). Sparse⊕sparse stays sparse so
    // the CSparse algebra factories (csAmd's C = A + A', etc.) get CSC output.
    'DenseMatrix, DenseMatrix': (a: unknown, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b, false, 'add'),
    'SparseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b, false, 'add'),
    'DenseMatrix, number': (a: unknown, b: f64): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'number, DenseMatrix': (a: f64, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'SparseMatrix, number': (a: unknown, b: f64): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'number, SparseMatrix': (a: f64, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),

    // An Array with a matrix, and a dense with a sparse matrix (mathjs parity): a dense matrix.
    // Without these rows typed-function converts the matrix to an Array, and the sum loses its
    // matrix type. Two sparse operands stay sparse (above).
    'DenseMatrix, Array': (a: unknown, b: unknown[]): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'Array, DenseMatrix': (a: unknown[], b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'SparseMatrix, Array': (a: unknown, b: unknown[]): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'Array, SparseMatrix': (a: unknown[], b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'DenseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'SparseMatrix, DenseMatrix': (a: unknown, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),

    // A Unit, Complex, Fraction or BigNumber scalar and an Array or a matrix, in either
    // order: the per-element sums.
    ...scalarCollectionSignatures({ scalarFirst: addKernels, collectionFirst: addKernels }),

    // Variadic addition over ANY types (mathjs parity). Folds pairwise through the
    // binary `add`, so Complex / Fraction / BigNumber / mixed arguments work — not
    // only number. (Needed e.g. by polynomialRoot's `add(b, C, …)` where C is a
    // complex cube root.) NOTE: this typed-function fork delivers the variadic
    // rest as a single packed array argument, not via JS spread.
    'any, any, ...any': (a: unknown, b: unknown, rest: unknown[]): unknown => {
      const op = add as unknown as (x: unknown, y: unknown) => unknown;
      let result = op(a, b);
      for (let i = 0; i < rest.length; i++) {
        result = op(result, rest[i]);
      }
      return result;
    },
  }),
  (a, b) => denseBinaryArithmetic(addForNumberPath.fn!, addOp, a, b, true)
) as PublicAdd;
addForNumberPath.fn = add;

// =============================================================================
// Subtraction
// =============================================================================

/**
 * Polymorphic subtraction function. The Float64Array signature is synchronous.
 */
export const subtract = mathTyped('subtract', {
  'number, number': (a: f64, b: f64): f64 => a - b,

  'bigint, bigint': (a: i64, b: i64): i64 => a - b,
  // A bigint with a number gives a number, as `add` and `multiply` do (#1872; before, both
  // converted to a Fraction here and `subtract(7n, 3)` was a Fraction).
  'bigint, number': (a: i64, b: f64): f64 => bigintToNumber(a) - b,
  'number, bigint': (a: f64, b: i64): f64 => a - bigintToNumber(b),

  'Complex, Complex': (a: Complex, b: Complex): Complex => a.subtract(b),

  'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => a.subtract(b),

  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => a.subtract(b),

  // Unit subtraction (same dimension): 5 cm − 3 mm.
  'Unit, Unit': (a: Unit, b: Unit): Unit => unitSub(a, b) as Unit,

  // Dual numbers (forward-mode AD).
  'Dual, Dual': (a: Dual, b: Dual): Dual => a.sub(b),
  'Dual, number': (a: Dual, b: f64): Dual => a.sub(Dual.constant(b)),
  'number, Dual': (a: f64, b: Dual): Dual => Dual.constant(a).sub(b),

  'number, Complex': (a: f64, b: Complex): Complex => Complex.fromNumber(a).subtract(b),
  'Complex, number': (a: Complex, b: f64): Complex => a.subtract(Complex.fromNumber(b)),

  'number, Fraction': (a: f64, b: Fraction): Fraction =>
    (mathTyped.convert(a, 'Fraction') as Fraction).subtract(b),
  'Fraction, number': (a: Fraction, b: f64): Fraction =>
    a.subtract(mathTyped.convert(b, 'Fraction') as Fraction),

  'number, BigNumber': (a: f64, b: BigNumber): BigNumber =>
    (mathTyped.convert(a, 'BigNumber') as BigNumber).subtract(b),
  'BigNumber, number': (a: BigNumber, b: f64): BigNumber =>
    a.subtract(mathTyped.convert(b, 'BigNumber') as BigNumber),

  // Float64Array subtraction (synchronous)
  'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): Float64Array =>
    f64Binary(a, b, (x, y) => x - y),

  // Element-wise subtraction over plain (possibly nested / N-D) arrays, with scalar
  // broadcast. Leaves fold through the binary `subtract`, so number / Complex /
  // Fraction / BigNumber elements all work. Unlike `add`, there is no variadic form:
  // subtraction is binary (mathjs parity).
  'Array, Array': (a: unknown[], b: unknown[]): unknown =>
    elementwiseNumber(subtractForNumberPath.fn!, subOp, a, b),

  'Array, number': (a: unknown[], b: f64): unknown =>
    elementwiseNumber(subtractForNumberPath.fn!, subOp, a, b),
  'number, Array': (a: f64, b: unknown[]): unknown =>
    elementwiseNumber(subtractForNumberPath.fn!, subOp, a, b),

  // Element-wise matrix subtraction (mathjs parity). Sparse⊖sparse stays sparse so
  // the CSparse algebra factories get CSC output, as they do for `add`.
  'DenseMatrix, DenseMatrix': (a: unknown, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b, false, 'subtract'),
  'SparseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b, false, 'subtract'),
  'DenseMatrix, number': (a: unknown, b: f64): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'number, DenseMatrix': (a: f64, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'SparseMatrix, number': (a: unknown, b: f64): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'number, SparseMatrix': (a: f64, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),

  // An Array with a matrix, and a dense with a sparse matrix (mathjs parity): a dense matrix.
  // The rows are the ones of `add`.
  'DenseMatrix, Array': (a: unknown, b: unknown[]): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'Array, DenseMatrix': (a: unknown[], b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'SparseMatrix, Array': (a: unknown, b: unknown[]): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'Array, SparseMatrix': (a: unknown[], b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'DenseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'SparseMatrix, DenseMatrix': (a: unknown, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),

  // A Unit, Complex, Fraction or BigNumber scalar and an Array or a matrix, in either
  // order: the per-element differences.
  ...scalarCollectionSignatures({ scalarFirst: subtractKernels, collectionFirst: subtractKernels }),
});
subtractForNumberPath.fn = subtract;
