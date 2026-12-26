/**
 * Perimeter, ultimate erosion and bit packing of binary images: `bwperim`, `bwulterode`,
 * `bwpack`, `bwunpack` (MATLAB).
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type Image2D,
  type NDImage,
  assert2DImage,
  assertImageFiniteNumber,
  flatTo2D,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import { euclideanFeatureMap, euclideanFromFeatures } from '../img-label/distance-maps.js';
import { kernelFrom, padForKernel, withDataOf, toBinary } from './neighborhood.js';
import { connectivityKernel, regionalMaxFlat } from './reconstruction.js';
import { type ImageConnectivity, resolveConnectivity } from './structuring.js';

/**
 * Perimeter of the objects of a binary image (MATLAB `bwperim`): the set elements with at least
 * one zero neighbour. Elements outside the image are zero, so an object ends at the border.
 *
 * @param bw - Binary image; non-zero elements are true
 * @param conn - Connectivity of the background test (default 4 in 2-D, 6 in 3-D)
 * @returns Array of 0 and 1
 *
 * @example
 * bwperim([[1, 1, 1], [1, 1, 1], [1, 1, 1]]) // [[1, 1, 1], [1, 0, 1], [1, 1, 1]]
 */
export function bwperim(bw: NDImage, conn: ImageConnectivity = 'minimal'): NDImage {
  const fn = 'bwperim';
  const img = toBinary(flattenND(fn, bw));
  const w = padForKernel(img, connectivityKernel(fn, conn, img.shape.length), 'constant', 0);
  return unflattenND(
    Float64Array.from(w.positions, (p) =>
      w.data[p] !== 0 && w.deltas.some((d) => w.data[p + d] === 0) ? 1 : 0
    ),
    img.shape
  );
}

/** Distance metric of {@link bwulterode}. */
export type BwdistMethod = 'euclidean' | 'cityblock' | 'chessboard' | 'quasi-euclidean';

/** Distance to the closest zero element by repeated relaxation over weighted neighbours. */
function chamferDistance(img: FlatND, step: (rank: number) => number): Float64Array {
  const ndim = img.shape.length;
  const box = resolveConnectivity('bwulterode', 'maximal', ndim);
  const k = kernelFrom(box, new Array<number>(ndim).fill(1));
  const cost = Array.from({ length: k.offsets.length / ndim }, (_, j) => {
    let rank = 0;
    for (let d = 0; d < ndim; d++) rank += Math.abs(k.offsets[j * ndim + d]);
    return step(rank);
  });
  const w = padForKernel(
    withDataOf(
      img,
      img.data.map((v) => (v === 0 ? 0 : Infinity))
    ),
    k,
    'constant',
    Infinity
  );
  const { data, positions, deltas } = w;
  const relax = (p: number, forward: boolean): void => {
    for (let j = 0; j < deltas.length; j++) {
      const isBehind = deltas[j] < 0;
      if (isBehind !== forward) continue;
      const t = data[p + deltas[j]] + cost[j];
      if (t < data[p]) data[p] = t;
    }
  };
  // Without obstacles a forward and a backward scan are exact for these weights.
  for (const p of positions) relax(p, true);
  for (let i = positions.length - 1; i >= 0; i--) relax(positions[i], false);
  return Float64Array.from(positions, (p) => data[p]);
}

/**
 * Ultimate erosion (MATLAB `bwulterode`): the regional maxima of the distance transform of the
 * complement, i.e. the last element or elements that repeated erosion leaves of each object.
 *
 * @param bw - Binary image; non-zero elements are true
 * @param method - Distance metric (default `'euclidean'`)
 * @param conn - Connectivity of the regional maxima (default 8 in 2-D, 26 in 3-D)
 * @returns Array of 0 and 1
 *
 * @example
 * bwulterode([0, 1, 1, 1, 0]) // [0, 0, 1, 0, 0]
 */
export function bwulterode(
  bw: NDImage,
  method: BwdistMethod = 'euclidean',
  conn: ImageConnectivity = 'maximal'
): NDImage {
  const fn = 'bwulterode';
  const img = toBinary(flattenND(fn, bw));
  const ndim = img.shape.length;
  let dist: Float64Array;
  switch (method) {
    case 'euclidean': {
      const unit = new Array<number>(ndim).fill(1);
      dist = euclideanFromFeatures(img, euclideanFeatureMap(img, unit), unit);
      break;
    }
    case 'cityblock':
      dist = chamferDistance(img, (rank) => rank);
      break;
    case 'chessboard':
      dist = chamferDistance(img, () => 1);
      break;
    case 'quasi-euclidean':
      dist = chamferDistance(img, Math.sqrt);
      break;
    default:
      throw new TypeError(`${fn}: unknown distance method "${String(method)}"`);
  }
  const maxima = regionalMaxFlat(withDataOf(img, dist), connectivityKernel(fn, conn, ndim));
  return unflattenND(
    maxima.map((v, i) => (v !== 0 && img.data[i] !== 0 ? 1 : 0)),
    img.shape
  );
}

/**
 * Packs a binary image into 32-bit words (MATLAB `bwpack`): 32 rows of a column form one
 * unsigned integer, the first row in the least significant bit.
 *
 * @param bw - Binary image with `m` rows; non-zero elements are true
 * @returns `ceil(m / 32)` rows of integers in `[0, 2^32)`
 *
 * @example
 * bwpack([[1, 0], [1, 1]]) // [[3, 2]]
 */
export function bwpack(bw: Image2D): number[][] {
  const { rows, cols, data } = assert2DImage('bwpack', bw, true);
  const out = Array.from({ length: Math.ceil(rows / 32) }, () => new Array<number>(cols).fill(0));
  data.forEach((v, i) => {
    const r = Math.floor(i / cols);
    if (v !== 0) out[Math.floor(r / 32)][i % cols] += 2 ** (r % 32);
  });
  return out;
}

/**
 * Unpacks an image that {@link bwpack} packed (MATLAB `bwunpack`).
 *
 * @param packed - Rows of unsigned 32-bit integers
 * @param m - Number of rows of the unpacked image (default 32 per packed row)
 * @returns Array of 0 and 1
 *
 * @example
 * bwunpack([[3, 2]], 2) // [[1, 0], [1, 1]]
 */
export function bwunpack(packed: Image2D, m?: number): number[][] {
  const fn = 'bwunpack';
  const { rows, cols, data } = assert2DImage(fn, packed, true);
  if (data.some((v) => !Number.isInteger(v) || v < 0 || v >= 2 ** 32)) {
    throw new RangeError(`${fn}: the packed image must hold unsigned 32-bit integers`);
  }
  const height = m === undefined ? 32 * rows : assertImageFiniteNumber(fn, 'm', m);
  if (!Number.isInteger(height) || height < 0 || height > 32 * rows) {
    throw new RangeError(`${fn}: m must be an integer in [0, ${32 * rows}]`);
  }
  const out = new Float64Array(height * cols);
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < cols; c++) {
      out[r * cols + c] = Math.floor(data[Math.floor(r / 32) * cols + c] / 2 ** (r % 32)) % 2;
    }
  }
  return flatTo2D(out, height, cols);
}
