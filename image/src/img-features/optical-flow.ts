/**
 * Motion between images: Wolfram `ImageFeatureTrack` and `ImageDisplacements`.
 *
 * @packageDocumentation
 */

import { type Image2D, assertImagePositiveInt, flatTo2D } from '../img-core/types.js';
import { type RasterImage, assertPixelRadius } from '../img-objects/raster.js';
import { uniform1dFlat } from '../img-spatial/box-uniform.js';
import { gaussianFilter } from '../img-spatial/gaussian.js';
import { type ImageCornersOptions, imageCorners, readIntensity } from './feature-detect.js';
import { sampleBilinear } from './feature-match.js';

/** Options for {@link imageDisplacements}. */
export interface ImageDisplacementsOptions {
  /** Radius of the averaging window (default 7). */
  radius?: number;
  /** Refinement steps per resolution level (default 10). */
  iterations?: number;
  /** Number of resolution levels, each half as large as the one before (default 1). */
  levels?: number;
}

/** Options for {@link imageFeatureTrack}. */
export interface ImageFeatureTrackOptions {
  /** Points to follow (default: the corners of the first image). */
  points?: readonly (readonly [number, number])[];
  /** Radius of the tracked window (default 7). */
  radius?: number;
  /** Largest number of refinement steps per level (default 30). */
  iterations?: number;
  /** Number of resolution levels (default 3; fewer when the images are small). */
  levels?: number;
  /** Options of the corner detection when `points` is not given. */
  corners?: ImageCornersOptions;
}

interface Frame {
  rows: number;
  cols: number;
  data: Float64Array;
}

/** Halves a frame after Gaussian smoothing: pixel `[r, c]` samples `[2 r, 2 c]`. */
function halveFrame(f: Frame): Frame {
  const smooth = gaussianFilter(flatTo2D(f.data, f.rows, f.cols), 1, {
    mode: 'nearest',
  }) as Image2D;
  const rows = Math.ceil(f.rows / 2);
  const cols = Math.ceil(f.cols / 2);
  return {
    rows,
    cols,
    data: Float64Array.from(
      { length: rows * cols },
      (_, i) => smooth[2 * Math.floor(i / cols)]![2 * (i % cols)]!
    ),
  };
}

/** Resolution pyramid, full resolution first. */
function pyramid(f: Frame, levels: number, smallest: number): Frame[] {
  const out = [f];
  while (out.length < levels) {
    const last = out[out.length - 1]!;
    if (Math.min(last.rows, last.cols) < 2 * smallest) break;
    out.push(halveFrame(last));
  }
  return out;
}

/** Central differences with one-sided ones at the border (`numpy.gradient`). */
function gradients(f: Frame): [Float64Array, Float64Array] {
  const { rows, cols, data } = f;
  const gy = new Float64Array(data.length);
  const gx = new Float64Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const r = Math.floor(i / cols);
    const c = i - r * cols;
    const r0 = Math.max(0, r - 1);
    const r1 = Math.min(rows - 1, r + 1);
    const c0 = Math.max(0, c - 1);
    const c1 = Math.min(cols - 1, c + 1);
    if (r1 > r0) gy[i] = (data[r1 * cols + c]! - data[r0 * cols + c]!) / (r1 - r0);
    if (c1 > c0) gx[i] = (data[r * cols + c1]! - data[r * cols + c0]!) / (c1 - c0);
  }
  return [gy, gx];
}

function windowMean(v: Float64Array, f: Frame, radius: number): Float64Array {
  const size = 2 * radius + 1;
  const shape = [f.rows, f.cols];
  return uniform1dFlat(uniform1dFlat(v, shape, 0, size, 'mirror', 0), shape, 1, size, 'mirror', 0);
}

