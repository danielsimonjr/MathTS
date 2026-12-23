/**
 * Feature matching and registration: Wolfram `ImageCorrespondingPoints`, `ImageAlign` and
 * `ImageStitch`.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  assertImgPositiveNumber,
  createImageRng,
} from '../img-core/types.js';
import { solveLeastSquaresQR } from '../../numeric/splines-and-interpolation/helpers.js';
import {
  type ImageTransformationOptions,
  applyHomography,
  imagePerspectiveTransformation,
  invert3,
} from '../img-objects/image-warps.js';
import { type RasterImage, readRaster, writeRaster } from '../img-objects/raster.js';
import { gaussianFilter } from '../img-spatial/gaussian.js';
import { type ImageKeypointsOptions, imageKeypoints, readIntensity } from './feature-detect.js';

/** Geometric model that relates two images. */
export type AlignmentModel = 'translation' | 'rigid' | 'similarity' | 'affine' | 'perspective';

/** Options for {@link imageCorrespondingPoints}. */
export interface CorrespondingPointsOptions extends ImageKeypointsOptions {
  /** Keep only pairs that one transformation of this kind explains (default `'perspective'`). */
  transformation?: AlignmentModel | 'none';
  /** Largest reprojection error of a kept pair in pixels (default 3). */
  tolerance?: number;
  /** Largest ratio of the best to the second-best descriptor distance (default 0.8). */
  ratio?: number;
  /** Region of the second image where keypoints are taken (`masking` is for the first one). */
  secondMasking?: Image2D;
  /** Seed of the random model search (default 1, so that results repeat). */
  seed?: number;
}

/** Options for {@link imageAlign} and {@link imageStitch}. */
export interface ImageAlignOptions extends Omit<CorrespondingPointsOptions, 'transformation'> {
  /** Transformation model (default `'similarity'`; `'perspective'` for `imageStitch`). */
  transformation?: AlignmentModel;
  /** Interpolation of the moved image (default `'bilinear'`). */
  resampling?: ImageTransformationOptions['resampling'];
  /** Value of the pixels that the image does not reach (default 0). */
  background?: number;
}

type Point = [number, number];
type Matrix3 = [number[], number[], number[]];

/** Samples per side of a descriptor patch. */
const PATCH = 9;
/** Number of point pairs that fix each model. */
const MIN_PAIRS: Record<AlignmentModel, number> = {
  translation: 1,
  rigid: 2,
  similarity: 2,
  affine: 3,
  perspective: 4,
};

/** Bilinear value with repeated borders. */
export function sampleBilinear(
  data: Float64Array,
  rows: number,
  cols: number,
  y: number,
  x: number
): number {
  const yy = Math.min(rows - 1, Math.max(0, y));
  const xx = Math.min(cols - 1, Math.max(0, x));
  const r = Math.min(Math.floor(yy), Math.max(0, rows - 2));
  const c = Math.min(Math.floor(xx), Math.max(0, cols - 2));
  const down = rows > 1 ? cols : 0;
  const right = cols > 1 ? 1 : 0;
  const i = r * cols + c;
  const a = yy - r;
  const b = xx - c;
  return (
    (1 - a) * ((1 - b) * data[i]! + b * data[i + right]!) +
    a * ((1 - b) * data[i + down]! + b * data[i + down + right]!)
  );
}

interface Described {
  position: Point;
  sign: number;
  descriptor: Float64Array;
}

/** Keypoints with a rotated, scaled and contrast-normalised patch as the descriptor. */
function describe(fn: string, image: RasterImage, options: ImageKeypointsOptions): Described[] {
  const { rows, cols, plane } = readIntensity(fn, image);
  const smooth = readRaster(fn, gaussianFilter(plane, 1)).data;
  const at = (y: number, x: number): number => sampleBilinear(smooth, rows, cols, y, x);
  const out: Described[] = [];
  for (const k of imageKeypoints(image, options)) {
    const [y, x] = k.position;
    // Orientation: intensity centroid of the disk of radius 3 * scale, relative to its mean.
    const radius = Math.max(3, Math.round(3 * k.scale));
    let my = 0;
    let mx = 0;
    const mean = at(y, x);
    for (let a = -radius; a <= radius; a++) {
      for (let b = -radius; b <= radius; b++) {
        if (a * a + b * b > radius * radius) continue;
        const v = at(y + a, x + b) - mean;
        my += a * v;
        mx += b * v;
      }
    }
    const angle = Math.atan2(my, mx);
    const step = Math.max(1, k.scale);
    const cos = Math.cos(angle) * step;
    const sin = Math.sin(angle) * step;
    const half = (PATCH - 1) / 2;
    const d = new Float64Array(PATCH * PATCH);
    for (let i = 0; i < d.length; i++) {
      const v = Math.floor(i / PATCH) - half;
      const u = (i % PATCH) - half;
      d[i] = at(y + u * sin + v * cos, x + u * cos - v * sin);
    }
    const m = d.reduce((s, v) => s + v, 0) / d.length;
    const norm = Math.sqrt(d.reduce((s, v) => s + (v - m) ** 2, 0));
    if (norm < 1e-12) continue;
    out.push({
      position: k.position,
      sign: Math.sign(k.strength),
      descriptor: d.map((v) => (v - m) / norm),
    });
  }
  return out;
}

