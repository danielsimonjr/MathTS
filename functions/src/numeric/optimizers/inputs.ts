import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';

/** One lower and upper bound for each coordinate, in row order. */
export type OptimizerBounds = NativeMatrixInput<ReadonlyArray<readonly [number, number]>>;

/** A starting point, in flat, row or column form. */
export type OptimizerPoint = readonly number[] | ReadonlyArray<readonly number[]> | VectorMatrix;

/** Return coordinates in callback order, including a row or column supplied by an expression. */
export function optimizerPoint(name: string, input: OptimizerPoint): number[] {
  if (Array.isArray(input) && Array.isArray(input[0])) {
    if (input.length === 1) return numberVector(name, input[0]);
    if (!input.every((row) => Array.isArray(row) && row.length === 1)) {
      throw new RangeError(`${name}: expected a coordinate vector`);
    }
    return numberVector(
      name,
      input.map((row) => row[0])
    );
  }
  return numberVector(name, input);
}

/** Read coordinate pairs without changing the caller's bounds. */
export function optimizerBounds(input: OptimizerBounds): [number, number][] {
  return nativeMatrixRows(input).map((row) => {
    if (row.length !== 2) throw new RangeError('bounds must contain two endpoints per coordinate');
    return [row[0], row[1]];
  });
}
