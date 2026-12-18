import type { Index } from './named-index.js';
import type { DenseOperand, KernelConstructor } from './kernel-types.js';

/**
 * Generic strided reduction over a set of axes.
 *
 * `init` is the neutral element; `combine` folds one new value into the
 * accumulator; `finalise` (optional) post-processes the accumulator once
 * all elements have been visited.
 */
export function reduceAxes<T>(
  Tensor: KernelConstructor<T>,
  input: DenseOperand,
  axes: number[],
  keepDims: boolean,
  init: number,
  combine: (acc: number, val: number) => number,
  finalise?: (acc: number, count: number) => number
): T {
  const rank = input.shape.length;
  const axisSet = new Set(axes);

  // Validate axes
  for (const ax of axes) {
    if (!Number.isInteger(ax) || ax < 0 || ax >= rank) {
      throw new Error(`Tensor.reduce: axis ${ax} out of range for rank-${rank} tensor`);
    }
  }
  if (axisSet.size !== axes.length) {
    throw new Error(`Tensor.reduce: duplicate axes in [${axes}]`);
  }

  // Build output shape
  const outShape: number[] = [];
  for (let k = 0; k < rank; k++) {
    if (axisSet.has(k)) {
      if (keepDims) outShape.push(1);
      // else omit this axis
    } else {
      outShape.push(input.shape[k]);
    }
  }

  // How many elements are in the reduced axes?
  const reduceCount = axes.reduce((prod, ax) => prod * input.shape[ax], 1);

  const outSize = Tensor.sizeOf(outShape);
  const out = new Float64Array(outSize).fill(init);
  const outStrides = Tensor.rowMajorStrides(outShape.length > 0 ? outShape : [1]);

  // Per-input-axis contribution to the output offset (0 for reduced axes),
  // computed once; the odometer below then tracks outFlat incrementally.
  const contrib = new Array<number>(rank).fill(0);
  {
    let outDim = 0;
    for (let k = 0; k < rank; k++) {
      if (axisSet.has(k)) {
        if (keepDims) outDim++;
      } else {
        contrib[k] = outStrides[outDim];
        outDim++;
      }
    }
  }

  // Iterate over all input elements (row-major odometer)
  const inCoords = new Array<number>(rank).fill(0);
  const inSize = input.data.length;
  const data = input.data;
  let outFlat = 0;
  for (let n = 0; n < inSize; n++) {
    out[outFlat] = combine(out[outFlat], data[n]);
    for (let k = rank - 1; k >= 0; k--) {
      if (++inCoords[k] < input.shape[k]) {
        outFlat += contrib[k];
        break;
      }
      outFlat -= contrib[k] * (input.shape[k] - 1);
      inCoords[k] = 0;
    }
  }

  if (finalise !== undefined) {
    for (let i = 0; i < out.length; i++) {
      out[i] = finalise(out[i], reduceCount);
    }
  }

  // Propagate axisLabels: keep labels for surviving axes only.
  // With keepDims=true the reduced axes become length-1 slots in outShape,
  // but we have no label for those slots — so we drop axisLabels entirely
  // when keepDims is true (the count would not match the output rank).
  // Without keepDims: carry the surviving labels iff there are any.
  let resultLabels: ReadonlyArray<Index> | undefined;
  if (!keepDims && input.axisLabels !== undefined) {
    const surviving: Index[] = [];
    for (let k = 0; k < rank; k++) {
      if (!axisSet.has(k)) {
        surviving.push(input.axisLabels[k]);
      }
    }
    // Only attach labels when they cover all surviving axes (all non-reduced axes
    // had labels) — i.e. surviving.length === outShape.length.
    if (surviving.length === outShape.length) {
      resultLabels = surviving;
    }
  }

  return new Tensor(outShape, out, resultLabels);
}
