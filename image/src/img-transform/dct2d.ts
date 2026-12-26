/**
 * Two-dimensional discrete cosine transform: `dct2`, `idct2`, `dctmtx` (MATLAB).
 *
 * @packageDocumentation
 */

import { dctn, idctn } from '@danielsimonjr/mathts-signal/internal';
import { type Image2D, assert2DImage, assertImagePositiveInt } from '../img-core/types.js';

function transformSize(
  fn: string,
  size: readonly [number, number] | undefined,
  rows: number,
  cols: number
): [number, number] {
  if (size === undefined) return [rows, cols];
  if (!Array.isArray(size) || size.length !== 2) {
    throw new TypeError(`${fn}: size must be [rows, cols]`);
  }
  return [
    assertImagePositiveInt(fn, 'size[0]', size[0]),
    assertImagePositiveInt(fn, 'size[1]', size[1]),
  ];
}

/**
 * Orthonormal type-II discrete cosine transform of an image (MATLAB `dct2`).
 *
 * @param image - Image
 * @param size - `[rows, cols]` of the transform; the image is cut or padded with zeros at the end
 * @returns Coefficients; `[0][0]` is the mean times `sqrt(rows * cols)`
 *
 * @example
 * dct2([[1, 1], [1, 1]]) // [[2, 0], [0, 0]] up to rounding
 */
export function dct2(image: Image2D, size?: readonly [number, number]): number[][] {
  const fn = 'dct2';
  const { rows, cols } = assert2DImage(fn, image);
  return dctn(image, { type: 2, s: transformSize(fn, size, rows, cols), norm: 'ortho' });
}

/**
 * Inverse of {@link dct2} (MATLAB `idct2`): the orthonormal type-III cosine transform.
 *
 * @param coefficients - Coefficients
 * @param size - `[rows, cols]` of the transform; the coefficients are cut or padded with zeros
 * @returns Image
 */
export function idct2(coefficients: Image2D, size?: readonly [number, number]): number[][] {
  const fn = 'idct2';
  const { rows, cols } = assert2DImage(fn, coefficients);
  return idctn(coefficients, { type: 2, s: transformSize(fn, size, rows, cols), norm: 'ortho' });
}

/**
 * Matrix of the orthonormal cosine transform (MATLAB `dctmtx`): `D * A * D'` is `dct2(A)` for a
 * square image `A`.
 *
 * @param n - Size of the matrix
 * @returns `n x n` orthogonal matrix
 *
 * @example
 * dctmtx(2) // approximately [[0.7071, 0.7071], [0.7071, -0.7071]]
 */
export function dctmtx(n: number): number[][] {
  const size = assertImagePositiveInt('dctmtx', 'n', n);
  return Array.from({ length: size }, (_, k) =>
    Array.from({ length: size }, (__, j) =>
      k === 0
        ? 1 / Math.sqrt(size)
        : // The numerator modulo 4n keeps the argument small and the entries symmetric.
          Math.sqrt(2 / size) * Math.cos((Math.PI * (((2 * j + 1) * k) % (4 * size))) / (2 * size))
    )
  );
}
