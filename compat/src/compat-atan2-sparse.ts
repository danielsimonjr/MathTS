/**
 * mathjs 15.3.0 `atan2` with a SparseMatrix operand (#1789).
 *
 * `atan2(0, x)` is π for `x < 0` and `atan2(y, 0)` is ±π/2 for `y ≠ 0`, so a
 * structural zero of one operand is not a zero of the result. mathjs evaluates
 * every cell and chooses the storage by operand kind (`matrixAlgorithmSuite`
 * with `SS: matAlgo05xSfSf`, `DS: matAlgo03xDSf`, `Ss: matAlgo12xSfs`):
 *
 *  - sparse, sparse: a SparseMatrix;
 *  - sparse with a DenseMatrix or an Array: a DenseMatrix;
 *  - sparse with a scalar: a SparseMatrix when `atan2` of a zero and the scalar
 *    is zero, and a DenseMatrix otherwise.
 *
 * The native sparse kernels visit stored entries only. That is right for a
 * function with `f(0, x) = 0`, and it leaves `atan2(0, -1)` at 0. Here the
 * sparse operands are evaluated as dense ones, so the values, the broadcasting
 * and the errors are those of the base function, and only the storage of the
 * result is chosen as mathjs chooses it.
 */

import { isBigNumber } from '@danielsimonjr/mathts-core';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import type { MathjsTypedErrorData } from './mathjs-typed-errors.js';

type MatrixLike = {
  isMatrix: true;
  toArray(): unknown;
  storage(): string;
};

type MatrixCtor = new (data: unknown) => unknown;

function isMatrixValue(value: unknown): value is MatrixLike {
  if (typeof value !== 'object' || value === null) return false;
  const m = value as Partial<MatrixLike>;
  return m.isMatrix === true && typeof m.toArray === 'function' && typeof m.storage === 'function';
}

const isSparse = (value: unknown): value is MatrixLike =>
  isMatrixValue(value) && value.storage() === 'sparse';

/** A scalar of the mathjs `atan2` matrix signatures (`number | BigNumber`, after conversion). */
const isScalar = (value: unknown): boolean =>
  typeof value === 'number' ||
  typeof value === 'boolean' ||
  typeof value === 'bigint' ||
  isBigNumber(value);

const isZeroValue = (value: unknown): boolean =>
  value === 0 || (isBigNumber(value) && (value as { isZero(): boolean }).isZero());

/** The types mathjs accepts as the first `atan2` argument, in the order its error lists them. */
const FIRST_ARGUMENT_TYPES = [
  'number',
  'BigNumber',
  'Array',
  'DenseMatrix',
  'SparseMatrix',
  'bigint',
  'Fraction',
  'string',
  'boolean',
  'Matrix',
] as const;

let validateFirstArgument: ((value: unknown) => unknown) | undefined;

/** The native matrix signatures accept arbitrary scalars in one operand. */
function checkFirstArgument(value: unknown): void {
  if (typeof value === 'number') return;
  validateFirstArgument ??= factory_compatBridge.createCompatTyped()('atan2', {
    [FIRST_ARGUMENT_TYPES.join('|')]: () => undefined,
  });
  try {
    validateFirstArgument(value);
  } catch (error) {
    const data = (error as { data?: MathjsTypedErrorData }).data;
    if (data?.category === 'wrongType' && data.actual) {
      throw unexpectedFirstArgument(data.actual);
    }
    throw error;
  }
}

/** The typed-function `wrongType` error of mathjs for the first `atan2` argument. */
function unexpectedFirstArgument(actual: string[]): TypeError {
  const error = new TypeError(
    `Unexpected type of argument in function atan2 (expected: ${FIRST_ARGUMENT_TYPES.join(' or ')}, ` +
      `actual: ${actual.join(' | ')}, index: 0)`
  );
  Object.assign(error, {
    data: {
      category: 'wrongType',
      fn: 'atan2',
      index: 0,
      actual,
      expected: [...FIRST_ARGUMENT_TYPES],
    },
  });
  return error;
}

function missingFirstArgument(): TypeError {
  const expected = [...FIRST_ARGUMENT_TYPES];
  return Object.assign(
    new TypeError(
      `Too few arguments in function atan2 (expected: ${expected.join(' or ')}, index: 0)`
    ),
    { data: { category: 'tooFewArgs', fn: 'atan2', index: 0, expected } }
  );
}

/** Options for {@link createCompatAtan2}. */
export type CompatAtan2Options = {
  DenseMatrix: MatrixCtor;
  SparseMatrix: MatrixCtor;
};

/**
 * Wrap `atan2` so a SparseMatrix operand follows the mathjs sparse algorithms.
 *
 * @param base - The underlying typed `atan2`.
 * @param options - Matrix constructors of the compat instance.
 * @returns The wrapped `atan2`.
 */
export function createCompatAtan2(
  base: (...args: unknown[]) => unknown,
  options: CompatAtan2Options
): (...args: unknown[]) => unknown {
  const { DenseMatrix, SparseMatrix } = options;
  const dense = (value: unknown): unknown =>
    isSparse(value) ? new DenseMatrix(value.toArray()) : value;
  const sparse = (value: unknown): unknown =>
    isMatrixValue(value) ? new SparseMatrix(value.toArray()) : value;

  return (...args: unknown[]): unknown => {
    if (args.length === 0) throw missingFirstArgument();
    checkFirstArgument(args[0]);
    if (args.length !== 2) return base(...args);
    const [y, x] = args;
    const ySparse = isSparse(y);
    const xSparse = isSparse(x);
    if (!ySparse && !xSparse) return base(y, x);

    if (ySparse && xSparse) return sparse(base(dense(y), dense(x)));
    const other = ySparse ? x : y;
    if (Array.isArray(other) || isMatrixValue(other)) return base(dense(y), dense(x));
    if (isScalar(other)) {
      // The mathjs scalar of these signatures is `number | BigNumber`: a bigint converts to a number.
      const scalar = typeof other === 'bigint' ? Number(other) : other;
      // matAlgo12xSfs: sparse storage survives only when a structural zero maps to zero.
      const ofZero = ySparse ? base(0, scalar) : base(scalar, 0);
      const result = ySparse ? base(dense(y), scalar) : base(scalar, dense(x));
      return isZeroValue(ofZero) ? sparse(result) : result;
    }
    // Not an operand of any signature: the base function raises the error.
    return base(y, x);
  };
}
