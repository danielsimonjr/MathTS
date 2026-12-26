/**
 * Integral images (summed-area tables) and O(1)-per-pixel integral box filters
 * in 2-D and 3-D (MATLAB `integralImage`, `integralImage3`, `integralBoxFilter`,
 * and `integralBoxFilter3` parity).
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  type Image3D,
  assert2DImage,
  assert3DImage,
  assertImageFiniteNumber,
  flatTo2D,
  flatTo3D,
} from './types.js';

/** Orientation mode for {@link integralImage}. */
export type IntegralImageOrientation = 'upright' | 'rotated';

/** Options for {@link integralBoxFilter} and {@link integralBoxFilter3}. */
export interface IntegralBoxFilterOptions {
  /** Scalar normalization factor (defaults to `1 / prod(filterSize)`). */
  normalizationFactor?: number;
}

/**
 * Computes the 2-D integral image (summed-area table) with a leading row and column
 * of zeros (MATLAB `integralImage` parity).
 *
 * - For `orientation = 'upright'` (default), the output has size `(M + 1) x (N + 1)`
 *   where `J[r][c] = sum_{i = 0..r-1, j = 0..c-1} I[i][j]`.
 * - For `orientation = 'rotated'` (45-degree rotated SAT), the output has size
 *   `(M + 1) x (N + 2)` matching Lienhart & Maydt / MATLAB `integralImage(I, 'rotated')`.
 *
 * @param image - 2-D numeric image (`M x N`)
 * @param orientation - `'upright'` (default) or `'rotated'`
 * @returns Integral image array
 */
export function integralImage(
  image: Image2D,
  orientation: IntegralImageOrientation = 'upright'
): Image2D {
  if (orientation !== 'upright' && orientation !== 'rotated') {
    throw new TypeError(`integralImage: invalid orientation "${String(orientation)}"`);
  }
  const { rows, cols, data } = assert2DImage('integralImage', image, true);

  if (orientation === 'upright') {
    const outRows = rows + 1;
    const outCols = cols + 1;
    const out = new Float64Array(outRows * outCols);
    for (let r = 0; r < rows; r++) {
      let rowSum = 0;
      const inBase = r * cols;
      const prevBase = r * outCols;
      const currBase = (r + 1) * outCols;
      for (let c = 0; c < cols; c++) {
        rowSum += data[inBase + c]!;
        out[currBase + c + 1] = out[prevBase + c + 1]! + rowSum;
      }
    }
    return flatTo2D(out, outRows, outCols);
  }

  // Rotated 45-degree integral image (M + 1) x (N + 2)
  // RSAT(r, c) = I(r-1, c-1) + RSAT(r-1, c-1) + RSAT(r-1, c+1) - RSAT(r-2, c) + I(r-2, c-1)
  const outRows = rows + 1;
  const outCols = cols + 2;
  const out = new Float64Array(outRows * outCols);
  // First pass: diagonal sums from top-left and top-right
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      const cur = data[(r - 1) * cols + (c - 1)]!;
      const prevRowVal = r >= 2 ? data[(r - 2) * cols + (c - 1)]! : 0;
      const upLeft = out[(r - 1) * outCols + (c - 1)]!;
      const upRight = out[(r - 1) * outCols + (c + 1)]!;
      const up2 = r >= 2 ? out[(r - 2) * outCols + c]! : 0;
      out[r * outCols + c] = cur + prevRowVal + upLeft + upRight - up2;
    }
  }
  // Fill rightmost column (c = cols + 1) by propagating diagonal down-right
  for (let r = 1; r <= rows; r++) {
    const upLeft = out[(r - 1) * outCols + cols]!;
    out[r * outCols + (cols + 1)] = upLeft;
  }
  return flatTo2D(out, outRows, outCols);
}