/** Iterative Lucas-Kanade refinement of a dense flow at one resolution. */
function refineFlow(
  a: Frame,
  b: Frame,
  flow: [Float64Array, Float64Array],
  radius: number,
  iterations: number
): [Float64Array, Float64Array] {
  let [fy, fx] = flow;
  for (let it = 0; it < iterations; it++) {
    const warped: Frame = {
      ...b,
      data: b.data.map((_, i) =>
        sampleBilinear(
          b.data,
          b.rows,
          b.cols,
          Math.floor(i / b.cols) + fy[i]!,
          (i % b.cols) + fx[i]!
        )
      ),
    };
    const [gy, gx] = gradients(warped);
    const error = gy.map((g, i) => g * fy[i]! + gx[i]! * fx[i]! + a.data[i]! - warped.data[i]!);
    const mean = (p: Float64Array, q: Float64Array): Float64Array =>
      windowMean(
        p.map((v, i) => v * q[i]!),
        a,
        radius
      );
    const yy = mean(gy, gy);
    const yx = mean(gy, gx);
    const xx = mean(gx, gx);
    const by = mean(gy, error);
    const bx = mean(gx, error);
    const det = yy.map((v, i) => v * xx[i]! - yx[i]! * yx[i]!);
    // A window without texture gives no displacement.
    fy = det.map((d, i) => (Math.abs(d) < 1e-14 ? 0 : (xx[i]! * by[i]! - yx[i]! * bx[i]!) / d));
    fx = det.map((d, i) => (Math.abs(d) < 1e-14 ? 0 : (yy[i]! * bx[i]! - yx[i]! * by[i]!) / d));
  }
  return [fy, fx];
}

function readFrames(fn: string, images: readonly RasterImage[]): Frame[] {
  if (!Array.isArray(images) || images.length < 2) {
    throw new TypeError(`${fn}: expected an array of at least two images`);
  }
  const frames = images.map((im: RasterImage) => readIntensity(fn, im));
  const { rows, cols } = frames[0]!;
  if (frames.some((f) => f.rows !== rows || f.cols !== cols)) {
    throw new RangeError(`${fn}: images must have the same height and width`);
  }
  return frames;
}

/**
 * Dense displacements between consecutive images (Wolfram `ImageDisplacements`).
 *
 * The iterative Lucas-Kanade method (Le Besnerais and Champagnat 2005) is used, as in
 * `skimage.registration.optical_flow_ilk`. The detail at `[r, c]` of one image is at
 * `[r + dr, c + dc]` in the next one. `levels` above 1 lets it follow larger motions.
 *
 * @param images - Two or more images of the same size with finite values
 * @param options - `{ radius = 7, iterations = 10, levels = 1 }`
 * @returns For every pair of consecutive images an `H x W` array of `[dr, dc]`
 */
export function imageDisplacements(
  images: readonly RasterImage[],
  options: ImageDisplacementsOptions = {}
): [number, number][][][] {
  const fn = 'imageDisplacements';
  const frames = readFrames(fn, images);
  const radius = assertPixelRadius(fn, options.radius ?? 7);
  const iterations = assertImagePositiveInt(fn, 'iterations', options.iterations ?? 10);
  const levels = assertImagePositiveInt(fn, 'levels', options.levels ?? 1);
  const pyramids = frames.map((f) => pyramid(f, levels, 2 * radius + 1));
  return pyramids.slice(1).map((next, k) => {
    const from = pyramids[k]!;
    let flow: [Float64Array, Float64Array] | undefined;
    for (let l = from.length - 1; l >= 0; l--) {
      const a = from[l]!;
      const coarse = from[l + 1];
      const grow = (v: Float64Array): Float64Array =>
        a.data.map(
          (_, i) =>
            2 *
            sampleBilinear(
              v,
              coarse!.rows,
              coarse!.cols,
              Math.floor(i / a.cols) / 2,
              (i % a.cols) / 2
            )
        );
      const start: [Float64Array, Float64Array] = flow
        ? [grow(flow[0]), grow(flow[1])]
        : [new Float64Array(a.data.length), new Float64Array(a.data.length)];
      flow = refineFlow(a, next[l]!, start, radius, iterations);
    }
    const [fy, fx] = flow!;
    const { rows, cols } = from[0]!;
    return Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (__, c): [number, number] => [
        fy[r * cols + c]!,
        fx[r * cols + c]!,
      ])
    );
  });
}

