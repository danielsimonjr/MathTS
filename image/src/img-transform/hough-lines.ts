/**
 * Hough transform for lines: `hough`, `houghpeaks`, `houghlines` (MATLAB).
 *
 * A line is `rho = x cos(theta) + y sin(theta)`, with `x` the 0-based column, `y` the 0-based row
 * and `theta` in degrees, in `[-90, 90)`.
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
import { cosSinDegrees } from '../img-geom/nd-transforms.js';

/** Result of {@link hough}. */
export interface HoughResult {
  /** Accumulator: one row per `rho`, one column per `theta`. */
  H: number[][];
  /** Angle of each column, in degrees. */
  theta: number[];
  /** Distance of each row from the first pixel, in pixels. */
  rho: number[];
}

/** Options for {@link hough}. */
export interface HoughOptions {
  /** Spacing of the `rho` bins. Default 1. */
  rhoResolution?: number;
  /** Angles in degrees, in `[-90, 90)`. Default `-90, -89, ..., 89`. */
  theta?: readonly number[];
}

/**
 * Hough transform of a binary image (MATLAB `hough`).
 *
 * @param bw - Binary image; non-zero elements vote
 * @param options - Bin spacing and angles
 * @returns Accumulator, angles and distances
 *
 * @example
 * hough([[1, 0], [0, 1]], { theta: [-45] })
 * // { H: [[0], [0], [2], [0], [0]], theta: [-45], rho: [-2, -1, 0, 1, 2] }
 */
export function hough(bw: Image2D, options: HoughOptions = {}): HoughResult {
  const fn = 'hough';
  const { rows, cols, data } = assert2DImage(fn, bw);
  const step = assertImgPositiveNumber(fn, 'rhoResolution', options.rhoResolution ?? 1);
  const theta = options.theta ?? Array.from({ length: 180 }, (_, i) => i - 90);
  if (!Array.isArray(theta) || theta.length === 0) {
    throw new TypeError(`${fn}: theta must be a non-empty array of angles`);
  }
  for (const t of theta) {
    assertImageFiniteNumber(fn, 'theta', t);
    if (t < -90 || t >= 90) throw new RangeError(`${fn}: theta must be in [-90, 90)`);
  }
  const reach = Math.ceil(Math.hypot(rows - 1, cols - 1) / step);
  const n = 2 * reach + 1;
  const acc = new Float64Array(n * theta.length);
  theta.forEach((t, k) => {
    const [c, s] = cosSinDegrees(t);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (data[y * cols + x] === 0) continue;
        const bin = Math.floor((x * c + y * s) / step + reach + 0.5);
        acc[bin * theta.length + k]++;
      }
    }
  });
  return {
    H: flatTo2D(acc, n, theta.length),
    theta: theta.slice(),
    rho: Array.from({ length: n }, (_, i) => (i - reach) * step),
  };
}

/** Options for {@link houghpeaks}. */
export interface HoughPeaksOptions {
  /** Smallest accumulator value of a peak. Default: half the maximum. */
  threshold?: number;
  /**
   * `[rows, cols]` of the neighbourhood that a found peak suppresses, odd integers. Default: the
   * smallest odd sizes of at least a fiftieth of the accumulator, plus 1, and at least 3.
   */
  nHoodSize?: readonly [number, number];
}

/**
 * Finds peaks in a Hough accumulator (MATLAB `houghpeaks`). Of several equal maxima the first one
 * in column-major order counts. The suppressed neighbourhood wraps at the ends of the angle axis,
 * where `(rho, theta)` meets `(-rho, theta + 180)`.
 *
 * @param H - Accumulator from {@link hough}
 * @param numPeaks - Largest number of peaks (default 1)
 * @param options - Threshold and neighbourhood
 * @returns 0-based `[rhoIndex, thetaIndex]` of each peak, in the order found
 */
