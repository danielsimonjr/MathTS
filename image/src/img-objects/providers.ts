/** Explicit camera and model integrations. MathTS performs no device or network I/O. */
import { readRaster, type RasterImage } from './raster.js';
import { imageTrim } from './image-frames.js';

/** A model label with confidence in [0, 1]. */
export interface ImagePrediction {
  readonly label: string;
  readonly score: number;
}

/** Zero-based half-open bounds in pixels, in row-major order. */
export interface ImageDetection extends ImagePrediction {
  readonly bounds: readonly [top: number, left: number, bottom: number, right: number];
}

/** Callbacks receive normalized grayscale, RGB or RGBA rasters. */
export interface ImageProviders {
  /** Request a single frame. The application manages permissions and device lifetime. */
  capture: () => Promise<RasterImage>;
  /** Detect objects in the original pixel coordinate system. */
  detect: (image: RasterImage) => Promise<readonly ImageDetection[]>;
  /** Assign labels to the entire frame. */
  classify: (image: RasterImage) => Promise<readonly ImagePrediction[]>;
  /** Generate an image from an application prompt. */
  generate: (prompt: string) => Promise<RasterImage>;
}

function validateRaster(image: RasterImage) {
  const r = readRaster('image provider', image);
  if (
    (r.color && r.channels !== 3 && r.channels !== 4) ||
    r.data.some((x) => !Number.isFinite(x) || x < 0 || x > 1)
  )
    throw new RangeError('Expected grayscale, RGB or RGBA pixels in [0, 1]');
  return r;
}

function rank<T extends ImagePrediction>(predictions: readonly T[]): T[] {
  if (!Array.isArray(predictions)) throw new TypeError('Expected an array of predictions');
  for (const p of predictions) {
    if (
      typeof p?.label !== 'string' ||
      !p.label.trim() ||
      !Number.isFinite(p.score) ||
      p.score < 0 ||
      p.score > 1
    )
      throw new RangeError('Expected a label and a confidence in [0, 1]');
  }
  return [...predictions].sort((a, b) => b.score - a.score);
}

/** Capture one normalized frame from a caller-supplied camera. */
export async function currentImage(capture: ImageProviders['capture']): Promise<RasterImage> {
  const frame = await capture();
  validateRaster(frame);
  return frame;
}

/** Detect objects and return validated bounding boxes in descending confidence order. */
export async function imageContents(
  image: RasterImage,
  detect: ImageProviders['detect']
): Promise<ImageDetection[]> {
  const { rows, cols } = validateRaster(image);
  const results = rank(await detect(image));
  for (const { bounds } of results) {
    if (
      !Array.isArray(bounds) ||
      bounds.length !== 4 ||
      !Array.from(bounds).every(Number.isSafeInteger)
    )
      throw new TypeError('Expected four integer bounds');
    const [top, left, bottom, right] = bounds;
    if (top < 0 || left < 0 || bottom > rows || right > cols || top >= bottom || left >= right)
      throw new RangeError('Invalid detection bounds');
  }
  return results;
}

/** Crop the regions matching an exact label in descending confidence order. */
export async function imageCases<T extends RasterImage>(
  image: T,
  label: string,
  detect: ImageProviders['detect']
): Promise<T[]> {
  const matches = await imageContents(image, detect);
  return matches
    .filter((m) => m.label === label)
    .map(({ bounds: [top, left, bottom, right] }) =>
      imageTrim(image, [
        [top, left],
        [bottom - 1, right - 1],
      ])
    );
}

/** Return whole-image classifications in descending confidence order. */
export async function imageIdentify(
  image: RasterImage,
  classify: ImageProviders['classify']
): Promise<ImagePrediction[]> {
  validateRaster(image);
  return rank(await classify(image));
}

/** Request a normalized image from a caller-supplied generator. */
export async function imageSynthesize(
  prompt: string,
  generate: ImageProviders['generate']
): Promise<RasterImage> {
  if (typeof prompt !== 'string' || !prompt.trim())
    throw new TypeError('Expected a nonempty prompt');
  const frame = await generate(prompt);
  validateRaster(frame);
  return frame;
}
