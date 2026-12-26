/**
 * Artistic and noise effects of the Wolfram `ImageEffect` function.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  clampScalar,
  createImageRng,
} from '../img-core/types.js';
import { drawPoisson, imnoise } from '../img-enhance/noise-burst.js';
import { sobel } from '../img-spatial/derivatives.js';
import { forEachTruncatedBox } from './neighborhood-stats.js';
import {
  type RasterImage,
  assertInInterval,
  assertPixelRadius,
  mapPlanes,
  rasterIntensity,
  readRaster,
  writeRasterAs,
} from './raster.js';

/** Names of the effects of {@link imageEffect}. */
export type ImageEffectName =
  | 'charcoal'
  | 'embossing'
  | 'fadedFrame'
  | 'gaussianNoise'
  | 'jitter'
  | 'oilPainting'
  | 'poissonNoise'
  | 'posterization'
  | 'saltPepperNoise'
  | 'solarization';

/** Options for {@link imageEffect}. */
export interface ImageEffectOptions {
  /** Main parameter of the effect; see {@link imageEffect} for its meaning and default. */
  amount?: number;
  /** Light direction of `'embossing'` in radians, counter-clockwise from the right (default 0). */
  angle?: number;
  /** Seed of the random effects; without it every call gives another image. */
  seed?: number;
}

/** Default main parameter of every effect. */
const DEFAULT_AMOUNT: Record<ImageEffectName, number> = {
  charcoal: 1,
  embossing: 1,
  fadedFrame: 10,
  gaussianNoise: 0.1,
  jitter: 3,
  oilPainting: 3,
  poissonNoise: 0,
  posterization: 4,
  saltPepperNoise: 0.05,
  solarization: 0.5,
};

/** Number of brightness levels that `'oilPainting'` counts in a window. */
const OIL_LEVELS = 20;

function oilPainting<T extends RasterImage>(image: T, radius: number): T {
  const r = readRaster('imageEffect', image);
  const level = rasterIntensity(r).map((v) => Math.round(clampScalar(v, 0, 1) * (OIL_LEVELS - 1)));
  const indices = Float64Array.from(level, (_, i) => i);
  const data = new Float64Array(r.data.length);
  forEachTruncatedBox(indices, r.rows, r.cols, radius, radius, (at, window) => {
    const counts = new Array<number>(OIL_LEVELS).fill(0);
    for (const i of window) counts[level[i]!]!++;
    const winner = counts.indexOf(Math.max(...counts));
    for (const i of window) {
      if (level[i] !== winner) continue;
      for (let k = 0; k < r.channels; k++) {
        const to = at * r.channels + k;
        data[to] = data[to]! + r.data[i * r.channels + k]! / counts[winner]!;
      }
    }
  });
  return writeRasterAs(image, { ...r, data });
}

/**
 * Applies a photographic effect to an image with values in `[0, 1]` (Wolfram `ImageEffect`).
 *
 * | Effect | `amount` (default) | Result |
 * |---|---|---|
 * | `'charcoal'` | contrast (1) | `1 - amount * sobel / 4` of the brightness, clipped |
 * | `'embossing'` | height (1) | gray 0.5 plus `amount *` directional derivative, clipped |
 * | `'fadedFrame'` | frame width (10) | fades linearly to white at the image edge |
 * | `'gaussianNoise'` | standard deviation (0.1) | additive normal noise, clipped |
 * | `'jitter'` | radius (3) | each pixel is taken from a random place in the window |
 * | `'oilPainting'` | radius (3) | mean colour of the commonest brightness level |
 * | `'poissonNoise'` | (none) | shot noise of an 8-bit image |
 * | `'posterization'` | number of levels (4) | values rounded to equidistant levels |
 * | `'saltPepperNoise'` | fraction of pixels (0.05) | black and white pixels |
 * | `'solarization'` | threshold (0.5) | values above the threshold are inverted |
 *
 * The Wolfram effects that draw borders or use trained styles are not part of this function.
 *
 * @param image - Gray or colour image
 * @param effect - Effect name
 * @param options - `{ amount, angle = 0, seed }`
 * @returns Image of the same shape
 */
