/**
 * Saturating image arithmetic, linear combinations, channel matrix transforms,
 * and lookup-table remapping (MATLAB `imadd`, `imsubtract`, `immultiply`, `imdivide`,
 * `imabsdiff`, `imcomplement`, `imlincomb`, `imapplymatrix`, and `intlut` parity).
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  type Image3D,
  type ImageDtype,
  type NDImage,
  assert2DImage,
  assertDtype,
  assertImageFiniteNumber,
  dtypeMax,
  dtypeRange,
  flattenND,
  saturateValue,
  unflattenND,
} from '../img-core/types.js';

/** Options for saturating image arithmetic functions. */
export interface ImageArithmeticOptions {
  /**
   * Output storage dtype controlling rounding and saturation
   * (default `'float64'`, no clipping; integer dtypes like `'uint8'` / `'uint16'`
   * round half away from zero and saturate to the dtype range).
   */
  dtype?: ImageDtype;
}

/** One weighted image term for structured {@link imlincomb} calls. */
export interface LinearCombTerm {
  /** Real scalar multiplier. */
  weight: number;
  /** Input N-D numeric image (all terms must have identical shape). */
  image: NDImage;
}

/** Applies a binary arithmetic operation to scalar/NDImage inputs with optional dtype saturation. */
function applyBinaryImageOp(
  fn: string,
  a: number | NDImage,
  b: number | NDImage,
  op: (x: number, y: number, isInt: boolean) => number,
  options: ImageArithmeticOptions = {}
): number | NDImage {
  const dtype = assertDtype(fn, options.dtype ?? 'float64');
  const isInt = dtypeRange(dtype) !== null;

  const aIsNum = typeof a === 'number';
  const bIsNum = typeof b === 'number';

  if (aIsNum && bIsNum) {
    return saturateValue(op(a, b, isInt), dtype);
  }
  if (!aIsNum && bIsNum) {
    const fa = flattenND(fn, a);
    const out = new Float64Array(fa.data.length);
    for (let i = 0; i < out.length; i++) {
      out[i] = saturateValue(op(fa.data[i]!, b, isInt), dtype);
    }
    return unflattenND(out, fa.shape);
  }
  if (aIsNum && !bIsNum) {
    const fb = flattenND(fn, b);
    const out = new Float64Array(fb.data.length);
    for (let i = 0; i < out.length; i++) {
      out[i] = saturateValue(op(a, fb.data[i]!, isInt), dtype);
    }
    return unflattenND(out, fb.shape);
  }

  const fa = flattenND(fn, a);
  const fb = flattenND(fn, b);
  if (fa.shape.length !== fb.shape.length || fa.shape.some((s, idx) => s !== fb.shape[idx])) {
    throw new RangeError(`${fn}: operand shapes must match`);
  }
  const out = new Float64Array(fa.data.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = saturateValue(op(fa.data[i]!, fb.data[i]!, isInt), dtype);
  }
  return unflattenND(out, fa.shape);
}

/**
 * Adds two images or an image and a scalar with optional integer dtype saturation
 * (MATLAB `imadd` parity).
 *
 * @param a - First image or scalar
 * @param b - Second image (same shape as `a`) or scalar
 * @param options - Optional `{ dtype }` (e.g. `'uint8'` saturates `250 + 10` to `255`)
 * @returns Sum image or scalar
 */
export function imadd(a: number, b: number, options?: ImageArithmeticOptions): number;
export function imadd(a: NDImage, b: NDImage | number, options?: ImageArithmeticOptions): NDImage;
export function imadd(a: number, b: NDImage, options?: ImageArithmeticOptions): NDImage;
export function imadd(
  a: number | NDImage,
  b: number | NDImage,
  options: ImageArithmeticOptions = {}
): number | NDImage {
  return applyBinaryImageOp('imadd', a, b, (x, y) => x + y, options);
}

