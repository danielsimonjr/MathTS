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
 *
 * Hoists the innermost dimension (`rank - 1`) outside the coordinate odometer
 * with specialized monomorphic loops for `'add'`, `'sub'`, `'mul'`, and `'div'`
 * across all four `(aInnerStride, bInnerStride) ∈ {0, 1}²` cases, eliminating
 * per-element dot-products, odometer updates, and closure dispatch.
 */
export function broadcastOp<T>(
  Tensor: KernelConstructor<T>,
  a: DenseOperand,
  b: DenseOperand,
  opName: string,
  f: (x: number, y: number) => number
): T {
  const outShape = Tensor.broadcastShape(a.shape, b.shape);
  const rank = outShape.length;
  const outSize = Tensor.sizeOf(outShape);
  const aData = a.data;
  const bData = b.data;
  const out = new Float64Array(outSize);

  if (outSize === 0) {
    return new Tensor(outShape, out);
  }

  if (rank === 0) {
    out[0] = f(aData[0], bData[0]);
    return new Tensor(outShape, out);
  }

  const aStrides = Tensor.rowMajorStrides(a.shape);
  const bStrides = Tensor.rowMajorStrides(b.shape);

  // Effective strides for broadcasting: if the dimension in the original
  // shape is 1 (or the rank is shorter), the stride becomes 0 so repeated
  // index accesses return the same element.
  const aRankOffset = rank - a.shape.length;
  const bRankOffset = rank - b.shape.length;
  const aEffStrides = new Int32Array(rank);
  const bEffStrides = new Int32Array(rank);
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

  const innerLen = outShape[rank - 1];
  const aInner = aEffStrides[rank - 1]; // guaranteed 0 or 1 for row-major contiguous data
  const bInner = bEffStrides[rank - 1]; // guaranteed 0 or 1 for row-major contiguous data
  const outerRank = rank - 1;
  const outerCount = outSize / innerLen;
  const coords = new Int32Array(outerRank);

  const opCode =
    opName === 'add' ? 0 : opName === 'sub' ? 1 : opName === 'mul' ? 2 : opName === 'div' ? 3 : -1;
  const mode = (aInner === 1 ? 2 : 0) | (bInner === 1 ? 1 : 0);

  let aBase = 0;
  let bBase = 0;
  let outBase = 0;

  // Dispatch once outside the outer loop on (opCode, mode) so every inner loop
  // is monomorphic, branch-free, and unit-stride.
  if (opCode === 0) {
    // ADD
    if (mode === 3) {
      for (let outer = 0; outer < outerCount; outer++) {
        for (let j = 0; j < innerLen; j++) out[outBase + j] = aData[aBase + j] + bData[bBase + j];
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else if (mode === 1) {
      for (let outer = 0; outer < outerCount; outer++) {
        const av = aData[aBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = av + bData[bBase + j];
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else if (mode === 2) {
      for (let outer = 0; outer < outerCount; outer++) {
        const bv = bData[bBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = aData[aBase + j] + bv;
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else {
      for (let outer = 0; outer < outerCount; outer++) {
        const v = aData[aBase] + bData[bBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = v;
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    }
  } else if (opCode === 2) {
    // MUL
    if (mode === 3) {
      for (let outer = 0; outer < outerCount; outer++) {
        for (let j = 0; j < innerLen; j++) out[outBase + j] = aData[aBase + j] * bData[bBase + j];
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else if (mode === 1) {
      for (let outer = 0; outer < outerCount; outer++) {
        const av = aData[aBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = av * bData[bBase + j];
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else if (mode === 2) {
      for (let outer = 0; outer < outerCount; outer++) {
        const bv = bData[bBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = aData[aBase + j] * bv;
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else {
      for (let outer = 0; outer < outerCount; outer++) {
        const v = aData[aBase] * bData[bBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = v;
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    }
  } else if (opCode === 1) {
    // SUB
    if (mode === 3) {
      for (let outer = 0; outer < outerCount; outer++) {
        for (let j = 0; j < innerLen; j++) out[outBase + j] = aData[aBase + j] - bData[bBase + j];
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else if (mode === 1) {
      for (let outer = 0; outer < outerCount; outer++) {
        const av = aData[aBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = av - bData[bBase + j];
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else if (mode === 2) {
      for (let outer = 0; outer < outerCount; outer++) {
        const bv = bData[bBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = aData[aBase + j] - bv;
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else {
      for (let outer = 0; outer < outerCount; outer++) {
        const v = aData[aBase] - bData[bBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = v;
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    }
  } else if (opCode === 3) {
    // DIV
    if (mode === 3) {
      for (let outer = 0; outer < outerCount; outer++) {
        for (let j = 0; j < innerLen; j++) out[outBase + j] = aData[aBase + j] / bData[bBase + j];
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else if (mode === 1) {
      for (let outer = 0; outer < outerCount; outer++) {
        const av = aData[aBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = av / bData[bBase + j];
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else if (mode === 2) {
      for (let outer = 0; outer < outerCount; outer++) {
        const bv = bData[bBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = aData[aBase + j] / bv;
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    } else {
      for (let outer = 0; outer < outerCount; outer++) {
        const v = aData[aBase] / bData[bBase];
        for (let j = 0; j < innerLen; j++) out[outBase + j] = v;
        outBase += innerLen;
        for (let k = outerRank - 1; k >= 0; k--) {
          if (++coords[k] < outShape[k]) {
            aBase += aEffStrides[k];
            bBase += bEffStrides[k];
            break;
          }
          aBase -= aEffStrides[k] * (outShape[k] - 1);
          bBase -= bEffStrides[k] * (outShape[k] - 1);
          coords[k] = 0;
        }
      }
    }
  } else {
    // Generic custom callback fallback
    for (let outer = 0; outer < outerCount; outer++) {
      for (let j = 0; j < innerLen; j++) {
        out[outBase + j] = f(aData[aBase + j * aInner], bData[bBase + j * bInner]);
      }
      outBase += innerLen;
      for (let k = outerRank - 1; k >= 0; k--) {
        if (++coords[k] < outShape[k]) {
          aBase += aEffStrides[k];
          bBase += bEffStrides[k];
          break;
        }
        aBase -= aEffStrides[k] * (outShape[k] - 1);
        bBase -= bEffStrides[k] * (outShape[k] - 1);
        coords[k] = 0;
      }
    }
  }

  return new Tensor(outShape, out);
}
