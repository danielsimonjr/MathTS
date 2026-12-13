/** mathjs 15.3.0 typed dispatch and scalar conversions for sparse `atan2` (#1789). */

import { isBigNumber } from '@danielsimonjr/mathts-core';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { adaptSparseElementwiseBinary } from '@danielsimonjr/mathts-matrix/sparse-elementwise-binary';
import { defineLazyTypedSurface } from '../function-metadata.js';
import type { MathjsTypedErrorData } from '../errors/mathjs-typed-errors.js';

type MatrixCtor = new (data: unknown) => unknown;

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

// Keep the published order used by mathjs's typed dispatcher.
const COLLECTION_SIGNATURES = [
  'DenseMatrix,DenseMatrix',
  'Array,Array',
  'Array,DenseMatrix',
  'DenseMatrix,Array',
  'SparseMatrix,SparseMatrix',
  'DenseMatrix,SparseMatrix',
  'Array,SparseMatrix',
  'SparseMatrix,DenseMatrix',
  'SparseMatrix,Array',
  ...['DenseMatrix', 'Array', 'SparseMatrix'].flatMap((type) => [
    `${type},number`,
    `${type},BigNumber`,
    `number,${type}`,
    `BigNumber,${type}`,
  ]),
];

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
  withConfig: (operation: () => unknown) => unknown;
};

/**
 * Wrap `atan2` so a SparseMatrix operand follows the mathjs sparse algorithms.
 *
 * @param base - The underlying typed `atan2`.
 * @param options - Matrix constructors and configuration of the compat instance.
 * @returns The wrapped `atan2`.
 */
export function createCompatAtan2(
  base: (...args: unknown[]) => unknown,
  options: CompatAtan2Options
): (...args: unknown[]) => unknown {
  const { DenseMatrix, SparseMatrix, withConfig } = options;
  const binary = adaptSparseElementwiseBinary(base, {
    toDense: (data) => new DenseMatrix(data),
    toSparse: (data) => new SparseMatrix(data),
    isScalar,
    isZero: isZeroValue,
    // mathjs accepts number | BigNumber for the matrix/scalar signatures.
    normalizeScalar: (value) => (typeof value === 'bigint' ? Number(value) : value),
  });

  const atan2 = (...args: unknown[]): unknown => {
    if (args.length === 0) throw missingFirstArgument();
    checkFirstArgument(args[0]);
    return args.length === 2 ? binary(args[0], args[1]) : base(...args);
  };

  const direct = (y: unknown, x: unknown) => withConfig(() => binary(y, x));
  let typed: object | undefined;
  defineLazyTypedSurface(
    atan2,
    () =>
      (typed ??= factory_compatBridge.createCompatTyped()('atan2', {
        'number,number': Math.atan2,
        'BigNumber,BigNumber': (y: unknown, x: unknown) => base(y, x),
        ...Object.fromEntries(COLLECTION_SIGNATURES.map((signature) => [signature, direct])),
      }))
  );
  return atan2;
}