/**
 * Subtracts two images or a scalar from an image with optional integer dtype saturation
 * (MATLAB `imsubtract` parity).
 *
 * @param a - Minuend image or scalar
 * @param b - Subtrahend image (same shape as `a`) or scalar
 * @param options - Optional `{ dtype }` (e.g. `'uint8'` clamps negative values to `0`)
 * @returns Difference image or scalar
 */
export function imsubtract(a: number, b: number, options?: ImageArithmeticOptions): number;
export function imsubtract(
  a: NDImage,
  b: NDImage | number,
  options?: ImageArithmeticOptions
): NDImage;
export function imsubtract(a: number, b: NDImage, options?: ImageArithmeticOptions): NDImage;
export function imsubtract(
  a: number | NDImage,
  b: number | NDImage,
  options: ImageArithmeticOptions = {}
): number | NDImage {
  return applyBinaryImageOp('imsubtract', a, b, (x, y) => x - y, options);
}

/**
 * Multiplies two images elementwise or scales an image with optional integer dtype saturation
 * (MATLAB `immultiply` parity).
 *
 * @param a - First image or scalar
 * @param b - Second image (same shape as `a`) or scalar
 * @param options - Optional `{ dtype }`
 * @returns Elementwise product image or scalar
 */
export function immultiply(a: number, b: number, options?: ImageArithmeticOptions): number;
export function immultiply(
  a: NDImage,
  b: NDImage | number,
  options?: ImageArithmeticOptions
): NDImage;
export function immultiply(a: number, b: NDImage, options?: ImageArithmeticOptions): NDImage;
export function immultiply(
  a: number | NDImage,
  b: number | NDImage,
  options: ImageArithmeticOptions = {}
): number | NDImage {
  return applyBinaryImageOp('immultiply', a, b, (x, y) => x * y, options);
}

/**
 * Divides two images elementwise or divides an image by a scalar with optional
 * integer dtype saturation (MATLAB `imdivide` parity).
 *
 * For integer dtypes, division by zero saturates (`+Inf -> max`, `-Inf -> min`, `0 / 0 -> 0`).
 *
 * @param a - Dividend image or scalar
 * @param b - Divisor image (same shape as `a`) or scalar
 * @param options - Optional `{ dtype }`
 * @returns Elementwise quotient image or scalar
 */
export function imdivide(a: number, b: number, options?: ImageArithmeticOptions): number;
export function imdivide(
  a: NDImage,
  b: NDImage | number,
  options?: ImageArithmeticOptions
): NDImage;
export function imdivide(a: number, b: NDImage, options?: ImageArithmeticOptions): NDImage;
export function imdivide(
  a: number | NDImage,
  b: number | NDImage,
  options: ImageArithmeticOptions = {}
): number | NDImage {
  return applyBinaryImageOp(
    'imdivide',
    a,
    b,
    (x, y, isInt) => {
      if (isInt && x === 0 && y === 0) return 0;
      return x / y;
    },
    options
  );
}

/**
 * Computes the elementwise absolute difference `|a - b|` of two images (or scalars)
 * with optional dtype saturation (MATLAB `imabsdiff` parity).
 *
 * @param a - First image or scalar
 * @param b - Second image (same shape as `a`) or scalar
 * @param options - Optional `{ dtype }`
 * @returns Absolute difference image or scalar
 */
export function imabsdiff(a: number, b: number, options?: ImageArithmeticOptions): number;
export function imabsdiff(
  a: NDImage,
  b: NDImage | number,
  options?: ImageArithmeticOptions
): NDImage;
export function imabsdiff(a: number, b: NDImage, options?: ImageArithmeticOptions): NDImage;
export function imabsdiff(
  a: number | NDImage,
  b: number | NDImage,
  options: ImageArithmeticOptions = {}
): number | NDImage {
  return applyBinaryImageOp('imabsdiff', a, b, (x, y) => Math.abs(x - y), options);
}

/**
 * Computes the intensity complement of an image (MATLAB `imcomplement` parity).
 *
 * Computes `1 - x` for floating-point images (default), `255 - x` for `'uint8'`,
 * `65535 - x` for `'uint16'`, and `max - x` (or `-x - 1` for signed integers) per dtype.
 *
 * @param image - Input scalar or N-D numeric image
 * @param options - Optional `{ dtype }` (default `'float64'`)
 * @returns Complemented image or scalar
 */
