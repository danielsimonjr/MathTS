/**
 * Center of mass (`scipy.ndimage.center_of_mass` parity) and 2-D convolution matrix
 * construction (MATLAB `convmtx2` parity).
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  type NDImage,
  assert2DImage,
  assertImagePositiveInt,
  flatTo2D,
  flattenND,
} from './types.js';

/**
 * Computes the center of mass of an N-D numeric array (`scipy.ndimage.center_of_mass` parity).
 *
 * - If `labels` is omitted, returns the center of mass of the entire array as `number[]`
 *   of length `ndim` (all `NaN` when the total mass is zero).
 * - If `labels` is provided and `index` is omitted, computes the center of mass over all
 *   elements where `labels > 0`.
 * - If `labels` is provided and `index` is a single number, computes the center of mass
 *   for elements where `labels === index`.
 * - If `labels` is provided and `index` is a `number[]`, returns an array of coordinate
 *   tuples `number[][]`, one per label in `index`.
 *
 * @param input - Input N-D numeric array of masses/intensities
 * @param labels - Optional integer label array with the same shape as `input`
 * @param index - Optional single label or array of labels to evaluate
 * @returns Coordinate tuple `number[]` or list of tuples `number[][]`
 */
export function centerOfMass(input: NDImage): number[];
export function centerOfMass(input: NDImage, labels: NDImage): number[];
export function centerOfMass(input: NDImage, labels: NDImage, index: number): number[];
export function centerOfMass(input: NDImage, labels: NDImage, index: readonly number[]): number[][];
export function centerOfMass(
  input: NDImage,
  labels?: NDImage,
  index?: number | readonly number[]
): number[] | number[][] {
  const flat = flattenND('centerOfMass', input);
  const { data, shape, strides } = flat;
  const ndim = shape.length;
  const total = data.length;

  let labelData: Float64Array | undefined;
  if (labels !== undefined) {
    const lFlat = flattenND('centerOfMass', labels);
    if (lFlat.shape.length !== ndim || lFlat.shape.some((s, d) => s !== shape[d])) {
      throw new RangeError('centerOfMass: labels must have the same shape as input');
    }
    labelData = lFlat.data;
  }

  const computeForPredicate = (match: (i: number) => boolean): number[] => {
    const sums = new Float64Array(ndim);
    let mass = 0;
    for (let i = 0; i < total; i++) {
      if (!match(i)) continue;
      const v = data[i]!;
      mass += v;
      let rem = i;
      for (let d = 0; d < ndim; d++) {
        const st = strides[d]!;
        const c = Math.floor(rem / st);
        rem -= c * st;
        sums[d] = sums[d]! + v * c;
      }
    }
    const coords = new Array<number>(ndim);
    for (let d = 0; d < ndim; d++) {
      coords[d] = sums[d]! / mass;
    }
    return coords;
  };

  if (labelData === undefined) {
    return computeForPredicate(() => true);
  }
  if (index === undefined) {
    const ld = labelData;
    return computeForPredicate((i) => ld[i]! > 0);
  }
  if (typeof index === 'number') {
    const ld = labelData;
    return computeForPredicate((i) => ld[i]! === index);
  }
  if (Array.isArray(index)) {
    const ld = labelData;
    // Single-pass accumulation across requested labels
    const labelMap = new Map<number, number[]>();
    for (let k = 0; k < index.length; k++) {
      const lbl = index[k];
      if (typeof lbl !== 'number') {
        throw new TypeError(`centerOfMass: index[${k}] must be a number`);
      }
      if (!labelMap.has(lbl)) labelMap.set(lbl, []);
      labelMap.get(lbl)!.push(k);
    }
    const masses = new Float64Array(index.length);
    const moments = Array.from({ length: index.length }, () => new Float64Array(ndim));
    for (let i = 0; i < total; i++) {
      const slots = labelMap.get(ld[i]!);
      if (!slots) continue;
      const v = data[i]!;
      let rem = i;
      const coords = new Int32Array(ndim);
      for (let d = 0; d < ndim; d++) {
        const st = strides[d]!;
        const c = Math.floor(rem / st);
        rem -= c * st;
        coords[d] = c;
      }
      for (const s of slots) {
        masses[s] = masses[s]! + v;
        const m = moments[s]!;
        for (let d = 0; d < ndim; d++) {
          m[d] = m[d]! + v * coords[d]!;
        }
      }
    }
    return index.map((_, k) => {
      const mass = masses[k]!;
      const m = moments[k]!;
      const out = new Array<number>(ndim);
      for (let d = 0; d < ndim; d++) out[d] = m[d]! / mass;
      return out;
    });
  }
  throw new TypeError('centerOfMass: index must be a number or an array of numbers');
}

/**
 * Constructs the 2-D convolution matrix `T` for kernel `H` applied to an `m x n` matrix
 * (MATLAB `convmtx2` parity).
 *
 * Uses MATLAB column-major vectorization: if `x = X(:)` (column-major flattening of an `m x n`
 * image `X`), then `T * x` equals `conv2(H, X)(:)` with shape `(p + m - 1) x (q + n - 1)`.
 *
 * @param H - 2-D convolution kernel of shape `p x q`
 * @param mOrDims - Number of rows `m` (when `n` is supplied) or `[m, n]` dimension pair
 * @param n - Number of columns `n` (when `mOrDims` is a scalar)
 * @returns 2-D convolution matrix `T` of shape `((p + m - 1) * (q + n - 1)) x (m * n)`
 */
export function convmtx2(
  H: Image2D,
  mOrDims: number | readonly [number, number],
  n?: number
): Image2D {
  const { rows: p, cols: q, data: hData } = assert2DImage('convmtx2', H);
  let m: number;
  let colsN: number;
  if (Array.isArray(mOrDims)) {
    if (mOrDims.length !== 2) {
      throw new RangeError('convmtx2: dimensions array must have length 2 ([m, n])');
    }
    m = assertImagePositiveInt('convmtx2', 'm', mOrDims[0]);
    colsN = assertImagePositiveInt('convmtx2', 'n', mOrDims[1]);
  } else {
    m = assertImagePositiveInt('convmtx2', 'm', mOrDims);
    colsN = assertImagePositiveInt('convmtx2', 'n', n);
  }

  const outH = p + m - 1;
  const outW = q + colsN - 1;
  const numRows = outH * outW;
  const numCols = m * colsN;
  const T = new Float64Array(numRows * numCols);

  // Column-major index of X(r, c) is c * m + r
  // Column-major index of Y(yr, yc) is yc * outH + yr
  // Y(r + hr, c + hc) += H(hr, hc) * X(r, c)
  for (let c = 0; c < colsN; c++) {
    for (let r = 0; r < m; r++) {
      const colIdx = c * m + r;
      for (let hc = 0; hc < q; hc++) {
        const ycBase = (c + hc) * outH;
        for (let hr = 0; hr < p; hr++) {
          const rowIdx = ycBase + (r + hr);
          T[rowIdx * numCols + colIdx] = hData[hr * q + hc]!;
        }
      }
    }
  }
  return flatTo2D(T, numRows, numCols);
}