/** Tracks one point between two pyramids; `null` when it is lost. */
function trackPoint(
  a: readonly Frame[],
  b: readonly Frame[],
  grad: readonly [Float64Array, Float64Array][],
  point: readonly [number, number],
  radius: number,
  iterations: number
): [number, number] | null {
  let dy = 0;
  let dx = 0;
  for (let l = a.length - 1; l >= 0; l--) {
    const f = a[l]!;
    const g = b[l]!;
    const [gy, gx] = grad[l]!;
    const y = point[0] / 2 ** l;
    const x = point[1] / 2 ** l;
    if (l < a.length - 1) {
      dy *= 2;
      dx *= 2;
    }
    const at = (v: Float64Array, p: number, q: number): number =>
      sampleBilinear(v, f.rows, f.cols, p, q);
    const window: { p: number; q: number; v: number; gy: number; gx: number }[] = [];
    let yy = 0;
    let yx = 0;
    let xx = 0;
    for (let p = y - radius; p <= y + radius; p++) {
      for (let q = x - radius; q <= x + radius; q++) {
        if (p < 0 || q < 0 || p > f.rows - 1 || q > f.cols - 1) continue;
        const s = { p, q, v: at(f.data, p, q), gy: at(gy, p, q), gx: at(gx, p, q) };
        window.push(s);
        yy += s.gy * s.gy;
        yx += s.gy * s.gx;
        xx += s.gx * s.gx;
      }
    }
    const det = yy * xx - yx * yx;
    if (!(det > 1e-12 * (yy + xx) ** 2) || det === 0) return null;
    for (let it = 0; it < iterations; it++) {
      let by = 0;
      let bx = 0;
      for (const s of window) {
        const e = s.v - sampleBilinear(g.data, g.rows, g.cols, s.p + dy, s.q + dx);
        by += s.gy * e;
        bx += s.gx * e;
      }
      const sy = (xx * by - yx * bx) / det;
      const sx = (yy * bx - yx * by) / det;
      dy += sy;
      dx += sx;
      if (Math.hypot(sy, sx) < 1e-6) break;
    }
  }
  const out: [number, number] = [point[0] + dy, point[1] + dx];
  const { rows, cols } = a[0]!;
  return out[0] >= 0 && out[1] >= 0 && out[0] <= rows - 1 && out[1] <= cols - 1 ? out : null;
}

/**
 * Follows points through a sequence of images (Wolfram `ImageFeatureTrack`) with the pyramidal
 * Lucas-Kanade tracker.
 *
 * @param images - Two or more images of the same size with finite values
 * @param options - `{ points, radius = 7, iterations = 30, levels = 3, corners }`
 * @returns One track per point: its `[row, column]` in every image, and `null` from the image
 *   on where the point left the frame or its window has no texture
 */
export function imageFeatureTrack(
  images: readonly RasterImage[],
  options: ImageFeatureTrackOptions = {}
): ([number, number] | null)[][] {
  const fn = 'imageFeatureTrack';
  const frames = readFrames(fn, images);
  const radius = assertImagePositiveInt(fn, 'radius', options.radius ?? 7);
  const iterations = assertImagePositiveInt(fn, 'iterations', options.iterations ?? 30);
  const levels = assertImagePositiveInt(fn, 'levels', options.levels ?? 3);
  const { rows, cols } = frames[0]!;
  const points = options.points ?? imageCorners(images[0]!, options.corners ?? {});
  if (!Array.isArray(points)) throw new TypeError(`${fn}: points must be an array`);
  for (const p of points as readonly unknown[]) {
    const ok = Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'number');
    if (!ok) throw new TypeError(`${fn}: a point must be a [row, column] pair`);
    const [y, x] = p as [number, number];
    if (!(y >= 0 && x >= 0 && y <= rows - 1 && x <= cols - 1)) {
      throw new RangeError(`${fn}: points must be inside the image`);
    }
  }
  const pyramids = frames.map((f) => pyramid(f, levels, 2 * radius + 1));
  const tracks = points.map((p): ([number, number] | null)[] => [[p[0]!, p[1]!]]);
  for (let k = 1; k < pyramids.length; k++) {
    const from = pyramids[k - 1]!;
    const grad = from.map(gradients);
    for (const track of tracks) {
      const last = track[k - 1]!;
      track.push(last && trackPoint(from, pyramids[k]!, grad, last, radius, iterations));
    }
  }
  return tracks;
}