/**
 * Computes the 3-D integral volume with leading zero slices along all three axes
 * (MATLAB `integralImage3` parity).
 *
 * Output size is `(D + 1) x (M + 1) x (N + 1)` where
 * `J[z][r][c] = sum_{k < z, i < r, j < c} V[k][i][j]`.
 *
 * @param volume - 3-D numeric volume (`D x M x N`)
 * @returns 3-D integral volume of size `(D + 1) x (M + 1) x (N + 1)`
 */
export function integralImage3(volume: Image3D): Image3D {
  const { depth, rows, cols, data } = assert3DImage('integralImage3', volume, true);
  const od = depth + 1;
  const or = rows + 1;
  const oc = cols + 1;
  const out = new Float64Array(od * or * oc);

  const sliceStride = or * oc;
  for (let d = 0; d < depth; d++) {
    const zBase = (d + 1) * sliceStride;
    const prevZBase = d * sliceStride;
    for (let r = 0; r < rows; r++) {
      let rowSum = 0;
      const inBase = (d * rows + r) * cols;
      const rBase = zBase + (r + 1) * oc;
      const prevRBase = zBase + r * oc;
      const pzRBase = prevZBase + (r + 1) * oc;
      const pzPrevRBase = prevZBase + r * oc;
      for (let c = 0; c < cols; c++) {
        rowSum += data[inBase + c]!;
        const c1 = c + 1;
        // 2-D cumulative sum in current slice + previous z-slice cumulative sum
        const sliceCum = out[prevRBase + c1]! - out[pzPrevRBase + c1]! + rowSum;
        out[rBase + c1] = out[pzRBase + c1]! + sliceCum;
      }
    }
  }
  return flatTo3D(out, od, or, oc);
}

/**
 * Applies a 2-D box filter in O(1) operations per pixel using a precomputed
 * upright integral image (MATLAB `integralBoxFilter` parity).
 *
 * @param intImage - Upright integral image of size `(M + 1) x (N + 1)`
 * @param filterSize - Positive odd integer or `[height, width]` pair (default `[3, 3]`)
 * @param options - Optional normalization factor (default `1 / (height * width)`)
 * @returns Valid-region box-filtered image of size `(M - height + 1) x (N - width + 1)`
 */
export function integralBoxFilter(
  intImage: Image2D,
  filterSize: number | readonly [number, number] = [3, 3],
  options: IntegralBoxFilterOptions = {}
): Image2D {
  const { rows: jRows, cols: jCols, data } = assert2DImage('integralBoxFilter', intImage);
  if (jRows < 2 || jCols < 2) {
    throw new RangeError('integralBoxFilter: integral image must have size at least 2x2');
  }
  let fh: number;
  let fw: number;
  if (typeof filterSize === 'number') {
    fh = filterSize;
    fw = filterSize;
  } else if (Array.isArray(filterSize) && filterSize.length === 2) {
    fh = filterSize[0];
    fw = filterSize[1];
  } else {
    throw new TypeError('integralBoxFilter: filterSize must be a positive odd integer or [h, w]');
  }
  if (
    !Number.isInteger(fh) ||
    !Number.isInteger(fw) ||
    fh < 1 ||
    fw < 1 ||
    fh % 2 === 0 ||
    fw % 2 === 0
  ) {
    throw new RangeError('integralBoxFilter: filterSize entries must be positive odd integers');
  }

  const imgRows = jRows - 1;
  const imgCols = jCols - 1;
  if (fh > imgRows || fw > imgCols) {
    throw new RangeError('integralBoxFilter: filterSize exceeds image dimensions');
  }

  const norm =
    options.normalizationFactor === undefined
      ? 1 / (fh * fw)
      : assertImageFiniteNumber(
          'integralBoxFilter',
          'normalizationFactor',
          options.normalizationFactor
        );

  const outRows = imgRows - fh + 1;
  const outCols = imgCols - fw + 1;
  const out = new Float64Array(outRows * outCols);

  for (let r = 0; r < outRows; r++) {
    const r0 = r * jCols;
    const r1 = (r + fh) * jCols;
    const outBase = r * outCols;
    for (let c = 0; c < outCols; c++) {
      const c1 = c + fw;
      const sum = data[r1 + c1]! - data[r0 + c1]! - data[r1 + c]! + data[r0 + c]!;
      out[outBase + c] = sum * norm;
    }
  }
  return flatTo2D(out, outRows, outCols);
}

