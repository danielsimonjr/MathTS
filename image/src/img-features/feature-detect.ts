/**
 * Feature detection: Wolfram `ImageCorners`, `ImageKeypoints` and `ImageLines`, with the
 * `Masking` option.
 *
 * Positions are 0-based `[row, column]`.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  assertImgPositiveNumber,
  flatTo2D,
} from '../img-core/types.js';
import { gaussianLaplace } from '../img-ndimage/nd-derivatives.js';
import {
  type RasterImage,
  assertInInterval,
  assertPixelRadius,
  rasterIntensity,
  readRaster,
} from '../img-objects/raster.js';
import { isForeground } from '../img-regions/region-core.js';
import { sobel } from '../img-spatial/derivatives.js';
import { gaussianFilter } from '../img-spatial/gaussian.js';

/** Region option of the feature functions (Wolfram `Masking`). */
export interface MaskingOptions {
  /** Image of the same height and width; features are only taken where it is nonzero. */
  masking?: Image2D;
}

/** Options for {@link imageCorners}. */
export interface ImageCornersOptions extends MaskingOptions {
  /** `'shiTomasi'` (default, smaller eigenvalue) or `'harris'` (`det - k trace^2`). */
  method?: 'shiTomasi' | 'harris';
  /** Standard deviation of the structure tensor window (default 1). */
  sigma?: number;
  /** Smallest response as a fraction of the largest one (default 0.05). */
  threshold?: number;
  /** Corners are the largest response within this pixel distance (default 1). */
  minDistance?: number;
  /** Largest number of corners (default: all). */
  maxFeatures?: number;
  /** Harris constant (default 0.05). */
  k?: number;
}

/** Options for {@link imageKeypoints}. */
export interface ImageKeypointsOptions extends MaskingOptions {
  /** Smallest blob scale (standard deviation, default 1). */
  minSigma?: number;
  /** Largest blob scale (default 8). */
  maxSigma?: number;
  /** Number of scales, geometrically spaced (default 8). */
  numSigma?: number;
  /** Smallest scale-normalised response (default 0.05). */
  threshold?: number;
  /** Which blobs to find: brighter than their surroundings, darker, or both (default). */
  polarity?: 'bright' | 'dark' | 'both';
  /** Largest number of keypoints (default: all). */
  maxFeatures?: number;
}

/** A keypoint, as returned by {@link imageKeypoints}. */
export interface ImageKeypoint {
  /** `[row, column]` of the centre. */
  position: [number, number];
  /** Standard deviation of the Gaussian that fits the blob; its radius is `scale * sqrt(2)`. */
  scale: number;
  /** Scale-normalised response; positive for a bright blob and negative for a dark one. */
  strength: number;
}

/** Options for {@link imageLines}. */
export interface ImageLinesOptions extends MaskingOptions {
  /** Smallest number of votes as a fraction of the largest one (default 0.5). */
  threshold?: number;
  /** Number of angles on `[-pi/2, pi/2)` (default 180). */
  numAngles?: number;
  /** Smallest difference of the distances of two lines, in pixels (default 9). */
  minDistance?: number;
  /** Smallest difference of the angles of two lines, in angle steps (default 10). */
  minAngle?: number;
  /** Largest number of lines (default: all). */
  maxFeatures?: number;
}

/** A line, as returned by {@link imageLines}. */
export interface ImageLine {
  /** Angle of the normal in `[-pi/2, pi/2)`. */
  angle: number;
  /** Signed distance: `distance = column * cos(angle) + row * sin(angle)`. */
  distance: number;
  /** Number of foreground pixels on the line. */
  votes: number;
  /** The two `[row, column]` points where the line meets the image frame. */
  points: [[number, number], [number, number]];
}

/** Reads an optional mask of the image size. */
export function readMask(
  fn: string,
  masking: Image2D | undefined,
  rows: number,
  cols: number
): (i: number) => boolean {
  if (masking === undefined) return () => true;
  const m = assert2DImage(fn, masking);
  if (m.rows !== rows || m.cols !== cols) {
    throw new RangeError(`${fn}: masking must have the image height and width`);
  }
  return (i) => isForeground(m.data[i]!);
}