export function imcomplement(image: number, options?: ImageArithmeticOptions): number;
export function imcomplement(image: NDImage, options?: ImageArithmeticOptions): NDImage;
export function imcomplement(
  image: number | NDImage,
  options: ImageArithmeticOptions = {}
): number | NDImage {
  const dtype = assertDtype('imcomplement', options.dtype ?? 'float64');
  const maxVal = dtypeMax(dtype);
  const comp = (x: number): number => {
    if (dtype === 'int8' || dtype === 'int16' || dtype === 'int32') {
      return saturateValue(-x - 1, dtype);
    }
    return saturateValue(maxVal - x, dtype);
  };

  if (typeof image === 'number') {
    return comp(image);
  }
  const flat = flattenND('imcomplement', image);
  const out = new Float64Array(flat.data.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = comp(flat.data[i]!);
  }
  return unflattenND(out, flat.shape);
}

/**
 * Computes a linear combination of images `sum_i (k_i * A_i) + offset` in double precision
 * before applying a single final rounding and saturation to `dtype`
 * (MATLAB `imlincomb` parity).
 *
 * @param terms - Non-empty array of `{ weight, image }` pairs (all images must have equal shape)
 * @param offset - Optional additive scalar constant (default `0`)
 * @param options - Optional `{ dtype }` (default `'float64'`)
 * @returns Linear combination image
 */
export function imlincomb(
  terms: readonly LinearCombTerm[],
  offset: number = 0,
  options: ImageArithmeticOptions = {}
): NDImage {
  if (!Array.isArray(terms) || terms.length === 0) {
    throw new TypeError('imlincomb: terms must be a non-empty array of { weight, image } objects');
  }
  const off = assertImageFiniteNumber('imlincomb', 'offset', offset);
  const dtype = assertDtype('imlincomb', options.dtype ?? 'float64');

  const firstTerm = terms[0]!;
  if (firstTerm === null || typeof firstTerm !== 'object' || !('image' in firstTerm)) {
    throw new TypeError('imlincomb: each term must be an object with { weight, image }');
  }
  const w0 = assertImageFiniteNumber('imlincomb', 'terms[0].weight', firstTerm.weight);
  const f0 = flattenND('imlincomb', firstTerm.image);
  const n = f0.data.length;
  const acc = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    acc[i] = w0 * f0.data[i]! + off;
  }

  for (let t = 1; t < terms.length; t++) {
    const term = terms[t];
    if (term === null || typeof term !== 'object' || !('image' in term)) {
      throw new TypeError(`imlincomb: terms[${t}] must be an object with { weight, image }`);
    }
    const wt = assertImageFiniteNumber('imlincomb', `terms[${t}].weight`, term.weight);
    const ft = flattenND('imlincomb', term.image);
    if (ft.shape.length !== f0.shape.length || ft.shape.some((s, idx) => s !== f0.shape[idx])) {
      throw new RangeError(`imlincomb: terms[${t}].image shape does not match terms[0].image`);
    }
    for (let i = 0; i < n; i++) {
      acc[i] = acc[i]! + wt * ft.data[i]!;
    }
  }

  for (let i = 0; i < n; i++) {
    acc[i] = saturateValue(acc[i]!, dtype);
  }
  return unflattenND(acc, f0.shape);
}

/**
 * Applies a linear channel transformation `Y(r, c) = M * X(r, c) + C` to a multi-channel
 * `H x W x P` image (or `N x P` pixel matrix) (MATLAB `imapplymatrix` parity).
 *
 * When `M` has 1 row (`1 x P`), returns a 2-D `H x W` image (or 1-D vector for `N x P` input).
 * Otherwise returns an `H x W x Q` multi-channel image (or `N x Q` matrix).
 *
 * @param M - Transformation matrix of shape `Q x P`
 * @param image - Multi-channel `H x W x P` image or `N x P` matrix
 * @param C - Optional additive bias scalar or length-`Q` vector (default `0`)
 * @param options - Optional `{ dtype }` (default `'float64'`)
 * @returns Transformed image
 */
