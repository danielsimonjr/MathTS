import { Tensor } from '@danielsimonjr/mathts-tensor';

/** Return true when both shapes have the same rank and axis lengths. */
export function sameTensorShape(a: ReadonlyArray<number>, b: ReadonlyArray<number>): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * Accumulate gradients for a broadcast elementwise add/mul: each output element
 * maps to input flat indices with NumPy broadcast rules (stride 0 on length-1 axes).
 */
export function broadcastBinaryBackward(
  outputGrad: Float64Array,
  outShape: ReadonlyArray<number>,
  aShape: ReadonlyArray<number>,
  aData: Float64Array,
  aGradSlot: Float64Array,
  bShape: ReadonlyArray<number>,
  bData: Float64Array,
  bGradSlot: Float64Array,
  op: 'add' | 'mul'
): void {
  const rank = outShape.length;
  const outSize = outputGrad.length;
  const aStrides = Tensor.rowMajorStrides(aShape);
  const bStrides = Tensor.rowMajorStrides(bShape);
  const aRankOffset = rank - aShape.length;
  const bRankOffset = rank - bShape.length;
  const aEffStrides = new Array<number>(rank).fill(0);
  const bEffStrides = new Array<number>(rank).fill(0);
  for (let i = 0; i < rank; i++) {
    const ai = i - aRankOffset;
    if (ai >= 0 && aShape[ai] !== 1) {
      aEffStrides[i] = aStrides[ai];
    }
    const bi = i - bRankOffset;
    if (bi >= 0 && bShape[bi] !== 1) {
      bEffStrides[i] = bStrides[bi];
    }
  }

  const coords = new Array<number>(rank).fill(0);
  for (let n = 0; n < outSize; n++) {
    let aFlat = 0;
    let bFlat = 0;
    for (let k = 0; k < rank; k++) {
      aFlat += coords[k] * aEffStrides[k];
      bFlat += coords[k] * bEffStrides[k];
    }
    const g = outputGrad[n];
    if (op === 'add') {
      aGradSlot[aFlat] += g;
      bGradSlot[bFlat] += g;
    } else {
      aGradSlot[aFlat] += g * bData[bFlat];
      bGradSlot[bFlat] += g * aData[aFlat];
    }
    for (let k = rank - 1; k >= 0; k--) {
      if (++coords[k] < outShape[k]) break;
      coords[k] = 0;
    }
  }
}
