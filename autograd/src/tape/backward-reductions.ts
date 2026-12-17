/**
 * Reverse-mode adjoint scatter for sum/mean reductions: map each input flat index
 * to its reduced output slot and accumulate `outputGrad[outFlat]`, optionally
 * divided by `divideBy` (mean uses `/ N` for bit-identical rounding vs `* (1/N)`).
 * Sum omits `divideBy` and adds the upstream gradient unchanged (no extra ×1).
 *
 * `divideBy` is a numeric setting, not a per-element mode flag: the undefined
 * vs number choice is taken once, outside the element loop, so sum's add stays
 * a monomorphic `+=` (no `/ 1`). The loop bound is `∏ inputShape`, which equals
 * the pre-merge `this.primal.length` whenever forward `toPrimalTensor()` succeeded
 * — not `thisGradSlot.length`, which can be longer or shorter if `Tape.allocate`
 * was given a size that does not match the primal.
 */
export function addReducedBroadcast(
  thisGradSlot: Float64Array,
  outputGrad: Float64Array,
  inputShape: ReadonlyArray<number>,
  axisSet: Set<number>,
  keepDims: boolean,
  outStrides: ReadonlyArray<number>,
  divideBy?: number
): void {
  let inputSize = 1;
  for (let i = 0; i < inputShape.length; i++) inputSize *= inputShape[i];
  const rank = inputShape.length;
  const inCoords = new Array<number>(rank).fill(0);

  if (divideBy === undefined) {
    for (let n = 0; n < inputSize; n++) {
      let outFlat = 0;
      let outDim = 0;
      for (let k = 0; k < rank; k++) {
        if (axisSet.has(k)) {
          if (keepDims) outDim++;
        } else {
          outFlat += inCoords[k] * outStrides[outDim];
          outDim++;
        }
      }
      thisGradSlot[n] += outputGrad[outFlat];
      for (let k = rank - 1; k >= 0; k--) {
        if (++inCoords[k] < inputShape[k]) break;
        inCoords[k] = 0;
      }
    }
    return;
  }

  const nReduce = divideBy;
  for (let n = 0; n < inputSize; n++) {
    let outFlat = 0;
    let outDim = 0;
    for (let k = 0; k < rank; k++) {
      if (axisSet.has(k)) {
        if (keepDims) outDim++;
      } else {
        outFlat += inCoords[k] * outStrides[outDim];
        outDim++;
      }
    }
    thisGradSlot[n] += outputGrad[outFlat] / nReduce;
    for (let k = rank - 1; k >= 0; k--) {
      if (++inCoords[k] < inputShape[k]) break;
      inCoords[k] = 0;
    }
  }
}

/**
 * Normalise an axis argument to a sorted array of non-negative axis indices.
 * If `axis` is undefined, returns all axes [0, 1, ..., rank-1].
 * Negative indices are not supported (use non-negative indices only).
 */
export function _resolveAxes(
  axis: number | ReadonlyArray<number> | undefined,
  rank: number
): number[] {
  if (axis === undefined) {
    return Array.from({ length: rank }, (_, i) => i);
  }
  if (typeof axis === 'number') {
    return [axis];
  }
  return [...axis].sort((a, b) => a - b);
}
