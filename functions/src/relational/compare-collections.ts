import {
  factoryIsDenseMatrix,
  factoryIsSparseMatrix,
} from '@danielsimonjr/mathts-core/factory-substrate';

function isSparseMatrix(value: unknown): value is {
  toJSON(): { values: unknown[] };
  toArray(): unknown[];
} {
  return factoryIsSparseMatrix(value);
}

function isDenseMatrix(value: unknown): value is { toJSON(): { data: unknown[] } } {
  return factoryIsDenseMatrix(value);
}

// Densify a sparse matrix only when the other operand uses different storage.
function entries(value: unknown): unknown[] {
  if (isSparseMatrix(value)) return value.toArray();
  if (isDenseMatrix(value)) return value.toJSON().data;
  return Array.isArray(value) ? value : [value];
}

/**
 * Compare mixed matrix/array types, by converting to same-shaped array.
 * This comparator is non-deterministic regarding input types.
 * @param {Array | SparseMatrix | DenseMatrix | *} x
 * @param {Array | SparseMatrix | DenseMatrix | *} y
 * @returns {number} Returns the comparison result: -1, 0, or 1
 */
export function compareMatricesAndArrays(
  compareNatural: (x: unknown, y: unknown) => number,
  x: unknown,
  y: unknown
): number {
  if (isSparseMatrix(x) && isSparseMatrix(y)) {
    return compareArrays(compareNatural, x.toJSON().values, y.toJSON().values);
  }
  return compareArrays(compareNatural, entries(x), entries(y));
}

/**
 * Compare two Arrays
 *
 * - First, compares value by value
 * - Next, if all corresponding values are equal,
 *   look at the length: longest array will be considered largest
 *
 * @param {Array} x
 * @param {Array} y
 * @returns {number} Returns the comparison result: -1, 0, or 1
 */
export function compareArrays(
  compareNatural: (x: unknown, y: unknown) => number,
  x: unknown[],
  y: unknown[]
): number {
  // compare each value
  for (let i = 0, ii = Math.min(x.length, y.length); i < ii; i++) {
    const v = compareNatural(x[i], y[i]);
    if (v !== 0) {
      return v;
    }
  }

  // compare the size of the arrays
  if (x.length > y.length) {
    return 1;
  }
  if (x.length < y.length) {
    return -1;
  }

  // both Arrays have equal size and content
  return 0;
}
