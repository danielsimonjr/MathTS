import { isSparseMatrix as isNativeSparse } from '@danielsimonjr/mathts-matrix';
import { factoryIsSparseMatrix as isBoxedSparse } from '@danielsimonjr/mathts-core/factory-substrate';
import type { BridgeSparseMatrix } from '@danielsimonjr/mathts-matrix/internal';

/** Read native sparse entries once for repeated matrix-vector multiplication and optional Jacobi scaling. */
export function sparseOperator(name: string, input: unknown, n: number, readDiagonal = false) {
  if (!isNativeSparse(input) && !isBoxedSparse(input)) return undefined;
  const rows: number[] = [],
    cols: number[] = [],
    values: number[] = [];
  const diagonal = readDiagonal ? new Array<number>(n).fill(0) : undefined;
  const addEntry = (value: unknown, i: number, j: number) => {
    if (typeof value !== 'number')
      throw new TypeError(name + ': expected numeric sparse coefficients');
    rows.push(i);
    cols.push(j);
    values.push(value);
    if (diagonal && i === j) diagonal[i] = value;
  };
  if (isNativeSparse(input)) {
    for (const { row, col, value } of input.entries()) addEntry(value, row, col);
  } else {
    (input as typeof input & Pick<BridgeSparseMatrix, 'forEach'>).forEach(
      (value, [i, j]) => addEntry(value, i, j),
      true
    );
  }
  const multiply = (x: number[]) => {
    const y = new Array<number>(n).fill(0);
    for (let k = 0; k < values.length; k++) y[rows[k]] += values[k] * x[cols[k]];
    return y;
  };
  return { multiply, diagonal };
}