/** Mutual nearest neighbours that pass the ratio test. */
function matchDescriptors(a: Described[], b: Described[], ratio: number): [Point, Point][] {
  const distance = (p: Described, q: Described): number => {
    if (p.sign !== q.sign) return Infinity;
    let s = 0;
    for (let i = 0; i < p.descriptor.length; i++) s += (p.descriptor[i]! - q.descriptor[i]!) ** 2;
    return Math.sqrt(s);
  };
  const nearest = (p: Described, list: Described[]): { at: number; d: number; second: number } => {
    let at = -1;
    let d = Infinity;
    let second = Infinity;
    list.forEach((q, j) => {
      const v = distance(p, q);
      if (v < d) {
        second = d;
        d = v;
        at = j;
      } else if (v < second) second = v;
    });
    return { at, d, second };
  };
  const back = b.map((q) => nearest(q, a).at);
  const pairs: [Point, Point][] = [];
  a.forEach((p, i) => {
    const m = nearest(p, b);
    if (m.at < 0 || back[m.at] !== i || m.d > ratio * m.second) return;
    pairs.push([p.position, b[m.at]!.position]);
  });
  return pairs;
}

/** Least-squares transformation from the first to the second points of the pairs. */
function fitModel(pairs: readonly [Point, Point][], model: AlignmentModel): Matrix3 {
  const n = pairs.length;
  const mean = [0, 0, 0, 0];
  for (const [p, q] of pairs) {
    [p[0], p[1], q[0], q[1]].forEach((v, k) => (mean[k] = mean[k]! + v / n));
  }
  const [py, px, qy, qx] = mean as [number, number, number, number];
  if (model === 'translation') {
    return [
      [1, 0, qy - py],
      [0, 1, qx - px],
      [0, 0, 1],
    ];
  }
  if (model === 'rigid' || model === 'similarity') {
    let dot = 0;
    let cross = 0;
    let size = 0;
    for (const [p, q] of pairs) {
      const [a, b, c, d] = [p[0] - py, p[1] - px, q[0] - qy, q[1] - qx];
      dot += a * c + b * d;
      cross += a * d - b * c;
      size += a * a + b * b;
    }
    const s = model === 'rigid' ? 1 / Math.hypot(dot, cross) : 1 / size;
    const c = dot * s;
    const t = cross * s;
    return [
      [c, -t, qy - c * py + t * px],
      [t, c, qx - t * py - c * px],
      [0, 0, 1],
    ];
  }
  // Centred and scaled coordinates keep the linear systems well conditioned.
  const spread = (i: 0 | 1, y: number, x: number): number =>
    Math.max(1e-9, ...pairs.map((t) => Math.hypot(t[i][0] - y, t[i][1] - x)));
  const sp = spread(0, py, px);
  const sq = spread(1, qy, qx);
  const rows: number[][] = [];
  const rhs: number[] = [];
  for (const [p, q] of pairs) {
    const [a, b] = [(p[0] - py) / sp, (p[1] - px) / sp];
    const [c, d] = [(q[0] - qy) / sq, (q[1] - qx) / sq];
    if (model === 'affine') rows.push([a, b, 1, 0, 0, 0], [0, 0, 0, a, b, 1]);
    else rows.push([a, b, 1, 0, 0, 0, -a * c, -b * c], [0, 0, 0, a, b, 1, -a * d, -b * d]);
    rhs.push(c, d);
  }
  const h = solveLeastSquaresQR(rows, rhs, 'imageAlign');
  const core = [
    [h[0]!, h[1]!, h[2]!],
    [h[3]!, h[4]!, h[5]!],
    [h[6] ?? 0, h[7] ?? 0, 1],
  ];
  // Back to pixels: Q^-1 core P, with P and Q the two normalisations.
  const full = core.map((row) => [
    row[0]! / sp,
    row[1]! / sp,
    row[2]! - (row[0]! * py + row[1]! * px) / sp,
  ]);
  const w = full[2]!;
  const line = (row: number[], shift: number): number[] =>
    row.map((v, k) => (sq * v + shift * w[k]!) / w[2]!);
  return [line(full[0]!, qy), line(full[1]!, qx), w.map((v) => v / w[2]!)];
}

