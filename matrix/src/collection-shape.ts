import { matrixSize, arraySize } from '@danielsimonjr/mathts-core/internal';
/**
 * Tells if every entry of a 2-D array is a number.
 *
 * @param m - The 2-D array.
 * @returns `true` when every row is an array and every entry is a number.
 */
export function isNumberMatrix(m: readonly unknown[]): m is number[][] {
  return m.every((row) => Array.isArray(row) && row.every((x) => typeof x === 'number'));
}

/**
 * The size of an Array or of a matrix, one entry per axis. An Array gives `arraySize`. A matrix
 * gives the size that it reports (`matrixSize`), because its nested entries do not show a zero
 * axis: `toArray()` of a 0 x 3 matrix is `[]`.
 *
 * @param collection - An Array or a matrix of any kind.
 * @returns A new size array.
 * @throws A `TypeError` when the value is not an Array and reports no valid size.
 */
export function collectionSize(collection: unknown): number[] {
  if (Array.isArray(collection)) return arraySize(collection);
  const size = matrixSize(collection);
  if (size === undefined)
    throw new TypeError('Expected an Array or a matrix that reports its size');
  return size;
}
