import { isStructuralZero } from '@danielsimonjr/mathts-matrix/internal';
import { buildSparseCscFromEntries } from './sparse-csc-from-entries.js';

interface Matrix {
  type: string;
  storage(): string;
  datatype(): string | undefined;
  size(): number[];
  clone(): Matrix;
  toArray(): unknown;
  forEach?(cb: (value: unknown, index: number[], matrix: Matrix) => void): void;
}

interface FlattenFunction {
  (arr: unknown): unknown[];
}

interface MatrixConstructor {
  (
    data:
      | unknown[]
      | unknown[][]
      | { values: unknown[]; index: number[]; ptr: number[]; size: number[] },
    storage?: 'dense' | 'sparse'
  ): Matrix;
}

interface SizeFunction {
  (arr: unknown): number[];
}

/**
 * Build a sparse CSC matrix from a list of column or row vectors (zeros omitted).
 * Resolves `axis` once so the entry loop does not re-test the string.
 * Length-mismatch text, zero-skip (`isStructuralZero`, so NaN is kept), and CSC
 * assembly match the former `_createSparseMatrixFromColumns` / `…FromRows`.
 * @internal Module export only — not on the package barrel.
 * @param arr Column or row vectors (caller guarantees `arr.length >= 1`).
 * @param axis `'column'` → shape `[len, count]`; `'row'` → `[count, len]`.
 */
export function sparseMatrixFromVectors(
  arr: Matrix[],
  axis: 'column' | 'row',
  size: SizeFunction,
  flatten: FlattenFunction,
  matrix: MatrixConstructor
): Matrix {
  const count = arr.length;
  const len = vectorLength(arr[0], size);
  const isColumn = axis === 'column';
  const numRows = isColumn ? len : count;
  const numCols = isColumn ? count : len;
  const cscSize: [number, number] = [numRows, numCols];

  const entries: { row: number; col: number; value: unknown }[] = [];

  for (let j = 0; j < count; j++) {
    const vec = arr[j];
    const alongLen = vectorLength(vec, size);
    if (alongLen !== len) {
      throw new TypeError(
        'The vectors had different length: ' + (len | 0) + ' ≠ ' + (alongLen | 0)
      );
    }

    if (typeof vec.forEach === 'function') {
      const s = size(vec);
      const is1D = s.length === 1;
      const isCol = s.length === 2 && s[1] === 1;

      vec.forEach((val, idx) => {
        let along: number;
        if (is1D) {
          along = idx[0];
        } else if (isCol) {
          along = idx[0];
        } else {
          along = idx[1];
        }
        const row = isColumn ? along : j;
        const col = isColumn ? j : along;
        if (!isStructuralZero(val)) {
          entries.push({ row, col, value: val });
        }
      });
    } else {
      const f = flatten(vec);
      for (let k = 0; k < len; k++) {
        if (!isStructuralZero(f[k])) {
          const row = isColumn ? k : j;
          const col = isColumn ? j : k;
          entries.push({ row, col, value: f[k] });
        }
      }
    }
  }

  return buildSparseCscFromEntries(entries, numCols, cscSize, matrix) as Matrix;
}

/**
 * Return the logical length of a 1-D or 2-D column/row vector.
 * @private
 */
export function vectorLength(vec: unknown, size: SizeFunction): number {
  const s = size(vec);

  if (s.length === 1) {
    return s[0];
  } else if (s.length === 2) {
    if (s[0] === 1) {
      return s[1];
    } else if (s[1] === 1) {
      return s[0];
    } else {
      throw new TypeError('At least one of the arguments is not a vector.');
    }
  } else {
    throw new TypeError('Only one- or two-dimensional vectors are supported.');
  }
}

/**
 * Shared variadic handler for `matrixFromColumns` / `matrixFromRows`.
 * @private
 */
export function matrixFromVectorList(
  arr: (unknown[] | Matrix)[],
  kind: 'column' | 'row',
  matrix: MatrixConstructor,
  createSparse: (arr: Matrix[]) => Matrix,
  createArray: (arrays: unknown[]) => unknown[][]
): unknown[][] | Matrix {
  if (arr.length === 0) {
    throw new TypeError(
      kind === 'column'
        ? 'At least one column is needed to construct a matrix.'
        : 'At least one row is needed to construct a matrix.'
    );
  }

  const allMatrix = arr.every(
    (item) => typeof (item as { toArray?: unknown }).toArray === 'function'
  );
  const hasArray = arr.some((item) => Array.isArray(item));

  const isSparse =
    allMatrix &&
    !hasArray &&
    arr.some(
      (item) =>
        typeof (item as Matrix).storage === 'function' && (item as Matrix).storage() === 'sparse'
    );

  if (isSparse) {
    return createSparse(arr as Matrix[]);
  }

  const arrays = arr.map((item) =>
    typeof (item as { toArray?: unknown }).toArray === 'function'
      ? (item as Matrix).toArray()
      : item
  );

  const result = createArray(arrays);

  if (allMatrix && !hasArray) {
    return matrix(result, 'dense');
  }
  return result;
}
