/**
 * Point sampling with the nearest, linear and Keys cubic kernels, for the MATLAB transforms.
 *
 * @packageDocumentation
 */

import type { FlatND } from '../img-core/types.js';

/** Interpolation kernel of the MATLAB geometric transforms. */
export type GridKernel = 'nearest' | 'linear' | 'cubic';

/** Interpolation method names of `imrotate` and `imtranslate`. */
export type GridMethod = GridKernel | 'bilinear' | 'bicubic';

/** Maps a method name to a {@link GridKernel}. */
export function gridKernel(fn: string, method: unknown): GridKernel {
  switch (method) {
    case 'nearest':
      return 'nearest';
    case 'linear':
    case 'bilinear':
      return 'linear';
    case 'cubic':
    case 'bicubic':
      return 'cubic';
    default:
      throw new TypeError(`${fn}: unsupported interpolation method "${String(method)}"`);
  }
}

/** The cubic convolution kernel of Keys with `a = -1/2`. */
export function keysCubic(x: number): number {
  const a = Math.abs(x);
  if (a <= 1) return (1.5 * a - 2.5) * a * a + 1;
  if (a < 2) return ((2.5 - 0.5 * a) * a - 4) * a + 2;
  return 0;
}

/**
 * What a point next to the border sees:
 * - `'strict'`: only points inside the sample grid have a value, the others are `fill`;
 * - `'blend'`: the grid continues with `fill`.
 */
export type GridEdge = 'strict' | 'blend';

/** Coordinates this close to the grid count as inside: rotations round to about 1e-13. */
const EDGE_TOLERANCE = 1e-9;

/**
 * Builds a sampler for the leading `rank` axes of an image; the remaining axes are channels.
 * The sampler writes one value per channel to `out[at ...]`.
 */
export function createGridSampler(
  img: FlatND,
  rank: number,
  kernel: GridKernel,
  fill: number,
  edge: GridEdge
): (coords: readonly number[], out: Float64Array, at: number) => void {
  const { data, shape, strides } = img;
  const channels = shape.slice(rank).reduce((a, b) => a * b, 1);
  const width = kernel === 'cubic' ? 4 : kernel === 'linear' ? 2 : 1;
  const index = new Int32Array(rank * width);
  const weight = new Float64Array(rank * width);

  const strictCubic = (n: number, base: number, slot: number): void => {
    // Keys' third-order boundary condition: replace a sample beyond the border by the
    // extrapolation of its three neighbours.
    const share = (from: number, near: number, step: number): void => {
      const w = weight[slot + from];
      weight[slot + from] = 0;
      index[slot + from] = near;
      const parts = n >= 3 ? [3, -3, 1] : n === 2 ? [2, -1] : [1];
      parts.forEach((c, k) => {
        const target = near + k * step;
        for (let j = 0; j < 4; j++) {
          if (j !== from && base + j === target) weight[slot + j] += c * w;
        }
      });
    };
    if (base < 0) share(0, 0, 1);
    if (base + 3 > n - 1) share(3, n - 1, -1);
    for (let j = 0; j < 4; j++) {
      index[slot + j] = Math.min(n - 1, Math.max(0, base + j));
    }
  };

  const gather = (axis: number, offset: number, w: number, channel: number): number => {
    if (axis === rank) return w * (offset < 0 ? fill : data[offset + channel]);
    let sum = 0;
    for (let j = 0; j < width; j++) {
      const s = axis * width + j;
      if (weight[s] === 0) continue;
      const next = offset < 0 || index[s] < 0 ? -1 : offset + index[s] * strides[axis];
      sum += gather(axis + 1, next, w * weight[s], channel);
    }
    return sum;
  };

  return (coords, out, at) => {
    for (let d = 0; d < rank; d++) {
      const n = shape[d];
      let x = coords[d];
      if (edge === 'strict') {
        if (!(x >= -EDGE_TOLERANCE && x <= n - 1 + EDGE_TOLERANCE)) {
          out.fill(fill, at, at + channels);
          return;
        }
        x = Math.min(n - 1, Math.max(0, x));
      }
      const slot = d * width;
      if (kernel === 'nearest') {
        const i = Math.round(x);
        index[slot] = i < 0 || i >= n ? -1 : i;
        weight[slot] = 1;
        continue;
      }
      const f = Math.floor(x);
      const t = x - f;
      const base = kernel === 'linear' ? f : f - 1;
      for (let j = 0; j < width; j++) {
        const i = base + j;
        index[slot + j] = i < 0 || i >= n ? -1 : i;
        weight[slot + j] = kernel === 'linear' ? (j === 0 ? 1 - t : t) : keysCubic(t + 1 - j);
      }
      if (kernel === 'cubic' && edge === 'strict') strictCubic(n, base, slot);
    }
    for (let c = 0; c < channels; c++) out[at + c] = gather(0, 0, 1, c);
  };
}
