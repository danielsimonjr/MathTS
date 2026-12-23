/**
 * Transpose of the matrices in a stack (#1704): NumPy `matrix_transpose`.
 *
 * @packageDocumentation
 */

/** An array of any rank, as a nested array or an object with `toArray()`. */
export type StackInput = readonly unknown[] | { toArray: () => unknown };

function shapeOf(x: unknown): number[] {
  const shape: number[] = [];
  for (let node = x; Array.isArray(node); node = node[0] as unknown) shape.push(node.length);
  return shape;
}

/**
 * Transpose the last two axes of a matrix or of a stack of matrices (NumPy `matrix_transpose`). The
 * elements can have any type.
 *
 * @param a - A nested array, a matrix or a tensor with 2 or more axes.
 * @returns A nested array with the last two axes exchanged.
 * @throws TypeError when the input is not an array.
 * @throws RangeError when it has fewer than 2 axes or its rows have different lengths.
 * @example
 * matrixTranspose([[[1, 2], [3, 4]]]) // [[[1, 3], [2, 4]]]
 */
export function matrixTranspose(a: StackInput): unknown[] {
  const fn = 'matrixTranspose';
  const input: unknown =
    typeof a === 'object' && a !== null && 'toArray' in a && typeof a.toArray === 'function'
      ? a.toArray()
      : a;
  if (!Array.isArray(input)) throw new TypeError(`${fn}: input must be an array`);
  const shape = shapeOf(input);
  if (shape.length < 2) {
    throw new RangeError(`${fn}: input must have at least 2 dimensions (got ${shape.length}-D)`);
  }
  const check = (node: unknown, level: number): void => {
    if (level === shape.length ? Array.isArray(node) : !Array.isArray(node)) {
      throw new RangeError(`${fn}: input must be a rectangular array`);
    }
    if (!Array.isArray(node)) return;
    if (node.length !== shape[level]) {
      throw new RangeError(`${fn}: input must be a rectangular array`);
    }
    for (const item of node) check(item, level + 1);
  };
  check(input, 0);
  const swap = (node: unknown[], axes: number): unknown[] => {
    if (axes > 2) return node.map((x) => swap(x as unknown[], axes - 1));
    const rows = node as unknown[][];
    const cols = shape[shape.length - 1];
    return Array.from({ length: cols }, (_, j) => rows.map((row) => row[j]));
  };
  return swap(input, shape.length);
}
