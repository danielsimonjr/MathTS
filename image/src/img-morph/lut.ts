/**
 * Lookup-table operations on binary images: `makelut`, `applylut` and `bwlookup` (MATLAB).
 *
 * The table index of a neighbourhood is the sum of the column-major weights
 * `[[1, 8, 64], [2, 16, 128], [4, 32, 256]]` (3 x 3) or `[[1, 4], [2, 8]]` (2 x 2) of its
 * non-zero elements, the order of MATLAB.
 *
 * @packageDocumentation
 */

import { type Image2D, assert2DImage, flatTo2D } from '../img-core/types.js';

/** The table index of the 3 x 3 or 2 x 2 neighbourhood of every element; the outside is 0. */
export function lookupIndices(
  data: ArrayLike<number>,
  rows: number,
  cols: number,
  n: 2 | 3
): Int32Array {
  const out = new Int32Array(rows * cols);
  const lead = n === 3 ? 1 : 0; // a 2 x 2 neighbourhood starts at its centre
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let code = 0;
      for (let j = 0; j < n; j++) {
        const cc = c + j - lead;
        if (cc < 0 || cc >= cols) continue;
        for (let i = 0; i < n; i++) {
          const rr = r + i - lead;
          if (rr < 0 || rr >= rows) continue;
          if (data[rr * cols + cc] !== 0) code += 1 << (i + n * j);
        }
      }
      out[r * cols + c] = code;
    }
  }
  return out;
}

/** The `n x n` neighbourhood of a table index. */
export function neighborhoodOf(code: number, n: 2 | 3): number[][] {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (code >> (i + n * j)) & 1)
  );
}

/**
 * Creates a lookup table (MATLAB `makelut`): the values of a function on all `2^(n*n)` binary
 * neighbourhoods.
 *
 * @param fun - Function of an `n x n` array of 0 and 1 that returns a number or a boolean
 * @param n - Size of the neighbourhood, 2 or 3
 * @returns Table with 16 or 512 elements
 *
 * @example
 * makelut((x) => x.flat().reduce((a, b) => a + b) >= 2, 2)
 */
export function makelut(fun: (neighborhood: number[][]) => number | boolean, n: 2 | 3): number[] {
  const fn = 'makelut';
  if (typeof fun !== 'function') throw new TypeError(`${fn}: fun must be a function`);
  if (n !== 2 && n !== 3) throw new RangeError(`${fn}: n must be 2 or 3`);
  return Array.from({ length: 2 ** (n * n) }, (_, code) => {
    const v: unknown = fun(neighborhoodOf(code, n));
    if (typeof v !== 'number' && typeof v !== 'boolean') {
      throw new TypeError(`${fn}: fun must return a number or a boolean`);
    }
    return Number(v);
  });
}

function lookup(fn: string, bw: Image2D, lut: readonly number[]): number[][] {
  const { rows, cols, data } = assert2DImage(fn, bw, true);
  if (!Array.isArray(lut) || lut.some((v) => typeof v !== 'number')) {
    throw new TypeError(`${fn}: lut must be a numeric vector`);
  }
  if (lut.length !== 16 && lut.length !== 512) {
    throw new RangeError(`${fn}: lut must have 16 or 512 elements`);
  }
  const codes = lookupIndices(data, rows, cols, lut.length === 16 ? 2 : 3);
  return flatTo2D(
    Float64Array.from(codes, (k) => lut[k]),
    rows,
    cols
  );
}

/**
 * Filters a binary image with a lookup table (MATLAB `bwlookup`).
 *
 * The element that a 3 x 3 neighbourhood sets is its centre; for 2 x 2 it is the upper-left
 * element. Elements outside the image are 0.
 *
 * @param bw - Binary image; non-zero elements are true
 * @param lut - Table with 16 or 512 elements, as `makelut` returns
 * @returns Image of table values
 *
 * @example
 * bwlookup([[1, 1], [0, 1]], makelut((x) => x[0][0] + x[1][1], 2)) // [[2, 1], [0, 1]]
 */
export function bwlookup(bw: Image2D, lut: readonly number[]): number[][] {
  return lookup('bwlookup', bw, lut);
}

/**
 * Filters a binary image with a lookup table (MATLAB `applylut`, the older name of
 * {@link bwlookup}).
 *
 * @param bw - Binary image; non-zero elements are true
 * @param lut - Table with 16 or 512 elements, as `makelut` returns
 * @returns Image of table values
 */
export function applylut(bw: Image2D, lut: readonly number[]): number[][] {
  return lookup('applylut', bw, lut);
}