export function imapplymatrix(
  M: Image2D,
  image: Image3D | Image2D,
  C: number | readonly number[] = 0,
  options: ImageArithmeticOptions = {}
): Image3D | Image2D | number[] {
  const mat = assert2DImage('imapplymatrix', M);
  const q = mat.rows;
  const p = mat.cols;
  const dtype = assertDtype('imapplymatrix', options.dtype ?? 'float64');

  const bias = new Float64Array(q);
  if (typeof C === 'number') {
    const cv = assertImageFiniteNumber('imapplymatrix', 'C', C);
    bias.fill(cv);
  } else if (Array.isArray(C) && C.length === q) {
    for (let i = 0; i < q; i++) {
      bias[i] = assertImageFiniteNumber('imapplymatrix', `C[${i}]`, C[i]);
    }
  } else {
    throw new RangeError(`imapplymatrix: C must be a scalar or length-${q} vector`);
  }

  const flat = flattenND('imapplymatrix', image);
  if (flat.shape.length !== 2 && flat.shape.length !== 3) {
    throw new RangeError('imapplymatrix: image must be 2-D (N x P) or 3-D (H x W x P)');
  }
  const inCh = flat.shape[flat.shape.length - 1]!;
  if (inCh !== p) {
    throw new RangeError(
      `imapplymatrix: matrix columns (${p}) must match image channel count (${inCh})`
    );
  }

  const numPixels = flat.data.length / p;
  const out = new Float64Array(numPixels * q);
  for (let px = 0; px < numPixels; px++) {
    const inBase = px * p;
    const outBase = px * q;
    for (let r = 0; r < q; r++) {
      const mBase = r * p;
      let sum = bias[r]!;
      for (let c = 0; c < p; c++) {
        sum += mat.data[mBase + c]! * flat.data[inBase + c]!;
      }
      out[outBase + r] = saturateValue(sum, dtype);
    }
  }

  if (flat.shape.length === 3) {
    const [h, w] = [flat.shape[0]!, flat.shape[1]!];
    if (q === 1) {
      return unflattenND(out, [h, w]) as Image2D;
    }
    return unflattenND(out, [h, w, q]) as Image3D;
  }
  const nRows = flat.shape[0]!;
  if (q === 1) {
    return Array.from(out);
  }
  return unflattenND(out, [nRows, q]) as Image2D;
}

/**
 * Remaps integer pixel intensities through a 1-D lookup table (MATLAB `intlut` parity).
 *
 * For each pixel `v`, computes index `clamp(round(v), 0, lut.length - 1)` and outputs `lut[idx]`.
 * Supports arbitrary N-D images and LUTs of any positive length (e.g. 256 for uint8 or 65536 for uint16).
 *
 * @param image - Input N-D numeric image
 * @param lut - 1-D lookup table array
 * @returns Remapped N-D image with the same shape as `image`
 */
export function intlut(image: NDImage, lut: readonly number[]): NDImage {
  const flat = flattenND('intlut', image);
  if (!Array.isArray(lut) || lut.length === 0) {
    throw new TypeError('intlut: lut must be a non-empty 1-D numeric array');
  }
  const lutLen = lut.length;
  for (let i = 0; i < lutLen; i++) {
    if (typeof lut[i] !== 'number') {
      throw new TypeError(`intlut: lut[${i}] must be a number`);
    }
  }
  const maxIdx = lutLen - 1;
  const out = new Float64Array(flat.data.length);
  for (let i = 0; i < out.length; i++) {
    const v = flat.data[i]!;
    if (Number.isNaN(v)) {
      out[i] = NaN;
    } else {
      const idx = Math.round(v);
      const clamped = idx < 0 ? 0 : idx > maxIdx ? maxIdx : idx;
      out[i] = lut[clamped]!;
    }
  }
  return unflattenND(out, flat.shape);
}