export function imageEffect<T extends RasterImage>(
  image: T,
  effect: ImageEffectName,
  options: ImageEffectOptions = {}
): T {
  const fn = 'imageEffect';
  if (!Object.hasOwn(DEFAULT_AMOUNT, effect)) {
    throw new TypeError(`${fn}: unsupported effect "${String(effect)}"`);
  }
  const r = readRaster(fn, image);
  const amount = assertImageFiniteNumber(fn, 'amount', options.amount ?? DEFAULT_AMOUNT[effect]);
  const seed = options.seed === undefined ? {} : { seed: options.seed };
  const each = (f: (v: number, i: number) => number): T =>
    writeRasterAs(image, { ...r, data: r.data.map(f) });
  switch (effect) {
    case 'charcoal': {
      const gray = rasterIntensity(r);
      const plane = Array.from({ length: r.rows }, (_, a) =>
        Array.from(gray.subarray(a * r.cols, (a + 1) * r.cols))
      );
      const edge = sobel(plane, { axis: 'magnitude', mode: 'nearest' }) as Image2D;
      return each((_, i) => {
        const p = Math.floor(i / r.channels);
        const g = edge[Math.floor(p / r.cols)]![p % r.cols]!;
        return clampScalar(1 - (amount * g) / 4, 0, 1);
      });
    }
    case 'embossing': {
      const angle = assertImageFiniteNumber(fn, 'angle', options.angle ?? 0);
      return mapPlanes(fn, image, (plane) => {
        const dx = sobel(plane, { axis: 1, mode: 'nearest' }) as Image2D;
        const dy = sobel(plane, { axis: 0, mode: 'nearest' }) as Image2D;
        return dx.map((row, a) =>
          row.map((x, b) => {
            const d = (x * Math.cos(angle) - dy[a]![b]! * Math.sin(angle)) / 8;
            return clampScalar(0.5 + amount * d, 0, 1);
          })
        );
      });
    }
    case 'fadedFrame': {
      if (amount <= 0) throw new RangeError(`${fn}: the frame width must be positive`);
      return each((v, i) => {
        const p = Math.floor(i / r.channels);
        const y = Math.floor(p / r.cols);
        const x = p - y * r.cols;
        const w = Math.min(1, Math.min(y, x, r.rows - 1 - y, r.cols - 1 - x) / amount);
        return w * v + (1 - w);
      });
    }
    case 'gaussianNoise':
      return imnoise(image, 'gaussian', { variance: amount * amount, ...seed }) as T;
    case 'poissonNoise': {
      const rng = createImageRng(options.seed);
      return each((v) => clampScalar(drawPoisson(255 * clampScalar(v, 0, 1), rng) / 255, 0, 1));
    }
    case 'saltPepperNoise':
      assertInInterval(fn, 'amount', amount, 0, 1);
      return imnoise(image, 'salt & pepper', { density: amount, ...seed }) as T;
    case 'jitter': {
      const rad = assertPixelRadius(fn, amount, 'amount');
      const rng = createImageRng(options.seed);
      const data = new Float64Array(r.data.length);
      const step = (): number => Math.floor(rng() * (2 * rad + 1)) - rad;
      for (let p = 0; p < r.rows * r.cols; p++) {
        const y = clampScalar(Math.floor(p / r.cols) + step(), 0, r.rows - 1);
        const x = clampScalar((p % r.cols) + step(), 0, r.cols - 1);
        const from = (y * r.cols + x) * r.channels;
        data.set(r.data.subarray(from, from + r.channels), p * r.channels);
      }
      return writeRasterAs(image, { ...r, data });
    }
    case 'oilPainting':
      return oilPainting(image, assertPixelRadius(fn, amount, 'amount'));
    case 'posterization': {
      const levels = assertImagePositiveInt(fn, 'amount', amount);
      if (levels < 2) throw new RangeError(`${fn}: posterization needs at least 2 levels`);
      return each((v) => Math.round(clampScalar(v, 0, 1) * (levels - 1)) / (levels - 1));
    }
    case 'solarization':
      return each((v) => (v > amount ? 1 - v : v));
  }
}