function reprojection(m: Matrix3, [p, q]: [Point, Point]): number {
  const [y, x] = applyHomography(m, p[0], p[1]);
  return Math.hypot(y - q[0], x - q[1]);
}

/** Random sample consensus: the largest set of pairs that one model explains. */
function consensus(
  pairs: [Point, Point][],
  model: AlignmentModel,
  tolerance: number,
  seed: number
): [Point, Point][] {
  const need = MIN_PAIRS[model];
  if (pairs.length < need) return [];
  const rng = createImageRng(seed);
  const inliers = (m: Matrix3): [Point, Point][] =>
    pairs.filter((t) => reprojection(m, t) <= tolerance);
  let best: [Point, Point][] = [];
  for (let trial = 0; trial < 1000; trial++) {
    const pick = new Set<number>();
    while (pick.size < need) pick.add(Math.floor(rng() * pairs.length));
    let m: Matrix3;
    try {
      m = fitModel(
        [...pick].map((i) => pairs[i]!),
        model
      );
    } catch (error) {
      // A collinear sample does not fix the model; draw another one.
      if (error instanceof RangeError) continue;
      throw error;
    }
    const found = inliers(m);
    if (found.length > best.length) best = found;
    if (best.length === pairs.length) break;
  }
  for (let pass = 0; pass < 3 && best.length >= need; pass++) {
    const next = inliers(fitModel(best, model));
    if (next.length <= best.length) break;
    best = next;
  }
  return best;
}

function checkModel(fn: string, model: string): void {
  if (!Object.hasOwn(MIN_PAIRS, model)) {
    throw new TypeError(`${fn}: unsupported transformation "${model}"`);
  }
}

/**
 * Finds points that show the same detail in two images (Wolfram `ImageCorrespondingPoints`).
 *
 * Keypoints of both images get a patch descriptor that does not change with rotation, scale
 * and contrast. Pairs are mutual nearest neighbours that pass a ratio test, and a random
 * sample consensus drops pairs that do not fit one common transformation.
 *
 * @param first - First image
 * @param second - Second image
 * @param options - Keypoint options and `{ transformation, tolerance = 3, ratio = 0.8, seed }`
 * @returns `[points1, points2]`: `points1[i]` in the first image corresponds to `points2[i]`
 *   in the second; both lists are empty when no consistent match exists
 */
export function imageCorrespondingPoints(
  first: RasterImage,
  second: RasterImage,
  options: CorrespondingPointsOptions = {}
): [[number, number][], [number, number][]] {
  const fn = 'imageCorrespondingPoints';
  const model = options.transformation ?? 'perspective';
  if (model !== 'none') checkModel(fn, model);
  const tolerance = assertImgPositiveNumber(fn, 'tolerance', options.tolerance ?? 3);
  const ratio = assertImgPositiveNumber(fn, 'ratio', options.ratio ?? 0.8);
  const seed = assertImageFiniteNumber(fn, 'seed', options.seed ?? 1);
  const { secondMasking, ...common } = options;
  const other: ImageKeypointsOptions = { ...common };
  delete other.masking;
  if (secondMasking !== undefined) other.masking = secondMasking;
  let pairs = matchDescriptors(describe(fn, first, common), describe(fn, second, other), ratio);
  if (model !== 'none') pairs = consensus(pairs, model, tolerance, seed);
  return [pairs.map((t) => t[0]), pairs.map((t) => t[1])];
}

/** Transformation of positions in `image` to positions in `reference`. */
function register(
  fn: string,
  reference: RasterImage,
  image: RasterImage,
  options: ImageAlignOptions,
  model: AlignmentModel
): Matrix3 {
  checkModel(fn, model);
  const [to, from] = imageCorrespondingPoints(reference, image, {
    ...options,
    transformation: model,
  });
  if (to.length < MIN_PAIRS[model]) {
    throw new RangeError(`${fn}: the images have too few corresponding points`);
  }
  return fitModel(
    from.map((p, i) => [p, to[i]!]),
    model
  );
}

/**
 * Moves images onto a reference image (Wolfram `ImageAlign`).
 *
 * The transformation comes from {@link imageCorrespondingPoints}. The result has the size of
 * the reference.
 *
 * @param reference - Reference image
 * @param image - Image to move
 * @param options - `{ transformation = 'similarity', resampling, background = 0, ... }`
 * @returns The moved image. Images without enough common detail are a `RangeError`.
 */
