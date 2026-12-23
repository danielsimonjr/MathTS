/**
 * Region restoration: Wolfram `Inpaint`.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImagePositiveInt,
  assertImgPositiveNumber,
} from '../img-core/types.js';
import { isForeground } from '../img-regions/region-core.js';
import {
  type Raster,
  type RasterImage,
  assertPixelRadius,
  planesToRaster,
  rasterPlane,
  readRaster,
  writeRasterAs,
} from './raster.js';

/** Restoration method of {@link inpaint}. */
export type InpaintMethod = 'textureSynthesis' | 'diffusion' | 'totalVariation';

/** Options for {@link inpaint}. */
export interface InpaintOptions {
  /** Restoration method (default `'textureSynthesis'`). */
  method?: InpaintMethod;
  /** Radius of the neighbourhoods compared by `'textureSynthesis'` (default 4). */
  radius?: number;
  /**
   * Largest number of source pixels that `'textureSynthesis'` compares per filled pixel. More
   * candidates are subsampled evenly (default: all).
   */
  maxSamples?: number;
  /** Smoothing `epsilon` of `sqrt(|grad u|^2 + epsilon^2)` in `'totalVariation'` (default 0.01). */
  epsilon?: number;
}

/** Numbering of the unknown pixels. */
interface GridSystem {
  /** Pixel index of each unknown. */
  unknown: number[];
  /** Unknown number of each pixel, or -1. */
  index: Int32Array;
}

/**
 * Solves `sum over edge neighbours w (u_i - u_j) = 0` at the unknown pixels by conjugate
 * gradients, with the known pixels as boundary values. `weight(i, j)` is symmetric.
 */
function solveWeightedLaplace(
  u: Float64Array,
  rows: number,
  cols: number,
  sys: GridSystem,
  weight: (i: number, j: number) => number
): void {
  const n = sys.unknown.length;
  const start: number[] = [0];
  const other: number[] = [];
  const w: number[] = [];
  const diag = new Float64Array(n);
  const rhs = new Float64Array(n);
  sys.unknown.forEach((i, a) => {
    const r = Math.floor(i / cols);
    const c = i - r * cols;
    const near = [
      r > 0 ? i - cols : -1,
      r < rows - 1 ? i + cols : -1,
      c > 0 ? i - 1 : -1,
      c < cols - 1 ? i + 1 : -1,
    ];
    for (const j of near) {
      if (j < 0) continue;
      const v = weight(i, j);
      diag[a] = diag[a]! + v;
      const b = sys.index[j]!;
      if (b >= 0) {
        other.push(b);
        w.push(v);
      } else rhs[a] = rhs[a]! + v * u[j]!;
    }
    start.push(other.length);
  });
  const x = Float64Array.from(sys.unknown, (i) => u[i]!);
  const apply = (v: Float64Array): Float64Array =>
    v.map((t, a) => {
      let s = diag[a]! * t;
      for (let e = start[a]!; e < start[a + 1]!; e++) s -= w[e]! * v[other[e]!]!;
      return s;
    });
  const dot = (p: Float64Array, q: Float64Array): number => p.reduce((s, t, i) => s + t * q[i]!, 0);
  const res = apply(x).map((t, a) => rhs[a]! - t);
  let z = res.map((t, a) => t / diag[a]!);
  let p = Float64Array.from(z);
  let rz = dot(res, z);
  const goal =
    1e-28 *
    Math.max(
      dot(
        rhs,
        rhs.map((t, a) => t / diag[a]!)
      ),
      Number.MIN_VALUE
    );
  for (let it = 0; it < 20 * n + 20 && rz > goal; it++) {
    const ap = apply(p);
    const step = rz / dot(p, ap);
    for (let a = 0; a < n; a++) {
      x[a] = x[a]! + step * p[a]!;
      res[a] = res[a]! - step * ap[a]!;
    }
    z = res.map((t, a) => t / diag[a]!);
    const next = dot(res, z);
    p = z.map((t, a) => t + (next / rz) * p[a]!);
    rz = next;
  }
  sys.unknown.forEach((i, a) => (u[i] = x[a]!));
}

/** Total-variation minimiser at the unknown pixels, by lagged-diffusivity iterations. */
function minimizeVariation(
  u: Float64Array,
  rows: number,
  cols: number,
  sys: GridSystem,
  epsilon: number
): void {
  const inv = new Float64Array(u.length);
  for (let it = 0; it < 500; it++) {
    for (let i = 0; i < u.length; i++) {
      const c = i % cols;
      const dx = c < cols - 1 ? u[i + 1]! - u[i]! : 0;
      const dy = i + cols < u.length ? u[i + cols]! - u[i]! : 0;
      inv[i] = 1 / Math.sqrt(dx * dx + dy * dy + epsilon * epsilon);
    }
    const before = sys.unknown.map((i) => u[i]!);
    // The forward difference at the upper or left pixel owns the edge.
    solveWeightedLaplace(u, rows, cols, sys, (i, j) => inv[Math.min(i, j)]!);
    let change = 0;
    sys.unknown.forEach((i, a) => (change = Math.max(change, Math.abs(u[i]! - before[a]!))));
    if (change < 1e-11) break;
  }
}

