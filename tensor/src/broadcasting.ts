import type { DenseOperand, KernelConstructor } from './kernel-types.js';

/**
 * Compute the broadcast output shape of two shapes following NumPy rules:
 * right-align the two shapes; a dimension of 1 broadcasts against any size;
 * missing leading axes are treated as length-1.
 * Throws with message including both shape arrays on incompatibility.
 */
export function broadcastShape(a: ReadonlyArray<number>, b: ReadonlyArray<number>): number[] {
  const rank = Math.max(a.length, b.length);
  const out = new Array<number>(rank);
  for (let i = 0; i < rank; i++) {
    // right-align: index from right
    const ai = a.length - rank + i;
    const bi = b.length - rank + i;
    const da = ai >= 0 ? a[ai] : 1;
    const db = bi >= 0 ? b[bi] : 1;
    if (da === db) {
      out[i] = da;
    } else if (da === 1) {
      out[i] = db;
    } else if (db === 1) {
      out[i] = da;
    } else {
      throw new Error(
        `shapes [${a}] and [${b}] cannot be broadcast: ` +
          `dimension mismatch ${da} vs ${db} at axis ${i} of the aligned shape`
      );
    }
  }
  return out;
}

/**
 * Apply a binary elementwise op with NumPy-style broadcasting.
 * Both tensors are read via virtual broadcast indices — no data is copied
 * until the output is written.
 */
export function broadcastOp<T>(
  Tensor: KernelConstructor<T>,
  a: DenseOperand,
  b: DenseOperand,
  _opName: string,
  f: (x: number, y: number) => number
): T {
  const outShape = Tensor.broadcastShape(a.shape, b.shape);
  const rank = outShape.length;
  const outSize = Tensor.sizeOf(outShape);
  const aStrides = Tensor.rowMajorStrides(a.shape);
  const bStrides = Tensor.rowMajorStrides(b.shape);

  // Effective strides for broadcasting: if the dimension in the original
  // shape is 1 (or the rank is shorter), the stride becomes 0 so repeated
  // index accesses return the same element.
  const aRankOffset = rank - a.shape.length;
  const bRankOffset = rank - b.shape.length;
  const aEffStrides = new Array<number>(rank).fill(0);
  const bEffStrides = new Array<number>(rank).fill(0);
  for (let i = 0; i < rank; i++) {
    const ai = i - aRankOffset;
    if (ai >= 0 && a.shape[ai] !== 1) {
      aEffStrides[i] = aStrides[ai];
    }
    const bi = i - bRankOffset;
    if (bi >= 0 && b.shape[bi] !== 1) {
      bEffStrides[i] = bStrides[bi];
    }
  }

  const aData = a.data;
  const bData = b.data;
  const out = new Float64Array(outSize);
  const coords = new Array<number>(rank).fill(0);
  for (let n = 0; n < outSize; n++) {
    // compute flat indices for a and b from broadcast coords
    let aFlat = 0;
    let bFlat = 0;
    for (let k = 0; k < rank; k++) {
      aFlat += coords[k] * aEffStrides[k];
      bFlat += coords[k] * bEffStrides[k];
    }
    out[n] = f(aData[aFlat], bData[bFlat]);
    // increment coords (row-major)
    for (let k = rank - 1; k >= 0; k--) {
      if (++coords[k] < outShape[k]) break;
      coords[k] = 0;
    }
  }
  return new Tensor(outShape, out);
}