export function imageAlign<T extends RasterImage>(
  reference: RasterImage,
  image: T,
  options: ImageAlignOptions = {}
): T {
  const fn = 'imageAlign';
  const m = register(fn, reference, image, options, options.transformation ?? 'similarity');
  const r = readRaster(fn, reference);
  return imagePerspectiveTransformation(image, m, {
    size: [r.cols, r.rows],
    resampling: options.resampling ?? 'bilinear',
    padding: options.background ?? 0,
  });
}

/**
 * Joins overlapping images to one panorama (Wolfram `ImageStitch`).
 *
 * Every image is registered to the previous one, and all are drawn in the frame of the first
 * image, extended to hold them all. Overlaps are averaged with weights that fall to the image
 * border.
 *
 * @param images - Images with the same number of channels, in an order in which neighbours overlap
 * @param options - `{ transformation = 'perspective', background = 0, ... }`
 * @returns Panorama
 */
export function imageStitch(
  images: readonly RasterImage[],
  options: ImageAlignOptions = {}
): RasterImage {
  const fn = 'imageStitch';
  if (!Array.isArray(images) || images.length === 0) {
    throw new TypeError(`${fn}: expected a non-empty array of images`);
  }
  const rs = images.map((im: RasterImage) => readRaster(fn, im));
  const { channels, color } = rs[0]!;
  if (rs.some((r) => r.channels !== channels)) {
    throw new RangeError(`${fn}: images must have the same number of channels`);
  }
  const model = options.transformation ?? 'perspective';
  const toFirst: Matrix3[] = [
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  ];
  for (let k = 1; k < images.length; k++) {
    const step = register(fn, images[k - 1]!, images[k]!, options, model);
    const prev = toFirst[k - 1]!;
    const row = (i: number): number[] =>
      [0, 1, 2].map((j) => prev[i]!.reduce((s, v, t) => s + v * step[t]![j]!, 0));
    toFirst.push([row(0), row(1), row(2)]);
  }
  let y0 = Infinity;
  let x0 = Infinity;
  let y1 = -Infinity;
  let x1 = -Infinity;
  rs.forEach((r, k) => {
    for (const [y, x] of [
      [0, 0],
      [0, r.cols - 1],
      [r.rows - 1, 0],
      [r.rows - 1, r.cols - 1],
    ] as const) {
      const [a, b] = applyHomography(toFirst[k]!, y, x);
      y0 = Math.min(y0, a);
      y1 = Math.max(y1, a);
      x0 = Math.min(x0, b);
      x1 = Math.max(x1, b);
    }
  });
  const slack = 1e-6;
  const top = Math.ceil(y0 - slack);
  const left = Math.ceil(x0 - slack);
  const rows = assertImagePositiveInt(fn, 'height', Math.floor(y1 + slack) - top + 1);
  const cols = assertImagePositiveInt(fn, 'width', Math.floor(x1 + slack) - left + 1);
  const total = rs.reduce((s, r) => s + r.rows * r.cols, 0);
  if (rows * cols > 100 * total) throw new RangeError(`${fn}: the registration is degenerate`);
  const sum = new Float64Array(rows * cols * channels);
  const weight = new Float64Array(rows * cols);
  rs.forEach((r, k) => {
    const back = invert3(fn, toFirst[k]!);
    const planes = Array.from({ length: channels }, (_, c) =>
      Float64Array.from({ length: r.rows * r.cols }, (__, i) => r.data[i * channels + c]!)
    );
    for (let i = 0; i < weight.length; i++) {
      const [y, x] = applyHomography(back, Math.floor(i / cols) + top, (i % cols) + left);
      if (!(y >= -slack && x >= -slack && y <= r.rows - 1 + slack && x <= r.cols - 1 + slack)) {
        continue;
      }
      const w = 1 + Math.max(0, Math.min(y, x, r.rows - 1 - y, r.cols - 1 - x));
      weight[i] = weight[i]! + w;
      planes.forEach((p, c) => {
        const at = i * channels + c;
        sum[at] = sum[at]! + w * sampleBilinear(p, r.rows, r.cols, y, x);
      });
    }
  });
  const background = assertImageFiniteNumber(fn, 'background', options.background ?? 0);
  const data = sum.map((v, i) => {
    const w = weight[Math.floor(i / channels)]!;
    return w > 0 ? v / w : background;
  });
  return writeRaster({ rows, cols, channels, color, data });
}
