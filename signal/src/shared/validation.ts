/**
 * Compute total number of elements implied by `shape` (`1` for 0-D `[]`).
 *
 * @param shape - Array of non-negative dimension extents.
 * @returns Product of all extents in `shape`.
 */
export function shapeSize(shape: readonly number[]): number {
  let total = 1;
  for (let i = 0; i < shape.length; i++) {
    total *= shape[i];
  }
  return total;
}