/** Reads a finite image as one plane of channel means. */
export function readIntensity(
  fn: string,
  image: RasterImage
): { rows: number; cols: number; data: Float64Array; plane: Image2D } {
  const r = readRaster(fn, image);
  const data = rasterIntensity(r);
  if (data.some((v) => !Number.isFinite(v))) throw new RangeError(`${fn}: image must be finite`);
  return { rows: r.rows, cols: r.cols, data, plane: flatTo2D(data, r.rows, r.cols) };
}

/** Reads a feature count limit. */
function readLimit(fn: string, n: number | undefined): number {
  return n === undefined || n === Infinity
    ? Infinity
    : assertImagePositiveInt(fn, 'maxFeatures', n);
}

/**
 * Finds corners (Wolfram `ImageCorners`).
 *
 * The structure tensor uses Sobel derivatives and a Gaussian window with repeated border
 * pixels, as `corner_shi_tomasi` and `corner_harris` of scikit-image do. A corner is a pixel
 * whose response is the largest within `minDistance`.
 *
 * @param image - Gray or colour image with finite values
 * @param options - Method, scale, thresholds and `masking`
 * @returns `[row, column]` positions, strongest first
 */
export function imageCorners(
  image: RasterImage,
  options: ImageCornersOptions = {}
): [number, number][] {
  const fn = 'imageCorners';
  const { rows, cols, plane } = readIntensity(fn, image);
  const method = options.method ?? 'shiTomasi';
  if (method !== 'shiTomasi' && method !== 'harris') {
    throw new TypeError(`${fn}: unsupported method "${String(method)}"`);
  }
  const sigma = assertImgPositiveNumber(fn, 'sigma', options.sigma ?? 1);
  const threshold = assertInInterval(fn, 'threshold', options.threshold ?? 0.05, 0, 1);
  const reach = assertImagePositiveInt(fn, 'minDistance', options.minDistance ?? 1);
  const k = assertImageFiniteNumber(fn, 'k', options.k ?? 0.05);
  const limit = readLimit(fn, options.maxFeatures);
  const allowed = readMask(fn, options.masking, rows, cols);
  const nearest = { mode: 'nearest' } as const;
  const dr = sobel(plane, { axis: 0, ...nearest }) as Image2D;
  const dc = sobel(plane, { axis: 1, ...nearest }) as Image2D;
  const smooth = (a: Image2D, b: Image2D): Image2D =>
    gaussianFilter(
      a.map((row, y) => row.map((v, x) => v * b[y]![x]!)),
      sigma,
      nearest
    ) as Image2D;
  const rr = smooth(dr, dr);
  const rc = smooth(dr, dc);
  const cc = smooth(dc, dc);
  const response = new Float64Array(rows * cols);
  let top = 0;
  for (let i = 0; i < response.length; i++) {
    const y = Math.floor(i / cols);
    const x = i - y * cols;
    const a = rr[y]![x]!;
    const b = rc[y]![x]!;
    const c = cc[y]![x]!;
    response[i] =
      method === 'harris'
        ? a * c - b * b - k * (a + c) ** 2
        : (a + c - Math.sqrt((a - c) ** 2 + 4 * b * b)) / 2;
    if (allowed(i)) top = Math.max(top, response[i]!);
  }
  const found: number[] = [];
  for (let i = 0; i < response.length; i++) {
    const v = response[i]!;
    if (!(v > threshold * top) || !allowed(i)) continue;
    const y = Math.floor(i / cols);
    const x = i - y * cols;
    let peak = true;
    for (let p = Math.max(0, y - reach); p <= Math.min(rows - 1, y + reach) && peak; p++) {
      for (let q = Math.max(0, x - reach); q <= Math.min(cols - 1, x + reach); q++) {
        if (response[p * cols + q]! > v) peak = false;
      }
    }
    if (peak) found.push(i);
  }
  found.sort((a, b) => response[b]! - response[a]! || a - b);
  // Of equal responses inside one window only the first stays.
  const kept: [number, number][] = [];
  for (const i of found) {
    const y = Math.floor(i / cols);
    const x = i - y * cols;
    if (kept.length >= limit) break;
    if (kept.every(([p, q]) => Math.max(Math.abs(p - y), Math.abs(q - x)) > reach)) {
      kept.push([y, x]);
    }
  }
  return kept;
}