/**
 * Applies a 3-D box filter in O(1) operations per voxel using a precomputed
 * 3-D integral volume via 8-corner inclusion-exclusion (MATLAB `integralBoxFilter3` parity).
 *
 * @param intVolume - 3-D integral volume of size `(D + 1) x (M + 1) x (N + 1)`
 * @param filterSize - Positive odd integer or `[depth, height, width]` triple (default `[3, 3, 3]`)
 * @param options - Optional normalization factor (default `1 / (fd * fh * fw)`)
 * @returns Valid-region 3-D box-filtered volume
 */
export function integralBoxFilter3(
  intVolume: Image3D,
  filterSize: number | readonly [number, number, number] = [3, 3, 3],
  options: IntegralBoxFilterOptions = {}
): Image3D {
  const { depth: jD, rows: jR, cols: jC, data } = assert3DImage('integralBoxFilter3', intVolume);
  if (jD < 2 || jR < 2 || jC < 2) {
    throw new RangeError('integralBoxFilter3: integral volume must have size at least 2x2x2');
  }
  let fd: number;
  let fh: number;
  let fw: number;
  if (typeof filterSize === 'number') {
    fd = filterSize;
    fh = filterSize;
    fw = filterSize;
  } else if (Array.isArray(filterSize) && filterSize.length === 3) {
    fd = filterSize[0];
    fh = filterSize[1];
    fw = filterSize[2];
  } else {
    throw new TypeError(
      'integralBoxFilter3: filterSize must be a positive odd integer or [d, h, w]'
    );
  }
  if (
    !Number.isInteger(fd) ||
    !Number.isInteger(fh) ||
    !Number.isInteger(fw) ||
    fd < 1 ||
    fh < 1 ||
    fw < 1 ||
    fd % 2 === 0 ||
    fh % 2 === 0 ||
    fw % 2 === 0
  ) {
    throw new RangeError('integralBoxFilter3: filterSize entries must be positive odd integers');
  }

  const volD = jD - 1;
  const volR = jR - 1;
  const volC = jC - 1;
  if (fd > volD || fh > volR || fw > volC) {
    throw new RangeError('integralBoxFilter3: filterSize exceeds volume dimensions');
  }

  const norm =
    options.normalizationFactor === undefined
      ? 1 / (fd * fh * fw)
      : assertImageFiniteNumber(
          'integralBoxFilter3',
          'normalizationFactor',
          options.normalizationFactor
        );

  const outD = volD - fd + 1;
  const outR = volR - fh + 1;
  const outC = volC - fw + 1;
  const out = new Float64Array(outD * outR * outC);
  const jSlice = jR * jC;

  let idx = 0;
  for (let d = 0; d < outD; d++) {
    const z0 = d * jSlice;
    const z1 = (d + fd) * jSlice;
    for (let r = 0; r < outR; r++) {
      const r0 = r * jC;
      const r1 = (r + fh) * jC;
      for (let c = 0; c < outC; c++) {
        const c1 = c + fw;
        const sum =
          data[z1 + r1 + c1]! -
          data[z0 + r1 + c1]! -
          data[z1 + r0 + c1]! -
          data[z1 + r1 + c]! +
          data[z0 + r0 + c1]! +
          data[z0 + r1 + c]! +
          data[z1 + r0 + c]! -
          data[z0 + r0 + c]!;
        out[idx++] = sum * norm;
      }
    }
  }
  return flatTo3D(out, outD, outR, outC);
}