/** Non-parametric texture synthesis (Efros and Leung) from the best matching neighbourhood. */
function synthesize(r: Raster, sys: GridSystem, radius: number, maxSamples: number): Float64Array {
  const { rows, cols, channels } = r;
  const data = Float64Array.from(r.data);
  const known = Uint8Array.from(sys.index, (k) => (k < 0 ? 1 : 0));
  const sources: number[] = [];
  for (let i = 0; i < rows * cols; i++) if (known[i] === 1) sources.push(i);
  const step = Math.max(1, Math.ceil(sources.length / maxSamples));
  const usable = Uint8Array.from(known);
  const pending = new Set(sys.unknown);
  const knownAround = (i: number): number => {
    const y = Math.floor(i / cols);
    const x = i - y * cols;
    let s = 0;
    for (let a = Math.max(0, y - 1); a <= Math.min(rows - 1, y + 1); a++) {
      for (let b = Math.max(0, x - 1); b <= Math.min(cols - 1, x + 1); b++)
        s += known[a * cols + b]!;
    }
    return s;
  };
  while (pending.size > 0) {
    // One layer: the pixels with the most known neighbours come first.
    const layer = [...pending]
      .map((i) => ({ i, n: knownAround(i) }))
      .filter((t) => t.n > 0)
      .sort((p, q) => q.n - p.n || p.i - q.i);
    for (const { i } of layer) {
      const y = Math.floor(i / cols);
      const x = i - y * cols;
      let best = Infinity;
      let from = sources[0]!;
      for (let s = 0; s < sources.length; s += step) {
        const q = sources[s]!;
        const qy = Math.floor(q / cols);
        const qx = q - qy * cols;
        let sum = 0;
        let count = 0;
        let missing = 0;
        for (let a = -radius; a <= radius; a++) {
          for (let b = -radius; b <= radius; b++) {
            const py = y + a;
            const px = x + b;
            if (py < 0 || py >= rows || px < 0 || px >= cols) continue;
            const t = py * cols + px;
            if (known[t] === 0) continue;
            const sy = qy + a;
            const sx = qx + b;
            if (sy < 0 || sy >= rows || sx < 0 || sx >= cols || usable[sy * cols + sx] === 0) {
              missing++;
              continue;
            }
            const v = sy * cols + sx;
            for (let k = 0; k < channels; k++) {
              sum += (data[t * channels + k]! - r.data[v * channels + k]!) ** 2;
            }
            count++;
          }
        }
        // A source needs at least half of the compared pixels inside the known region.
        if (count === 0 || count < missing) continue;
        const score = sum / count;
        if (score < best) {
          best = score;
          from = q;
        }
      }
      for (let k = 0; k < channels; k++) data[i * channels + k] = r.data[from * channels + k]!;
      known[i] = 1;
      pending.delete(i);
    }
  }
  return data;
}

/**
 * Restores a marked region of an image from its surroundings (Wolfram `Inpaint`).
 *
 * - `'textureSynthesis'` (default) copies the known pixel whose neighbourhood matches best,
 *   working inward from the region boundary.
 * - `'diffusion'` solves the Laplace equation in the region, a smooth membrane between the
 *   known pixels.
 * - `'totalVariation'` minimises `sum sqrt(|grad u|^2 + epsilon^2)`, which keeps edges sharper.
 *
 * Both equations use the four edge neighbours, and no flow crosses the image border.
 *
 * @param image - Gray or colour image; its values in the region are ignored
 * @param region - Image of the same height and width, nonzero where the image is restored
 * @param options - `{ method, radius = 4, maxSamples, epsilon = 0.01 }`
 * @returns Restored image; the other pixels do not change
 */
export function inpaint<T extends RasterImage>(
  image: T,
  region: Image2D,
  options: InpaintOptions = {}
): T {
  const fn = 'inpaint';
  const r = readRaster(fn, image);
  const m = assert2DImage(fn, region);
  if (m.rows !== r.rows || m.cols !== r.cols) {
    throw new RangeError(`${fn}: region must have the image height and width`);
  }
  const unknown: number[] = [];
  const index = new Int32Array(m.data.length).fill(-1);
  m.data.forEach((v, i) => {
    if (isForeground(v)) index[i] = unknown.push(i) - 1;
    else {
      for (let k = 0; k < r.channels; k++) {
        if (!Number.isFinite(r.data[i * r.channels + k]!)) {
          throw new RangeError(`${fn}: image values outside the region must be finite`);
        }
      }
    }
  });
  if (unknown.length === 0) return writeRasterAs(image, r);
  if (unknown.length === m.data.length) {
    throw new RangeError(`${fn}: region must leave some pixels of the image`);
  }
  const sys: GridSystem = { unknown, index };
  const method = options.method ?? 'textureSynthesis';
  if (method === 'textureSynthesis') {
    const radius = assertPixelRadius(fn, options.radius ?? 4);
    if (radius < 1) throw new RangeError(`${fn}: radius must be at least 1`);
    const maxSamples =
      options.maxSamples === undefined
        ? Infinity
        : assertImagePositiveInt(fn, 'maxSamples', options.maxSamples);
    return writeRasterAs(image, { ...r, data: synthesize(r, sys, radius, maxSamples) });
  }
  if (method !== 'diffusion' && method !== 'totalVariation') {
    throw new TypeError(`${fn}: unsupported method "${String(method)}"`);
  }
  const epsilon = assertImgPositiveNumber(fn, 'epsilon', options.epsilon ?? 0.01);
  const planes = Array.from({ length: r.channels }, (_, k) => {
    const u = rasterPlane(r, k);
    let mean = 0;
    for (let i = 0; i < u.length; i++) {
      if (index[i]! < 0) mean += u[i]! / (u.length - unknown.length);
    }
    for (const i of unknown) u[i] = mean;
    solveWeightedLaplace(u, r.rows, r.cols, sys, () => 1);
    if (method === 'totalVariation') minimizeVariation(u, r.rows, r.cols, sys, epsilon);
    return u;
  });
  return writeRasterAs(image, planesToRaster(planes, r.rows, r.cols, r.color));
}