/**
 * Finds blobs and their scales (Wolfram `ImageKeypoints`).
 *
 * The response is `-sigma^2` times the Laplacian of a Gaussian, and a keypoint is a local
 * maximum of its size over the 26 neighbours in position and scale (Lindeberg 1998), the
 * method of `skimage.feature.blob_log`.
 *
 * @param image - Gray or colour image with finite values
 * @param options - Scale range, threshold, polarity and `masking`
 * @returns Keypoints, strongest first
 */
export function imageKeypoints(
  image: RasterImage,
  options: ImageKeypointsOptions = {}
): ImageKeypoint[] {
  const fn = 'imageKeypoints';
  const { rows, cols, plane } = readIntensity(fn, image);
  const lo = assertImgPositiveNumber(fn, 'minSigma', options.minSigma ?? 1);
  const hi = assertImgPositiveNumber(fn, 'maxSigma', options.maxSigma ?? 8);
  if (hi < lo) throw new RangeError(`${fn}: maxSigma must not be below minSigma`);
  const count = assertImagePositiveInt(fn, 'numSigma', options.numSigma ?? 8);
  const threshold = assertImageFiniteNumber(fn, 'threshold', options.threshold ?? 0.05);
  const polarity = options.polarity ?? 'both';
  if (polarity !== 'bright' && polarity !== 'dark' && polarity !== 'both') {
    throw new TypeError(`${fn}: polarity must be 'bright', 'dark' or 'both'`);
  }
  const limit = readLimit(fn, options.maxFeatures);
  const allowed = readMask(fn, options.masking, rows, cols);
  const scales = Array.from({ length: count }, (_, s) =>
    count === 1 ? lo : lo * (hi / lo) ** (s / (count - 1))
  );
  const cube = scales.map((s) =>
    assert2DImage(fn, gaussianLaplace(plane, s)).data.map((v) => -s * s * v)
  );
  const out: ImageKeypoint[] = [];
  const signs = polarity === 'both' ? [1, -1] : [polarity === 'bright' ? 1 : -1];
  for (const sign of signs) {
    cube.forEach((layer, s) => {
      for (let i = 0; i < layer.length; i++) {
        const v = sign * layer[i]!;
        if (!(v > threshold) || !allowed(i)) continue;
        const y = Math.floor(i / cols);
        const x = i - y * cols;
        let peak = true;
        for (let t = Math.max(0, s - 1); t <= Math.min(count - 1, s + 1) && peak; t++) {
          for (let p = Math.max(0, y - 1); p <= Math.min(rows - 1, y + 1); p++) {
            for (let q = Math.max(0, x - 1); q <= Math.min(cols - 1, x + 1); q++) {
              if (sign * cube[t]![p * cols + q]! > v) peak = false;
            }
          }
        }
        if (peak) out.push({ position: [y, x], scale: scales[s]!, strength: sign * v });
      }
    });
  }
  out.sort((a, b) => Math.abs(b.strength) - Math.abs(a.strength));
  return out.slice(0, limit);
}

/** Points where `column cos + row sin = distance` meets the frame of the image. */
function framePoints(
  angle: number,
  distance: number,
  rows: number,
  cols: number
): [[number, number], [number, number]] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const hits: [number, number][] = [];
  const slack = 1e-9;
  if (Math.abs(sin) > 1e-12) {
    for (const x of [0, cols - 1]) hits.push([(distance - x * cos) / sin, x]);
  }
  if (Math.abs(cos) > 1e-12) {
    for (const y of [0, rows - 1]) hits.push([y, (distance - y * sin) / cos]);
  }
  const inside = hits.filter(
    ([y, x]) => y >= -slack && y <= rows - 1 + slack && x >= -slack && x <= cols - 1 + slack
  );
  let best: [[number, number], [number, number]] = [
    [distance * sin, distance * cos],
    [distance * sin, distance * cos],
  ];
  let length = -1;
  for (const p of inside) {
    for (const q of inside) {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d > length) {
        length = d;
        best = [p, q];
      }
    }
  }
  return best;
}

