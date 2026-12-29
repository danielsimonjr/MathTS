import { Tensor } from '@danielsimonjr/mathts-tensor';

/** Return true when both shapes have the same rank and axis lengths. */
export function sameTensorShape(a: ReadonlyArray<number>, b: ReadonlyArray<number>): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * Accumulate gradients for a broadcast elementwise add/mul: each output element
 * maps to input flat indices with NumPy broadcast rules (stride 0 on length-1 axes).
 *
 * Hoists the innermost dimension (`rank - 1`) with specialized monomorphic loops
 * and scalar register accumulation whenever an operand broadcasts along the last axis.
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
  if (outSize === 0) return;

  if (rank === 0) {
    const g = outputGrad[0];
    if (op === 'add') {
      aGradSlot[0] += g;
      bGradSlot[0] += g;
    } else {
      aGradSlot[0] += g * bData[0];
      bGradSlot[0] += g * aData[0];
    }
    return;
  }

  const aStrides = Tensor.rowMajorStrides(aShape);
  const bStrides = Tensor.rowMajorStrides(bShape);
  const aRankOffset = rank - aShape.length;
  const bRankOffset = rank - bShape.length;
  const aEffStrides = new Int32Array(rank);
  const bEffStrides = new Int32Array(rank);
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

  const innerLen = outShape[rank - 1];
  const aInner = aEffStrides[rank - 1]; // 0 or 1
  const bInner = bEffStrides[rank - 1]; // 0 or 1
  const outerRank = rank - 1;
  const outerCount = outSize / innerLen;
  const coords = new Int32Array(outerRank);
  const mode = (aInner === 1 ? 2 : 0) | (bInner === 1 ? 1 : 0);

  let aBase = 0;
  let bBase = 0;
  let outBase = 0;

  if (op === 'add') {
    if (mode === 3) {
      for (let outer = 0; outer < outerCount; outer++) {
        for (let j = 0; j < innerLen; j++) {
          const g = outputGrad[outBase + j];
          aGradSlot[aBase + j] += g;
          bGradSlot[bBase + j] += g;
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
    } else if (mode === 1) {
      for (let outer = 0; outer < outerCount; outer++) {
        let ga = 0;
        for (let j = 0; j < innerLen; j++) {
          const g = outputGrad[outBase + j];
          ga += g;
          bGradSlot[bBase + j] += g;
        }
        aGradSlot[aBase] += ga;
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
        let gb = 0;
        for (let j = 0; j < innerLen; j++) {
          const g = outputGrad[outBase + j];
          aGradSlot[aBase + j] += g;
          gb += g;
        }
        bGradSlot[bBase] += gb;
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
        let gSum = 0;
        for (let j = 0; j < innerLen; j++) gSum += outputGrad[outBase + j];
        aGradSlot[aBase] += gSum;
        bGradSlot[bBase] += gSum;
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
    return;
  }

  // op === 'mul'
  if (mode === 3) {
    for (let outer = 0; outer < outerCount; outer++) {
      for (let j = 0; j < innerLen; j++) {
        const g = outputGrad[outBase + j];
        aGradSlot[aBase + j] += g * bData[bBase + j];
        bGradSlot[bBase + j] += g * aData[aBase + j];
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
  } else if (mode === 1) {
    for (let outer = 0; outer < outerCount; outer++) {
      const av = aData[aBase];
      let ga = 0;
      for (let j = 0; j < innerLen; j++) {
        const g = outputGrad[outBase + j];
        ga += g * bData[bBase + j];
        bGradSlot[bBase + j] += g * av;
      }
      aGradSlot[aBase] += ga;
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
      let gb = 0;
      for (let j = 0; j < innerLen; j++) {
        const g = outputGrad[outBase + j];
        aGradSlot[aBase + j] += g * bv;
        gb += g * aData[aBase + j];
      }
      bGradSlot[bBase] += gb;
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
      const av = aData[aBase];
      const bv = bData[bBase];
      let gSum = 0;
      for (let j = 0; j < innerLen; j++) gSum += outputGrad[outBase + j];
      aGradSlot[aBase] += gSum * bv;
      bGradSlot[bBase] += gSum * av;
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
}