export function houghpeaks(
  H: Image2D,
  numPeaks: number = 1,
  options: HoughPeaksOptions = {}
): [number, number][] {
  const fn = 'houghpeaks';
  const { rows, cols, data } = assert2DImage(fn, H);
  const count = assertImagePositiveInt(fn, 'numPeaks', numPeaks);
  const threshold = assertImageFiniteNumber(
    fn,
    'threshold',
    options.threshold ?? 0.5 * data.reduce((a, b) => Math.max(a, b), 0)
  );
  if (threshold < 0) throw new RangeError(`${fn}: threshold must be non-negative`);
  const auto = (n: number): number => Math.max(3, 2 * Math.ceil(n / 100) + 1);
  const [h, w] = options.nHoodSize ?? [auto(rows), auto(cols)];
  for (const v of [h, w]) {
    if (assertImagePositiveInt(fn, 'nHoodSize', v) % 2 === 0) {
      throw new RangeError(`${fn}: nHoodSize must hold odd integers`);
    }
  }
  const peaks: [number, number][] = [];
  while (peaks.length < count) {
    let best = -Infinity;
    let at: [number, number] = [0, 0];
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (data[r * cols + c] > best) {
          best = data[r * cols + c];
          at = [r, c];
        }
      }
    }
    if (best < threshold || best === -Infinity) break;
    peaks.push(at);
    for (let dr = -(h - 1) / 2; dr <= (h - 1) / 2; dr++) {
      for (let dc = -(w - 1) / 2; dc <= (w - 1) / 2; dc++) {
        let r = at[0] + dr;
        let c = at[1] + dc;
        if (r < 0 || r >= rows) continue;
        if (c < 0 || c >= cols) {
          c += c < 0 ? cols : -cols;
          r = rows - 1 - r;
          if (c < 0 || c >= cols) continue;
        }
        data[r * cols + c] = 0;
      }
    }
    if (best === 0) break; // nothing but zeros is left
  }
  return peaks;
}

/** A line segment that {@link houghlines} found. */
export interface HoughLine {
  /** First end point, 0-based `[x, y]` (column, row). */
  point1: [number, number];
  /** Second end point, 0-based `[x, y]` (column, row). */
  point2: [number, number];
  /** Angle of the Hough bin, in degrees. */
  theta: number;
  /** Distance of the Hough bin. */
  rho: number;
}

/** Options for {@link houghlines}. */
export interface HoughLinesOptions {
  /** Merge two segments of one line when their gap is at most this. Default 20. */
  fillGap?: number;
  /** Drop segments that are shorter than this. Default 40. */
  minLength?: number;
}

/**
 * Extracts line segments from a binary image and Hough peaks (MATLAB `houghlines`).
 *
 * @param bw - The image that was given to {@link hough}
 * @param theta - Angles from {@link hough}
 * @param rho - Distances from {@link hough}
 * @param peaks - 0-based `[rhoIndex, thetaIndex]` pairs from {@link houghpeaks}
 * @param options - Gap to fill and shortest length
 * @returns Segments, in the order of the peaks
 */
export function houghlines(
  bw: Image2D,
  theta: readonly number[],
  rho: readonly number[],
  peaks: readonly (readonly [number, number])[],
  options: HoughLinesOptions = {}
): HoughLine[] {
  const fn = 'houghlines';
  const { cols, data } = assert2DImage(fn, bw);
  const fillGap = assertImgPositiveNumber(fn, 'fillGap', options.fillGap ?? 20);
  const minLength = assertImgPositiveNumber(fn, 'minLength', options.minLength ?? 40);
  if (![theta, rho, peaks].every((a) => Array.isArray(a))) {
    throw new TypeError(`${fn}: theta, rho and peaks must be arrays`);
  }
  if (rho.length === 0 || theta.length === 0) {
    throw new RangeError(`${fn}: theta and rho must not be empty`);
  }
  const step = rho.length > 1 ? (rho[rho.length - 1] - rho[0]) / (rho.length - 1) : 1;
  const lines: HoughLine[] = [];
  for (const [ri, ti] of peaks) {
    if (rho[ri] === undefined || theta[ti] === undefined) {
      throw new RangeError(`${fn}: peak [${ri}, ${ti}] is outside the accumulator`);
    }
    const [c, s] = cosSinDegrees(theta[ti]);
    const points: [number, number][] = [];
    data.forEach((v, i) => {
      if (v === 0) return;
      const x = i % cols;
      const y = Math.floor(i / cols);
      if (Math.floor((x * c + y * s - rho[0]) / step + 0.5) === ri) points.push([x, y]);
    });
    if (points.length === 0) continue;
    const spread = (k: 0 | 1): number => {
      const v = points.map((p) => p[k]);
      return v.reduce((a, b) => Math.max(a, b)) - v.reduce((a, b) => Math.min(a, b));
    };
    // Order along the longer side of the line, then along the other one.
    const major = spread(0) > spread(1) ? 0 : 1;
    points.sort((a, b) => a[major] - b[major] || a[1 - major] - b[1 - major]);
    let first = 0;
    for (let i = 1; i <= points.length; i++) {
      const [px, py] = points[i - 1];
      if (i < points.length && Math.hypot(points[i][0] - px, points[i][1] - py) <= fillGap) {
        continue;
      }
      const [fx, fy] = points[first];
      if (Math.hypot(px - fx, py - fy) >= minLength) {
        lines.push({ point1: [fx, fy], point2: [px, py], theta: theta[ti], rho: rho[ri] });
      }
      first = i;
    }
  }
  return lines;
}