/**
 * Finds straight lines in a binary image (Wolfram `ImageLines`) with the Hough transform.
 *
 * Every nonzero pixel votes for the lines through it, with distances rounded to whole pixels.
 * Pass an edge image, for example of `canny` or `edgeDetect`. The strongest line is taken
 * first, and it suppresses lines within `minDistance` and `minAngle`; the suppression treats
 * the angles as periodic.
 *
 * @param image - Binary image (nonzero is foreground)
 * @param options - Thresholds, resolution and `masking`
 * @returns Lines, strongest first
 */
export function imageLines(image: Image2D, options: ImageLinesOptions = {}): ImageLine[] {
  const fn = 'imageLines';
  const { rows, cols, data } = assert2DImage(fn, image);
  const threshold = assertInInterval(fn, 'threshold', options.threshold ?? 0.5, 0, 1);
  const angles = assertImagePositiveInt(fn, 'numAngles', options.numAngles ?? 180);
  const minDistance = assertPixelRadius(fn, options.minDistance ?? 9, 'minDistance');
  const minAngle = assertPixelRadius(fn, options.minAngle ?? 10, 'minAngle');
  const limit = readLimit(fn, options.maxFeatures);
  const allowed = readMask(fn, options.masking, rows, cols);
  const theta = Array.from({ length: angles }, (_, a) => -Math.PI / 2 + (Math.PI * a) / angles);
  const cos = theta.map(Math.cos);
  const sin = theta.map(Math.sin);
  const offset = Math.ceil(Math.hypot(rows, cols));
  const bins = 2 * offset + 1;
  const votes = new Float64Array(bins * angles);
  data.forEach((v, i) => {
    if (!isForeground(v) || !allowed(i)) return;
    const y = Math.floor(i / cols);
    const x = i - y * cols;
    for (let a = 0; a < angles; a++) {
      const d = x * cos[a]! + y * sin[a]!;
      const at = (Math.sign(d) * Math.round(Math.abs(d)) + offset) * angles + a;
      votes[at] = votes[at]! + 1;
    }
  });
  const top = votes.reduce((m, v) => Math.max(m, v), 0);
  if (top === 0) return [];
  const order = Array.from(votes, (_, i) => i)
    .filter((i) => votes[i]! > threshold * top || votes[i] === top)
    .sort((p, q) => votes[q]! - votes[p]! || p - q);
  // A cell on the shoulder of a stronger line is not a line of its own.
  const isLocalPeak = (bin: number, a: number): boolean => {
    for (let b = -minAngle; b <= minAngle; b++) {
      const turned = a + b < 0 || a + b >= angles;
      const aa = (((a + b) % angles) + angles) % angles;
      const center = turned ? 2 * offset - bin : bin;
      const from = Math.max(0, center - minDistance);
      for (let d = from; d <= Math.min(bins - 1, center + minDistance); d++) {
        if (votes[d * angles + aa]! > votes[bin * angles + a]!) return false;
      }
    }
    return true;
  };
  const kept: { bin: number; a: number }[] = [];
  const lines: ImageLine[] = [];
  for (const i of order) {
    if (lines.length >= limit) break;
    const bin = Math.floor(i / angles);
    const a = i - bin * angles;
    const close = kept.some((p) => {
      const da = Math.abs(p.a - a);
      if (da <= minAngle && Math.abs(p.bin - bin) <= minDistance) return true;
      // Turning the normal by pi reverses the sign of the distance.
      return angles - da <= minAngle && Math.abs(p.bin + bin - 2 * offset) <= minDistance;
    });
    if (close || !isLocalPeak(bin, a)) continue;
    kept.push({ bin, a });
    const distance = bin - offset;
    lines.push({
      angle: theta[a]!,
      distance,
      votes: votes[i]!,
      points: framePoints(theta[a]!, distance, rows, cols),
    });
  }
  return lines;
}
