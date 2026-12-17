import { Tensor } from '@danielsimonjr/mathts-tensor';

/** True when two shapes of rank 2 or more have equal batch axes (every axis but the last two). */
export function _sameBatchAxes(a: ReadonlyArray<number>, b: ReadonlyArray<number>): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length - 2; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * For each flat index of `fullShape` (a broadcast of `ownShape`), the flat index in `ownShape`
 * that it reads: the axes are right-aligned, and an axis of size 1 or a missing axis has stride 0.
 */
export function _broadcastIndexMap(
  ownShape: ReadonlyArray<number>,
  fullShape: ReadonlyArray<number>
): Int32Array {
  const rank = fullShape.length;
  const offset = rank - ownShape.length;
  const ownStrides = Tensor.rowMajorStrides(ownShape);
  const strides = new Array<number>(rank).fill(0);
  for (let axis = 0; axis < rank; axis++) {
    const own = axis - offset;
    if (own >= 0 && ownShape[own] !== 1) strides[axis] = ownStrides[own];
  }
  let size = 1;
  for (let axis = 0; axis < rank; axis++) size *= fullShape[axis];
  const map = new Int32Array(size);
  const coords = new Array<number>(rank).fill(0);
  for (let n = 0; n < size; n++) {
    let flat = 0;
    for (let axis = 0; axis < rank; axis++) flat += coords[axis] * strides[axis];
    map[n] = flat;
    for (let axis = rank - 1; axis >= 0; axis--) {
      if (++coords[axis] < fullShape[axis]) break;
      coords[axis] = 0;
    }
  }
  return map;
}

/** `out[i] = data[map[i]]`. */
export function _expandByMap(data: Float64Array, map: Int32Array): Float64Array {
  const out = new Float64Array(map.length);
  for (let i = 0; i < map.length; i++) out[i] = data[map[i]];
  return out;
}
