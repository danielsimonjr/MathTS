/** `_getValueIndex` of the mathjs SparseMatrix. */
function getValueIndex(i: number, top: number, bottom: number, index: number[]): number {
  // check row is on the bottom side
  if (bottom - top === 0) {
    return bottom;
  }
  // loop rows [top, bottom[
  for (let r = top; r < bottom; r++) {
    // check we found value index
    if (index[r] === i) {
      return r;
    }
  }
  // we did not find row
  return top;
}

/**
 * `SparseMatrix._swapRows` of mathjs 15.3.0. A row that moves into a column where the other
 * row has no entry is inserted at the index that `_getValueIndex` returns, which is the top
 * of the column, so the entries of a column of L are not sorted by row. The sparse class of
 * the functions package keeps them sorted; the factors of mathjs come out of this order.
 */
export function sparseSwapRows(
  x: number,
  y: number,
  columns: number,
  values: unknown[] | null | undefined,
  index: number[],
  ptr: number[]
): void {
  // loop columns
  for (let j = 0; j < columns; j++) {
    // k0 <= k < k1 where k0 = _ptr[j] && k1 = _ptr[j+1]
    const k0 = ptr[j];
    const k1 = ptr[j + 1];
    // find value index @ x
    const kx = getValueIndex(x, k0, k1, index);
    // find value index @ x
    const ky = getValueIndex(y, k0, k1, index);
    // check both rows exist in matrix
    if (kx < k1 && ky < k1 && index[kx] === x && index[ky] === y) {
      // swap values
      if (values) {
        const v = values[kx];
        values[kx] = values[ky];
        values[ky] = v;
      }
      // next column
      continue;
    }
    // check x row exist & no y row
    if (kx < k1 && index[kx] === x && (ky >= k1 || index[ky] !== y)) {
      // value @ x
      const vx = values?.[kx];
      // insert value @ y
      index.splice(ky, 0, y);
      values?.splice(ky, 0, vx);
      // remove value @ x (adjust array index if needed)
      index.splice(ky <= kx ? kx + 1 : kx, 1);
      values?.splice(ky <= kx ? kx + 1 : kx, 1);
      // next column
      continue;
    }
    // check y row exist & no x row
    if (ky < k1 && index[ky] === y && (kx >= k1 || index[kx] !== x)) {
      // value @ y
      const vy = values?.[ky];
      // insert value @ x
      index.splice(kx, 0, x);
      values?.splice(kx, 0, vy);
      // remove value @ y (adjust array index if needed)
      index.splice(kx <= ky ? ky + 1 : ky, 1);
      values?.splice(kx <= ky ? ky + 1 : ky, 1);
    }
  }
}
